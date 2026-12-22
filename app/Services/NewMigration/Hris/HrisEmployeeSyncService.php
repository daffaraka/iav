<?php

namespace App\Services\NewMigration\Hris;

use App\Models\NewMigration\HrisEmployee;
use App\Models\NewMigration\HrisSyncLog;
use App\Models\User;
use App\Services\Audit\AuditTrailService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;
use Throwable;

class HrisEmployeeSyncService
{
    public function __construct(
        private readonly HrisApiClientService $apiClient,
        private readonly HrisMappingService $mappingService,
        private readonly AuditTrailService $auditTrail,
    ) {}

    /**
     * Menarik data dari API HRIS dan menyinkronkannya ke hris_employees dan users.
     *
     * @return array<string, mixed>
     */
    public function syncFromApi(
        bool $dryRun = false,
        string $mode = 'full',
        ?string $updatedSince = null,
        ?int $triggeredBy = null,
        bool $autoCreateUsers = false,
    ): array {
        $payload = $this->apiClient->fetchAllEmployees(
            status: 'ALL',
            updatedSince: $mode === 'incremental' ? $updatedSince : null,
            perPage: 200
        );

        return $this->syncFromRecords(
            records: $payload['data'] ?? [],
            dryRun: $dryRun,
            mode: $mode,
            source: 'api',
            updatedSince: $updatedSince,
            triggeredBy: $triggeredBy,
            autoCreateUsers: $autoCreateUsers
        );
    }

    /**
     * Menyinkronkan array record HRIS (dari API maupun file JSON) ke database lokal.
     *
     * @param  array<int, array<string, mixed>>  $records
     * @return array<string, mixed>
     */
    public function syncFromRecords(
        array $records,
        bool $dryRun = false,
        string $mode = 'full',
        string $source = 'api',
        ?string $updatedSince = null,
        ?int $triggeredBy = null,
        bool $autoCreateUsers = false,
    ): array {
        $this->mappingService->ensureDefaultMappings();
        $startedAt = now();

        $log = HrisSyncLog::create([
            'sync_mode' => $mode,
            'status' => 'running',
            'is_dry_run' => $dryRun,
            'triggered_by' => $triggeredBy,
            'source' => $source,
            'since_timestamp' => $updatedSince,
            'total_fetched' => count($records),
            'started_at' => $startedAt,
        ]);

        try {
            $stats = $dryRun
                ? $this->analyzeRecords($records, $autoCreateUsers)
                : $this->persistRecords($records, $autoCreateUsers);

            $log->update([
                'status' => 'success',
                'hris_created_count' => $stats['hris_created'],
                'hris_updated_count' => $stats['hris_updated'],
                'user_matched_count' => $stats['user_matched'],
                'user_updated_count' => $stats['user_updated'],
                'user_created_count' => $stats['user_created'],
                'user_deactivated_count' => $stats['user_deactivated'],
                'conflict_count' => count($stats['conflicts']),
                'summary' => $stats['summary'],
                'finished_at' => now(),
            ]);

            if (! $dryRun) {
                $this->auditTrail->log(
                    module: 'iam',
                    event: 'hris_sync_completed',
                    description: "Sinkronisasi HRIS ({$mode}) selesai: {$stats['user_matched']} user tertaut, {$stats['user_updated']} diperbarui, {$stats['user_created']} dibuat, {$stats['user_deactivated']} dinonaktifkan.",
                    subject: $log,
                );
            }

            return [
                'log' => $log->fresh(),
                'stats' => $stats,
            ];
        } catch (Throwable $e) {
            $log->update([
                'status' => 'failed',
                'error_message' => $e->getMessage(),
                'finished_at' => now(),
            ]);

            throw $e;
        }
    }

