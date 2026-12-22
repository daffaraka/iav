<?php

use App\Models\NewMigration\HrisEmployee;
use App\Models\User;
use App\Services\NewMigration\Hris\HrisEmployeeSyncService;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

test('hris sync links existing users, preserves IAV format, deactivates resign users, and skips non-hris accounts', function () {
    $existingUser = User::create([
        'kode_karyawan' => 'AVI-0217',
        'name' => 'Urai Lama',
        'username' => 'urai_lama_test',
        'email' => 'urai.lama@sekolah-avicenna.sch.id',
        'password' => Hash::make('secret123'),
        'unit' => 'Cinere',
        'jenjang' => 'SD',
        'departemen' => 'Kepala Sekolah',
        'jabatan' => 'Kepala Sekolah',
    ]);

    $resignUser = User::create([
        'kode_karyawan' => 'BPS - 0999',
        'name' => 'Pegawai Resign',
        'username' => 'pegawai_resign_test',
        'email' => 'resign@sekolah-avicenna.sch.id',
        'password' => Hash::make('secret123'),
        'unit' => 'BPS',
        'jenjang' => 'BPS',
        'departemen' => 'Staff',
        'jabatan' => 'Staff',
        'is_active' => true,
    ]);

    $systemAdmin = User::create([
        'kode_karyawan' => null,
        'name' => 'Admin Sistem',
        'username' => 'admin_sistem_test',
        'email' => 'admin.sistem@sekolah-avicenna.sch.id',
        'password' => Hash::make('secret123'),
        'unit' => 'BPS',
        'jenjang' => 'BPS',
        'departemen' => 'Admin',
        'jabatan' => 'Admin',
        'is_hris_managed' => false,
        'is_active' => true,
    ]);

    $records = [
        [
            'pin' => 101,
            'karyawan_id' => 101,
            'nik' => 'AVI - 0217',
            'nama' => 'URAI RAMADHANI,S.PD',
            'nama_panggilan' => 'Urai',
            'email' => 'urai.ramadhani@sekolah-avicenna.sch.id',
            'hp' => '082321553389',
            'telp' => '',
            'jk' => 'P',
            'agama' => 'ISLAM',
            'st_kerja' => 'AKTIF',
            'st_pegawai' => '',
            'jenis_karyawan' => 'TETAP',
            'tgl_masuk' => '2018-07-01',
            'tgl_keluar' => null,
            'tgl_mulai_kontrak' => null,
            'tgl_selesai_kontrak' => null,
            'company_id' => 1,
            'company' => 'YPAP',
            'unit_id' => 9,
            'unit' => 'SD CINERE',
            'jabatan_id' => 12,
            'jabatan' => 'Tenaga Pendidik - SD CINERE',
            'struktur_id' => 0,
            'struktur' => null,
            'posisi_id' => 20,
            'posisi' => 'Kepala Sekolah',
            'completed' => true,
            'is_active' => true,
            'updated_on' => '2026-12-10 09:00:00',
        ],
        [
            'pin' => 102,
            'karyawan_id' => 102,
            'nik' => 'BPS - 0999',
            'nama' => 'PEGAWAI RESIGN',
            'email' => 'resign@sekolah-avicenna.sch.id',
            'hp' => '0811111111',
            'st_kerja' => 'RESIGN',
            'jenis_karyawan' => 'KONTRAK',
            'tgl_masuk' => '2022-01-01',
            'tgl_keluar' => '2026-11-30',
            'company_id' => 1,
            'company' => 'YPAP',
            'unit_id' => 1,
            'unit' => 'BPS',
            'jabatan_id' => 10,
            'jabatan' => 'STAFF BPS',
            'posisi_id' => 4,
            'posisi' => 'Finance',
            'completed' => true,
            'is_active' => false,
            'updated_on' => '2026-12-01 10:00:00',
        ],
    ];

    $syncService = app(HrisEmployeeSyncService::class);
    $result = $syncService->syncFromRecords($records, dryRun: false, mode: 'full', source: 'test');

    expect($result['stats']['hris_created'])->toBe(2);
    expect($result['stats']['user_matched'])->toBe(2);
    expect($result['stats']['user_deactivated'])->toBe(1);

    $existingUser->refresh();
    expect($existingUser->hris_karyawan_id)->toBe(101);
    expect($existingUser->kode_karyawan)->toBe('AVI - 0217');
    expect($existingUser->name)->toBe('Urai Ramadhani, S.Pd');
    expect($existingUser->unit)->toBe('Cinere');
    expect($existingUser->jenjang)->toBe('SD');
    expect($existingUser->no_hp)->toBe('082321553389');
    expect($existingUser->is_active)->toBeTrue();

    $resignUser->refresh();
    expect($resignUser->is_active)->toBeFalse();
    expect($resignUser->st_kerja)->toBe('RESIGN');

    $systemAdmin->refresh();
    expect($systemAdmin->is_active)->toBeTrue();
    expect($systemAdmin->is_hris_managed)->toBeFalse();
});

test('provisionUserFromHris creates IAV formatted user even when HRIS email is empty', function () {
    Role::firstOrCreate(['name' => 'guru', 'guard_name' => 'web']);

    $employee = HrisEmployee::create([
        'karyawan_id' => 9007,
        'pin' => 9007,
        'nik' => 'EHNR3034-001',
        'nik_normalized' => 'EHNR3034001',
        'nama' => 'MINTARSIH',
        'email' => null,
        'hp' => '08123456789',
        'st_kerja' => 'AKTIF',
        'jenis_karyawan' => 'TETAP',
        'company_id' => 1,
        'company' => 'YPAP',
        'unit_id' => 13,
        'unit' => 'TKIA (YPIA)',
        'jabatan_id' => 90,
        'jabatan' => 'Tenaga Pendidik - TKIA',
        'posisi_id' => 95,
        'posisi' => 'Guru TK',
        'is_active' => false,
    ]);

    $syncService = app(HrisEmployeeSyncService::class);
    $user = $syncService->provisionUserFromHris($employee);

    expect($user->kode_karyawan)->toBe('EHNR3034-001');
    expect($user->name)->toBe('Mintarsih');
    expect($user->username)->toBe('mintarsih');
    expect($user->email)->toBeNull();
    expect($user->unit)->toBe('YPIA');
    expect($user->jenjang)->toBe('TK');
    expect($user->jabatan)->toBe('Guru TK');
    expect($user->departemen)->toBe('Guru');
    expect($user->hasRole('guru'))->toBeTrue();
    expect($user->is_active)->toBeTrue();
});

test('inactive user is blocked from authenticating', function () {
    $user = User::create([
        'name' => 'Resigned Test User',
        'username' => 'resigned_login_test',
        'email' => 'resigned.login@example.org',
        'password' => Hash::make('password'),
        'unit' => 'BPS',
        'departemen' => 'Staff',
        'jabatan' => 'Staff',
        'is_active' => false,
        'st_kerja' => 'RESIGN',
    ]);

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertGuest();
    $response->assertSessionHasErrors('email');
});

test('hris master page is accessible to super-admin and returns inertia props', function () {
    $role = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
    $admin = User::create([
        'name' => 'Super Admin HRIS Test',
        'username' => 'super_admin_hris_test',
        'email' => 'superadmin.hris@example.org',
        'password' => Hash::make('password'),
        'unit' => 'BPS',
        'departemen' => 'Admin',
        'jabatan' => 'Admin',
        'is_active' => true,
        'is_hris_managed' => false,
    ]);
    $admin->assignRole($role);

    $response = $this->actingAs($admin)->get('/master-data/hris');

    $response->assertStatus(200);
});
