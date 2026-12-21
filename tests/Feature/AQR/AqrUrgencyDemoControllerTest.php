<?php

namespace Tests\Feature\AQR;

use App\Models\AqrOption;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AqrUrgencyDemoControllerTest extends TestCase
{
    use DatabaseTransactions;

    public function test_public_urgency_demo_page_renders_with_ml_metadata_and_sd_sma_summary(): void
    {
        AqrOption::firstOrCreate(
            ['nama_option' => 'Kerusakan Fasilitas'],
            ['kategori_pic' => 'Kepala TU', 'is_aktif' => true, 'base_urgency_weight' => 0.58]
        );

        $response = $this->get('/helpdesk/urgency-demo?jenjang=SMA');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/UrgencyDemo/AqrUrgencyDemoIndex')
                ->where('mode', 'public')
                ->where('selectedJenjang', 'SMA')
                ->has('measuredOptions')
                ->has('summary.level_distribution', 5)
                ->has('topFrequentByJenjang.SD')
                ->has('topFrequentByJenjang.SMP')
                ->has('topFrequentByJenjang.SMA')
                ->where('modelMetadata.range', [-1, 1])
            );
    }

    public function test_invalid_jenjang_query_falls_back_cleanly_to_all_sd_sma(): void
    {
        $response = $this->get('/helpdesk/urgency-demo?jenjang=TK');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/UrgencyDemo/AqrUrgencyDemoIndex')
                ->where('selectedJenjang', 'ALL')
            );
    }

    public function test_simulate_endpoint_calculates_score_in_minus_one_to_one_and_auto_detects_option(): void
    {
        AqrOption::firstOrCreate(
            ['nama_option' => 'Perundungan (Bullying) , kekerasan dan pelecehan seksual'],
            ['kategori_pic' => 'Psikolog', 'is_aktif' => true, 'base_urgency_weight' => 0.94]
        );

        $postResponse = $this->from('/helpdesk/urgency-demo')
            ->post('/helpdesk/urgency-demo/simulate', [
                'option_id' => null,
                'jenjang' => 'SMP',
                'judul_kendala' => 'Laporan darurat perundungan bullying fisik kelas 8',
                'detail_kendala' => 'Siswa mengalami intimidasi, ancaman kekerasan, dan trauma berat hingga takut masuk sekolah.',
                'sim_frequency' => 18,
                'sim_open_ratio' => 85,
                'sim_avg_rating' => 1.8,
            ]);

        $postResponse->assertRedirect('/helpdesk/urgency-demo');
        $result = session('simulation_result');

        $this->assertIsArray($result);
        $this->assertSame('SMP', $result['jenjang']);
        $this->assertGreaterThanOrEqual(-1.0, $result['urgency_score']);
        $this->assertLessThanOrEqual(1.0, $result['urgency_score']);
        $this->assertGreaterThan(0.65, $result['urgency_score']);
        $this->assertGreaterThanOrEqual(4, $result['scale']['level']);
        $this->assertNotEmpty($result['recommended_options']);
    }

    public function test_simulate_endpoint_rejects_non_sd_sma_jenjang_and_out_of_bounds_inputs(): void
    {
        $response = $this->from('/helpdesk/urgency-demo')
            ->post('/helpdesk/urgency-demo/simulate', [
                'jenjang' => 'KB',
                'judul_kendala' => '',
                'detail_kendala' => '',
                'sim_frequency' => -5,
                'sim_open_ratio' => 150,
                'sim_avg_rating' => 9,
            ]);

        $response->assertRedirect('/helpdesk/urgency-demo')
            ->assertSessionHasErrors([
                'jenjang',
                'judul_kendala',
                'detail_kendala',
                'sim_frequency',
                'sim_open_ratio',
                'sim_avg_rating',
            ]);
    }

    public function test_authenticated_dashboard_demo_recalculate_and_aqr_option_crud_persist_urgency(): void
    {
        $superAdminRole = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
        $admin = User::factory()->create([
            'username' => 'admin_urgency_test_991',
            'unit' => 'Cinere',
            'jenjang' => 'SMA',
            'departemen' => 'Humas',
            'jabatan' => 'Staff Humas',
        ]);
        $admin->assignRole($superAdminRole);

        // Guest tidak boleh memicu penulisan recalculate DB
        $this->post('/dashboard/aqr/urgency-demo/recalculate')
            ->assertRedirect('/login');

        // Authenticated user dapat membuka dashboard demo & sinkronisasi skor DB
        $this->actingAs($admin)
            ->get('/dashboard/aqr/urgency-demo')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/UrgencyDemo/AqrUrgencyDemoIndex')
                ->where('mode', 'dashboard')
            );

        $this->actingAs($admin)
            ->from('/dashboard/aqr/urgency-demo')
            ->post('/dashboard/aqr/urgency-demo/recalculate')
            ->assertRedirect('/dashboard/aqr/urgency-demo')
            ->assertSessionHas('success');

        // Pembuatan AqrOption baru otomatis menghitung skor [-1..1] dan level urgensi
        $this->actingAs($admin)
            ->post('/aqr-option', [
                'nama_option' => 'Keamanan Laboratorium Kimia SMA Uji',
                'kategori_pic' => 'Kepala Sekolah',
                'base_urgency_weight' => 0.78,
                'jenjang_fokus' => 'SMA',
            ])
            ->assertRedirect(route('aqr-option.index'));

        $created = AqrOption::where('nama_option', 'Keamanan Laboratorium Kimia SMA Uji')->first();
        $this->assertNotNull($created);
        $this->assertEqualsWithDelta(0.78, $created->base_urgency_weight, 0.001);
        $this->assertGreaterThanOrEqual(-1.0, $created->urgency_score);
        $this->assertLessThanOrEqual(1.0, $created->urgency_score);
        $this->assertNotEmpty($created->urgency_level);
        $this->assertNotNull($created->last_measured_at);

        // Halaman index AQR Option merender daftar terukur beserta ringkasan urgensi
        $this->actingAs($admin)
            ->get('/aqr-option')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQROption/Index')
                ->has('aqrOptions')
                ->has('urgencySummary')
                ->has('urgencyScales', 5)
            );

        // Update bobot dasar memperbarui skor dan skala level urgensi
        $this->actingAs($admin)
            ->put("/aqr-option/{$created->id}", [
                'nama_option' => 'Informasi Jadwal Laboratorium Rutin Uji',
                'kategori_pic' => 'Kepala TU',
                'is_aktif' => true,
                'base_urgency_weight' => -0.82,
                'jenjang_fokus' => 'SD,SMP,SMA',
            ])
            ->assertRedirect(route('aqr-option.index'));

        $created->refresh();
        $this->assertLessThan(0.0, $created->urgency_score);
    }
}
