<?php

namespace App\Http\Controllers;

use App\Models\Meeting;
use App\Models\User;
use App\Notifications\MeetingNotification;
use App\Services\NotificationDispatcher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class MeetingController extends Controller
{
    public function index()
    {
        $meetings = Meeting::paginate(10);
        return Inertia::render('NewMigration/Meeting/MeetingIndex', [
            'data' => $meetings
        ]);
    }

    public function create()
    {
        return Inertia::render('NewMigration/Meeting/MeetingCreate');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'meeting_name' => 'required_without:title|string|max:255',
            'title' => 'nullable|string|max:255',
            'meeting_description' => 'nullable|string',
            'meeting_notes' => 'nullable|string',
            'meeting_date_start' => 'required_without:meeting_date|date',
            'meeting_date' => 'nullable|date',
            'meeting_document' => 'nullable|file|mimes:pdf,doc,docx,jpg,png',
            'participant_ids' => 'nullable|array',
            'participant_ids.*' => 'exists:users,id',
        ]);

        $payload = [
            'meeting_name' => $validated['meeting_name'] ?? $validated['title'],
            'meeting_description' => $validated['meeting_description'] ?? null,
            'meeting_notes' => $validated['meeting_notes'] ?? null,
            'meeting_date_start' => $validated['meeting_date_start'] ?? $validated['meeting_date'],
        ];

        if ($request->hasFile('meeting_document')) {
            $payload['meeting_document'] = $request->file('meeting_document')->store('meetings', 'public');
        }

        $meeting = Meeting::create($payload);
        $this->notifyParticipants($meeting, $validated['participant_ids'] ?? [], 'new');

        return redirect()->route('kanban.meeting.index')->with('success', 'Jadwal meeting berhasil dibuat.');
    }

    public function show(int $id)
    {
        $meeting = Meeting::findOrFail($id);
        return Inertia::render('NewMigration/Meeting/MeetingShow', [
            'data' => $meeting
        ]);
    }

    public function edit(int $id)
    {
        $meeting = Meeting::findOrFail($id);
        return Inertia::render('NewMigration/Meeting/MeetingEdit', [
            'data' => $meeting
        ]);
    }

    public function update(Request $request, int $id)
    {
        $meeting = Meeting::findOrFail($id);

        $validated = $request->validate([
            'meeting_name' => 'required_without:title|string|max:255',
            'title' => 'nullable|string|max:255',
            'meeting_description' => 'nullable|string',
            'meeting_notes' => 'nullable|string',
            'meeting_date_start' => 'required_without:meeting_date|date',
            'meeting_date' => 'nullable|date',
            'meeting_document' => 'nullable|file|mimes:pdf,doc,docx,jpg,png',
            'participant_ids' => 'nullable|array',
            'participant_ids.*' => 'exists:users,id',
        ]);

        $payload = [
            'meeting_name' => $validated['meeting_name'] ?? $validated['title'],
            'meeting_description' => $validated['meeting_description'] ?? $meeting->meeting_description,
            'meeting_notes' => $validated['meeting_notes'] ?? $meeting->meeting_notes,
            'meeting_date_start' => $validated['meeting_date_start'] ?? $validated['meeting_date'],
        ];

        if ($request->hasFile('meeting_document')) {
            if ($meeting->meeting_document) {
                Storage::disk('public')->delete($meeting->meeting_document);
            }
            $payload['meeting_document'] = $request->file('meeting_document')->store('meetings', 'public');
        }

        $meeting->update($payload);
        $this->notifyParticipants($meeting, $validated['participant_ids'] ?? [], 'updated');

        return back()->with('success', 'Jadwal meeting diperbarui.');
    }

    /**
     * @param  array<int, int|string>  $participantIds
     */
    private function notifyParticipants(Meeting $meeting, array $participantIds, string $type): void
    {
        $actor = Auth::user();
        $recipients = !empty($participantIds)
            ? User::whereIn('id', $participantIds)->get()
            : ($actor?->dept_id
                ? User::where('dept_id', $actor->dept_id)->get()
                : collect());

        if ($recipients->isEmpty()) {
            return;
        }

        $message = $type === 'updated'
            ? 'Jadwal meeting "' . $meeting->meeting_name . '" telah diperbarui.'
            : 'Meeting baru dijadwalkan: "' . $meeting->meeting_name . '".';

        app(NotificationDispatcher::class)->sendToUsers(
            $recipients,
            new MeetingNotification($meeting, $message, $type),
            $actor?->id
        );
    }

    public function destroy(int $id)
    {
        $meeting = Meeting::findOrFail($id);
        if ($meeting->meeting_document) {
            Storage::disk('public')->delete($meeting->meeting_document);
        }
        $meeting->delete();
        
        return redirect()->route('kanban.meeting.index');
    }
}
