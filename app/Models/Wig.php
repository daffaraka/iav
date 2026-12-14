<?php

namespace App\Models;

use App\Traits\AuditableModel;

use App\Models\User;
use App\Models\LeadMeasure;
use Database\Seeders\WigProgressSeeder;
use Illuminate\Database\Eloquent\Model;

class Wig extends Model
{
    use AuditableModel;
    protected $fillable = [
        'judul_wig',
        'deskripsi_wig',
        'tanggal_mulai_wig',
        'tanggal_berakhir_wig',
        'unit_wig',
        'from_x',
        'to_y',
        'status_wig',
        'bobot_kpi',
        'departement_id',
        'user_id'
    ];

    public function deleted_by()
    {
        return $this->belongsTo(User::class, 'deleted_by');
    }
    public function created_by()
    {
        return $this->belongsTo(User::class, 'created_by');
    }


    public function deptartement()
    {
        return $this->belongsTo(Departement::class, 'departement_id');
    }

    public function departement()
    {
        return $this->belongsTo(Departement::class, 'departement_id');
    }

    public function wig_progresses()
    {
        return $this->hasMany(WigProgress::class);
    }

    public function wig_histories()
    {
        return $this->hasMany(WigHistory::class);
    }


    public function lead_measures()
    {
        return $this->hasMany(LeadMeasure::class);
    }


    public function user()
    {
        return $this->belongsTo(User::class);
    }


    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            $model->created_by = auth()->user()->id ?? null;
        });

        static::deleting(function ($model) {
            $model->deleted_by = auth()->user()->id ?? null;
        });
    }
}
