<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $tableName = config('activitylog.table_name', 'audit_logs');

        Schema::table($tableName, function (Blueprint $table) {
            $table->string('category', 32)->default('activity')->after('log_name')->index();
            $table->index(['category', 'created_at'], 'audit_logs_category_created_idx');
        });
    }

    public function down(): void
    {
        $tableName = config('activitylog.table_name', 'audit_logs');

        Schema::table($tableName, function (Blueprint $table) {
            $table->dropIndex('audit_logs_category_created_idx');
            $table->dropColumn('category');
        });
    }
};
