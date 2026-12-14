<?php

namespace App\Models\NewMigration;

use App\Traits\AuditableModel;

use App\Models\Departement;
use App\Models\MasterLabel;
use App\Models\TaskWeight;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use AuditableModel;
    use SoftDeletes;

    protected $table = 'tasks';

    protected $guarded = [];

    protected $appends = ['recurrence_count', 'occurrence_dates'];

    protected $casts = [
        'request_date' => 'date:Y-m-d',
        'due_date' => 'date:Y-m-d',
        'new_date' => 'datetime',
        'proses_date' => 'datetime',
        'end_date' => 'datetime',
        'recurrence_statuses' => 'array',
    ];

    protected static function booted(): void
    {
        static::saving(function (Task $task) {
            if (!in_array($task->priority, ['low', 'medium', 'high'], true)) {
                $task->priority = 'low';
            }

            if ($task->column_id === 'todo' || !in_array($task->column_id, ['new', 'progress', 'done'], true)) {
                $task->column_id = 'new';
            }
        });
    }

    /**
     * Expand occurrence date strings (YYYY-MM-DD) for recurring tasks.
     *
     * @return array<int, string>
     */
    public function getOccurrenceDatesAttribute(): array
    {
        if (empty($this->recurrence) || !in_array($this->recurrence, ['daily', 'weekly', 'monthly'], true)) {
            return [];
        }

        $start = $this->request_date
            ? Carbon::parse($this->request_date)->startOfDay()
            : ($this->created_at ? Carbon::parse($this->created_at)->startOfDay() : Carbon::today());

        $due = $this->due_date ? Carbon::parse($this->due_date)->startOfDay() : null;

        if (!$due || $due->lte($start)) {
            $end = match ($this->recurrence) {
                'daily' => $start->copy()->addDays(29),
                'weekly' => $start->copy()->addWeeks(11),
                'monthly' => $start->copy()->addMonthsNoOverflow(11),
            };
        } else {
            $end = $due;
        }

        $dates = [];
        $cursor = $start->copy();
        $maxIterations = 400;
        $step = 0;

        while ($cursor->lte($end) && $step < $maxIterations) {
            $dates[] = $cursor->format('Y-m-d');
            $step++;

            $cursor = match ($this->recurrence) {
                'daily' => $cursor->addDay(),
                'weekly' => $cursor->addWeek(),
                'monthly' => $cursor->addMonthNoOverflow(),
            };
        }

        return $dates;
    }

    public function getRecurrenceCountAttribute(): int
    {
        $dates = $this->occurrence_dates;
        return !empty($dates) ? count($dates) : 1;
    }

    public function board()
    {
        return $this->belongsTo(Board::class);
    }

    public function pic()
    {
        return $this->belongsTo(User::class, 'pic_id');
    }

    public function departement()
    {
        return $this->belongsTo(Departement::class, 'departement_id');
    }

    public function checklists()
    {
        return $this->hasMany(Checklist::class, 'task_id');
    }

    public function comments()
    {
        return $this->hasMany(Comment::class, 'task_id')->orderBy('created_at', 'asc');
    }

    public function labels()
    {
        return $this->hasMany(TaskLabel::class, 'task_id');
    }

    public function masterLabels()
    {
        return $this->belongsToMany(MasterLabel::class, 'task_labels', 'task_id', 'master_label_id');
    }

    public function collaborators()
    {
        return $this->belongsToMany(User::class, 'task_user', 'task_id', 'user_id');
    }

    public function histories()
    {
        return $this->hasMany(TaskUserHistory::class, 'task_id')->orderBy('created_at', 'desc');
    }

    public function taskWeight()
    {
        return $this->belongsTo(TaskWeight::class, 'priority', 'level');
    }
}
