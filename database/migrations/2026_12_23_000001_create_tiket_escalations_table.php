<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('tiket_escalations')) {
            Schema::create('tiket_escalations', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('tiket_id');
                $table->unsignedBigInteger('escalated_by');
                $table->string('reason_code', 40);
                $table->text('reason_detail');
                $table->string('status', 30)->default('pending_review');
                $table->unsignedBigInteger('handled_by')->nullable();
                $table->text('bps_response_note')->nullable();
                $table->timestamp('accepted_at')->nullable();
                $table->timestamp('returned_at')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();

                $table->index(['tiket_id', 'status']);
                $table->index(['status', 'created_at']);

                $table->foreign('tiket_id')->references('id')->on('tikets')->onDelete('cascade');
                $table->foreign('escalated_by')->references('id')->on('users')->onDelete('cascade');
                $table->foreign('handled_by')->references('id')->on('users')->onDelete('set null');
            });
        }

        Schema::table('tikets', function (Blueprint $table) {
            if (!Schema::hasColumn('tikets', 'is_escalated_bps')) {
                $table->boolean('is_escalated_bps')->default(false)->after('auto_forwarded_by');
            }
            if (!Schema::hasColumn('tikets', 'escalation_status')) {
                $table->string('escalation_status', 30)->nullable()->after('is_escalated_bps');
            }
        });
    }

    public function down(): void
    {
        Schema::table('tikets', function (Blueprint $table) {
            if (Schema::hasColumn('tikets', 'escalation_status')) {
                $table->dropColumn('escalation_status');
            }
            if (Schema::hasColumn('tikets', 'is_escalated_bps')) {
                $table->dropColumn('is_escalated_bps');
            }
        });

        Schema::dropIfExists('tiket_escalations');
    }
};
