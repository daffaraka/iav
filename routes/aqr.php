<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AQR\AQRController;
use App\Http\Controllers\AQR\AduanController;
use App\Http\Controllers\AQR\TiketController;
use App\Http\Controllers\AqrOptionController;
use App\Http\Controllers\AQR\DashboardAQRController;
use App\Http\Controllers\AQR\ProgresTiketController;
use App\Http\Controllers\AQR\AnalyticsController;
use App\Http\Controllers\AQR\AqrAutoForwardController;
use App\Http\Controllers\AQR\AqrEscalationController;
use App\Http\Controllers\AQR\AqrUrgencyDemoController;
use App\Http\Controllers\AQR\HomeAQRController;

Route::middleware('auth')->prefix('dashboard/aqr')->name('dashboard.aqr.')->group(function () {
    Route::get('/', [AQRController::class, 'index'])->name('dashboard');

    Route::resource('tiket', TiketController::class);
    Route::resource('progres-tiket', ProgresTiketController::class);

    Route::middleware('role:super-admin|humas|direktur|koordinator')->group(function () {
        Route::resource('aqr-option', AqrOptionController::class);
    });
    
    // Tiket Karyawan
    Route::resource('tiket-karyawan', \App\Http\Controllers\AQR\TiketKaryawanController::class);
    Route::post('tiket-karyawan/{tiketKaryawan}/progres', [\App\Http\Controllers\AQR\TiketKaryawanController::class, 'storeProgres'])->name('tiket-karyawan.progres');
    Route::post('tiket-karyawan/{tiketKaryawan}/rating', [\App\Http\Controllers\AQR\TiketKaryawanController::class, 'storeRating'])->name('tiket-karyawan.rating');

    // Tiket actions
    Route::patch('tiket/{id}/proses', [TiketController::class, 'proses'])->name('tiket.proses');
    Route::post('tiket/{id}/rating', [TiketController::class, 'rating'])->name('tiket.rating');
    Route::get('tiket/selesaikan/{tiket}', [TiketController::class, 'finish'])->name('tiket.finish');

    // AI Analytics
    Route::get('analytics', [AnalyticsController::class, 'index'])->name('analytics');
    Route::post('analytics/analyze/{id}', [AnalyticsController::class, 'analyzeTicket'])->name('analytics.analyze');
    Route::post('analytics/bulk-analyze', [AnalyticsController::class, 'bulkAnalyze'])->name('analytics.bulk');

    // Urgency Measurement ML [-1..1] Demo (SD-SMA)
    Route::get('urgency-demo', [AqrUrgencyDemoController::class, 'index'])->name('urgency-demo');
    Route::post('urgency-demo/simulate', [AqrUrgencyDemoController::class, 'simulate'])->name('urgency-demo.simulate');
    Route::post('urgency-demo/recalculate', [AqrUrgencyDemoController::class, 'recalculate'])->name('urgency-demo.recalculate');
    
    // Delete All Tickets
    Route::delete('tiket/delete-all', [TiketController::class, 'deleteAll'])->name('tiket.deleteAll');
    
    // Auto-Forward & Auto-CC Delegation Switcher (Kepala Sekolah & Super Admin)
    Route::get('auto-forward', [AqrAutoForwardController::class, 'index'])->name('auto-forward.index');
    Route::put('auto-forward/config', [AqrAutoForwardController::class, 'updateConfig'])->name('auto-forward.config');
    Route::put('auto-forward/rules', [AqrAutoForwardController::class, 'updateRules'])->name('auto-forward.rules');

    // Eskalasi Tiket ke BPS (MVP Manual)
    Route::get('eskalasi', [AqrEscalationController::class, 'index'])->name('escalation.index');
    Route::post('tiket/{tiket}/eskalasi', [AqrEscalationController::class, 'store'])->name('escalation.store');
    Route::post('eskalasi/{escalation}/accept', [AqrEscalationController::class, 'accept'])->name('escalation.accept');
    Route::post('eskalasi/{escalation}/return', [AqrEscalationController::class, 'returnToUnit'])->name('escalation.return');
    Route::post('eskalasi/{escalation}/resolve', [AqrEscalationController::class, 'resolve'])->name('escalation.resolve');

    // Forward Ticket
    Route::post('tiket/forward', [TiketController::class, 'forwardTicket'])->name('tiket.forward');

    // Pratinjau Video Panduan Siswa (khusus internal sebelum rilis ke frontend publik)
    Route::get('panduan-siswa', [HomeAQRController::class, 'panduanSiswa'])->name('panduan-siswa');
});
