<?php

namespace App\Support;

class AqrUrgencyLexicon
{
    public const STOPWORDS = [
        'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'ini', 'itu',
        'atau', 'ada', 'oleh', 'saat', 'dalam', 'karena', 'agar', 'bisa', 'dapat',
        'akan', 'sudah', 'telah', 'belum', 'kami', 'kita', 'saya', 'anak', 'siswa',
        'sekolah', 'avicenna', 'mohon', 'tolong', 'terkait', 'tentang', 'sebagai',
        'para', 'juga', 'serta', 'lebih', 'sangat', 'masih', 'bagi', 'kepada',
    ];

    /**
     * Dokumen prototipe masalah darurat/mendesak sekolah (kutub +1) untuk proyeksi TF-IDF Cosine.
     */
    public const URGENT_PROTOTYPE_DOCS = [
        'perundungan bullying kekerasan fisik pemukulan intimidasi ancaman pelecehan seksual trauma menangis takut sekolah psikolog darurat',
        'cyberbullying ejekan grup sosial media depresi melukai diri tekanan mental kecemasan berat isolasi konseling segera',
        'keamanan keselamatan siswa orang asing mencurigakan gerbang penjemputan tanpa izin hilang cedera jatuh pingsan berdarah uks',
        'ketersediaan air mati listrik padam konsleting kabel terbakar bau hangus atap bocor parah banjir toilet rusak total',
        'kerusakan fasilitas kelas ac mati panas pengap proyektor rusak ujian komputer internet wifi putus total kegiatan belajar terhenti',
        'makanan kantin catering basi bau sakit perut mual muntah keracunan kebersihan buruk membahayakan kesehatan siswa',
        'guru tidak hadir kosong tanpa pengganti kekerasan verbal bentakan pelanggaran berat disiplin tawuran merokok senjata tajam',
    ];

    /**
     * Dokumen prototipe layanan administratif/rutin sekolah (kutub -1) untuk proyeksi TF-IDF Cosine.
     */
    public const ROUTINE_PROTOTYPE_DOCS = [
        'informasi biaya pendaftaran uang pangkal rincian spp brosur penerimaan murid baru tahun ajaran depan jadwal gelombang',
        'konfirmasi pembayaran transfer bukti bayar kwitansi invoice tagihan bulanan administrasi keuangan tata usaha rutin',
        'permohonan cicilan keringanan jadwal pembayaran klarifikasi koreksi nominal tagihan pengajuan refund pengembalian dana',
        'penyediaan pembelian ukuran seragam olahraga batik pengambilan buku paket pelajaran koperasi jadwal distribusi',
        'saran masukan kegiatan sekolah ekstrakurikuler acara pentas seni studi tur kalender akademik komunikasi umum apresiasi',
        'parkir kendaraan pengantar ketertiban antrean reguler kebersihan taman koridor perawatan berkala perpustakaan peminjaman',
    ];

    /**
     * Bobot tambahan leksikal kata kunci spesifik konteks sekolah SD-SMA.
     */
    public const HIGH_RISK_KEYWORDS = [
        'bullying' => 0.95,
        'perundungan' => 0.95,
        'kekerasan' => 0.95,
        'pelecehan' => 1.00,
        'seksual' => 1.00,
        'darurat' => 0.90,
        'ancaman' => 0.88,
        'intimidasi' => 0.85,
        'pemukulan' => 0.92,
        'dipukul' => 0.92,
        'tawuran' => 0.95,
        'cyberbullying' => 0.88,
        'trauma' => 0.86,
        'pingsan' => 0.90,
        'berdarah' => 0.92,
        'luka' => 0.82,
        'jatuh' => 0.72,
        'demam' => 0.74,
        'muntah' => 0.82,
        'mual' => 0.68,
        'sakit' => 0.60,
        'cedera' => 0.84,
        'keracunan' => 0.95,
        'basi' => 0.78,
        'konsleting' => 0.92,
        'terbakar' => 0.96,
        'padam' => 0.72,
        'bocor' => 0.62,
        'hilang' => 0.75,
        'keamanan' => 0.70,
        'keselamatan' => 0.80,
        'keselematan' => 0.80,
        'ujian' => 0.65,
        'rusak' => 0.58,
        'mati' => 0.60,
        'terhenti' => 0.72,
    ];