    /**
     * Membuat akun User baru dari record HrisEmployee mengikuti format standar IAV.
     *
     * @param  array<string, mixed>  $overrides
     */
    public function provisionUserFromHris(HrisEmployee $employee, array $overrides = []): User
    {
        if ($employee->user()->exists()) {
            return $employee->user()->firstOrFail();
        }

        $raw = $employee->toArray();
        $resolved = $this->mappingService->resolveForEmployee($raw);
        $formattedName = $this->mappingService->formatIavName($employee->nama);
        $email = $this->resolveAvailableEmail($employee->email);
        $roleName = (string) ($overrides['role'] ?? $resolved['default_role']);

        $user = DB::transaction(function () use ($employee, $resolved, $formattedName, $email, $roleName, $overrides) {
            $user = User::create([
                'hris_employee_id' => $employee->id,
                'hris_karyawan_id' => $employee->karyawan_id,
                'hris_pin' => $employee->pin,
                'kode_karyawan' => $employee->nik ?: null,
                'name' => $formattedName ?: $employee->nama,
                'username' => $this->mappingService->generateUniqueUsername($formattedName ?: $employee->nama),
                'email' => $email,
                'password' => Hash::make((string) ($overrides['password'] ?? config('services.hris.default_password', 'Avicenna123!'))),
                'unit' => (string) ($overrides['unit'] ?? $resolved['unit']),
                'jenjang' => $overrides['jenjang'] ?? $resolved['jenjang'],
                'departemen' => (string) ($overrides['departemen'] ?? $resolved['departemen']),
                'dept_id' => $overrides['dept_id'] ?? $resolved['dept_id'],
                'no_hp' => $this->resolvePhone($employee->hp, $employee->telp),
                'jabatan' => (string) ($overrides['jabatan'] ?? $resolved['jabatan']),
                'st_kerja' => $employee->st_kerja ?: 'AKTIF',
                'jenis_karyawan' => $employee->jenis_karyawan,
                'is_active' => $employee->st_kerja === 'AKTIF',
                'is_hris_managed' => true,
                'tgl_masuk' => $employee->tgl_masuk,
                'tgl_keluar' => $employee->tgl_keluar,
                'hris_unit_id' => $employee->unit_id,
                'hris_jabatan_id' => $employee->jabatan_id,
                'hris_posisi_id' => $employee->posisi_id,
                'hris_updated_on' => $employee->hris_updated_on,
                'last_hris_synced_at' => now(),
            ]);

            if ($roleName !== '') {
                $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
                $user->assignRole($role->name);
            }

            return $user;
        });

        $this->auditTrail->log(
            module: 'iam',
            event: 'user_provisioned_from_hris',
            description: "Membuat akun user IAV ({$user->name}) dari master data HRIS (ID {$employee->karyawan_id}).",
            subject: $user,
        );

        return $user;
    }

    /**
     * Menautkan User IAV eksisting ke record HrisEmployee secara manual dan langsung menyelaraskan atribut HRIS.
     */
    public function linkExistingUser(User $user, HrisEmployee $employee): User
    {
        $resolved = $this->mappingService->resolveForEmployee($employee->toArray());

        $updates = $this->buildUserUpdates($user, $employee->toArray(), $resolved, $employee->id);
        $updates['is_hris_managed'] = true;
        $user->update($updates);

        $this->auditTrail->log(
            module: 'iam',
            event: 'user_linked_to_hris',
            description: "Menautkan user ({$user->name}) ke karyawan HRIS ({$employee->nama} / {$employee->nik}).",
            subject: $user,
        );

        return $user->fresh();
    }

    /**
     * @param  array<int, array<string, mixed>>  $records
     * @return array<string, mixed>
     */
    private function analyzeRecords(array $records, bool $autoCreateUsers): array
    {
        $existingByKaryawanId = HrisEmployee::pluck('payload_hash', 'karyawan_id')->all();
        $stats = $this->emptyStats();

        foreach ($records as $raw) {
            $karyawanId = (int) ($raw['karyawan_id'] ?? 0);
            if ($karyawanId <= 0) {
                continue;
            }

            $hash = $this->computePayloadHash($raw);
            if (! array_key_exists($karyawanId, $existingByKaryawanId)) {
                $stats['hris_created']++;
            } elseif ($existingByKaryawanId[$karyawanId] !== $hash) {
                $stats['hris_updated']++;
            }

            $user = $this->findMatchingUser($raw);
            if (! $user) {
                if ($this->isEligibleForUserProvisioning($raw)) {
                    $stats['eligible_new_users'][] = [
                        'karyawan_id' => $karyawanId,
                        'nik' => $raw['nik'] ?? null,
                        'nama' => $raw['nama'] ?? '',
                        'unit' => $raw['unit'] ?? null,
                        'posisi' => $raw['posisi'] ?? ($raw['jabatan'] ?? null),
                        'email' => $raw['email'] ?? null,
                    ];
                    if ($autoCreateUsers) {
                        $stats['user_created']++;
                    }
                }
                continue;
            }

            $stats['user_matched']++;
            $resolved = $this->mappingService->resolveForEmployee($raw);
            $updates = $this->buildUserUpdates($user, $raw, $resolved, null);
            $dirtyKeys = $this->detectChangedColumns($user, $updates);

            if ($dirtyKeys !== []) {
                $stats['user_updated']++;
                if (($updates['is_active'] ?? true) === false && $user->is_active) {
                    $stats['user_deactivated']++;
                    $stats['deactivated_preview'][] = [
                        'user_id' => $user->id,
                        'name' => $user->name,
                        'kode_karyawan' => $user->kode_karyawan,
                        'st_kerja' => $raw['st_kerja'] ?? '',
                    ];
                }
            }
        }

        $stats['summary'] = $this->buildSummaryPayload($stats);

        return $stats;
    }

