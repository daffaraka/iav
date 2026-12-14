<?php

namespace App\Services\Audit;

use App\Models\NewMigration\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Spatie\Activitylog\Support\ActivityLogger;
use Throwable;

/**
 * Layanan terpusat untuk mencatat event audit non-CRUD, workflow bisnis,
 * pengelompokan batch, serta penonaktifan audit saat seeding/migrasi.
 */
class AuditTrailService
{
    private ?string $currentBatchKey = null;

    public function currentBatchKey(): ?string
    {
        return $this->currentBatchKey;
    }

    /**
     * Jalankan sekumpulan aksi di bawah satu batch_key yang sama.
     */
    public function runInBatch(callable $callback, ?string $batchKey = null): mixed
    {
        $previous = $this->currentBatchKey;
        $this->currentBatchKey = $batchKey ?: ('batch_' . Str::lower(Str::random(16)));

        try {
            return $callback($this->currentBatchKey);
        } finally {
            $this->currentBatchKey = $previous;
        }
    }

    /**
     * Nonaktifkan pencatatan audit sementara (mis. untuk DatabaseSeeder atau sinkronisasi massal).
     */
    public function withoutAuditing(callable $callback): mixed
    {
        return app(ActivityLogger::class)->withoutLogging(fn () => $callback());
    }

    /**
     * Catat event audit kustom (workflow, autentikasi, ekspor, AI analytics, QR scan, dll.).
     *
     * @param  array<string, mixed>  $properties
     * @param  array<string, mixed>  $changes
     */
    public function log(
        string $module,
        string $event,
        string $description,
        ?Model $subject = null,
        array $properties = [],
        ?string $severity = null,
        ?Model $causer = null,
        array $changes = [],
        ?string $batchKey = null,
        ?string $category = null
    ): ?AuditLog {
        try {
            $resolvedSeverity = $severity ?: AuditModuleRegistry::defaultSeverityForEvent($event);
            $resolvedCategory = $category ?: AuditModuleRegistry::resolveCategoryForEvent($event, $module);
            $resolvedBatch = $batchKey ?? $this->currentBatchKey;
            $actor = $causer ?? Auth::user();

            $logger = app(ActivityLogger::class)
                ->useLog($module)
                ->event($event)
                ->withProperties(AuditModuleRegistry::redactArray($properties))
                ->withChanges(AuditModuleRegistry::redactArray($changes))
                ->tap(function (Model $activity) use ($module, $resolvedSeverity, $resolvedCategory, $resolvedBatch): void {
                    $activity->setAttribute('module', $module);
                    $activity->setAttribute('category', $resolvedCategory);
                    $activity->setAttribute('severity', $resolvedSeverity);
                    if ($resolvedBatch !== null) {
                        $activity->setAttribute('batch_key', $resolvedBatch);
                    }
                });

            if ($subject !== null) {
                $logger->performedOn($subject);
            }

            if ($actor instanceof Model) {
                $logger->causedBy($actor);
            } else {
                $logger->causedByAnonymous();
            }

            $logged = $logger->log($description);

            return $logged instanceof AuditLog ? $logged : null;
        } catch (Throwable $e) {
            Log::warning('AuditTrailService gagal mencatat log.', [
                'module' => $module,
                'event' => $event,
                'message' => $e->getMessage(),
            ]);

            return null;
        }
    }
}
