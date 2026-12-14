<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\NewMigration\AuditLog;
use App\Models\User;
use App\Services\Audit\AuditHumanizerService;
use App\Services\Audit\AuditModuleRegistry;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Web Controller untuk halaman Audit Log Trail di menu Operasional
 * dengan penyajian dual-perspektif (bahasa awam & teknis developer).
 */
class AuditLogController extends Controller
{
    private const SORTABLE_COLUMNS = ['id', 'created_at', 'actor_name', 'module', 'severity', 'ip_address'];

    public function __construct(
        private readonly AuditHumanizerService $humanizer,
    ) {}

    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = Auth::user();
        abort_unless($user->can('view-audit-log') || $user->hasRole('super-admin'), 403);

        $canViewAllUnits = $user->can('view-all-unit-audit-log') || $user->hasRole('super-admin');
        $canExport = $user->can('export-audit-log') || $user->hasRole('super-admin');

        $filters = $this->extractFilters($request, $canViewAllUnits);
        $baseQuery = $this->buildScopedQuery($user, $canViewAllUnits);

        $stats = $this->buildStats(clone $baseQuery);
        $categoryCounts = $this->buildCategoryCounts(clone $baseQuery);

        $filteredQuery = $this->applyFilters(clone $baseQuery, $filters);
        $sortColumn = in_array($filters['sort'], self::SORTABLE_COLUMNS, true) ? $filters['sort'] : 'created_at';
        $sortDirection = $filters['direction'] === 'asc' ? 'asc' : 'desc';

        $logs = $filteredQuery
            ->with('causer:id,name,unit')
            ->orderBy($sortColumn, $sortDirection)
            ->orderBy('id', $sortDirection)
            ->paginate(20)
            ->withQueryString()
            ->through(fn (AuditLog $log) => $this->humanizer->formatRecord($log));

