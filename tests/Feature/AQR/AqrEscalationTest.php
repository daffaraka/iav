<?php

namespace Tests\Feature\AQR;

use App\Models\AqrOption;
use App\Models\Tiket;
use App\Models\TiketEscalation;
use App\Models\TiketWatcher;
use App\Models\User;
use App\Notifications\TiketNotification;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class AqrEscalationTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        Notification::fake();
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function test_only_unit_leaders_can_submit_bps_escalation_and_notifies_default_bps_team(): void
    {
        $escalatePerm = Permission::firstOrCreate(['name' => 'aqr.escalate.bps', 'guard_name' => 'web']);
        $reviewPerm = Permission::firstOrCreate(['name' => 'aqr.escalation.review', 'guard_name' => 'web']);

        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $kepsekRole->givePermissionTo($escalatePerm);
        $guruRole = Role::firstOrCreate(['name' => 'guru', 'guard_name' => 'web']);
        $staffRole = Role::firstOrCreate(['name' => 'staff', 'guard_name' => 'web']);

        $kepsek = $this->createUser('kepsek_esc_1', 'kepsek.esc@example.com', 'Cinere', 'SD', 'Kepala Sekolah');
        $kepsek->assignRole($kepsekRole);

        $guru = $this->createUser('guru_esc_1', 'guru.esc@example.com', 'Cinere', 'SD', 'Guru Kelas');
        $guru->assignRole($guruRole);

        $bpsDaffa = User::where('email', 'daffa.mahendra@sekolah-avicenna.sch.id')->first()
            ?? $this->createUser('daffa_esc', 'daffa.mahendra@sekolah-avicenna.sch.id', 'BPS', 'BPS', 'Staff Programmer');
        $bpsDaffa->assignRole($staffRole);
        $bpsDaffa->givePermissionTo($reviewPerm);

        $bpsTommy = User::where('email', 'tommy.hendrawan@sekolah-avicenna.sch.id')->first()
            ?? $this->createUser('tommy_esc', 'tommy.hendrawan@sekolah-avicenna.sch.id', 'BPS', 'BPS', 'Kadept IT');
        $bpsTommy->assignRole($staffRole);
        $bpsTommy->givePermissionTo($reviewPerm);

        $tiket = $this->createTicket($kepsek);

        // Guru biasa ditolak (403)
        $this->actingAs($guru)
            ->post("/dashboard/aqr/tiket/{$tiket->id}/eskalasi", [
                'reason_code' => 'authority',
                'reason_detail' => 'Percobaan eskalasi tidak sah oleh guru kelas.',
            ])
            ->assertStatus(403);

        // Kepsek berhasil mengajukan eskalasi ke BPS
        $this->actingAs($kepsek)
            ->post("/dashboard/aqr/tiket/{$tiket->id}/eskalasi", [
                'reason_code' => 'authority',
                'reason_detail' => 'Memerlukan persetujuan anggaran dan kebijakan pusat BPS.',
            ])
            ->assertRedirect();

        $tiket->refresh();
        $this->assertTrue($tiket->is_escalated_bps);
        $this->assertSame(TiketEscalation::STATUS_PENDING_REVIEW, $tiket->escalation_status);

        $this->assertDatabaseHas('tiket_escalations', [
            'tiket_id' => $tiket->id,
            'escalated_by' => $kepsek->id,
            'reason_code' => 'authority',
            'status' => TiketEscalation::STATUS_PENDING_REVIEW,
        ]);

        $this->assertDatabaseHas('tiket_watchers', [
            'tiket_id' => $tiket->id,
            'user_id' => $kepsek->id,
            'watch_role' => TiketWatcher::ROLE_SUPERVISOR,
        ]);

        Notification::assertSentTo($bpsDaffa, TiketNotification::class);
        Notification::assertSentTo($bpsTommy, TiketNotification::class);

        // Duplikat eskalasi aktif ditolak
        $this->actingAs($kepsek)
            ->post("/dashboard/aqr/tiket/{$tiket->id}/eskalasi", [
                'reason_code' => 'resource',
                'reason_detail' => 'Pengajuan ganda saat status masih menunggu review.',
            ])
            ->assertSessionHasErrors('escalation');
    }

    public function test_bps_reviewer_can_view_queue_accept_and_resolve_escalation(): void
    {
        $escalatePerm = Permission::firstOrCreate(['name' => 'aqr.escalate.bps', 'guard_name' => 'web']);
        $reviewPerm = Permission::firstOrCreate(['name' => 'aqr.escalation.review', 'guard_name' => 'web']);

        $ktuRole = Role::firstOrCreate(['name' => 'kepala-tata-usaha', 'guard_name' => 'web']);
        $ktuRole->givePermissionTo($escalatePerm);
        $staffRole = Role::firstOrCreate(['name' => 'staff', 'guard_name' => 'web']);

        $ktu = $this->createUser('ktu_esc_2', 'ktu.esc2@example.com', 'Jagakarsa', 'SMP', 'Kepala Tata Usaha');
        $ktu->assignRole($ktuRole);

        $bpsImam = User::where('email', 'imam.sukendro@sekolah-avicenna.sch.id')->first()
            ?? $this->createUser('imam_esc', 'imam.sukendro@sekolah-avicenna.sch.id', 'BPS', 'BPS', 'Koordinator');
        $bpsImam->assignRole($staffRole);
        $bpsImam->givePermissionTo($reviewPerm);

        $tiket = $this->createTicket($ktu);

        $this->actingAs($ktu)
            ->post("/dashboard/aqr/tiket/{$tiket->id}/eskalasi", [
                'reason_code' => 'resource',
                'reason_detail' => 'Perbaikan panel listrik utama membutuhkan tim pusat BPS.',
            ])
            ->assertRedirect();

        $escalation = TiketEscalation::where('tiket_id', $tiket->id)->firstOrFail();

        // KTU unit tidak boleh akses halaman antrian BPS
        $this->actingAs($ktu)
            ->get('/dashboard/aqr/eskalasi')
            ->assertStatus(403);

        // Tim BPS (meski role staff, memiliki permission aqr.escalation.review) bisa buka antrian
        $this->actingAs($bpsImam)
            ->get('/dashboard/aqr/eskalasi')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/Escalation/AqrEscalationIndex')
                ->where('counts.pending_review', fn ($count) => $count >= 1)
            );

        // Tim BPS menerima eskalasi
        Notification::fake();
        $this->actingAs($bpsImam)
            ->post("/dashboard/aqr/eskalasi/{$escalation->id}/accept", [
                'bps_response_note' => 'Tim operasional BPS menjadwalkan pengecekan besok pagi.',
            ])
            ->assertRedirect();

        $escalation->refresh();
        $tiket->refresh();
        $this->assertSame(TiketEscalation::STATUS_ACCEPTED, $escalation->status);
        $this->assertSame($bpsImam->id, $escalation->handled_by);
        $this->assertSame('Proses', $tiket->status);
        $this->assertSame($bpsImam->id, $tiket->pic_id);
        $this->assertSame('BPS', $tiket->departemen);
        Notification::assertSentTo($ktu, TiketNotification::class);

        // Tim BPS menyelesaikan eskalasi
        Notification::fake();
        $this->actingAs($bpsImam)
            ->post("/dashboard/aqr/eskalasi/{$escalation->id}/resolve", [
                'bps_response_note' => 'Panel listrik sudah diganti dan diuji normal.',
            ])
            ->assertRedirect();

        $escalation->refresh();
        $tiket->refresh();
        $this->assertSame(TiketEscalation::STATUS_RESOLVED, $escalation->status);
        $this->assertSame(TiketEscalation::STATUS_RESOLVED, $tiket->escalation_status);
        Notification::assertSentTo($ktu, TiketNotification::class);
    }

    public function test_bps_can_return_escalation_to_unit_and_unit_can_resubmit_later(): void
    {
        $escalatePerm = Permission::firstOrCreate(['name' => 'aqr.escalate.bps', 'guard_name' => 'web']);
        $reviewPerm = Permission::firstOrCreate(['name' => 'aqr.escalation.review', 'guard_name' => 'web']);

        $psikologRole = Role::firstOrCreate(['name' => 'kepala-psikolog', 'guard_name' => 'web']);
        $psikologRole->givePermissionTo($escalatePerm);
        $staffRole = Role::firstOrCreate(['name' => 'staff', 'guard_name' => 'web']);

        $psikolog = $this->createUser('psi_esc_3', 'psi.esc3@example.com', 'Pamulang', 'SMA', 'Kepala Psikolog');
        $psikolog->assignRole($psikologRole);

        $bpsUser = $this->createUser('bps_reviewer_3', 'bps.rev3@example.com', 'BPS', 'BPS', 'Staff BPS');
        $bpsUser->assignRole($staffRole);
        $bpsUser->givePermissionTo($reviewPerm);

        $tiket = $this->createTicket($psikolog);

        $this->actingAs($psikolog)
            ->post("/dashboard/aqr/tiket/{$tiket->id}/eskalasi", [
                'reason_code' => 'cross_unit',
                'reason_detail' => 'Konseling lanjutan terkait siswa pindahan lintas unit.',
            ])
            ->assertRedirect();

        $escalation = TiketEscalation::where('tiket_id', $tiket->id)->firstOrFail();

        $this->actingAs($bpsUser)
            ->post("/dashboard/aqr/eskalasi/{$escalation->id}/return", [
                'bps_response_note' => 'Mohon lampirkan hasil asesmen awal dari wali kelas terlebih dahulu.',
            ])
            ->assertRedirect();

        $escalation->refresh();
        $tiket->refresh();
        $this->assertSame(TiketEscalation::STATUS_RETURNED, $escalation->status);
        $this->assertSame(TiketEscalation::STATUS_RETURNED, $tiket->escalation_status);
        $this->assertSame($psikolog->id, $tiket->pic_id);

        // Setelah dikembalikan, unit dapat mengajukan ulang dengan data lebih lengkap
        $this->actingAs($psikolog)
            ->post("/dashboard/aqr/tiket/{$tiket->id}/eskalasi", [
                'reason_code' => 'cross_unit',
                'reason_detail' => 'Hasil asesmen awal sudah dilampirkan pada progres tiket, mohon tinjauan ulang.',
            ])
            ->assertRedirect();

        $this->assertSame(2, TiketEscalation::where('tiket_id', $tiket->id)->count());
    }

    public function test_ticket_edit_page_includes_escalation_meta_and_bps_reviewer_can_open_escalated_ticket(): void
    {
        $escalatePerm = Permission::firstOrCreate(['name' => 'aqr.escalate.bps', 'guard_name' => 'web']);
        $reviewPerm = Permission::firstOrCreate(['name' => 'aqr.escalation.review', 'guard_name' => 'web']);

        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $kepsekRole->givePermissionTo($escalatePerm);
        $staffRole = Role::firstOrCreate(['name' => 'staff', 'guard_name' => 'web']);

        $kepsek = $this->createUser('kepsek_esc_4', 'kepsek.esc4@example.com', 'Cinere', 'SMP', 'Kepala Sekolah');
        $kepsek->assignRole($kepsekRole);

        $bpsUser = $this->createUser('bps_reviewer_4', 'bps.rev4@example.com', 'BPS', 'BPS', 'Staff BPS');
        $bpsUser->assignRole($staffRole);
        $bpsUser->givePermissionTo($reviewPerm);

        $tiket = $this->createTicket($kepsek);

        $this->actingAs($kepsek)
            ->get("/dashboard/aqr/tiket/{$tiket->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-edit')
                ->where('escalationMeta.canEscalateBps', true)
                ->where('escalationMeta.hasActiveEscalation', false)
            );

        $this->actingAs($kepsek)
            ->post("/dashboard/aqr/tiket/{$tiket->id}/eskalasi", [
                'reason_code' => 'authority',
                'reason_detail' => 'Butuh keputusan BPS untuk perizinan kegiatan lintas wilayah.',
            ])
            ->assertRedirect();

        $this->actingAs($bpsUser)
            ->get('/dashboard/aqr/tiket')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-index')
                ->where('tikets', fn ($tikets) => collect($tikets)->contains('id', $tiket->id))
            );

        $this->actingAs($bpsUser)
            ->get("/dashboard/aqr/tiket/{$tiket->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-edit')
                ->where('escalationMeta.canReviewEscalation', true)
                ->where('escalationMeta.hasActiveEscalation', true)
                ->where('tiket.latest_escalation.status', TiketEscalation::STATUS_PENDING_REVIEW)
            );
    }

    private function createUser(
        string $username,
        string $email,
        string $unit,
        string $jenjang,
        string $jabatan
    ): User {
        return User::factory()->create([
            'username' => $username,
            'name' => ucwords(str_replace('_', ' ', $username)),
            'email' => $email,
            'unit' => $unit,
            'jenjang' => $jenjang,
            'jabatan' => $jabatan,
            'departemen' => $unit === 'BPS' ? 'BPS' : 'Sekolah',
        ]);
    }

    private function createTicket(User $firstPic): Tiket
    {
        $option = AqrOption::firstOrCreate(
            ['nama_option' => 'Uji Eskalasi BPS'],
            ['kategori_pic' => 'Kepala Sekolah', 'is_aktif' => true]
        );

        return Tiket::create([
            'nama' => 'Pelapor Uji',
            'email' => 'pelapor.uji@example.com',
            'no_hp' => '08123456789',
            'judul_kendala' => 'Kendala Uji Eskalasi ke BPS',
            'detail_kendala' => 'Detail kendala uji untuk eskalasi ke BPS.',
            'lokasi_kendala' => "{$firstPic->jenjang} Avicenna {$firstPic->unit}",
            'lokasi_sekolah' => $firstPic->unit,
            'jenjang' => $firstPic->jenjang,
            'status' => 'New',
            'pengirim' => 'Warga Sekolah',
            'admin_humas_id' => $firstPic->id,
            'option_id' => $option->id,
        ]);
    }
}
