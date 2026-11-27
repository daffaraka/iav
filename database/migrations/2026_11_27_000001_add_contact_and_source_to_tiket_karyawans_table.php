<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tiket_karyawans', function (Blueprint $table) {
            if (!Schema::hasColumn('tiket_karyawans', 'no_hp')) {
                $table->string('no_hp', 30)->nullable()->after('user_id');
            }
            if (!Schema::hasColumn('tiket_karyawans', 'email')) {
                $table->string('email', 150)->nullable()->after('no_hp');
            }
            if (!Schema::hasColumn('tiket_karyawans', 'source')) {
                $table->enum('source', ['dashboard', 'helpdesk'])->default('dashboard')->after('status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('tiket_karyawans', function (Blueprint $table) {
            $columns = array_filter(
                ['no_hp', 'email', 'source'],
                fn (string $column) => Schema::hasColumn('tiket_karyawans', $column)
            );

            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