    /**
     * @param  array<int, array<string, mixed>>  $records
     * @return array<string, mixed>
     */
    private function persistRecords(array $records, bool $autoCreateUsers): array
    {
        $stats = $this->emptyStats();
        $now = now();

        DB::transaction(function () use ($records, $autoCreateUsers, $now, &$stats) {
            foreach ($records as $raw) {
                $karyawanId = (int) ($raw['karyawan_id'] ?? 0);
                if ($karyawanId <= 0) {
                    continue;
                }

                $hash = $this->computePayloadHash($raw);
                $existing = HrisEmployee::where('karyawan_id', $karyawanId)->first();
                $attributes = $this->mapHrisEmployeeAttributes($raw, $hash, $now);

                if (! $existing) {
                    $employee = HrisEmployee::create($attributes);
                    $stats['hris_created']++;
                } else {
                    if ($existing->payload_hash !== $hash) {
                        $existing->update($attributes);
                        $stats['hris_updated']++;
                    } else {
                        $existing->update(['last_synced_at' => $now]);
                    }
                    $employee = $existing;
                }

                $user = $this->findMatchingUser($raw, $employee->id);
                if (! $user) {
                    if ($autoCreateUsers && $this->isEligibleForUserProvisioning($raw)) {
                        $this->provisionUserFromHris($employee);
                        $stats['user_created']++;
                    }
                    continue;
                }

                if (! $user->is_hris_managed) {
                    continue;
                }

                $stats['user_matched']++;
                $resolved = $this->mappingService->resolveForEmployee($raw);
                $updates = $this->buildUserUpdates($user, $raw, $resolved, $employee->id);
                $wasActive = (bool) $user->is_active;

                if (! empty($updates['email']) && $this->isEmailTakenByAnotherUser($updates['email'], $user->id)) {
                    $stats['conflicts'][] = [
                        'type' => 'email_conflict',
                        'user_id' => $user->id,
                        'karyawan_id' => $karyawanId,
                        'email' => $updates['email'],
                    ];
                    unset($updates['email']);
                }

                $dirtyKeys = $this->detectChangedColumns($user, $updates);
                $user->update($updates);

                if ($dirtyKeys !== []) {
                    $stats['user_updated']++;
                    if ($wasActive && ($updates['is_active'] ?? true) === false) {
                        $stats['user_deactivated']++;
                    }
                }
            }
        });

        $stats['summary'] = $this->buildSummaryPayload($stats);

        return $stats;
    }

    /**
     * @param  array<string, mixed>  $raw
     * @return array<string, mixed>
     */
    private function mapHrisEmployeeAttributes(array $raw, string $hash, Carbon $now): array
    {
        return [
            'karyawan_id' => (int) $raw['karyawan_id'],
            'pin' => isset($raw['pin']) ? (int) $raw['pin'] : null,
            'nik' => $this->nullIfEmpty($raw['nik'] ?? null),
            'nik_normalized' => HrisEmployee::normalizeNik($raw['nik'] ?? null),
            'nama' => trim((string) ($raw['nama'] ?? '')),
            'nama_panggilan' => $this->nullIfEmpty($raw['nama_panggilan'] ?? null),
            'email' => $this->cleanEmail($raw['email'] ?? null),
            'hp' => $this->nullIfEmpty($raw['hp'] ?? null),
            'telp' => $this->nullIfEmpty($raw['telp'] ?? null),
            'jk' => $this->nullIfEmpty($raw['jk'] ?? null),
            'agama' => $this->nullIfEmpty($raw['agama'] ?? null),
            'st_kerja' => $this->nullIfEmpty($raw['st_kerja'] ?? null),
            'st_pegawai' => $this->nullIfEmpty($raw['st_pegawai'] ?? null),
            'jenis_karyawan' => $this->nullIfEmpty($raw['jenis_karyawan'] ?? null),
            'tgl_masuk' => $this->parseDate($raw['tgl_masuk'] ?? null),
            'tgl_keluar' => $this->parseDate($raw['tgl_keluar'] ?? null),
            'tgl_mulai_kontrak' => $this->parseDate($raw['tgl_mulai_kontrak'] ?? null),
            'tgl_selesai_kontrak' => $this->parseDate($raw['tgl_selesai_kontrak'] ?? null),
            'company_id' => isset($raw['company_id']) ? (int) $raw['company_id'] : null,
            'company' => $this->nullIfEmpty($raw['company'] ?? null),
            'unit_id' => isset($raw['unit_id']) ? (int) $raw['unit_id'] : null,
            'unit' => $this->nullIfEmpty($raw['unit'] ?? null),
            'jabatan_id' => isset($raw['jabatan_id']) ? (int) $raw['jabatan_id'] : null,
            'jabatan' => $this->nullIfEmpty($raw['jabatan'] ?? null),
            'struktur_id' => isset($raw['struktur_id']) ? (int) $raw['struktur_id'] : null,
            'struktur' => $this->nullIfEmpty($raw['struktur'] ?? null),
            'posisi_id' => isset($raw['posisi_id']) ? (int) $raw['posisi_id'] : null,
            'posisi' => $this->nullIfEmpty($raw['posisi'] ?? null),
            'completed' => (bool) ($raw['completed'] ?? false),
            'is_active' => (bool) ($raw['is_active'] ?? false),
            'hris_updated_on' => $this->parseDateTime($raw['updated_on'] ?? null),
            'payload_hash' => $hash,
            'last_synced_at' => $now,
        ];
    }

