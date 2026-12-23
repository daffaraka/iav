<?php

namespace Tests\Feature\MasterSiswa;

use App\Models\MasterSiswa;
use App\Models\Sekolah;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class MasterSiswaTest extends TestCase
{
    use DatabaseTransactions;

    public function test_index_filters_students_accurately_without_search_leak(): void
    {
        $sekolahCinere = Sekolah::create([
            'nama_sekolah' => 'Cinere - SD Uji',
            'alamat' => 'Cinere',
            'unit' => 'Cinere',
            'jenjang' => 'SD',
        ]);

        $sekolahJagakarsa = Sekolah::create([
            'nama_sekolah' => 'Jagakarsa - SMP Uji',
            'alamat' => 'Jagakarsa',
            'unit' => 'Jagakarsa',
            'jenjang' => 'SMP',
        ]);

        $siswaTarget = $this->createStudent($sekolahCinere->id, [
            'nama' => 'Zidan Filter Uji',
            'nis' => '900101',
            'nisn' => '9900101',
            'jenjang' => 'SD',
            'kelas' => '4',
            'sub_kelas' => 'A',
            'jenis_kelamin' => 'Laki-laki',
            'status' => 'Aktif',
            'tahun_ajaran' => '2026/2027',
        ]);

        $this->createStudent($sekolahJagakarsa->id, [
            'nama' => 'Zidan Filter Lain',
            'nis' => '900102',
            'nisn' => '9900102',
            'jenjang' => 'SMP',
            'kelas' => '7',
            'sub_kelas' => 'B',
            'jenis_kelamin' => 'Laki-laki',
            'status' => 'Aktif',
            'tahun_ajaran' => '2026/2027',
        ]);

        // Guest harus diarahkan ke login (route /siswa kini khusus auth)
        $this->get('/siswa?search=Zidan')
            ->assertRedirect('/login');

        $viewer = User::factory()->create([
            'username' => 'viewer_siswa_uji',
            'unit' => 'BPS',
            'jenjang' => 'BPS',
            'departemen' => 'IT',
            'jabatan' => 'Staff',
        ]);

        $this->actingAs($viewer)
            ->get('/siswa?search=Zidan&unit=Cinere&jenjang=SD&kelas=4&sub_kelas=A&per_page=10')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('MasterSiswa/Index')
                ->has('siswa.data', 1)
                ->where('siswa.data.0.id', $siswaTarget->id)
                ->where('siswa.total', 1)
                ->where('siswa.data.0.email', $siswaTarget->email)
                ->missing('siswa.data.0.alamat')
                ->missing('siswa.data.0.no_hp')
                ->missing('siswa.data.0.tanggal_lahir')
                ->has('filterOptions.units')
                ->has('filterOptions.sekolahs')
            );

        // Pastikan pencarian tidak lagi mencocokkan nama_orang_tua
        $this->actingAs($viewer)
            ->get('/siswa?search=' . urlencode('Orang Tua Uji'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('MasterSiswa/Index')
                ->has('siswa.data', 0)
                ->where('siswa.total', 0)
            );
    }

    public function test_show_edit_update_and_authorization_for_master_siswa(): void
    {
        $superRole = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
        $guruRole = Role::firstOrCreate(['name' => 'guru', 'guard_name' => 'web']);

        $admin = User::factory()->create([
            'username' => 'admin_siswa_uji',
            'unit' => 'BPS',
            'jenjang' => 'BPS',
            'departemen' => 'IT',
            'jabatan' => 'Super Admin',
        ]);
        $admin->assignRole($superRole);

        $guru = User::factory()->create([
            'username' => 'guru_siswa_uji',
            'unit' => 'Cinere',
            'jenjang' => 'SD',
            'departemen' => 'Guru',
            'jabatan' => 'Guru',
        ]);
        $guru->assignRole($guruRole);

        $sekolah = Sekolah::create([
            'nama_sekolah' => 'Cinere - SD Uji Edit',
            'alamat' => 'Cinere',
            'unit' => 'Cinere',
            'jenjang' => 'SD',
        ]);

        $siswa = $this->createStudent($sekolah->id, [
            'nama' => 'Siswa Awal',
            'nis' => '900201',
            'nisn' => '9900201',
            'jenjang' => 'SD',
            'kelas' => '3',
            'sub_kelas' => 'A',
        ]);

        $otherSiswa = $this->createStudent($sekolah->id, [
            'nama' => 'Siswa Lain',
            'nis' => '900202',
            'nisn' => '9900202',
            'jenjang' => 'SD',
            'kelas' => '3',
            'sub_kelas' => 'B',
        ]);

        // Pastikan sql-generator tidak tertimpa route siswa/{siswa}
        $this->actingAs($admin)
            ->get('/siswa/sql-generator')
            ->assertOk();

        // Guru tidak memiliki izin akses halaman detail/edit master siswa
        $this->actingAs($guru)
            ->get("/siswa/{$siswa->id}")
            ->assertStatus(403);

        $this->actingAs($guru)
            ->get("/siswa/{$siswa->id}/edit")
            ->assertStatus(403);

        // Admin bisa membuka Show & Edit
        $this->actingAs($admin)
            ->get("/siswa/{$siswa->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('MasterSiswa/MasterSiswaShow')
                ->where('siswa.id', $siswa->id)
            );

        $this->actingAs($admin)
            ->get("/siswa/{$siswa->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('MasterSiswa/MasterSiswaEdit')
                ->where('siswa.id', $siswa->id)
                ->has('sekolahs')
            );

        // Tolak duplikat NIS milik siswa lain
        $this->actingAs($admin)
            ->put("/siswa/{$siswa->id}", $this->validPayload($siswa, $sekolah->id, [
                'nis' => $otherSiswa->nis,
            ]))
            ->assertSessionHasErrors('nis');

        // Berhasil update dengan data miliknya sendiri
        $this->actingAs($admin)
            ->put("/siswa/{$siswa->id}", $this->validPayload($siswa, $sekolah->id, [
                'nama' => 'Siswa Diperbarui',
                'kelas' => '4',
                'sub_kelas' => 'B',
                'status' => 'Aktif',
            ]))
            ->assertRedirect(route('siswa.show', $siswa->id));

        $siswa->refresh();
        $this->assertSame('Siswa Diperbarui', $siswa->nama);
        $this->assertSame('4', $siswa->kelas);
        $this->assertSame('B', $siswa->sub_kelas);
    }

    private function createStudent(int $sekolahId, array $overrides = []): MasterSiswa
    {
        return MasterSiswa::create(array_merge([
            'nama' => 'Siswa Uji',
            'nis' => '900001',
            'nisn' => '9900001',
            'nama_orang_tua' => 'Orang Tua Uji',
            'nama_ayah' => 'Ayah Uji',
            'nama_ibu' => 'Ibu Uji',
            'tempat_lahir' => 'Jakarta',
            'tanggal_lahir' => '2015-05-10',
            'jenis_kelamin' => 'Laki-laki',
            'agama' => 'Islam',
            'alamat' => 'Jl. Uji No. 1',
            'no_hp' => '081234567890',
            'email' => null,
            'tahun_ajaran' => '2025/2026',
            'jenjang' => 'SD',
            'kelas' => '3',
            'sub_kelas' => 'A',
            'angkatan' => '2023',
            'status' => 'Aktif',
            'sekolah_id' => $sekolahId,
        ], $overrides));
    }

    private function validPayload(MasterSiswa $siswa, int $sekolahId, array $overrides = []): array
    {
        return array_merge([
            'nama' => $siswa->nama,
            'nis' => $siswa->nis,
            'nisn' => $siswa->nisn,
            'nama_orang_tua' => $siswa->nama_orang_tua,
            'nama_ayah' => $siswa->nama_ayah,
            'nama_ibu' => $siswa->nama_ibu,
            'tempat_lahir' => $siswa->tempat_lahir,
            'tanggal_lahir' => $siswa->tanggal_lahir,
            'jenis_kelamin' => $siswa->jenis_kelamin,
            'agama' => $siswa->agama,
            'alamat' => $siswa->alamat,
            'no_hp' => $siswa->no_hp,
            'email' => $siswa->email,
            'tahun_ajaran' => $siswa->tahun_ajaran,
            'jenjang' => $siswa->jenjang,
            'kelas' => $siswa->kelas,
            'sub_kelas' => $siswa->sub_kelas,
            'angkatan' => $siswa->angkatan,
            'jurusan' => $siswa->jurusan,
            'status' => $siswa->status,
            'asal_sekolah' => $siswa->asal_sekolah,
            'sekolah_id' => $sekolahId,
        ], $overrides);
    }
}
