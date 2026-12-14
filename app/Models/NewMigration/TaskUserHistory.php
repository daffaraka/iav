<?php

namespace App\Models\NewMigration;

use App\Traits\AuditableModel;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class TaskUserHistory extends Model
{
    use AuditableModel;
    protected $table = 'task_user_histories';

    protected $fillable = [
        'task_id',
        'user_id',
        'action',
    ];

    public function task()
    {
        return $this->belongsTo(Task::class, 'task_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
