<?php

namespace App\Http\Middleware;

use App\Services\Audit\AuditFileMetadataExtractor;
use App\Services\Audit\AuditModuleRegistry;
use App\Services\Audit\AuditRequestContext;
use App\Services\Audit\AuditTrailService;
use Closure;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Request;
use Illuminate\Support\ViewErrorBag;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

/**
 * Middleware global (Smart Fallback) yang otomatis mencatat:
 * 1. Kegagalan validasi form & upload file/gambar (422, 413, atau redirect with errors)
 * 2. Error HTTP (401, 403, 404, 419, 429, 500+)
 * 3. Ekspor/unduhan file serta mutasi POST/PUT/PATCH/DELETE yang belum tercatat Model CRUD.
 */
class AuditHttpRequestsMiddleware
{
    private const IGNORED_PATH_PREFIXES = [
        'audit-log/client-event',
        'up',
        '_debugbar',
        'sanctum/csrf-cookie',
    ];

    private const STATIC_ASSET_EXTENSIONS = [
        'js', 'css', 'map', 'ico', 'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'woff', 'woff2', 'ttf',
    ];

    public function __construct(
        private readonly AuditRequestContext $requestContext,
        private readonly AuditTrailService $auditTrail,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $this->requestContext->reset();

        if ($this->shouldSkipPath($request)) {
            return $next($request);
        }

        $module = AuditFileMetadataExtractor::inferModuleFromRequest($request);

        try {
            $response = $next($request);
        } catch (ValidationException $e) {
            $this->logValidationOrUploadFailure($request, $module, $e->status, $e->errors());
            throw $e;
        } catch (PostTooLargeException $e) {
            $this->logPayloadTooLarge($request, $module);
            throw $e;
        } catch (Throwable $e) {
            $status = $e instanceof HttpExceptionInterface ? $e->getStatusCode() : 500;
            $this->logHttpError($request, $module, $status);
            throw $e;
        }

        $this->recordOutcome($request, $response);

        return $response;
    }

