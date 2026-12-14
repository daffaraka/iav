<?php

namespace App\Console\Commands;

use App\Models\NewMigration\Task;
use App\Notifications\TaskNotification;
use App\Services\NotificationDispatcher;
use Carbon\Carbon;
use Illuminate\Console\Command;

class SendTaskDueReminders extends Command
{
    protected $signature = 'notifications:task-due-reminders';

    protected $description = 'Mengirim pengingat notifikasi email & in-app untuk task aktif yang jatuh tempo hari ini atau besok';

    public function handle(NotificationDispatcher $dispatcher): int
    {
        $today = Carbon::today()->format('Y-m-d');
        $tomorrow = Carbon::tomorrow()->format('Y-m-d');

        $tasks = Task::with(['pic', 'collaborators'])
            ->where('column_id', '!=', 'done')
            ->whereNotNull('due_date')
            ->whereIn('due_date', [$today, $tomorrow])
            ->get();

        $sentCount = 0;

        foreach ($tasks as $task) {
            $isToday = $task->due_date?->format('Y-m-d') === $today;
            $pesan = $isToday
                ? 'Task "' . $task->title . '" jatuh tempo hari ini.'
                : 'Pengingat: Task "' . $task->title . '" jatuh tempo besok (' . $task->due_date?->format('d M Y') . ').';

            $recipients = collect([$task->pic])->merge($task->collaborators)->filter();
            if ($recipients->isEmpty()) {
                continue;
            }

            $dispatcher->sendToUsers(
                $recipients,
                new TaskNotification($task, $pesan, 'reminder')
            );

            $sentCount++;
        }

        $this->info("Pengingat tenggat waktu dikirim untuk {$sentCount} task.");

        return self::SUCCESS;
    }
}
