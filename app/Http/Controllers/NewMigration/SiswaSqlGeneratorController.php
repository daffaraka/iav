<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Services\Audit\AuditTrailService;
use App\Services\SiswaSqlGenerator\SiswaDataNormalizerService;
use App\Services\SiswaSqlGenerator\SiswaSqlBuilderService;
use App\Services\SiswaSqlGenerator\SpreadsheetReaderService;
use App\Services\SiswaSqlGenerator\XlsxWriterService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Inertia\Inertia;
use Throwable;

class SiswaSqlGeneratorController extends Controller
{
    private const TMP_DIR = 'app/siswa-sql-generator';

    public function __construct(
        private readonly SpreadsheetReaderService $reader,
        private readonly SiswaDataNormalizerService $normalizer,
        private readonly SiswaSqlBuilderService $sqlBuilder,
        private readonly XlsxWriterService $xlsxWriter,
        private readonly AuditTrailService $auditTrail,
    ) {}

    public function index(Request $request)
    {
        $token = trim((string) $request->query('token', ''));

        if ($token !== '') {
            $payload = $this->loadSessionPayload($token);
            if ($payload === null) {
                return redirect()->route('siswa.sql-generator.index')
                    ->with('warning', 'Sesi data sudah kedaluwarsa. Silakan upload ulang file CSV/XLSX.');
            }

            $options = array_merge($this->defaultOptions(), $payload['options'] ?? []);
            $sqlOutput = $this->sqlBuilder->build($payload['normalized']['rows'], array_merge($options, [
                'source_filename' => $payload['filename'],
            ]));

            return Inertia::render('NewMigration/SiswaSqlGenerator/SiswaSqlGeneratorIndex', [
                'defaultOptions' => $options,
                'result' => $this->buildClientPayload(
                    $token,
                    $payload['filename'],
                    $payload['sheets'],
                    $payload['normalized'],
                    $sqlOutput,
                    $options
                ),
            ]);
        }

        return Inertia::render('NewMigration/SiswaSqlGenerator/SiswaSqlGeneratorIndex', [
            'defaultOptions' => $this->defaultOptions(),
            'result' => null,
        ]);
    }

    public function process(Request $request)
    {
        $validated = $request->validate([
            'file' => 'required|file|mimes:csv,txt,xlsx|max:25600',
            'gender_format' => 'nullable|in:full,short',
            'phone_format' => 'nullable|in:local,international,e164',
            'date_order' => 'nullable|in:auto,DMY,MDY',
            'schema_preset' => 'nullable|in:master_siswas,csv_columns',
            'export_format' => 'nullable|in:sql,csv,xlsx',
            'table_name' => 'nullable|string|max:64',
            'sql_mode' => 'nullable|in:insert,insert_ignore,upsert',
            'chunk_size' => 'nullable|integer|min:1|max:1000',
            'include_warnings' => 'nullable|boolean',
            'include_errors' => 'nullable|boolean',
            'include_timestamps' => 'nullable|boolean',
            'tahun_ajaran' => 'nullable|string|max:20',
            'status_siswa' => 'nullable|string|max:30',
            'default_sekolah_id' => 'nullable|integer|min:1|max:99',
        ], [
            'file.required' => 'Pilih file CSV atau XLSX terlebih dahulu.',
            'file.mimes' => 'Format file harus .csv atau .xlsx.',
            'file.max' => 'Ukuran file maksimal 25 MB.',
        ]);

        $options = array_merge($this->defaultOptions(), [
            'gender_format' => $validated['gender_format'] ?? 'full',
            'phone_format' => $validated['phone_format'] ?? 'local',
            'date_order' => $validated['date_order'] ?? 'auto',
            'schema_preset' => $validated['schema_preset'] ?? 'master_siswas',
            'export_format' => $validated['export_format'] ?? 'sql',
            'table_name' => $validated['table_name'] ?? (($validated['schema_preset'] ?? 'master_siswas') === 'master_siswas' ? 'master_siswas' : 'siswa'),
            'sql_mode' => $validated['sql_mode'] ?? 'insert',
            'chunk_size' => (int) ($validated['chunk_size'] ?? 250),
            'include_warnings' => $request->boolean('include_warnings', true),
            'include_errors' => $request->boolean('include_errors', false),
            'include_timestamps' => $request->boolean('include_timestamps', true),
            'filter_sheet' => 'all',
            'tahun_ajaran' => $validated['tahun_ajaran'] ?? '2025/2026',
            'status_siswa' => $validated['status_siswa'] ?? 'Aktif',
            'default_sekolah_id' => (int) ($validated['default_sekolah_id'] ?? 1),
        ]);

        $uploadedFile = $request->file('file');
        $originalName = $uploadedFile->getClientOriginalName();
        $extension = $uploadedFile->getClientOriginalExtension();

        try {
            $bundle = $this->reader->readAll(
                $uploadedFile->getRealPath(),
                $extension,
                null,
                $originalName
            );

            if (empty($bundle['sheets'])) {
                return back()->withErrors(['file' => 'File tidak memiliki tab atau baris data yang dapat diproses.']);
            }

            $normalized = $this->normalizer->processWorkbook($bundle['sheets'], $options);
            if (empty($normalized['rows'])) {
                return back()->withErrors(['file' => 'Tidak ada baris siswa ditemukan setelah baris header.']);
            }

            $sqlOutput = $this->sqlBuilder->build($normalized['rows'], array_merge($options, [
                'source_filename' => $originalName,
            ]));

            $token = $this->persistSessionPayload([
                'filename' => $originalName,
                'sheets' => $bundle['sheet_names'],
                'normalized' => $normalized,
                'options' => $options,
            ]);

            $counts = $normalized['summary']['counts'];
            $this->auditTrail->log(
                module: 'siswa_sql_generator',
                event: 'sql_source_uploaded',
                description: "Mengunggah dan memvalidasi sumber siswa {$originalName} ({$counts['total']} baris, " . count($bundle['sheet_names']) . ' tab)',
                properties: [
                    'filename' => $originalName,
                    'extension' => strtolower($extension),
                    'sheet_count' => count($bundle['sheet_names']),
                    'sheets' => $bundle['sheet_names'],
                    'total_rows' => $counts['total'],
                    'clean_rows' => $counts['clean'],
                    'fixed_rows' => $counts['fixed'],
                    'warning_rows' => $counts['warning'],
                    'error_rows' => $counts['error'],
                    'sql_included_rows' => $sqlOutput['included_count'],
                    'sql_excluded_rows' => $sqlOutput['excluded_count'],
                    'schema_preset' => $options['schema_preset'],
                    'table_name' => $options['table_name'],
                    'sql_mode' => $options['sql_mode'],
                ],
                batchKey: $this->auditBatchKey($token)
            );

            return redirect()->route('siswa.sql-generator.index', ['token' => $token]);
        } catch (Throwable $e) {
            return back()->withErrors(['file' => 'Gagal memproses file: ' . $e->getMessage()]);
        }
    }

