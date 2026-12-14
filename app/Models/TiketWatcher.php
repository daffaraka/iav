<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TiketWatcher extends Model
{
    use AuditableModel;
    public const ROLE_SUPERVISOR = 'supervisor';
    public const ROLE_CC = 'cc';

    protected $table = 'tiket_watchers';

    protected $fillable = [
        'tiket_id',
        'user_id',
        'watch_role',
    ];

    public function tiket(): BelongsTo
    {
        return $this->belongsTo(Tiket::class, 'tiket_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
