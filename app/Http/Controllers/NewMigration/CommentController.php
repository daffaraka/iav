<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\NewMigration\Comment;
use App\Models\NewMigration\Task;
use App\Notifications\TaskNotification;
use App\Services\NotificationDispatcher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class CommentController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'task_id' => 'required|exists:tasks,id',
            'text' => 'required|string',
        ]);

        $actor = Auth::user();

        Comment::create([
            'task_id' => $validated['task_id'],
            'user_id' => $actor->id,
            'text' => $validated['text'],
        ]);

        $task = Task::with(['pic', 'collaborators'])->find($validated['task_id']);
        if ($task) {
            $snippet = Str::limit(trim(strip_tags($validated['text'])), 100);
            app(NotificationDispatcher::class)->sendToUsers(
                collect([$task->pic])->merge($task->collaborators),
                new TaskNotification(
                    $task,
                    $actor->name . ' mengomentari task "' . $task->title . '": "' . $snippet . '"',
                    'comment',
                    $actor->name
                ),
                $actor->id
            );
        }

        return back();
    }

    public function destroy(int $id)
    {
        $comment = Comment::findOrFail($id);

        if ((int) $comment->user_id === (int) Auth::id()) {
            $comment->delete();
        }

        return back();
    }
}
