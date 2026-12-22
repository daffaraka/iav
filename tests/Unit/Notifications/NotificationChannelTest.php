<?php

use App\Models\Meeting;
use App\Models\NewMigration\Board;
use App\Models\NewMigration\NotificationPreference;
use App\Models\NewMigration\Task;
use App\Models\Tiket;
use App\Models\TiketKaryawan;
use App\Models\User;
use App\Notifications\MeetingNotification;
use App\Notifications\TaskNotification;
use App\Notifications\TiketKaryawanNotification;
use App\Notifications\TiketNotification;
use App\Services\NotificationDispatcher;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

uses(TestCase::class, DatabaseTransactions::class);

beforeEach(function () {
    app(PermissionRegistrar::class)->forgetCachedPermissions();
});

function makeNotifChannelUser(array $overrides = []): User
{
    return User::factory()->create(array_merge([
        'username' => 'usr_' . Str::lower(Str::random(10)),
        'unit' => 'BPS',
        'departemen' => 'IT',
        'jabatan' => 'Staff',
    ], $overrides));
}

test('notifications default to both database and mail channels when user has email', function () {
    $user = makeNotifChannelUser(['email' => 'staf@avicenna.sch.id']);
    $tiket = new Tiket([
        'no_tiket' => 'AQR-20261113-TEST01',
        'judul_kendala' => 'AC Ruang Kelas Rusak',
        'nama' => 'Orang Tua Murid',
        'status' => 'New',
        'lokasi_sekolah' => 'Cinere',
    ]);
    $tiket->id = 999;

    $notification = new TiketNotification($tiket, 'Tiket baru masuk', 'new');

    expect($notification->via($user))->toBe(['database', 'mail']);

    $mail = $notification->toMail($user);
    $rendered = $mail->render();
    expect($rendered)->toContain('AC Ruang Kelas Rusak')
        ->and($rendered)->toContain('AQR-20261113-TEST01');
});

test('notification channels respect user notification preferences', function () {
    $user = makeNotifChannelUser(['email' => 'guru@avicenna.sch.id']);

    NotificationPreference::create([
        'user_id' => $user->id,
        'category' => NotificationPreference::CATEGORY_KANBAN_TASK,
        'channel_database' => true,
        'channel_mail' => false,
    ]);

    NotificationPreference::create([
        'user_id' => $user->id,
        'category' => NotificationPreference::CATEGORY_MEETING,
        'channel_database' => false,
        'channel_mail' => true,
    ]);

    $task = new Task([
        'board_id' => 1,
        'title' => 'Persiapan Rapat Orang Tua',
        'priority' => 'high',
        'column_id' => 'new',
    ]);
    $task->id = 10;

    $meeting = new Meeting([
        'meeting_name' => 'Rapat Koordinasi',
        'meeting_date_start' => now(),
    ]);
    $meeting->id = 5;

    $taskNotif = new TaskNotification($task, 'Anda ditugaskan', 'assigned', 'Admin');
    $meetingNotif = new MeetingNotification($meeting, 'Meeting baru', 'new');

    expect($taskNotif->via($user))->toBe(['database'])
        ->and($meetingNotif->via($user))->toBe(['mail']);
});

test('notification dispatcher deduplicates recipients and excludes actor', function () {
    Notification::fake();

    $actor = makeNotifChannelUser();
    $recipientA = makeNotifChannelUser();
    $recipientB = makeNotifChannelUser();

    $tiket = new TiketKaryawan([
        'no_tiket' => 'EMP-123456',
        'judul_kendala' => 'Proyektor Mati',
        'departemen' => 'IT',
        'lokasi_kendala' => 'Lab Komputer',
        'status' => 'New',
    ]);
    $tiket->id = 77;

    $dispatcher = new NotificationDispatcher();
    $dispatcher->sendToUsers(
        [$actor, $recipientA, $recipientA, $recipientB, null],
        new TiketKaryawanNotification($tiket, 'Tiket karyawan baru', 'new'),
        $actor->id
    );

    Notification::assertNotSentTo($actor, TiketKaryawanNotification::class);
    Notification::assertSentToTimes($recipientA, TiketKaryawanNotification::class, 1);
    Notification::assertSentToTimes($recipientB, TiketKaryawanNotification::class, 1);
});

