<?php

use App\Models\NewMigration\AuditLog;
use App\Services\Audit\AuditCleanActivityLogAction;
use App\Services\Audit\AuditLogActivityAction;

return [

    /*
     * If set to false, no activities will be saved to the database.
     */
    'enabled' => env('ACTIVITYLOG_ENABLED', true),

    /*
     * Table name for audit logs.
     */
    'table_name' => 'audit_logs',

    /*
     * Trusted proxies for accurate client IP resolution behind Nginx/Cloudflare/LB.
     * Supports '*' or comma-separated IP/CIDR list (e.g. '127.0.0.1,10.0.0.0/8').
     */
    'trusted_proxies' => env('TRUSTED_PROXIES'),

    /*
     * Device cache TTL in seconds for Matomo DeviceDetector parsing results.
     */
    'device_cache_ttl' => (int) env('AUDIT_DEVICE_CACHE_TTL', 86400),

    /*
     * When the clean command is executed, all recording activities older than
     * the number of days specified here will be deleted.
     */
    'clean_after_days' => (int) env('AUDIT_LOG_RETENTION_DAYS', 365),

    /*
     * Retention in days for minor validation, upload, and frontend/system error logs.
     */
    'error_retention_days' => (int) env('AUDIT_ERROR_RETENTION_DAYS', 90),

    /*
     * If no log name is passed to the activity() helper
     * we use this default log name.
     */
    'default_log_name' => 'system',

    /*
     * You can specify an auth driver here that gets user models.
     * If this is null we'll use the current Laravel auth driver.
     */
    'default_auth_driver' => null,

    /*
     * If set to true, the subject relationship on activities
     * will include soft deleted models.
     */
    'include_soft_deleted_subjects' => true,

    /*
     * This model will be used to log activity.
     * It should implement the Spatie\Activitylog\Contracts\Activity interface
     * and extend Illuminate\Database\Eloquent\Model.
     */
    'activity_model' => AuditLog::class,

    /*
     * These attributes will be excluded from logging for all models.
     * Model-specific exclusions via logExcept() are merged with these.
     */
    'default_except_attributes' => [
        'password',
        'remember_token',
        'two_factor_secret',
        'two_factor_recovery_codes',
    ],

    /*
     * Synchronous logging by default so audit records appear immediately.
     */
    'buffer' => [
        'enabled' => env('ACTIVITYLOG_BUFFER_ENABLED', false),
    ],

    /*
     * Custom action classes for enriching IP/device forensics, redacting
     * sensitive values, and permitting scheduled retention pruning.
     */
    'actions' => [
        'log_activity' => AuditLogActivityAction::class,
        'clean_log' => AuditCleanActivityLogAction::class,
    ],
];
