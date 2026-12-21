<?php

use App\Models\NewMigration\AuditLog;
use App\Models\User;
use App\Services\SiswaSqlGenerator\SiswaDataNormalizerService;
use App\Services\SiswaSqlGenerator\SiswaSqlBuilderService;
use App\Services\SiswaSqlGenerator\SpreadsheetReaderService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

test('normalizes csv sample row and detects gender, date, phone, kelas, and duplicate inconsistencies', function () {
    $csv = implode("\n", [
        "No\tNama Siswa\tNIS\tNISN\tJenis Kelamin\tTempat\tTanggal Lahir\tAgama\tNama Ayah\tNama Ibu\tAlamat\tNo Telepon\tEmail\tAsal Sekolah\tKelas",
        "1\tAbdul Gadir Alatas\t102261524\t3190776673\tL\tJakarta\t04/07/2019\tIslam\tM Alhasan Alatas\tMustika Zahra\tJLN KARYA BAKTI NO.9 RT 1 RW 6 TUGU TANAH BARU BEJI DEPOK\t81333555717\tabdulgadir0407@gmail.com\tTK Avicenna Jagakarsa\t",
        "2\tAisyah O'Connor\t102261525\t0098765432\tPerempuan\tDepok\t17 Agustus 2018\tislam\tRahmat\tSiti\tJl. Raya No. 1\t+62 812-3456-7890\tAISYAH@GMAIL.COM\tTK Avicenna Jagakarsa\t1A",
        "3\tBima Pratama\t102261526\t3190776675\tLelaki\tTangerang\t07/25/2017\tKristen\tHendra\tDewi\tCinere Blok B\t08119876543 / 081299887766\tbima@gmail.com\tSD Avicenna Cinere\t2B",
        "4\tBaris Rusak\t102261526\t31907766\tX\tBogor\t31/02/2019\tIslam\tAyah\tIbu\tAlamat\t8.13336E+10\temail-salah\tSMP Avicenna Jagakarsa\t7A",
    ]);

    $tmpCsv = tempnam(sys_get_temp_dir(), 'siswa_test_') . '.csv';
    file_put_contents($tmpCsv, $csv);

    try {
        $reader = new SpreadsheetReaderService();
        $normalizer = new SiswaDataNormalizerService();
        $builder = new SiswaSqlBuilderService();

        $parsed = $reader->read($tmpCsv, 'csv');
        expect($parsed['headers'])->toHaveCount(15);
        expect($parsed['rows'])->toHaveCount(4);

        $result = $normalizer->process($parsed['headers'], $parsed['rows'], [
            'gender_format' => 'full',
            'phone_format' => 'local',
            'date_order' => 'DMY',
        ], 'SD Avicenna Jagakarsa');

        // Row 1: Abdul Gadir Alatas
        $r1 = $result['rows'][0];
        expect($r1['normalized']['nama_siswa'])->toBe('Abdul Gadir Alatas');
        expect($r1['normalized']['jenis_kelamin'])->toBe('Laki-laki');
        expect($r1['normalized']['tanggal_lahir'])->toBe('2019-07-04');
        expect($r1['normalized']['no_telepon'])->toBe('081333555717');
        expect($r1['normalized']['jenjang'])->toBe('SD');
        expect($r1['normalized']['sekolah_id'])->toBe(2);
        expect($r1['normalized']['asal_sekolah'])->toBe('TK Avicenna Jagakarsa');
        expect($r1['normalized']['kelas'])->toBeNull();
        expect($r1['fixes'])->toHaveKeys(['jenis_kelamin', 'tanggal_lahir', 'no_telepon']);

        // Row 2: Textual Indonesian date + +62 phone + single quote escaping
        $r2 = $result['rows'][1];
        expect($r2['normalized']['nisn'])->toBe('0098765432');
        expect($r2['normalized']['jenis_kelamin'])->toBe('Perempuan');
        expect($r2['normalized']['tanggal_lahir'])->toBe('2018-08-17');
        expect($r2['normalized']['no_telepon'])->toBe('081234567890');
        expect($r2['normalized']['email'])->toBe('aisyah@gmail.com');
        expect($r2['normalized']['kelas'])->toBe('1');
        expect($r2['normalized']['sub_kelas'])->toBe('A');
        expect($r2['status'])->toBe('fixed');

        // Row 3 & Row 4: Duplicate NIS + errors
        expect($result['rows'][2]['status'])->toBe('error');
        expect($result['rows'][3]['status'])->toBe('error');
        expect($result['summary']['breakdown']['jenis_kelamin_error'])->toBe(1);
        expect($result['summary']['breakdown']['tanggal_lahir_error'])->toBe(1);
        expect($result['summary']['breakdown']['no_telepon_error'])->toBe(1);
        expect($result['summary']['breakdown']['duplicate_nis'])->toBe(2);

        $sqlOut = $builder->build($result['rows'], [
            'schema_preset' => 'master_siswas',
            'table_name' => 'master_siswas',
            'sql_mode' => 'upsert',
            'chunk_size' => 1,
            'include_warnings' => true,
            'include_errors' => false,
            'source_filename' => 'test_siswa.csv',
        ]);

        expect($sqlOut['included_count'])->toBe(2);
        expect($sqlOut['excluded_count'])->toBe(2);
        expect($sqlOut['batch_count'])->toBe(2);
        expect($sqlOut['sql'])->toContain('INSERT INTO `master_siswas`');
        expect($sqlOut['sql'])->not->toContain('`nik`');
        expect($sqlOut['sql'])->toContain('`sub_kelas`');
        expect($sqlOut['sql'])->toContain("'Aisyah O\\'Connor'");
        expect($sqlOut['sql'])->toContain('ON DUPLICATE KEY UPDATE');
    } finally {
        @unlink($tmpCsv);
    }
});