    private function shouldSkipPath(Request $request): bool
    {
        $path = ltrim($request->path(), '/');
        foreach (self::IGNORED_PATH_PREFIXES as $prefix) {
            if ($path === $prefix || str_starts_with($path, $prefix . '/')) {
                return true;
            }
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

        return $extension !== '' && in_array($extension, self::STATIC_ASSET_EXTENSIONS, true);
    }

    private function recordOutcome(Request $request, Response $response): void
    {
        $status = $response->getStatusCode();
        $module = AuditFileMetadataExtractor::inferModuleFromRequest($request);

        if ($status === 413) {
            $this->logPayloadTooLarge($request, $module);

            return;
        }

        $validationErrors = $this->extractValidationErrors($request, $response, $status);
        if ($validationErrors !== []) {
            $this->logValidationOrUploadFailure($request, $module, $status, $validationErrors);

            return;
        }

        if ($status >= 400) {
            $this->logHttpError($request, $module, $status);

            return;
        }

        if ($this->requestContext->wasHandled()) {
            return;
        }

        if ($response instanceof BinaryFileResponse || $response instanceof StreamedResponse) {
            if (! str_starts_with(ltrim($request->path(), '/'), 'audit-log')) {
                $this->auditTrail->log(
                    module: $module,
                    event: 'file_exported',
                    description: 'Mengunduh / mengekspor file dari ' . ($request->route()?->getName() ?: '/' . ltrim($request->path(), '/')),
                    properties: ['route_name' => $request->route()?->getName(), 'status_code' => $status],
                    severity: AuditModuleRegistry::SEVERITY_INFO,
                    category: AuditModuleRegistry::CATEGORY_ACTIVITY
                );
            }

            return;
        }

        if (in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
            $routeLabel = $request->route()?->getName() ?: '/' . ltrim($request->path(), '/');
            $inputKeys = array_values(array_diff(array_keys($request->except(['_token', '_method'])), AuditModuleRegistry::SENSITIVE_FIELDS));

            $this->auditTrail->log(
                module: $module,
                event: 'controller_mutation',
                description: "Menjalankan aksi {$request->method()} pada {$routeLabel}",
                properties: [
                    'route_name' => $request->route()?->getName(),
                    'status_code' => $status,
                    'input_keys' => array_slice($inputKeys, 0, 20),
                ],
                severity: AuditModuleRegistry::SEVERITY_INFO,
                category: AuditModuleRegistry::CATEGORY_ACTIVITY
            );
        }
    }

    private function logPayloadTooLarge(Request $request, string $module): void
    {
        $this->auditTrail->log(
            module: $module,
            event: 'upload_too_large',
            description: 'Upload ditolak server karena ukuran payload melebihi batas (HTTP 413)',
            properties: [
                'status_code' => 413,
                'content_length' => $request->server('CONTENT_LENGTH'),
                'files' => AuditFileMetadataExtractor::extractFromRequest($request),
            ],
            severity: AuditModuleRegistry::SEVERITY_WARNING,
            category: AuditModuleRegistry::CATEGORY_VALIDATION
        );
    }

    /**
     * @param  array<string, array<int, string>>  $validationErrors
     */
    private function logValidationOrUploadFailure(
        Request $request,
        string $module,
        int $status,
        array $validationErrors
    ): void {
        $files = AuditFileMetadataExtractor::extractFromRequest($request);
        $isUploadFailure = $this->looksLikeUploadFailure($validationErrors, $files);
        $event = $isUploadFailure ? 'upload_failed' : 'validation_failed';

        $failedFields = array_keys($validationErrors);
        $firstMessage = (string) collect($validationErrors)->flatten()->first();
        $fieldsSummary = implode(', ', array_slice($failedFields, 0, 5));

        $description = $isUploadFailure
            ? "Upload file/gambar gagal pada kolom ({$fieldsSummary}): {$firstMessage}"
            : "Validasi form gagal pada kolom ({$fieldsSummary}): {$firstMessage}";

        $this->auditTrail->log(
            module: $module,
            event: $event,
            description: mb_substr($description, 0, 500),
            properties: [
                'status_code' => $status,
                'route_name' => $request->route()?->getName(),
                'failed_fields' => $failedFields,
                'validation_errors' => $validationErrors,
                'files' => $files,
            ],
            severity: AuditModuleRegistry::SEVERITY_WARNING,
            category: AuditModuleRegistry::CATEGORY_VALIDATION
        );
    }

    private function logHttpError(Request $request, string $module, int $status): void
    {
        $severity = $status >= 500
            ? AuditModuleRegistry::SEVERITY_CRITICAL
            : AuditModuleRegistry::SEVERITY_WARNING;

        $label = match ($status) {
            401 => 'Akses tidak terautentikasi (401)',
            403 => 'Akses ditolak / tidak memiliki izin (403)',
            404 => 'Halaman atau data tidak ditemukan (404)',
            419 => 'Sesi form kedaluwarsa / CSRF mismatch (419)',
            429 => 'Terlalu banyak permintaan / rate limit (429)',
            default => $status >= 500 ? "Kesalahan server internal ({$status})" : "Error HTTP ({$status})",
        };

        $this->auditTrail->log(
            module: $module,
            event: 'http_error',
            description: "{$label} pada {$request->method()} /" . ltrim($request->path(), '/'),
            properties: [
                'status_code' => $status,
                'route_name' => $request->route()?->getName(),
            ],
            severity: $severity,
            category: AuditModuleRegistry::CATEGORY_ERROR
        );
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function extractValidationErrors(Request $request, Response $response, int $status): array
    {
        if ($status === 422) {
            $decoded = json_decode((string) $response->getContent(), true);
            if (is_array($decoded) && is_array($decoded['errors'] ?? null)) {
                return $decoded['errors'];
            }
        }

        if ($response->isRedirection() && $request->hasSession()) {
            $bag = $request->session()->get('errors');
            if ($bag instanceof ViewErrorBag && $bag->any()) {
                return $bag->getBag('default')->getMessages();
            }
        }

        return [];
    }

    /**
     * @param  array<string, array<int, string>>  $validationErrors
     * @param  array<int, array<string, mixed>>  $files
     */
    private function looksLikeUploadFailure(array $validationErrors, array $files): bool
    {
        if ($files !== []) {
            foreach ($files as $file) {
                if (! ($file['is_valid'] ?? true) || array_key_exists((string) ($file['field'] ?? ''), $validationErrors)) {
                    return true;
                }
            }
        }

        $uploadKeywords = ['file', 'gambar', 'image', 'foto', 'photo', 'attachment', 'upload', 'unggah', 'mimes', 'max:', 'ukuran', 'ekstensi'];

        foreach ($validationErrors as $field => $messages) {
            $fieldLower = strtolower((string) $field);
            if (str_contains($fieldLower, 'file') || str_contains($fieldLower, 'foto') || str_contains($fieldLower, 'image') || str_contains($fieldLower, 'attachment')) {
                return true;
            }

            foreach ((array) $messages as $message) {
                $msgLower = strtolower((string) $message);
                foreach ($uploadKeywords as $kw) {
                    if (str_contains($msgLower, $kw)) {
                        return true;
                    }
                }
            }
        }

        return false;
    }
}
