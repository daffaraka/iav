<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;

class TaskWeight extends Model
{
    use AuditableModel;
    protected $fillable = ['level', 'weight'];
}