    /**
     * @param  array<string, mixed>  $raw
     * @param  array<string, mixed>  $resolved
     * @return array<string, mixed>
     */
    private function buildUserUpdates(User $user, array $raw, array $resolved, ?int $hrisEmployeeId): array
    {
        $stKerja = strtoupper(trim((string) ($raw['st_kerja'] ?? '')));
        $isAktif = $stKerja === 'AKTIF';
        $nik = $this->nullIfEmpty($raw['nik'] ?? null);
        $email = $this->cleanEmail($raw['email'] ?? null);
        $phone = $this->resolvePhone($raw['hp'] ?? null, $raw['telp'] ?? null);

        $updates = [
            'hris_karyawan_id' => (int) $raw['karyawan_id'],
            'hris_pin' => isset($raw['pin']) ? (int) $raw['pin'] : null,
            'unit' => $resolved['unit'],
            'jenjang' => $resolved['jenjang'] ?? $user->jenjang,
            'jabatan' => $resolved['jabatan'],
            'departemen' => $user->departemen ?: $resolved['departemen'],
            'dept_id' => $user->dept_id ?? $resolved['dept_id'],
            'st_kerja' => $stKerja !== '' ? $stKerja : 'PASIF',
            'jenis_karyawan' => $this->nullIfEmpty($raw['jenis_karyawan'] ?? null),
            'is_active' => $isAktif,
            'tgl_masuk' => $this->parseDate($raw['tgl_masuk'] ?? null),
            'tgl_keluar' => $this->parseDate($raw['tgl_keluar'] ?? null),
            'hris_unit_id' => isset($raw['unit_id']) ? (int) $raw['unit_id'] : null,
            'hris_jabatan_id' => isset($raw['jabatan_id']) ? (int) $raw['jabatan_id'] : null,
            'hris_posisi_id' => isset($raw['posisi_id']) ? (int) $raw['posisi_id'] : null,
            'hris_updated_on' => $this->parseDateTime($raw['updated_on'] ?? null),
            'last_hris_synced_at' => now(),
        ];

        if ($hrisEmployeeId !== null) {
            $updates['hris_employee_id'] = $hrisEmployeeId;
        }
        if ($nik !== null) {
            $updates['kode_karyawan'] = $nik;
        }
        if ($email !== null) {
            $updates['email'] = $email;
        }
        if ($phone !== null) {
            $updates['no_hp'] = $phone;
        }
        if (! empty($raw['nama'])) {
            $updates['name'] = $this->mappingService->formatIavName((string) $raw['nama']);
        }

        return $updates;
    }

