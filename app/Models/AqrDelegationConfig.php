<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AqrDelegationConfig extends Model
{
    use AuditableModel;
    protected $table = 'aqr_delegation_configs';

    protected $fillable = [
        'user_id',
        'is_master_active',
        'active_from',
        'active_until',
        'notify_on_proses',
        'notify_on_selesai',
    ];

    protected $casts = [
        'is_master_active' => 'boolean',
        'active_from' => 'date:Y-m-d',
        'active_until' => 'date:Y-m-d',
        'notify_on_proses' => 'boolean',
        'notify_on_selesai' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Memeriksa apakah Master Switcher sedang aktif secara efektif pada waktu saat ini.
     */
    public function isEffectivelyActive(?Carbon $at = null): bool
    {
        if (!$this->is_master_active) {
            return false;
        }

        $today = ($at ?? now())->startOfDay();

        if ($this->active_from && $today->lt($this->active_from->copy()->startOfDay())) {
            return false;
        }

        if ($this->active_until && $today->gt($this->active_until->copy()->endOfDay())) {
            return false;
        }

        return true;
    }
}
