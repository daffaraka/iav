<?php

namespace App\Traits;

use App\Services\Audit\AuditModuleRegistry;
use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/**
 * Trait standar IAV untuk model Eloquent yang diaudit secara otomatis.
 * Membungkus Spatie LogsActivity v5 dengan modul, severity, masking field sensitif,
 * dan deskripsi berbahasa Indonesia yang konsisten.
 */
trait AuditableModel
{
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        $options = LogOptions::defaults()
            ->useLogName($this->auditLogModule())
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->dontLogIfAttributesChangedOnly(['updated_at'])
            ->logExcept(array_merge(
                AuditModuleRegistry::SENSITIVE_FIELDS,
                $this->auditExceptAttributes()
            ))
            ->setDescriptionForEvent(fn (string $eventName): string => $this->buildAuditDescription($eventName));

        $explicit = $this->auditLogAttributes();
        if ($explicit !== []) {
            return $options->logOnly($explicit);
        }

        return $this->getFillable() !== []
            ? $options->logFillable()
            : $options->logUnguarded();
    }

    /**
     * Dipanggil otomatis oleh Spatie v5 LogActivityAction sebelum penyimpanan log.
     */
    public function beforeActivityLogged(Model $activity, string $eventName): void
    {
        if (! $activity->getAttribute('module')) {
            $activity->setAttribute('module', $this->auditLogModule());
        }

        if (! $activity->getAttribute('severity')) {
            $activity->setAttribute('severity', $this->auditSeverityForEvent($eventName));
        }
    }

    protected function auditLogModule(): string
    {
        return AuditModuleRegistry::resolveModuleForSubject($this);
    }

    protected function auditSeverityForEvent(string $eventName): string
    {
        return AuditModuleRegistry::defaultSeverityForEvent($eventName);
    }

    /**
     * Override pada model jika ingin membatasi atribut spesifik yang dicatat.
     *
     * @return array<int, string>
     */
    protected function auditLogAttributes(): array
    {
        return [];
    }

    /**
     * Override pada model jika ada atribut sensitif/noise tambahan yang dikecualikan.
     *
     * @return array<int, string>
     */
    protected function auditExceptAttributes(): array
    {
        return [];
    }

    protected function auditSubjectLabel(): string
    {
        foreach ([
            'no_tiket',
            'judul_kendala',
            'title',
            'name',
            'nama',
            'nama_option',
            'nama_dept',
            'nama_kelas',
            'nama_sekolah',
            'kode_karyawan',
        ] as $candidate) {
            $value = $this->getAttribute($candidate);
            if (is_string($value) && trim($value) !== '') {
                return mb_substr(trim($value), 0, 80);
            }
        }

        return '#' . (string) ($this->getKey() ?? 'baru');
    }

    protected function buildAuditDescription(string $eventName): string
    {
        $entity = AuditModuleRegistry::resolveEntityLabel($this);
        $label = $this->auditSubjectLabel();

        $action = match ($eventName) {
            'created' => 'membuat',
            'updated' => 'memperbarui',
            'deleted' => 'menghapus',
            'restored' => 'memulihkan',
            default => $eventName,
        };

        return ucfirst("{$action} {$entity} ({$label})");
    }
}
