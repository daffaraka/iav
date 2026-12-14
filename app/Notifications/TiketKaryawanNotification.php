<?php

namespace App\Notifications;

use App\Models\NewMigration\NotificationPreference;
use App\Models\TiketKaryawan;

class TiketKaryawanNotification extends BaseAppNotification
{
    public function __construct(
        public TiketKaryawan $tiket,
        public string $pesan,
        public string $tipe // 'new', 'disposisi', 'progress', 'completed'
    ) {}

    protected function category(): string
    {
        return NotificationPreference::CATEGORY_TIKET_KARYAWAN;
    }

    protected function notificationTitle(): string
    {
        return match ($this->tipe) {
            'new' => 'Tiket Karyawan Baru: ' . $this->tiket->no_tiket,
            'disposisi' => 'Penugasan Tiket Karyawan: ' . $this->tiket->no_tiket,
            'progress' => 'Update Progres Tiket: ' . $this->tiket->no_tiket,
            'completed' => 'Tiket Karyawan Selesai: ' . $this->tiket->no_tiket,
            default => 'Update Tiket Karyawan: ' . $this->tiket->no_tiket,
        };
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
        return '/dashboard/aqr/tiket-karyawan/' . $this->tiket->id;
    }

    protected function actionLabel(): string
    {
        return 'Buka Tiket Karyawan';
    }

    protected function mailDetails(): array
    {
        return array_filter([
            'No. Tiket' => $this->tiket->no_tiket,
            'Judul Kendala' => $this->tiket->judul_kendala,
            'Departemen' => $this->tiket->departemen,
            'Lokasi' => $this->tiket->lokasi_kendala,
            'Status' => $this->tiket->status,
        ]);
    }

    protected function extraData(): array
    {
        return [
            'tiket_karyawan_id' => $this->tiket->id,
            'no_tiket' => $this->tiket->no_tiket,
        ];
    }
}
