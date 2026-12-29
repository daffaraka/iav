<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('aqr_options', 'departement_id')) {
            Schema::table('aqr_options', function (Blueprint $table) {
                $table->unsignedBigInteger('departement_id')
                    ->nullable()
                    ->after('kategori_pic');

                $table->foreign('departement_id')
                    ->references('id')
                    ->on('departements')
                    ->nullOnDelete();

                $table->index('departement_id');
            });
        }

        // Backfill departement_id sesuai pemetaan bidang AQR:
        // 1 = Departemen IT, 2 = Departemen SDM, 3 = Departemen Keuangan, 5 = Departemen Operasional (GA)
        // Psikolog / Bullying (id: 8) dibiarkan departement_id = null agar eksklusif untuk role Psikolog.
        $deptIds = DB::table('departements')->pluck('id', 'nama_dept');

        $itDeptId = $deptIds['Departemen IT'] ?? null;
        $sdmDeptId = $deptIds['Departemen SDM'] ?? null;
        $keuanganDeptId = $deptIds['Departemen Keuangan'] ?? null;
        $operasionalDeptId = $deptIds['Departemen Operasional'] ?? null;

        $mappingByOptionIds = [
            $itDeptId => [11, 33],
            $sdmDeptId => [1, 2, 3, 4, 5, 6, 7, 9, 10, 14, 16, 35],
            $keuanganDeptId => [22, 23, 24, 25, 26, 27, 28, 29, 30],
            $operasionalDeptId => [12, 13, 15, 17, 18, 19, 20, 21, 31, 32, 34, 36, 37, 38, 39, 40, 41],
        ];

        foreach ($mappingByOptionIds as $deptId => $optionIds) {
            if ($deptId === null) {
                continue;
            }

            DB::table('aqr_options')
                ->whereIn('id', $optionIds)
                ->update([
                    'departement_id' => $deptId,
                    'updated_at' => now(),
                ]);
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('aqr_options', 'departement_id')) {
            Schema::table('aqr_options', function (Blueprint $table) {
                $table->dropForeign(['departement_id']);
                $table->dropIndex(['departement_id']);
                $table->dropColumn('departement_id');
            });
        }
    }
};
