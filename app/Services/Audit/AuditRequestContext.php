<?php

namespace App\Services\Audit;

/**
 * Menyimpan state per-request untuk mencegah duplikasi log antara Model CRUD,
 * event kustom controller, dan Smart Fallback pada Global HTTP Middleware.
 */
class AuditRequestContext
{
    private bool $handledByAudit = false;

    public function markHandled(): void
    {
        $this->handledByAudit = true;
    }

    public function wasHandled(): bool
    {
        return $this->handledByAudit;
    }

    public function reset(): void
    {
        $this->handledByAudit = false;
    }
}
