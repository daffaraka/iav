<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        // Super Admin - All permissions
        $superAdmin = Role::findByName('super-admin');
        $superAdmin->givePermissionTo(Permission::all());

        // Staff - Basic operations
        $staff = Role::findByName('staff');
        $staffPermissions = [
            'view-dashboard',
            'view-sekolah', 'create-sekolah', 'edit-sekolah',
            'view-data-prestasi', 'create-data-prestasi', 'edit-data-prestasi',
            'view-lowongan-pekerjaan', 'create-lowongan-pekerjaan', 'edit-lowongan-pekerjaan',
            'view-lowongan-apply', 'edit-lowongan-apply',
            'view-lowongan-progress', 'create-lowongan-progress', 'edit-lowongan-progress',
            'view-aqr-dashboard',
            'view-tiket', 'edit-tiket',
            'view-aduan', 'edit-aduan',
            'view-tiket-karyawan', 'create-tiket-karyawan', 'edit-tiket-karyawan'
        ];
        $staff->givePermissionTo($staffPermissions);

        // Guru - Limited access + penjemputan
        $guru = Role::findByName('guru');
        $guruPermissions = [
            'view-dashboard',
            'view-sekolah',
            'view-data-prestasi', 'create-data-prestasi', 'edit-data-prestasi',
            'view-wig', 'view-lead-measure', 'view-task-process',
            'create-task-process', 'edit-task-process',
            'view-tiket', 'create-tiket',
            'view-tiket-karyawan', 'create-tiket-karyawan', 'edit-tiket-karyawan',
            'view-penjemputan-harian', 'konfirmasi-penyerahan'
        ];
        $guru->givePermissionTo($guruPermissions);

        // Satpam - Penjemputan Access
        $satpam = Role::firstOrCreate(['name' => 'satpam']);
        $satpamPermissions = [
            'view-dashboard',
            'view-penjemputan-harian',
            'konfirmasi-kedatangan',
            'konfirmasi-keluar',
            'konfirmasi-ojol'
        ];
        $satpam->givePermissionTo($satpamPermissions);

        // TU - Administrative tasks
        $tu = Role::findByName('tata-usaha');
        $tuPermissions = [
            'view-dashboard',
            'view-sekolah', 'create-sekolah', 'edit-sekolah',
            'view-data-prestasi', 'create-data-prestasi', 'edit-data-prestasi', 'delete-data-prestasi',
            'view-lowongan-pekerjaan', 'create-lowongan-pekerjaan', 'edit-lowongan-pekerjaan',
            'view-lowongan-apply', 'create-lowongan-apply', 'edit-lowongan-apply',
            'view-lowongan-progress', 'create-lowongan-progress', 'edit-lowongan-progress',
            'view-user', 'create-user', 'edit-user',
            'view-aqr-dashboard',
            'view-tiket', 'create-tiket', 'edit-tiket', 'tiket-finish',
            'view-tiket-karyawan', 'create-tiket-karyawan', 'edit-tiket-karyawan', 'tiket-karyawan-finish',
            'view-aduan', 'create-aduan', 'edit-aduan',
            'view-rating-tiket', 'create-rating-tiket', 'edit-rating-tiket',
            'export-data'
        ];
        $tu->givePermissionTo($tuPermissions);

        // Kepala Sekolah - Management level
        $kepalaSekolah = Role::findByName('kepala-sekolah');
        $kepalaSekolahPermissions = [
            'view-dashboard',
            'view-sekolah',
            'view-data-prestasi',
            'view-lowongan-pekerjaan',
            'view-lowongan-apply',
            'view-lowongan-progress',
            'view-departement', 'create-departement', 'edit-departement',
            'view-wig', 'create-wig', 'edit-wig',
            'view-lead-measure', 'create-lead-measure', 'edit-lead-measure',
            'view-task-process',
            'view-wig-progress',
            'view-aqr-dashboard',
            'view-tiket',
            'view-tiket-karyawan', 'monitor-all-tiket-karyawan',
            'view-aduan',
            'view-reports',
            'view-analytics',
            'export-data'
        ];
        $kepalaSekolah->givePermissionTo($kepalaSekolahPermissions);

        // Humas - Full monitoring access
        $humas = Role::firstOrCreate(['name' => 'humas']);
        $humasPermissions = Permission::all(); // All permissions for monitoring
        $humas->givePermissionTo($humasPermissions);

        // Pastikan seluruh role pegawai dapat mengakses & membuat Tiket Karyawan
        $baseTiketKaryawanPerms = [
            'view-tiket-karyawan',
            'create-tiket-karyawan',
            'edit-tiket-karyawan',
            'view-progres-tiket-karyawan',
            'create-progres-tiket-karyawan',
        ];
        $allRoles = [
            'direktur', 'koordinator', 'kadept', 'bps', 'super-admin', 'staff',
            'guru', 'kepala-tata-usaha', 'tata-usaha', 'kepala-sekolah', 'admin-unit',
            'humas', 'wali-kelas', 'wakakur', 'wakasis', 'psikolog', 'kepala-psikolog', 'satpam',
        ];
        $monitorRoles = ['super-admin', 'humas', 'kepala-sekolah', 'kepala-tata-usaha', 'direktur', 'koordinator', 'kadept'];

        foreach ($allRoles as $roleName) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->givePermissionTo($baseTiketKaryawanPerms);

            if (in_array($roleName, $monitorRoles, true)) {
                $role->givePermissionTo(['monitor-all-tiket-karyawan', 'tiket-karyawan-finish']);
            }
        }

        // Permission Audit Log Trail (berjenjang sesuai kewenangan monitoring)
        foreach (['super-admin', 'direktur', 'humas', 'kepala-sekolah', 'kepala-tata-usaha', 'kadept'] as $auditRole) {
            Role::firstOrCreate(['name' => $auditRole, 'guard_name' => 'web'])
                ->givePermissionTo('view-audit-log');
        }
        foreach (['super-admin', 'direktur', 'humas'] as $allUnitAuditRole) {
            Role::firstOrCreate(['name' => $allUnitAuditRole, 'guard_name' => 'web'])
                ->givePermissionTo('view-all-unit-audit-log');
        }
        foreach (['super-admin', 'direktur', 'humas', 'kepala-sekolah'] as $exportAuditRole) {
            Role::firstOrCreate(['name' => $exportAuditRole, 'guard_name' => 'web'])
                ->givePermissionTo('export-audit-log');
        }
    }
}
