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

        $permissions = [
            'view-audit-log',
            'view-all-unit-audit-log',
            'export-audit-log',
        ];

        foreach ($permissions as $permissionName) {
            Permission::firstOrCreate(['name' => $permissionName, 'guard_name' => 'web']);
        }

        $viewAuditRoles = [
            'super-admin',
            'direktur',
            'humas',
            'kepala-sekolah',
            'kepala-tata-usaha',
            'kadept',
        ];

        $allUnitRoles = [
            'super-admin',
            'direktur',
            'humas',
        ];

        $exportRoles = [
            'super-admin',
            'direktur',
            'humas',
            'kepala-sekolah',
        ];

        foreach ($viewAuditRoles as $roleName) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->givePermissionTo('view-audit-log');

            if (in_array($roleName, $allUnitRoles, true)) {
                $role->givePermissionTo('view-all-unit-audit-log');
            }

            if (in_array($roleName, $exportRoles, true)) {
                $role->givePermissionTo('export-audit-log');
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        // Permission sync migration: non-destructive rollback
    }
};
