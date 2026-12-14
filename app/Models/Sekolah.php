<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;

class Sekolah extends Model
{
    use AuditableModel;
    protected $fillable = [
        'nama_sekolah',
        'alamat',
        'unit',
        'jenjang',
    ];

    public function siswas()
    {
        return $this->hasMany(MasterSiswa::class);
    }
}
