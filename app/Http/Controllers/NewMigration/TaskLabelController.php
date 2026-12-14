<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\NewMigration\TaskLabel;
use Illuminate\Http\Request;

class TaskLabelController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'task_id' => 'required|exists:tasks,id',
            'master_label_id' => 'required|exists:master_labels,id',
        ]);

        TaskLabel::firstOrCreate($validated);

        return back();
    }

    public function destroy(int $id)
    {
        $taskLabel = TaskLabel::findOrFail($id);
        $taskLabel->delete();

        return back();
    }
}
