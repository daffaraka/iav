<?php

namespace App\Services\Audit;

use DeviceDetector\ClientHints;
use DeviceDetector\DeviceDetector;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * Mengurai informasi IP klien, cakupan jaringan, serta metadata perangkat/OS/browser
 * menggunakan Matomo DeviceDetector + Client Hints (Sec-CH-UA) dengan Laravel Cache.
 */
class AuditDeviceResolverService
{
    /** @var array<int, string> */
    private const CLIENT_HINT_HEADERS = [
        'sec-ch-ua',
        'sec-ch-ua-mobile',
        'sec-ch-ua-model',
        'sec-ch-ua-platform',
        'sec-ch-ua-platform-version',
        'sec-ch-ua-full-version',
        'sec-ch-ua-full-version-list',
        'sec-ch-ua-arch',
        'sec-ch-ua-bitness',
        'sec-ch-ua-form-factors',
        'x-requested-with',
    ];

    /**
     * Resolusi lengkap konteks HTTP/CLI, IP, jaringan, dan perangkat dari request saat ini.
     *
     * @return array{
     *     ip_address: string|null,
     *     network_scope: string,
     *     device_type: string,
     *     device_name: string|null,
     *     os_name: string|null,
     *     browser_name: string|null,
     *     device_fingerprint: string|null,
     *     user_agent: string|null,
     *     http_method: string|null,
     *     url: string|null,
     *     is_bot: bool
     * }
     */
    public function resolve(?Request $request = null): array
    {
        $request ??= app()->bound('request') ? request() : null;

        if ($this->isCliExecution($request)) {
            return $this->cliContext();
        }

        $ipAddress = $request?->ip();
        $userAgent = $this->sanitizeUserAgent($request?->userAgent());
        $clientHintsMap = $this->extractClientHints($request);

        $parsed = $this->parseWithCache($userAgent ?? '', $clientHintsMap);

        $fingerprint = $this->buildFingerprint(
            $parsed['device_type'],
            $parsed['device_name'],
            $parsed['os_name'],
            $parsed['browser_name'],
            $userAgent ?? ''
        );

        return [
            'ip_address' => $ipAddress ? mb_substr($ipAddress, 0, 45) : null,
            'network_scope' => $this->resolveNetworkScope($ipAddress),
            'device_type' => $parsed['device_type'],
            'device_name' => $parsed['device_name'],
            'os_name' => $parsed['os_name'],
            'browser_name' => $parsed['browser_name'],
            'device_fingerprint' => $fingerprint,
            'user_agent' => $userAgent,
            'http_method' => $request ? mb_substr(strtoupper($request->method()), 0, 10) : null,
            'url' => $request ? $this->truncateUrl($request->fullUrl()) : null,
            'is_bot' => $parsed['is_bot'],
        ];
    }

    /**
     * Parse User-Agent dan Client Hints secara langsung atau dari Laravel Cache.
     *
     * @param  array<string, string>  $clientHintsMap
     * @return array{device_type: string, device_name: string|null, os_name: string|null, browser_name: string|null, is_bot: bool}
     */
    public function parseWithCache(string $userAgent, array $clientHintsMap = []): array
    {
        if ($userAgent === '' && $clientHintsMap === []) {
            return [
                'device_type' => 'unknown',
                'device_name' => null,
                'os_name' => null,
                'browser_name' => null,
                'is_bot' => false,
            ];
        }

        $cacheKey = 'audit:device:' . hash('sha256', $userAgent . '|' . json_encode($clientHintsMap));
        $ttl = max(60, (int) config('activitylog.device_cache_ttl', 86400));

        try {
            return Cache::remember($cacheKey, $ttl, fn () => $this->parseFresh($userAgent, $clientHintsMap));
        } catch (Throwable) {
            return $this->parseFresh($userAgent, $clientHintsMap);
        }
    }

    /**
     * @param  array<string, string>  $clientHintsMap
     * @return array{device_type: string, device_name: string|null, os_name: string|null, browser_name: string|null, is_bot: bool}
     */
    private function parseFresh(string $userAgent, array $clientHintsMap): array
    {
        $clientHints = $clientHintsMap !== [] ? ClientHints::factory($clientHintsMap) : null;
        $detector = new DeviceDetector($userAgent, $clientHints);
        $detector->parse();

        if ($detector->isBot()) {
            $bot = $detector->getBot();
            $botName = is_array($bot) ? ($bot['name'] ?? 'Bot') : 'Bot';

            return [
                'device_type' => 'bot',
                'device_name' => mb_substr((string) $botName, 0, 120),
                'os_name' => null,
                'browser_name' => null,
                'is_bot' => true,
            ];
        }

        $os = $detector->getOs();
        $client = $detector->getClient();

        $osName = $this->formatNameAndVersion(
            is_array($os) ? ($os['name'] ?? null) : null,
            is_array($os) ? ($os['version'] ?? null) : null,
            64
        );

        $browserName = $this->formatNameAndVersion(
            is_array($client) ? ($client['name'] ?? null) : null,
            is_array($client) ? ($client['version'] ?? null) : null,
            64
        );

        $deviceType = $this->normalizeDeviceType($detector);
        $deviceName = $this->resolveDeviceName($detector, $deviceType, $osName);

        return [
            'device_type' => $deviceType,
            'device_name' => $deviceName,
            'os_name' => $osName,
            'browser_name' => $browserName,
            'is_bot' => false,
        ];
    }