test('processes multi-tab xlsx with 12-col KB Pamulang and 15-col SMA Avicenna Cinere accurately', function () {
    $tmpXlsx = tempnam(sys_get_temp_dir(), 'siswa_multitab_') . '.xlsx';

    $zip = new ZipArchive();
    $zip->open($tmpXlsx, ZipArchive::CREATE | ZipArchive::OVERWRITE);
    $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
    $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="KB Pamulang" sheetId="1" r:id="rId1"/><sheet name="SMA Avicenna Cinere" sheetId="2" r:id="rId2"/></sheets></workbook>');
    $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>');
    $zip->addFromString('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>');

    // Sheet 1: KB Pamulang (12 columns A-L, NO Agama/Email/Asal Sekolah, Kelas = "Kelas B", Excel date 43650 = 2019-07-04)
    $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
        . '<row r="1"><c r="A1" t="inlineStr"><is><t>No</t></is></c><c r="B1" t="inlineStr"><is><t>Nama Siswa</t></is></c><c r="C1" t="inlineStr"><is><t>NIS</t></is></c><c r="D1" t="inlineStr"><is><t>NISN</t></is></c><c r="E1" t="inlineStr"><is><t>Jenis Kelamin</t></is></c><c r="F1" t="inlineStr"><is><t>Tempat</t></is></c><c r="G1" t="inlineStr"><is><t>Tanggal Lahir</t></is></c><c r="H1" t="inlineStr"><is><t>Nama Ayah</t></is></c><c r="I1" t="inlineStr"><is><t>Nama Ibu</t></is></c><c r="J1" t="inlineStr"><is><t>Alamat</t></is></c><c r="K1" t="inlineStr"><is><t>No Telepon</t></is></c><c r="L1" t="inlineStr"><is><t>Kelas</t></is></c></row>'
        . '<row r="2"><c r="A2"><v>1</v></c><c r="B2" t="inlineStr"><is><t>Alaric KB</t></is></c><c r="C2"><v>2026001</v></c><c r="E2" t="inlineStr"><is><t>Laki-Laki</t></is></c><c r="F2" t="inlineStr"><is><t>Tangerang Selatan</t></is></c><c r="G2" s="1"><v>43650</v></c><c r="H2" t="inlineStr"><is><t>Ayah Alaric</t></is></c><c r="I2" t="inlineStr"><is><t>Ibu Alaric</t></is></c><c r="J2" t="inlineStr"><is><t>Pamulang</t></is></c><c r="K2"><v>81333555717</v></c><c r="L2" t="inlineStr"><is><t>Kelas B</t></is></c></row>'
        . '</sheetData></worksheet>');

    // Sheet 2: SMA Avicenna Cinere (15 columns A-O, Kelas = "10 A", Email empty, 1 row valid + 1 row non-L/P)
    $zip->addFromString('xl/worksheets/sheet2.xml', '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
        . '<row r="1"><c r="A1" t="inlineStr"><is><t>No</t></is></c><c r="B1" t="inlineStr"><is><t>Nama Siswa</t></is></c><c r="C1" t="inlineStr"><is><t>NIS</t></is></c><c r="D1" t="inlineStr"><is><t>NISN</t></is></c><c r="E1" t="inlineStr"><is><t>Jenis Kelamin</t></is></c><c r="F1" t="inlineStr"><is><t>Tempat</t></is></c><c r="G1" t="inlineStr"><is><t>Tanggal Lahir</t></is></c><c r="H1" t="inlineStr"><is><t>Agama</t></is></c><c r="I1" t="inlineStr"><is><t>Nama Ayah</t></is></c><c r="J1" t="inlineStr"><is><t>Nama Ibu</t></is></c><c r="K1" t="inlineStr"><is><t>Alamat</t></is></c><c r="L1" t="inlineStr"><is><t>No Telepon</t></is></c><c r="M1" t="inlineStr"><is><t>Email</t></is></c><c r="N1" t="inlineStr"><is><t>Asal Sekolah</t></is></c><c r="O1" t="inlineStr"><is><t>Kelas</t></is></c></row>'
        . '<row r="2"><c r="A2"><v>1</v></c><c r="B2" t="inlineStr"><is><t>Nadia SMA</t></is></c><c r="C2"><v>2026101</v></c><c r="D2" t="inlineStr"><is><t>0091234567</t></is></c><c r="E2" t="inlineStr"><is><t>P</t></is></c><c r="F2" t="inlineStr"><is><t>Depok</t></is></c><c r="G2" t="inlineStr"><is><t>15/08/2010</t></is></c><c r="H2" t="inlineStr"><is><t>Islam</t></is></c><c r="I2" t="inlineStr"><is><t>Ayah Nadia</t></is></c><c r="J2" t="inlineStr"><is><t>Ibu Nadia</t></is></c><c r="K2" t="inlineStr"><is><t>Cinere</t></is></c><c r="L2" t="inlineStr"><is><t>+62 812-8888-9999</t></is></c><c r="N2" t="inlineStr"><is><t>SMP Avicenna Cinere</t></is></c><c r="O2" t="inlineStr"><is><t>10 A</t></is></c></row>'
        . '<row r="3"><c r="A3"><v>2</v></c><c r="B3" t="inlineStr"><is><t>Siswa Non LP</t></is></c><c r="C3"><v>2026102</v></c><c r="D3" t="inlineStr"><is><t>0091234568</t></is></c><c r="E3" t="inlineStr"><is><t>?</t></is></c><c r="F3" t="inlineStr"><is><t>Depok</t></is></c><c r="G3" t="inlineStr"><is><t>10/01/2010</t></is></c><c r="H3" t="inlineStr"><is><t>Islam</t></is></c><c r="I3" t="inlineStr"><is><t>Ayah</t></is></c><c r="J3" t="inlineStr"><is><t>Ibu</t></is></c><c r="K3" t="inlineStr"><is><t>Cinere</t></is></c><c r="L3" t="inlineStr"><is><t>081277776666</t></is></c><c r="N3" t="inlineStr"><is><t>SMPN 1 Depok</t></is></c><c r="O3" t="inlineStr"><is><t>11 B</t></is></c></row>'
        . '</sheetData></worksheet>');
    $zip->close();

    try {
        $reader = new SpreadsheetReaderService();
        $normalizer = new SiswaDataNormalizerService();
        $builder = new SiswaSqlBuilderService();

        $bundle = $reader->readAll($tmpXlsx, 'xlsx');
        expect($bundle['sheet_names'])->toBe(['KB Pamulang', 'SMA Avicenna Cinere']);
        expect($bundle['sheets'][0]['column_count'])->toBe(12);
        expect($bundle['sheets'][1]['column_count'])->toBe(15);

        $result = $normalizer->processWorkbook($bundle['sheets']);
        expect($result['summary']['counts']['total'])->toBe(3);
        expect($result['summary']['gender_totals'])->toBe(['L' => 1, 'P' => 1, 'unclassified' => 1]);
        expect($result['summary']['breakdown']['kelas_fixed'])->toBe(3);

        // KB Pamulang check
        $kbRow = $result['rows'][0];
        expect($kbRow['sheet'])->toBe('KB Pamulang');
        expect($kbRow['normalized']['jenjang'])->toBe('KB');
        expect($kbRow['normalized']['sekolah_id'])->toBe(9);
        expect($kbRow['normalized']['kelas_label'])->toBe('B');
        expect($kbRow['normalized']['tanggal_lahir'])->toBe('2019-07-04');
        expect($kbRow['normalized']['no_telepon'])->toBe('081333555717');
        expect($result['tab_recap'][0]['has_email_col'])->toBeFalse();
        expect($result['tab_recap'][0]['has_asal_sekolah_col'])->toBeFalse();

        // SMA Avicenna Cinere check
        $smaRow = $result['rows'][1];
        expect($smaRow['sheet'])->toBe('SMA Avicenna Cinere');
        expect($smaRow['normalized']['jenjang'])->toBe('SMA');
        expect($smaRow['normalized']['sekolah_id'])->toBe(8);
        expect($smaRow['normalized']['kelas_label'])->toBe('10A');
        expect($smaRow['normalized']['kelas'])->toBe('10');
        expect($smaRow['normalized']['sub_kelas'])->toBe('A');
        expect($smaRow['normalized']['asal_sekolah'])->toBe('SMP Avicenna Cinere');
        expect($result['tab_recap'][1]['unclassified_jk'])->toBe(1);

        // Per-tab SQL export filter
        $kbSql = $builder->build($result['rows'], [
            'filter_sheet' => 'KB Pamulang',
            'schema_preset' => 'master_siswas',
        ]);
        expect($kbSql['included_count'])->toBe(1);
        expect($kbSql['sql'])->toContain("'Alaric KB'");
        expect($kbSql['sql'])->not->toContain("'Nadia SMA'");
    } finally {
        @unlink($tmpXlsx);
    }
});

