<?php

namespace App\Services\Audit;

use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

/**
 * Mengekstrak metadata file/gambar yang aman (tanpa isi file biner) dan memetakan
 * URL/route request ke modul fungsional IAV.
 */
final class AuditFileMetadataExtractor
{
    private const UPLOAD_ERROR_LABELS = [
        UPLOAD_ERR_OK => 'OK',
        UPLOAD_ERR_INI_SIZE => 'Ukuran file melebihi batas upload_max_filesize server PHP',
        UPLOAD_ERR_FORM_SIZE => 'Ukuran file melebihi batas MAX_FILE_SIZE form',
        UPLOAD_ERR_PARTIAL => 'File hanya terunggah sebagian',
        UPLOAD_ERR_NO_FILE => 'Tidak ada file yang terunggah',
        UPLOAD_ERR_NO_TMP_DIR => 'Folder sementara server tidak tersedia',
        UPLOAD_ERR_CANT_WRITE => 'Gagal menulis file ke disk server',
        UPLOAD_ERR_EXTENSION => 'Upload dihentikan oleh ekstensi PHP',
    ];

    /**
     * @return array<int, array<string, mixed>>
     */
    public static function extractFromRequest(Request $request): array
    {
        $files = $request->allFiles();
        if ($files === []) {
            return [];
        }

        $metadata = [];
        self::collectFiles($files, '', $metadata);

        return $metadata;
    }

    /**
     * @param  array<mixed>  $items
     * @param  array<int, array<string, mixed>>  $metadata
     */
    private static function collectFiles(array $items, string $prefix, array &$metadata): void
    {
        foreach ($items as $key => $value) {
            $fieldPath = $prefix === '' ? (string) $key : "{$prefix}.{$key}";

            if ($value instanceof UploadedFile) {
                $sizeBytes = $value->isValid() ? (int) ($value->getSize() ?? 0) : 0;
                $errorCode = $value->getError();

                $metadata[] = [
                    'field' => $fieldPath,
                    'original_name' => mb_substr($value->getClientOriginalName(), 0, 150),
                    'extension' => strtolower($value->getClientOriginalExtension()),
                    'mime_type' => $value->getClientMimeType(),
                    'size_bytes' => $sizeBytes,
                    'size_human' => self::formatBytes($sizeBytes),
                    'is_valid' => $value->isValid(),
                    'upload_error_code' => $errorCode,
                    'upload_error_label' => self::UPLOAD_ERROR_LABELS[$errorCode] ?? 'Error upload tidak dikenal',
                ];

                continue;
            }

            if (is_array($value)) {
                self::collectFiles($value, $fieldPath, $metadata);
            }
        }
    }

    public static function formatBytes(int $bytes): string
    {
        if ($bytes <= 0) {
            return '0 B';
        }

        if ($bytes < 1024) {
            return "{$bytes} B";
        }

        if ($bytes < 1048576) {
            return round($bytes / 1024, 1) . ' KB';
        }

        return round($bytes / 1048576, 2) . ' MB';
    }

    public static function inferModuleFromRequest(Request $request): string
    {
        $path = ltrim($request->path(), '/');

        return match (true) {
            str_starts_with($path, 'login'),
            str_starts_with($path, 'logout'),
            str_starts_with($path, 'register'),
            str_starts_with($path, 'forgot-password'),
            str_starts_with($path, 'reset-password'),
            str_starts_with($path, 'password'),
            str_starts_with($path, 'profile'),
            str_starts_with($path, 'verify-email') => 'auth',

            str_starts_with($path, 'user'),
            str_starts_with($path, 'role'),
            str_starts_with($path, 'master-guru') => 'iam',

            str_starts_with($path, 'dashboard/aqr/tiket-karyawan') => 'aqr_tiket_karyawan',

            str_starts_with($path, 'dashboard/aqr'),
            str_starts_with($path, 'helpdesk'),
            str_starts_with($path, 'aqr-option'),
            str_starts_with($path, 'topik-permasalahan'),
            str_starts_with($path, 'featured-question') => 'aqr_tiket',

            str_starts_with($path, 'timeline-project'),
            str_starts_with($path, 'kanban') => 'kanban_project',

            str_starts_with($path, 'wig'),
            str_starts_with($path, 'departement'),
            str_starts_with($path, 'lead-measure') => 'wig_sdm',

            str_starts_with($path, 'siswa/sql-generator') => 'siswa_sql_generator',

            str_starts_with($path, 'penjemputan-harian'),
            str_starts_with($path, 'penjemput-datang'),
            str_starts_with($path, 'scan-qr') => 'penjemputan',

            str_starts_with($path, 'sekolah'),
            str_starts_with($path, 'master-'),
            str_starts_with($path, 'persebaran-ptn'),
            str_starts_with($path, 'prestasi-'),
            str_starts_with($path, 'siswa') => 'akademik',

            str_starts_with($path, 'avicenna-way'),
            str_starts_with($path, 'lowongan-'),
            str_starts_with($path, 'notifications') => 'sdm_budaya',

            str_starts_with($path, 'operasional'),
            str_starts_with($path, 'audit-log') => 'operasional',

            default => 'system',
        };
    }
}