    public function rebuildSql(Request $request, string $token)
    {
        $payload = $this->loadSessionPayload($token);
        if ($payload === null) {
            return redirect()->route('siswa.sql-generator.index')
                ->with('warning', 'Sesi data sudah kedaluwarsa. Silakan upload ulang file CSV/XLSX.');
        }

        $previousOptions = $payload['options'];
        $options = array_merge($previousOptions, [
            'export_format' => in_array($request->input('export_format'), ['sql', 'csv', 'xlsx'], true)
                ? $request->input('export_format')
                : ($previousOptions['export_format'] ?? 'sql'),
            'schema_preset' => $request->input('schema_preset', $previousOptions['schema_preset']),
            'table_name' => $request->input('table_name', $previousOptions['table_name']),
            'sql_mode' => $request->input('sql_mode', $previousOptions['sql_mode']),
            'chunk_size' => (int) $request->input('chunk_size', $previousOptions['chunk_size']),
            'include_warnings' => $request->boolean('include_warnings', true),
            'include_errors' => $request->boolean('include_errors', false),
            'include_timestamps' => $request->boolean('include_timestamps', true),
            'filter_sheet' => (string) $request->input('filter_sheet', $previousOptions['filter_sheet'] ?? 'all'),
            'tahun_ajaran' => (string) $request->input('tahun_ajaran', $previousOptions['tahun_ajaran']),
            'status_siswa' => (string) $request->input('status_siswa', $previousOptions['status_siswa']),
        ]);

        $sqlOutput = $this->sqlBuilder->build($payload['normalized']['rows'], array_merge($options, [
            'source_filename' => $payload['filename'],
        ]));

        $payload['options'] = $options;
        $this->overwriteSessionPayload($token, $payload);

        $optionChanges = $this->buildOptionDiff($previousOptions, $options);
        $this->auditTrail->log(
            module: 'siswa_sql_generator',
            event: 'sql_rebuilt',
            description: "Memperbarui konfigurasi SQL untuk {$payload['filename']} ({$sqlOutput['included_count']} baris, mode {$options['sql_mode']})",
            properties: [
                'filename' => $payload['filename'],
                'filter_sheet' => $options['filter_sheet'],
                'schema_preset' => $options['schema_preset'],
                'table_name' => $options['table_name'],
                'sql_mode' => $options['sql_mode'],
                'chunk_size' => $options['chunk_size'],
                'included_count' => $sqlOutput['included_count'],
                'excluded_count' => $sqlOutput['excluded_count'],
                'batch_count' => $sqlOutput['batch_count'],
            ],
            changes: $optionChanges,
            batchKey: $this->auditBatchKey($token)
        );

        return redirect()->route('siswa.sql-generator.index', ['token' => $token]);
    }

