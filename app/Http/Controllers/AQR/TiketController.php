<?php

namespace App\Http\Controllers\AQR;

use App\Http\Controllers\Controller;
use App\Mail\TiketCreatedMail;
use App\Mail\TiketResponMail;
use App\Models\ProgresTiket;
use App\Models\Tiket;
use App\Models\TiketEscalation;
use App\Models\User;
use App\Notifications\TiketNotification;
use App\Services\AqrAutoForwardService;
use App\Services\AqrEscalationService;
use App\Services\Audit\AuditTrailService;
use App\Services\NotificationDispatcher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;

class TiketController extends Controller
{
    // public function index()
    // {

    //     $unit = Auth::user()->unit;
    //     $data['title'] = 'Manajemen Tiket AQR';
    //     $jenjang = Auth::user()->jenjang;
    //     $departemen = Auth::user()->departemen;
    //     $jabatan = Auth::user()->jabatan;
    //     // dd($unit);
    //     if (Auth::user()->hasAnyRole(['super-admin', 'humas'])) {
    //         $data['data'] = Tiket::with(['humas', 'pic', 'option'])->latest()->get();
    //     } else {

    //         // switch ($jabatan) {
    //         //     case 'Cinere':
    //         //         $unit = 'Cinere';
    //         //         break;
    //         //     case 'Jagakarsa':
    //         //         $unit = 'Jagakarsa';
    //         //         break;
    //         //     case 'Pamulang':
    //         //         $unit = 'Pamulang';
    //         //         break;
    //         //     default:
    //         //         $unit = null;
    //         //         break;
    //         // }

    //         if (Auth::user()->hasRole('kepala-tata-usaha')) {

    //             $data['data'] = Tiket::with(['humas', 'pic', 'option'])->where('lokasi_sekolah', $unit)
    //                 ->whereHas('option', function ($query) use ($unit) {
    //                     $query->where('kategori_pic', 'Kepala TU');
    //                 })->get();
    //         } else {

    //             $data['data'] = Tiket::with(['humas', 'pic', 'option'])->where('lokasi_sekolah', $unit)
    //                 ->whereHas('option', function ($query) {
    //                     $query->where('kategori_pic', 'Kepala Sekolah');
    //                 })->get();
    //         }
    //     }

    //     // dd($data['data']);

    //     // dd($data);

    //     return view('dashboard.aqr-dashboard.tiket.tiket-index', $data);
    // }

    public function index()
    {
        $user = Auth::user();
        $unit = $user->unit;

        $data['title'] = 'Manajemen Tiket AQR';
        $query = Tiket::with(['first_pic', 'pic', 'option', 'watchers.user', 'autoForwardedBy', 'latestEscalation.handledBy'])->latest();

        if ($user->hasAnyRole(['super-admin', 'admin', 'humas']) || ($user->hasRole('kepala-tata-usaha') && $unit === 'BPS')) {
            // Super Admin, Admin, Humas, dan KTU Pusat BPS (Kepala Departemen GA) dapat melihat seluruh tiket
            $data['data'] = $query->get();
        } elseif ($user->hasAnyRole(['kepala-sekolah', 'kepala-tata-usaha', 'kepala-psikolog'])) {
            $kategoriPics = $this->getKategoriPicByRoles();
            if ($unit !== 'BPS') {
                $query->where('lokasi_sekolah', $unit);
            }

            if (!empty($kategoriPics)) {
                $query->whereHas('option', function ($q) use ($kategoriPics) {
                    $q->whereIn('kategori_pic', $kategoriPics);
                });
            }

            // Hindari bypass lintas jenjang untuk Kepala Sekolah & Kepala Psikolog unit sekolah
            // (KTU tetap menaungi 1 unit penuh lintas jenjang)
            if (
                $unit !== 'BPS'
                && !$user->hasRole('kepala-tata-usaha')
                && $user->hasAnyRole(['kepala-sekolah', 'kepala-psikolog'])
                && !empty($user->jenjang)
            ) {
                $query->whereIn('jenjang', $this->resolveJenjangGroup($user->jenjang));
            }

            $data['data'] = $query->get();
        } else {
            $isBpsReviewer = $this->canReviewBpsEscalation($user);
            $query->where(function ($q) use ($user, $isBpsReviewer) {
                $q->where('pic_id', $user->id)
                    ->orWhereHas('watchers', fn ($w) => $w->where('user_id', $user->id));
                if ($isBpsReviewer) {
                    $q->orWhere('is_escalated_bps', true);
                }
            });
            $data['data'] = $query->get();
        }

        return \Inertia\Inertia::render('AQR/tiket-index', [
            'tikets' => $data['data'],
            'userRoles' => $user->getRoleNames()
        ]);
    }

