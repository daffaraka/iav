<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\NewMigration\Checklist;
use Illuminate\Http\Request;

class ChecklistController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'task_id' => 'required|exists:tasks,id',
            'text' => 'required|string|max:255',
        ]);

        Checklist::create([
            'task_id' => $validated['task_id'],
            'text' => $validated['text'],
            'completed' => false,
        ]);

        return back();
    }

    public function update(Request $request, int $id)
    {
        $checklist = Checklist::findOrFail($id);

        $validated = $request->validate([
            'text' => 'sometimes|required|string|max:255',
            'completed' => 'sometimes|boolean',
        ]);

        $checklist->update($validated);

        return back();
    }

    public function toggle(int $id)
    {
        $checklist = Checklist::findOrFail($id);
        $checklist->completed = !$checklist->completed;
        $checklist->save();

        return back();
    }

    public function destroy(int $id)
    {
        $checklist = Checklist::findOrFail($id);
        $checklist->delete();

        return back();
    }
}
