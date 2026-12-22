<?php

namespace App\Services\Operasional;

use App\Services\Audit\AuditTrailService;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Layanan operasional untuk memantau data modul secara raw dan menghapus data modul
 * tanpa menyentuh tabel core aplikasi (migrations, spatie permissions, users, sistem).
 */
class OperasionalDataService
{
    /**
     * Daftar tabel core aplikasi yang dikecualikan dari modul Operasional.
     *
     * @var array<int, string>
     */
    public const CORE_EXCLUDED_TABLES = [
        'migrations',
        'users',
        'password_reset_tokens',
        'roles',
        'permissions',
        'model_has_roles',
        'model_has_permissions',
        'role_has_permissions',
        'role_department_views',
        'audit_logs',
        'notifications',
        'notification_preferences',
        'sessions',
        'cache',
        'cache_locks',
        'jobs',
        'job_batches',
        'failed_jobs',
    ];

    /** @var array<int, string> */
    private const SENSITIVE_COLUMNS = [
        'password',
        'remember_token',
        'two_factor_secret',
        'two_factor_recovery_codes',
    ];

    /** @var array<string, array{category: string, label: string}> */
    private const MODULE_TABLE_METADATA = [
        'tikets' => ['category' => 'aqr', 'label' => 'Tiket AQR'],
        'progres_tikets' => ['category' => 'aqr', 'label' => 'Progres Tiket AQR'],
        'tiket_karyawans' => ['category' => 'aqr', 'label' => 'Tiket Karyawan'],
        'progres_tiket_karyawans' => ['category' => 'aqr', 'label' => 'Progres Tiket Karyawan'],
        'aqr_options' => ['category' => 'aqr', 'label' => 'Opsi AQR'],
        'topik_permasalahans' => ['category' => 'aqr', 'label' => 'Topik Permasalahan'],
        'featured_questions' => ['category' => 'aqr', 'label' => 'Featured Questions'],
        'fq_interactions' => ['category' => 'aqr', 'label' => 'Interaksi FAQ'],
        'fq_votes' => ['category' => 'aqr', 'label' => 'Voting FAQ'],
        'sekolahs' => ['category' => 'akademik', 'label' => 'Master Sekolah'],
        'master_siswas' => ['category' => 'akademik', 'label' => 'Master Siswa'],
        'master_kelas' => ['category' => 'akademik', 'label' => 'Master Kelas'],
        'penjemputan_harians' => ['category' => 'akademik', 'label' => 'Penjemputan Harian'],
        'master_pts' => ['category' => 'akademik', 'label' => 'Master PTN/PTS'],
        'persebaran_pts' => ['category' => 'akademik', 'label' => 'Persebaran PT'],
        'master_prestasi_siswa' => ['category' => 'akademik', 'label' => 'Prestasi Siswa'],
        'master_prestasi_guru' => ['category' => 'akademik', 'label' => 'Prestasi Guru'],
        'data_prestasis' => ['category' => 'akademik', 'label' => 'Data Prestasi'],
        'projects' => ['category' => 'kanban', 'label' => 'Projects'],
        'program_kerjas' => ['category' => 'kanban', 'label' => 'Program Kerja'],
        'boards' => ['category' => 'kanban', 'label' => 'Boards Kanban'],
        'tasks' => ['category' => 'kanban', 'label' => 'Tasks Kanban'],
        'checklists' => ['category' => 'kanban', 'label' => 'Checklists Task'],
        'comments' => ['category' => 'kanban', 'label' => 'Comments Task'],
        'task_labels' => ['category' => 'kanban', 'label' => 'Task Labels'],
        'task_user' => ['category' => 'kanban', 'label' => 'Task Assignees'],
        'task_user_histories' => ['category' => 'kanban', 'label' => 'Histori Task User'],
        'meetings' => ['category' => 'kanban', 'label' => 'Meetings'],
        'task_weights' => ['category' => 'kanban', 'label' => 'Bobot Task'],
        'kategori_program_kerjas' => ['category' => 'kanban', 'label' => 'Kategori Program Kerja'],
        'master_labels' => ['category' => 'kanban', 'label' => 'Master Label'],
        'departements' => ['category' => 'wig', 'label' => 'Departemen'],
        'wigs' => ['category' => 'wig', 'label' => 'WIG'],
        'wig_histories' => ['category' => 'wig', 'label' => 'Histori WIG'],
        'wig_progress' => ['category' => 'wig', 'label' => 'Progres WIG'],
        'lead_measures' => ['category' => 'wig', 'label' => 'Lead Measures'],
        'task_processes' => ['category' => 'wig', 'label' => 'Task Processes WIG'],
        'aw_activities' => ['category' => 'wig', 'label' => 'Avicenna Way'],
        'lowongan_pekerjaans' => ['category' => 'wig', 'label' => 'Lowongan Pekerjaan'],
        'lowongan_applies' => ['category' => 'wig', 'label' => 'Pelamar Lowongan'],
        'lowongan_progress' => ['category' => 'wig', 'label' => 'Progres Lowongan'],
        'posts' => ['category' => 'wig', 'label' => 'Posts'],
    ];