    public function downloadSql(string $token)
    {
        $payload = $this->loadSessionPayload($token);
        abort_if($payload === null, 404, 'Sesi file tidak ditemukan atau sudah kedaluwarsa.');

        $options = $payload['options'];
        $sqlOutput = $this->sqlBuilder->build($payload['normalized']['rows'], array_merge($options, [
            'source_filename' => $payload['filename'],
        ]));

        $baseName = pathinfo($payload['filename'], PATHINFO_FILENAME);
        $scope = ($options['filter_sheet'] ?? 'all') !== 'all' ? '_' . $options['filter_sheet'] : '';
        $safeBase = preg_replace('/[^a-zA-Z0-9_\-]/', '_', $baseName . $scope) ?: 'data_siswa';
        $downloadName = $safeBase . '_' . date('Ymd_His') . '.sql';

        $this->auditTrail->log(
            module: 'siswa_sql_generator',
            event: 'sql_downloaded',
            description: "Mengunduh file SQL {$downloadName} dari {$payload['filename']} ({$sqlOutput['included_count']} baris)",
            properties: [
                'filename' => $payload['filename'],
                'download_filename' => $downloadName,
                'filter_sheet' => $options['filter_sheet'] ?? 'all',
                'schema_preset' => $options['schema_preset'],
                'table_name' => $options['table_name'],
                'sql_mode' => $options['sql_mode'],
                'included_count' => $sqlOutput['included_count'],
                'excluded_count' => $sqlOutput['excluded_count'],
                'batch_count' => $sqlOutput['batch_count'],
                'sql_bytes' => strlen($sqlOutput['sql']),
            ],
            batchKey: $this->auditBatchKey($token)
        );

        return response($sqlOutput['sql'], 200, [
            'Content-Type' => 'application/sql; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $downloadName . '"',
        ]);
    }

    public function downloadExport(Request $request, string $token)
    {
        $payload = $this->loadSessionPayload($token);
        abort_if($payload === null, 404, 'Sesi file tidak ditemukan atau sudah kedaluwarsa.');

        $format = strtolower((string) $request->query('format', $payload['options']['export_format'] ?? 'csv'));
        if (!in_array($format, ['csv', 'xlsx'], true)) {
            $format = 'csv';
        }

        $options = $payload['options'];
        $rows = $payload['normalized']['rows'];
        $baseName = pathinfo($payload['filename'], PATHINFO_FILENAME);
        $scope = ($options['filter_sheet'] ?? 'all') !== 'all' ? '_' . $options['filter_sheet'] : '';
        $safeBase = preg_replace('/[^a-zA-Z0-9_\-]/', '_', $baseName . $scope) ?: 'data_siswa';
        $downloadName = "{$safeBase}_bersih_" . date('Ymd_His') . ".{$format}";

        $content = $format === 'xlsx'
            ? $this->sqlBuilder->buildNormalizedXlsx($rows, $options)
            : $this->sqlBuilder->buildNormalizedCsv($rows, $options);

        $previewMeta = $this->sqlBuilder->buildNormalizedPreview($rows, $options, 1);

        $this->auditTrail->log(
            module: 'siswa_sql_generator',
            event: 'normalized_exported',
            description: "Mengekspor data siswa bersih {$downloadName} (" . strtoupper($format) . ", {$previewMeta['total_rows']} baris)",
            properties: [
                'filename' => $payload['filename'],
                'download_filename' => $downloadName,
                'export_format' => $format,
                'filter_sheet' => $options['filter_sheet'] ?? 'all',
                'schema_preset' => $options['schema_preset'],
                'exported_rows' => $previewMeta['total_rows'],
                'file_bytes' => strlen($content),
            ],
            batchKey: $this->auditBatchKey($token)
        );

        $contentType = $format === 'xlsx'
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'text/csv; charset=UTF-8';

        return response($content, 200, [
            'Content-Type' => $contentType,
            'Content-Disposition' => 'attachment; filename="' . $downloadName . '"',
        ]);
    }

