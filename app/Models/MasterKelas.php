<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MasterKelas extends Model
{
    use AuditableModel;
    use HasFactory;

    protected $fillable = [
        'nama_kelas',
        'deskripsi',
        'wali_kelas_id',
    ];

    public function waliKelas()
    {
        return $this->belongsTo(User::class, 'wali_kelas_id');
    }
}
