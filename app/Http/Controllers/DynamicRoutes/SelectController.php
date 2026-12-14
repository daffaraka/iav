<?php

namespace App\Http\Controllers\DynamicRoutes;

use App\Models\User;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;

class SelectController extends Controller
{
    private const ALL_UNITS = ['BPS', 'Cinere', 'Jagakarsa', 'Pamulang'];

    private const CROSS_UNIT_BPS_DEPARTMENTS = [
        'Psikolog',
        'Keuangan',
        'Staf Sarpra',
        'Teknisi',
        'Humas',
    ];

    public function getPicByDept(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json([], 401);
        }

        $departemen = trim((string) $request->input('departemen'));
        if ($departemen === '') {
            return response()->json([]);
        }

        $units = $this->resolveAllowedUnits($user, $departemen);
        $config = $this->getDepartmentFilterConfig()[$departemen] ?? null;

        $query = User::query()
            ->whereIn('unit', $units)
            ->where(function ($q) use ($config, $departemen) {
                if ($config === null) {
                    $q->where('jabatan', 'LIKE', "%{$departemen}%")
                        ->orWhere('departemen', $departemen);
                    return;
                }

                $hasCondition = false;

                if (!empty($config['roles'])) {
                    $q->whereHas('roles', function ($roleQuery) use ($config) {
                        $roleQuery->whereIn('name', $config['roles']);
                    });
                    $hasCondition = true;
                }

                if (!empty($config['departemen'])) {
                    $method = $hasCondition ? 'orWhereIn' : 'whereIn';
                    $q->{$method}('departemen', $config['departemen']);
                    $hasCondition = true;
                }

                foreach ($config['jabatan_likes'] ?? [] as $pattern) {
                    $method = $hasCondition ? 'orWhere' : 'where';
                    $q->{$method}('jabatan', 'LIKE', "%{$pattern}%");
                    $hasCondition = true;
                }
            });

        $pics = $query
            ->select('id', 'name', 'departemen', 'jabatan', 'unit')
            ->orderBy('unit')
            ->orderBy('name')
            ->get();

        return response()->json($pics);
    }

    private function resolveAllowedUnits(User $user, string $departemen): array
    {
        if (
            $user->unit === 'BPS' ||
            $user->hasAnyRole(['super-admin', 'admin', 'humas'])
        ) {
            return self::ALL_UNITS;
        }

        $units = $user->unit ? [$user->unit] : [];

        // Unit BPS (mis. Psikolog lintas unit seperti Prapti & tim support pusat) dapat dipilih dari semua unit
        if (in_array($departemen, self::CROSS_UNIT_BPS_DEPARTMENTS, true)) {
            $units[] = 'BPS';
        }

        return array_values(array_unique($units));
    }

    /**
     * Mapping setiap opsi dropdown departemen AQR ke kombinasi role, departemen, dan pola jabatan di tabel users.
     */
    private function getDepartmentFilterConfig(): array
    {
        return [
            'Wakil Kurikulum' => [
                'roles' => ['wakakur'],
                'departemen' => ['Kurikulum'],
                'jabatan_likes' => ['Wakil Kurikulum', 'Wakakur'],
            ],
            'Wakil Kesiswaan' => [
                'roles' => ['wakasis'],
                'departemen' => ['Kesiswaan'],
                'jabatan_likes' => ['Wakil Kesiswaan', 'Wakasis'],
            ],
            'Guru Kelas' => [
                'roles' => ['wali-kelas'],
                'jabatan_likes' => ['Guru Kelas'],
            ],
            'Psikolog' => [
                'roles' => ['psikolog', 'kepala-psikolog'],
                'jabatan_likes' => ['Psikolog'],
            ],
            'Guru BK' => [
                'jabatan_likes' => ['Guru BK'],
            ],
            'Keuangan' => [
                'departemen' => ['Keuangan'],
                'jabatan_likes' => ['Keuangan', 'Finance', 'Accounting', 'Account Payable', 'Tax'],
            ],
            'Staf Sarpra' => [
                'jabatan_likes' => ['Sarpra', 'General Affair', 'Pemeliharaan', 'Operasional & Fasilitas'],
            ],
            'Tata Usaha' => [
                'roles' => ['tata-usaha', 'kepala-tata-usaha'],
                'departemen' => ['Tata Usaha'],
                'jabatan_likes' => ['Tata Usaha', 'Staf Admin KB', 'Staf Admin TKIA', 'Staf Admin SDIA', 'Pusat Data & Layanan Administrasi'],
            ],
            'Teknisi' => [
                'jabatan_likes' => ['Teknisi', 'IT Support', 'Pemeliharaan'],
            ],
            'Humas' => [
                'roles' => ['humas'],
                'departemen' => ['Humas'],
                'jabatan_likes' => ['Humas', 'Public Relation', 'Branding & Transformasi Digital'],
            ],
            'Koperasi' => [
                'departemen' => ['Koperasi'],
                'jabatan_likes' => ['Koperasi'],
            ],
        ];
    }
}
