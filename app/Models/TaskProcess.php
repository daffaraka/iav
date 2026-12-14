<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;

class TaskProcess extends Model
{
    use AuditableModel;
    protected $fillable = [
        'lead_measure_id',
        'nama_tugas',
        'deskripsi',
        'jumlah_realisasi',
        'dokumen',
        'tanggal_realisasi',
        'status_tugas'
    ];

    public function lead_measure()
    {
        return $this->belongsTo(LeadMeasure::class);
    }
}