    /** @var array<string, string> */
    public const CATEGORY_LABELS = [
        'all' => 'Semua Modul',
        'aqr' => 'AQR & Helpdesk',
        'akademik' => 'Sekolah & Akademik',
        'kanban' => 'TimeLine & Kanban',
        'wig' => 'WIG & SDM',
        'lainnya' => 'Modul Lainnya',
    ];

    public function __construct(
        private readonly AuditTrailService $auditTrail,
    ) {}

    /**
     * Ambil daftar tabel modul aplikasi (mengabaikan tabel core sistem).
     *
     * @return array<int, array<string, mixed>>
     */
    public function getTablesCatalog(): array
    {
        $schemaName = DB::getDatabaseName();
        $rawTables = Schema::getTables($schemaName);

        $catalog = [];
        foreach ($rawTables as $tableInfo) {
            $name = (string) ($tableInfo['name'] ?? '');
            if ($name === '' || in_array($name, self::CORE_EXCLUDED_TABLES, true)) {
                continue;
            }

            $meta = self::MODULE_TABLE_METADATA[$name] ?? [
                'category' => 'lainnya',
                'label' => Str::of($name)->replace('_', ' ')->title()->toString(),
            ];

            $rowsCount = $this->safeCountRows($name);

            $catalog[] = [
                'name' => $name,
                'label' => $meta['label'],
                'category' => $meta['category'],
                'category_label' => self::CATEGORY_LABELS[$meta['category']] ?? 'Modul Lainnya',
                'rows_count' => $rowsCount,
            ];
        }

        usort($catalog, static fn (array $a, array $b): int => strcmp($a['name'], $b['name']));

        return $catalog;
    }

    /**
     * Hitung ringkasan monitoring modul.
     *
     * @param  array<int, array<string, mixed>>  $catalog
     * @return array<string, mixed>
     */
    public function getMonitoringSummary(array $catalog): array
    {
        $totalTables = count($catalog);
        $populatedTables = 0;
        $totalRows = 0;
        $largestTable = null;

        foreach ($catalog as $table) {
            if ($table['rows_count'] > 0) {
                $populatedTables++;
            }
            $totalRows += $table['rows_count'];

            if ($largestTable === null || $table['rows_count'] > $largestTable['rows_count']) {
                $largestTable = [
                    'name' => $table['name'],
                    'label' => $table['label'],
                    'rows_count' => $table['rows_count'],
                ];
            }
        }

        return [
            'total_tables' => $totalTables,
            'populated_tables' => $populatedTables,
            'empty_tables' => $totalTables - $populatedTables,
            'total_rows' => $totalRows,
            'largest_table' => $largestTable,
            'last_checked_at' => now()->format('Y-m-d H:i:s'),
        ];
    }