        return Inertia::render('NewMigration/AuditLog/AuditLogIndex', [
            'logs' => $logs,
            'stats' => $stats,
            'categoryCounts' => $categoryCounts,
            'filters' => $filters,
            'filterOptions' => $this->buildFilterOptions($canViewAllUnits, $user),
            'permissions' => [
                'can_view_all_units' => $canViewAllUnits,
                'can_export' => $canExport,
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        /** @var User $user */
        $user = Auth::user();
        abort_unless($user->can('export-audit-log') || $user->hasRole('super-admin'), 403);

        $canViewAllUnits = $user->can('view-all-unit-audit-log') || $user->hasRole('super-admin');
        $filters = $this->extractFilters($request, $canViewAllUnits);
        $query = $this->applyFilters($this->buildScopedQuery($user, $canViewAllUnits), $filters)
            ->with('causer:id,name,unit')
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        $filename = 'audit-log-iav-' . now()->format('Ymd-His') . '.csv';

        return response()->streamDownload(function () use ($query): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // UTF-8 BOM agar karakter & tanda panah tampil rapi di Microsoft Excel
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'ID',
                'Waktu (WIB)',
                'Pelaku',
                'Role',
                'Unit',
                'Modul (Awam)',
                'Tingkat (Awam)',
                'Ringkasan Awam',
                'Ringkasan Perubahan (Awam)',
                'Perangkat & Jaringan (Awam)',
                'Module Key (Dev)',
                'Event (Dev)',
                'Severity (Dev)',
                'Entitas (Dev)',
                'Entitas ID (Dev)',
                'IP Address',
                'HTTP Method',
                'URL',
                'Batch Key',
                'Device Fingerprint',
                'Perubahan JSON (Dev)',
            ]);

            $query->chunk(500, function ($chunk) use ($handle): void {
                foreach ($chunk as $log) {
                    $row = $this->humanizer->formatRecord($log);
                    $dev = $row['developer'];
                    $human = $row['human'];

                    fputcsv($handle, [
                        $row['id'],
                        $row['created_at_formatted'],
                        $row['actor']['name'],
                        $row['actor']['role'],
                        $row['actor']['unit'],
                        $human['module_label'],
                        $human['severity_label'],
                        $human['summary'],
                        $human['change_summary'],
                        $human['device_summary'],
                        $dev['module'],
                        $dev['event'],
                        $dev['severity'],
                        $dev['subject_basename'] ?? '-',
                        $dev['subject_id'] ?? '-',
                        $dev['ip_address'] ?? '-',
                        $dev['http_method'] ?? '-',
                        $dev['url'] ?? '-',
                        $dev['batch_key'] ?? '-',
                        $dev['device_fingerprint'] ?? '-',
                        json_encode($dev['attribute_changes'], JSON_UNESCAPED_UNICODE),
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @return array<string, string>
     */
    private function extractFilters(Request $request, bool $canViewAllUnits): array
    {
        return [
            'category' => trim((string) $request->input('category', 'all')) ?: 'all',
            'search' => trim((string) $request->input('search', '')),
            'module' => trim((string) $request->input('module', '')),
            'severity' => trim((string) $request->input('severity', '')),
            'device_type' => trim((string) $request->input('device_type', '')),
            'ip_address' => trim((string) $request->input('ip_address', '')),
            'actor_unit' => $canViewAllUnits ? trim((string) $request->input('actor_unit', '')) : '',
            'batch_key' => trim((string) $request->input('batch_key', '')),
            'date_from' => trim((string) $request->input('date_from', '')),
            'date_to' => trim((string) $request->input('date_to', '')),
            'sort' => trim((string) $request->input('sort', 'created_at')),
            'direction' => strtolower(trim((string) $request->input('direction', 'desc'))) === 'asc' ? 'asc' : 'desc',
        ];
    }

    private function buildScopedQuery(User $user, bool $canViewAllUnits): Builder
    {
        $query = AuditLog::query();

        if ($canViewAllUnits) {
            return $query;
        }

        if (is_string($user->unit) && $user->unit !== '') {
            return $query->where('actor_unit', $user->unit);
        }

        return $query->where('causer_id', $user->id);
    }

    /**
     * @param  array<string, string>  $filters
     */
    private function applyFilters(Builder $query, array $filters): Builder
    {
        if ($filters['search'] !== '') {
            $term = '%' . $filters['search'] . '%';
            $query->where(function (Builder $q) use ($term): void {
                $q->where('description', 'like', $term)
                    ->orWhere('actor_name', 'like', $term)
                    ->orWhere('actor_role', 'like', $term)
                    ->orWhere('event', 'like', $term)
                    ->orWhere('ip_address', 'like', $term)
                    ->orWhere('url', 'like', $term)
                    ->orWhere('device_name', 'like', $term)
                    ->orWhere('subject_type', 'like', $term);
            });
        }

        return $query
            ->when(
                $filters['category'] !== '' && $filters['category'] !== 'all',
                fn (Builder $q) => $q->where('category', $filters['category'])
            )
            ->when($filters['module'] !== '', fn (Builder $q) => $q->where('module', $filters['module']))
            ->when($filters['severity'] !== '', fn (Builder $q) => $q->where('severity', $filters['severity']))
            ->when($filters['device_type'] !== '', fn (Builder $q) => $q->where('device_type', $filters['device_type']))
            ->when($filters['ip_address'] !== '', fn (Builder $q) => $q->where('ip_address', 'like', '%' . $filters['ip_address'] . '%'))
            ->when($filters['actor_unit'] !== '', fn (Builder $q) => $q->where('actor_unit', $filters['actor_unit']))
            ->when($filters['batch_key'] !== '', fn (Builder $q) => $q->where('batch_key', $filters['batch_key']))
            ->betweenDates($filters['date_from'] ?: null, $filters['date_to'] ?: null);
    }

    /**
     * @return array<string, mixed>
     */
    private function buildStats(Builder $baseQuery): array
    {
        $todayStart = now()->startOfDay();
        $weekStart = now()->subDays(7)->startOfDay();

        $todayTotal = (clone $baseQuery)->where('created_at', '>=', $todayStart)->count();

        $attentionWeek = (clone $baseQuery)
            ->where('created_at', '>=', $weekStart)
            ->whereIn('severity', [AuditModuleRegistry::SEVERITY_WARNING, AuditModuleRegistry::SEVERITY_CRITICAL])
            ->count();

        $uniqueIpsToday = (clone $baseQuery)
            ->where('created_at', '>=', $todayStart)
            ->whereNotNull('ip_address')
            ->distinct('ip_address')
            ->count('ip_address');

        $topModuleRow = (clone $baseQuery)
            ->where('created_at', '>=', $weekStart)
            ->select('module', DB::raw('COUNT(*) as total'))
            ->groupBy('module')
            ->orderByDesc('total')
            ->first();

        return [
            'today_total' => $todayTotal,
            'attention_week' => $attentionWeek,
            'unique_ips_today' => $uniqueIpsToday,
            'top_module_label' => $topModuleRow ? AuditModuleRegistry::moduleLabel((string) $topModuleRow->module) : 'Belum Ada Data',
            'top_module_count' => (int) ($topModuleRow->total ?? 0),
        ];
    }

    /**
     * @return array<string, int>
     */
    private function buildCategoryCounts(Builder $baseQuery): array
    {
        $grouped = (clone $baseQuery)
            ->select('category', DB::raw('COUNT(*) as total'))
            ->groupBy('category')
            ->pluck('total', 'category');

        $activity = (int) ($grouped[AuditModuleRegistry::CATEGORY_ACTIVITY] ?? 0);
        $validation = (int) ($grouped[AuditModuleRegistry::CATEGORY_VALIDATION] ?? 0);
        $error = (int) ($grouped[AuditModuleRegistry::CATEGORY_ERROR] ?? 0);

        return [
            'all' => $activity + $validation + $error,
            AuditModuleRegistry::CATEGORY_ACTIVITY => $activity,
            AuditModuleRegistry::CATEGORY_VALIDATION => $validation,
            AuditModuleRegistry::CATEGORY_ERROR => $error,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function buildFilterOptions(bool $canViewAllUnits, User $user): array
    {
        $modules = collect(AuditModuleRegistry::MODULES)
            ->map(fn (string $label, string $key): array => ['value' => $key, 'label' => $label])
            ->values()
            ->all();

        $units = $canViewAllUnits
            ? ['BPS', 'Cinere', 'Jagakarsa', 'Pamulang']
            : array_values(array_filter([$user->unit]));

        return [
            'modules' => $modules,
            'severities' => [
                ['value' => AuditModuleRegistry::SEVERITY_INFO, 'label' => 'Normal (info)'],
                ['value' => AuditModuleRegistry::SEVERITY_WARNING, 'label' => 'Perlu Perhatian (warning)'],
                ['value' => AuditModuleRegistry::SEVERITY_CRITICAL, 'label' => 'Kritis (critical)'],
            ],
            'device_types' => [
                ['value' => 'desktop', 'label' => 'Komputer (Desktop)'],
                ['value' => 'mobile', 'label' => 'HP (Mobile)'],
                ['value' => 'tablet', 'label' => 'Tablet'],
                ['value' => 'bot', 'label' => 'Bot / Otomatis'],
                ['value' => 'cli', 'label' => 'Perintah Sistem (CLI)'],
                ['value' => 'unknown', 'label' => 'Tidak Dikenal'],
            ],
            'units' => $units,
        ];
    }
}
