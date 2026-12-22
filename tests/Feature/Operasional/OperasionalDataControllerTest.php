<?php

use App\Models\AqrOption;
use App\Models\NewMigration\AuditLog;
use App\Models\User;
use App\Services\Operasional\OperasionalDataService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;

function makeOperasionalUser(string $roleName): User
{
    $user = User::create([
        'name' => 'Operasional Tester ' . $roleName,
        'username' => 'ops_' . $roleName . '_' . uniqid(),
        'email' => 'ops_' . $roleName . '_' . uniqid() . '@example.com',
        'password' => Hash::make('secret123'),
        'unit' => 'BPS',
        'departemen' => 'IT & Humas',
        'jabatan' => 'Staff IT',
    ]);

    $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
    $user->assignRole($role);

    return $user;
}

test('forbids non super-admin from accessing operasional data module', function () {
    $staff = makeOperasionalUser('staff');

    $this->actingAs($staff)
        ->get(route('operasional.index'))
        ->assertForbidden();
});

test('excludes core tables from catalog and loads requested module tab dynamically', function () {
    $superAdmin = makeOperasionalUser('super-admin');

    $opt = AqrOption::create([
        'nama_option' => 'Fasilitas Kelas',
        'kategori_pic' => 'Humas',
        'is_aktif' => true,
    ]);

    $response = $this->actingAs($superAdmin)
        ->get(route('operasional.index', ['table' => 'aqr_options', 'search' => 'Fasilitas']))
        ->assertOk();

    $response->assertInertia(function (Assert $page) use ($opt) {
        $page->component('NewMigration/Operasional/OperasionalIndex')
            ->has('tablesCatalog')
            ->has('monitoringSummary')
            ->where('activeTable.meta.name', 'aqr_options')
            ->where('activeTable.rows.0.data.nama_option', $opt->nama_option);

        $catalogNames = collect($page->toArray()['props']['tablesCatalog'])->pluck('name')->all();
        foreach (OperasionalDataService::CORE_EXCLUDED_TABLES as $coreTable) {
            expect($catalogNames)->not->toContain($coreTable);
        }
        expect($catalogNames)->toContain('aqr_options');
    });
});

test('allows single row delete, bulk delete, and full table truncate on module tables', function () {
    $superAdmin = makeOperasionalUser('super-admin');

    $opt1 = AqrOption::create(['nama_option' => 'Test Ops 1', 'kategori_pic' => 'Humas', 'is_aktif' => true]);
    $opt2 = AqrOption::create(['nama_option' => 'Test Ops 2', 'kategori_pic' => 'Humas', 'is_aktif' => true]);
    $opt3 = AqrOption::create(['nama_option' => 'Test Ops 3', 'kategori_pic' => 'Humas', 'is_aktif' => true]);
    $opt4 = AqrOption::create(['nama_option' => 'Test Ops 4', 'kategori_pic' => 'Humas', 'is_aktif' => true]);

    $this->actingAs($superAdmin)
        ->delete(route('operasional.destroy-row'), [
            'table' => 'aqr_options',
            'row_key' => ['id' => $opt1->id],
        ])
        ->assertRedirect();

    expect(AqrOption::find($opt1->id))->toBeNull();

    $this->actingAs($superAdmin)
        ->delete(route('operasional.destroy-bulk'), [
            'table' => 'aqr_options',
            'row_keys' => [
                ['id' => $opt2->id],
                ['id' => $opt3->id],
            ],
        ])
        ->assertRedirect();

    expect(AqrOption::whereIn('id', [$opt2->id, $opt3->id])->count())->toBe(0);
    expect(AqrOption::find($opt4->id))->not->toBeNull();

    $this->actingAs($superAdmin)
        ->delete(route('operasional.truncate'), [
            'table' => 'aqr_options',
            'confirmed' => false,
        ])
        ->assertSessionHasErrors('confirmed');

    $this->actingAs($superAdmin)
        ->delete(route('operasional.truncate'), [
            'table' => 'aqr_options',
            'confirmed' => true,
            'disable_fk_checks' => true,
        ])
        ->assertRedirect();

    expect(DB::table('aqr_options')->count())->toBe(0);
    expect(AuditLog::where('event', 'operasional_table_truncated')->exists())->toBeTrue();
});

test('rejects managing or dropping core application tables', function () {
    $superAdmin = makeOperasionalUser('super-admin');

    foreach (['migrations', 'users', 'roles', 'permissions', 'model_has_roles', 'audit_logs'] as $coreTable) {
        $this->actingAs($superAdmin)
            ->delete(route('operasional.truncate'), [
                'table' => $coreTable,
                'confirmed' => true,
            ])
            ->assertSessionHasErrors('table');
    }

    $this->actingAs($superAdmin)
        ->delete(route('operasional.destroy-row'), [
            'table' => 'users',
            'row_key' => ['id' => $superAdmin->id],
        ])
        ->assertSessionHasErrors('table');
});