    private function normalizeDeviceType(DeviceDetector $detector): string
    {
        $rawType = strtolower(trim($detector->getDeviceName()));

        return match ($rawType) {
            'smartphone', 'feature phone', 'phablet' => 'mobile',
            'tablet' => 'tablet',
            'desktop' => 'desktop',
            '' => $detector->isDesktop() ? 'desktop' : ($detector->isMobile() ? 'mobile' : 'unknown'),
            default => mb_substr($rawType, 0, 24),
        };
    }

    private function resolveDeviceName(DeviceDetector $detector, string $deviceType, ?string $osName): ?string
    {
        $brand = trim($detector->getBrandName());
        $model = trim($detector->getModel());
        $combined = trim($brand . ' ' . $model);

        if ($combined !== '') {
            return mb_substr($combined, 0, 120);
        }

        if ($deviceType === 'desktop') {
            if ($osName !== null && str_contains(strtolower($osName), 'mac')) {
                return 'Mac';
            }

            return $osName ? mb_substr($osName . ' PC', 0, 120) : 'Desktop PC';
        }

        return $deviceType !== 'unknown' ? ucfirst($deviceType) : null;
    }

    private function formatNameAndVersion(?string $name, ?string $version, int $maxLength): ?string
    {
        $cleanName = trim((string) $name);
        if ($cleanName === '' || $cleanName === DeviceDetector::UNKNOWN) {
            return null;
        }

        $cleanVersion = trim((string) $version);
        $combined = ($cleanVersion !== '' && $cleanVersion !== DeviceDetector::UNKNOWN)
            ? $cleanName . ' ' . $cleanVersion
            : $cleanName;

        return mb_substr($combined, 0, $maxLength);
    }

    /**
     * @return array<string, string>
     */
    private function extractClientHints(?Request $request): array
    {
        if ($request === null) {
            return [];
        }

        $hints = [];
        foreach (self::CLIENT_HINT_HEADERS as $header) {
            $value = $request->headers->get($header);
            if (is_string($value) && trim($value) !== '') {
                $hints[$header] = $value;
            }
        }

        return $hints;
    }

    private function isCliExecution(?Request $request): bool
    {
        if (! app()->runningInConsole()) {
            return false;
        }

        if (app()->runningUnitTests() && $request !== null) {
            return false;
        }

        return true;
    }

    /**
     * @return array{
     *     ip_address: string,
     *     network_scope: string,
     *     device_type: string,
     *     device_name: string,
     *     os_name: string,
     *     browser_name: null,
     *     device_fingerprint: string,
     *     user_agent: string,
     *     http_method: string,
     *     url: string,
     *     is_bot: bool
     * }
     */
    private function cliContext(): array
    {
        $argv = implode(' ', $_SERVER['argv'] ?? ['artisan']);

        return [
            'ip_address' => '127.0.0.1',
            'network_scope' => 'cli',
            'device_type' => 'cli',
            'device_name' => 'Artisan CLI',
            'os_name' => PHP_OS_FAMILY,
            'browser_name' => null,
            'device_fingerprint' => hash('sha256', 'cli|' . PHP_OS_FAMILY),
            'user_agent' => mb_substr('PHP/' . PHP_VERSION . ' (' . PHP_SAPI . ')', 0, 512),
            'http_method' => 'CLI',
            'url' => mb_substr($argv, 0, 500),
            'is_bot' => false,
        ];
    }

    private function resolveNetworkScope(?string $ipAddress): string
    {
        if ($ipAddress === null || trim($ipAddress) === '') {
            return 'unknown';
        }

        $isPublic = filter_var(
            $ipAddress,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
        );

        return $isPublic === false ? 'local_network' : 'public_internet';
    }

    private function sanitizeUserAgent(?string $userAgent): ?string
    {
        if ($userAgent === null) {
            return null;
        }

        $trimmed = trim($userAgent);
        if ($trimmed === '') {
            return null;
        }

        return mb_substr($trimmed, 0, 512);
    }

    private function truncateUrl(string $url): string
    {
        return mb_substr($url, 0, 1000);
    }

    private function buildFingerprint(
        string $deviceType,
        ?string $deviceName,
        ?string $osName,
        ?string $browserName,
        string $userAgent
    ): string {
        return hash('sha256', implode('|', [
            $deviceType,
            $deviceName ?? '',
            $osName ?? '',
            $browserName ?? '',
            $userAgent,
        ]));
    }
}
