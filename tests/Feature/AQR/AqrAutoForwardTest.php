<?php

namespace Tests\Feature\AQR;

use App\Models\AqrDelegationConfig;
use App\Models\AqrDelegationRule;
use App\Models\AqrOption;
use App\Models\MasterSiswa;
use App\Models\Tiket;
use App\Models\TiketWatcher;
use App\Models\User;
use App\Notifications\TiketNotification;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AqrAutoForwardTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        Notification::fake();
    }

    public function test_only_kepala_sekolah_and_super_admin_can_access_auto_forward_page(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $superRole = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
        $guruRole = Role::firstOrCreate(['name' => 'guru', 'guard_name' => 'web']);

        $kepsek = $this->createEmployee('kepsek_af_1', 'Cinere', 'SD', 'Kepala Sekolah');
        $kepsek->assignRole($kepsekRole);

        $super = $this->createEmployee('super_af_1', 'BPS', 'BPS', 'Super Admin');
        $super->assignRole($superRole);

        $guru = $this->createEmployee('guru_af_1', 'Cinere', 'SD', 'Guru Kelas');
        $guru->assignRole($guruRole);

        $this->actingAs($kepsek)
            ->get('/dashboard/aqr/auto-forward')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('AQR/AutoForward/AqrAutoForwardIndex'));

        $this->actingAs($super)
            ->get('/dashboard/aqr/auto-forward?kepsek_id=' . $kepsek->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/AutoForward/AqrAutoForwardIndex')
                ->where('targetKepsek.id', $kepsek->id)
            );

        $this->actingAs($guru)
            ->get('/dashboard/aqr/auto-forward')
            ->assertStatus(403);
    }

    public function test_auto_forward_keeps_status_new_assigns_pic_and_notifies_kepsek_on_proses_and_selesai(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $wakakurRole = Role::firstOrCreate(['name' => 'wakakur', 'guard_name' => 'web']);

        $kepsek = $this->createEmployee('kepsek_af_2', 'Cinere', 'SMP', 'Kepala Sekolah');
        $kepsek->assignRole($kepsekRole);

        $wakakur = $this->createEmployee('wakakur_af_2', 'Cinere', 'SMP', 'Wakil Kurikulum', 'Kurikulum');
        $wakakur->assignRole($wakakurRole);

        $option = AqrOption::create([
            'nama_option' => 'Uji KBM Auto Forward',
            'kategori_pic' => 'Kepala Sekolah',
            'is_aktif' => true,
        ]);

        // Kepsek mengaktifkan Master Switcher & aturan Auto-Forward ke Wakakur
        $this->actingAs($kepsek)
            ->put('/dashboard/aqr/auto-forward/config', [
                'is_master_active' => true,
                'active_from' => now()->subDay()->format('Y-m-d'),
                'active_until' => now()->addDay()->format('Y-m-d'),
                'notify_on_proses' => true,
                'notify_on_selesai' => true,
            ])
            ->assertRedirect();

        $this->actingAs($kepsek)
            ->put('/dashboard/aqr/auto-forward/rules', [
                'rules' => [
                    [
                        'aqr_option_id' => $option->id,
                        'routing_mode' => AqrDelegationRule::MODE_AUTO_FORWARD,
                        'target_pic_id' => $wakakur->id,
                        'catatan_disposisi' => 'Mohon segera tindak lanjuti.',
                    ],
                ],
            ])
            ->assertRedirect();

        $sekolah = \App\Models\Sekolah::first() ?? \App\Models\Sekolah::create([
            'nama_sekolah' => 'SMP Avicenna Cinere',
            'alamat' => 'Cinere',
            'unit' => 'Cinere',
            'jenjang' => 'SMP',
        ]);

        $siswa = MasterSiswa::first() ?? MasterSiswa::create([
            'nisn' => '9998887771',
            'nis' => '8887771',
            'nama' => 'Siswa Uji AutoForward',
            'nama_orang_tua' => 'Orang Tua Uji',
            'nik' => '3174010101120001',
            'tempat_lahir' => 'Jakarta',
            'tanggal_lahir' => '2012-01-01',
            'jenis_kelamin' => 'L',
            'agama' => 'Islam',
            'alamat' => 'Cinere',
            'no_hp' => '081234567890',
            'email' => 'siswa.uji@example.com',
            'tahun_ajaran' => '2026/2027',
            'jenjang' => 'SMP',
            'kelas' => '8',
            'sub_kelas' => 'A',
            'angkatan' => '2024',
            'status' => 'Aktif',
            'sekolah_id' => $sekolah->id,
        ]);

        // Warga sekolah mengirim tiket baru
        $this->post('/helpdesk/store-tiket', [
            'pengirim' => 'Warga Sekolah',
            'nisn' => $siswa->nisn,
            'nama' => $siswa->nama,
            'email' => 'ortu.uji@example.com',
            'no_hp' => '081234567890',
            'judul_kendala' => 'Jadwal pelajaran bentrok',
            'kendala' => $option->id,
            'lokasi_kendala' => 'SMP Avicenna Cinere',
            'detail_kendala' => 'Mohon pengecekan jadwal kelas 8A.',
        ])->assertRedirect();

        $tiket = Tiket::where('option_id', $option->id)->latest('id')->first();
        $this->assertNotNull($tiket);
        $this->assertSame('New', $tiket->status);
        $this->assertTrue($tiket->is_auto_forwarded);
        $this->assertSame($wakakur->id, $tiket->pic_id);
        $this->assertSame($kepsek->id, $tiket->auto_forwarded_by);

        $this->assertDatabaseHas('tiket_watchers', [
            'tiket_id' => $tiket->id,
            'user_id' => $kepsek->id,
            'watch_role' => TiketWatcher::ROLE_SUPERVISOR,
        ]);

        Notification::assertSentTo($wakakur, TiketNotification::class);

        // Reset fake notification untuk menguji notifikasi proses & selesai ke Kepsek
        Notification::fake();

        // Wakakur mulai menanggapi tiket -> status jadi Proses & Kepsek mendapat notif
        $this->actingAs($wakakur)
            ->put("/dashboard/aqr/tiket/{$tiket->id}", [
                'penanganan' => 'Jadwal sedang kami revisi hari ini.',
            ])
            ->assertRedirect();

        $tiket->refresh();
        $this->assertSame('Proses', $tiket->status);
        Notification::assertSentTo($kepsek, TiketNotification::class, fn (TiketNotification $n) => $n->tipe === 'proses');

        // Wakakur menyelesaikan tiket -> Kepsek mendapat notif selesai
        Notification::fake();
        $this->actingAs($wakakur)
            ->get("/dashboard/aqr/tiket/selesaikan/{$tiket->id}")
            ->assertRedirect();

        $tiket->refresh();
        $this->assertSame('Selesai', $tiket->status);
        Notification::assertSentTo($kepsek, TiketNotification::class, fn (TiketNotification $n) => $n->tipe === 'selesai');
    }

    public function test_auto_cc_adds_subordinate_as_watcher_and_switcher_off_keeps_manual(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $wakasisRole = Role::firstOrCreate(['name' => 'wakasis', 'guard_name' => 'web']);

        $kepsek = $this->createEmployee('kepsek_af_3', 'Jagakarsa', 'SMA', 'Kepala Sekolah');
        $kepsek->assignRole($kepsekRole);

        $wakasis = $this->createEmployee('wakasis_af_3', 'Jagakarsa', 'SMA', 'Wakil Kesiswaan', 'Kesiswaan');
        $wakasis->assignRole($wakasisRole);

        $option = AqrOption::create([
            'nama_option' => 'Uji Kesiswaan Auto CC',
            'kategori_pic' => 'Kepala Sekolah',
            'is_aktif' => true,
        ]);

        AqrDelegationConfig::create([
            'user_id' => $kepsek->id,
            'is_master_active' => true,
            'notify_on_proses' => true,
            'notify_on_selesai' => true,
        ]);

        AqrDelegationRule::create([
            'user_id' => $kepsek->id,
            'aqr_option_id' => $option->id,
            'routing_mode' => AqrDelegationRule::MODE_AUTO_CC,
            'target_pic_id' => $wakasis->id,
        ]);

        $tiket = Tiket::create([
            'nama' => 'Orang Tua',
            'email' => 'ortu.cc@example.com',
            'no_hp' => '0811111111',
            'judul_kendala' => 'Kegiatan OSIS',
            'detail_kendala' => 'Pertanyaan jadwal lomba.',
            'lokasi_kendala' => 'SMA Avicenna Jagakarsa',
            'lokasi_sekolah' => 'Jagakarsa',
            'jenjang' => 'SMA',
            'status' => 'New',
            'pengirim' => 'Warga Sekolah',
            'admin_humas_id' => $kepsek->id,
            'option_id' => $option->id,
        ]);

        app(\App\Services\AqrAutoForwardService::class)->applyForNewTicket($tiket);

        $tiket->refresh();
        $this->assertNull($tiket->pic_id);
        $this->assertFalse($tiket->is_auto_forwarded);
        $this->assertDatabaseHas('tiket_watchers', [
            'tiket_id' => $tiket->id,
            'user_id' => $wakasis->id,
            'watch_role' => TiketWatcher::ROLE_CC,
        ]);

        // Matikan Switcher -> tiket baru berikutnya tidak di-CC/Forward
        AqrDelegationConfig::where('user_id', $kepsek->id)->update(['is_master_active' => false]);

        $tiketManual = Tiket::create([
            'nama' => 'Orang Tua 2',
            'email' => 'ortu.manual@example.com',
            'no_hp' => '0822222222',
            'judul_kendala' => 'Kegiatan OSIS 2',
            'detail_kendala' => 'Pertanyaan jadwal 2.',
            'lokasi_kendala' => 'SMA Avicenna Jagakarsa',
            'lokasi_sekolah' => 'Jagakarsa',
            'jenjang' => 'SMA',
            'status' => 'New',
            'pengirim' => 'Warga Sekolah',
            'admin_humas_id' => $kepsek->id,
            'option_id' => $option->id,
        ]);

        $result = app(\App\Services\AqrAutoForwardService::class)->applyForNewTicket($tiketManual);
        $this->assertFalse($result['applied']);
        $this->assertSame('inactive', $result['reason']);
    }

    private function createEmployee(
        string $username,
        string $unit,
        string $jenjang,
        string $jabatan,
        string $departemen = 'Sekolah'
    ): User {
        return User::factory()->create([
            'username' => $username,
            'name' => ucwords(str_replace('_', ' ', $username)),
            'unit' => $unit,
            'jenjang' => $jenjang,
            'jabatan' => $jabatan,
            'departemen' => $departemen,
        ]);
    }
}
