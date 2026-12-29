<?php

namespace App\Http\Controllers\AQR;

use App\Http\Controllers\Controller;
use App\Mail\OpenTiketMail;
use App\Models\AqrOption;
use App\Models\Departement;
use App\Models\FeaturedQuestion;
use App\Models\FqInteraction;
use App\Models\FqVote;
use App\Models\MasterSiswa as Siswa;
use App\Models\Tiket;
use App\Models\TiketKaryawan;
use App\Models\User;
use App\Notifications\TiketKaryawanNotification;
use App\Notifications\TiketNotification;
use App\Services\AqrAutoForwardService;
use App\Services\NotificationDispatcher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;

class HomeAQRController extends Controller
{
    public function cekPengirim(Request $request)
    {
        $search = trim((string) $request->get('q', ''));

        $query = FeaturedQuestion::published()
            ->orderBy('is_pinned', 'desc')
            ->orderBy('vote_count', 'desc')
            ->orderBy('order');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('judul', 'like', '%' . $search . '%')
                    ->orWhere('jawaban', 'like', '%' . $search . '%')
                    ->orWhere('kategori', 'like', '%' . $search . '%');
            });
        }

        $featuredQuestions = $query->take(20)->get();

        $votedIds = Auth::check()
            ? FqVote::where('user_id', Auth::id())->pluck('featured_question_id')->toArray()
            : [];

        return Inertia::render('Helpdesk/HelpdeskLanding', [
            'featuredQuestions' => $featuredQuestions,
            'votedIds' => $votedIds,
            'search' => $search,
        ]);
    }

    public function create(Request $request)
    {
        $pengirim = $request->get('pengirim');

        if (!in_array($pengirim, ['Warga Sekolah', 'Karyawan', 'Masyarakat Umum'], true)) {
            return redirect()->route('helpdesk.home.cek-pengirim');
        }

        $options = $pengirim === 'Warga Sekolah'
            ? AqrOption::active()->orderBy('nama_option', 'asc')->get(['id', 'nama_option', 'kategori_pic', 'urgency_score', 'urgency_level'])
            : [];

        $departements = $pengirim === 'Karyawan'
            ? $this->getDepartementOptions()
            : [];

        return Inertia::render('Helpdesk/HelpdeskOpenTicket', [
            'pengirim' => $pengirim,
            'options' => $options,
            'departements' => $departements,
        ]);
    }

    public function storeTiket(Request $request)
    {
        $pengirim = $request->input('pengirim');

        if ($pengirim === 'Karyawan') {
            return $this->storeTiketKaryawan($request);
        }

        $validated = $request->validate([
            'pengirim' => 'required|in:Masyarakat Umum,Warga Sekolah',
            'nama' => 'required|string|max:100',
            'no_hp' => 'required|string|max:30',
            'email' => 'required|email|max:100',
            'judul_kendala' => 'required|string|max:255',
            'detail_kendala' => 'required|string',
            'lokasi_kendala' => 'required|string|max:250',
            'nis' => 'required_if:pengirim,Warga Sekolah|nullable|string|max:50',
            'nama_orangtua' => 'nullable|string|max:100',
            'kendala' => 'required_if:pengirim,Warga Sekolah|nullable|exists:aqr_options,id',
            'choosefile' => 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:10240',
        ], [
            'nama.required' => 'Nama lengkap harus diisi.',
            'no_hp.required' => 'Nomor HP harus diisi.',
            'email.required' => 'Email harus diisi.',
            'lokasi_kendala.required' => 'Unit / lokasi kendala harus dipilih.',
            'nis.required_if' => 'NIS harus diisi untuk Warga Sekolah.',
            'kendala.required_if' => 'Jenis kritik dan saran harus dipilih.',
        ]);

        $lokasiKendala = trim((string) $validated['lokasi_kendala']);

        $siswa = null;
        $siswaId = null;
        if ($pengirim === 'Warga Sekolah') {
            $siswa = Siswa::where('nis', trim((string) $validated['nis']))->first();
            if (!$siswa) {
                return back()->withErrors(['nis' => 'NIS tidak ditemukan dalam database siswa.'])->withInput();
            }
            $siswaId = $siswa->id;
        }

        $option = !empty($validated['kendala']) ? AqrOption::find($validated['kendala']) : null;

        $path = '';
        if ($request->hasFile('choosefile')) {
            $file = $request->file('choosefile');
            $fileName = time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
            $destination = 'tiket/' . date('Y') . '/';
            $file->move(public_path($destination), $fileName);
            $path = $destination . $fileName;
        }

        $adminUnit = null;
        $jenjang = null;
        $unit = '';

        if ($pengirim === 'Masyarakat Umum') {
            $unit = in_array($lokasiKendala, ['Cinere', 'Jagakarsa', 'Pamulang'], true)
                ? $lokasiKendala
                : '';
        }

        if ($pengirim === 'Warga Sekolah' && $option) {
            $lokasiParts = explode(' ', trim($lokasiKendala));
            $jenjang = $lokasiParts[0] ?? null;
            $unit = end($lokasiParts) ?: '';

            if ($option->kategori_pic === 'Psikolog') {
                $psikologQuery = User::where('unit', $unit)
                    ->where('jenjang', $jenjang)
                    ->whereHas('roles', fn($q) => $q->where('name', 'psikolog'));

                if ((clone $psikologQuery)->count() > 1) {
                    $adminUnit = (clone $psikologQuery)
                        ->whereHas('roles', fn($q) => $q->where('name', 'kepala-psikolog'))
                        ->first();
                } else {
                    $adminUnit = $psikologQuery->first();
                }
            } else {
                $adminUnit = User::where('unit', $unit)
                    ->where('jenjang', $jenjang)
                    ->where('jabatan', $option->kategori_pic)
                    ->first();
            }
        }

        $tiket = Tiket::create([
            'nisn' => $siswa?->nisn,
            'siswa_id' => $siswaId,
            'no_hp' => $validated['no_hp'],
            'nama' => $validated['nama'],
            'nama_orangtua' => $validated['nama_orangtua'] ?? null,
            'email' => $validated['email'],
            'judul_kendala' => $validated['judul_kendala'],
            'jenjang' => $jenjang,
            'lokasi_kendala' => $lokasiKendala,
            'detail_kendala' => $validated['detail_kendala'],
            'lokasi_sekolah' => $unit,
            'status' => 'New',
            'pengirim' => $pengirim,
            'filename' => $path,
            'admin_humas_id' => $adminUnit?->id,
            'masalah_dept' => $option?->nama_option,
            'option_id' => $option?->id,
        ]);

        $this->sendOpenTiketMailSafely($validated['email'], [
            'id' => $tiket->no_tiket,
            'title' => 'Open Tiket #' . $tiket->no_tiket,
            'name' => $tiket->nama,
            'no_tiket' => $tiket->no_tiket,
            'tanggal' => $tiket->created_at->isoFormat('D MMMM YYYY, HH:mm:ss'),
            'judul_kendala' => $tiket->judul_kendala,
            'lokasi_kendala' => $tiket->lokasi_kendala,
            'detail_kendala' => $tiket->detail_kendala,
        ]);

        $dispatcher = app(NotificationDispatcher::class);
        $notif = new TiketNotification($tiket, 'Tiket bantuan baru dari ' . $tiket->nama . ': ' . $tiket->judul_kendala, 'new');
        $receivers = $tiket->getProblemReceivers();
        if ($adminUnit) {
            $receivers->push($adminUnit);
        }
        $dispatcher->sendToUsers($receivers, $notif);

        // Terapkan aturan Switcher Auto-Forward / Auto-CC Kepala Sekolah (jika aktif)
        app(AqrAutoForwardService::class)->applyForNewTicket($tiket);

        return redirect()->route('helpdesk.home.tiket-show', ['tiket' => $tiket->no_tiket])
            ->with('success_tiket', true);
    }

    public function tracking()
    {
        return Inertia::render('Helpdesk/HelpdeskTracking');
    }

    public function panduanSiswa()
    {
        return Inertia::render('Helpdesk/HelpdeskPanduanSiswa');
    }

    public function pencarianTiket(Request $request)
    {
        $validated = $request->validate([
            'no_tiket' => 'required|string|max:100',
            'email' => 'required|email|max:150',
        ]);

        $noTiket = trim($validated['no_tiket']);
        $email = trim($validated['email']);

        if (str_starts_with(strtoupper($noTiket), 'EMP-')) {
            $tiket = TiketKaryawan::with('user')
                ->where('no_tiket', $noTiket)
                ->where(function ($q) use ($email) {
                    $q->where('email', $email)
                        ->orWhereHas('user', fn($u) => $u->where('email', $email));
                })
                ->first();
        } else {
            $tiket = Tiket::where('no_tiket', $noTiket)
                ->where('email', $email)
                ->first();
        }

        if (!$tiket) {
            return redirect()->route('helpdesk.home.tiket-tracking')
                ->with('error', 'Tiket tidak ditemukan. Pastikan nomor tiket dan email Anda sudah benar.');
        }

        return redirect()->route('helpdesk.home.tiket-show', ['tiket' => $tiket->no_tiket]);
    }

    public function show(string $tiket)
    {
        $ticketData = $this->resolvePublicTicket($tiket);
        abort_if(!$ticketData, 404);

        return Inertia::render('Helpdesk/HelpdeskTicketDetail', [
            'tiket' => $ticketData,
            'successTiket' => (bool) session('success_tiket', false),
        ]);
    }

    public function storeKepuasan(string $tiket, Request $request)
    {
        $validated = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'deskripsi_penilaian' => 'nullable|string|max:1000',
        ]);

        if (str_starts_with(strtoupper($tiket), 'EMP-')) {
            $record = TiketKaryawan::where('no_tiket', $tiket)->firstOrFail();
        } else {
            $record = Tiket::where('no_tiket', $tiket)->first() ?? Tiket::findOrFail($tiket);
        }

        $record->rating = $validated['rating'];
        $record->kepuasan = $validated['rating'] >= 4 ? 'Puas' : 'Tidak Puas';
        $record->deskripsi_penilaian = $validated['deskripsi_penilaian'] ?? null;
        $record->status = 'Selesai';
        if (!$record->waktu_close) {
            $record->waktu_close = now();
        }
        $record->save();

        return redirect()->back()->with('success', 'Terima kasih, penilaian kepuasan Anda berhasil disimpan.');
    }

    public function getSiswaByNis(Request $request)
    {
        $siswa = Siswa::where('nis', trim((string) $request->nis))->first();
        // dd($request->);
        if ($siswa) {
            return response()->json(['success' => true, 'data' => $siswa]);
        }

        return response()->json(['success' => false, 'message' => 'NIS tidak ditemukan dalam database siswa.']);
    }

    public function getKaryawanByKode(Request $request)
    {
        $raw = trim((string) $request->input('kode_karyawan', ''));
        if ($raw === '') {
            return response()->json(['success' => false, 'message' => 'Kode karyawan atau NIP harus diisi.']);
        }

        $karyawan = $this->findKaryawanByKodeOrNip($raw);

        if (!$karyawan) {
            return response()->json([
                'success' => false,
                'message' => 'Kode karyawan atau NIP tidak ditemukan dalam data pegawai Avicenna.',
            ]);
        }

        $validEmail = filter_var($karyawan->email, FILTER_VALIDATE_EMAIL) ? $karyawan->email : '';

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $karyawan->id,
                'name' => $karyawan->name,
                'kode_karyawan' => $karyawan->kode_karyawan,
                'unit' => $karyawan->unit,
                'jenjang' => $karyawan->jenjang,
                'departemen' => $karyawan->departemen,
                'jabatan' => $karyawan->jabatan,
                'email' => $validEmail,
                'no_hp' => $karyawan->no_hp ?? '',
            ],
        ]);
    }

    public function trackFaqInteraction(Request $request)
    {
        $request->validate([
            'fq_id' => 'required|exists:featured_questions,id',
            'visitor_id' => 'required|string|max:36',
        ]);

        $exists = FqInteraction::where('featured_question_id', $request->fq_id)
            ->where('visitor_id', $request->visitor_id)
            ->exists();

        if ($exists) {
            return response()->json(['already_tracked' => true]);
        }

        FqInteraction::create([
            'featured_question_id' => $request->fq_id,
            'visitor_id' => $request->visitor_id,
            'ip_address' => $request->ip(),
            'clicked_at' => now(),
        ]);

        $fq = FeaturedQuestion::find($request->fq_id);
        $fq->increment('view_count');

        return response()->json(['tracked' => true, 'new_count' => $fq->view_count]);
    }

    public function toggleFaqVote(Request $request)
    {
        if (!Auth::check()) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $request->validate([
            'fq_id' => 'required|exists:featured_questions,id',
        ]);

        $vote = FqVote::where('featured_question_id', $request->fq_id)
            ->where('user_id', Auth::id())
            ->first();

        $fq = FeaturedQuestion::find($request->fq_id);

        if ($vote) {
            $vote->delete();
            $fq->decrement('vote_count');

            return response()->json(['voted' => false, 'new_count' => $fq->vote_count]);
        }

        FqVote::create([
            'featured_question_id' => $request->fq_id,
            'user_id' => Auth::id(),
        ]);
        $fq->increment('vote_count');

        return response()->json(['voted' => true, 'new_count' => $fq->vote_count]);
    }

    private function storeTiketKaryawan(Request $request)
    {
        $validated = $request->validate([
            'kode_karyawan' => 'required|string|max:60',
            'email' => 'required|email|max:150',
            'no_hp' => 'required|string|max:30',
            'judul_kendala' => 'required|string|max:255',
            'departemen' => 'required|string|max:50',
            'masalah_dept' => 'required|string|max:255',
            'lokasi_kendala' => 'required|string|max:250',
            'detail_kendala' => 'required|string',
            'choosefile' => 'nullable|file|mimes:jpg,jpeg,png,pdf|max:10240',
        ], [
            'kode_karyawan.required' => 'Kode karyawan harus diverifikasi terlebih dahulu.',
            'email.required' => 'Email aktif harus diisi.',
            'no_hp.required' => 'Nomor HP/WhatsApp harus diisi.',
            'departemen.required' => 'Departemen tujuan harus dipilih.',
        ]);

        $karyawan = $this->findKaryawanByKodeOrNip($validated['kode_karyawan']);
        if (!$karyawan) {
            return back()->withErrors(['kode_karyawan' => 'Kode karyawan tidak ditemukan.'])->withInput();
        }

        if (empty($karyawan->no_hp) && !empty($validated['no_hp'])) {
            $karyawan->update(['no_hp' => $validated['no_hp']]);
        }

        $path = $request->hasFile('choosefile')
            ? $request->file('choosefile')->store('tiket_karyawan', 'public')
            : null;

        $tiket = TiketKaryawan::create([
            'user_id' => $karyawan->id,
            'no_hp' => $validated['no_hp'],
            'email' => $validated['email'],
            'judul_kendala' => $validated['judul_kendala'],
            'departemen' => $validated['departemen'],
            'masalah_dept' => $validated['masalah_dept'],
            'lokasi_kendala' => $validated['lokasi_kendala'],
            'detail_kendala' => $validated['detail_kendala'],
            'status' => 'New',
            'source' => 'helpdesk',
            'filename' => $path,
        ]);

        $this->sendOpenTiketMailSafely($validated['email'], [
            'id' => $tiket->no_tiket,
            'title' => 'Open Tiket Karyawan #' . $tiket->no_tiket,
            'name' => $karyawan->name,
            'no_tiket' => $tiket->no_tiket,
            'tanggal' => $tiket->created_at->isoFormat('D MMMM YYYY, HH:mm:ss'),
            'judul_kendala' => $tiket->judul_kendala,
            'lokasi_kendala' => $tiket->lokasi_kendala,
            'detail_kendala' => $tiket->detail_kendala,
        ]);

        $admins = User::whereHas('roles', fn($q) => $q->whereIn('name', [
            'super-admin',
            'humas',
            'tata-usaha',
            'kepala-tata-usaha',
        ]))->get();

        app(NotificationDispatcher::class)->sendToUsers(
            $admins,
            new TiketKaryawanNotification($tiket, 'Tiket karyawan baru dari ' . $karyawan->name . ': ' . $tiket->judul_kendala, 'new'),
            $karyawan->id
        );

        return redirect()->route('helpdesk.home.tiket-show', ['tiket' => $tiket->no_tiket])
            ->with('success_tiket', true);
    }

    private function findKaryawanByKodeOrNip(string $raw): ?User
    {
        $normalized = preg_replace('/[\s\-]+/', '', strtoupper(trim($raw)));
        if ($normalized === '') {
            return null;
        }

        return User::whereRaw(
            "REPLACE(REPLACE(UPPER(TRIM(COALESCE(kode_karyawan, ''))), ' ', ''), '-', '') = ?",
            [$normalized]
        )->first();
    }

    private function resolvePublicTicket(string $noTiket): ?array
    {
        if (str_starts_with(strtoupper($noTiket), 'EMP-')) {
            $record = TiketKaryawan::with(['user', 'admin', 'pic', 'progres' => fn($q) => $q->with('user')->latest()])
                ->where('no_tiket', $noTiket)
                ->first();

            if (!$record) {
                return null;
            }

            return [
                'id' => $record->id,
                'type' => 'karyawan',
                'no_tiket' => $record->no_tiket,
                'status' => $record->status,
                'pengirim' => 'Karyawan',
                'nama' => $record->user?->name ?? 'Karyawan',
                'email' => $record->email ?: $record->user?->email,
                'no_hp' => $record->no_hp ?: $record->user?->no_hp,
                'judul_kendala' => $record->judul_kendala,
                'kategori' => trim(($record->departemen ?? '') . ($record->masalah_dept ? ' • ' . $record->masalah_dept : '')),
                'lokasi_kendala' => $record->lokasi_kendala,
                'detail_kendala' => $record->detail_kendala,
                'attachment_url' => $record->filename ? '/storage/' . ltrim($record->filename, '/') : null,
                'pic_name' => $record->pic?->name ?? $record->admin?->name ?? 'Menunggu Penugasan',
                'rating' => $record->rating,
                'deskripsi_penilaian' => $record->deskripsi_penilaian,
                'created_at' => $record->created_at?->toIso8601String(),
                'progres' => $record->progres->map(fn($p) => [
                    'id' => $p->id,
                    'penanganan' => $p->keterangan,
                    'author' => $p->user?->name ?? 'Tim Support',
                    'attachment_url' => $p->filename ? '/storage/' . ltrim($p->filename, '/') : null,
                    'created_at' => $p->created_at?->toIso8601String(),
                ])->values()->toArray(),
            ];
        }

        $record = Tiket::with(['first_pic', 'pic', 'option', 'progres' => fn($q) => $q->latest()])
            ->where('no_tiket', $noTiket)
            ->first();

        if (!$record) {
            return null;
        }

        return [
            'id' => $record->id,
            'type' => 'aqr',
            'no_tiket' => $record->no_tiket,
            'status' => $record->status,
            'pengirim' => $record->pengirim,
            'nama' => $record->nama,
            'email' => $record->email,
            'no_hp' => $record->no_hp,
            'judul_kendala' => $record->judul_kendala,
            'kategori' => $record->option?->nama_option ?? $record->masalah_dept,
            'lokasi_kendala' => $record->lokasi_kendala ?: $record->lokasi_sekolah,
            'detail_kendala' => $record->detail_kendala,
            'attachment_url' => $record->filename ? '/' . ltrim($record->filename, '/') : null,
            'pic_name' => $record->pic?->name ?? $record->first_pic?->name ?? 'Menunggu Penugasan',
            'rating' => $record->rating,
            'deskripsi_penilaian' => $record->deskripsi_penilaian,
            'created_at' => $record->created_at?->toIso8601String(),
            'progres' => $record->progres->map(fn($p) => [
                'id' => $p->id,
                'penanganan' => $p->penanganan,
                'author' => $record->pic?->name ?? $record->first_pic?->name ?? 'Admin AQR',
                'attachment_url' => $p->fotopengerjaan ? '/' . ltrim($p->fotopengerjaan, '/') : null,
                'created_at' => $p->created_at?->toIso8601String(),
            ])->values()->toArray(),
        ];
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

    private function sendOpenTiketMailSafely(?string $email, array $data): void
    {
        if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        try {
            Mail::to($email)->send(new OpenTiketMail($data));
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
