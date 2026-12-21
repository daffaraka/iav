<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;

test('user index returns accurate summary metrics for active inactive and hris managed users', function () {
    $superAdminRole = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
    $humasRole = Role::firstOrCreate(['name' => 'humas', 'guard_name' => 'web']);

    $admin = User::create([
        'name' => 'Super Admin',
        'username' => 'superadmin_test',
        'email' => 'superadmin_test@example.com',
        'password' => Hash::make('password'),
        'unit' => 'BPS',
        'departemen' => 'IT',
        'jabatan' => 'Admin',
        'is_active' => true,
        'is_hris_managed' => false,
    ]);
    $admin->assignRole($superAdminRole);

    $activeHrisUser = User::create([
        'name' => 'Humas Pamulang',
        'username' => 'humas_pamulang',
        'email' => 'humas_pamulang@example.com',
        'password' => Hash::make('password'),
        'unit' => 'Pamulang',
        'departemen' => 'Humas',
        'jabatan' => 'Humas',
        'is_active' => true,
        'is_hris_managed' => true,
    ]);
    $activeHrisUser->assignRole($humasRole);

    User::create([
        'name' => 'Ex Pegawai',
        'username' => 'ex_pegawai',
        'email' => 'ex_pegawai@example.com',
        'password' => Hash::make('password'),
        'unit' => 'Cinere',
        'departemen' => 'Umum',
        'jabatan' => 'Staff',
        'is_active' => false,
        'is_hris_managed' => true,
    ]);

    $this->actingAs($admin)
        ->get('/user')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('User/UserIndex')
            ->has('users', 3)
            ->where('summary.total_users', 3)
            ->where('summary.active_users', 2)
            ->where('summary.inactive_users', 1)
            ->where('summary.hris_managed_users', 2)
            ->where('summary.local_users', 1)
            ->where('summary.unit_count', 3)
            ->where('summary.role_assigned_users', 2)
        );
});
