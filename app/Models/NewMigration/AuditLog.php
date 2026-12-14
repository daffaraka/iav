<?php

namespace App\Models\NewMigration;

use Illuminate\Database\Eloquent\Builder;
use LogicException;
use Spatie\Activitylog\Models\Activity;

/**
 * Model AuditLog bersifat append-only untuk menyimpan jejak audit perubahan data,
 * aksi workflow, serta forensik IP dan perangkat pengguna di seluruh sistem IAV.
 */
class AuditLog extends Activity
{
    protected $table = 'audit_logs';

    private static bool $allowPruning = false;

    public function getTable(): string
    {
        return (string) config('activitylog.table_name', parent::getTable());
    }

    protected static function booted(): void
    {
        static::updating(static function (): void {
            throw new LogicException('Audit log bersifat append-only dan tidak boleh diubah.');
        });

        static::deleting(static function (): void {
            if (! self::$allowPruning) {
                throw new LogicException('Audit log bersifat append-only dan tidak boleh dihapus secara manual.');
            }
        });
    }

    /**
     * Izinkan penghapusan sementara khusus untuk command pruning retensi terjadwal.
     */
    public static function runWithPruningAllowed(callable $callback): mixed
    {
        $previous = self::$allowPruning;
        self::$allowPruning = true;

        try {
            return $callback();
        } finally {
            self::$allowPruning = $previous;
        }
    }

    public function scopeInModule(Builder $query, string $module): Builder
    {
        return $query->where('module', $module);
    }

    public function scopeInCategory(Builder $query, string $category): Builder
    {
        return $query->where('category', $category);
    }

    public function scopeForSeverity(Builder $query, string $severity): Builder
    {
        return $query->where('severity', $severity);
    }

    public function scopeForUnit(Builder $query, string $unit): Builder
    {
        return $query->where('actor_unit', $unit);
    }

    public function scopeForIp(Builder $query, string $ipAddress): Builder
    {
        return $query->where('ip_address', $ipAddress);
    }

    public function scopeForDeviceType(Builder $query, string $deviceType): Builder
    {
        return $query->where('device_type', $deviceType);
    }

    public function scopeForBatch(Builder $query, string $batchKey): Builder
    {
        return $query->where('batch_key', $batchKey);
    }

    public function scopeBetweenDates(Builder $query, ?string $from, ?string $to): Builder
    {
        return $query
            ->when($from, fn (Builder $q, string $date) => $q->whereDate('created_at', '>=', $date))
            ->when($to, fn (Builder $q, string $date) => $q->whereDate('created_at', '<=', $date));
    }
}
