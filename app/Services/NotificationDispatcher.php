<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;

class NotificationDispatcher
{
    /**
     * Mengirim notifikasi ke sekumpulan penerima tanpa duplikasi dan mengecualikan aktor.
     *
     * @param  iterable<int, User|null>  $recipients
     */
    public function sendToUsers(iterable $recipients, Notification $notification, ?int $excludeUserId = null): void
    {
        $uniqueUsers = Collection::make($recipients)
            ->filter(fn ($user) => $user instanceof User)
            ->unique('id')
            ->reject(fn (User $user) => $excludeUserId !== null && (int) $user->id === (int) $excludeUserId);

        foreach ($uniqueUsers as $user) {
            $user->notify(clone $notification);
        }
    }

    /**
     * Mengirim notifikasi ke satu user dengan opsi pengecualian aktor.
     */
    public function sendToUser(?User $recipient, Notification $notification, ?int $excludeUserId = null): void
    {
        if (!$recipient instanceof User) {
            return;
        }

        if ($excludeUserId !== null && (int) $recipient->id === (int) $excludeUserId) {
            return;
        }

        $recipient->notify($notification);
    }
}
