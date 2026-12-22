<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'gemini' => [
        'api_key' => env('GEMINI_API_KEY'),
    ],

    'hris' => [
        'base_url' => rtrim((string) env('HRIS_API_BASE_URL', 'https://hris.sekolah-avicenna.sch.id/hris/api'), '/'),
        'username' => env('HRIS_API_USER'),
        'password' => env('HRIS_API_PASS'),
        'timeout' => (int) env('HRIS_API_TIMEOUT', 20),
        'sync_enabled' => filter_var(env('HRIS_SYNC_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
        'default_password' => env('HRIS_DEFAULT_USER_PASSWORD', 'Avicenna123!'),
    ],

];
