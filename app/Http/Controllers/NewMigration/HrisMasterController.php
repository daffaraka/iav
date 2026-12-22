<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\Departement;
use App\Models\NewMigration\HrisEmployee;
use App\Models\NewMigration\HrisMapping;
use App\Models\NewMigration\HrisSyncLog;
use App\Models\User;
use App\Services\NewMigration\Hris\HrisEmployeeSyncService;
use App\Services\NewMigration\Hris\HrisMappingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;
use Throwable;

class HrisMasterController extends Controller
{
    public function __construct(
        private readonly HrisEmployeeSyncService $syncService,
        private readonly HrisMappingService $mappingService,
    ) {}

    public function index(): Response
    {
        $this->mappingService->ensureDefaultMappings();

        $employees = HrisEmployee::with('user:id,name,username,email,kode_karyawan,is_active,hris_employee_id')
            ->orderBy('karyawan_id')
            ->get();

        $readyToImport = HrisEmployee::eligibleForProvisioning()
            ->whereDoesntHave('user')
            ->orderBy('unit')
            ->orderBy('nama')
            ->get()
            ->map(function (HrisEmployee $emp) {
                $resolved = $this->mappingService->resolveForEmployee($emp->toArray());

                return [
                    'id' => $emp->id,
                    'karyawan_id' => $emp->karyawan_id,
                    'pin' => $emp->pin,
                    'nik' => $emp->nik,
                    'nama' => $emp->nama,
                    'formatted_name' => $this->mappingService->formatIavName($emp->nama),
                    'email' => $emp->email,
                    'hp' => $emp->hp ?: $emp->telp,
                    'raw_unit' => $emp->unit,
                    'raw_posisi' => $emp->posisi ?: $emp->jabatan,
                    'iav_unit' => $resolved['unit'],
                    'iav_jenjang' => $resolved['jenjang'],
                    'iav_departemen' => $resolved['departemen'],
                    'iav_jabatan' => $resolved['jabatan'],
                    'iav_default_role' => $resolved['default_role'],
                ];
            })
            ->values();

        $unmatchedUsers = User::with('roles:id,name')
            ->whereNull('hris_karyawan_id')
            ->where('is_hris_managed', true)
            ->orderBy('name')
            ->get(['id', 'kode_karyawan', 'name', 'username', 'email', 'unit', 'jenjang', 'departemen', 'jabatan', 'is_active', 'is_hris_managed']);

        $mappings = HrisMapping::with('departement:id,nama_dept')
            ->orderBy('hris_ref_id')
            ->orderBy('hris_label')
            ->get();

        $syncLogs = HrisSyncLog::with('triggeredByUser:id,name')
            ->latest('id')
            ->limit(25)
            ->get();

        $summary = [
            'total_hris' => $employees->count(),
            'aktif_hris' => $employees->where('st_kerja', 'AKTIF')->count(),
            'non_aktif_hris' => $employees->where('st_kerja', '!=', 'AKTIF')->count(),
            'total_users' => User::count(),
            'linked_users' => User::whereNotNull('hris_karyawan_id')->count(),
            'inactive_users' => User::where('is_active', false)->count(),
            'ready_to_import' => $readyToImport->count(),
            'unmatched_users' => $unmatchedUsers->count(),
            'last_sync' => HrisSyncLog::where('status', 'success')->where('is_dry_run', false)->latest('id')->first(),
        ];

        return Inertia::render('NewMigration/MasterData/HrisMasterIndex', [
            'summary' => $summary,
            'employees' => $employees,
            'readyToImport' => $readyToImport,
            'unmatchedUsers' => $unmatchedUsers,
            'mappings' => $mappings,
            'syncLogs' => $syncLogs,
            'roles' => Role::orderBy('name')->pluck('name')->values(),
            'departements' => Departement::orderBy('nama_dept')->get(['id', 'nama_dept']),
            'dryRunPreview' => session('hris_dry_run_preview'),
        ]);
    }

    public function sync(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'mode' => 'required|in:full,incremental',
            'dry_run' => 'required|boolean',
            'auto_create' => 'nullable|boolean',
            'since' => 'nullable|string|max:30',
        ]);

        try {
            $result = $this->syncService->syncFromApi(
                dryRun: (bool) $validated['dry_run'],
                mode: (string) $validated['mode'],
                updatedSince: $validated['since'] ?? null,
                triggeredBy: Auth::id(),
                autoCreateUsers: (bool) ($validated['auto_create'] ?? false),
            );

            $stats = $result['stats'];

            if ($validated['dry_run']) {
                return redirect()
                    ->route('hris-master.index')
                    ->with('hris_dry_run_preview', $stats)
                    ->with('success', "Simulasi (Dry-Run) selesai: {$stats['user_matched']} tertaut, {$stats['user_updated']} berubah, " . count($stats['eligible_new_users']) . ' siap import.');
            }

            return redirect()
                ->route('hris-master.index')
                ->with('success', "Sinkronisasi HRIS selesai: {$stats['user_matched']} user tertaut, {$stats['user_updated']} diperbarui, {$stats['user_created']} dibuat, {$stats['user_deactivated']} dinonaktifkan.");
        } catch (Throwable $e) {
            return redirect()
                ->route('hris-master.index')
                ->with('error', 'Gagal sinkronisasi HRIS: ' . $e->getMessage());
        }
    }

    public function provision(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'employee_ids' => 'required|array|min:1',
            'employee_ids.*' => 'integer|exists:hris_employees,id',
            'role' => 'nullable|string|exists:roles,name',
        ]);

        $employees = HrisEmployee::whereIn('id', $validated['employee_ids'])
            ->whereDoesntHave('user')
            ->get();

        $created = 0;
        $overrides = ! empty($validated['role']) ? ['role' => $validated['role']] : [];

        foreach ($employees as $employee) {
            $this->syncService->provisionUserFromHris($employee, $overrides);
            $created++;
        }

        return redirect()
            ->route('hris-master.index')
            ->with('success', "Berhasil membuat {$created} akun user IAV dari master data HRIS.");
    }

    public function link(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
            'action' => 'required|in:link,mark_non_hris',
            'hris_employee_id' => 'required_if:action,link|nullable|integer|exists:hris_employees,id',
        ]);

        $user = User::findOrFail($validated['user_id']);

        if ($validated['action'] === 'mark_non_hris') {
            $user->update([
                'is_hris_managed' => false,
                'st_kerja' => 'NON-HRIS',
            ]);

            return redirect()
                ->route('hris-master.index')
                ->with('success', "User {$user->name} ditandai sebagai akun Non-HRIS (sistem/lokal).");
        }

        $employee = HrisEmployee::findOrFail($validated['hris_employee_id']);
        $this->syncService->linkExistingUser($user, $employee);

        return redirect()
            ->route('hris-master.index')
            ->with('success', "User {$user->name} berhasil ditautkan ke data HRIS {$employee->nama} ({$employee->nik}).");
    }

    public function updateMapping(Request $request, HrisMapping $mapping): RedirectResponse
    {
        $validated = $request->validate([
            'iav_unit' => 'required|string|max:50',
            'iav_jenjang' => 'nullable|string|max:20',
            'iav_dept_id' => 'nullable|integer|exists:departements,id',
            'iav_departemen' => 'required|string|max:100',
            'iav_default_role' => 'required|string|max:60',
            'is_active' => 'required|boolean',
        ]);

        $mapping->update($validated);

        return redirect()
            ->route('hris-master.index')
            ->with('success', "Mapping unit HRIS '{$mapping->hris_label}' berhasil diperbarui.");
    }
}
