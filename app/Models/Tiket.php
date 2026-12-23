<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\TopikPermasalahan;
use App\Services\AqrUrgencyMeasurementService;

class Tiket extends Model
{
    use AuditableModel;
    use SoftDeletes;
    protected $fillable = [
        'nisn',
        'no_tiket',
        'no_hp',
        'nama',
        'nama_orangtua',
        'email',
        'judul_kendala',
        'departemen',
        'masalah_dept',
        'lokasi_kendala',
        'detail_kendala',
        'status',
        'is_auto_forwarded',
        'auto_forwarded_by',
        'is_escalated_bps',
        'escalation_status',
        'filename',
        'pengirim',
        'admin_humas_id',
        'pic_id',
        'siswa_id',
        'kepuasan',
        'rating',
        'deskripsi_penilaian',
        'jenjang',
        'lokasi_sekolah',
        'option_id',
        'waktu_proses',
        'waktu_close',
        'ai_kategori',
        'ai_sub_kategori',
        'ai_prioritas',
        'ai_sentiment',
        'ai_ringkasan',
        'ai_analyzed_at'
    ];

    protected $casts = [
        'waktu_proses' => 'datetime',
        'waktu_close' => 'datetime',
        'rating' => 'integer',
        'ai_analyzed_at' => 'datetime',
        'is_auto_forwarded' => 'boolean',
        'is_escalated_bps' => 'boolean',
    ];

    public function first_pic(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_humas_id');
    }

    public function pic(): BelongsTo
    {
        return $this->belongsTo(User::class, 'pic_id');
    }

    public function siswa(): BelongsTo
    {
        return $this->belongsTo(MasterSiswa::class, 'siswa_id');
    }

    public function progres()
    {
        return $this->hasMany(ProgresTiket::class);
    }

    public function topikPermasalahan()
    {
        return $this->hasMany(TopikPermasalahan::class);
    }

    public function option()
    {
        return $this->belongsTo(AqrOption::class,'option_id');
    }

    public function watchers()
    {
        return $this->hasMany(TiketWatcher::class, 'tiket_id');
    }

    public function autoForwardedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'auto_forwarded_by');
    }

    public function escalations()
    {
        return $this->hasMany(TiketEscalation::class, 'tiket_id')->latest('id');
    }

    public function latestEscalation()
    {
        return $this->hasOne(TiketEscalation::class, 'tiket_id')->latestOfMany('id');
    }

    public function getAutoAssignedTU()
    {
        $tuMapping = [
            'Cinere' => ['AVI-0052', 'AVI-0085'], // Ahmad Kamal, Atih Rismawati
            'Jagakarsa' => ['AVI-0054', 'AVI-0291'], // Ahmad Nadir, Rosaulina
            'Pamulang' => ['AVI-0438', 'AVI-0184'] // Raden Windya, Eni Dwinanti
        ];

        if (isset($tuMapping[$this->lokasi_sekolah])) {
            return User::whereIn('employee_code', $tuMapping[$this->lokasi_sekolah])
                ->whereHas('roles', function ($q) {
                    $q->where('name', 'tu');
                })->first();
        }

        return null;
    }

    /**
     * Mengambil daftar user penerima notifikasi tiket baru sesuai jenis permasalahan
     * (Kepala Sekolah, Kepala TU, atau Psikolog berdasarkan unit & jenjang).
     *
     * @return \Illuminate\Support\Collection<int, User>
     */
    public function getProblemReceivers(): \Illuminate\Support\Collection
    {
        $receivers = collect();
        $option = $this->relationLoaded('option') ? $this->option : $this->option()->first();
        $kategoriPic = $option?->kategori_pic;

        // Ekstraksi unit dan jenjang dari lokasi_sekolah atau lokasi_kendala
        $unit = $this->lokasi_sekolah;
        $jenjang = $this->jenjang;

        if (empty($unit) && !empty($this->lokasi_kendala)) {
            $parts = explode(' ', trim($this->lokasi_kendala));
            $unit = end($parts);
            if (count($parts) > 1 && in_array(strtoupper($parts[0]), ['KB', 'TK', 'SD', 'SMP', 'SMA'])) {
                $jenjang = strtoupper($parts[0]);
            }
        }

        try {
            if ($kategoriPic === 'Kepala Sekolah') {
                $query = User::role('kepala-sekolah');
                if (!empty($unit)) {
                    $query->where('unit', $unit);
                }
                if (!empty($jenjang)) {
                    $jenjangQuery = (clone $query)->where('jenjang', $jenjang)->get();
                    if ($jenjangQuery->isNotEmpty()) {
                        $receivers = $receivers->merge($jenjangQuery);
                    } else {
                        $receivers = $receivers->merge($query->get());
                    }
                } else {
                    $receivers = $receivers->merge($query->get());
                }
            } elseif ($kategoriPic === 'Kepala TU' || $kategoriPic === 'Tata Usaha') {
                $query = User::whereHas('roles', function ($q) {
                    $q->whereIn('name', ['kepala-tata-usaha', 'tata-usaha']);
                });
                if (!empty($unit)) {
                    $query->where('unit', $unit);
                }
                $tuUsers = $query->get();
                if ($tuUsers->isNotEmpty()) {
                    $receivers = $receivers->merge($tuUsers);
                } else {
                    $autoTu = $this->getAutoAssignedTU();
                    if ($autoTu) {
                        $receivers->push($autoTu);
                    }
                }
            } elseif ($kategoriPic === 'Psikolog') {
                $query = User::whereHas('roles', function ($q) {
                    $q->whereIn('name', ['kepala-psikolog', 'psikolog']);
                });
                if (!empty($unit)) {
                    $query->where('unit', $unit);
                }
                if (!empty($jenjang)) {
                    $jenjangPsikolog = (clone $query)->where('jenjang', $jenjang)->get();
                    $receivers = $receivers->merge($jenjangPsikolog->isNotEmpty() ? $jenjangPsikolog : $query->get());
                } else {
                    $receivers = $receivers->merge($query->get());
                }
            }
        } catch (\Throwable $e) {
            // Abaikan jika role belum di-seed
        }

        // Sertakan juga PIC langsung jika tiket sudah memiliki pic_id
        if ($this->pic_id) {
            $pic = User::find($this->pic_id);
            if ($pic) {
                $receivers->push($pic);
            }
        }

        // Sertakan super-admin sebagai pengawas sistem jika role tersedia
        try {
            $superAdmins = User::role('super-admin')->get();
            $receivers = $receivers->merge($superAdmins);
        } catch (\Throwable $e) {
            // Abaikan jika role super-admin belum di-seed
        }

        return $receivers->filter()->unique('id');
    }



    protected static function boot()
    {
        parent::boot();

        static::creating(function ($tiket) {
            if (empty($tiket->no_tiket)) {
                $tiket->no_tiket = rand(100000, 999999);
                while (static::where('no_tiket', $tiket->no_tiket)->exists()) {
                    $tiket->no_tiket = (string) rand(100000, 999999);
                }
            }
        });

        $syncUrgency = function (self $tiket) {
            try {
                $previousOptionId = $tiket->getOriginal('option_id');
                app(AqrUrgencyMeasurementService::class)->syncAffectedByTicket(
                    $tiket,
                    $previousOptionId !== null ? (int) $previousOptionId : null
                );
            } catch (\Throwable $e) {
                // Jangan gagalkan penyimpanan tiket apabila sinkronisasi skor mengalami kendala skema awal
            }
        };

        static::saved($syncUrgency);
        static::deleted($syncUrgency);
        static::restored($syncUrgency);
    }
}
