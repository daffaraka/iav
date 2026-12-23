<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $escalatePerm = Permission::firstOrCreate([
            'name' => 'aqr.escalate.bps',
            'guard_name' => 'web',
        ]);

        $reviewPerm = Permission::firstOrCreate([
            'name' => 'aqr.escalation.review',
            'guard_name' => 'web',
        ]);

        foreach (['kepala-sekolah', 'kepala-tata-usaha', 'kepala-psikolog'] as $roleName) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->givePermissionTo($escalatePerm);
        }

        $superAdmin = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
        $superAdmin->givePermissionTo([$escalatePerm, $reviewPerm]);

        $defaultBpsEmails = [
            'admin@gmail.com',
            'daffa.mahendra@sekolah-avicenna.sch.id',
            'tommy.hendrawan@sekolah-avicenna.sch.id',
            'imam.sukendro@sekolah-avicenna.sch.id',
        ];

        User::whereIn('email', $defaultBpsEmails)->each(function (User $user) use ($reviewPerm) {
            $user->givePermissionTo($reviewPerm);
        });

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        // Permission sync migration: non-destructive rollback
    }
};
