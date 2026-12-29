<?php

use App\Models\NewMigration\NotificationPreference;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

uses(TestCase::class, DatabaseTransactions::class);

function makeNotifControllerUser(array $overrides = []): User
{
    return User::factory()->create(array_merge([
        'username' => 'usr_' . Str::lower(Str::random(10)),
        'unit' => 'BPS',
        'departemen' => 'IT',
        'jabatan' => 'Staff',
    ], $overrides));
}

function createDatabaseNotificationFor(User $user, array $overrides = []): string
{
    $id = (string) Str::uuid();
    $user->notifications()->create([
        'id' => $id,
        'type' => 'App\\Notifications\\TaskNotification',
        'data' => array_merge([
            'category' => NotificationPreference::CATEGORY_KANBAN_TASK,
            'title' => 'Penugasan Task Baru',
            'message' => 'Anda ditugaskan sebagai PIC.',
            'type' => 'assigned',
            'url' => '/kanban/board/1',
        ], $overrides['data'] ?? []),
        'read_at' => $overrides['read_at'] ?? null,
    ]);

    return $id;
}

test('authenticated user can view notification center page with shared unread count', function () {
    $user = makeNotifControllerUser();
    createDatabaseNotificationFor($user);
    createDatabaseNotificationFor($user, ['read_at' => now()]);

    $response = $this->actingAs($user)->get('/notifications');

    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Notifications/NotificationIndex')
            ->where('notifications.unread_count', 1)
            ->has('items.data', 2)
            ->has('preferences', count(NotificationPreference::CATEGORIES))
        );
});

test('authenticated user can fetch lightweight notification summary json', function () {
    $user = makeNotifControllerUser();
    createDatabaseNotificationFor($user);
    createDatabaseNotificationFor($user, ['read_at' => now()]);

    $this->actingAs($user)
        ->getJson('/notifications/summary')
        ->assertOk()
        ->assertJsonPath('unread_count', 1)
        ->assertJsonCount(2, 'recent');
});

test('user can mark single notification as read and safely redirect internally', function () {
    $user = makeNotifControllerUser();
    $notifId = createDatabaseNotificationFor($user);

    $response = $this->actingAs($user)->post("/notifications/{$notifId}/read", [
        'redirect_to' => '/kanban/board/1?task=5',
    ]);

    $response->assertRedirect('/kanban/board/1?task=5');
    expect($user->notifications()->find($notifId)?->read_at)->not->toBeNull();
});

test('mark as read ignores external open redirect urls', function () {
    $user = makeNotifControllerUser();
    $notifId = createDatabaseNotificationFor($user);

    $response = $this->actingAs($user)
        ->from('/notifications')
        ->post("/notifications/{$notifId}/read", [
            'redirect_to' => 'https://evil.example.com/phish',
        ]);

    $response->assertRedirect('/notifications');
    expect($user->notifications()->find($notifId)?->read_at)->not->toBeNull();
});

test('user cannot mark or delete another users notification', function () {
    $owner = makeNotifControllerUser();
    $otherUser = makeNotifControllerUser();
    $notifId = createDatabaseNotificationFor($owner);

    $this->actingAs($otherUser)
        ->post("/notifications/{$notifId}/read")
        ->assertNotFound();

    $this->actingAs($otherUser)
        ->delete("/notifications/{$notifId}")
        ->assertNotFound();

    expect($owner->notifications()->find($notifId)?->read_at)->toBeNull();
});

test('user can mark all notifications as read and clear read notifications', function () {
    $user = makeNotifControllerUser();
    $otherUser = makeNotifControllerUser();

    createDatabaseNotificationFor($user);
    createDatabaseNotificationFor($user);
    $otherNotifId = createDatabaseNotificationFor($otherUser);

    $this->actingAs($user)
        ->post('/notifications/read-all')
        ->assertRedirect();

    expect($user->unreadNotifications()->count())->toBe(0)
        ->and($otherUser->unreadNotifications()->where('id', $otherNotifId)->count())->toBe(1);

    $this->actingAs($user)
        ->delete('/notifications/read')
        ->assertRedirect();

    expect($user->notifications()->count())->toBe(0);
});

test('user can update notification preferences with bigint id table', function () {
    $user = makeNotifControllerUser();

    $payload = [
        'preferences' => [
            [
                'category' => NotificationPreference::CATEGORY_AQR_TIKET,
                'channel_database' => true,
                'channel_mail' => false,
            ],
            [
                'category' => NotificationPreference::CATEGORY_KANBAN_TASK,
                'channel_database' => false,
                'channel_mail' => true,
            ],
        ],
    ];

    $this->actingAs($user)
        ->put('/notifications/preferences', $payload)
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $aqrPref = NotificationPreference::where('user_id', $user->id)
        ->where('category', NotificationPreference::CATEGORY_AQR_TIKET)
        ->first();

    expect($aqrPref)->not->toBeNull()
        ->and($aqrPref->id)->toBeInt()
        ->and($aqrPref->channel_database)->toBeTrue()
        ->and($aqrPref->channel_mail)->toBeFalse();
});

test('notification read and delete endpoints return json without redirect when requested as json', function () {
    $user = makeNotifControllerUser();
    $firstId = createDatabaseNotificationFor($user);
    $secondId = createDatabaseNotificationFor($user);

    $this->actingAs($user)
        ->postJson("/notifications/{$firstId}/read")
        ->assertOk()
        ->assertJson([
            'ok' => true,
            'unread_count' => 1,
        ]);

    $this->actingAs($user)
        ->postJson('/notifications/read-all')
        ->assertOk()
        ->assertJson([
            'ok' => true,
            'unread_count' => 0,
        ]);

    $this->actingAs($user)
        ->deleteJson("/notifications/{$secondId}")
        ->assertOk()
        ->assertJson([
            'ok' => true,
            'unread_count' => 0,
        ]);
});
