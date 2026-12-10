<?php

use App\Models\User;
use App\Services\Audit\AuditTrailService;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;

function makeAuditViewerUser(string $roleName, string $unit = 'Pamulang'): User
{
    $user = User::create([
        'name' => 'Viewer ' . ucfirst($roleName),
        'username' => 'viewer_' . str_replace('-', '_', $roleName) . '_' . uniqid(),
        'email' => 'viewer_' . uniqid() . '@example.com',
        'password' => Hash::make('password'),
        'unit' => $unit,
        'departemen' => 'Operasional',
        'jabatan' => ucfirst($roleName),
    ]);

    $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
    $user->assignRole($role);

    return $user;
}

test('unauthorized role cannot access audit log index or export', function () {
    $staff = makeAuditViewerUser('staff', 'Cinere');

    $this->actingAs($staff)->get('/audit-log')->assertForbidden();
    $this->actingAs($staff)->get('/audit-log/export')->assertForbidden();
});

test('unit scoped role only sees audit logs from its own unit', function () {
    $kepalaSekolah = makeAuditViewerUser('kepala-sekolah', 'Pamulang');
    $cinereUser = makeAuditViewerUser('humas', 'Cinere');

    $service = app(AuditTrailService::class);
    $service->log('aqr_tiket', 'ticket_processed', 'Tiket unit Pamulang diproses', null, [], 'info', $kepalaSekolah);
    $service->log('aqr_tiket', 'ticket_processed', 'Tiket unit Cinere diproses', null, [], 'warning', $cinereUser);

    $this->actingAs($kepalaSekolah)
        ->get('/audit-log')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('NewMigration/AuditLog/AuditLogIndex')
            ->where('permissions.can_view_all_units', false)
            ->where('permissions.can_export', true)
            ->has('logs.data', 1)
            ->where('logs.data.0.actor.unit', 'Pamulang')
        );
});

test('super admin can filter audit logs by module severity ip and search', function () {
    $superAdmin = makeAuditViewerUser('super-admin', 'BPS');
    $pamulangUser = makeAuditViewerUser('kepala-tata-usaha', 'Pamulang');

    $service = app(AuditTrailService::class);
    $service->log('auth', 'login_failed', 'Percobaan login gagal', null, [], 'warning', $pamulangUser);
    $service->log('kanban_project', 'task_moved', 'Memindahkan task ke Done', null, [], 'info', $superAdmin);

    $this->actingAs($superAdmin)
        ->get('/audit-log?module=auth&severity=warning&search=gagal')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('NewMigration/AuditLog/AuditLogIndex')
            ->where('permissions.can_view_all_units', true)
            ->has('logs.data', 1)
            ->where('logs.data.0.developer.module', 'auth')
            ->where('logs.data.0.human.severity_label', 'Perlu Perhatian')
            ->has('auth.permission_names')
        );
});

test('authorized user can export filtered audit logs as utf8 csv with dual columns', function () {
    $humas = makeAuditViewerUser('humas', 'BPS');
    $kadept = makeAuditViewerUser('kadept', 'Cinere');

    app(AuditTrailService::class)->log(
        'iam',
        'roles_synced',
        'Sinkronisasi role test export',
        null,
        [],
        'warning',
        $humas
    );

    $this->actingAs($kadept)->get('/audit-log/export')->assertForbidden();

    $response = $this->actingAs($humas)->get('/audit-log/export?module=iam');
    $response->assertOk();
    expect($response->headers->get('content-type'))->toContain('text/csv');

    $csvContent = $response->streamedContent();
    expect($csvContent)
        ->toContain('Ringkasan Awam')
        ->toContain('Module Key (Dev)')
        ->toContain('Sinkronisasi role test export')
        ->toContain('roles_synced');
});