    public function downloadAnomalies(Request $request, string $token)
    {
        $payload = $this->loadSessionPayload($token);
        abort_if($payload === null, 404, 'Sesi file tidak ditemukan atau sudah kedaluwarsa.');

        $format = strtolower((string) $request->query('format', 'csv'));
        if (!in_array($format, ['csv', 'xlsx'], true)) {
            $format = 'csv';
        }

        $content = $format === 'xlsx'
            ? $this->sqlBuilder->buildAnomalyXlsx($payload['normalized']['rows'])
            : $this->sqlBuilder->buildAnomalyCsv($payload['normalized']['rows']);

        $downloadName = 'laporan_anomali_siswa_' . date('Ymd_His') . ".{$format}";
        $counts = $payload['normalized']['summary']['counts'] ?? [];

        $this->auditTrail->log(
            module: 'siswa_sql_generator',
            event: 'anomalies_downloaded',
            description: "Mengunduh laporan anomali {$downloadName} untuk {$payload['filename']}",
            properties: [
                'filename' => $payload['filename'],
                'download_filename' => $downloadName,
                'export_format' => $format,
                'fixed_rows' => $counts['fixed'] ?? 0,
                'warning_rows' => $counts['warning'] ?? 0,
                'error_rows' => $counts['error'] ?? 0,
            ],
            batchKey: $this->auditBatchKey($token)
        );

        $contentType = $format === 'xlsx'
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'text/csv; charset=UTF-8';

        return response($content, 200, [
            'Content-Type' => $contentType,
            'Content-Disposition' => 'attachment; filename="' . $downloadName . '"',
        ]);
    }

    public function downloadTemplate(Request $request)
    {
        $format = strtolower((string) $request->query('format', 'csv'));
        if (!in_array($format, ['csv', 'xlsx'], true)) {
            $format = 'csv';
        }

        $headers = [
            'No', 'Nama Siswa', 'NIS', 'NISN', 'Jenis Kelamin', 'Tempat',
            'Tanggal Lahir', 'Agama', 'Nama Ayah', 'Nama Ibu', 'Alamat',
            'No Telepon', 'Email', 'Asal Sekolah', 'Kelas',
        ];

        $sampleRows = [
            [
                '1', 'Abdul Gadir Alatas', '102261524', '3190776673', 'L', 'Jakarta',
                '04/07/2019', 'Islam', 'M Alhasan Alatas', 'Mustika Zahra',
                'JLN KARYA BAKTI NO.9 RT 1 RW 6 TUGU TANAH BARU BEJI DEPOK',
                '81333555717', 'abdulgadir0407@gmail.com', 'TK Avicenna Jagakarsa', '',
            ],
            [
                '2', 'Aisyah Putri Rahmawati', '102261525', '0098765432', 'Perempuan', 'Depok',
                '17 Agustus 2018', 'islam', 'Rahmat Hidayat', 'Siti Aminah',
                'Jl. Raya Lenteng Agung No. 12 Jakarta Selatan',
                '+62 812-3456-7890', 'AISYAH.PUTRI@GMAIL.COM', 'TK Avicenna Jagakarsa', '1A',
            ],
            [
                '3', 'Bima Pratama Wijaya', '102261526', '3190776675', 'Laki-Laki', 'Tangerang',
                '2010-03-21', 'Kristen', 'Hendra Wijaya', 'Dewi Lestari',
                'Perumahan Cinere Mas Blok B2 Depok',
                '628119876543', '', 'SMP Avicenna Cinere', '10 A',
            ],
            [
                '4', 'Contoh Data Bermasalah', '102261526', '31907766', 'X', 'Bogor',
                '31/02/2019', 'Islam', 'Ahmad Fauzi', 'Rina Kartika',
                'Jl. Merdeka No. 5',
                '8.13336E+10', 'email-tidak-valid', 'SD Avicenna Jagakarsa', 'Kelas B',
            ],
        ];

        if ($format === 'xlsx') {
            $xlsx = $this->xlsxWriter->buildWorkbook([[
                'name' => 'Template Siswa',
                'headers' => $headers,
                'rows' => $sampleRows,
            ]]);

            return response($xlsx, 200, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Content-Disposition' => 'attachment; filename="template_master_siswa_15_kolom.xlsx"',
            ]);
        }

