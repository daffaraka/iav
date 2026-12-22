<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('unit', 50)->change();
            $table->string('email')->nullable()->change();

            $table->foreignId('hris_employee_id')
                ->nullable()
                ->after('id')
                ->constrained('hris_employees')
                ->nullOnDelete();
            $table->unsignedBigInteger('hris_karyawan_id')->nullable()->unique()->after('hris_employee_id');
            $table->unsignedBigInteger('hris_pin')->nullable()->index()->after('hris_karyawan_id');
            $table->string('st_kerja', 30)->default('AKTIF')->index()->after('jabatan');
            $table->string('jenis_karyawan', 50)->nullable()->after('st_kerja');
            $table->boolean('is_active')->default(true)->index()->after('jenis_karyawan');
            $table->boolean('is_hris_managed')->default(true)->index()->after('is_active');
            $table->date('tgl_masuk')->nullable()->after('is_hris_managed');
            $table->date('tgl_keluar')->nullable()->after('tgl_masuk');
            $table->unsignedBigInteger('hris_unit_id')->nullable()->index()->after('tgl_keluar');
            $table->unsignedBigInteger('hris_jabatan_id')->nullable()->after('hris_unit_id');
            $table->unsignedBigInteger('hris_posisi_id')->nullable()->after('hris_jabatan_id');
            $table->dateTime('hris_updated_on')->nullable()->after('hris_posisi_id');
            $table->timestamp('last_hris_synced_at')->nullable()->after('hris_updated_on');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['hris_employee_id']);
            $table->dropUnique(['hris_karyawan_id']);
            $table->dropColumn([
                'hris_employee_id',
                'hris_karyawan_id',
                'hris_pin',
                'st_kerja',
                'jenis_karyawan',
                'is_active',
                'is_hris_managed',
                'tgl_masuk',
                'tgl_keluar',
                'hris_unit_id',
                'hris_jabatan_id',
                'hris_posisi_id',
                'hris_updated_on',
                'last_hris_synced_at',
            ]);
        });
    }
};
