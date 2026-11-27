<?php

namespace Tests\Feature\AQR;

use App\Models\Departement;
use App\Models\TiketKaryawan;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class KaryawanOpenTicketAndHelpdeskTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        Notification::fake();
    }

    public function test_helpdesk_landing_renders_inertia_page(): void
    {
        $response = $this->get('/helpdesk/cek-pengirim');

        $response->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Helpdesk/HelpdeskLanding')
                ->has('featuredQuestions')
                ->has('votedIds')
            );
    }

    public function test_karyawan_lookup_normalizes_kode_karyawan_and_sanitizes_invalid_email(): void
    {
        $employee = User::factory()->create([
            'username' => 'pegawai_uji_9981',
            'name' => 'Pegawai Uji',
            'kode_karyawan' => 'AVI - 9981',
            'email' => '-',
            'unit' => 'Cinere',
            'jenjang' => 'SD',
            'departemen' => 'Guru',
            'jabatan' => 'Guru Kelas',
            'no_hp' => null,
        ]);

        $response = $this->postJson('/helpdesk/get-karyawan-by-kode', [
            'kode_karyawan' => 'avi9981',
        ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $employee->id,
                    'name' => 'Pegawai Uji',
                    'kode_karyawan' => 'AVI - 9981',
                    'email' => '',
                ],
            ]);
    }

    public function test_karyawan_can_submit_track_and_rate_ticket_from_public_helpdesk(): void
    {
        $employee = User::factory()->create([
            'username' => 'guru_uji_9982',
            'name' => 'Guru Uji',
            'kode_karyawan' => 'AVI - 9982',
            'email' => 'guru.uji@sekolah-avicenna.sch.id',
            'unit' => 'Jagakarsa',
            'jenjang' => 'SD',
            'departemen' => 'Guru',
            'jabatan' => 'Guru Kelas',
            'no_hp' => null,
        ]);

        $storeRes = $this->post('/helpdesk/store-tiket', [
            'pengirim' => 'Karyawan',
            'kode_karyawan' => 'AVI-9982',
            'email' => 'guru.uji@sekolah-avicenna.sch.id',
            'no_hp' => '081234567890',
            'judul_kendala' => 'Proyektor kelas 5A mati',
            'departemen' => 'Departemen IT',
            'masalah_dept' => 'Hardware',
            'lokasi_kendala' => 'Jagakarsa',
            'detail_kendala' => 'Proyektor tidak menyala sejak jam pertama.',
        ]);

        $tiket = TiketKaryawan::where('user_id', $employee->id)->latest('id')->first();
        $this->assertNotNull($tiket);
        $this->assertSame('helpdesk', $tiket->source);
        $this->assertSame('081234567890', $tiket->no_hp);
        $this->assertSame('081234567890', $employee->fresh()->no_hp);

        $storeRes->assertRedirect(route('helpdesk.home.tiket-show', ['tiket' => $tiket->no_tiket]));

        $this->post('/helpdesk/pencarian-tiket', [
            'no_tiket' => $tiket->no_tiket,
            'email' => 'guru.uji@sekolah-avicenna.sch.id',
        ])->assertRedirect(route('helpdesk.home.tiket-show', ['tiket' => $tiket->no_tiket]));

        $this->get(route('helpdesk.home.tiket-show', ['tiket' => $tiket->no_tiket]))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Helpdesk/HelpdeskTicketDetail')
                ->where('tiket.no_tiket', $tiket->no_tiket)
                ->where('tiket.type', 'karyawan')
            );

        $this->post(route('helpdesk.home.kepuasan-store', ['tiket' => $tiket->no_tiket]), [
            'rating' => 5,
            'deskripsi_penilaian' => 'Respon sangat cepat.',
        ])->assertRedirect();

        $tiket->refresh();
        $this->assertSame(5, $tiket->rating);
        $this->assertSame('Selesai', $tiket->status);
    }

    public function test_internal_employee_role_can_create_ticket_add_progres_and_unauthorized_update_is_blocked(): void
    {
        $wakakurRole = Role::firstOrCreate(['name' => 'wakakur', 'guard_name' => 'web']);
        $createPerm = Permission::firstOrCreate(['name' => 'create-tiket-karyawan', 'guard_name' => 'web']);
        $viewPerm = Permission::firstOrCreate(['name' => 'view-tiket-karyawan', 'guard_name' => 'web']);
        $wakakurRole->givePermissionTo([$createPerm, $viewPerm]);

        $wakakur = User::factory()->create([
            'username' => 'wakakur_uji_9983',
            'unit' => 'Cinere',
            'jenjang' => 'SMP',
            'departemen' => 'Kurikulum',
            'jabatan' => 'Wakil Kurikulum',
        ]);
        $wakakur->assignRole($wakakurRole);

        $otherEmployee = User::factory()->create([
            'username' => 'other_uji_9984',
            'unit' => 'Cinere',
            'jenjang' => 'SMP',
            'departemen' => 'Kurikulum',
            'jabatan' => 'Guru',
        ]);
        $otherEmployee->assignRole($wakakurRole);

        Departement::firstOrCreate(
            ['nama_dept' => 'Departemen IT'],
            ['deskripsi_dept' => 'IT Support', 'koor_id' => $wakakur->id]
        );

        $this->actingAs($wakakur)
            ->post('/dashboard/aqr/tiket-karyawan', [
                'judul_kendala' => 'WiFi ruang guru lambat',
                'departemen' => 'Departemen IT',
                'masalah_dept' => 'Jaringan',
                'lokasi_kendala' => 'Cinere',
                'detail_kendala' => 'Koneksi sering putus.',
            ])
            ->assertRedirect(route('dashboard.aqr.tiket-karyawan.index'));

        $tiket = TiketKaryawan::where('user_id', $wakakur->id)->latest('id')->first();
        $this->assertNotNull($tiket);

        $this->actingAs($wakakur)
            ->post("/dashboard/aqr/tiket-karyawan/{$tiket->id}/progres", [
                'keterangan' => 'Sudah dicoba restart router tapi masih lambat.',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('progres_tiket_karyawans', [
            'tiket_karyawan_id' => $tiket->id,
            'user_id' => $wakakur->id,
        ]);

        // Karyawan lain tanpa monitor-all dan bukan PIC tidak boleh mengubah status tiket orang lain
        $this->actingAs($otherEmployee)
            ->put("/dashboard/aqr/tiket-karyawan/{$tiket->id}", [
                'status' => 'Selesai',
            ])
            ->assertStatus(403);
    }
}
