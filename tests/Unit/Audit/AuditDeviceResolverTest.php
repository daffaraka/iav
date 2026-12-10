<?php

use App\Services\Audit\AuditDeviceResolverService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

uses(Tests\TestCase::class);

test('device resolver parses mobile user agent and caches result', function () {
    Cache::flush();

    $service = new AuditDeviceResolverService;
    $request = Request::create('/helpdesk/store-tiket', 'POST', [], [], [], [
        'REMOTE_ADDR' => '182.253.10.22',
        'HTTP_USER_AGENT' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    ]);

    $resolved = $service->resolve($request);

    expect($resolved['ip_address'])->toBe('182.253.10.22')
        ->and($resolved['network_scope'])->toBe('public_internet')
        ->and($resolved['device_type'])->toBe('mobile')
        ->and($resolved['device_name'])->toContain('Apple')
        ->and($resolved['os_name'])->toContain('iOS')
        ->and($resolved['browser_name'])->toContain('Mobile Safari')
        ->and($resolved['device_fingerprint'])->toHaveLength(64)
        ->and($resolved['http_method'])->toBe('POST')
        ->and($resolved['is_bot'])->toBeFalse();

    $cached = $service->resolve($request);
    expect($cached['device_fingerprint'])->toBe($resolved['device_fingerprint']);
});

test('device resolver incorporates client hints and identifies local network ips', function () {
    Cache::flush();

    $service = new AuditDeviceResolverService;
    $request = Request::create('/login', 'POST', [], [], [], [
        'REMOTE_ADDR' => '192.168.10.45',
        'HTTP_USER_AGENT' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'HTTP_SEC_CH_UA_PLATFORM' => '"Windows"',
        'HTTP_SEC_CH_UA_PLATFORM_VERSION' => '"15.0.0"',
        'HTTP_SEC_CH_UA_MOBILE' => '?0',
    ]);

    $resolved = $service->resolve($request);

    expect($resolved['ip_address'])->toBe('192.168.10.45')
        ->and($resolved['network_scope'])->toBe('local_network')
        ->and($resolved['device_type'])->toBe('desktop')
        ->and($resolved['os_name'])->toContain('Windows')
        ->and($resolved['browser_name'])->toContain('Chrome');
});
