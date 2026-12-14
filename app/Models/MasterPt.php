<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;

class MasterPt extends Model
{
    use AuditableModel;
    protected $table = 'master_pts';

    protected $fillable = [
        'nama_pt',
        'status_pt',
        'lokasi',
        'provinsi',
        'kota',
        'alamat',
        'tahun_ajaran',
        'jenjang',
        'fakultas',
        'jurusan',
        'jalur'
    ];
}
