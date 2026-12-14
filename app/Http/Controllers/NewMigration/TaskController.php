<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\NewMigration\Board;
use App\Models\NewMigration\Task;
use App\Models\User;
use App\Notifications\TaskNotification;
use App\Services\NotificationDispatcher;
use App\Support\DepartmentVisibility;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class TaskController extends Controller
{
    private function canModifyTask(Task $task): bool
    {
        $user = Auth::user();
        if (!$user) {
            return false;
        }

        if (DepartmentVisibility::isFullAccess($user)) {
            return true;
        }

        if ((int) $task->pic_id === (int) $user->id) {
            return true;
        }

        return $task->collaborators()->where('users.id', $user->id)->exists();
    }

    public function store(Request $request)
    {
        $user = Auth::user();

        $validated = $request->validate([
            'board_id' => 'required|exists:boards,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'priority' => 'nullable|in:low,medium,high',
            'column_id' => 'nullable|in:new,progress,done',
            'pic_id' => 'nullable|exists:users,id',
            'request_date' => 'nullable|date',
            'due_date' => 'nullable|date',
            'document_link' => 'nullable|string|max:1000',
            'recurrence' => 'nullable|in:daily,weekly,monthly',
            'attachment' => 'nullable|file|mimes:jpg,jpeg,png,doc,docx,xls,xlsx,ppt,pptx,pdf|max:10240',
            'collaborator_ids' => 'nullable|array',
            'collaborator_ids.*' => 'exists:users,id',
            'label_ids' => 'nullable|array',
            'label_ids.*' => 'exists:master_labels,id',
        ]);

        $board = Board::findOrFail($validated['board_id']);
        $columnId = $validated['column_id'] ?? 'new';
        $priority = $validated['priority'] ?? 'low';

        $attachmentPath = null;
        if ($request->hasFile('attachment')) {
            $attachmentPath = $request->file('attachment')->store('attachments', 'public');
        }

        $createdTask = DB::transaction(function () use ($validated, $board, $user, $columnId, $priority, $attachmentPath) {
            $maxPosition = Task::where('board_id', $board->id)
                ->where('column_id', $columnId)
                ->lockForUpdate()
                ->max('position');

            $task = Task::create([
                'board_id' => $board->id,
                'title' => $validated['title'],
                'description' => $validated['description'] ?? '',
                'document_link' => $validated['document_link'] ?? null,
                'attachment' => $attachmentPath,
                'pic_id' => $validated['pic_id'] ?? $user->id,
                'departement_id' => $board->departement_id ?? $user->dept_id,
                'request_date' => $validated['request_date'] ?? now()->format('Y-m-d'),
                'due_date' => $validated['due_date'] ?? null,
                'priority' => $priority,
                'column_id' => $columnId,
                'position' => ($maxPosition ?? -1) + 1,
                'recurrence' => $validated['recurrence'] ?? null,
                'recurrence_statuses' => !empty($validated['recurrence']) ? [] : null,
                'new_date' => $columnId === 'new' ? now() : null,
                'proses_date' => $columnId === 'progress' ? now() : null,
                'end_date' => $columnId === 'done' ? now() : null,
            ]);

            if (!empty($validated['collaborator_ids'])) {
                $task->collaborators()->sync($validated['collaborator_ids']);
            }

            if (!empty($validated['label_ids'])) {
                $task->masterLabels()->sync($validated['label_ids']);
            }

            $task->histories()->create([
                'user_id' => $user->id,
                'action' => 'new',
            ]);

            return $task;
        });

        $dispatcher = app(NotificationDispatcher::class);
        $createdTask->load(['pic', 'collaborators']);

        if ($createdTask->pic) {
            $dispatcher->sendToUser(
                $createdTask->pic,
                new TaskNotification($createdTask, 'Anda ditugaskan sebagai PIC pada task "' . $createdTask->title . '".', 'assigned', $user->name),
                $user->id
            );
        }

        if ($createdTask->collaborators->isNotEmpty()) {
            $dispatcher->sendToUsers(
                $createdTask->collaborators->reject(fn (User $collab) => (int) $collab->id === (int) $createdTask->pic_id),
                new TaskNotification($createdTask, 'Anda ditambahkan sebagai kolaborator pada task "' . $createdTask->title . '".', 'collaborator', $user->name),
                $user->id
            );
        }

        return back()->with('success', 'Task berhasil dibuat.');
    }

    public function update(Request $request, int $id)
    {
        $task = Task::findOrFail($id);

        if (!$this->canModifyTask($task)) {
            return back()->withErrors(['authorization' => 'Anda tidak memiliki izin mengubah task ini.']);
        }

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'priority' => 'sometimes|in:low,medium,high',
            'column_id' => 'sometimes|in:new,progress,done',
            'pic_id' => 'nullable|exists:users,id',
            'request_date' => 'nullable|date',
            'due_date' => 'nullable|date',
            'document_link' => 'nullable|string|max:1000',
            'recurrence' => 'nullable|in:daily,weekly,monthly',
            'attachment' => 'nullable|file|mimes:jpg,jpeg,png,doc,docx,xls,xlsx,ppt,pptx,pdf|max:10240',
            'collaborator_ids' => 'nullable|array',
            'collaborator_ids.*' => 'exists:users,id',
            'label_ids' => 'nullable|array',
            'label_ids.*' => 'exists:master_labels,id',
        ]);

        $updateData = [];
        foreach (['title', 'description', 'priority', 'pic_id', 'request_date', 'due_date', 'document_link', 'recurrence'] as $field) {
            if (array_key_exists($field, $validated)) {
                $updateData[$field] = $validated[$field];
            }
        }

        if ($request->hasFile('attachment')) {
            if ($task->attachment) {
                Storage::disk('public')->delete($task->attachment);
            }
            $updateData['attachment'] = $request->file('attachment')->store('attachments', 'public');
        }

        $oldPicId = $task->pic_id;
        $oldColumnId = $task->column_id;
        $oldCollaboratorIds = $task->collaborators()->pluck('users.id')->map(fn ($uid) => (int) $uid)->all();

        $isCompleted = false;
        if (isset($validated['column_id']) && $validated['column_id'] !== $task->column_id) {
            $updateData['column_id'] = $validated['column_id'];
            if ($validated['column_id'] === 'new') {
                $updateData['new_date'] = now();
            } elseif ($validated['column_id'] === 'progress') {
                $updateData['proses_date'] = now();
            } elseif ($validated['column_id'] === 'done') {
                $updateData['end_date'] = now();
                $isCompleted = true;
            }
        }

        DB::transaction(function () use ($task, $updateData, $validated, $request, $isCompleted) {
            if (!empty($updateData)) {
                $task->update($updateData);
            }

            if ($request->has('collaborator_ids')) {
                $task->collaborators()->sync($validated['collaborator_ids'] ?? []);
            }

            if ($request->has('label_ids')) {
                $task->masterLabels()->sync($validated['label_ids'] ?? []);
            }

            $task->histories()->create([
                'user_id' => Auth::id(),
                'action' => $isCompleted ? 'selesai' : 'update',
            ]);
        });

        $task->refresh()->load(['pic', 'collaborators']);
        $actor = Auth::user();
        $dispatcher = app(NotificationDispatcher::class);

        if ($task->pic_id && (int) $task->pic_id !== (int) $oldPicId) {
            $dispatcher->sendToUser(
                $task->pic,
                new TaskNotification($task, 'Anda ditugaskan sebagai PIC pada task "' . $task->title . '".', 'assigned', $actor?->name),
                $actor?->id
            );
        }

        $newCollaborators = $task->collaborators->reject(
            fn (User $collab) => in_array((int) $collab->id, $oldCollaboratorIds, true) || (int) $collab->id === (int) $task->pic_id
        );
        if ($newCollaborators->isNotEmpty()) {
            $dispatcher->sendToUsers(
                $newCollaborators,
                new TaskNotification($task, 'Anda ditambahkan sebagai kolaborator pada task "' . $task->title . '".', 'collaborator', $actor?->name),
                $actor?->id
            );
        }

        if ($task->column_id !== $oldColumnId) {
            $statusLabel = match ($task->column_id) {
                'new' => 'Baru',
                'progress' => 'Sedang Dikerjakan',
                'done' => 'Selesai',
                default => $task->column_id,
            };
            $dispatcher->sendToUsers(
                collect([$task->pic])->merge($task->collaborators),
                new TaskNotification($task, 'Task "' . $task->title . '" dipindahkan ke status ' . $statusLabel . '.', 'status_changed', $actor?->name),
                $actor?->id
            );
        }

        return back()->with('success', 'Task berhasil diperbarui.');
    }

    public function move(Request $request, int $id)
    {
        $task = Task::findOrFail($id);

        if (!$this->canModifyTask($task)) {
            return back()->withErrors(['authorization' => 'Anda tidak memiliki izin memindahkan task ini.']);
        }

        $validated = $request->validate([
            'column_id' => 'required|in:new,progress,done',
            'position' => 'nullable|integer|min:0',
            'ordered_ids' => 'nullable|array',
            'ordered_ids.*' => 'integer|exists:tasks,id',
        ]);

        $newColumn = $validated['column_id'];
        $columnChanged = $task->column_id !== $newColumn;

        DB::transaction(function () use ($task, $validated, $newColumn, $columnChanged) {
            $task->column_id = $newColumn;

            if ($columnChanged) {
                if ($newColumn === 'new') {
                    $task->new_date = now();
                } elseif ($newColumn === 'progress') {
                    $task->proses_date = now();
                } elseif ($newColumn === 'done') {
                    $task->end_date = now();
                }
            }

            if (isset($validated['position'])) {
                $task->position = $validated['position'];
            }

            $task->save();

            if (!empty($validated['ordered_ids'])) {
                foreach ($validated['ordered_ids'] as $idx => $orderedTaskId) {
                    Task::where('id', $orderedTaskId)
                        ->where('board_id', $task->board_id)
                        ->update(['position' => $idx]);
                }
            }

            if ($columnChanged) {
                $task->histories()->create([
                    'user_id' => Auth::id(),
                    'action' => $newColumn === 'done' ? 'selesai' : 'update',
                ]);
            }
        });

        if ($columnChanged) {
            $task->load(['pic', 'collaborators']);
            $actor = Auth::user();
            $statusLabel = match ($newColumn) {
                'new' => 'Baru',
                'progress' => 'Sedang Dikerjakan',
                'done' => 'Selesai',
                default => $newColumn,
            };

            app(NotificationDispatcher::class)->sendToUsers(
                collect([$task->pic])->merge($task->collaborators),
                new TaskNotification($task, 'Status task "' . $task->title . '" berubah menjadi ' . $statusLabel . '.', 'status_changed', $actor?->name),
                $actor?->id
            );
        }

        return back();
    }

    public function reorder(Request $request)
    {
        $validated = $request->validate([
            'tasks' => 'required|array',
            'tasks.*.id' => 'required|exists:tasks,id',
            'tasks.*.position' => 'required|integer|min:0',
            'tasks.*.column_id' => 'required|in:new,progress,done',
        ]);

        DB::transaction(function () use ($validated) {
            foreach ($validated['tasks'] as $item) {
                Task::where('id', $item['id'])->update([
                    'position' => $item['position'],
                    'column_id' => $item['column_id'],
                ]);
            }
        });

        return back();
    }

    public function toggleRecurrenceStatus(Request $request, int $id)
    {
        $task = Task::findOrFail($id);

        if (!$this->canModifyTask($task)) {
            return back()->withErrors(['authorization' => 'Anda tidak memiliki izin mengubah status task ini.']);
        }

        $validated = $request->validate([
            'date' => 'required|date_format:Y-m-d',
            'status' => 'required|in:new,progress,done',
        ]);

        $statuses = is_array($task->recurrence_statuses) ? $task->recurrence_statuses : [];
        $statuses[$validated['date']] = $validated['status'];
        $task->recurrence_statuses = $statuses;
        $task->save();

        $task->histories()->create([
            'user_id' => Auth::id(),
            'action' => $validated['status'] === 'done' ? 'selesai' : 'update',
        ]);

        return back();
    }

    public function destroy(int $id)
    {
        $task = Task::findOrFail($id);

        if (!$this->canModifyTask($task)) {
            return back()->withErrors(['authorization' => 'Anda tidak memiliki izin menghapus task ini.']);
        }

        $task->delete();

        return back()->with('success', 'Task berhasil dihapus.');
    }

    public function myJobs()
    {
        $userId = Auth::id();

        $tasks = Task::with(['board:id,title', 'pic:id,name', 'collaborators:id,name'])
            ->where(function ($query) use ($userId) {
                $query->where('pic_id', $userId)
                    ->orWhereHas('collaborators', fn ($q) => $q->where('users.id', $userId));
            })
            ->where('column_id', '!=', 'done')
            ->orderBy('due_date')
            ->orderBy('position')
            ->get();

        return Inertia::render('NewMigration/Task/TaskMyJobs', [
            'tasks' => $tasks,
        ]);
    }
}
