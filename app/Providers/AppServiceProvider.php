<?php

namespace App\Providers;

use App\Services\Audit\AuditDeviceResolverService;
use App\Services\Audit\AuditRequestContext;
use App\Services\Audit\AuditTrailService;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(AuditDeviceResolverService::class);
        $this->app->singleton(AuditTrailService::class);
        $this->app->scoped(AuditRequestContext::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Paginator::useBootstrapFive();

        $this->configureTrustedProxies();
    }

    /**
     * Terapkan konfigurasi TrustProxies secara aman agar resolusi IP klien akurat di balik reverse proxy.
     */
    private function configureTrustedProxies(): void
    {
        $rawProxies = config('activitylog.trusted_proxies');
        if (! is_string($rawProxies) || trim($rawProxies) === '') {
            return;
        }

        $trimmed = trim($rawProxies);
        if ($trimmed === '*') {
            TrustProxies::at('*');

            return;
        }

        $proxies = array_values(array_filter(array_map('trim', explode(',', $trimmed))));
        if ($proxies !== []) {
            TrustProxies::at($proxies);
        }
    }
}
