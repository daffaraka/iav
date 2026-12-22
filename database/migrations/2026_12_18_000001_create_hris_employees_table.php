<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hris_employees', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('karyawan_id')->unique();
            $table->unsignedBigInteger('pin')->nullable()->index();
            $table->string('nik', 60)->nullable()->index();
            $table->string('nik_normalized', 60)->nullable()->index();
            $table->string('nama');
            $table->string('nama_panggilan', 100)->nullable();
            $table->string('email', 150)->nullable()->index();
            $table->string('hp', 50)->nullable();
            $table->string('telp', 50)->nullable();
            $table->string('jk', 10)->nullable();
            $table->string('agama', 50)->nullable();
            $table->string('st_kerja', 50)->nullable()->index();
            $table->string('st_pegawai', 50)->nullable();
            $table->string('jenis_karyawan', 100)->nullable()->index();
            $table->date('tgl_masuk')->nullable();
            $table->date('tgl_keluar')->nullable();
            $table->date('tgl_mulai_kontrak')->nullable();
            $table->date('tgl_selesai_kontrak')->nullable();
            $table->unsignedBigInteger('company_id')->nullable()->index();
            $table->string('company', 150)->nullable();
            $table->unsignedBigInteger('unit_id')->nullable()->index();
            $table->string('unit', 100)->nullable()->index();
            $table->unsignedBigInteger('jabatan_id')->nullable();
            $table->string('jabatan', 150)->nullable();
            $table->unsignedBigInteger('struktur_id')->nullable();
            $table->string('struktur', 150)->nullable();
            $table->unsignedBigInteger('posisi_id')->nullable();
            $table->string('posisi', 150)->nullable();
            $table->boolean('completed')->default(false);
            $table->boolean('is_active')->default(false)->index();
            $table->dateTime('hris_updated_on')->nullable()->index();
            $table->char('payload_hash', 64)->nullable();
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hris_employees');
    }
};