    public function tiketDalamprogres()
    {
        $data['data'] = Tiket::with(['first_pic', 'pic'])->where('status', 'Proses')->latest()->paginate(15);

        return view('dashboard.aqr-dashboard.tiket.tiket-index', $data);
    }

    public function create()
    {
        return view('dashboard.aqr.tiket-create');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama' => 'required|string|max:50',
            'no_hp' => 'nullable|string|max:250',
            'email' => 'nullable|email|max:50',
            'judul_kendala' => 'required|string|max:255',
            'detail_kendala' => 'required|string',
            'lokasi_kendala' => 'nullable|string|max:250',
            'pengirim' => 'required|in:Masyarakat Umum,Warga Sekolah',
            'lokasi_sekolah' => 'required_if:pengirim,Warga Sekolah|in:Cinere,Jagakarsa,Pamulang',
            'filename' => 'nullable|file|max:2048',
        ]);

        $validated['no_tiket'] = 'AQR-' . date('Ymd') . '-' . \Illuminate\Support\Str::random(6);
        $validated['status'] = 'New';

        if ($request->hasFile('filename')) {
            $validated['filename'] = $request->file('filename')->store('tiket-files', 'public');
        }

        $tiket = Tiket::create($validated);

        if ($validated['pengirim'] === 'Warga Sekolah') {
            $tuAdmin = $tiket->getAutoAssignedTU();
            if ($tuAdmin) {
                $tiket->update(['pic_id' => $tuAdmin->id]);
            }
        }

        // 1a. Email konfirmasi ke pengirim (pelapor publik / non-user)
        if ($tiket->email) {
            Mail::to($tiket->email)->queue(new TiketCreatedMail($tiket));
        }

        // 1b. Notifikasi dual-channel (In-App + Email) ke Kepala TU / Kepala Sekolah / Psikolog sesuai jenis permasalahan
        $dispatcher = app(NotificationDispatcher::class);
        $newNotif = new TiketNotification($tiket, 'Tiket baru masuk: ' . $tiket->judul_kendala, 'new');

        $receivers = $tiket->getProblemReceivers();
        $dispatcher->sendToUsers($receivers, $newNotif, Auth::id());

        return redirect()->route('dashboard.aqr.tiket.index')
            ->with('success', 'Tiket berhasil dibuat dengan nomor: ' . $tiket->no_tiket);
    }

    public function show($id)
    {
        $tiket = Tiket::with($this->detailRelations())->findOrFail($id);

        return \Inertia\Inertia::render('AQR/tiket-edit', $this->buildTicketEditPayload($tiket));
    }

    public function edit($id)
    {
        $tiket = Tiket::with($this->detailRelations())->findOrFail($id);

        return \Inertia\Inertia::render('AQR/tiket-edit', $this->buildTicketEditPayload($tiket));
    }

    public function update(Request $request, $id)
    {
        $tiket = Tiket::findOrFail($id);
        $dispatcher = app(NotificationDispatcher::class);

        // Handle forward action
        if ($request->action == 'forward') {
            $validated = $request->validate([
                'forward_type' => 'required|in:kepala-sekolah,kepala-tu',
                'pic_id' => 'required|exists:users,id',
                'catatan' => 'nullable|string|max:500'
            ]);

            $tiket->update([
                'pic_id' => $validated['pic_id'],
                'status' => 'Proses'
            ]);

            ProgresTiket::create([
                'tiket_id' => $tiket->id,
                'penanganan' => 'Tiket diteruskan ke ' . ($validated['forward_type'] == 'kepala-sekolah' ? 'Kepala Sekolah' : 'Kepala TU') .
                    ($validated['catatan'] ? '. Catatan: ' . $validated['catatan'] : ''),
                'status' => 'Proses',
                'direspon_at' => now()
            ]);

            $dispatcher->sendToUser(
                User::find($validated['pic_id']),
                new TiketNotification($tiket, 'Tiket diteruskan ke Anda: ' . $tiket->judul_kendala, 'disposisi'),
                Auth::id()
            );

            return redirect()->back()->with('success', 'Tiket berhasil diteruskan');
        }


        // dd($request->all());
        if (Auth::user()->hasAnyRole(['super-admin', 'admin', 'humas', 'tata-usaha', 'kepala-sekolah', 'kepala-tata-usaha', 'kepala-psikolog', 'staff', 'guru', 'wali-kelas', 'wakakur', 'wakasis', 'psikolog']) || Auth::id() === $tiket->pic_id || $this->canReviewBpsEscalation(Auth::user())) {

            $oldPicId = $tiket->pic_id;
            $oldStatus = $tiket->status;

            if ($tiket->pengirim == 'Masyarakat Umum') {
                if (Auth::user()->hasAnyRole(['super-admin', 'admin', 'humas'])) {
                    $tiket->update([
                        'status' => 'Proses',
                        'waktu_proses' => $tiket->waktu_proses ?? now(),
                        'departemen' => $request->departemen,
                        'admin_humas_id' => Auth::user()->id,
                        'pic_id' => Auth::user()->id,
                    ]);
                }
            } else {
                if (($tiket->status == 'New' || $request->has('pic_menanggapi')) && Auth::user()->hasAnyRole(['super-admin', 'admin', 'humas', 'tata-usaha', 'kepala-sekolah', 'kepala-tata-usaha', 'kepala-psikolog', 'psikolog'])) {
                    $tiket->update([
                        'status' => 'Proses',
                        'waktu_proses' => $tiket->waktu_proses ?? now(),
                        'departemen' => $request->departemen,
                        'admin_humas_id' => $tiket->admin_humas_id ?: Auth::user()->id,
                        'pic_id' => $request->pic_menanggapi ?: $tiket->pic_id,
                    ]);
                }
            }

            $tiket->refresh();

            // 1b. Notifikasi ke admin_humas jika baru di-assign (hindari kirim ke diri sendiri)
            if (!$tiket->wasRecentlyCreated && $tiket->admin_humas_id) {
                $dispatcher->sendToUser(
                    User::find($tiket->admin_humas_id),
                    new TiketNotification($tiket, 'Tiket ditugaskan ke Anda: ' . $tiket->judul_kendala, 'new'),
                    Auth::id()
                );
            }

            // 1c. Notifikasi ke pic jika pic berubah (disposisi)
            if ($tiket->pic_id && $tiket->pic_id != $oldPicId) {
                $dispatcher->sendToUser(
                    User::find($tiket->pic_id),
                    new TiketNotification($tiket, 'Tiket didisposisikan ke Anda: ' . $tiket->judul_kendala, 'disposisi'),
                    Auth::id()
                );
            }

            if ($request->filled('penanganan')) {
                if ($tiket->status === 'New') {
                    $tiket->update([
                        'status' => 'Proses',
                        'waktu_proses' => $tiket->waktu_proses ?? now(),
                    ]);
                }

                if ($request->hasFile('fotopengerjaan')) {
                    $file = $request->file('fotopengerjaan');
                    $fileName = $file->getClientOriginalName();
                    $path = $file->move('tiket/' . now()->year . '/progres/', $fileName);
                }

                ProgresTiket::create([
                    'penanganan' => $request->penanganan,
                    'status' => 'Proses',
                    'fotopengerjaan' => $path ?? null,
                    'direspon_at' => date('Y-m-d H:i:s'),
                    'tiket_id' => $tiket->id,
                ]);

                // 1d. Email ke pelapor saat pic memberi respon
                if ($tiket->email) {
                    Mail::to($tiket->email)->queue(new TiketResponMail($tiket, $request->penanganan));
                }

                // Notifikasi dual-channel ke admin_humas & PIC bahwa ada respon baru
                $dispatcher->sendToUsers(
                    [User::find($tiket->admin_humas_id), User::find($tiket->pic_id)],
                    new TiketNotification($tiket, 'Respon baru pada tiket ' . $tiket->no_tiket . ': ' . $request->penanganan, 'respon'),
                    Auth::id()
                );

                app(AqrAutoForwardService::class)->notifyWatchersOnLifecycle(
                    $tiket,
                    $oldStatus === 'New' ? 'proses' : 'respon',
                    'Tiket ' . $tiket->no_tiket . ' mulai ditanggapi oleh ' . Auth::user()->name . ': ' . $request->penanganan,
                    Auth::id()
                );
            } elseif ($oldStatus === 'New' && $tiket->status === 'Proses') {
                app(AqrAutoForwardService::class)->notifyWatchersOnLifecycle(
                    $tiket,
                    'proses',
                    'Tiket ' . $tiket->no_tiket . ' mulai diproses oleh ' . Auth::user()->name . '.',
                    Auth::id()
                );
            }

            return redirect()->back()
                ->with('success', 'Tiket berhasil diupdate');
        }

        return redirect()->back()
            ->with('error', 'Terdapat kesalahan');
    }

    public function destroy($id)
    {
        $tiket = Tiket::findOrFail($id);
        $tiket->delete();

        return redirect()->route('dashboard.aqr.tiket.index')
            ->with('success', 'Tiket berhasil dihapus');
    }

    public function deleteAll()
    {
        $count = Tiket::count();

        app(AuditTrailService::class)->log(
            module: 'aqr_tiket',
            event: 'tickets_truncated',
            description: "Menghapus seluruh data tiket AQR ({$count} tiket)",
            properties: ['affected_count' => $count],
            severity: 'critical'
        );

        Tiket::truncate();

        return redirect()->route('dashboard.aqr.tiket.index')
            ->with('success', "Berhasil menghapus {$count} tiket");
    }

    public function forwardTicket(Request $request)
    {
        $validated = $request->validate([
            'tiket_id' => 'required|exists:tikets,id',
            'pic_id' => 'required|exists:users,id',
            'forward_type' => 'required|in:kepala-sekolah,kepala-tu',
            'catatan' => 'nullable|string|max:500'
        ]);

        $tiket = Tiket::findOrFail($validated['tiket_id']);

        // Update PIC
        $tiket->update([
            'pic_id' => $validated['pic_id'],
            'status' => 'Proses'
        ]);

        // Create progress entry
        ProgresTiket::create([
            'tiket_id' => $tiket->id,
            'penanganan' => 'Tiket diteruskan ke ' . ($validated['forward_type'] == 'kepala-sekolah' ? 'Kepala Sekolah' : 'Kepala TU') .
                ($validated['catatan'] ? '. Catatan: ' . $validated['catatan'] : ''),
            'status' => 'Proses',
            'direspon_at' => now()
        ]);

        app(NotificationDispatcher::class)->sendToUser(
            User::find($validated['pic_id']),
            new TiketNotification($tiket, 'Tiket diteruskan ke Anda: ' . $tiket->judul_kendala, 'disposisi'),
            Auth::id()
        );

        return redirect()->back()->with('success', 'Tiket berhasil diteruskan');
    }

    public function proses($id)
    {
        $tiket = Tiket::findOrFail($id);
        $tiket->update([
            'status' => 'Proses',
            'waktu_proses' => now(),
        ]);

        app(NotificationDispatcher::class)->sendToUsers(
            [User::find($tiket->admin_humas_id), User::find($tiket->pic_id)],
            new TiketNotification($tiket, 'Tiket ' . $tiket->no_tiket . ' mulai diproses.', 'proses'),
            Auth::id()
        );

        app(AqrAutoForwardService::class)->notifyWatchersOnLifecycle(
            $tiket,
            'proses',
            'Tiket ' . $tiket->no_tiket . ' mulai diproses oleh ' . Auth::user()->name . '.',
            Auth::id()
        );

        return redirect()->back()->with('success', 'Tiket berhasil diproses');
    }

    public function finish($id)
    {
        $tiket = Tiket::findOrFail($id);
        $tiket->update([
            'status' => 'Selesai',
            'waktu_close' => now(),
        ]);

        app(NotificationDispatcher::class)->sendToUsers(
            [User::find($tiket->admin_humas_id), User::find($tiket->pic_id)],
            new TiketNotification($tiket, 'Tiket ' . $tiket->no_tiket . ' telah diselesaikan.', 'selesai'),
            Auth::id()
        );

        app(AqrAutoForwardService::class)->notifyWatchersOnLifecycle(
            $tiket,
            'selesai',
            'Tiket ' . $tiket->no_tiket . ' telah diselesaikan oleh ' . Auth::user()->name . '.',
            Auth::id()
        );

        return redirect()->back()->with('success', 'Tiket berhasil diselesaikan');
    }

    public function rating(Request $request, $id)
    {
        $validated = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'kepuasan' => 'nullable|string|max:1000',
        ]);

        $tiket = Tiket::findOrFail($id);

        if ($tiket->status !== 'Selesai') {
            return redirect()->back()->with('error', 'Hanya tiket selesai yang bisa diberi rating');
        }

        $tiket->update($validated);

        return redirect()->back()->with('success', 'Rating berhasil diberikan');
    }

    private function getKategoriPicByRoles()
    {
        $map = [
            'kepala-tata-usaha' => 'Kepala TU',
            'kepala-sekolah' => 'Kepala Sekolah',
            'kepala-psikolog' => 'Psikolog',
        ];

        return collect($map)
            ->filter(fn($_, $role) => Auth::user()->hasRole($role))
            ->values()
            ->toArray();
    }

    private function resolveJenjangGroup(string $jenjang): array
    {
        $normalized = strtoupper(trim($jenjang));
        if (in_array($normalized, ['KB', 'TK', 'KB-TK'], true)) {
            return ['KB', 'TK', 'KB-TK'];
        }

        return [$jenjang];
    }

    private function detailRelations(): array
    {
        return [
            'first_pic',
            'pic',
            'option',
            'siswa',
            'latestEscalation.escalatedBy',
            'latestEscalation.handledBy',
            'escalations.escalatedBy',
            'escalations.handledBy',
            'progres' => fn ($query) => $query->latest(),
        ];
    }

    private function buildTicketEditPayload(Tiket $tiket): array
    {
        $user = Auth::user();
        $picSelect = User::select('id', 'name', 'unit', 'jabatan', 'departemen')->get();
        $hasActiveEscalation = $tiket->escalations
            ->whereIn('status', TiketEscalation::ACTIVE_STATUSES)
            ->isNotEmpty();

        return [
            'tiket' => $tiket,
            'picSelect' => $picSelect,
            'userRoles' => $user->getRoleNames(),
            'currentUser' => $user,
            'escalationMeta' => [
                'canEscalateBps' => $this->canSubmitBpsEscalation($user),
                'canReviewEscalation' => $this->canReviewBpsEscalation($user),
                'hasActiveEscalation' => $hasActiveEscalation,
                'reasonOptions' => TiketEscalation::REASON_OPTIONS,
            ],
        ];
    }

    private function canSubmitBpsEscalation(User $user): bool
    {
        return $user->can('aqr.escalate.bps')
            || $user->hasAnyRole(['super-admin', 'kepala-sekolah', 'kepala-tata-usaha', 'kepala-psikolog']);
    }

    private function canReviewBpsEscalation(User $user): bool
    {
        return $user->can('aqr.escalation.review')
            || $user->hasRole('super-admin')
            || in_array($user->email, AqrEscalationService::DEFAULT_BPS_EMAILS, true);
    }
}
