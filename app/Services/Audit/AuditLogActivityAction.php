<?php

namespace App\Services\Audit;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Spatie\Activitylog\Actions\LogActivityAction;
use Throwable;

/**
 * Eksekusi penulisan activity log dengan pengayaan otomatis konteks IP, perangkat,
 * snapshot aktor, modul, severity, redaksi field sensitif, dan fail-soft safety.
 */
class AuditLogActivityAction extends LogActivityAction
{
    public function execute(Model $activity, string $description): Model
    {
        try {
            $activity->description = $this->resolveDescription($activity, $description);

            $this->transformChanges($activity);

            $this->beforeActivityLogged($activity);

            foreach (static::$beforeLoggingCallbacks as $callback) {
                $callback($activity);
            }

            $this->enrichAuditMetadata($activity);
            $this->redactSensitivePayloads($activity);

            $this->save($activity);

            if (app()->bound(AuditRequestContext::class)) {
                app(AuditRequestContext::class)->markHandled();
            }
        } catch (Throwable $e) {
            Log::warning('Audit log gagal dicatat.', [
                'message' => $e->getMessage(),
                'event' => $activity->getAttribute('event'),
                'module' => $activity->getAttribute('module'),
            ]);
        }

        return $activity;
    }

    private function enrichAuditMetadata(Model $activity): void
    {
        $event = (string) ($activity->getAttribute('event') ?? '');
        $module = $activity->getAttribute('module');

        if (! is_string($module) || $module === '') {
            $module = $activity->subject !== null
                ? AuditModuleRegistry::resolveModuleForSubject($activity->subject)
                : ((string) ($activity->getAttribute('log_name') ?: 'system'));
            $activity->setAttribute('module', $module);
        }

        if (! is_string($activity->getAttribute('log_name')) || $activity->getAttribute('log_name') === '') {
            $activity->setAttribute('log_name', $module);
        }

        $severity = $activity->getAttribute('severity');
        if (! is_string($severity) || $severity === '') {
            $activity->setAttribute('severity', AuditModuleRegistry::defaultSeverityForEvent($event));
        }

        $category = $activity->getAttribute('category');
        if (! is_string($category) || $category === '') {
            $activity->setAttribute('category', AuditModuleRegistry::resolveCategoryForEvent($event, $module));
        }

        if (! $activity->getAttribute('batch_key')) {
            $batchKey = app(AuditTrailService::class)->currentBatchKey();
            if ($batchKey !== null) {
                $activity->setAttribute('batch_key', $batchKey);
            }
        }

        $this->enrichActorSnapshot($activity);
        $this->enrichNetworkAndDevice($activity);
    }

    private function enrichActorSnapshot(Model $activity): void
    {
        $causer = $activity->causer;
        if ($causer === null) {
            return;
        }

        if (! $activity->getAttribute('actor_name')) {
            $name = $causer->getAttribute('name') ?? $causer->getAttribute('username');
            if (is_string($name) && $name !== '') {
                $activity->setAttribute('actor_name', mb_substr($name, 0, 150));
            }
        }

        if ($causer instanceof User) {
            if (! $activity->getAttribute('actor_unit') && is_string($causer->unit) && $causer->unit !== '') {
                $activity->setAttribute('actor_unit', mb_substr($causer->unit, 0, 64));
            }

            if (! $activity->getAttribute('actor_role')) {
                $roles = method_exists($causer, 'getRoleNames')
                    ? $causer->getRoleNames()->implode(', ')
                    : '';
                if ($roles !== '') {
                    $activity->setAttribute('actor_role', mb_substr($roles, 0, 100));
                }
            }
        }
    }

    private function enrichNetworkAndDevice(Model $activity): void
    {
        $context = app(AuditDeviceResolverService::class)->resolve();

        foreach ([
            'ip_address',
            'device_type',
            'device_name',
            'os_name',
            'browser_name',
            'device_fingerprint',
            'user_agent',
            'http_method',
            'url',
        ] as $field) {
            if ($activity->getAttribute($field) === null && $context[$field] !== null) {
                $activity->setAttribute($field, $context[$field]);
            }
        }

        $properties = $this->toArray($activity->getAttribute('properties'));
        if (! array_key_exists('network_scope', $properties)) {
            $properties['network_scope'] = $context['network_scope'];
            $activity->setAttribute('properties', collect($properties));
        }
    }

    private function redactSensitivePayloads(Model $activity): void
    {
        $changes = $this->toArray($activity->getAttribute('attribute_changes'));
        if ($changes !== []) {
            $activity->setAttribute('attribute_changes', collect(AuditModuleRegistry::redactArray($changes)));
        }

        $properties = $this->toArray($activity->getAttribute('properties'));
        if ($properties !== []) {
            $activity->setAttribute('properties', collect(AuditModuleRegistry::redactArray($properties)));
        }
    }

    /**
     * @return array<mixed>
     */
    private function toArray(mixed $value): array
    {
        if ($value instanceof Collection) {
            return $value->toArray();
        }

        return is_array($value) ? $value : [];
    }
}
