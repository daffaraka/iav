<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AqrDelegationRule extends Model
{
    use AuditableModel;
    public const MODE_MANUAL = 'manual';
    public const MODE_AUTO_FORWARD = 'auto_forward';
    public const MODE_AUTO_CC = 'auto_cc';

    protected $table = 'aqr_delegation_rules';

    protected $fillable = [
        'user_id',
        'aqr_option_id',
        'routing_mode',
        'target_pic_id',
        'catatan_disposisi',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function option(): BelongsTo
    {
        return $this->belongsTo(AqrOption::class, 'aqr_option_id');
    }

    public function targetPic(): BelongsTo
    {
        return $this->belongsTo(User::class, 'target_pic_id');
    }
}
