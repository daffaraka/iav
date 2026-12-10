<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $tableName = config('activitylog.table_name', 'audit_logs');

        Schema::create($tableName, function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('log_name', 64)->nullable()->index();
            $table->string('module', 64)->default('system')->index();
            $table->string('event', 64)->nullable()->index();
            $table->string('severity', 16)->default('info')->index();
            $table->text('description');

            $table->nullableMorphs('subject', 'audit_logs_subject_index');
            $table->nullableMorphs('causer', 'audit_logs_causer_index');

            $table->string('actor_name', 150)->nullable();
            $table->string('actor_role', 100)->nullable();
            $table->string('actor_unit', 64)->nullable()->index();

            $table->json('attribute_changes')->nullable();
            $table->json('properties')->nullable();
            $table->string('batch_key', 64)->nullable()->index();

            $table->string('ip_address', 45)->nullable()->index();
            $table->string('device_type', 24)->nullable()->index();
            $table->string('device_name', 120)->nullable();
            $table->string('os_name', 64)->nullable();
            $table->string('browser_name', 64)->nullable();
            $table->char('device_fingerprint', 64)->nullable()->index();
            $table->string('user_agent', 512)->nullable();
            $table->string('http_method', 10)->nullable();
            $table->text('url')->nullable();

            $table->timestamps();

            $table->index(['module', 'created_at'], 'audit_logs_module_created_idx');
            $table->index(['actor_unit', 'created_at'], 'audit_logs_unit_created_idx');
            $table->index(['severity', 'created_at'], 'audit_logs_severity_created_idx');
            $table->index(['ip_address', 'created_at'], 'audit_logs_ip_created_idx');
            $table->index(['device_type', 'created_at'], 'audit_logs_device_created_idx');
        });
    }

    public function down(): void
    {
        $tableName = config('activitylog.table_name', 'audit_logs');

        Schema::dropIfExists($tableName);
    }
};
