<?php

namespace App\Models\NewMigration;

use App\Traits\AuditableModel;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationPreference extends Model
{
    use AuditableModel;
    public const CATEGORY_AQR_TIKET = 'aqr_tiket';
    public const CATEGORY_TIKET_KARYAWAN = 'tiket_karyawan';
    public const CATEGORY_KANBAN_TASK = 'kanban_task';
    public const CATEGORY_MEETING = 'meeting';

    /**
     * Metadata kategori notifikasi standar untuk UI & validasi.
     *
     * @var array<string, array{label: string, description: string}>
     */
    public const CATEGORIES = [
        self::CATEGORY_AQR_TIKET => [
            'label' => 'AQR Helpdesk (Tiket)',
            'description' => 'Tiket baru masuk, disposisi PIC, penerusan tiket, dan tanggapan progres.',
        ],
        self::CATEGORY_TIKET_KARYAWAN => [
            'label' => 'Tiket Karyawan',
            'description' => 'Tiket internal karyawan baru, penugasan PIC, dan perubahan status.',
        ],
        self::CATEGORY_KANBAN_TASK => [
            'label' => 'Kanban Task & Kolaborasi',
            'description' => 'Penugasan task, perubahan status, komentar baru, dan pengingat deadline.',
        ],
        self::CATEGORY_MEETING => [
            'label' => 'Jadwal Meeting',
            'description' => 'Undangan dan pembaruan jadwal meeting internal.',
        ],
    ];

    protected $table = 'notification_preferences';

    protected $fillable = [
        'user_id',
        'category',
        'channel_database',
        'channel_mail',
    ];

    protected function casts(): array
    {
        return [
            'channel_database' => 'boolean',
            'channel_mail' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Daftar key kategori yang valid.
     *
     * @return array<int, string>
     */
    public static function validCategories(): array
    {
        return array_keys(self::CATEGORIES);
    }
}