    public const ROUTINE_KEYWORDS = [
        'informasi' => -0.65,
        'kwitansi' => -0.78,
        'konfirmasi' => -0.70,
        'pendaftaran' => -0.72,
        'brosur' => -0.80,
        'uang' => -0.45,
        'spp' => -0.45,
        'seragam' => -0.52,
        'koperasi' => -0.50,
        'saran' => -0.48,
        'jadwal' => -0.45,
        'apresiasi' => -0.85,
    ];

    /**
     * Sensitivitas kerentanan masalah berdasarkan jenjang SD, SMP, SMA dalam rentang [-1, +1].
     */
    public static function resolveJenjangSensitivity(?string $jenjang, string $optionName, string $kategoriPic): float
    {
        $jenjangUpper = strtoupper(trim((string) $jenjang));
        $lowerName = mb_strtolower($optionName);
        $lowerPic = mb_strtolower($kategoriPic);

        $isSafetyOrPsych = $lowerPic === 'psikolog'
            || str_contains($lowerName, 'bullying')
            || str_contains($lowerName, 'perundungan')
            || str_contains($lowerName, 'keamanan')
            || str_contains($lowerName, 'keselamatan')
            || str_contains($lowerName, 'keselematan');

        $isPickupOrHygiene = str_contains($lowerName, 'antar jemput')
            || str_contains($lowerName, 'uks')
            || str_contains($lowerName, 'kantin');

        $isDisciplineOrPeer = str_contains($lowerName, 'kedisiplinan')
            || str_contains($lowerName, 'karakter')
            || str_contains($lowerName, 'perilaku siswa');

        $isAcademicOrTech = str_contains($lowerName, 'belajar mengajar')
            || str_contains($lowerName, 'internet')
            || str_contains($lowerName, 'wifi')
            || str_contains($lowerName, 'laboratorium')
            || str_contains($lowerName, 'fasilitas');

        $isAdminFinance = str_contains($lowerName, 'informasi')
            || str_contains($lowerName, 'kwitansi')
            || str_contains($lowerName, 'konfirmasi pembayaran')
            || str_contains($lowerName, 'seragam')
            || str_contains($lowerName, 'buku sekolah');

        if ($isAdminFinance) {
            return -0.45;
        }

        return match ($jenjangUpper) {
            'SD' => $isSafetyOrPsych ? 0.90 : ($isPickupOrHygiene ? 0.65 : ($isAcademicOrTech ? 0.25 : 0.15)),
            'SMP' => $isSafetyOrPsych ? 0.88 : ($isDisciplineOrPeer ? 0.60 : ($isAcademicOrTech ? 0.35 : 0.15)),
            'SMA' => $isSafetyOrPsych ? 0.82 : ($isAcademicOrTech ? 0.65 : ($isDisciplineOrPeer ? 0.45 : 0.10)),
            default => $isSafetyOrPsych ? 0.85 : ($isAcademicOrTech ? 0.45 : ($isDisciplineOrPeer ? 0.40 : 0.10)),
        };
    }