    /**
     * Ambil kolom, relasi referensi, dan data baris terpaginasi untuk tab tabel aktif.
     *
     * @param  array<string, mixed>  $params
     * @return array<string, mixed>
     */
    public function getTableInspection(string $tableName, array $params = []): array
    {
        $tableMeta = $this->assertManageableModuleTable($tableName);
        $columns = $this->getColumnsMetadata($tableName);
        $columnNames = array_column($columns, 'name');
        $primaryKeys = $this->resolvePrimaryKeyColumns($tableName, $columnNames);
        $referencedBy = $this->getIncomingReferencingTables($tableName);

        $search = trim((string) ($params['search'] ?? ''));
        $perPage = $this->normalizePerPage((int) ($params['per_page'] ?? 15));
        $page = max(1, (int) ($params['page'] ?? 1));
        [$sortBy, $sortDir] = $this->resolveSortParams(
            $params['sort_by'] ?? null,
            $params['sort_dir'] ?? null,
            $columnNames,
            $primaryKeys
        );

        $query = DB::table($tableName);
        $this->applySearchFilter($query, $columns, $search);

        $totalRows = (clone $query)->count();
        $lastPage = max(1, (int) ceil($totalRows / $perPage));
        $currentPage = min($page, $lastPage);

        if ($sortBy !== null) {
            $query->orderBy($sortBy, $sortDir);
        }

        $rawRows = $query
            ->forPage($currentPage, $perPage)
            ->get()
            ->map(fn (object $row): array => $this->formatRawRow((array) $row, $primaryKeys))
            ->values()
            ->all();

        $from = $totalRows > 0 ? (($currentPage - 1) * $perPage) + 1 : 0;
        $to = $totalRows > 0 ? min($totalRows, $currentPage * $perPage) : 0;

        return [
            'meta' => array_merge($tableMeta, [
                'primary_keys' => $primaryKeys,
                'has_primary_key' => ! empty($primaryKeys),
                'columns_count' => count($columns),
                'fetched_at' => now()->format('Y-m-d H:i:s'),
            ]),
            'columns' => $columns,
            'referenced_by' => $referencedBy,
            'rows' => $rawRows,
            'pagination' => [
                'current_page' => $currentPage,
                'last_page' => $lastPage,
                'per_page' => $perPage,
                'total' => $totalRows,
                'from' => $from,
                'to' => $to,
            ],
            'sort' => [
                'sort_by' => $sortBy,
                'sort_dir' => $sortDir,
            ],
        ];
    }

    /**
     * Hapus satu baris data pada tabel modul.
     *
     * @param  array<string, mixed>  $rowKey
     */
    public function deleteRow(string $tableName, array $rowKey, bool $force = false): int
    {
        $this->assertManageableModuleTable($tableName);

        $columns = array_column($this->getColumnsMetadata($tableName), 'name');
        $primaryKeys = $this->resolvePrimaryKeyColumns($tableName, $columns);
        if (empty($primaryKeys)) {
            throw ValidationException::withMessages([
                'table' => "Tabel '{$tableName}' tidak memiliki primary key untuk hapus per baris.",
            ]);
        }

        $validatedKey = $this->extractAndValidateRowKey($rowKey, $primaryKeys);

        $deleted = $this->executeWithOptionalFkBypass($force, function () use ($tableName, $validatedKey): int {
            $query = DB::table($tableName);
            foreach ($validatedKey as $col => $val) {
                $query->where($col, $val);
            }

            return $query->delete();
        });

        $this->auditTrail->log(
            module: 'system',
            event: 'operasional_row_deleted',
            description: "Menghapus {$deleted} baris pada tabel modul {$tableName}",
            properties: [
                'table' => $tableName,
                'row_key' => $validatedKey,
                'force' => $force,
                'deleted_count' => $deleted,
            ],
            severity: 'warning'
        );

        return $deleted;
    }

    /**
     * Hapus beberapa baris terpilih pada tabel modul.
     *
     * @param  array<int, array<string, mixed>>  $rowKeys
     */
    public function deleteBulk(string $tableName, array $rowKeys, bool $force = false): int
    {
        $this->assertManageableModuleTable($tableName);

        $columns = array_column($this->getColumnsMetadata($tableName), 'name');
        $primaryKeys = $this->resolvePrimaryKeyColumns($tableName, $columns);
        if (empty($primaryKeys)) {
            throw ValidationException::withMessages([
                'table' => "Tabel '{$tableName}' tidak memiliki primary key untuk hapus baris terpilih.",
            ]);
        }

        $validatedKeys = [];
        foreach ($rowKeys as $rowKey) {
            if (is_array($rowKey)) {
                $validatedKeys[] = $this->extractAndValidateRowKey($rowKey, $primaryKeys);
            }
        }

        if (empty($validatedKeys)) {
            throw ValidationException::withMessages([
                'row_keys' => 'Tidak ada baris valid yang dipilih.',
            ]);
        }

        $totalDeleted = $this->executeWithOptionalFkBypass($force, function () use ($tableName, $validatedKeys): int {
            $count = 0;
            foreach ($validatedKeys as $keyMap) {
                $query = DB::table($tableName);
                foreach ($keyMap as $col => $val) {
                    $query->where($col, $val);
                }
                $count += $query->delete();
            }

            return $count;
        });

        $this->auditTrail->log(
            module: 'system',
            event: 'operasional_bulk_deleted',
            description: "Menghapus {$totalDeleted} baris terpilih pada tabel modul {$tableName}",
            properties: [
                'table' => $tableName,
                'requested_count' => count($validatedKeys),
                'deleted_count' => $totalDeleted,
                'force' => $force,
            ],
            severity: 'warning'
        );

        return $totalDeleted;
    }

