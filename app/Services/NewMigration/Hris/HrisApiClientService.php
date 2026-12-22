<?php

namespace App\Services\NewMigration\Hris;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class HrisApiClientService
{
    private const TOKEN_CACHE_KEY = 'hris:api:access_token';
    private const AUTH_LOCK_CACHE_KEY = 'hris:api:auth_circuit_open';
    private const TOKEN_TTL_SECONDS = 3300;
    private const LOCK_TTL_SECONDS = 900;

    public function getAccessToken(bool $forceRefresh = false): string
    {
        if (! $forceRefresh) {
            $cached = Cache::get(self::TOKEN_CACHE_KEY);
            if (is_string($cached) && $cached !== '') {
                return $cached;
            }
        }

        if (Cache::has(self::AUTH_LOCK_CACHE_KEY)) {
            throw new RuntimeException('Autentikasi HRIS ditahan sementara (circuit breaker aktif 15 menit setelah gagal login sebelumnya).');
        }

        $username = (string) config('services.hris.username');
        $password = (string) config('services.hris.password');
        if ($username === '' || $password === '') {
            throw new RuntimeException('Kredensial HRIS (HRIS_API_USER / HRIS_API_PASS) belum dikonfigurasi di .env.');
        }

        $response = $this->baseRequest()->post($this->endpoint('/auth.php'), [
            'username' => $username,
            'password' => $password,
        ]);

        if (! $response->successful()) {
            if (in_array($response->status(), [401, 403, 429], true)) {
                Cache::put(self::AUTH_LOCK_CACHE_KEY, true, self::LOCK_TTL_SECONDS);
            }

            $errorMsg = $response->json('message') ?? $response->body();
            throw new RuntimeException("Gagal autentikasi ke API HRIS (HTTP {$response->status()}): {$errorMsg}");
        }

        $token = (string) $response->json('access_token', '');
        if ($token === '') {
            throw new RuntimeException('Respons autentikasi API HRIS tidak menyertakan access_token.');
        }

        $expiresIn = (int) $response->json('expires_in', 3600);
        $ttl = max(60, min(self::TOKEN_TTL_SECONDS, $expiresIn - 300));
        Cache::put(self::TOKEN_CACHE_KEY, $token, $ttl);

        return $token;
    }

    /**
     * Menarik seluruh halaman data karyawan dari endpoint GET /karyawan.php.
     *
     * @return array{meta: array<string, mixed>, data: array<int, array<string, mixed>>}
     */
    public function fetchAllEmployees(string $status = 'ALL', ?string $updatedSince = null, int $perPage = 200): array
    {
        $perPage = max(1, min(200, $perPage));
        $page = 1;
        $totalPages = 1;
        $firstMeta = [];
        $allRows = [];

        do {
            $query = array_filter([
                'status' => $status,
                'page' => $page,
                'per_page' => $perPage,
                'sort' => 'karyawan_id',
                'order' => 'ASC',
                'updated_since' => $updatedSince,
            ], static fn ($value) => $value !== null && $value !== '');

            $payload = $this->requestEmployeesPage($query);
            $meta = is_array($payload['meta'] ?? null) ? $payload['meta'] : [];
            if ($page === 1) {
                $firstMeta = $meta;
            }

            $rows = is_array($payload['data'] ?? null) ? $payload['data'] : [];
            $allRows = array_merge($allRows, $rows);
            $totalPages = max(1, (int) ($meta['total_pages'] ?? 1));
            $page++;

            if ($page <= $totalPages) {
                usleep(200000);
            }
        } while ($page <= $totalPages);

        return [
            'meta' => $firstMeta,
            'data' => $allRows,
        ];
    }

    /**
     * @param  array<string, mixed>  $query
     * @return array<string, mixed>
     */
    private function requestEmployeesPage(array $query): array
    {
        $token = $this->getAccessToken();
        $response = $this->authorizedGet($token, $query);

        if ($response->status() === 401) {
            Cache::forget(self::TOKEN_CACHE_KEY);
            $token = $this->getAccessToken(forceRefresh: true);
            $response = $this->authorizedGet($token, $query);
        }

        if (! $response->successful()) {
            $errorMsg = $response->json('message') ?? $response->body();
            throw new RuntimeException("Gagal menarik data karyawan HRIS (HTTP {$response->status()}): {$errorMsg}");
        }

        $json = $response->json();
        if (! is_array($json)) {
            throw new RuntimeException('Respons endpoint /karyawan.php bukan JSON yang valid.');
        }

        return $json;
    }

    /**
     * @param  array<string, mixed>  $query
     */
    private function authorizedGet(string $token, array $query): Response
    {
        return $this->baseRequest()
            ->withToken($token)
            ->retry(2, 500, static function ($exception, $request) {
                return method_exists($exception, 'response')
                    && $exception->response?->status() === 429;
            }, throw: false)
            ->get($this->endpoint('/karyawan.php'), $query);
    }

    private function baseRequest(): PendingRequest
    {
        return Http::acceptJson()
            ->timeout((int) config('services.hris.timeout', 20))
            ->connectTimeout(10);
    }

    private function endpoint(string $path): string
    {
        return rtrim((string) config('services.hris.base_url'), '/') . '/' . ltrim($path, '/');
    }
}
