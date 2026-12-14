<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Services\Audit\AuditFileMetadataExtractor;
use App\Services\Audit\AuditModuleRegistry;
use App\Services\Audit\AuditTrailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Menerima laporan error ringan dari browser (React ErrorBoundary, JS error,
 * kegagalan network/Axios, serta penolakan upload file/gambar di sisi klien).
 */
class ClientAuditLogController extends Controller
{
    public function __construct(
        private readonly AuditTrailService $auditTrail,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event' => 'required|in:client_js_error,client_react_crash,client_network_error,client_upload_rejected',
            'message' => 'required|string|max:500',
            'page_url' => 'nullable|string|max:500',
            'component_stack' => 'nullable|string|max:2000',
            'status_code' => 'nullable|integer|min:0|max:599',
            'file_meta' => 'nullable|array',
            'file_meta.name' => 'nullable|string|max:150',
            'file_meta.size_bytes' => 'nullable|integer|min:0',
            'file_meta.mime_type' => 'nullable|string|max:120',
            'file_meta.field' => 'nullable|string|max:80',
            'context' => 'nullable|array',
        ]);

        $event = $validated['event'];
        $isUploadRejected = $event === 'client_upload_rejected';

        $module = $isUploadRejected ? $this->resolveModuleFromPageUrl($validated['page_url'] ?? '') : 'frontend';
        $category = $isUploadRejected ? AuditModuleRegistry::CATEGORY_VALIDATION : AuditModuleRegistry::CATEGORY_ERROR;
        $severity = $event === 'client_react_crash'
            ? AuditModuleRegistry::SEVERITY_CRITICAL
            : AuditModuleRegistry::SEVERITY_WARNING;

        $properties = array_filter([
            'page_url' => $validated['page_url'] ?? null,
            'status_code' => $validated['status_code'] ?? null,
            'component_stack' => $validated['component_stack'] ?? null,
            'files' => ! empty($validated['file_meta']) ? [$this->normalizeFileMeta($validated['file_meta'])] : null,
            'client_context' => $validated['context'] ?? null,
        ], fn ($val) => $val !== null);

        $this->auditTrail->log(
            module: $module,
            event: $event,
            description: $validated['message'],
            properties: $properties,
            severity: $severity,
            category: $category
        );

        return response()->json(['recorded' => true], 202);
    }

    private function resolveModuleFromPageUrl(string $pageUrl): string
    {
        $path = (string) (parse_url($pageUrl, PHP_URL_PATH) ?: '');
        if ($path === '') {
            return 'frontend';
        }

        return AuditFileMetadataExtractor::inferModuleFromRequest(Request::create($path, 'GET'));
    }

    /**
     * @param  array<string, mixed>  $fileMeta
     * @return array<string, mixed>
     */
    private function normalizeFileMeta(array $fileMeta): array
    {
        $sizeBytes = (int) ($fileMeta['size_bytes'] ?? 0);

        return [
            'field' => $fileMeta['field'] ?? 'file',
            'original_name' => $fileMeta['name'] ?? '-',
            'mime_type' => $fileMeta['mime_type'] ?? '-',
            'size_bytes' => $sizeBytes,
            'size_human' => AuditFileMetadataExtractor::formatBytes($sizeBytes),
            'is_valid' => false,
        ];
    }
}
