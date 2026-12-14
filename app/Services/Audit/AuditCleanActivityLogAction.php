<?php

namespace App\Services\Audit;

use App\Models\NewMigration\AuditLog;
use Illuminate\Support\Carbon;
use Spatie\Activitylog\Actions\CleanActivityLogAction;

/**
 * Mengizinkan command `activitylog:clean` memangkas log berdasarkan retensi bertingkat:
 * 90 hari untuk kategori validation & error, serta 365 hari (default) untuk activity.
 */
class AuditCleanActivityLogAction extends CleanActivityLogAction
{
    public function execute(int $maxAgeInDays, ?string $logName = null): int
    {
        return (int) AuditLog::runWithPruningAllowed(function () use ($maxAgeInDays, $logName): int {
            $activityCutoff = Carbon::now()->subDays($maxAgeInDays)->format('Y-m-d H:i:s');
            $errorDays = max(1, (int) config('activitylog.error_retention_days', 90));
            $errorCutoff = Carbon::now()->subDays($errorDays)->format('Y-m-d H:i:s');

            $deletedActivity = AuditLog::query()
                ->whereNotIn('category', [
                    AuditModuleRegistry::CATEGORY_VALIDATION,
                    AuditModuleRegistry::CATEGORY_ERROR,
                ])
                ->where('created_at', '<', $activityCutoff)
                ->when($logName !== null, fn ($q) => $q->inLog($logName))
                ->delete();

            $deletedErrors = AuditLog::query()
                ->whereIn('category', [
                    AuditModuleRegistry::CATEGORY_VALIDATION,
                    AuditModuleRegistry::CATEGORY_ERROR,
                ])
                ->where('created_at', '<', $errorCutoff)
                ->when($logName !== null, fn ($q) => $q->inLog($logName))
                ->delete();

            return $deletedActivity + $deletedErrors;
        });
    }
}
