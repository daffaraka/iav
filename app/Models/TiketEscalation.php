<?php

namespace App\Models;

use App\Traits\AuditableModel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TiketEscalation extends Model
{
    use AuditableModel;

    public const STATUS_PENDING_REVIEW = 'pending_review';
    public const STATUS_ACCEPTED = 'accepted';
    public const STATUS_RETURNED = 'returned';
    public const STATUS_RESOLVED = 'resolved';

    public const ACTIVE_STATUSES = [
        self::STATUS_PENDING_REVIEW,
        self::STATUS_ACCEPTED,
    ];

    public const REASON_OPTIONS = [
        'authority' => 'Keterbatasan Wewenang Unit',
        'resource' => 'Keterbatasan Sumber Daya / Anggaran',
        'cross_unit' => 'Dampak Lintas Unit Sekolah',
        'other' => 'Kendala Khusus Lainnya',
    ];

    protected $table = 'tiket_escalations';

    protected $fillable = [
        'tiket_id',
        'escalated_by',
        'reason_code',
        'reason_detail',
        'status',
        'handled_by',
        'bps_response_note',
        'accepted_at',
        'returned_at',
        'resolved_at',
    ];

    protected $casts = [
        'accepted_at' => 'datetime',
        'returned_at' => 'datetime',
        'resolved_at' => 'datetime',
    ];

    public function tiket(): BelongsTo
    {
        return $this->belongsTo(Tiket::class, 'tiket_id');
    }

    public function escalatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'escalated_by');
    }

    public function handledBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }
}
