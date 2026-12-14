<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class MasterSiswa extends Model
{
    use AuditableModel;
    use HasFactory, SoftDeletes;
    protected $fillable = [
        'nisn',
        'nis',
        'nama',
        'nama_orang_tua',
        'nama_ayah',
        'nama_ibu',
        'nik',
        'tempat_lahir',
        'tanggal_lahir',
        'jenis_kelamin',
        'agama',
        'alamat',
        'no_hp',
        'email',
        'tahun_ajaran',
        'jenjang',
        'kelas',
        'sub_kelas',
        'angkatan',
        'jurusan',
        'status',
        'foto',
        'asal_sekolah',
        'sekolah_id',
    ];


    public function sekolah()
    {
        return $this->belongsTo(Sekolah::class);
    }

    public function penjemputan()
    {
        return $this->hasMany(PenjemputanHarian::class, 'master_siswa_id');
    }
}
