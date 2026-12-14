<?php

namespace App\Notifications;

use App\Models\NewMigration\NotificationPreference;
use App\Models\NewMigration\Task;

class TaskNotification extends BaseAppNotification
{
    public function __construct(
        public Task $task,
        public string $pesan,
        public string $tipe, // 'assigned', 'collaborator', 'status_changed', 'comment', 'reminder'
        public ?string $actorName = null
    ) {}

    protected function category(): string
    {
        return NotificationPreference::CATEGORY_KANBAN_TASK;
    }

    protected function notificationTitle(): string
    {
        return match ($this->tipe) {
            'assigned' => 'Penugasan Task Baru',
            'collaborator' => 'Ditambahkan sebagai Kolaborator Task',
            'status_changed' => 'Status Task Diperbarui',
            'comment' => 'Komentar Baru pada Task',
            'reminder' => 'Pengingat Tenggat Waktu Task',
            default => 'Pembaruan Task',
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
        return '/kanban/board/' . $this->task->board_id . '?task=' . $this->task->id;
    }

    protected function actionLabel(): string
    {
        return 'Buka Board Task';
    }

    protected function mailDetails(): array
    {
        $statusLabel = match ($this->task->column_id) {
            'new' => 'To Do / Baru',
            'progress' => 'Sedang Dikerjakan',
            'done' => 'Selesai',
            default => ucfirst((string) $this->task->column_id),
        };

        return array_filter([
            'Judul Task' => $this->task->title,
            'Prioritas' => strtoupper((string) ($this->task->priority ?? 'low')),
            'Status' => $statusLabel,
            'Tenggat Waktu' => $this->task->due_date ? $this->task->due_date->format('d M Y') : null,
            'Oleh' => $this->actorName,
        ]);
    }

    protected function extraData(): array
    {
        return [
            'task_id' => $this->task->id,
            'board_id' => $this->task->board_id,
        ];
    }
}
