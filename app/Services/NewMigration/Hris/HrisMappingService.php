<?php

namespace App\Services\NewMigration\Hris;

use App\Models\NewMigration\HrisMapping;
use App\Models\User;
use Illuminate\Support\Str;

class HrisMappingService
{
    /** @var array<int, array<string, mixed>> */
    private const DEFAULT_UNIT_MAPPINGS = [
        ['hris_ref_id' => 1, 'hris_label' => 'BPS', 'iav_unit' => 'BPS', 'iav_jenjang' => 'BPS', 'iav_departemen' => 'Staff', 'iav_default_role' => 'bps'],
        ['hris_ref_id' => 2, 'hris_label' => 'KB PAMULANG', 'iav_unit' => 'Pamulang', 'iav_jenjang' => 'KB', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 3, 'hris_label' => 'TK PAMULANG', 'iav_unit' => 'Pamulang', 'iav_jenjang' => 'TK', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 4, 'hris_label' => 'SD PAMULANG', 'iav_unit' => 'Pamulang', 'iav_jenjang' => 'SD', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 5, 'hris_label' => 'TK JAGAKARSA', 'iav_unit' => 'Jagakarsa', 'iav_jenjang' => 'TK', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 6, 'hris_label' => 'SD JAGAKARSA', 'iav_unit' => 'Jagakarsa', 'iav_jenjang' => 'SD', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 7, 'hris_label' => 'SMP JAGAKARSA', 'iav_unit' => 'Jagakarsa', 'iav_jenjang' => 'SMP', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 8, 'hris_label' => 'SMA JAGAKARSA', 'iav_unit' => 'Jagakarsa', 'iav_jenjang' => 'SMA', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 9, 'hris_label' => 'SD CINERE', 'iav_unit' => 'Cinere', 'iav_jenjang' => 'SD', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 10, 'hris_label' => 'SMP CINERE', 'iav_unit' => 'Cinere', 'iav_jenjang' => 'SMP', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 11, 'hris_label' => 'SMA CINERE', 'iav_unit' => 'Cinere', 'iav_jenjang' => 'SMA', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 13, 'hris_label' => 'TKIA (YPIA)', 'iav_unit' => 'YPIA', 'iav_jenjang' => 'TK', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
        ['hris_ref_id' => 14, 'hris_label' => 'SDIA (YPIA)', 'iav_unit' => 'YPIA', 'iav_jenjang' => 'SD', 'iav_departemen' => 'Guru', 'iav_default_role' => 'guru'],
    ];

    /** @var array<string, HrisMapping>|null */
    private ?array $unitMappingCache = null;

    public function ensureDefaultMappings(): void
    {
        foreach (self::DEFAULT_UNIT_MAPPINGS as $item) {
            HrisMapping::firstOrCreate(
                [
                    'mapping_type' => 'unit',
                    'hris_label' => $item['hris_label'],
                ],
                $item + [
                    'mapping_type' => 'unit',
                    'is_active' => true,
                ]
            );
        }

        $this->unitMappingCache = null;
    }

    /**
     * Memetakan field mentah HRIS ke format standar tabel users IAV.
     *
     * @param  array<string, mixed>  $row
     * @return array{unit: string, jenjang: ?string, departemen: string, jabatan: string, default_role: string, dept_id: ?int}
     */
    public function resolveForEmployee(array $row): array
    {
        $mappings = $this->getUnitMappings();
        $rawUnit = strtoupper(trim((string) ($row['unit'] ?? '')));
        $mapping = $mappings[$rawUnit] ?? null;

        $unit = $mapping?->iav_unit ?: $this->inferUnitFallback($rawUnit);
        $jenjang = $mapping?->iav_jenjang ?: $this->inferJenjangFallback($rawUnit);
        $jabatan = $this->resolveJabatan($row);

        [$departemen, $role] = $this->inferDepartemenAndRole(
            $jabatan,
            (string) ($row['jabatan'] ?? ''),
            $mapping?->iav_departemen ?: 'Staff',
            $mapping?->iav_default_role ?: 'staff'
        );

        return [
            'unit' => $unit,
            'jenjang' => $jenjang,
            'departemen' => $departemen,
            'jabatan' => $jabatan,
            'default_role' => $role,
            'dept_id' => $mapping?->iav_dept_id,
        ];
    }

    public function formatIavName(string $rawName): string
    {
        $trimmed = preg_replace('/\s+/', ' ', trim($rawName)) ?? '';
        if ($trimmed === '') {
            return '';
        }

        // Rapikan spasi setelah koma sebelum title-casing
        $trimmed = preg_replace('/\s*,\s*/', ', ', $trimmed) ?? $trimmed;
        $titled = Str::title(mb_strtolower($trimmed, 'UTF-8'));

        // Pertahankan huruf kapital standar pada singkatan gelar umum
        $degrees = [
            'S.pd.i' => 'S.Pd.I',
            'S.pd' => 'S.Pd',
            'M.pd' => 'M.Pd',
            'S.psi' => 'S.Psi',
            'M.psi' => 'M.Psi',
            'S.kom' => 'S.Kom',
            'M.kom' => 'M.Kom',
            'S.si' => 'S.Si',
            'M.si' => 'M.Si',
            'S.sos' => 'S.Sos',
            'S.hum' => 'S.Hum',
            'S.ag' => 'S.Ag',
            'S.e' => 'S.E',
            'S.h' => 'S.H',
            'S.t' => 'S.T',
        ];

        return str_ireplace(array_keys($degrees), array_values($degrees), $titled);
    }

    public function generateUniqueUsername(string $name, ?int $ignoreUserId = null): string
    {
        $base = Str::of($name)
            ->lower()
            ->replaceMatches('/[^a-z0-9\s._]+/', '')
            ->trim()
            ->replaceMatches('/\s+/', '_')
            ->limit(45, '')
            ->value();

        if ($base === '') {
            $base = 'user_hris';
        }

        $candidate = $base;
        $counter = 1;

        while (
            User::where('username', $candidate)
                ->when($ignoreUserId !== null, fn ($q) => $q->where('id', '!=', $ignoreUserId))
                ->exists()
        ) {
            $counter++;
            $candidate = "{$base}_{$counter}";
        }

        return $candidate;
    }

    /**
     * @return array<string, HrisMapping>
     */
    private function getUnitMappings(): array
    {
        if ($this->unitMappingCache === null) {
            $this->ensureDefaultMappings();
            $this->unitMappingCache = HrisMapping::where('mapping_type', 'unit')
                ->where('is_active', true)
                ->get()
                ->keyBy(fn (HrisMapping $m) => strtoupper(trim($m->hris_label)))
                ->all();
        }

        return $this->unitMappingCache;
    }

    private function resolveJabatan(array $row): string
    {
        $posisi = trim((string) ($row['posisi'] ?? ''));
        $jabatan = trim((string) ($row['jabatan'] ?? ''));

        if ($posisi !== '') {
            return $posisi;
        }

        return $jabatan !== '' ? $jabatan : 'Staff';
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function inferDepartemenAndRole(string $posisi, string $rawJabatan, string $fallbackDept, string $fallbackRole): array
    {
        $combined = mb_strtolower(trim($posisi . ' ' . $rawJabatan), 'UTF-8');

        $rules = [
            ['keywords' => ['wakil kurikulum', 'wakakur', 'bid. kurikulum'], 'dept' => 'Kurikulum', 'role' => 'wakakur'],
            ['keywords' => ['wakil kesiswaan', 'wakasis', 'bid. kesiswaan'], 'dept' => 'Kesiswaan', 'role' => 'wakasis'],
            ['keywords' => ['kepala sekolah'], 'dept' => 'Kepala Sekolah', 'role' => 'kepala-sekolah'],
            ['keywords' => ['kepala psikolog'], 'dept' => 'BK', 'role' => 'kepala-psikolog'],
            ['keywords' => ['psikolog', 'konselor', 'guru bk', 'bimbingan konseling'], 'dept' => 'BK', 'role' => 'psikolog'],
            ['keywords' => ['kepala tata usaha', 'kepala tu'], 'dept' => 'Tata Usaha', 'role' => 'kepala-tata-usaha'],
            ['keywords' => ['tata usaha', 'admin tu', 'administrasi'], 'dept' => 'Tata Usaha', 'role' => 'tata-usaha'],
            ['keywords' => ['humas', 'komunikasi', 'public relation'], 'dept' => 'Humas', 'role' => 'humas'],
            ['keywords' => ['keuangan', 'finance', 'accounting', 'tax', 'kasir'], 'dept' => 'Keuangan', 'role' => 'staff'],
            ['keywords' => ['perpustakaan', 'pustakawan'], 'dept' => 'Perpustakaan', 'role' => 'staff'],
            ['keywords' => ['uks', 'kesehatan', 'perawat', 'dokter'], 'dept' => 'Kesehatan', 'role' => 'staff'],
            ['keywords' => ['satpam', 'security', 'keamanan'], 'dept' => 'Operasional', 'role' => 'satpam'],
            ['keywords' => ['kebersihan', 'ob', 'office boy', 'driver', 'supir', 'teknisi', 'sarpra', 'sarpras'], 'dept' => 'Operasional', 'role' => 'staff'],
            ['keywords' => ['guru', 'wali kelas', 'tenaga pendidik', 'pengajar'], 'dept' => 'Guru', 'role' => 'guru'],
        ];

        foreach ($rules as $rule) {
            foreach ($rule['keywords'] as $keyword) {
                if (str_contains($combined, $keyword)) {
                    return [$rule['dept'], $rule['role']];
                }
            }
        }

        return [$fallbackDept, $fallbackRole];
    }

    private function inferUnitFallback(string $rawUnit): string
    {
        return match (true) {
            str_contains($rawUnit, 'CINERE') => 'Cinere',
            str_contains($rawUnit, 'JAGAKARSA') => 'Jagakarsa',
            str_contains($rawUnit, 'PAMULANG') => 'Pamulang',
            str_contains($rawUnit, 'YPIA') => 'YPIA',
            default => 'BPS',
        };
    }

    private function inferJenjangFallback(string $rawUnit): ?string
    {
        foreach (['KB', 'TK', 'SD', 'SMP', 'SMA', 'BPS'] as $jenjang) {
            if (str_contains($rawUnit, $jenjang)) {
                return $jenjang;
            }
        }

        return null;
    }
}
