<?php

namespace App\Notifications;

use App\Models\NewMigration\NotificationPreference;
use App\Models\Tiket;
use Illuminate\Support\Str;

class TiketNotification extends BaseAppNotification
{
    public function __construct(
        public Tiket $tiket,
        public string $pesan,
        public string $tipe // 'new', 'disposisi', 'respon', 'proses', 'selesai'
    ) {}

    protected function category(): string
    {
        return NotificationPreference::CATEGORY_AQR_TIKET;
    }

    protected function notificationTitle(): string
    {
        return match ($this->tipe) {
            'new' => 'Tiket Baru : ' . $this->tiket->no_tiket,
            'disposisi' => 'Disposisi Tiket: ' . $this->tiket->no_tiket,
            'respon' => 'Respon Baru pada Tiket ' . $this->tiket->no_tiket,
            'proses' => 'Tiket Sedang Diproses: ' . $this->tiket->no_tiket,
            'selesai' => 'Tiket Selesai: ' . $this->tiket->no_tiket,
            default => 'Update Tiket: ' . $this->tiket->no_tiket,
        };
    }

    protected function notificationMessage(): string
    {
        if ($this->tipe === 'new' && !empty($this->tiket->judul_kendala)) {
            return Str::limit(trim((string) $this->tiket->judul_kendala), 100, '...');
        }

        return $this->pesan;
    }

    protected function notificationType(): string
    {
        return $this->tipe;
    }

    protected function actionUrl(): string
    {
        return '/dashboard/aqr/tiket/' . $this->tiket->id . '/edit';
    }

    protected function actionLabel(): string
    {
        return 'Lihat Detail Tiket';
    }

    protected function mailDetails(): array
    {
        $option = $this->tiket->relationLoaded('option')
            ? $this->tiket->option
            : $this->tiket->option()->first();

        $unitLokasi = trim(implode(' ', array_filter([
            $this->tiket->jenjang,
            $this->tiket->lokasi_sekolah,
        ])));

        return array_filter([
            'No. Tiket' => $this->tiket->no_tiket,
            'Judul Kendala' => $this->tiket->judul_kendala,
            'Jenis Masalah' => $this->tiket->masalah_dept ?: $option?->nama_option,
            'Ditujukan Ke' => $option?->kategori_pic,
            'Pelapor' => $this->tiket->nama,
            'Unit / Lokasi' => $unitLokasi !== '' ? $unitLokasi : ($this->tiket->lokasi_kendala ?: null),
            'Status' => $this->tiket->status,
        ]);
    }

    /**
     * Mempertahankan kunci payload lama agar kompatibel dengan data notifikasi sebelumnya.
     */
    protected function extraData(): array
    {
        return [
            'tiket_id' => $this->tiket->id,
            'no_tiket' => $this->tiket->no_tiket,
            'judul' => $this->tiket->judul_kendala,
            'pesan' => $this->pesan,
            'tipe' => $this->tipe,
        ];
    }
}
