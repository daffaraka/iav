<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::statement("ALTER TABLE wigs MODIFY COLUMN status_wig ENUM('0', '1', '2', '3') DEFAULT '1' COMMENT '1 aktif, 2 selesai, 3/0 tidak aktif'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("ALTER TABLE wigs MODIFY COLUMN status_wig ENUM('0', '1', '2') DEFAULT '1' COMMENT '1 aktif, 2 selesai, 0 tidak aktif'");
    }
};
