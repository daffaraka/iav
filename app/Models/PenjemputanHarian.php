<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PenjemputanHarian extends Model
{
    use AuditableModel;
    protected $fillable = [
        'pic_id',
        'siswa_id',
        'nama_penjemput',
        'type_ojol',
        'nama_ojol',
        'plat_ojol',
        'waktu_dijemput',
        'confirm_pic_at',
        'confirm_satpam_at',
    ];


    public function siswa()
    {
        return $this->belongsTo(MasterSiswa::class, 'siswa_id');
    }


    public function pic()
    {
        return $this->belongsTo(User::class, 'pic_id');
    }
}
