<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote')->hourly();

Schedule::command('notifications:task-due-reminders')->dailyAt('07:30');
Schedule::command('activitylog:clean')->weeklyOn(0, '02:00');
Schedule::command('hris:sync-employees --mode=full')->dailyAt('05:00')->withoutOverlapping();
