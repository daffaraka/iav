<?php

namespace App\Models\NewMigration;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class HrisEmployee extends Model
{
    protected $table = 'hris_employees';

    protected $fillable = [
        'karyawan_id',
        'pin',
        'nik',
        'nik_normalized',
        'nama',
        'nama_panggilan',
        'email',
        'hp',
        'telp',
        'jk',
        'agama',
        'st_kerja',
        'st_pegawai',
        'jenis_karyawan',
        'tgl_masuk',
        'tgl_keluar',
        'tgl_mulai_kontrak',
        'tgl_selesai_kontrak',
        'company_id',
        'company',
        'unit_id',
        'unit',
        'jabatan_id',
        'jabatan',
        'struktur_id',
        'struktur',
        'posisi_id',
        'posisi',
        'completed',
        'is_active',
        'hris_updated_on',
        'payload_hash',
        'last_synced_at',
    ];

    protected function casts(): array
    {
        return [
            'karyawan_id' => 'integer',
            'pin' => 'integer',
            'company_id' => 'integer',
            'unit_id' => 'integer',
            'jabatan_id' => 'integer',
            'struktur_id' => 'integer',
            'posisi_id' => 'integer',
            'completed' => 'boolean',
            'is_active' => 'boolean',
            'tgl_masuk' => 'date',
            'tgl_keluar' => 'date',
            'tgl_mulai_kontrak' => 'date',
            'tgl_selesai_kontrak' => 'date',
            'hris_updated_on' => 'datetime',
            'last_synced_at' => 'datetime',
        ];
    }

    public function user(): HasOne
    {
        return $this->hasOne(User::class, 'hris_employee_id');
    }

    public function scopeAktif(Builder $query): Builder
    {
        return $query->where('st_kerja', 'AKTIF');
    }

    /**
     * Memfilter data uji / dummy agar tidak masuk ke antrean provisioning akun IAV.
     */
    public function scopeEligibleForProvisioning(Builder $query): Builder
    {
        return $query->where('st_kerja', 'AKTIF')
            ->where(function (Builder $q) {
                $q->where('company_id', '>', 0)
                    ->orWhere(function (Builder $nested) {
                        $nested->whereNotNull('nik')->where('nik', '!=', '');
                    });
            });
    }

    public static function normalizeNik(?string $nik): ?string
    {
        if ($nik === null) {
            return null;
        }

        $normalized = preg_replace('/[\s\-]+/', '', strtoupper(trim($nik)));

        return $normalized !== '' ? $normalized : null;
    }
}
