<?php

use App\Models\AqrOption;
use App\Models\NewMigration\AuditLog;
use App\Models\User;
use App\Services\Audit\AuditCleanActivityLogAction;
use App\Services\Audit\AuditTrailService;
use App\Traits\AuditableModel;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

function makeAuditTestUser(array $overrides = []): User
{
    return User::create(array_merge([
        'name' => 'Admin Audit Test',
        'username' => 'audit_admin_' . uniqid(),
        'email' => 'audit_' . uniqid() . '@example.com',
        'password' => Hash::make('password'),
        'unit' => 'BPS',
        'departemen' => 'IT & Humas',
        'jabatan' => 'Staff IT',
    ], $overrides));
}

test('audit trail service records structured ip device snapshot and redacts secrets', function () {
    $user = makeAuditTestUser();
    $role = Role::firstOrCreate(['name' => 'humas', 'guard_name' => 'web']);
    $user->assignRole($role);

    $service = app(AuditTrailService::class);

    $log = $service->log(
        module: 'iam',
        event: 'roles_synced',
        description: 'Memperbarui role user',
        subject: $user,
        properties: [
            'password' => 'super-secret',
            'nested' => ['token' => 'abc-123', 'safe' => 'ok'],
        ],
        causer: $user,
        changes: [
            'old' => ['password' => 'old-pass', 'jabatan' => 'Staff'],
            'attributes' => ['password' => 'new-pass', 'jabatan' => 'Koordinator'],
        ]
    );

    expect($log)->not->toBeNull()
        ->and($log->id)->toBeInt()
        ->and($log->module)->toBe('iam')
        ->and($log->severity)->toBe('warning')
        ->and($log->actor_name)->toBe('Admin Audit Test')
        ->and($log->actor_unit)->toBe('BPS')
        ->and($log->actor_role)->toContain('humas')
        ->and($log->ip_address)->not->toBeNull()
        ->and($log->device_fingerprint)->toHaveLength(64)
        ->and($log->properties['password'])->toBe('[REDACTED]')
        ->and($log->properties['nested']['token'])->toBe('[REDACTED]')
        ->and($log->properties['nested']['safe'])->toBe('ok')
        ->and($log->attribute_changes['old']['password'])->toBe('[REDACTED]')
        ->and($log->attribute_changes['attributes']['jabatan'])->toBe('Koordinator');
});

test('audit trail service supports batch grouping and withoutAuditing', function () {
    $service = app(AuditTrailService::class);

    $batchKey = $service->runInBatch(function (string $key) use ($service) {
        $service->log('sdm_budaya', 'aw_batch_saved', 'Baris 1');
        $service->log('sdm_budaya', 'aw_batch_saved', 'Baris 2');

        return $key;
    });

    expect(AuditLog::forBatch($batchKey)->count())->toBe(2);

    $beforeCount = AuditLog::count();
    $service->withoutAuditing(function () use ($service) {
        $service->log('system', 'seeder_run', 'Tidak boleh tercatat');
    });

    expect(AuditLog::count())->toBe($beforeCount);
});

test('audit log enforces append only immutability except during scheduled pruning', function () {
    $log = app(AuditTrailService::class)->log(
        module: 'auth',
        event: 'login',
        description: 'Login test'
    );

    expect($log)->not->toBeNull();

    expect(fn () => $log->update(['description' => 'Dimodifikasi']))
        ->toThrow(LogicException::class);

    expect(fn () => $log->delete())
        ->toThrow(LogicException::class);

    AuditLog::query()->whereKey($log->id)->update(['created_at' => now()->subDays(400)]);

    $deleted = app(AuditCleanActivityLogAction::class)->execute(365);
    expect($deleted)->toBe(1)
        ->and(AuditLog::find($log->id))->toBeNull();
});

test('auditable model trait automatically records dirty attribute diffs on model lifecycle', function () {
    $auditableModel = new class extends AqrOption
    {
        use AuditableModel;

        protected $table = 'aqr_options';
    };

    $record = $auditableModel->newInstance([
        'nama_option' => 'Masalah Uji Audit',
        'kategori_pic' => 'Kepala TU',
        'is_active' => true,
    ]);
    $record->save();

    $record->update(['nama_option' => 'Masalah Uji Audit Revisi']);

    $logs = AuditLog::query()
        ->where('subject_type', $auditableModel->getMorphClass())
        ->where('subject_id', $record->id)
        ->orderBy('id')
        ->get();

    expect($logs)->toHaveCount(2)
        ->and($logs[0]->event)->toBe('created')
        ->and($logs[1]->event)->toBe('updated')
        ->and($logs[1]->attribute_changes['old']['nama_option'])->toBe('Masalah Uji Audit')
        ->and($logs[1]->attribute_changes['attributes']['nama_option'])->toBe('Masalah Uji Audit Revisi');
});

test('audit log permissions are seeded and assigned to monitoring roles', function () {
    foreach (['view-audit-log', 'view-all-unit-audit-log', 'export-audit-log'] as $permission) {
        expect(Permission::where('name', $permission)->exists())->toBeTrue();
    }

    $superAdmin = Role::findByName('super-admin', 'web');
    $kepalaSekolah = Role::findByName('kepala-sekolah', 'web');

    expect($superAdmin->hasPermissionTo('view-all-unit-audit-log'))->toBeTrue()
        ->and($kepalaSekolah->hasPermissionTo('view-audit-log'))->toBeTrue()
        ->and($kepalaSekolah->hasPermissionTo('export-audit-log'))->toBeTrue()
        ->and($kepalaSekolah->hasPermissionTo('view-all-unit-audit-log'))->toBeFalse();
});

test('trusted proxy configuration resolves real client ip from forwarded headers', function () {
    \Illuminate\Http\Middleware\TrustProxies::at('*');

    $request = \Illuminate\Http\Request::create('/login', 'POST', [], [], [], [
        'REMOTE_ADDR' => '127.0.0.1',
        'HTTP_X_FORWARDED_FOR' => '103.10.66.15',
        'HTTP_USER_AGENT' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
    ]);

    $middleware = new \Illuminate\Http\Middleware\TrustProxies;
    $resolved = null;

    $middleware->handle($request, function ($req) use (&$resolved) {
        $resolved = app(\App\Services\Audit\AuditDeviceResolverService::class)->resolve($req);

        return response('ok');
    });

    expect($resolved['ip_address'])->toBe('103.10.66.15')
        ->and($resolved['network_scope'])->toBe('public_internet');
});
