<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MasterLabel extends Model
{
    use AuditableModel;
    protected $fillable = ['name', 'color'];

    public function taskLabels(): HasMany
    {
        return $this->hasMany(TaskLabel::class);
    }
}
