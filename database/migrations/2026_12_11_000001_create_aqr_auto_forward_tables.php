<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('aqr_delegation_configs')) {
            Schema::create('aqr_delegation_configs', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->unique();
                $table->boolean('is_master_active')->default(false);
                $table->date('active_from')->nullable();
                $table->date('active_until')->nullable();
                $table->boolean('notify_on_proses')->default(true);
                $table->boolean('notify_on_selesai')->default(true);
                $table->timestamps();

                $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            });
        }

        if (!Schema::hasTable('aqr_delegation_rules')) {
            Schema::create('aqr_delegation_rules', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id');
                $table->unsignedBigInteger('aqr_option_id');
                $table->enum('routing_mode', ['manual', 'auto_forward', 'auto_cc'])->default('manual');
                $table->unsignedBigInteger('target_pic_id')->nullable();
                $table->string('catatan_disposisi', 500)->nullable();
                $table->timestamps();

                $table->unique(['user_id', 'aqr_option_id']);
                $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
                $table->foreign('aqr_option_id')->references('id')->on('aqr_options')->onDelete('cascade');
                $table->foreign('target_pic_id')->references('id')->on('users')->onDelete('set null');
            });
        }

        if (!Schema::hasTable('tiket_watchers')) {
            Schema::create('tiket_watchers', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('tiket_id');
                $table->unsignedBigInteger('user_id');
                $table->enum('watch_role', ['supervisor', 'cc'])->default('supervisor');
                $table->timestamps();

                $table->unique(['tiket_id', 'user_id']);
                $table->foreign('tiket_id')->references('id')->on('tikets')->onDelete('cascade');
                $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            });
        }

        Schema::table('tikets', function (Blueprint $table) {
            if (!Schema::hasColumn('tikets', 'is_auto_forwarded')) {
                $table->boolean('is_auto_forwarded')->default(false)->after('status');
            }
            if (!Schema::hasColumn('tikets', 'auto_forwarded_by')) {
                $table->unsignedBigInteger('auto_forwarded_by')->nullable()->after('is_auto_forwarded');
                $table->foreign('auto_forwarded_by')->references('id')->on('users')->onDelete('set null');
            }
        });
    }

    public function down(): void
    {
        Schema::table('tikets', function (Blueprint $table) {
            if (Schema::hasColumn('tikets', 'auto_forwarded_by')) {
                $table->dropForeign(['auto_forwarded_by']);
                $table->dropColumn('auto_forwarded_by');
            }
            if (Schema::hasColumn('tikets', 'is_auto_forwarded')) {
                $table->dropColumn('is_auto_forwarded');
            }
        });

        Schema::dropIfExists('tiket_watchers');
        Schema::dropIfExists('aqr_delegation_rules');
        Schema::dropIfExists('aqr_delegation_configs');
    }
};
