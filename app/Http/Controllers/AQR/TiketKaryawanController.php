<?php

namespace App\Http\Controllers\AQR;

use App\Http\Controllers\Controller;
use App\Models\Departement;
use App\Models\ProgresTiketKaryawan;
use App\Models\TiketKaryawan;
use App\Models\User;
use App\Notifications\TiketKaryawanNotification;
use App\Services\NotificationDispatcher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class TiketKaryawanController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        abort_unless($user->can('view-tiket-karyawan') || $user->can('monitor-all-tiket-karyawan'), 403);

        $query = TiketKaryawan::with(['user', 'admin', 'pic'])->orderBy('created_at', 'desc');

        if (!$user->can('monitor-all-tiket-karyawan')) {
            $query->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                    ->orWhere('pic_id', $user->id)
                    ->orWhere('admin_id', $user->id);
            });
        }

        if ($request->search) {
            $query->where(function ($q) use ($request) {
                $q->where('no_tiket', 'like', '%' . $request->search . '%')
                    ->orWhere('judul_kendala', 'like', '%' . $request->search . '%');
            });
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        $tikets = $query->paginate(10)->withQueryString();

        return Inertia::render('AQRKaryawan/AQRKaryawanIndex', [
            'tikets' => $tikets,
            'filters' => $request->only(['search', 'status']),
            'can' => [
                'create' => $user->can('create-tiket-karyawan'),
                'monitor_all' => $user->can('monitor-all-tiket-karyawan'),
            ],
        ]);
    }

    public function create()
    {
        $user = Auth::user();
        abort_unless($user->can('create-tiket-karyawan'), 403);

        return Inertia::render('AQRKaryawan/AQRKaryawanCreate', [
            'user' => $user,
            'departements' => $this->getDepartementOptions(),
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        abort_unless($user->can('create-tiket-karyawan'), 403);

        $validated = $request->validate([
            'judul_kendala' => 'required|string|max:255',
            'departemen' => 'required|string|max:50',
            'masalah_dept' => 'required|string|max:255',
            'lokasi_kendala' => 'required|string|max:250',
            'detail_kendala' => 'required|string',
            'no_hp' => 'nullable|string|max:30',
            'filename' => 'nullable|file|mimes:jpg,jpeg,png,pdf|max:10240',
        ]);

        $validEmail = filter_var($user->email, FILTER_VALIDATE_EMAIL) ? $user->email : null;
        $noHp = $validated['no_hp'] ?? $user->no_hp;

        if (!empty($validated['no_hp']) && empty($user->no_hp)) {
            $user->update(['no_hp' => $validated['no_hp']]);
        }

        $tiket = new TiketKaryawan();
        $tiket->user_id = $user->id;
        $tiket->no_hp = $noHp;
        $tiket->email = $validEmail;
        $tiket->judul_kendala = $validated['judul_kendala'];
        $tiket->departemen = $validated['departemen'];
        $tiket->masalah_dept = $validated['masalah_dept'];
        $tiket->lokasi_kendala = $validated['lokasi_kendala'];
        $tiket->detail_kendala = $validated['detail_kendala'];
        $tiket->status = 'New';
        $tiket->source = 'dashboard';

        if ($request->hasFile('filename')) {
            $tiket->filename = $request->file('filename')->store('tiket_karyawan', 'public');
        }

        $tiket->save();

        $admins = User::whereHas('roles', fn ($q) => $q->whereIn('name', [
            'super-admin',
            'humas',
            'tata-usaha',
            'kepala-tata-usaha',
        ]))->get();

        app(NotificationDispatcher::class)->sendToUsers(
            $admins,
            new TiketKaryawanNotification($tiket, 'Tiket karyawan baru: ' . $tiket->judul_kendala, 'new'),
            $user->id
        );

        return redirect()->route('dashboard.aqr.tiket-karyawan.index')->with('success', 'Tiket berhasil dibuat.');
    }

    public function show(TiketKaryawan $tiketKaryawan)
    {
        $user = Auth::user();
        $canAccess = $user->can('monitor-all-tiket-karyawan')
            || $tiketKaryawan->user_id === $user->id
            || $tiketKaryawan->pic_id === $user->id
            || $tiketKaryawan->admin_id === $user->id;

        abort_unless($canAccess, 403);

        $tiketKaryawan->load(['user', 'admin', 'pic', 'progres' => fn ($q) => $q->with('user')->latest()]);

        $pics = User::whereHas('roles', function ($q) {
            $q->whereIn('name', [
                'tata-usaha',
                'kepala-tata-usaha',
                'staff',
                'super-admin',
                'guru',
                'humas',
                'psikolog',
                'kepala-psikolog',
                'wakakur',
                'wakasis',
            ]);
        })->orderBy('name')->get(['id', 'name', 'unit', 'kode_karyawan', 'jabatan']);

        return Inertia::render('AQRKaryawan/AQRKaryawanShow', [
            'tiket' => $tiketKaryawan,
            'pics' => $pics,
            'can' => [
                'finish' => $user->can('tiket-karyawan-finish') || $user->can('monitor-all-tiket-karyawan'),
                'monitor_all' => $user->can('monitor-all-tiket-karyawan'),
                'add_progres' => $canAccess && $tiketKaryawan->status !== 'Selesai',
                'rate' => $tiketKaryawan->user_id === $user->id && $tiketKaryawan->status === 'Selesai',
            ],
        ]);
    }

    public function update(Request $request, TiketKaryawan $tiketKaryawan)
    {
        $user = Auth::user();
        $isManager = $user->can('monitor-all-tiket-karyawan');
        $isAssignedPic = $tiketKaryawan->pic_id === $user->id || $tiketKaryawan->admin_id === $user->id;

        abort_unless($isManager || $isAssignedPic, 403);

        $validated = $request->validate([
            'status' => 'sometimes|in:New,Proses,Selesai,Spam',
            'pic_id' => 'nullable|exists:users,id',
        ]);

        if (
            isset($validated['status'])
            && $validated['status'] === 'Selesai'
            && !$user->can('tiket-karyawan-finish')
            && !$isManager
        ) {
            abort(403, 'Anda tidak memiliki izin menyelesaikan tiket ini.');
        }

        $oldPicId = $tiketKaryawan->pic_id;
        $oldStatus = $tiketKaryawan->status;

        if (isset($validated['status'])) {
            $tiketKaryawan->status = $validated['status'];

            if ($validated['status'] === 'Proses' && !$tiketKaryawan->waktu_proses) {
                $tiketKaryawan->waktu_proses = now();
            }
            if ($validated['status'] === 'Selesai' && !$tiketKaryawan->waktu_close) {
                $tiketKaryawan->waktu_close = now();
            }
        }

        if ($request->has('pic_id') && $isManager) {
            $tiketKaryawan->pic_id = $validated['pic_id'] ?: null;
            if (!$tiketKaryawan->admin_id) {
                $tiketKaryawan->admin_id = $user->id;
            }
            if ($tiketKaryawan->pic_id && $tiketKaryawan->status === 'New') {
                $tiketKaryawan->status = 'Proses';
                $tiketKaryawan->waktu_proses = now();
            }
        }

        $tiketKaryawan->save();

        $dispatcher = app(NotificationDispatcher::class);

        if ($tiketKaryawan->pic_id && (int) $tiketKaryawan->pic_id !== (int) $oldPicId) {
            $dispatcher->sendToUser(
                User::find($tiketKaryawan->pic_id),
                new TiketKaryawanNotification($tiketKaryawan, 'Anda ditugaskan menangani tiket: ' . $tiketKaryawan->judul_kendala, 'disposisi'),
                $user->id
            );
        }

        if ($tiketKaryawan->status !== $oldStatus) {
            $notifType = $tiketKaryawan->status === 'Selesai' ? 'completed' : 'progress';
            $dispatcher->sendToUsers(
                [User::find($tiketKaryawan->user_id), User::find($tiketKaryawan->admin_id), User::find($tiketKaryawan->pic_id)],
                new TiketKaryawanNotification(
                    $tiketKaryawan,
                    'Status tiket ' . $tiketKaryawan->no_tiket . ' diperbarui menjadi ' . $tiketKaryawan->status . '.',
                    $notifType
                ),
                $user->id
            );
        }

        return redirect()->back()->with('success', 'Tiket berhasil diperbarui.');
    }

    public function storeProgres(Request $request, TiketKaryawan $tiketKaryawan)
    {
        $user = Auth::user();
        $canAccess = $user->can('monitor-all-tiket-karyawan')
            || $tiketKaryawan->user_id === $user->id
            || $tiketKaryawan->pic_id === $user->id
            || $tiketKaryawan->admin_id === $user->id;

        abort_unless($canAccess, 403);

        $validated = $request->validate([
            'keterangan' => 'required|string|max:2000',
            'filename' => 'nullable|file|mimes:jpg,jpeg,png,pdf|max:5120',
        ]);

        $path = $request->hasFile('filename')
            ? $request->file('filename')->store('progres_tiket_karyawan', 'public')
            : null;

        ProgresTiketKaryawan::create([
            'tiket_karyawan_id' => $tiketKaryawan->id,
            'user_id' => $user->id,
            'keterangan' => $validated['keterangan'],
            'filename' => $path,
        ]);

        if ($tiketKaryawan->status === 'New' && $user->id !== $tiketKaryawan->user_id) {
            $tiketKaryawan->update([
                'status' => 'Proses',
                'waktu_proses' => $tiketKaryawan->waktu_proses ?? now(),
            ]);
        }

        app(NotificationDispatcher::class)->sendToUsers(
            [User::find($tiketKaryawan->user_id), User::find($tiketKaryawan->admin_id), User::find($tiketKaryawan->pic_id)],
            new TiketKaryawanNotification(
                $tiketKaryawan,
                $user->name . ' menambahkan progres pada tiket ' . $tiketKaryawan->no_tiket . '.',
                'progress'
            ),
            $user->id
        );

        return redirect()->back()->with('success', 'Progres penanganan berhasil ditambahkan.');
    }

    public function storeRating(Request $request, TiketKaryawan $tiketKaryawan)
    {
        $user = Auth::user();
        abort_unless($tiketKaryawan->user_id === $user->id, 403);

        if ($tiketKaryawan->status !== 'Selesai') {
            return redirect()->back()->with('error', 'Penilaian hanya dapat diberikan setelah tiket selesai.');
        }

        $validated = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'deskripsi_penilaian' => 'nullable|string|max:1000',
        ]);

        $tiketKaryawan->update([
            'rating' => $validated['rating'],
            'kepuasan' => $validated['rating'] >= 4 ? 'Puas' : 'Tidak Puas',
            'deskripsi_penilaian' => $validated['deskripsi_penilaian'] ?? null,
        ]);

        return redirect()->back()->with('success', 'Terima kasih, penilaian kepuasan Anda telah tersimpan.');
    }

    public function destroy(TiketKaryawan $tiketKaryawan)
    {
        if (Auth::id() !== $tiketKaryawan->user_id && !Auth::user()->can('delete-tiket-karyawan')) {
            abort(403);
        }

        $tiketKaryawan->delete();

        return redirect()->route('dashboard.aqr.tiket-karyawan.index')->with('success', 'Tiket dihapus.');
    }

    private function getDepartementOptions(): array
    {
        $departements = Departement::orderBy('nama_dept')
            ->pluck('nama_dept')
            ->filter()
            ->values()
            ->toArray();

        if (!in_array('Lainnya', $departements, true)) {
            $departements[] = 'Lainnya';
        }

        return $departements;
    }
}
