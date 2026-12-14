<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Standardize tasks.column_id ('todo' -> 'new') and add recurring task columns
        if (Schema::hasTable('tasks')) {
            if (DB::getDriverName() === 'mysql') {
                DB::statement("ALTER TABLE tasks MODIFY column_id ENUM('new', 'todo', 'progress', 'done') NOT NULL DEFAULT 'new'");
                DB::table('tasks')->where('column_id', 'todo')->update(['column_id' => 'new']);
                DB::statement("ALTER TABLE tasks MODIFY column_id ENUM('new', 'progress', 'done') NOT NULL DEFAULT 'new'");
            } else {
                DB::table('tasks')->where('column_id', 'todo')->update(['column_id' => 'new']);
            }

            Schema::table('tasks', function (Blueprint $table) {
                if (!Schema::hasColumn('tasks', 'recurrence')) {
                    $table->string('recurrence')->nullable()->after('position');
                }
                if (!Schema::hasColumn('tasks', 'recurrence_statuses')) {
                    $table->json('recurrence_statuses')->nullable()->after('recurrence');
                }
            });
        }

        // 2. Allow nullable boardable on boards (for independent Program Kerja boards) & add kategori_program_id
        if (Schema::hasTable('boards')) {
            if (DB::getDriverName() === 'mysql') {
                DB::statement("ALTER TABLE boards MODIFY boardable_type VARCHAR(255) NULL, MODIFY boardable_id BIGINT UNSIGNED NULL");
            }

            if (!Schema::hasColumn('boards', 'kategori_program_id')) {
                Schema::table('boards', function (Blueprint $table) {
                    $table->foreignId('kategori_program_id')
                        ->nullable()
                        ->after('boardable_id')
                        ->constrained('kategori_program_kerjas')
                        ->nullOnDelete();
                });
            }
        }

        // 3. Recreate task_user_histories linked to NewMigration tasks table
        if (!Schema::hasTable('task_user_histories')) {
            Schema::create('task_user_histories', function (Blueprint $table) {
                $table->id();
                $table->foreignId('task_id')->constrained('tasks')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('action');
                $table->timestamps();
            });
        }

        // 4. Create role_department_views for DepartmentVisibility
        if (!Schema::hasTable('role_department_views')) {
            Schema::create('role_department_views', function (Blueprint $table) {
                $table->id();
                $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
                $table->foreignId('departement_id')->constrained('departements')->cascadeOnDelete();
                $table->unique(['role_id', 'departement_id']);
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('role_department_views');
        Schema::dropIfExists('task_user_histories');

        if (Schema::hasTable('boards') && Schema::hasColumn('boards', 'kategori_program_id')) {
            Schema::table('boards', function (Blueprint $table) {
                $table->dropForeign(['kategori_program_id']);
                $table->dropColumn('kategori_program_id');
            });
        }

        if (Schema::hasTable('tasks')) {
            Schema::table('tasks', function (Blueprint $table) {
                $cols = [];
                if (Schema::hasColumn('tasks', 'recurrence')) $cols[] = 'recurrence';
                if (Schema::hasColumn('tasks', 'recurrence_statuses')) $cols[] = 'recurrence_statuses';
                if (!empty($cols)) $table->dropColumn($cols);
            });
        }
    }
};
