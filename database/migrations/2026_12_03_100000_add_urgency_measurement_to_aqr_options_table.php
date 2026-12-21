<?php

use App\Models\AqrOption;
use App\Services\AqrUrgencyMeasurementService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('aqr_options', function (Blueprint $table) {
            if (!Schema::hasColumn('aqr_options', 'base_urgency_weight')) {
                $table->decimal('base_urgency_weight', 5, 4)->default(0.0000)->after('is_aktif');
            }
            if (!Schema::hasColumn('aqr_options', 'urgency_score')) {
                $table->decimal('urgency_score', 5, 4)->default(0.0000)->after('base_urgency_weight');
            }
            if (!Schema::hasColumn('aqr_options', 'urgency_level')) {
                $table->string('urgency_level', 40)->default('Level 3 - Sedang')->after('urgency_score');
            }
            if (!Schema::hasColumn('aqr_options', 'jenjang_fokus')) {
                $table->string('jenjang_fokus', 50)->default('SD,SMP,SMA')->after('urgency_level');
            }
            if (!Schema::hasColumn('aqr_options', 'last_measured_at')) {
                $table->timestamp('last_measured_at')->nullable()->after('jenjang_fokus');
            }
        });

        if (Schema::hasTable('aqr_options') && AqrOption::count() > 0) {
            app(AqrUrgencyMeasurementService::class)->syncAllOptions();
        }
    }

    public function down(): void
    {
        Schema::table('aqr_options', function (Blueprint $table) {
            $columns = [
                'base_urgency_weight',
                'urgency_score',
                'urgency_level',
                'jenjang_fokus',
                'last_measured_at',
            ];

            foreach ($columns as $col) {
                if (Schema::hasColumn('aqr_options', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
