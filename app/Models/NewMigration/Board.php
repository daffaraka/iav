<?php

namespace App\Models\NewMigration;

use App\Traits\AuditableModel;

use App\Models\Departement;
use App\Models\KategoriProgramKerja;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Board extends Model
{
    use AuditableModel;
    use SoftDeletes;

    protected $table = 'boards';

    protected $guarded = [];

    protected $appends = ['score'];

    protected $casts = [
        'start_date' => 'date:Y-m-d',
        'target_date' => 'date:Y-m-d',
        'bobot_board' => 'decimal:2',
    ];

    public function getScoreAttribute(): float
    {
        if (!$this->relationLoaded('tasks')) {
            return 0;
        }

        $tasks = $this->getRelation('tasks');
        if (!$tasks || $tasks->isEmpty()) {
            return 0;
        }

        $priorityWeights = [
            'low' => 1,
            'medium' => 3,
            'high' => 5,
        ];

        $maxScore = 0;
        $completedScore = 0;

        foreach ($tasks as $task) {
            $weight = $priorityWeights[$task->priority ?? 'low'] ?? 1;

            if (!empty($task->recurrence)) {
                $dates = $task->occurrence_dates;
                $totalOccurrences = max(count($dates), 1);
                $statuses = is_array($task->recurrence_statuses) ? $task->recurrence_statuses : [];
                $doneOccurrences = 0;

                foreach ($dates as $dateKey) {
                    if (($statuses[$dateKey] ?? 'new') === 'done') {
                        $doneOccurrences++;
                    }
                }

                $maxScore += $weight * $totalOccurrences;
                $completedScore += $weight * $doneOccurrences;
            } else {
                $maxScore += $weight;
                if ($task->column_id === 'done') {
                    $completedScore += $weight;
                }
            }
        }

        if ($maxScore <= 0) {
            return 0;
        }

        $boardWeight = (float) ($this->bobot_board ?? 0);
        if ($boardWeight <= 0) {
            return round(($completedScore / $maxScore) * 100, 2);
        }

        return round(($completedScore / $maxScore) * $boardWeight, 2);
    }

    public function boardable()
    {
        return $this->morphTo();
    }

    public function kategori()
    {
        return $this->belongsTo(KategoriProgramKerja::class, 'kategori_program_id');
    }

    public function tasks()
    {
        return $this->hasMany(Task::class, 'board_id')->orderBy('position');
    }

    public function pic()
    {
        return $this->belongsTo(User::class, 'pic_id');
    }

    public function departement()
    {
        return $this->belongsTo(Departement::class, 'departement_id');
    }
}
