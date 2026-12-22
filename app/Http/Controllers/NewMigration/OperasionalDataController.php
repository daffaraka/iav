<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Services\Operasional\OperasionalDataService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OperasionalDataController extends Controller
{
    public function __construct(
        private readonly OperasionalDataService $operasionalService,
    ) {}

    public function index(Request $request): Response
    {
        $catalog = $this->operasionalService->getTablesCatalog();
        $category = (string) $request->query('category', 'all');
        $requestedTable = $request->query('table');

        $selectedTable = $this->resolveSelectedTable($catalog, is_string($requestedTable) ? $requestedTable : null, $category);

        $queryParams = [
            'table' => $selectedTable,
            'category' => array_key_exists($category, OperasionalDataService::CATEGORY_LABELS) ? $category : 'all',
            'search' => trim((string) $request->query('search', '')),
            'sort_by' => $request->query('sort_by') ? (string) $request->query('sort_by') : null,
            'sort_dir' => strtolower((string) $request->query('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc',
            'per_page' => (int) $request->query('per_page', 15),
            'page' => max(1, (int) $request->query('page', 1)),
        ];

        return Inertia::render('NewMigration/Operasional/OperasionalIndex', [
            'tablesCatalog' => fn (): array => $catalog,
            'monitoringSummary' => fn (): array => $this->operasionalService->getMonitoringSummary($catalog),
            'categories' => OperasionalDataService::CATEGORY_LABELS,
            'queryParams' => $queryParams,
            'activeTable' => fn (): ?array => $selectedTable !== null
                ? $this->operasionalService->getTableInspection($selectedTable, $queryParams)
                : null,
        ]);
    }

    public function destroyRow(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'table' => ['required', 'string', 'max:64'],
            'row_key' => ['required', 'array', 'min:1'],
            'force' => ['nullable', 'boolean'],
            'category' => ['nullable', 'string', 'max:32'],
        ]);

        $deleted = $this->operasionalService->deleteRow(
            $validated['table'],
            $validated['row_key'],
            (bool) ($validated['force'] ?? false)
        );

        return redirect()
            ->route('operasional.index', [
                'table' => $validated['table'],
                'category' => $validated['category'] ?? 'all',
            ])
            ->with('success', "Berhasil menghapus {$deleted} baris dari tabel {$validated['table']}.");
    }

    public function destroyBulk(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'table' => ['required', 'string', 'max:64'],
            'row_keys' => ['required', 'array', 'min:1'],
            'row_keys.*' => ['required', 'array', 'min:1'],
            'force' => ['nullable', 'boolean'],
            'category' => ['nullable', 'string', 'max:32'],
        ]);

        $deleted = $this->operasionalService->deleteBulk(
            $validated['table'],
            $validated['row_keys'],
            (bool) ($validated['force'] ?? false)
        );

        return redirect()
            ->route('operasional.index', [
                'table' => $validated['table'],
                'category' => $validated['category'] ?? 'all',
            ])
            ->with('success', "Berhasil menghapus {$deleted} baris terpilih dari tabel {$validated['table']}.");
    }

    public function truncate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'table' => ['required', 'string', 'max:64'],
            'confirmed' => ['required', 'accepted'],
            'disable_fk_checks' => ['nullable', 'boolean'],
            'category' => ['nullable', 'string', 'max:32'],
        ], [
            'confirmed.accepted' => 'Centang konfirmasi terlebih dahulu sebelum menghapus seluruh data.',
        ]);

        $deleted = $this->operasionalService->truncateTable(
            $validated['table'],
            (bool) ($validated['disable_fk_checks'] ?? true)
        );

        return redirect()
            ->route('operasional.index', [
                'table' => $validated['table'],
                'category' => $validated['category'] ?? 'all',
            ])
            ->with('success', "Berhasil mengosongkan tabel {$validated['table']} ({$deleted} baris dihapus).");
    }

    /**
     * @param  array<int, array<string, mixed>>  $catalog
     */
    private function resolveSelectedTable(array $catalog, ?string $requestedTable, string $category): ?string
    {
        $allNames = array_column($catalog, 'name');
        if ($requestedTable !== null && in_array($requestedTable, $allNames, true)) {
            return $requestedTable;
        }

        $scoped = $category !== 'all'
            ? array_values(array_filter($catalog, static fn (array $t): bool => $t['category'] === $category))
            : $catalog;

        if (empty($scoped)) {
            return $catalog[0]['name'] ?? null;
        }

        foreach ($scoped as $table) {
            if ($table['rows_count'] > 0) {
                return $table['name'];
            }
        }

        return $scoped[0]['name'] ?? null;
    }
}
