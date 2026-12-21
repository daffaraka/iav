<?php

namespace Tests\Unit\AQR;

use App\Models\AqrOption;
use App\Models\Tiket;
use App\Services\AqrUrgencyMeasurementService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class AqrUrgencyMeasurementServiceTest extends TestCase
{
    use DatabaseTransactions;

    private AqrUrgencyMeasurementService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(AqrUrgencyMeasurementService::class);
    }

    public function test_clamp_score_handles_boundaries_nan_and_infinity(): void
    {
        $this->assertSame(-1.0, AqrOption::clampScore(-5.25));
        $this->assertSame(1.0, AqrOption::clampScore(9.99));
        $this->assertSame(0.0, AqrOption::clampScore(NAN));
        $this->assertSame(0.0, AqrOption::clampScore(INF));
        $this->assertSame(0.4568, AqrOption::clampScore(0.456789));
    }

    public function test_urgency_scale_maps_all_five_levels_and_exact_boundaries(): void
    {
        $this->assertSame(1, AqrOption::resolveUrgencyScale(-1.00)['level']);
        $this->assertSame(1, AqrOption::resolveUrgencyScale(-0.4501)['level']);
        $this->assertSame(2, AqrOption::resolveUrgencyScale(-0.45)['level']);
        $this->assertSame(2, AqrOption::resolveUrgencyScale(-0.0001)['level']);
        $this->assertSame(3, AqrOption::resolveUrgencyScale(0.00)['level']);
        $this->assertSame(3, AqrOption::resolveUrgencyScale(0.3999)['level']);
        $this->assertSame(4, AqrOption::resolveUrgencyScale(0.40)['level']);
        $this->assertSame(4, AqrOption::resolveUrgencyScale(0.7199)['level']);
        $this->assertSame(5, AqrOption::resolveUrgencyScale(0.72)['level']);
        $this->assertSame(5, AqrOption::resolveUrgencyScale(1.00)['level']);
    }

    public function test_tfidf_cosine_polarity_separates_urgent_and_routine_school_texts(): void
    {
        $empty = $this->service->scoreTextTfIdfCosine('   ');
        $this->assertSame(0.0, $empty['score']);

        $urgent = $this->service->scoreTextTfIdfCosine(
            'Kasus perundungan bullying dan kekerasan fisik menyebabkan siswa SMP trauma serta takut ke sekolah'
        );
        $routine = $this->service->scoreTextTfIdfCosine(
            'Mohon informasi jadwal pengambilan kwitansi konfirmasi pembayaran SPP dan brosur pendaftaran'
        );

        $this->assertGreaterThan(0.50, $urgent['score']);
        $this->assertLessThan(-0.30, $routine['score']);
        $this->assertLessThanOrEqual(1.0, $urgent['score']);
        $this->assertGreaterThanOrEqual(-1.0, $routine['score']);
        $this->assertContains('bullying', $urgent['matched_urgent_terms']);
        $this->assertContains('kwitansi', $routine['matched_routine_terms']);
    }

    public function test_tanh_margin_activation_always_stays_in_minus_one_to_one(): void
    {
        $maxCase = $this->service->computeTanhMarginScore([
            'base_prior' => 1.0,
            'frequency_signal' => 1.0,
            'nlp_severity' => 1.0,
            'backlog_pressure' => 1.0,
            'context_escalation' => 1.0,
        ]);

        $minCase = $this->service->computeTanhMarginScore([
            'base_prior' => -1.0,
            'frequency_signal' => -1.0,
            'nlp_severity' => -1.0,
            'backlog_pressure' => -1.0,
            'context_escalation' => -1.0,
        ]);

        $neutralCase = $this->service->computeTanhMarginScore([
            'base_prior' => 0.0,
            'frequency_signal' => 0.0,
            'nlp_severity' => 0.0,
            'backlog_pressure' => 0.0,
            'context_escalation' => 0.0,
        ]);

        $this->assertGreaterThan(0.90, $maxCase['urgency_score']);
        $this->assertLessThanOrEqual(1.0, $maxCase['urgency_score']);
        $this->assertSame(5, $maxCase['scale']['level']);

        $this->assertLessThan(-0.90, $minCase['urgency_score']);
        $this->assertGreaterThanOrEqual(-1.0, $minCase['urgency_score']);
        $this->assertSame(1, $minCase['scale']['level']);

        $this->assertSame(0.0, $neutralCase['urgency_score']);
        $this->assertSame(3, $neutralCase['scale']['level']);
    }

    public function test_measure_option_filters_only_sd_smp_sma_and_matches_fallback_masalah_dept(): void
    {
        $criticalOption = AqrOption::create([
            'nama_option' => 'Uji Perundungan Bullying Unit Test',
            'kategori_pic' => 'Psikolog',
            'is_aktif' => true,
            'base_urgency_weight' => 0.94,
        ]);

        $routineOption = AqrOption::create([
            'nama_option' => 'Uji Informasi Kwitansi SPP Unit Test',
            'kategori_pic' => 'Kepala TU',
            'is_aktif' => true,
            'base_urgency_weight' => -0.75,
        ]);

        // Tiket SD via explicit jenjang + option_id
        Tiket::create([
            'judul_kendala' => 'Indikasi bullying fisik di kelas 5',
            'detail_kendala' => 'Siswa menangis karena intimidasi dan pemukulan saat istirahat',
            'jenjang' => 'SD',
            'lokasi_kendala' => 'SD Avicenna Cinere',
            'status' => 'New',
            'pengirim' => 'Warga Sekolah',
            'option_id' => $criticalOption->id,
            'masalah_dept' => $criticalOption->nama_option,
        ]);

        // Tiket SMP via null jenjang (inferred from lokasi_kendala) + null option_id (inferred from masalah_dept)
        Tiket::create([
            'judul_kendala' => 'Cyberbullying grup siswa SMP',
            'detail_kendala' => 'Ancaman verbal di grup kelas membuat siswa trauma',
            'jenjang' => null,
            'lokasi_kendala' => 'SMP Avicenna Jagakarsa',
            'status' => 'New',
            'pengirim' => 'Warga Sekolah',
            'option_id' => null,
            'masalah_dept' => $criticalOption->nama_option,
        ]);

        // Tiket TK (harus diabaikan oleh pengukuran fokus SD-SMA!)
        Tiket::create([
            'judul_kendala' => 'Laporan TK yang di luar fokus SD-SMA',
            'detail_kendala' => 'Contoh laporan TK',
            'jenjang' => 'TK',
            'lokasi_kendala' => 'TK Avicenna Pamulang',
            'status' => 'New',
            'pengirim' => 'Warga Sekolah',
            'option_id' => $criticalOption->id,
        ]);

        // Tiket SMA rutin yang sudah selesai dengan rating tinggi
        Tiket::create([
            'judul_kendala' => 'Permintaan kwitansi konfirmasi pembayaran SPP',
            'detail_kendala' => 'Mohon informasi bukti pembayaran SPP semester',
            'jenjang' => 'SMA',
            'lokasi_kendala' => 'SMA Avicenna Cinere',
            'status' => 'Selesai',
            'rating' => 5,
            'pengirim' => 'Warga Sekolah',
            'option_id' => $routineOption->id,
        ]);

        $criticalMeasured = $criticalOption->measureUrgency();
        $routineMeasured = $routineOption->measureUrgency();

        $this->assertSame(2, $criticalMeasured['ticket_stats']['total_sd_sma']);
        $this->assertSame(1, $criticalMeasured['ticket_stats']['sd_count']);
        $this->assertSame(1, $criticalMeasured['ticket_stats']['smp_count']);
        $this->assertSame(0, $criticalMeasured['ticket_stats']['sma_count']);

        $this->assertGreaterThan(0.55, $criticalMeasured['urgency_score']);
        $this->assertLessThan(-0.45, $routineMeasured['urgency_score']);
        $this->assertGreaterThan($routineMeasured['urgency_score'], $criticalMeasured['urgency_score']);
    }
}