    /**
     * Memperkaya representasi dokumen semantik setiap AqrOption untuk klasifikasi TF-IDF Cosine.
     */
    public static function expandOptionSemanticTerms(string $optionName, string $kategoriPic = ''): string
    {
        $lower = mb_strtolower($optionName . ' ' . $kategoriPic);
        $terms = [];

        if (str_contains($lower, 'bullying') || str_contains($lower, 'perundungan') || str_contains($lower, 'psikolog')) {
            $terms[] = 'perundungan bullying cyberbullying kekerasan fisik verbal intimidasi ancaman dipukul pemukulan pelecehan seksual trauma menangis takut depresi konseling psikolog ejekan grup';
        }
        if (str_contains($lower, 'uks')) {
            $terms[] = 'uks kesehatan sakit demam pusing pingsan jatuh berdarah luka cedera pertolongan darurat obat alergi istirahat medis olahraga';
        }
        if (str_contains($lower, 'kantin') || str_contains($lower, 'catering')) {
            $terms[] = 'kantin catering makanan minuman makan siang basi bau mual muntah sakit perut keracunan higienis gizi kebersihan';
        }
        if (str_contains($lower, 'keamanan') || str_contains($lower, 'keselamatan') || str_contains($lower, 'keselematan')) {
            $terms[] = 'keamanan keselamatan gerbang orang asing mencurigakan penjemputan kartu penjemput hilang pengawasan satpam akses keluar masuk bahaya';
        }
        if (str_contains($lower, 'air & listrik') || str_contains($lower, 'air dan listrik')) {
            $terms[] = 'air mati keran habis listrik padam lampu mati konsleting kabel terbakar bau hangus genset tegangan';
        }
        if (str_contains($lower, 'kerusakan fasilitas') || str_contains($lower, 'saran dan prasarana')) {
            $terms[] = 'kerusakan fasilitas ac mati bocor panas proyektor rusak meja kursi patah pintu jendela atap plafon toilet wastafel ruang kelas';
        }
        if (str_contains($lower, 'internet') || str_contains($lower, 'wifi')) {
            $terms[] = 'internet wifi jaringan koneksi sinyal putus mati lambat ujian cbt komputer online router';
        }
        if (str_contains($lower, 'antar jemput') || str_contains($lower, 'supir')) {
            $terms[] = 'antar jemput mobil jemputan supir terlambat rute jadwal pulang pagi keamanan kendaraan';
        }
        if (str_contains($lower, 'kebersihan')) {
            $terms[] = 'kebersihan kotor sampah bau toilet kamar mandi koridor lantai kelas taman cleaning servis';
        }
        if (str_contains($lower, 'belajar mengajar')) {
            $terms[] = 'kegiatan belajar mengajar kbm pelajaran materi ujian guru kosong pengganti kurikulum akademik konsentrasi kelas';
        }
        if (str_contains($lower, 'komunikasi guru')) {
            $terms[] = 'komunikasi guru wali kelas respon pesan informasi tugas nilai rapor konsultasi orang tua';
        }
        if (str_contains($lower, 'kedisiplinan') || str_contains($lower, 'ketertiban')) {
            $terms[] = 'kedisiplinan tata tertib ketertiban pelanggaran terlambat bolos tawuran merokok atribut aturan';
        }
        if (str_contains($lower, 'perpustakaan') || str_contains($lower, 'laboratorium')) {
            $terms[] = 'perpustakaan laboratorium praktikum alat kimia fisika biologi komputer koleksi peminjaman';
        }
        if (str_contains($lower, 'seragam')) {
            $terms[] = 'seragam olahraga batik ukuran tukar koperasi stok kaos celana rok atribut';
        }
        if (str_contains($lower, 'buku sekolah')) {
            $terms[] = 'buku paket pelajaran modul lks pengambilan distribusi koperasi';
        }
        if (str_contains($lower, 'kwitansi') || str_contains($lower, 'bukti pembayaran') || str_contains($lower, 'konfirmasi pembayaran')) {
            $terms[] = 'kwitansi bukti pembayaran bayar konfirmasi transfer salinan arsip lunas spp keuangan';
        }
        if (str_contains($lower, 'biaya pendaftaran') || str_contains($lower, 'uang pangkal')) {
            $terms[] = 'informasi biaya pendaftaran uang pangkal brosur penerimaan murid baru pmb gelombang rincian';
        }
        if (str_contains($lower, 'tagihan spp') || str_contains($lower, 'koreksi tagihan') || str_contains($lower, 'tunggakan') || str_contains($lower, 'cicilan') || str_contains($lower, 'refund')) {
            $terms[] = 'tagihan spp biaya bulanan koreksi nominal tunggakan cicilan keringanan pengembalian dana refund invoice';
        }
        if (str_contains($lower, 'parkir')) {
            $terms[] = 'parkir kendaraan mobil motor macet antrean pengantar halaman gerbang';
        }

        return implode(' ', $terms);
    }

