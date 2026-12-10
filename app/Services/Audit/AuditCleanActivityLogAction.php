<?php

namespace App\Services\Audit;

use App\Models\NewMigration\AuditLog;
use Spatie\Activitylog\Actions\CleanActivityLogAction;

/**
 * Mengizinkan command `activitylog:clean` memangkas log yang melampaui masa retensi
 * sambil tetap menjaga proteksi append-only pada operasi aplikasi normal.
 */
class AuditCleanActivityLogAction extends CleanActivityLogAction
{
    public function execute(int $maxAgeInDays, ?string $logName = null): int
    {
        return (int) AuditLog::runWithPruningAllowed(
            fn (): int => parent::execute($maxAgeInDays, $logName)
        );
    }
}