    /**
     * Kosongkan seluruh data pada tabel modul (TRUNCATE).
     */
    public function truncateTable(string $tableName, bool $disableFkChecks = true): int
    {
        $this->assertManageableModuleTable($tableName);

        $beforeCount = $this->safeCountRows($tableName);
        $driver = DB::getDriverName();

        try {
            if ($driver === 'mysql') {
                if ($disableFkChecks) {
                    DB::statement('SET FOREIGN_KEY_CHECKS=0');
                }
                DB::table($tableName)->truncate();
            } else {
                DB::table($tableName)->delete();
            }
        } catch (QueryException $e) {
            throw ValidationException::withMessages([
                'table' => "Gagal mengosongkan tabel '{$tableName}': " . $this->friendlyQueryError($e),
            ]);
        } finally {
            if ($driver === 'mysql' && $disableFkChecks) {
                DB::statement('SET FOREIGN_KEY_CHECKS=1');
            }
        }

        $this->auditTrail->log(
            module: 'system',
            event: 'operasional_table_truncated',
            description: "Mengosongkan seluruh {$beforeCount} baris pada tabel modul {$tableName}",
            properties: [
                'table' => $tableName,
                'deleted_rows' => $beforeCount,
                'disable_fk_checks' => $disableFkChecks,
            ],
            severity: 'critical'
        );

        return $beforeCount;
    }

    /**
     * @return array<string, mixed>
     */
    private function assertManageableModuleTable(string $tableName): array
    {
        if (in_array($tableName, self::CORE_EXCLUDED_TABLES, true)) {
            throw ValidationException::withMessages([
                'table' => "Tabel '{$tableName}' merupakan tabel core aplikasi dan tidak dapat dikelola dari modul Operasional.",
            ]);
        }

        foreach ($this->getTablesCatalog() as $item) {
            if ($item['name'] === $tableName) {
                return $item;
            }
        }

        throw ValidationException::withMessages([
            'table' => "Tabel modul '{$tableName}' tidak ditemukan.",
        ]);
    }

