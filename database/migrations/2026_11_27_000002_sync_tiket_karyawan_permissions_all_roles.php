<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $basePermissions = [
            'view-tiket-karyawan',
            'create-tiket-karyawan',
            'edit-tiket-karyawan',
            'view-progres-tiket-karyawan',
            'create-progres-tiket-karyawan',
        ];

        $monitorPermissions = [
            'monitor-all-tiket-karyawan',
            'tiket-karyawan-finish',
        ];

        foreach (array_merge($basePermissions, $monitorPermissions) as $permName) {
            Permission::firstOrCreate(['name' => $permName, 'guard_name' => 'web']);
        }

        $allEmployeeRoles = [
            'direktur',
            'koordinator',
            'kadept',
            'bps',
            'super-admin',
            'staff',
            'guru',
            'kepala-tata-usaha',
            'tata-usaha',
            'kepala-sekolah',
            'admin-unit',
            'humas',
            'wali-kelas',
            'wakakur',
            'wakasis',
            'psikolog',
            'kepala-psikolog',
            'satpam',
        ];

        $monitorRoles = [
            'super-admin',
            'humas',
            'kepala-sekolah',
            'kepala-tata-usaha',
            'direktur',
            'koordinator',
            'kadept',
        ];

        foreach ($allEmployeeRoles as $roleName) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->givePermissionTo($basePermissions);

            if (in_array($roleName, $monitorRoles, true)) {
                $role->givePermissionTo($monitorPermissions);
            }

            if ($roleName === 'tata-usaha') {
                $role->givePermissionTo('tiket-karyawan-finish');
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        // Permission sync migration: non-destructive rollback
    }
};
