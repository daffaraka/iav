<?php

use App\Models\NewMigration\AuditLog;
use App\Models\User;
use App\Services\Audit\AuditCleanActivityLogAction;
use App\Services\Audit\AuditModuleRegistry;
use App\Services\Audit\AuditTrailService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;

function createTestUserForCoverage(string $roleName = 'super-admin'): User
{
    $user = User::create([
        'name' => 'Coverage Tester',
        'username' => 'cov_' . uniqid(),
        'email' => 'cov_' . uniqid() . '@example.com',
        'password' => Hash::make('secret123'),
        'unit' => 'BPS',
        'departemen' => 'IT',
        'jabatan' => 'Admin',
    ]);

    $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
    $user->assignRole($role);

    return $user;
}

test('auth subscriber logs login, failed login, logout, and detects new device or ip', function () {
    $user = createTestUserForCoverage('humas');

    Auth::attempt(['email' => $user->email, 'password' => 'wrong-password']);
    expect(AuditLog::where('event', 'login_failed')->count())->toBe(1);

    $this->withHeaders([
        'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
    ])->post('/login', [
        'email' => $user->email,
        'password' => 'secret123',
    ])->assertRedirect();

    $firstLogin = AuditLog::where('event', 'login')->latest('id')->first();
    expect($firstLogin)->not->toBeNull()
        ->and($firstLogin->severity)->toBe('info')
        ->and($firstLogin->category)->toBe('activity');

    $this->post('/logout')->assertRedirect();
    expect(AuditLog::where('event', 'logout')->count())->toBe(1);

    $this->withServerVariables(['REMOTE_ADDR' => '103.55.12.99'])
        ->withHeaders([
            'User-Agent' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
        ])
        ->post('/login', [
            'email' => $user->email,
            'password' => 'secret123',
        ])->assertRedirect();

    expect(AuditLog::where('event', 'login')->count())->toBe(2);
    $firstLoginCheck = AuditLog::where('event', 'login')->oldest('id')->first();
    $secondLogin = AuditLog::where('event', 'login')->latest('id')->first();
    expect($firstLoginCheck->causer_id)->toBe($user->id)
        ->and($firstLoginCheck->causer_type)->toBe($user->getMorphClass())
        ->and($secondLogin->ip_address)->toBe('103.55.12.99')
        ->and($secondLogin->device_fingerprint)->not->toBe($firstLoginCheck->device_fingerprint)
        ->and($secondLogin->severity)->toBe('warning')
        ->and($secondLogin->properties['is_new_device'])->toBeTrue()
        ->and($secondLogin->properties['is_new_ip'])->toBeTrue();
});

test('global middleware tracks form validation and image upload failures with file metadata', function () {
    $invalidImage = UploadedFile::fake()->create('lampiran-rusak.exe', 2500, 'application/x-msdownload');

    $this->from('/helpdesk')
        ->post('/helpdesk/store-tiket', [
            'pengirim' => 'Masyarakat Umum',
            'nama' => '',
            'choosefile' => $invalidImage,
        ]);

    $log = AuditLog::query()
        ->where('category', AuditModuleRegistry::CATEGORY_VALIDATION)
        ->latest('id')
        ->first();

    expect($log)->not->toBeNull()
        ->and($log->event)->toBe('upload_failed')
        ->and($log->severity)->toBe('warning')
        ->and($log->properties['failed_fields'])->toContain('choosefile')
        ->and($log->properties['files'][0]['original_name'])->toBe('lampiran-rusak.exe')
        ->and($log->properties['files'][0]['size_bytes'])->toBeGreaterThan(0);
});

