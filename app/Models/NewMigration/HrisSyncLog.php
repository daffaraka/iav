<?php

namespace App\Models\NewMigration;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HrisSyncLog extends Model
{
    protected $table = 'hris_sync_logs';

    protected $fillable = [
        'sync_mode',
        'status',
        'is_dry_run',
        'triggered_by',
        'source',
        'since_timestamp',
        'total_fetched',
        'hris_created_count',
        'hris_updated_count',
        'user_matched_count',
        'user_updated_count',
        'user_created_count',
        'user_deactivated_count',
        'conflict_count',
        'error_code',
        'error_message',
        'summary',
        'started_at',
        'finished_at',
    ];

    protected function casts(): array
    {
        return [
            'is_dry_run' => 'boolean',
            'total_fetched' => 'integer',
            'hris_created_count' => 'integer',
            'hris_updated_count' => 'integer',
            'user_matched_count' => 'integer',
            'user_updated_count' => 'integer',
            'user_created_count' => 'integer',
            'user_deactivated_count' => 'integer',
            'conflict_count' => 'integer',
            'summary' => 'array',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }

    public function triggeredByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by');
    }
}