        $handle = fopen('php://temp', 'r+');
        fwrite($handle, "\xEF\xBB\xBF");
        fputcsv($handle, $headers);
        foreach ($sampleRows as $row) {
            fputcsv($handle, $row);
        }
        rewind($handle);
        $csv = stream_get_contents($handle) ?: '';
        fclose($handle);

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="template_master_siswa_15_kolom.csv"',
        ]);
    }

    private function defaultOptions(): array
    {
        return [
            'gender_format' => 'full',
            'phone_format' => 'local',
            'date_order' => 'auto',
            'schema_preset' => 'master_siswas',
            'export_format' => 'sql',
            'table_name' => 'master_siswas',
            'sql_mode' => 'insert',
            'chunk_size' => 250,
            'include_warnings' => true,
            'include_errors' => false,
            'include_timestamps' => true,
            'filter_sheet' => 'all',
            'tahun_ajaran' => '2025/2026',
            'status_siswa' => 'Aktif',
            'default_sekolah_id' => 1,
        ];
    }

    private function buildClientPayload(
        string $token,
        string $filename,
        array $sheetNames,
        array $normalized,
        array $sqlOutput,
        array $options
    ): array {
        $sqlLines = explode("\n", $sqlOutput['sql']);
        $previewLimit = 250;
        $isTruncated = count($sqlLines) > $previewLimit;
        $sqlPreview = $isTruncated
            ? implode("\n", array_slice($sqlLines, 0, $previewLimit)) . "\n-- ... (" . (count($sqlLines) - $previewLimit) . " baris lainnya tersedia di file .sql hasil download)"
            : $sqlOutput['sql'];

        $tabularPreview = $this->sqlBuilder->buildNormalizedPreview($normalized['rows'], $options, 20);

        return [
            'token' => $token,
            'filename' => $filename,
            'sheets' => $sheetNames,
            'tab_recap' => $normalized['tab_recap'],
            'header_map' => $normalized['header_map'],
            'summary' => $normalized['summary'],
            'rows' => $normalized['rows'],
            'sql_preview' => $sqlPreview,
            'sql_truncated' => $isTruncated,
            'sql_total_lines' => count($sqlLines),
            'tabular_preview' => $tabularPreview,
            'sql_meta' => [
                'included_count' => $sqlOutput['included_count'],
                'excluded_count' => $sqlOutput['excluded_count'],
                'batch_count' => $sqlOutput['batch_count'],
                'columns' => $sqlOutput['columns'],
            ],
            'options' => $options,
        ];
    }

    private function persistSessionPayload(array $payload): string
    {
        $dir = storage_path(self::TMP_DIR);
        File::ensureDirectoryExists($dir);
        $this->cleanupOldTempFiles($dir);

        $token = bin2hex(random_bytes(16));
        File::put($dir . DIRECTORY_SEPARATOR . $token . '.json', json_encode($payload, JSON_UNESCAPED_UNICODE));

        return $token;
    }

    private function overwriteSessionPayload(string $token, array $payload): void
    {
        if (!preg_match('/^[a-f0-9]{32}$/', $token)) {
            return;
        }
        $path = storage_path(self::TMP_DIR . DIRECTORY_SEPARATOR . $token . '.json');
        File::put($path, json_encode($payload, JSON_UNESCAPED_UNICODE));
    }

    private function loadSessionPayload(string $token): ?array
    {
        if (!preg_match('/^[a-f0-9]{32}$/', $token)) {
            return null;
        }
        $path = storage_path(self::TMP_DIR . DIRECTORY_SEPARATOR . $token . '.json');
        if (!File::exists($path)) {
            return null;
        }

        $decoded = json_decode((string) File::get($path), true);
        return is_array($decoded) ? $decoded : null;
    }

    private function cleanupOldTempFiles(string $dir): void
    {
        $cutoff = time() - 7200;
        foreach (File::files($dir) as $file) {
            if ($file->getMTime() < $cutoff) {
                @unlink($file->getPathname());
            }
        }
    }

    private function auditBatchKey(string $token): string
    {
        return 'sqlgen_' . substr($token, 0, 16);
    }

    /**
     * @param  array<string, mixed>  $previous
     * @param  array<string, mixed>  $current
     * @return array{old?: array<string, mixed>, attributes?: array<string, mixed>}
     */
    private function buildOptionDiff(array $previous, array $current): array
    {
        $trackedKeys = [
            'export_format',
            'filter_sheet',
            'schema_preset',
            'table_name',
            'sql_mode',
            'chunk_size',
            'include_warnings',
            'include_errors',
            'include_timestamps',
            'tahun_ajaran',
            'status_siswa',
        ];

        $old = [];
        $attributes = [];

        foreach ($trackedKeys as $key) {
            $before = $previous[$key] ?? null;
            $after = $current[$key] ?? null;
            if ($before !== $after) {
                $old[$key] = $before;
                $attributes[$key] = $after;
            }
        }

        return $attributes === [] ? [] : ['old' => $old, 'attributes' => $attributes];
    }
}