test('expands exact xlsx xml scientific numbers and fixes fuzzy date typos and newline phones', function () {
    $tmpXlsx = tempnam(sys_get_temp_dir(), 'siswa_gsheet_') . '.xlsx';

    $zip = new ZipArchive();
    $zip->open($tmpXlsx, ZipArchive::CREATE | ZipArchive::OVERWRITE);
    $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
    $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="KB Pamulang" sheetId="1" r:id="rId1"/></sheets></workbook>');
    $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
    $zip->addFromString('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cellXfs count="1"><xf numFmtId="0"/></cellXfs></styleSheet>');

    $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
        . '<row r="1"><c r="A1" t="inlineStr"><is><t>No</t></is></c><c r="B1" t="inlineStr"><is><t>Nama Siswa</t></is></c><c r="C1" t="inlineStr"><is><t>NIS</t></is></c><c r="D1" t="inlineStr"><is><t>NISN</t></is></c><c r="E1" t="inlineStr"><is><t>Jenis Kelamin</t></is></c><c r="F1" t="inlineStr"><is><t>Tempat</t></is></c><c r="G1" t="inlineStr"><is><t>Tanggal Lahir</t></is></c><c r="H1" t="inlineStr"><is><t>Nama Ayah</t></is></c><c r="I1" t="inlineStr"><is><t>Nama Ibu</t></is></c><c r="J1" t="inlineStr"><is><t>Alamat</t></is></c><c r="K1" t="inlineStr"><is><t>No Telepon</t></is></c><c r="L1" t="inlineStr"><is><t>Kelas</t></is></c></row>'
        . '<row r="2"><c r="A2"><v>1</v></c><c r="B2" t="inlineStr"><is><t>Siswa Numerik XML</t></is></c><c r="C2"><v>2.6272232E7</v></c><c r="D2"><v>3.210107099E9</v></c><c r="E2" t="inlineStr"><is><t>P</t></is></c><c r="F2" t="inlineStr"><is><t>Jakarta</t></is></c><c r="G2" t="inlineStr"><is><t>15 Aoril 2019</t></is></c><c r="H2" t="inlineStr"><is><t>Ayah</t></is></c><c r="I2" t="inlineStr"><is><t>Ibu</t></is></c><c r="J2" t="inlineStr"><is><t>Pamulang</t></is></c><c r="K2"><v>8.5645493853E10</v></c><c r="L2" t="inlineStr"><is><t>A</t></is></c></row>'
        . '<row r="3"><c r="A3"><v>2</v></c><c r="B3" t="inlineStr"><is><t>Siswa Multi Telp</t></is></c><c r="C3"><v>26272233</v></c><c r="D3"><v>3210107098</v></c><c r="E3" t="inlineStr"><is><t>L</t></is></c><c r="F3" t="inlineStr"><is><t>Jakarta</t></is></c><c r="G3" t="inlineStr"><is><t>19 Januari2018</t></is></c><c r="H3" t="inlineStr"><is><t>Ayah</t></is></c><c r="I3" t="inlineStr"><is><t>Ibu</t></is></c><c r="J3" t="inlineStr"><is><t>Pamulang</t></is></c><c r="K3" t="inlineStr"><is><t>' . "081297212376\n081282024270" . '</t></is></c><c r="L3" t="inlineStr"><is><t>A</t></is></c></row>'
        . '</sheetData></worksheet>');
    $zip->close();

    try {
        $reader = new SpreadsheetReaderService();
        $normalizer = new SiswaDataNormalizerService();

        $bundle = $reader->readAll($tmpXlsx, 'xlsx');
        $result = $normalizer->processWorkbook($bundle['sheets']);

        $r1 = $result['rows'][0];
        expect($r1['normalized']['nis'])->toBe('26272232');
        expect($r1['normalized']['nisn'])->toBe('3210107099');
        expect($r1['normalized']['no_telepon'])->toBe('085645493853');
        expect($r1['normalized']['tanggal_lahir'])->toBe('2019-04-15');

        $r2 = $result['rows'][1];
        expect($r2['normalized']['tanggal_lahir'])->toBe('2018-01-19');
        expect($r2['normalized']['no_telepon'])->toBe('081297212376');
        expect($r2['status'])->toBe('warning');
    } finally {
        @unlink($tmpXlsx);
    }
});

