<?php

namespace App\Http\Controllers\NewMigration;

use App\Http\Controllers\Controller;
use App\Models\NewMigration\NotificationPreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $user = Auth::user();
        $status = $request->input('status', 'all');
        $category = $request->input('category', 'all');
        $tab = $request->input('tab', 'list');

        $query = $user->notifications()->latest();

        if ($status === 'unread') {
            $query->whereNull('read_at');
        }

        if ($category !== 'all' && in_array($category, NotificationPreference::validCategories(), true)) {
            $query->where('data->category', $category);
        }

        $notifications = $query->paginate(15)->withQueryString()->through(fn (DatabaseNotification $item) => [
            'id' => $item->id,
            'data' => $item->data,
            'read_at' => $item->read_at?->toIso8601String(),
            'created_at' => $item->created_at?->format('d M Y, H:i'),
            'created_at_human' => $item->created_at?->diffForHumans(),
        ]);

        return Inertia::render('Notifications/NotificationIndex', [
            'items' => $notifications,
            'filters' => [
                'status' => $status,
                'category' => $category,
                'tab' => $tab,
            ],
            'categories' => NotificationPreference::CATEGORIES,
            'preferences' => $user->getNotificationPreferencesMap(),
        ]);
    }

    public function summary(): JsonResponse
    {
        $user = Auth::user();

        return response()->json([
            'unread_count' => $user->unreadNotifications()->count(),
            'recent' => $user->notifications()
                ->limit(8)
                ->get()
                ->map(fn (DatabaseNotification $notification) => [
                    'id' => $notification->id,
                    'data' => $notification->data,
                    'read_at' => $notification->read_at?->toIso8601String(),
                    'created_at' => $notification->created_at?->format('d M Y, H:i'),
                    'created_at_human' => $notification->created_at?->diffForHumans(),
                ])
                ->values(),
        ]);
    }

    public function markAsRead(Request $request, string $id): RedirectResponse|JsonResponse
    {
        $user = Auth::user();
        $notification = $user->notifications()->where('id', $id)->firstOrFail();

        if ($notification->read_at === null) {
            $notification->markAsRead();
        }

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'unread_count' => $user->unreadNotifications()->count(),
                'read_at' => $notification->read_at?->toIso8601String(),
            ]);
        }

        $redirectPath = $this->resolveSafeRedirectPath($request->input('redirect_to'));

        if ($redirectPath !== null) {
            return redirect()->to($redirectPath);
        }

        return back();
    }

    public function markAllAsRead(Request $request): RedirectResponse|JsonResponse
    {
        $user = Auth::user();
        $user->unreadNotifications()->update(['read_at' => now()]);

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'unread_count' => 0,
            ]);
        }

        return back()->with('success', 'Semua notifikasi telah ditandai sebagai dibaca.');
    }

    public function destroy(Request $request, string $id): RedirectResponse|JsonResponse
    {
        $user = Auth::user();
        $notification = $user->notifications()->where('id', $id)->firstOrFail();
        $notification->delete();

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'unread_count' => $user->unreadNotifications()->count(),
            ]);
        }

        return back()->with('success', 'Notifikasi berhasil dihapus.');
    }

    public function destroyRead(Request $request): RedirectResponse|JsonResponse
    {
        $user = Auth::user();
        $user->notifications()->whereNotNull('read_at')->delete();

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'unread_count' => $user->unreadNotifications()->count(),
            ]);
        }

        return back()->with('success', 'Semua notifikasi yang sudah dibaca telah dibersihkan.');
    }

    private function resolveSafeRedirectPath(?string $target): ?string
    {
        if (empty($target)) {
            return null;
        }

        if (str_starts_with($target, '/') && !str_starts_with($target, '//')) {
            return $target;
        }

        $parsedTarget = parse_url($target);
        $parsedApp = parse_url(config('app.url'));

        if (
            is_array($parsedTarget)
            && isset($parsedTarget['host'], $parsedApp['host'])
            && strcasecmp($parsedTarget['host'], $parsedApp['host']) === 0
        ) {
            $path = $parsedTarget['path'] ?? '/';
            $query = isset($parsedTarget['query']) ? '?' . $parsedTarget['query'] : '';
            return $path . $query;
        }

        return null;
    }
}
