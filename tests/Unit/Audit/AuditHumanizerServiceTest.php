<?php

use App\Models\NewMigration\AuditLog;
use App\Services\Audit\AuditHumanizerService;

uses(Tests\TestCase::class);

test('humanizer formats audit record into layman friendly summary and developer payload', function () {
    $log = new AuditLog([
        'log_name' => 'aqr_tiket',
        'module' => 'aqr_tiket',
        'event' => 'updated',
        'severity' => 'warning',
        'description' => 'Memperbarui Tiket AQR (AQR-20261210-XYZ)',
        'subject_type' => \App\Models\Tiket::class,
        'subject_id' => 42,
        'actor_name' => 'Budi Santoso',
        'actor_role' => 'humas',
        'actor_unit' => 'Pamulang',
        'ip_address' => '192.168.10.25',
        'device_type' => 'mobile',
        'device_name' => 'Samsung Galaxy S24',
        'os_name' => 'Android 14',
        'browser_name' => 'Chrome Mobile 131',
        'device_fingerprint' => str_repeat('a', 64),
        'user_agent' => 'Mozilla/5.0',
        'http_method' => 'PUT',
        'url' => 'https://iav.test/dashboard/aqr/tiket/42',
        'attribute_changes' => collect([
            'old' => ['status' => 'New', 'is_active' => false],
            'attributes' => ['status' => 'Proses', 'is_active' => true],
        ]),
        'properties' => collect([
            'network_scope' => 'local_network',
            'is_new_device' => true,
        ]),
    ]);
    $log->id = 99;
    $log->created_at = now();

    $formatted = app(AuditHumanizerService::class)->formatRecord($log);

    expect($formatted['id'])->toBe(99)
        ->and($formatted['human']['module_label'])->toBe('AQR Helpdesk & Tiket')
        ->and($formatted['human']['severity_label'])->toBe('Perlu Perhatian')
        ->and($formatted['human']['summary'])->toContain('Perangkat Baru')
        ->and($formatted['human']['device_summary'])->toContain('HP (Samsung Galaxy S24)')
        ->and($formatted['human']['device_summary'])->toContain('Jaringan Lokal / Wi-Fi Sekolah')
        ->and($formatted['human']['diff_rows'])->toHaveCount(2)
        ->and($formatted['human']['diff_rows'][0]['label'])->toBe('Status')
        ->and($formatted['human']['diff_rows'][1]['old'])->toBe('Tidak')
        ->and($formatted['human']['diff_rows'][1]['new'])->toBe('Ya')
        ->and($formatted['developer']['module'])->toBe('aqr_tiket')
        ->and($formatted['developer']['subject_basename'])->toBe('Tiket')
        ->and($formatted['developer']['ip_address'])->toBe('192.168.10.25')
        ->and($formatted['developer']['http_method'])->toBe('PUT');
});
