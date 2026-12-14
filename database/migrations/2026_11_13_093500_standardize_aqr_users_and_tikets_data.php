<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Samakan penulisan "Staf" -> "Staff" pada seluruh jabatan user
        User::where('jabatan', 'LIKE', '%Staf%')
            ->orderBy('id')
            ->each(function (User $user) {
                $updated = preg_replace('/\bStaf\b/', 'Staff', (string) $user->jabatan);
                if ($updated !== null && $updated !== $user->jabatan) {
                    $user->update(['jabatan' => $updated]);
                }
            });

        // Pastikan role Spatie yang dibutuhkan tersedia
        $wakakurRole = Role::firstOrCreate(['name' => 'wakakur', 'guard_name' => 'web']);
        $wakasisRole = Role::firstOrCreate(['name' => 'wakasis', 'guard_name' => 'web']);
        $humasRole = Role::firstOrCreate(['name' => 'humas', 'guard_name' => 'web']);
        $tataUsahaRole = Role::firstOrCreate(['name' => 'tata-usaha', 'guard_name' => 'web']);

        // 2. Rafi Fadillah Rachmat -> Humas
        User::where('name', 'Rafi Fadillah Rachmat')
            ->each(function (User $user) use ($humasRole) {
                $user->update([
                    'departemen' => 'Humas',
                    'jabatan' => 'Staff Humas',
                ]);
                $this->replaceGenericStaffRole($user, $humasRole->name);
            });

        // 3. Samakan 3 Staff Admin Pamulang ke Tata Usaha
        $pamulangTuMap = [
            'Niken Rahmita Sari' => 'Staff Admin Tata Usaha KB',
            'Khofifah Nurul Mustofa' => 'Staff Admin Tata Usaha TK',
            'Maman Fathurohman' => 'Staff Admin Tata Usaha SD',
        ];
        foreach ($pamulangTuMap as $name => $jabatanBaru) {
            User::where('unit', 'Pamulang')
                ->where('name', $name)
                ->each(function (User $user) use ($jabatanBaru, $tataUsahaRole) {
                    $user->update([
                        'departemen' => 'Tata Usaha',
                        'jabatan' => $jabatanBaru,
                    ]);
                    $this->replaceGenericStaffRole($user, $tataUsahaRole->name);
                });
        }

        // 4. Samakan Wakil Kurikulum (termasuk Irwanto yang sebelumnya "Wakakur")
        User::whereIn('jabatan', ['Wakil Kurikulum', 'Wakakur'])
            ->each(function (User $user) use ($wakakurRole) {
                $user->update([
                    'departemen' => 'Kurikulum',
                    'jabatan' => 'Wakil Kurikulum',
                ]);
                $this->replaceGenericStaffRole($user, $wakakurRole->name);
            });

        // 5. Samakan Wakil Kesiswaan (termasuk Bella Yuliatin "Wakasis" & 4 Wakasis yang masih ber-role staff)
        User::whereIn('jabatan', ['Wakil Kesiswaan', 'Wakasis'])
            ->each(function (User $user) use ($wakasisRole) {
                $user->update([
                    'departemen' => 'Kesiswaan',
                    'jabatan' => 'Wakil Kesiswaan',
                ]);
                $this->replaceGenericStaffRole($user, $wakasisRole->name);
            });

        // 6. Normalisasi nilai departemen historis di tabel tikets agar selaras dengan dropdown AQR
        $tiketDeptMap = [
            'Tata-Usaha' => 'Tata Usaha',
            'Wakakur' => 'Wakil Kurikulum',
            'Wakasis' => 'Wakil Kesiswaan',
            'BK' => 'Guru BK',
        ];
        foreach ($tiketDeptMap as $oldDept => $newDept) {
            DB::table('tikets')
                ->where('departemen', $oldDept)
                ->update(['departemen' => $newDept]);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        // Data normalization migration: no destructive rollback
    }

    private function replaceGenericStaffRole(User $user, string $targetRole): void
    {
        $currentRoles = $user->getRoleNames()->toArray();
        $updatedRoles = array_values(array_diff($currentRoles, ['staff']));
        if (!in_array($targetRole, $updatedRoles, true)) {
            $updatedRoles[] = $targetRole;
        }
        $user->syncRoles($updatedRoles);
    }
};
