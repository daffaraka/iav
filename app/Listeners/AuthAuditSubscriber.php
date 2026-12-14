<?php

namespace App\Listeners;

use App\Models\NewMigration\AuditLog;
use App\Models\User;
use App\Services\Audit\AuditDeviceResolverService;
use App\Services\Audit\AuditModuleRegistry;
use App\Services\Audit\AuditTrailService;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Events\Dispatcher;

/**
 * Mencatat seluruh event autentikasi Laravel (Login, Logout, Failed, Lockout, PasswordReset)
 * beserta deteksi login dari perangkat baru atau alamat IP baru.
 */
class AuthAuditSubscriber
{
    public function __construct(
        private readonly AuditTrailService $auditTrail,
        private readonly AuditDeviceResolverService $deviceResolver,
    ) {}

    public function handleLogin(Login $event): void
    {
        $user = $event->user;
        $context = $this->deviceResolver->resolve();
        $properties = [
            'guard' => $event->guard,
            'remember' => $event->remember,
        ];
        $severity = AuditModuleRegistry::SEVERITY_INFO;
        $description = 'Login berhasil ke sistem';

        if ($user instanceof User) {
            $hasPriorLogin = AuditLog::query()
                ->where('causer_type', $user->getMorphClass())
                ->where('causer_id', $user->getKey())
                ->where('event', 'login')
                ->exists();

            if ($hasPriorLogin) {
                $knownDevice = $context['device_fingerprint']
                    ? AuditLog::query()
                        ->where('causer_type', $user->getMorphClass())
                        ->where('causer_id', $user->getKey())
                        ->where('event', 'login')
                        ->where('device_fingerprint', $context['device_fingerprint'])
                        ->exists()
                    : true;

                $knownIp = $context['ip_address']
                    ? AuditLog::query()
                        ->where('causer_type', $user->getMorphClass())
                        ->where('causer_id', $user->getKey())
                        ->where('event', 'login')
                        ->where('ip_address', $context['ip_address'])
                        ->exists()
                    : true;

                if (! $knownDevice) {
                    $properties['is_new_device'] = true;
                    $severity = AuditModuleRegistry::SEVERITY_WARNING;
                }

                if (! $knownIp) {
                    $properties['is_new_ip'] = true;
                    $severity = AuditModuleRegistry::SEVERITY_WARNING;
                }
            }
        }

        $this->auditTrail->log(
            module: 'auth',
            event: 'login',
            description: $description,
            subject: $user instanceof \Illuminate\Database\Eloquent\Model ? $user : null,
            properties: $properties,
            severity: $severity,
            causer: $user instanceof \Illuminate\Database\Eloquent\Model ? $user : null,
            category: AuditModuleRegistry::CATEGORY_ACTIVITY
        );
    }

    public function handleLogout(Logout $event): void
    {
        $user = $event->user;
        if (! $user instanceof \Illuminate\Database\Eloquent\Model) {
            return;
        }

        $this->auditTrail->log(
            module: 'auth',
            event: 'logout',
            description: 'Logout dari sistem',
            subject: $user,
            properties: ['guard' => $event->guard],
            severity: AuditModuleRegistry::SEVERITY_INFO,
            causer: $user,
            category: AuditModuleRegistry::CATEGORY_ACTIVITY
        );
    }

    public function handleFailed(Failed $event): void
    {
        $identifier = $event->credentials['email']
            ?? $event->credentials['username']
            ?? $event->credentials['kode_karyawan']
            ?? 'unknown';

        $subject = $event->user instanceof \Illuminate\Database\Eloquent\Model ? $event->user : null;

        $this->auditTrail->log(
            module: 'auth',
            event: 'login_failed',
            description: "Percobaan login gagal untuk akun ({$identifier})",
            subject: $subject,
            properties: [
                'guard' => $event->guard,
                'attempted_identifier' => (string) $identifier,
            ],
            severity: AuditModuleRegistry::SEVERITY_WARNING,
            causer: $subject,
            category: AuditModuleRegistry::CATEGORY_ACTIVITY
        );
    }

    public function handleLockout(Lockout $event): void
    {
        $identifier = (string) ($event->request->input('email') ?? $event->request->input('username') ?? 'unknown');

        $this->auditTrail->log(
            module: 'auth',
            event: 'lockout',
            description: "Akun atau IP terkunci sementara akibat terlalu banyak percobaan login ({$identifier})",
            properties: ['attempted_identifier' => $identifier],
            severity: AuditModuleRegistry::SEVERITY_CRITICAL,
            category: AuditModuleRegistry::CATEGORY_ACTIVITY
        );
    }

    public function handlePasswordReset(PasswordReset $event): void
    {
        $user = $event->user;
        $subject = $user instanceof \Illuminate\Database\Eloquent\Model ? $user : null;

        $this->auditTrail->log(
            module: 'auth',
            event: 'password_reset',
            description: 'Reset kata sandi akun berhasil',
            subject: $subject,
            severity: AuditModuleRegistry::SEVERITY_WARNING,
            causer: $subject,
            category: AuditModuleRegistry::CATEGORY_ACTIVITY
        );
    }

    public function subscribe(Dispatcher $events): array
    {
        return [
            Login::class => 'handleLogin',
            Logout::class => 'handleLogout',
            Failed::class => 'handleFailed',
            Lockout::class => 'handleLockout',
            PasswordReset::class => 'handlePasswordReset',
        ];
    }
}
