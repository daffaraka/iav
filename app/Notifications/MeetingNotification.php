<?php

namespace App\Notifications;

use App\Models\Meeting;
use App\Models\NewMigration\NotificationPreference;

class MeetingNotification extends BaseAppNotification
{
    public function __construct(
        public Meeting $meeting,
        public string $pesan,
        public string $tipe = 'new' // 'new', 'updated'
    ) {}

    protected function category(): string
    {
        return NotificationPreference::CATEGORY_MEETING;
    }

    protected function notificationTitle(): string
    {
        return $this->tipe === 'updated'
            ? 'Jadwal Meeting Diperbarui'
            : 'Jadwal Meeting Baru';
    }

    protected function notificationMessage(): string
    {
        return $this->pesan;
    }

    protected function notificationType(): string
    {
        return $this->tipe;
    }

    protected function actionUrl(): string
    {
        return '/kanban/meeting/' . $this->meeting->id;
    }

    protected function actionLabel(): string
    {
        return 'Lihat Detail Meeting';
    }

    protected function mailDetails(): array
    {
        return array_filter([
            'Agenda Meeting' => $this->meeting->meeting_name,
            'Tanggal' => $this->meeting->meeting_date_start?->format('d M Y'),
            'Deskripsi' => $this->meeting->meeting_description,
        ]);
    }

    protected function extraData(): array
    {
        return [
            'meeting_id' => $this->meeting->id,
        ];
    }
}
