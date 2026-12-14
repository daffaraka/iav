<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\WigProgress;
use App\Services\Audit\AuditTrailService;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        app(AuditTrailService::class)->withoutAuditing(function (): void {
            $this->call([
                RoleSeeder::class,
                PermissionSeeder::class,
                RolePermissionSeeder::class,
                KaryawanSeeder::class,
                // BPSUserSeeder::class,
                UserSeeder::class,
                // SekolahUserSeeder::class,
                DepartementSeeder::class,
                SekolahSeeder::class,
                MasterSiswaSeeder::class,
                // DataPrestasiSeeder::class,
                WigSeeder::class,
                LeadMeasureSeeder::class,
                TaskProcessSeeder::class,
                WigProgressSeeder::class,
                LowonganPekerjaanSeeder::class,
                AqrOptionSeeder::class,
                TiketSeeder::class,
                TopUniversitasSeeder::class,
                PersebaranPtSeeder::class,
                TimelineProjectSeeder::class,
            ]);
        });
    }
}
