<?php

namespace App\Notifications;

use App\Models\NewMigration\NotificationPreference;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

abstract class BaseAppNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /**
     * Jeda ulang otomatis saat SMTP terkena rate-limit sementara.
     *
     * @return array<int, int>
     */
    public function backoff(): array
    {
        return [5, 15, 30];
    }

    abstract protected function category(): string;

    abstract protected function notificationTitle(): string;

    abstract protected function notificationMessage(): string;

    abstract protected function notificationType(): string;

    abstract protected function actionUrl(): string;

    protected function actionLabel(): string
    {
        return 'Lihat Detail';
    }

    /**
     * Metadata tambahan untuk tabel ringkasan email & payload JSON.
     *
     * @return array<string, string>
     */
    protected function mailDetails(): array
    {
        return [];
    }

    /**
     * Payload tambahan khusus modul yang disimpan di kolom data.
     *
     * @return array<string, mixed>
     */
    protected function extraData(): array
    {
        return [];
    }

    /**
     * Menentukan kanal pengiriman berdasarkan preferensi user.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        $channels = [];
        $category = $this->category();

        $wantsDatabase = method_exists($notifiable, 'prefersNotificationChannel')
            ? $notifiable->prefersNotificationChannel($category, 'database')
            : true;

        $wantsMail = method_exists($notifiable, 'prefersNotificationChannel')
            ? $notifiable->prefersNotificationChannel($category, 'mail')
            : true;

        if ($wantsDatabase) {
            $channels[] = 'database';
        }

        if ($wantsMail && !empty($notifiable->email)) {
            $channels[] = 'mail';
        }

        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $categoryMeta = NotificationPreference::CATEGORIES[$this->category()] ?? null;
        $categoryLabel = $categoryMeta['label'] ?? 'Portal IAV';
        $subjectLine = '[' . $categoryLabel . '] ' . $this->notificationTitle();

        return (new MailMessage)
            ->subject($subjectLine)
            ->view('mail.app-notification', [
                'subjectLine' => $subjectLine,
                'categoryLabel' => $categoryLabel,
                'recipientName' => $notifiable->name ?? 'Rekan',
                'title' => $this->notificationTitle(),
                'messageBody' => $this->notificationMessage(),
                'details' => $this->mailDetails(),
                'actionUrl' => url($this->actionUrl()),
                'actionText' => $this->actionLabel(),
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return array_merge([
            'category' => $this->category(),
            'title' => $this->notificationTitle(),
            'message' => $this->notificationMessage(),
            'type' => $this->notificationType(),
            'url' => $this->actionUrl(),
            'action_label' => $this->actionLabel(),
            'meta' => $this->mailDetails(),
        ], $this->extraData());
    }
}