    /**
     * Urutan pencocokan deterministik: hris_karyawan_id -> nik_normalized -> email -> nama.
     *
     * @param  array<string, mixed>  $raw
     */
    private function findMatchingUser(array $raw, ?int $hrisEmployeeId = null): ?User
    {
        $karyawanId = (int) ($raw['karyawan_id'] ?? 0);
        if ($karyawanId > 0) {
            $byId = User::where('hris_karyawan_id', $karyawanId)->first();
            if ($byId) {
                return $byId;
            }
        }

        if ($hrisEmployeeId !== null) {
            $byFk = User::where('hris_employee_id', $hrisEmployeeId)->first();
            if ($byFk) {
                return $byFk;
            }
        }

        $nikNorm = HrisEmployee::normalizeNik($raw['nik'] ?? null);
        if ($nikNorm !== null) {
            $byNik = User::whereRaw(
                "REPLACE(REPLACE(UPPER(TRIM(COALESCE(kode_karyawan, ''))), ' ', ''), '-', '') = ?",
                [$nikNorm]
            )->first();
            if ($byNik) {
                return $byNik;
            }
        }

        $email = $this->cleanEmail($raw['email'] ?? null);
        if ($email !== null) {
            $byEmail = User::whereRaw('LOWER(TRIM(email)) = ?', [$email])->first();
            if ($byEmail) {
                return $byEmail;
            }
        }

        $nama = trim((string) ($raw['nama'] ?? ''));
        if ($nama !== '') {
            $byName = User::whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($nama, 'UTF-8')])->first();
            if ($byName) {
                return $byName;
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function isEligibleForUserProvisioning(array $raw): bool
    {
        if (strtoupper(trim((string) ($raw['st_kerja'] ?? ''))) !== 'AKTIF') {
            return false;
        }

        $companyId = (int) ($raw['company_id'] ?? 0);
        $nik = trim((string) ($raw['nik'] ?? ''));

        return $companyId > 0 || $nik !== '';
    }

    private function isEmailTakenByAnotherUser(string $email, int $ignoreUserId): bool
    {
        return User::whereRaw('LOWER(TRIM(email)) = ?', [$email])
            ->where('id', '!=', $ignoreUserId)
            ->exists();
    }

    private function resolveAvailableEmail(?string $rawEmail): ?string
    {
        $email = $this->cleanEmail($rawEmail);
        if ($email === null) {
            return null;
        }

        return User::whereRaw('LOWER(TRIM(email)) = ?', [$email])->exists() ? null : $email;
    }

    private function resolvePhone(?string $hp, ?string $telp): ?string
    {
        $cleanHp = $this->nullIfEmpty($hp);
        if ($cleanHp !== null) {
            return $cleanHp;
        }

        return $this->nullIfEmpty($telp);
    }

    private function cleanEmail(?string $email): ?string
    {
        $trimmed = strtolower(trim((string) $email));
        if ($trimmed === '' || ! filter_var($trimmed, FILTER_VALIDATE_EMAIL)) {
            return null;
        }

        return $trimmed;
    }

    private function nullIfEmpty(mixed $value): ?string
    {
        $trimmed = trim((string) $value);

        return $trimmed !== '' ? $trimmed : null;
    }

    private function parseDate(mixed $value): ?string
    {
        $s = trim((string) $value);
        if ($s === '' || str_starts_with($s, '0000-00-00')) {
            return null;
        }

        return substr($s, 0, 10);
    }

    private function parseDateTime(mixed $value): ?string
    {
        $s = trim((string) $value);
        if ($s === '' || str_starts_with($s, '0000-00-00')) {
            return null;
        }

        return $s;
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function computePayloadHash(array $raw): string
    {
        ksort($raw);

        return hash('sha256', (string) json_encode($raw, JSON_UNESCAPED_UNICODE));
    }

    /**
     * @param  array<string, mixed>  $updates
     * @return array<int, string>
     */
    private function detectChangedColumns(User $user, array $updates): array
    {
        $ignored = ['last_hris_synced_at'];
        $changed = [];

        foreach ($updates as $key => $val) {
            if (in_array($key, $ignored, true)) {
                continue;
            }
            $current = $user->getAttribute($key);
            if ($current instanceof Carbon) {
                $current = $key === 'hris_updated_on'
                    ? $current->format('Y-m-d H:i:s')
                    : $current->format('Y-m-d');
            }
            if ((string) $current !== (string) $val) {
                $changed[] = $key;
            }
        }

        return $changed;
    }

    /**
     * @return array<string, mixed>
     */
    private function emptyStats(): array
    {
        return [
            'hris_created' => 0,
            'hris_updated' => 0,
            'user_matched' => 0,
            'user_updated' => 0,
            'user_created' => 0,
            'user_deactivated' => 0,
            'conflicts' => [],
            'eligible_new_users' => [],
            'deactivated_preview' => [],
            'summary' => [],
        ];
    }

    /**
     * @param  array<string, mixed>  $stats
     * @return array<string, mixed>
     */
    private function buildSummaryPayload(array $stats): array
    {
        return [
            'eligible_new_users_count' => count($stats['eligible_new_users']),
            'deactivated_preview' => array_slice($stats['deactivated_preview'], 0, 25),
            'conflicts' => array_slice($stats['conflicts'], 0, 25),
        ];
    }
}
