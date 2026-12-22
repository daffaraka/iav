<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hris_mappings', function (Blueprint $table) {
            $table->id();
            $table->string('mapping_type', 30)->default('unit')->index();
            $table->unsignedBigInteger('hris_ref_id')->nullable()->index();
            $table->string('hris_label', 150);
            $table->string('iav_unit', 50)->nullable();
            $table->string('iav_jenjang', 20)->nullable();
            $table->unsignedBigInteger('iav_dept_id')->nullable();
            $table->string('iav_departemen', 100)->nullable();
            $table->string('iav_default_role', 60)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['mapping_type', 'hris_label'], 'hris_mappings_type_label_unique');
        });

        Schema::create('hris_sync_logs', function (Blueprint $table) {
            $table->id();
            $table->string('sync_mode', 30)->default('full')->index();
            $table->string('status', 30)->default('running')->index();
            $table->boolean('is_dry_run')->default(false);
            $table->foreignId('triggered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('source', 60)->default('api');
            $table->string('since_timestamp', 30)->nullable();
            $table->unsignedInteger('total_fetched')->default(0);
            $table->unsignedInteger('hris_created_count')->default(0);
            $table->unsignedInteger('hris_updated_count')->default(0);
            $table->unsignedInteger('user_matched_count')->default(0);
            $table->unsignedInteger('user_updated_count')->default(0);
            $table->unsignedInteger('user_created_count')->default(0);
            $table->unsignedInteger('user_deactivated_count')->default(0);
            $table->unsignedInteger('conflict_count')->default(0);
            $table->string('error_code', 80)->nullable();
            $table->text('error_message')->nullable();
            $table->json('summary')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hris_sync_logs');
        Schema::dropIfExists('hris_mappings');
    }
};
