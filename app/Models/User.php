<?php

namespace App\Models;

use App\Traits\AuditableModel;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Models\NewMigration\HrisEmployee;
use App\Models\NewMigration\NotificationPreference;
use App\Models\Wig;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use AuditableModel;
    use HasFactory, Notifiable,HasRoles;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'hris_employee_id',
        'hris_karyawan_id',
        'hris_pin',
        'kode_karyawan',
        'name',
        'email',
        'password',
        'username',
        'unit',
        'jenjang',
        'departemen',
        'dept_id',
        'no_hp',
        'jabatan',
        'st_kerja',
        'jenis_karyawan',
        'is_active',
        'is_hris_managed',
        'tgl_masuk',
        'tgl_keluar',
        'hris_unit_id',
        'hris_jabatan_id',
        'hris_posisi_id',
        'hris_updated_on',
        'last_hris_synced_at',
        'kelas',
        'sub_kelas',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'unit' => 'string',
            'jenjang' => 'string',
            'is_active' => 'boolean',
            'is_hris_managed' => 'boolean',
            'tgl_masuk' => 'date',
            'tgl_keluar' => 'date',
            'hris_updated_on' => 'datetime',
            'last_hris_synced_at' => 'datetime',
        ];
    }

    public function hrisEmployee(): BelongsTo
    {
        return $this->belongsTo(HrisEmployee::class, 'hris_employee_id');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeHrisManaged(Builder $query): Builder
    {
        return $query->where('is_hris_managed', true);
    }


    public function wigs()
    {
        return $this->hasMany(Wig::class);
    }

    public function tiket()
    {
        return $this->hasMany(Tiket::class);
    }

    public function aw_activities()
    {
        return $this->hasMany(AwActivity::class);
    }

    public function notificationPreferences(): HasMany
    {
        return $this->hasMany(NotificationPreference::class);
    }

    /**
     * Memeriksa apakah user mengaktifkan kanal notifikasi tertentu pada suatu kategori.
     */
    public function prefersNotificationChannel(string $category, string $channel): bool
    {
        $column = match ($channel) {
            'database' => 'channel_database',
            'mail' => 'channel_mail',
            default => null,
        };

        if ($column === null) {
            return false;
        }

        try {
            $preference = $this->relationLoaded('notificationPreferences')
                ? $this->notificationPreferences->firstWhere('category', $category)
                : $this->notificationPreferences()->where('category', $category)->first();

            return $preference ? (bool) $preference->{$column} : true;
        } catch (\Throwable $e) {
            // Fallback aman jika tabel notification_preferences belum terbuat (mis. saat migrasi/seeding awal)
            return true;
        }
    }

    /**
     * Mengembalikan peta preferensi lengkap untuk seluruh kategori notifikasi.
     *
     * @return array<int, array{category: string, label: string, description: string, channel_database: bool, channel_mail: bool}>
     */
    public function getNotificationPreferencesMap(): array
    {
        try {
            $existing = $this->notificationPreferences()->get()->keyBy('category');
        } catch (\Throwable $e) {
            $existing = collect();
        }
        $result = [];

        foreach (NotificationPreference::CATEGORIES as $category => $meta) {
            $pref = $existing->get($category);
            $result[] = [
                'category' => $category,
                'label' => $meta['label'],
                'description' => $meta['description'],
                'channel_database' => $pref ? (bool) $pref->channel_database : true,
                'channel_mail' => $pref ? (bool) $pref->channel_mail : true,
            ];
        }

        return $result;
    }

    /**
     * Memeriksa apakah pengguna adalah Kepala Departemen GA / Procurement
     * yang membawahi seluruh Kepala Tata Usaha lintas unit.
     */
    public function isKadeptGa(): bool
    {
        if (!$this->hasRole('kadept')) {
            return false;
        }

        $jabatan = mb_strtolower((string) $this->jabatan);

        return str_contains($jabatan, 'general affair') || str_contains($jabatan, 'procurement');
    }
}