test('global middleware tracks http 404 errors and smart fallback controller mutations without duplicating model logs', function () {
    $user = createTestUserForCoverage('super-admin');

    Route::middleware('web')->post('/_test/pure-action', fn () => response()->json(['ok' => true]));

    $this->actingAs($user)->get('/halaman-tidak-ditemukan-xyz')->assertNotFound();

    $httpError = AuditLog::where('event', 'http_error')->latest('id')->first();
    expect($httpError)->not->toBeNull()
        ->and($httpError->category)->toBe('error')
        ->and($httpError->properties['status_code'])->toBe(404);

    $this->actingAs($user)->post('/_test/pure-action', ['flag' => 'yes'])->assertOk();
    expect(AuditLog::where('event', 'controller_mutation')->count())->toBe(1);

    $beforeFallbackCount = AuditLog::where('event', 'controller_mutation')->count();
    $this->actingAs($user)->post('/aqr-option', [
        'nama_option' => 'Opsi Baru Test',
        'kategori_pic' => 'Kepala TU',
        'jenjang_fokus' => 'SD,SMP,SMA',
    ]);

    expect(AuditLog::where('event', 'controller_mutation')->count())->toBe($beforeFallbackCount)
        ->and(AuditLog::where('module', 'aqr_tiket')->where('event', 'created')->exists())->toBeTrue();
});

test('client event endpoint records frontend crashes and rejected uploads', function () {
    $this->postJson('/audit-log/client-event', [
        'event' => 'client_react_crash',
        'message' => 'Cannot read properties of undefined (reading map)',
        'page_url' => 'https://iav.test/dashboard',
        'component_stack' => 'at AuditLogTable',
    ])->assertStatus(202);

    $this->postJson('/audit-log/client-event', [
        'event' => 'client_upload_rejected',
        'message' => 'Ukuran gambar melebihi 2 MB',
        'page_url' => 'https://iav.test/helpdesk',
        'file_meta' => [
            'field' => 'choosefile',
            'name' => 'foto-gedung.png',
            'size_bytes' => 5242880,
            'mime_type' => 'image/png',
        ],
    ])->assertStatus(202);

    $crashLog = AuditLog::where('event', 'client_react_crash')->first();
    $uploadLog = AuditLog::where('event', 'client_upload_rejected')->first();

    expect($crashLog->category)->toBe('error')
        ->and($crashLog->severity)->toBe('critical')
        ->and($uploadLog->category)->toBe('validation')
        ->and($uploadLog->module)->toBe('aqr_tiket')
        ->and($uploadLog->properties['files'][0]['original_name'])->toBe('foto-gedung.png');
});

test('tiered retention prunes validation and error logs at 90 days while keeping activity logs until 365 days', function () {
    $service = app(AuditTrailService::class);

    $oldError = $service->log('frontend', 'client_js_error', 'Old JS error');
    $oldActivity = $service->log('iam', 'updated', '120 days activity');
    $expiredActivity = $service->log('iam', 'deleted', '400 days activity');

    AuditLog::whereKey($oldError->id)->update(['created_at' => now()->subDays(95)]);
    AuditLog::whereKey($oldActivity->id)->update(['created_at' => now()->subDays(120)]);
    AuditLog::whereKey($expiredActivity->id)->update(['created_at' => now()->subDays(400)]);

    $deleted = app(AuditCleanActivityLogAction::class)->execute(365);

    expect($deleted)->toBe(2)
        ->and(AuditLog::find($oldError->id))->toBeNull()
        ->and(AuditLog::find($oldActivity->id))->not->toBeNull()
        ->and(AuditLog::find($expiredActivity->id))->toBeNull();
});

test('audit log index filters by category tabs and exposes categoryCounts', function () {
    $admin = createTestUserForCoverage('super-admin');
    $service = app(AuditTrailService::class);

    $service->log('aqr_tiket', 'validation_failed', 'Validasi gagal', null, [], 'warning', $admin, [], null, 'validation');
    $service->log('frontend', 'client_js_error', 'JS crash', null, [], 'warning', $admin, [], null, 'error');

    $this->actingAs($admin)
        ->get('/audit-log?category=validation')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('NewMigration/AuditLog/AuditLogIndex')
            ->where('filters.category', 'validation')
            ->where('categoryCounts.validation', 1)
            ->where('categoryCounts.error', 1)
            ->has('logs.data', 1)
            ->where('logs.data.0.human.category', 'validation')
        );
});
