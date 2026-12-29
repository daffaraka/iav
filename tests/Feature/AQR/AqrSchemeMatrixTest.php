<?php

namespace Tests\Feature\AQR;

use App\Models\AqrOption;
use App\Models\Departement;
use App\Models\Tiket;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AqrSchemeMatrixTest extends TestCase
{
    use DatabaseTransactions;

    private int $seq = 1;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        Notification::fake();
    }

    /* =========================================================================
     | 1. SKEMA PER JENJANG (KB, TK, SD, SMP, SMA, Fallback & Ekstraksi)
     * ========================================================================= */

    public function test_j01_receivers_match_specific_jenjang_and_unit(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);

        $kepsekSd = $this->createEmployee('TestUnitJenjang', 'SD', 'Kepala Sekolah', $kepsekRole);
        $kepsekSmp = $this->createEmployee('TestUnitJenjang', 'SMP', 'Kepala Sekolah', $kepsekRole);

        $option = $this->createOption('Uji J01 KBM', 'Kepala Sekolah');

        $tiketSd = $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestUnitJenjang',
            'jenjang' => 'SD',
            'lokasi_kendala' => 'SD Avicenna TestUnitJenjang',
        ]);

        $receiverIds = $tiketSd->getProblemReceivers()->pluck('id')->all();

        $this->assertContains($kepsekSd->id, $receiverIds);
        $this->assertNotContains($kepsekSmp->id, $receiverIds);
    }

    public function test_j02_receivers_fallback_to_same_unit_when_jenjang_missing(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);

        $kepsekSma = $this->createEmployee('TestUnitFallback', 'SMA', 'Kepala Sekolah', $kepsekRole);
        $option = $this->createOption('Uji J02 Fallback', 'Kepala Sekolah');

        $tiketTk = $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestUnitFallback',
            'jenjang' => 'TK',
            'lokasi_kendala' => 'TK Avicenna TestUnitFallback',
        ]);

        $receiverIds = $tiketTk->getProblemReceivers()->pluck('id')->all();

        $this->assertContains($kepsekSma->id, $receiverIds);
    }

    public function test_j03_extracts_jenjang_and_unit_from_lokasi_kendala_when_empty(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);

        $kepsekSma = $this->createEmployee('TestExtractUnit', 'SMA', 'Kepala Sekolah', $kepsekRole);
        $kepsekSmp = $this->createEmployee('TestExtractUnit', 'SMP', 'Kepala Sekolah', $kepsekRole);
        $option = $this->createOption('Uji J03 Extract', 'Kepala Sekolah');

        $tiket = $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => null,
            'jenjang' => null,
            'lokasi_kendala' => 'SMA Avicenna TestExtractUnit',
        ]);

        $receiverIds = $tiket->getProblemReceivers()->pluck('id')->all();

        $this->assertContains($kepsekSma->id, $receiverIds);
        $this->assertNotContains($kepsekSmp->id, $receiverIds);
    }

    public function test_j04_psikolog_non_bps_dashboard_isolated_by_jenjang_and_unit(): void
    {
        $psikologRole = Role::firstOrCreate(['name' => 'psikolog', 'guard_name' => 'web']);
        $psikologSd = $this->createEmployee('TestUnitPsi', 'SD', 'Psikolog', $psikologRole);

        $option = $this->createOption('Uji J04 Bullying', 'Psikolog');

        $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestUnitPsi',
            'jenjang' => 'SD',
            'status' => 'New',
        ]);
        $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestUnitPsi',
            'jenjang' => 'SMP',
            'status' => 'New',
        ]);

        $this->actingAs($psikologSd)
            ->get('/dashboard/aqr')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/dashboard-aqr')
                ->where('stats.new', 1)
                ->where('stats.total', 1)
            );
    }

    public function test_j05_aqr_option_urgency_score_clamped_in_ml_domain(): void
    {
        $optionHigh = $this->createOption('Uji J05 Bullying Berat', 'Psikolog', [
            'base_urgency_weight' => 2.5,
        ]);
        $optionLow = $this->createOption('Uji J05 Informasi Umum', 'Kepala TU', [
            'base_urgency_weight' => -2.5,
        ]);

        $this->assertSame(1.0, (float) $optionHigh->urgency_score);
        $this->assertSame(-1.0, (float) $optionLow->urgency_score);
        $this->assertSame('SD,SMP,SMA', $optionHigh->jenjang_fokus);
    }

    /* =========================================================================
     | 2. SKEMA PER UNIT (Cinere, Jagakarsa, Pamulang, BPS)
     * ========================================================================= */

    public function test_u01_kepsek_dashboard_isolated_by_unit(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $kepsekCinere = $this->createEmployee('TestCinereIso', 'SMP', 'Kepala Sekolah', $kepsekRole);

        $option = $this->createOption('Uji U01 Unit Iso', 'Kepala Sekolah');

        $beforeCinere = Tiket::whereHas('option', fn ($q) => $q->where('kategori_pic', 'Kepala Sekolah'))
            ->where('lokasi_sekolah', 'TestCinereIso')
            ->where('status', 'Proses')
            ->count();

        $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestCinereIso',
            'jenjang' => 'SMP',
            'status' => 'Proses',
        ]);
        $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestJagakarsaIso',
            'jenjang' => 'SMP',
            'status' => 'Proses',
        ]);
        $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestPamulangIso',
            'jenjang' => 'SMP',
            'status' => 'Proses',
        ]);

        $this->actingAs($kepsekCinere)
            ->get('/dashboard/aqr')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/dashboard-aqr')
                ->where('stats.proses', $beforeCinere + 1)
            );
    }

    public function test_u02_auto_assigned_tu_maps_known_units_and_returns_null_for_unknown(): void
    {
        $option = $this->createOption('Uji U02 Auto TU', 'Kepala TU');

        $unknownUnitTiket = $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'UnitTidakDikenal',
            'jenjang' => 'SD',
        ]);

        $this->assertNull($unknownUnitTiket->getAutoAssignedTU());

        $tuRole = Role::firstOrCreate(['name' => 'tu', 'guard_name' => 'web']);
        $mappedCinere = User::whereIn('employee_code', ['AVI-0052', 'AVI-0085'])->first();
        if (!$mappedCinere) {
            $mappedCinere = $this->createEmployee('Cinere', 'SD', 'TU', $tuRole, ['employee_code' => 'AVI-0052']);
        } elseif (!$mappedCinere->hasRole('tu')) {
            $mappedCinere->assignRole($tuRole);
        }

        $cinereTiket = $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'Cinere',
            'jenjang' => 'SD',
        ]);

        $autoTu = $cinereTiket->getAutoAssignedTU();
        $this->assertNotNull($autoTu);
        $this->assertContains($autoTu->employee_code, ['AVI-0052', 'AVI-0085']);
    }

    public function test_u03_psikolog_bps_sees_all_units_and_jenjang(): void
    {
        $psikologRole = Role::firstOrCreate(['name' => 'psikolog', 'guard_name' => 'web']);
        $psikologBps = $this->createEmployee('BPS', 'BPS', 'Psikolog', $psikologRole);

        $option = $this->createOption('Uji U03 Psi BPS', 'Psikolog');

        $beforeTotal = Tiket::whereHas('option', fn ($q) => $q->where('kategori_pic', 'Psikolog'))->count();

        $this->createTicket(['option_id' => $option->id, 'lokasi_sekolah' => 'TestUnitA', 'jenjang' => 'SD', 'status' => 'New']);
        $this->createTicket(['option_id' => $option->id, 'lokasi_sekolah' => 'TestUnitB', 'jenjang' => 'SMA', 'status' => 'New']);

        $this->actingAs($psikologBps)
            ->get('/dashboard/aqr')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/dashboard-aqr')
                ->where('stats.total', $beforeTotal + 2)
            );
    }

    /* =========================================================================
     | 3. SKEMA PER PROBLEM (AqrOption, Kategori PIC, Urgensi, Status Aktif)
     * ========================================================================= */

    public function test_p01_p02_p03_problem_categories_route_to_matching_roles(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $ktuRole = Role::firstOrCreate(['name' => 'kepala-tata-usaha', 'guard_name' => 'web']);
        $psikologRole = Role::firstOrCreate(['name' => 'psikolog', 'guard_name' => 'web']);

        $unit = 'TestProblemUnit';
        $kepsek = $this->createEmployee($unit, 'SD', 'Kepala Sekolah', $kepsekRole);
        $ktu = $this->createEmployee($unit, 'SD', 'Kepala TU', $ktuRole);
        $psikolog = $this->createEmployee($unit, 'SD', 'Psikolog', $psikologRole);

        $optKepsek = $this->createOption('Uji P01 Akademik', 'Kepala Sekolah');
        $optTu = $this->createOption('Uji P02 Pembayaran', 'Kepala TU');
        $optPsi = $this->createOption('Uji P03 Konseling', 'Psikolog');

        $tKepsek = $this->createTicket(['option_id' => $optKepsek->id, 'lokasi_sekolah' => $unit, 'jenjang' => 'SD']);
        $tTu = $this->createTicket(['option_id' => $optTu->id, 'lokasi_sekolah' => $unit, 'jenjang' => 'SD']);
        $tPsi = $this->createTicket(['option_id' => $optPsi->id, 'lokasi_sekolah' => $unit, 'jenjang' => 'SD']);

        $this->assertContains($kepsek->id, $tKepsek->getProblemReceivers()->pluck('id')->all());
        $this->assertNotContains($ktu->id, $tKepsek->getProblemReceivers()->pluck('id')->all());

        $this->assertContains($ktu->id, $tTu->getProblemReceivers()->pluck('id')->all());
        $this->assertNotContains($kepsek->id, $tTu->getProblemReceivers()->pluck('id')->all());

        $this->assertContains($psikolog->id, $tPsi->getProblemReceivers()->pluck('id')->all());
        $this->assertNotContains($ktu->id, $tPsi->getProblemReceivers()->pluck('id')->all());
    }

    public function test_p04_infer_default_base_weight_matches_problem_severity(): void
    {
        $this->assertSame(0.94, AqrOption::inferDefaultBaseWeight('Bullying Siswa', 'Psikolog'));
        $this->assertSame(0.82, AqrOption::inferDefaultBaseWeight('Keamanan Gerbang', 'Kepala Sekolah'));
        $this->assertSame(0.58, AqrOption::inferDefaultBaseWeight('Air & Listrik', 'Sarpras'));
        $this->assertSame(0.42, AqrOption::inferDefaultBaseWeight('Kegiatan Belajar Mengajar', 'Kepala Sekolah'));
        $this->assertSame(0.24, AqrOption::inferDefaultBaseWeight('Kedisiplinan Kantin', 'Kepala Sekolah'));
        $this->assertSame(-0.72, AqrOption::inferDefaultBaseWeight('Informasi Umum', 'Kepala TU'));
    }

    public function test_p05_active_scope_excludes_inactive_options(): void
    {
        $active = $this->createOption('Uji P05 Aktif', 'Kepala TU', ['is_aktif' => true]);
        $inactive = $this->createOption('Uji P05 Nonaktif', 'Kepala TU', ['is_aktif' => false]);

        $ids = AqrOption::active()->whereIn('id', [$active->id, $inactive->id])->pluck('id')->all();

        $this->assertContains($active->id, $ids);
        $this->assertNotContains($inactive->id, $ids);
    }

    public function test_p06_humas_only_sees_masyarakat_umum_tickets(): void
    {
        $humasRole = Role::firstOrCreate(['name' => 'humas', 'guard_name' => 'web']);
        $humas = $this->createEmployee('BPS', 'BPS', 'Humas', $humasRole);

        $option = $this->createOption('Uji P06 Pengirim', 'Kepala Sekolah');

        $beforePublic = Tiket::where('pengirim', 'Masyarakat Umum')->where('status', 'New')->count();

        $this->createTicket(['option_id' => $option->id, 'pengirim' => 'Masyarakat Umum', 'status' => 'New']);
        $this->createTicket(['option_id' => $option->id, 'pengirim' => 'Warga Sekolah', 'status' => 'New']);

        $this->actingAs($humas)
            ->get('/dashboard/aqr')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/dashboard-aqr')
                ->where('stats.new', $beforePublic + 1)
            );
    }

    /* =========================================================================
     | 4. SKEMA PER PIC (Role Dashboard, totalTiket, Direct PIC Deduplication)
     * ========================================================================= */

    public function test_pic01_regular_pic_only_sees_own_assigned_tickets_in_unit(): void
    {
        $guruRole = Role::firstOrCreate(['name' => 'guru', 'guard_name' => 'web']);
        $picA = $this->createEmployee('TestPicUnit', 'SD', 'Guru', $guruRole);
        $picB = $this->createEmployee('TestPicUnit', 'SD', 'Guru', $guruRole);

        $option = $this->createOption('Uji PIC01 Own', 'Kepala Sekolah');

        $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestPicUnit',
            'jenjang' => 'SD',
            'pic_id' => $picA->id,
            'status' => 'New',
        ]);
        $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestPicUnit',
            'jenjang' => 'SD',
            'pic_id' => $picB->id,
            'status' => 'New',
        ]);

        $this->actingAs($picA)
            ->get('/dashboard/aqr')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/dashboard-aqr')
                ->where('stats.new', 1)
                ->where('stats.total', 1)
            );
    }

    public function test_pic02_kepala_sekolah_total_tiket_currently_excludes_new(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $kepsek = $this->createEmployee('TestKepsekTotal', 'SD', 'Kepala Sekolah', $kepsekRole);

        $option = $this->createOption('Uji PIC02 Total', 'Kepala Sekolah');

        $this->createTicket(['option_id' => $option->id, 'lokasi_sekolah' => 'TestKepsekTotal', 'jenjang' => 'SD', 'status' => 'New']);
        $this->createTicket(['option_id' => $option->id, 'lokasi_sekolah' => 'TestKepsekTotal', 'jenjang' => 'SD', 'status' => 'Proses']);
        $this->createTicket(['option_id' => $option->id, 'lokasi_sekolah' => 'TestKepsekTotal', 'jenjang' => 'SD', 'status' => 'Selesai']);

        // AQRController sekarang menghitung total = new + proses + closed secara konsisten untuk semua role
        $this->actingAs($kepsek)
            ->get('/dashboard/aqr')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/dashboard-aqr')
                ->where('stats.new', 1)
                ->where('stats.proses', 1)
                ->where('stats.closed', 1)
                ->where('stats.total', 3)
            );
    }

    public function test_bps_ga_kadept_sees_all_kepala_tu_tickets_but_not_psikolog(): void
    {
        $kadeptRole = Role::firstOrCreate(['name' => 'kadept', 'guard_name' => 'web']);
        $staffRole = Role::firstOrCreate(['name' => 'staff', 'guard_name' => 'web']);

        $gaKadept = $this->createEmployee('BPS', 'BPS', 'Kepala Departemen Procurement & General Affair', $kadeptRole, [
            'departemen' => 'Operasional',
        ]);
        $gaKadept->assignRole($staffRole);
        $finOwner = $this->createEmployee('BPS', 'BPS', 'Koord. Bid Keuangan', $staffRole, [
            'departemen' => 'Keuangan',
        ]);

        $gaDept = Departement::create([
            'nama_dept' => 'Uji Dept GA ' . uniqid(),
            'deskripsi_dept' => 'GA',
            'koor_id' => $gaKadept->id,
        ]);
        $finDept = Departement::create([
            'nama_dept' => 'Uji Dept Keuangan ' . uniqid(),
            'deskripsi_dept' => 'Keuangan',
            'koor_id' => $finOwner->id,
        ]);
        $gaKadept->update(['dept_id' => $gaDept->id]);

        $optGa = $this->createOption('Uji GA Opsi', 'Kepala TU', ['departement_id' => $gaDept->id]);
        $optFin = $this->createOption('Uji Fin Opsi', 'Kepala TU', ['departement_id' => $finDept->id]);
        $optPsi = $this->createOption('Uji Psi Opsi', 'Psikolog', ['departement_id' => null]);

        $beforeTuCount = Tiket::whereHas('option', fn ($q) => $q->where('kategori_pic', 'Kepala TU'))->count();

        $tGa = $this->createTicket(['option_id' => $optGa->id, 'lokasi_sekolah' => 'Cinere', 'jenjang' => 'SMP', 'status' => 'New']);
        $tFin = $this->createTicket(['option_id' => $optFin->id, 'lokasi_sekolah' => 'Jagakarsa', 'jenjang' => 'SD', 'status' => 'New']);
        $tPsi = $this->createTicket(['option_id' => $optPsi->id, 'lokasi_sekolah' => 'Pamulang', 'jenjang' => 'KB-TK', 'status' => 'New']);

        // Kadept GA membawahi seluruh Kepala TU lintas unit
        $this->actingAs($gaKadept)
            ->get('/dashboard/aqr')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/dashboard-aqr')
                ->where('stats.total', $beforeTuCount + 2)
                ->where('canSeeNewTickets', true)
            );

        $this->actingAs($gaKadept)
            ->get('/dashboard/aqr/tiket')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-index')
                ->where('tikets', function ($tikets) use ($tGa, $tFin, $tPsi) {
                    $ids = collect($tikets)->pluck('id');
                    return $ids->contains($tGa->id) && $ids->contains($tFin->id) && !$ids->contains($tPsi->id);
                })
            );

        // Psikolog / Bullying tetap wajib 403; seluruh tiket Kepala TU boleh dibuka
        $this->actingAs($gaKadept)->get("/dashboard/aqr/tiket/{$tFin->id}")->assertOk();
        $this->actingAs($gaKadept)->get("/dashboard/aqr/tiket/{$tGa->id}")->assertOk();
        $this->actingAs($gaKadept)->get("/dashboard/aqr/tiket/{$tPsi->id}")->assertForbidden();
    }

    public function test_humas_only_sees_masyarakat_umum_on_index_and_show(): void
    {
        $humasRole = Role::firstOrCreate(['name' => 'humas', 'guard_name' => 'web']);
        $humas = $this->createEmployee('Cinere', 'SMA', 'Staf Humas', $humasRole);
        $opt = $this->createOption('Uji Humas Filter', 'Kepala TU');

        $tPublic = $this->createTicket(['option_id' => $opt->id, 'pengirim' => 'Masyarakat Umum', 'lokasi_sekolah' => '', 'status' => 'New']);
        $tWarga = $this->createTicket(['option_id' => $opt->id, 'pengirim' => 'Warga Sekolah', 'lokasi_sekolah' => 'Cinere', 'status' => 'New']);

        $this->actingAs($humas)
            ->get('/dashboard/aqr/tiket')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-index')
                ->where('tikets', function ($tikets) use ($tPublic, $tWarga) {
                    $ids = collect($tikets)->pluck('id');
                    return $ids->contains($tPublic->id) && !$ids->contains($tWarga->id);
                })
            );

        $this->actingAs($humas)->get("/dashboard/aqr/tiket/{$tPublic->id}")->assertOk();
        $this->actingAs($humas)->get("/dashboard/aqr/tiket/{$tWarga->id}")->assertForbidden();
    }

    public function test_bps_multi_dept_coordinator_sees_all_managed_departments_only(): void
    {
        $koorRole = Role::firstOrCreate(['name' => 'koordinator', 'guard_name' => 'web']);
        $koor = $this->createEmployee('BPS', 'BPS', 'Koord. Bid IT & SDM', $koorRole, ['departemen' => 'SDM']);

        $itDept = Departement::create(['nama_dept' => 'Uji Koor IT ' . uniqid(), 'deskripsi_dept' => 'IT', 'koor_id' => $koor->id]);
        $sdmDept = Departement::create(['nama_dept' => 'Uji Koor SDM ' . uniqid(), 'deskripsi_dept' => 'SDM', 'koor_id' => $koor->id]);
        $otherKoor = $this->createEmployee('BPS', 'BPS', 'Koord. Bid Keuangan', $koorRole, ['departemen' => 'Keuangan']);
        $finDept = Departement::create(['nama_dept' => 'Uji Koor Fin ' . uniqid(), 'deskripsi_dept' => 'Keuangan', 'koor_id' => $otherKoor->id]);

        $koor->update(['dept_id' => $sdmDept->id]);

        $optIt = $this->createOption('Uji WiFi', 'Kepala TU', ['departement_id' => $itDept->id]);
        $optSdm = $this->createOption('Uji SDM', 'Kepala Sekolah', ['departement_id' => $sdmDept->id]);
        $optFin = $this->createOption('Uji SPP', 'Kepala TU', ['departement_id' => $finDept->id]);

        $tIt = $this->createTicket(['option_id' => $optIt->id, 'lokasi_sekolah' => 'Cinere', 'jenjang' => 'SD']);
        $tSdm = $this->createTicket(['option_id' => $optSdm->id, 'lokasi_sekolah' => 'Jagakarsa', 'jenjang' => 'SMP']);
        $tFin = $this->createTicket(['option_id' => $optFin->id, 'lokasi_sekolah' => 'Pamulang', 'jenjang' => 'SMA']);

        $this->actingAs($koor)
            ->get('/dashboard/aqr/tiket')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-index')
                ->where('tikets', function ($tikets) use ($tIt, $tSdm, $tFin) {
                    $ids = collect($tikets)->pluck('id');
                    return $ids->contains($tIt->id) && $ids->contains($tSdm->id) && !$ids->contains($tFin->id);
                })
            );

        $this->actingAs($koor)->get("/dashboard/aqr/tiket/{$tFin->id}")->assertForbidden();
    }

    public function test_direktur_sees_all_tickets_across_departments_and_units(): void
    {
        $direkturRole = Role::firstOrCreate(['name' => 'direktur', 'guard_name' => 'web']);
        $direktur = $this->createEmployee('BPS', 'BPS', 'Ketua Yayasan', $direkturRole, ['departemen' => 'Yayasan']);

        $gaDept = Departement::create(['nama_dept' => 'Uji Dir GA ' . uniqid(), 'deskripsi_dept' => 'GA', 'koor_id' => $direktur->id]);
        $optGa = $this->createOption('Uji Dir Opsi GA', 'Kepala TU', ['departement_id' => $gaDept->id]);
        $optPsi = $this->createOption('Uji Dir Opsi Psi', 'Psikolog', ['departement_id' => null]);

        $tGa = $this->createTicket(['option_id' => $optGa->id, 'lokasi_sekolah' => 'Cinere']);
        $tPsi = $this->createTicket(['option_id' => $optPsi->id, 'lokasi_sekolah' => 'Jagakarsa']);

        $this->actingAs($direktur)
            ->get('/dashboard/aqr/tiket')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-index')
                ->where('tikets', function ($tikets) use ($tGa, $tPsi) {
                    $ids = collect($tikets)->pluck('id');
                    return $ids->contains($tGa->id) && $ids->contains($tPsi->id);
                })
            );
    }

    public function test_only_super_admin_can_access_user_and_role_routes(): void
    {
        $superRole = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
        $direkturRole = Role::firstOrCreate(['name' => 'direktur', 'guard_name' => 'web']);
        $koorRole = Role::firstOrCreate(['name' => 'koordinator', 'guard_name' => 'web']);
        $humasRole = Role::firstOrCreate(['name' => 'humas', 'guard_name' => 'web']);

        $super = $this->createEmployee('BPS', 'BPS', 'Admin', $superRole);
        $direktur = $this->createEmployee('BPS', 'BPS', 'Ketua Yayasan', $direkturRole);
        $koor = $this->createEmployee('BPS', 'BPS', 'Koordinator', $koorRole);
        $humas = $this->createEmployee('Cinere', 'SMA', 'Humas', $humasRole);

        $this->actingAs($super)->get('/user')->assertOk();
        $this->actingAs($super)->get('/role')->assertOk();

        foreach ([$direktur, $koor, $humas] as $nonAdmin) {
            $this->actingAs($nonAdmin)->get('/user')->assertForbidden();
            $this->actingAs($nonAdmin)->get('/role')->assertForbidden();
        }
    }

    public function test_kepala_sekolah_isolated_by_jenjang_and_kb_tk_grouped(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $kepsekSd = $this->createEmployee('TestIsoJenjang', 'SD', 'Kepala Sekolah', $kepsekRole);
        $kepsekTk = $this->createEmployee('TestIsoJenjang', 'TK', 'Kepala Sekolah', $kepsekRole);

        $opt = $this->createOption('Uji Iso Kepsek', 'Kepala Sekolah');

        $tKbTk = $this->createTicket(['option_id' => $opt->id, 'lokasi_sekolah' => 'TestIsoJenjang', 'jenjang' => 'KB-TK', 'status' => 'New']);
        $tSd = $this->createTicket(['option_id' => $opt->id, 'lokasi_sekolah' => 'TestIsoJenjang', 'jenjang' => 'SD', 'status' => 'New']);
        $tSmp = $this->createTicket(['option_id' => $opt->id, 'lokasi_sekolah' => 'TestIsoJenjang', 'jenjang' => 'SMP', 'status' => 'New']);

        // SD hanya melihat SD (tidak bypass ke KB-TK / SMP)
        $this->actingAs($kepsekSd)
            ->get('/dashboard/aqr/tiket')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-index')
                ->where('tikets', function ($tikets) use ($tSd, $tKbTk, $tSmp) {
                    $ids = collect($tikets)->pluck('id');
                    return $ids->contains($tSd->id) && !$ids->contains($tKbTk->id) && !$ids->contains($tSmp->id);
                })
            );

        // TK melihat KB-TK (tidak bypass ke SD / SMP)
        $this->actingAs($kepsekTk)
            ->get('/dashboard/aqr/tiket')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AQR/tiket-index')
                ->where('tikets', function ($tikets) use ($tSd, $tKbTk, $tSmp) {
                    $ids = collect($tikets)->pluck('id');
                    return $ids->contains($tKbTk->id) && !$ids->contains($tSd->id) && !$ids->contains($tSmp->id);
                })
            );
    }

    public function test_select_pic_does_not_bypass_to_bps_for_school_unit_users(): void
    {
        $ktuRole = Role::firstOrCreate(['name' => 'kepala-tata-usaha', 'guard_name' => 'web']);
        $ktuUnit = $this->createEmployee('TestSelectUnit', 'SMP', 'Kepala TU', $ktuRole);

        $unitPic = $this->createEmployee('TestSelectUnit', 'SMP', 'Staf Sarpra', $ktuRole, ['departemen' => 'Sarpra']);
        $bpsPic = $this->createEmployee('BPS', 'BPS', 'Staf Sarpra', $ktuRole, ['departemen' => 'Sarpra']);

        $response = $this->actingAs($ktuUnit)
            ->postJson('/helpdesk/get-pic-by-dept', ['departemen' => 'Staf Sarpra'])
            ->assertOk();

        $ids = collect($response->json())->pluck('id');
        $this->assertTrue($ids->contains($unitPic->id));
        $this->assertFalse($ids->contains($bpsPic->id));
    }

    public function test_pic03_direct_pic_is_included_without_duplicates(): void
    {
        $kepsekRole = Role::firstOrCreate(['name' => 'kepala-sekolah', 'guard_name' => 'web']);
        $kepsek = $this->createEmployee('TestDirectPic', 'SMA', 'Kepala Sekolah', $kepsekRole);
        $option = $this->createOption('Uji PIC03 Unique', 'Kepala Sekolah');

        $tiket = $this->createTicket([
            'option_id' => $option->id,
            'lokasi_sekolah' => 'TestDirectPic',
            'jenjang' => 'SMA',
            'pic_id' => $kepsek->id,
        ]);

        $ids = $tiket->getProblemReceivers()->pluck('id');
        $this->assertTrue($ids->contains($kepsek->id));
        $this->assertSame($ids->count(), $ids->unique()->count());
    }

    private function createEmployee(
        string $unit,
        string $jenjang,
        string $jabatan,
        Role $role,
        array $overrides = []
    ): User {
        $n = $this->seq++;
        $user = User::factory()->create(array_merge([
            'username' => "aqr_matrix_{$n}_" . uniqid(),
            'name' => "User Uji Matrix {$n}",
            'unit' => $unit,
            'jenjang' => $jenjang,
            'jabatan' => $jabatan,
            'departemen' => 'Sekolah',
        ], $overrides));

        $user->assignRole($role);

        return $user;
    }

    private function createOption(string $name, string $kategoriPic, array $overrides = []): AqrOption
    {
        return AqrOption::create(array_merge([
            'nama_option' => $name . ' ' . uniqid(),
            'kategori_pic' => $kategoriPic,
            'is_aktif' => true,
        ], $overrides));
    }

    private function createTicket(array $overrides = []): Tiket
    {
        $n = $this->seq++;
        return Tiket::create(array_merge([
            'nama' => "Pelapor Uji {$n}",
            'email' => "pelapor{$n}@example.com",
            'no_hp' => '081234567890',
            'judul_kendala' => "Kendala Uji {$n}",
            'detail_kendala' => "Detail kendala uji nomor {$n}.",
            'lokasi_kendala' => 'SD Avicenna Cinere',
            'lokasi_sekolah' => 'Cinere',
            'jenjang' => 'SD',
            'status' => 'New',
            'pengirim' => 'Warga Sekolah',
        ], $overrides));
    }
}