test('records audit log entries for upload, rebuild, sql download, and anomaly download', function () {
    $user = User::create([
        'name' => 'Operator SQL Siswa',
        'username' => 'op_sql_' . uniqid(),
        'email' => 'opsql_' . uniqid() . '@example.com',
        'password' => Hash::make('password'),
        'unit' => 'BPS',
        'departemen' => 'IT',
        'jabatan' => 'Admin',
    ]);

    $csvContent = implode("\n", [
        'No,Nama Siswa,NIS,NISN,Jenis Kelamin,Tempat,Tanggal Lahir,Agama,Nama Ayah,Nama Ibu,Alamat,No Telepon,Email,Asal Sekolah,Kelas',
        '1,Abdul Gadir Alatas,102261524,3190776673,L,Jakarta,04/07/2019,Islam,M Alhasan Alatas,Mustika Zahra,Jl Karya Bakti,81333555717,abdulgadir0407@gmail.com,TK Avicenna Jagakarsa,',
    ]);

    $uploadedFile = UploadedFile::fake()->createWithContent('siswa_audit.csv', $csvContent);

    $token = null;
    $this->actingAs($user)
        ->followingRedirects()
        ->post('/siswa/sql-generator/process', [
            'file' => $uploadedFile,
        ])
        ->assertOk()
        ->assertInertia(function (Assert $page) use (&$token) {
            $page->component('NewMigration/SiswaSqlGenerator/SiswaSqlGeneratorIndex')
                ->has('result.token');
            $token = $page->toArray()['props']['result']['token'];
        });

    expect($token)->toBeString()->not->toBeEmpty();

    // Direct GET to /process or reload on result URL must never return 405
    $this->actingAs($user)
        ->get('/siswa/sql-generator/process')
        ->assertRedirect('/siswa/sql-generator');

    $this->actingAs($user)
        ->get("/siswa/sql-generator?token={$token}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('NewMigration/SiswaSqlGenerator/SiswaSqlGeneratorIndex')
            ->where('result.token', $token)
        );

    $this->actingAs($user)
        ->followingRedirects()
        ->post("/siswa/sql-generator/rebuild-sql/{$token}", [
            'sql_mode' => 'upsert',
            'chunk_size' => 100,
        ])
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('result.options.sql_mode', 'upsert')
        );

    $this->actingAs($user)
        ->get("/siswa/sql-generator/rebuild-sql/{$token}")
        ->assertRedirect("/siswa/sql-generator?token={$token}");

    $this->actingAs($user)
        ->get("/siswa/sql-generator/download-sql/{$token}")
        ->assertOk();

    $this->actingAs($user)
        ->get("/siswa/sql-generator/download-anomalies/{$token}")
        ->assertOk();

    $csvExport = $this->actingAs($user)
        ->get("/siswa/sql-generator/download-export/{$token}?format=csv")
        ->assertOk()
        ->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

    expect($csvExport->getContent())->toContain('Abdul Gadir Alatas');
    expect($csvExport->getContent())->toContain('2019-07-04');
    expect($csvExport->getContent())->toContain('081333555717');

    $xlsxExport = $this->actingAs($user)
        ->get("/siswa/sql-generator/download-export/{$token}?format=xlsx")
        ->assertOk()
        ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $tmpOut = tempnam(sys_get_temp_dir(), 'out_xlsx_') . '.xlsx';
    file_put_contents($tmpOut, $xlsxExport->getContent());
    try {
        $reRead = (new SpreadsheetReaderService())->readAll($tmpOut, 'xlsx');
        expect($reRead['sheets'])->toHaveCount(1);
        expect($reRead['sheets'][0]['rows'][0]['cells'][0]['value'])->toBe('Abdul Gadir Alatas');
        expect($reRead['sheets'][0]['rows'][0]['cells'][7]['value'])->toBe('2019-07-04');
        expect($reRead['sheets'][0]['rows'][0]['cells'][11]['value'])->toBe('081333555717');
    } finally {
        @unlink($tmpOut);
    }

    $this->actingAs($user)
        ->get("/siswa/sql-generator/download-anomalies/{$token}?format=xlsx")
        ->assertOk()
        ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $this->actingAs($user)
        ->get('/siswa/sql-generator/template?format=xlsx')
        ->assertOk()
        ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $logs = AuditLog::where('module', 'siswa_sql_generator')
        ->orderBy('id')
        ->get();

    expect($logs)->toHaveCount(7);
    expect($logs->pluck('event')->all())->toBe([
        'sql_source_uploaded',
        'sql_rebuilt',
        'sql_downloaded',
        'anomalies_downloaded',
        'normalized_exported',
        'normalized_exported',
        'anomalies_downloaded',
    ]);

    expect($logs->pluck('batch_key')->unique()->all())->toHaveCount(1);
    expect($logs[0]->actor_name)->toBe('Operator SQL Siswa');
    expect($logs[0]->properties['filename'])->toBe('siswa_audit.csv');
    expect($logs[1]->attribute_changes['attributes']['sql_mode'])->toBe('upsert');
    expect($logs[2]->severity)->toBe('warning');
    expect($logs[3]->properties['warning_rows'])->toBe(1);
});