test('aqr ticket routes notifications based on problem category to kepala sekolah or kepala tu, not humas', function () {
    \Spatie\Permission\Models\Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
    \Spatie\Permission\Models\Role::firstOrCreate(['name' => 'kepala-tata-usaha', 'guard_name' => 'web']);
    \Spatie\Permission\Models\Role::firstOrCreate(['name' => 'humas', 'guard_name' => 'web']);

    $kepsekCinere = makeNotifChannelUser(['unit' => 'Cinere', 'jenjang' => 'SMA']);
    $kepsekCinere->assignRole('kepala-sekolah');

    $tuCinere = makeNotifChannelUser(['unit' => 'Cinere']);
    $tuCinere->assignRole('kepala-tata-usaha');

    $humasUser = makeNotifChannelUser(['unit' => 'Cinere']);
    $humasUser->assignRole('humas');

    $optionKepsek = \App\Models\AqrOption::create([
        'nama_option' => 'Kendala Pembelajaran Guru',
        'kategori_pic' => 'Kepala Sekolah',
    ]);

    $optionTU = \App\Models\AqrOption::create([
        'nama_option' => 'Kendala Fasilitas AC',
        'kategori_pic' => 'Kepala TU',
    ]);

    $tiketKepsek = new Tiket([
        'no_tiket' => 'AQR-TEST-KP1',
        'judul_kendala' => 'Guru tidak hadir',
        'nama' => 'Warga',
        'lokasi_sekolah' => 'Cinere',
        'jenjang' => 'SMA',
        'option_id' => $optionKepsek->id,
    ]);

    $tiketTU = new Tiket([
        'no_tiket' => 'AQR-TEST-TU1',
        'judul_kendala' => 'AC Rusak',
        'nama' => 'Warga',
        'lokasi_sekolah' => 'Cinere',
        'option_id' => $optionTU->id,
    ]);

    $receiversKepsek = $tiketKepsek->getProblemReceivers()->pluck('id')->all();
    $receiversTU = $tiketTU->getProblemReceivers()->pluck('id')->all();

    // Tiket Kepala Sekolah harus diterima Kepsek, BUKAN Humas dan BUKAN TU
    expect($receiversKepsek)->toContain($kepsekCinere->id)
        ->and($receiversKepsek)->not->toContain($humasUser->id)
        ->and($receiversKepsek)->not->toContain($tuCinere->id);

    // Tiket Kepala TU harus diterima TU, BUKAN Humas dan BUKAN Kepsek
    expect($receiversTU)->toContain($tuCinere->id)
        ->and($receiversTU)->not->toContain($humasUser->id)
        ->and($receiversTU)->not->toContain($kepsekCinere->id);
});

test('notification payload includes action label and detailed ticket metadata', function () {
    $user = makeNotifChannelUser();
    $option = \App\Models\AqrOption::create([
        'nama_option' => 'Kerusakan Fasilitas Kelas',
        'kategori_pic' => 'Kepala TU',
    ]);

    $longTitle = str_repeat('Proyektor ruang kelas mati total ', 5);

    $tiket = new Tiket([
        'no_tiket' => 'AQR-META-01',
        'judul_kendala' => $longTitle,
        'nama' => 'Budi Santoso',
        'status' => 'New',
        'jenjang' => 'SMP',
        'lokasi_sekolah' => 'Cinere',
        'option_id' => $option->id,
    ]);
    $tiket->id = 555;
    $tiket->setRelation('option', $option);

    $payload = (new TiketNotification($tiket, 'Tiket bantuan baru dari Budi Santoso', 'new'))->toArray($user);

    expect($payload['title'])->toBe('Tiket Baru : AQR-META-01')
        ->and(mb_strlen($payload['message']))->toBeLessThanOrEqual(103)
        ->and($payload['message'])->toStartWith('Proyektor ruang kelas mati total')
        ->and($payload['action_label'])->toBe('Lihat Detail Tiket')
        ->and($payload['meta'])->toMatchArray([
            'No. Tiket' => 'AQR-META-01',
            'Jenis Masalah' => 'Kerusakan Fasilitas Kelas',
            'Ditujukan Ke' => 'Kepala TU',
            'Pelapor' => 'Budi Santoso',
            'Unit / Lokasi' => 'SMP Cinere',
            'Status' => 'New',
        ]);
});