    private function safeCountRows(string $tableName): int
    {
        try {
            return (int) DB::table($tableName)->count();
        } catch (Throwable) {
            return 0;
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getColumnsMetadata(string $tableName): array
    {
        return array_map(static fn (array $col): array => [
            'name' => (string) $col['name'],
            'type' => (string) ($col['type'] ?? ''),
            'nullable' => (bool) ($col['nullable'] ?? false),
            'is_sensitive' => in_array(strtolower((string) $col['name']), self::SENSITIVE_COLUMNS, true),
        ], Schema::getColumns($tableName));
    }

    /**
     * @param  array<int, string>  $columnNames
     * @return array<int, string>
     */
    private function resolvePrimaryKeyColumns(string $tableName, array $columnNames): array
    {
        foreach (Schema::getIndexes($tableName) as $index) {
            if (! empty($index['primary']) && ! empty($index['columns'])) {
                return array_values(array_map('strval', $index['columns']));
            }
        }

        return in_array('id', $columnNames, true) ? ['id'] : [];
    }

    /**
     * @return array<int, array<string, string>>
     */
    private function getIncomingReferencingTables(string $tableName): array
    {
        if (DB::getDriverName() !== 'mysql') {
            return [];
        }

        try {
            $rows = DB::select(
                'SELECT TABLE_NAME as table_name, COLUMN_NAME as column_name
                 FROM information_schema.KEY_COLUMN_USAGE
                 WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = ?
                 ORDER BY TABLE_NAME, COLUMN_NAME',
                [$tableName]
            );

            return array_map(static fn (object $row): array => [
                'table_name' => (string) $row->table_name,
                'column_name' => (string) $row->column_name,
            ], $rows);
        } catch (Throwable) {
            return [];
        }
    }

    private function normalizePerPage(int $perPage): int
    {
        $allowed = [10, 15, 25, 50, 100];

        return in_array($perPage, $allowed, true) ? $perPage : 15;
    }

    /**
     * @param  array<int, string>  $columnNames
     * @param  array<int, string>  $primaryKeys
     * @return array{0: ?string, 1: string}
     */
    private function resolveSortParams(?string $sortBy, ?string $sortDir, array $columnNames, array $primaryKeys): array
    {
        $validSortBy = $sortBy !== null && in_array($sortBy, $columnNames, true) ? $sortBy : null;
        if ($validSortBy === null) {
            $validSortBy = $primaryKeys[0] ?? ($columnNames[0] ?? null);
            $validSortDir = ! empty($primaryKeys) ? 'desc' : 'asc';
        } else {
            $validSortDir = strtolower((string) $sortDir) === 'asc' ? 'asc' : 'desc';
        }

        return [$validSortBy, $validSortDir];
    }

    /**
     * @param  array<int, array<string, mixed>>  $columns
     */
    private function applySearchFilter(Builder $query, array $columns, string $search): void
    {
        if ($search === '') {
            return;
        }

        $searchable = array_values(array_filter(
            $columns,
            static fn (array $col): bool => ! $col['is_sensitive']
        ));

        if (empty($searchable)) {
            return;
        }

        $like = '%' . $search . '%';
        $query->where(function (Builder $q) use ($searchable, $like): void {
            foreach ($searchable as $index => $col) {
                $colName = $col['name'];
                if ($index === 0) {
                    $q->where($colName, 'like', $like);
                } else {
                    $q->orWhere($colName, 'like', $like);
                }
            }
        });
    }

    /**
     * @param  array<string, mixed>  $row
     * @param  array<int, string>  $primaryKeys
     * @return array<string, mixed>
     */
    private function formatRawRow(array $row, array $primaryKeys): array
    {
        $rowKey = [];
        foreach ($primaryKeys as $pk) {
            $rowKey[$pk] = $row[$pk] ?? null;
        }

        $cleanData = [];
        foreach ($row as $key => $value) {
            if (in_array(strtolower((string) $key), self::SENSITIVE_COLUMNS, true)) {
                $cleanData[$key] = $value === null ? null : '[REDACTED]';
                continue;
            }

            if (is_string($value) && ! mb_check_encoding($value, 'UTF-8')) {
                $cleanData[$key] = '[BINARY DATA (' . strlen($value) . ' bytes)]';
                continue;
            }

            $cleanData[$key] = $value;
        }

        return [
            'row_key' => $rowKey,
            'row_uid' => ! empty($rowKey) ? md5(json_encode($rowKey)) : Str::random(8),
            'data' => $cleanData,
        ];
    }

    /**
     * @param  array<string, mixed>  $rowKey
     * @param  array<int, string>  $primaryKeys
     * @return array<string, mixed>
     */
    private function extractAndValidateRowKey(array $rowKey, array $primaryKeys): array
    {
        $result = [];
        foreach ($primaryKeys as $pk) {
            if (! array_key_exists($pk, $rowKey) || $rowKey[$pk] === null || $rowKey[$pk] === '') {
                throw ValidationException::withMessages([
                    'row_key' => "Kunci baris '{$pk}' tidak valid atau kosong.",
                ]);
            }
            $result[$pk] = $rowKey[$pk];
        }

        return $result;
    }

    private function executeWithOptionalFkBypass(bool $allowForce, callable $callback): int
    {
        $driver = DB::getDriverName();
        try {
            if ($allowForce && $driver === 'mysql') {
                DB::statement('SET FOREIGN_KEY_CHECKS=0');
            }

            return (int) $callback();
        } catch (QueryException $e) {
            throw ValidationException::withMessages([
                'table' => $this->friendlyQueryError($e),
            ]);
        } finally {
            if ($allowForce && $driver === 'mysql') {
                DB::statement('SET FOREIGN_KEY_CHECKS=1');
            }
        }
    }

    private function friendlyQueryError(QueryException $e): string
    {
        $message = $e->getMessage();
        if (str_contains($message, 'foreign key constraint fails') || str_contains($message, '1451')) {
            return 'Data masih direferensikan oleh tabel lain. Centang opsi Bypass Foreign Key Check untuk menghapus langsung.';
        }

        return $message;
    }
}