    /**
     * Skenario preset masalah nyata yang sering terjadi di sekolah jenjang SD-SMA untuk Demo Simulator.
     */
    public static function getSchoolProblemPresets(): array
    {
        return [
            [
                'key' => 'smp-bullying',
                'jenjang' => 'SMP',
                'label' => 'Perundungan Verbal & Cyberbullying Grup Kelas',
                'option_hint' => 'Perundungan (Bullying) , kekerasan dan pelecehan seksual',
                'judul_kendala' => 'Indikasi perundungan verbal dan intimidasi di grup chat kelas 8',
                'detail_kendala' => 'Anak menangis dan takut berangkat sekolah karena mengalami intimidasi berulang serta cyberbullying di grup kelas hingga trauma.',
                'sim_frequency' => 14,
                'sim_open_ratio' => 75,
                'sim_avg_rating' => 2.0,
            ],
            [
                'key' => 'sd-safety-pickup',
                'jenjang' => 'SD',
                'label' => 'Keamanan Penjemputan & Keselamatan Gerbang SD',
                'option_hint' => 'Layanan keamanan dan keselematan Siswa',
                'judul_kendala' => 'Pengawasan gerbang saat jam pulang siswa kelas 2 SD kurang ketat',
                'detail_kendala' => 'Terdapat orang dewasa tanpa kartu penjemput masuk area tunggu gerbang saat jam pulang dan membahayakan keselamatan siswa SD.',
                'sim_frequency' => 18,
                'sim_open_ratio' => 65,
                'sim_avg_rating' => 2.5,
            ],
            [
                'key' => 'sma-wifi-cbt',
                'jenjang' => 'SMA',
                'label' => 'Gangguan WiFi & Listrik Saat Ujian/KBM SMA',
                'option_hint' => 'Jaringan Internet / WiFi',
                'judul_kendala' => 'Jaringan WiFi lantai 3 putus berulang saat simulasi ujian berbasis komputer',
                'detail_kendala' => 'Koneksi internet ruang kelas 12 mati mendadak sehingga kegiatan belajar mengajar dan ujian latihan terhenti selama satu jam pelajaran.',
                'sim_frequency' => 22,
                'sim_open_ratio' => 55,
                'sim_avg_rating' => 2.8,
            ],
            [
                'key' => 'smp-facility-ac',
                'jenjang' => 'SMP',
                'label' => 'Kerusakan AC & Proyektor Ruang Kelas',
                'option_hint' => 'Kerusakan Fasilitas',
                'judul_kendala' => 'AC bocor dan proyektor mati di ruang kelas 7B',
                'detail_kendala' => 'Unit AC meneteskan air ke meja belajar siswa dan proyektor tidak menyala sehingga konsentrasi belajar siang hari terganggu.',
                'sim_frequency' => 19,
                'sim_open_ratio' => 45,
                'sim_avg_rating' => 3.2,
            ],
            [
                'key' => 'sd-canteen-uks',
                'jenjang' => 'SD',
                'label' => 'Keluhan Higienitas Makanan Kantin & Layanan UKS',
                'option_hint' => 'Layanan UKS & Kantin',
                'judul_kendala' => 'Menu catering siang kurang segar dan antrean pemeriksaan UKS',
                'detail_kendala' => 'Beberapa siswa mengeluh makanan siang berbau kurang sedap dan dua siswa mengalami mual ringan sehingga dirujuk ke UKS.',
                'sim_frequency' => 11,
                'sim_open_ratio' => 40,
                'sim_avg_rating' => 3.0,
            ],
            [
                'key' => 'sma-discipline-kbm',
                'jenjang' => 'SMA',
                'label' => 'Komunikasi Guru & Umpan Balik Pembelajaran',
                'option_hint' => 'Layanan dan Komunikasi Guru',
                'judul_kendala' => 'Keterlambatan informasi perubahan jadwal tugas proyek kelas 11',
                'detail_kendala' => 'Orang tua berharap komunikasi wali kelas terkait tenggat tugas akademik disampaikan lebih awal melalui kanal resmi.',
                'sim_frequency' => 9,
                'sim_open_ratio' => 25,
                'sim_avg_rating' => 3.8,
            ],
            [
                'key' => 'sd-uniform-book',
                'jenjang' => 'SD',
                'label' => 'Penukaran Ukuran Seragam & Buku Paket',
                'option_hint' => 'Layanan penyediaan seragam dan buku sekolah',
                'judul_kendala' => 'Permohonan jadwal penukaran ukuran seragam olahraga kelas 1',
                'detail_kendala' => 'Mohon informasi jadwal koperasi untuk menukar ukuran kaos olahraga dan pengambilan buku paket pendamping.',
                'sim_frequency' => 7,
                'sim_open_ratio' => 15,
                'sim_avg_rating' => 4.3,
            ],
            [
                'key' => 'sma-spp-receipt',
                'jenjang' => 'SMA',
                'label' => 'Permintaan Kwitansi & Konfirmasi Pembayaran SPP',
                'option_hint' => 'Permintaan Bukti Pembayaran / Kwitansi',
                'judul_kendala' => 'Permohonan bukti pembayaran kwitansi resmi SPP semester ganjil',
                'detail_kendala' => 'Konfirmasi pembayaran transfer sudah dilakukan, mohon pengiriman salinan kwitansi administrasi keuangan untuk arsip orang tua.',
                'sim_frequency' => 6,
                'sim_open_ratio' => 5,
                'sim_avg_rating' => 4.8,
            ],
        ];
    }
}
