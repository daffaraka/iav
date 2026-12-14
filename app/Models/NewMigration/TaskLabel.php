<?php

namespace App\Models\NewMigration;

use App\Traits\AuditableModel;

use App\Models\MasterLabel;
use Illuminate\Database\Eloquent\Model;

class TaskLabel extends Model
{
    use AuditableModel;
    protected $table = 'task_labels';

    protected $fillable = [
        'task_id',
        'master_label_id',
    ];

    public function task()
    {
        return $this->belongsTo(Task::class, 'task_id');
    }

    public function masterLabel()
    {
        return $this->belongsTo(MasterLabel::class, 'master_label_id');
    }
}
