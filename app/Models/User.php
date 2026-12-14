<?php

namespace App\Models;

use App\Traits\AuditableModel;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Models\NewMigration\NotificationPreference;
use App\Models\Wig;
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
        'kode_karyawan',
        'name',
        'email',
        'password',
        'username',
        'nip',
        'unit',
        'jenjang',
        'departemen',
        'dept_id',
        'no_hp',
        'jabatan',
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
        ];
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
}
