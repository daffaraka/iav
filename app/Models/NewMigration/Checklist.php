<?php

namespace App\Models\NewMigration;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;

class Checklist extends Model
{
    use AuditableModel;
    protected $table = 'checklists';

    protected $fillable = [
        'task_id',
        'text',
        'completed',
    ];

    protected $casts = [
        'completed' => 'boolean',
    ];

    public function task()
    {
        return $this->belongsTo(Task::class, 'task_id');
    }
}
