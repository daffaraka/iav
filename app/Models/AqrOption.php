<?php

namespace App\Models;

use App\Traits\AuditableModel;

use App\Services\AqrUrgencyMeasurementService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AqrOption extends Model
{
    use AuditableModel;
    public const JENJANG_SD_SMA = ['SD', 'SMP', 'SMA'];

    /**
     * Skala 5 Level Urgensi berbasis rentang skor Machine Learning [-1.00, +1.00].
     */
    public const URGENCY_LEVELS = [
        [
            'level' => 1,
            'code' => 'LEVEL_1',
            'label' => 'Level 1 - Rendah',
            'short' => 'Rendah',
            'min' => -1.00,
            'max' => -0.45,
            'sla' => '3 - 5 Hari Kerja',
            'description' => 'Permintaan informasi rutin atau administrasi terjadwal tanpa gangguan kegiatan belajar.',
        ],
        [
            'level' => 2,
            'code' => 'LEVEL_2',
            'label' => 'Level 2 - Minor',
            'short' => 'Minor',
            'min' => -0.45,
            'max' => 0.00,
            'sla' => '2 - 3 Hari Kerja',
            'description' => 'Keluhan layanan pendukung ringan yang masih terkendali dan terjadwal.',
        ],
        [
            'level' => 3,
            'code' => 'LEVEL_3',
            'label' => 'Level 3 - Sedang',
            'short' => 'Sedang',
            'min' => 0.00,
            'max' => 0.40,
            'sla' => '1 x 24 Jam',
            'description' => 'Kendala operasional atau komunikasi sekolah yang memerlukan perhatian aktif PIC.',
        ],
        [
            'level' => 4,
            'code' => 'LEVEL_4',
            'label' => 'Level 4 - Tinggi',
            'short' => 'Tinggi',
            'min' => 0.40,
            'max' => 0.72,
            'sla' => '< 4 Jam',
            'description' => 'Mengganggu kelancaran KBM, fasilitas utama, ketertiban, atau kenyamanan siswa SD-SMA.',
        ],
        [
            'level' => 5,
            'code' => 'LEVEL_5',
            'label' => 'Level 5 - Kritis',
            'short' => 'Kritis',
            'min' => 0.72,
            'max' => 1.00,
            'sla' => '< 1 Jam (Intervensi Segera)',
            'description' => 'Menyangkut keselamatan fisik/psikologis siswa, perundungan, keamanan, atau utilitas vital.',
        ],
    ];

    protected $fillable = [
        'nama_option',
        'kategori_pic',
        'departement_id',
        'is_aktif',
        'base_urgency_weight',
        'urgency_score',
        'urgency_level',
        'jenjang_fokus',
        'last_measured_at',
    ];

    protected $casts = [
        'is_aktif' => 'boolean',
        'base_urgency_weight' => 'float',
        'urgency_score' => 'float',
        'last_measured_at' => 'datetime',
    ];

    public function departement(): BelongsTo
    {
        return $this->belongsTo(Departement::class, 'departement_id');
    }

    public function tikets(): HasMany
    {
        return $this->hasMany(Tiket::class, 'option_id');
    }

    public function topikPermasalahans(): HasMany
    {
        return $this->hasMany(TopikPermasalahan::class, 'aqr_option_id');
    }

    public function scopeActive($query)
    {
        return $query->where('is_aktif', true);
    }

    /**
     * Memastikan skor urgensi selalu berada dalam domain ML [-1.0000, +1.0000].
     */
    public static function clampScore(float $score): float
    {
        if (is_nan($score) || is_infinite($score)) {
            return 0.0;
        }

        return round(max(-1.0, min(1.0, $score)), 4);
    }

    /**
     * Memetakan skor kontinu [-1, +1] ke skala diskrit Level 1 s/d Level 5.
     */
    public static function resolveUrgencyScale(float $score): array
    {
        $clamped = self::clampScore($score);

        foreach (self::URGENCY_LEVELS as $index => $scale) {
            $isLast = $index === count(self::URGENCY_LEVELS) - 1;
            if ($isLast ? ($clamped >= $scale['min'] && $clamped <= $scale['max']) : ($clamped >= $scale['min'] && $clamped < $scale['max'])) {
                return $scale;
            }
        }

        return self::URGENCY_LEVELS[2];
    }

    /**
     * Menentukan prior bobot dasar domain [-1, +1] berdasarkan karakteristik opsi masalah sekolah.
     */
    public static function inferDefaultBaseWeight(string $namaOption, string $kategoriPic = ''): float
    {
        $name = mb_strtolower(trim($namaOption));
        $pic = mb_strtolower(trim($kategoriPic));

        if ($pic === 'psikolog' || str_contains($name, 'bullying') || str_contains($name, 'perundungan') || str_contains($name, 'kekerasan') || str_contains($name, 'pelecehan')) {
            return 0.94;
        }

        if (str_contains($name, 'keamanan') || str_contains($name, 'keselamatan') || str_contains($name, 'keselematan')) {
            return 0.82;
        }

        if (str_contains($name, 'air & listrik') || str_contains($name, 'air dan listrik') || str_contains($name, 'uks') || str_contains($name, 'kerusakan fasilitas')) {
            return 0.58;
        }

        if (str_contains($name, 'belajar mengajar') || str_contains($name, 'internet') || str_contains($name, 'wifi') || str_contains($name, 'antar jemput') || str_contains($name, 'supir')) {
            return 0.42;
        }

        if (str_contains($name, 'karakter') || str_contains($name, 'kedisiplinan') || str_contains($name, 'ketertiban') || str_contains($name, 'sikap') || str_contains($name, 'kantin')) {
            return 0.24;
        }

        if (str_contains($name, 'komunikasi') || str_contains($name, 'perpustakaan') || str_contains($name, 'laboratorium') || str_contains($name, 'saran dan prasarana') || str_contains($name, 'kebersihan')) {
            return 0.08;
        }

        if (str_contains($name, 'koreksi tagihan') || str_contains($name, 'tunggakan') || str_contains($name, 'refund') || str_contains($name, 'cicilan') || str_contains($name, 'keringanan')) {
            return -0.22;
        }

        if (str_contains($name, 'informasi') || str_contains($name, 'konfirmasi pembayaran') || str_contains($name, 'bukti pembayaran') || str_contains($name, 'kwitansi')) {
            return -0.72;
        }

        if (str_contains($name, 'seragam') || str_contains($name, 'buku sekolah') || str_contains($name, 'parkir') || str_contains($name, 'kegiatan sekolah') || str_contains($name, 'keuangan dan administrasi')) {
            return -0.38;
        }

        return match ($pic) {
            'kepala sekolah' => 0.25,
            'sarpras', 'it' => 0.30,
            default => -0.10,
        };
    }

    /**
     * Menghitung pengukuran urgensi ML [-1, +1] untuk opsi ini berdasarkan turunan data tiket AQR.
     */
    public function measureUrgency(array $jenjangFilter = self::JENJANG_SD_SMA): array
    {
        return app(AqrUrgencyMeasurementService::class)->measureOption($this, $jenjangFilter);
    }

    /**
     * Menghitung dan menyimpan skor urgensi terbaru ke baris AqrOption ini.
     */
    public function syncUrgencyScore(): array
    {
        return app(AqrUrgencyMeasurementService::class)->syncOption($this);
    }

    protected static function booted(): void
    {
        static::creating(function (self $option) {
            $attrs = $option->getAttributes();
            $hasExplicitWeight = array_key_exists('base_urgency_weight', $attrs) && $attrs['base_urgency_weight'] !== null;

            $baseWeight = $hasExplicitWeight
                ? self::clampScore((float) $attrs['base_urgency_weight'])
                : self::inferDefaultBaseWeight((string) ($option->nama_option ?? ''), (string) ($option->kategori_pic ?? ''));

            $option->base_urgency_weight = $baseWeight;

            if (!array_key_exists('urgency_score', $attrs) || $attrs['urgency_score'] === null) {
                $option->urgency_score = $baseWeight;
            } else {
                $option->urgency_score = self::clampScore((float) $attrs['urgency_score']);
            }

            if (empty($attrs['urgency_level'])) {
                $option->urgency_level = self::resolveUrgencyScale((float) $option->urgency_score)['label'];
            }

            if (empty($attrs['jenjang_fokus'])) {
                $option->jenjang_fokus = 'SD,SMP,SMA';
            }

            if (!array_key_exists('last_measured_at', $attrs) || $attrs['last_measured_at'] === null) {
                $option->last_measured_at = now();
            }
        });
    }
}
