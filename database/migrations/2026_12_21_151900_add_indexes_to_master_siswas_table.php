<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('master_siswas', function (Blueprint $table) {
            $table->index('nama', 'master_siswas_nama_index');
            $table->index('jenjang', 'master_siswas_jenjang_index');
            $table->index('kelas', 'master_siswas_kelas_index');
            $table->index('sub_kelas', 'master_siswas_sub_kelas_index');
            $table->index('jenis_kelamin', 'master_siswas_jenis_kelamin_index');
            $table->index('status', 'master_siswas_status_index');
            $table->index('tahun_ajaran', 'master_siswas_tahun_ajaran_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('master_siswas', function (Blueprint $table) {
            $table->dropIndex('master_siswas_nama_index');
            $table->dropIndex('master_siswas_jenjang_index');
            $table->dropIndex('master_siswas_kelas_index');
            $table->dropIndex('master_siswas_sub_kelas_index');
            $table->dropIndex('master_siswas_jenis_kelamin_index');
            $table->dropIndex('master_siswas_status_index');
            $table->dropIndex('master_siswas_tahun_ajaran_index');
        });
    }
};
