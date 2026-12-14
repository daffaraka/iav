<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\NewMigration\NotificationPreference;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class NotificationPreferenceController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $validCategories = NotificationPreference::validCategories();

        $validated = $request->validate([
            'preferences' => ['required', 'array'],
            'preferences.*.category' => ['required', 'string', Rule::in($validCategories)],
            'preferences.*.channel_database' => ['required', 'boolean'],
            'preferences.*.channel_mail' => ['required', 'boolean'],
        ]);

        $userId = Auth::id();

        foreach ($validated['preferences'] as $pref) {
            NotificationPreference::updateOrCreate(
                [
                    'user_id' => $userId,
                    'category' => $pref['category'],
                ],
                [
                    'channel_database' => (bool) $pref['channel_database'],
                    'channel_mail' => (bool) $pref['channel_mail'],
                ]
            );
        }

        return back()->with('success', 'Preferensi notifikasi berhasil disimpan.');
    }
}
