<?php

namespace App\Http\Controllers;

use App\Models\MasterSiswa;
use App\Models\Sekolah;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class MasterSiswaController extends Controller
{
    private const MANAGE_ROLES = ['super-admin', 'humas', 'direktur', 'koordinator'];

    private const FILTER_CACHE_KEY = 'master_siswa_filter_options_v1';

    private const SORTABLE_COLUMNS = ['nis', 'nama', 'jenjang', 'kelas', 'jenis_kelamin', 'status'];

    private const ALLOWED_PER_PAGE = [10, 20, 50, 100];

    /**
     * Display a paginated, filtered listing with minimal selected columns.
     */
    public function index(Request $request)
    {
        $sort = (string) $request->input('sort', 'nama');
        if (!in_array($sort, self::SORTABLE_COLUMNS, true)) {
            $sort = 'nama';
        }
        $direction = strtolower((string) $request->input('direction', 'asc')) === 'desc' ? 'desc' : 'asc';

        $perPage = (int) $request->input('per_page', 20);
        if (!in_array($perPage, self::ALLOWED_PER_PAGE, true)) {
            $perPage = 20;
        }

        return Inertia::render('MasterSiswa/Index', [
            'siswa' => fn () => $this->buildFilteredQuery($request)
                ->orderBy($sort, $direction)
                ->orderBy('id', 'asc')
                ->paginate($perPage)
                ->withQueryString(),
            'filters' => fn () => [
                'search' => (string) $request->input('search', ''),
                'unit' => (string) $request->input('unit', ''),
                'sekolah_id' => (string) $request->input('sekolah_id', ''),
                'jenjang' => (string) $request->input('jenjang', ''),
                'kelas' => (string) $request->input('kelas', ''),
                'sub_kelas' => (string) $request->input('sub_kelas', ''),
                'jenis_kelamin' => (string) $request->input('jenis_kelamin', ''),
                'status' => (string) $request->input('status', ''),
                'tahun_ajaran' => (string) $request->input('tahun_ajaran', ''),
                'sort' => $sort,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
            'filterOptions' => fn () => $this->buildFilterOptions(),
            'canManage' => fn () => $this->userCanManage(),
        ]);
    }

    private function buildFilteredQuery(Request $request)
    {
        $query = MasterSiswa::query()
            ->select([
                'id',
                'nis',
                'nisn',
                'nama',
                'jenjang',
                'kelas',
                'sub_kelas',
                'jenis_kelamin',
                'status',
                'sekolah_id',
            ])
            ->with('sekolah:id,nama_sekolah');

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('nis', 'like', "%{$search}%")
                    ->orWhere('nisn', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('nama_orang_tua', 'like', "%{$search}%");
            });
        }

        if ($request->filled('unit')) {
            $unit = (string) $request->input('unit');
            $query->whereHas('sekolah', fn ($q) => $q->where('unit', $unit));
        }

        foreach (['sekolah_id', 'jenjang', 'kelas', 'sub_kelas', 'jenis_kelamin', 'status', 'tahun_ajaran'] as $field) {
            if ($request->filled($field)) {
                $query->where($field, $request->input($field));
            }
        }

        return $query;
    }

    /**
     * Display the specified resource.
     */
    public function show(MasterSiswa $siswa)
    {
        $siswa->load('sekolah:id,nama_sekolah,unit,jenjang,alamat');

        return Inertia::render('MasterSiswa/MasterSiswaShow', [
            'siswa' => $siswa,
            'canManage' => $this->userCanManage(),
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(MasterSiswa $siswa)
    {
        $siswa->load('sekolah:id,nama_sekolah,unit,jenjang');

        $sekolahs = Sekolah::orderBy('unit')
            ->orderBy('nama_sekolah')
            ->get(['id', 'nama_sekolah', 'unit', 'jenjang']);

        return Inertia::render('MasterSiswa/MasterSiswaEdit', [
            'siswa' => $siswa,
            'sekolahs' => $sekolahs,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, MasterSiswa $siswa)
    {
        $validated = $request->validate([
            'nama' => 'required|string|max:255',
            'nisn' => ['nullable', 'string', 'max:50', Rule::unique('master_siswas', 'nisn')->ignore($siswa->id)],
            'nis' => ['nullable', 'string', 'max:50', Rule::unique('master_siswas', 'nis')->ignore($siswa->id)],
            'nama_orang_tua' => 'required|string|max:255',
            'nama_ayah' => 'nullable|string|max:255',
            'nama_ibu' => 'nullable|string|max:255',
            'tempat_lahir' => 'required|string|max:100',
            'tanggal_lahir' => 'nullable|date',
            'jenis_kelamin' => 'required|string|max:30',
            'agama' => 'required|string|max:50',
            'alamat' => 'required|string|max:500',
            'no_hp' => 'required|string|max:30',
            'email' => 'nullable|email|max:255',
            'tahun_ajaran' => 'nullable|string|max:30',
            'jenjang' => 'required|string|max:30',
            'kelas' => 'nullable|string|max:30',
            'sub_kelas' => 'nullable|string|max:30',
            'angkatan' => 'nullable|string|max:30',
            'jurusan' => 'nullable|string|max:100',
            'status' => 'nullable|string|max:50',
            'asal_sekolah' => 'nullable|string|max:255',
            'sekolah_id' => 'required|exists:sekolahs,id',
            'foto' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        if ($request->hasFile('foto')) {
            if ($siswa->foto && Storage::disk('public')->exists($siswa->foto)) {
                Storage::disk('public')->delete($siswa->foto);
            }
            $validated['foto'] = $request->file('foto')->store('siswa-foto', 'public');
        } else {
            unset($validated['foto']);
        }

        $siswa->update($validated);
        Cache::forget(self::FILTER_CACHE_KEY);

        return redirect()->route('siswa.show', $siswa->id)
            ->with('success', 'Data siswa berhasil diperbarui.');
    }

    public function generateQrCode(MasterSiswa $siswa)
    {
        $name = $siswa->nis;

        return response()->streamDownload(function () use ($name) {
            echo file_get_contents('https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' . $name);
        }, $siswa->nis . '-' . $siswa->nama . '-' . $siswa->kelas . '.png');
    }

    private function buildFilterOptions(): array
    {
        return Cache::remember(self::FILTER_CACHE_KEY, 300, function (): array {
            $sekolahs = Sekolah::orderBy('unit')
                ->orderBy('nama_sekolah')
                ->get(['id', 'nama_sekolah', 'unit', 'jenjang']);

            $units = $sekolahs->pluck('unit')->filter()->unique()->values()->all();

            $distinctValues = fn (string $column) => MasterSiswa::query()
                ->whereNotNull($column)
                ->where($column, '!=', '')
                ->distinct()
                ->orderBy($column)
                ->pluck($column)
                ->values()
                ->all();

            return [
                'units' => $units,
                'sekolahs' => $sekolahs,
                'jenjang' => $distinctValues('jenjang'),
                'kelas' => $distinctValues('kelas'),
                'sub_kelas' => $distinctValues('sub_kelas'),
                'jenis_kelamin' => $distinctValues('jenis_kelamin'),
                'status' => $distinctValues('status'),
                'tahun_ajaran' => $distinctValues('tahun_ajaran'),
            ];
        });
    }

    private function userCanManage(): bool
    {
        $user = Auth::user();

        return $user !== null && $user->hasAnyRole(self::MANAGE_ROLES);
    }
}
