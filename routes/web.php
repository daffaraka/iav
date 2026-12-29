<?php

use App\Http\Controllers\AqrOptionController;
use App\Http\Controllers\ChecklistController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DepartementController;
use App\Http\Controllers\FeaturedQuestionController;
use App\Http\Controllers\LeadMeasureController;
use App\Http\Controllers\LowonganApplyController;
use App\Http\Controllers\LowonganPekerjaanController;
use App\Http\Controllers\LowonganProgressController;
use App\Http\Controllers\MasterGuruController;
use App\Http\Controllers\MasterKelasController;
use App\Http\Controllers\MasterPtController;
use App\Http\Controllers\MasterSiswaController;
use App\Http\Controllers\PenjemputanHarianController;
use App\Http\Controllers\PersebaranPtController;
use App\Http\Controllers\PersebaranPtnController;
use App\Http\Controllers\PrestasiGuruController;
use App\Http\Controllers\PrestasiSiswaController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QRCodeGenerator;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\SekolahController;
use App\Http\Controllers\TaskProcessController;
use App\Http\Controllers\TopikPermasalahanController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\WigController;
use App\Http\Controllers\WigProgressController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome');
});

Route::middleware('auth')->group(function () {



    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');


    Route::middleware(['role:super-admin'])->group(function () {
        Route::resource('user', UserController::class);
        Route::resource('role', RoleController::class);
    });

    Route::middleware(['role:super-admin|humas|direktur|koordinator'])->group(function () {
        Route::resource('master-guru', MasterGuruController::class);
        Route::resource('master-kelas', MasterKelasController::class);
        Route::resource('sekolah', SekolahController::class);
        Route::resource('master-ptn', MasterPtController::class);
        Route::resource('prestasi-siswa', PrestasiSiswaController::class);
        Route::resource('prestasi-guru', PrestasiGuruController::class);
        Route::resource('lowongan-pekerjaan', LowonganPekerjaanController::class);
        Route::resource('lowongan-apply', LowonganApplyController::class);
        Route::resource('lowongan-progress', LowonganProgressController::class);
        Route::resource('aqr-option', AqrOptionController::class);
        Route::resource('topik-permasalahan', TopikPermasalahanController::class);
        Route::resource('featured-question', FeaturedQuestionController::class);
        Route::post('featured-question/promote/{tiket}', [FeaturedQuestionController::class, 'promoteFromTiket'])->name('featured-question.promote');


        Route::resource('departement', DepartementController::class);
        Route::get('departement/{departement}/{wig}', [DepartementController::class, 'showWig'])->name('dept.show.wig');
        Route::get('departement/{departement}/{wig}/edit', [WigController::class, 'editByDept'])->name('dept.edit.wig');

        Route::resource('wig', WigController::class);
        Route::get('wig/{wig}/history', [WigController::class, 'historyIndex'])->name('wig.history.index');
        Route::post('wig/{wig}/history', [WigController::class, 'storeHistory'])->name('wig.history.store');
        Route::get('wig/{wig}/history/{history}', [WigController::class, 'showHistory'])->name('wig.history.show');
        Route::put('wig/{wig}/history/{history}', [WigController::class, 'updateHistory'])->name('wig.history.update');
        Route::delete('wig/{wig}/history/{history}', [WigController::class, 'destroyHistory'])->name('wig.history.destroy');

        Route::resource('wig.lead-measure', LeadMeasureController::class);
        Route::resource('wig.lead-measure.task-process', TaskProcessController::class);
        Route::resource('departement.wig.progress-wig', WigProgressController::class);
        Route::post('departement/store-wig', [WigController::class, 'storeByDept'])->name('wig.storeByDept');
        Route::resource('persebaran-ptn', PersebaranPtController::class);
    });

    // === NEW MIGRATION: TimeLine Project & Kanban Module ===
    Route::resource('timeline-project', \App\Http\Controllers\NewMigration\TimelineProjectController::class);
    Route::prefix('kanban')->name('kanban.')->group(function () {
        // Board (Program Kerja / Lead Measure) Management
        Route::post('board', [\App\Http\Controllers\NewMigration\BoardController::class, 'store'])->name('board.store');
        Route::put('board/{board}', [\App\Http\Controllers\NewMigration\BoardController::class, 'update'])->name('board.update');
        Route::delete('board/{board}', [\App\Http\Controllers\NewMigration\BoardController::class, 'destroy'])->name('board.destroy');
        Route::get('board/{board}', [\App\Http\Controllers\NewMigration\BoardController::class, 'show'])->name('board.index');

        // Backward-compatible aliases used by existing TimelineProject modals
        Route::post('lead-measure', [\App\Http\Controllers\NewMigration\BoardController::class, 'store'])->name('lead-measure.store');
        Route::put('lead-measure/{board}', [\App\Http\Controllers\NewMigration\BoardController::class, 'update'])->name('lead-measure.update');
        Route::delete('lead-measure/{board}', [\App\Http\Controllers\NewMigration\BoardController::class, 'destroy'])->name('lead-measure.destroy');

        // Kanban Tasks (CRUD, DND Move/Reorder, Recurring)
        Route::post('task', [\App\Http\Controllers\NewMigration\TaskController::class, 'store'])->name('task.store');
        Route::put('task/{task}', [\App\Http\Controllers\NewMigration\TaskController::class, 'update'])->name('task.update');
        Route::post('task/{task}', [\App\Http\Controllers\NewMigration\TaskController::class, 'update'])->name('task.update.post');
        Route::delete('task/{task}', [\App\Http\Controllers\NewMigration\TaskController::class, 'destroy'])->name('task.destroy');
        Route::post('task/{task}/move', [\App\Http\Controllers\NewMigration\TaskController::class, 'move'])->name('task.move');
        Route::post('task/reorder', [\App\Http\Controllers\NewMigration\TaskController::class, 'reorder'])->name('task.reorder');
        Route::post('task/{task}/recurrence-status', [\App\Http\Controllers\NewMigration\TaskController::class, 'toggleRecurrenceStatus'])->name('task.recurrence-status');
        Route::get('my-jobs', [\App\Http\Controllers\NewMigration\TaskController::class, 'myJobs'])->name('task.my-jobs');

        // Checklists
        Route::post('checklist', [\App\Http\Controllers\NewMigration\ChecklistController::class, 'store'])->name('checklist.store');
        Route::put('checklist/{checklist}', [\App\Http\Controllers\NewMigration\ChecklistController::class, 'update'])->name('checklist.update');
        Route::delete('checklist/{checklist}', [\App\Http\Controllers\NewMigration\ChecklistController::class, 'destroy'])->name('checklist.destroy');
        Route::post('checklist/{checklist}/toggle', [\App\Http\Controllers\NewMigration\ChecklistController::class, 'toggle'])->name('checklist.toggle');

        // Comments
        Route::post('comment', [\App\Http\Controllers\NewMigration\CommentController::class, 'store'])->name('comment.store');
        Route::delete('comment/{comment}', [\App\Http\Controllers\NewMigration\CommentController::class, 'destroy'])->name('comment.destroy');

        // Labels
        Route::post('task-label', [\App\Http\Controllers\NewMigration\TaskLabelController::class, 'store'])->name('task-label.store');
        Route::delete('task-label/{taskLabel}', [\App\Http\Controllers\NewMigration\TaskLabelController::class, 'destroy'])->name('task-label.destroy');

        // Meetings
        Route::resource('meeting', \App\Http\Controllers\MeetingController::class);

        // Master Data
        Route::resource('task-weight', \App\Http\Controllers\TaskWeightController::class)->except(['create', 'edit', 'show']);
        Route::resource('kategori-program', \App\Http\Controllers\KategoriProgramKerjaController::class)->except(['create', 'edit', 'show']);
        Route::resource('master-label', \App\Http\Controllers\MasterLabelController::class)->except(['create', 'edit', 'show']);
    });

    // === NEW MIGRATION: Master Data HRIS & Sinkronisasi Users ===
    Route::prefix('master-data/hris')
        ->name('hris-master.')
        ->middleware(['role:super-admin|humas|direktur'])
        ->group(function () {
            Route::get('/', [\App\Http\Controllers\NewMigration\HrisMasterController::class, 'index'])->name('index');
            Route::post('/sync', [\App\Http\Controllers\NewMigration\HrisMasterController::class, 'sync'])->name('sync');
            Route::post('/provision', [\App\Http\Controllers\NewMigration\HrisMasterController::class, 'provision'])->name('provision');
            Route::post('/link', [\App\Http\Controllers\NewMigration\HrisMasterController::class, 'link'])->name('link');
            Route::put('/mappings/{mapping}', [\App\Http\Controllers\NewMigration\HrisMasterController::class, 'updateMapping'])->name('mappings.update');
        });

    // Routing json
    Route::post('get-wig-by-id/{id}', [WigProgressController::class, 'getWigById'])->name('getWigId');
    Route::post('wig-chart/{id}', [WigController::class, 'wigChart'])->name('wig.chart');
    Route::post('get-lm-tasks/{id}', [LeadMeasureController::class, 'getLmTasks'])->name('getLmTasks');
    Route::post('lead-measure/{lead_measure}/task', [TaskProcessController::class, 'storeByLeadMeasure'])->name('lead-measure.task.store');
    Route::post('tasks/toggle-status', [TaskProcessController::class, 'toggleStatus'])->name('tasks.toggleStatus');
    Route::post('tasks.toggleStatus', [TaskProcessController::class, 'toggleStatus']);
    Route::post('get-lm/{id}', [LeadMeasureController::class, 'getLm'])->name('getLm');
    Route::post('add-new-task/{id}', [DepartementController::class, 'addNewTask'])->name('addNewTask');


    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // === Built-in Notifications & Preferences (Inertia Web Routes) ===
    Route::prefix('notifications')->name('notifications.')->group(function () {
        Route::get('/', [\App\Http\Controllers\NewMigration\NotificationController::class, 'index'])->name('index');
        Route::get('/summary', [\App\Http\Controllers\NewMigration\NotificationController::class, 'summary'])->name('summary');
        Route::post('/read-all', [\App\Http\Controllers\NewMigration\NotificationController::class, 'markAllAsRead'])->name('read-all');
        Route::post('/{id}/read', [\App\Http\Controllers\NewMigration\NotificationController::class, 'markAsRead'])->name('read');
        Route::delete('/read', [\App\Http\Controllers\NewMigration\NotificationController::class, 'destroyRead'])->name('destroy-read');
        Route::delete('/{id}', [\App\Http\Controllers\NewMigration\NotificationController::class, 'destroy'])->name('destroy');
        Route::put('/preferences', [\App\Http\Controllers\NewMigration\NotificationPreferenceController::class, 'update'])->name('preferences.update');
    });

    // === Operasional: Audit Log Trail (Inertia Web Routes) ===
    Route::prefix('audit-log')->name('audit-log.')->group(function () {
        Route::get('/', [\App\Http\Controllers\NewMigration\AuditLogController::class, 'index'])->name('index');
        Route::get('/export', [\App\Http\Controllers\NewMigration\AuditLogController::class, 'export'])->name('export');
    });


    Route::get('scan-qr', [QRCodeGenerator::class, 'qrCodeScan'])->name('qrCodeScan');
    Route::post('scan-qr-code', [QRCodeGenerator::class, 'scanQrCode'])->name('scan.scanQrCode');

    Route::resource('penjemputan-harian', PenjemputanHarianController::class)->except('show');
    Route::post('penjemput-datang', [PenjemputanHarianController::class, 'penjemputDatang'])->name('penjemputDatang');

    Route::get('penjemputan-harian/satpam-konfirmasi-kedatangan/{penjemputan_harian}', [PenjemputanHarianController::class, 'satpamKonfirmasiKedatangan'])->name('penjemputan-harian.satpamKonfirmasiKedatangan');
    Route::get('penjemputan-harian/satpam-konfirmasi-keluar/{penjemputan_harian}', [PenjemputanHarianController::class, 'satpamKonfirmasiKeluar'])->name('penjemputan-harian.satpamKonfirmasiKeluar');
    Route::get('penjemputan-harian/guru-konfirmasi/{penjemputan_harian}', [PenjemputanHarianController::class, 'guruKonfirmasi'])->name('penjemputan-harian.guruKonfirmasi');
    Route::get('penjemputan-harian-kelas/{kelas}', [PenjemputanHarianController::class, 'penjemputanKelas'])->name('penjemputan-harian.kelas');
    Route::get('generate-harian', [PenjemputanHarianController::class, 'generateSiswaHariIni'])->name('penjemputan-harian.generateSiswaHariIni');
    Route::post('penjemputan-harian/satpam-konfirmasi-ojol/', [PenjemputanHarianController::class, 'satpamKonfirmasiOjol'])->name('penjemputan-harian.satpamKonfirmasiOjol');
    Route::post('data-siswa/{id}', [PenjemputanHarianController::class, 'dataSiswa'])->name('penjemputan-harian.dataSiswa');

    // Ajax Reload
    Route::get('reload-penjemputan', [PenjemputanHarianController::class, 'refreshTablePenjemputan'])->name('penjemputan-harian.refreshTablePenjemputan');
    Route::get('null-penjemputan', [PenjemputanHarianController::class, 'nullPenjemputan'])->name('penjemputan-harian.nullPenjemputan');

    // === NEW MIGRATION: Generator SQL Data Siswa (CSV/XLSX -> SQL) ===
    Route::prefix('siswa/sql-generator')->name('siswa.sql-generator.')->group(function () {
        Route::get('/', [\App\Http\Controllers\NewMigration\SiswaSqlGeneratorController::class, 'index'])->name('index');
        Route::get('/process', fn () => redirect()->route('siswa.sql-generator.index'));
        Route::post('/process', [\App\Http\Controllers\NewMigration\SiswaSqlGeneratorController::class, 'process'])->name('process');
        Route::get('/rebuild-sql/{token}', fn (string $token) => redirect()->route('siswa.sql-generator.index', ['token' => $token]));
        Route::post('/rebuild-sql/{token}', [\App\Http\Controllers\NewMigration\SiswaSqlGeneratorController::class, 'rebuildSql'])->name('rebuild');
        Route::get('/download-sql/{token}', [\App\Http\Controllers\NewMigration\SiswaSqlGeneratorController::class, 'downloadSql'])->name('download-sql');
        Route::get('/download-export/{token}', [\App\Http\Controllers\NewMigration\SiswaSqlGeneratorController::class, 'downloadExport'])->name('download-export');
        Route::get('/download-anomalies/{token}', [\App\Http\Controllers\NewMigration\SiswaSqlGeneratorController::class, 'downloadAnomalies'])->name('download-anomalies');
        Route::get('/template', [\App\Http\Controllers\NewMigration\SiswaSqlGeneratorController::class, 'downloadTemplate'])->name('template');
    });

    // === Master Siswa Index, Show & Edit (ditempatkan setelah prefix siswa/sql-generator agar tidak bentrok) ===
    Route::get('siswa', [MasterSiswaController::class, 'index'])->name('siswa.index');
    Route::middleware(['role:super-admin|humas|direktur|koordinator'])->group(function () {
        Route::get('siswa/{siswa}/edit', [MasterSiswaController::class, 'edit'])->whereNumber('siswa')->name('siswa.edit');
        Route::put('siswa/{siswa}', [MasterSiswaController::class, 'update'])->whereNumber('siswa')->name('siswa.update');
        Route::post('siswa/{siswa}', [MasterSiswaController::class, 'update'])->whereNumber('siswa');
        Route::get('siswa/{siswa}', [MasterSiswaController::class, 'show'])->whereNumber('siswa')->name('siswa.show');
    });

    // === NEW MIGRATION: Operasional (Manajemen & Monitoring All Data) ===
    Route::prefix('operasional')
        ->name('operasional.')
        ->middleware(['role:super-admin'])
        ->group(function () {
            Route::get('/', [\App\Http\Controllers\NewMigration\OperasionalDataController::class, 'index'])->name('index');
            Route::delete('/row', [\App\Http\Controllers\NewMigration\OperasionalDataController::class, 'destroyRow'])->name('destroy-row');
            Route::delete('/bulk', [\App\Http\Controllers\NewMigration\OperasionalDataController::class, 'destroyBulk'])->name('destroy-bulk');
            Route::delete('/truncate', [\App\Http\Controllers\NewMigration\OperasionalDataController::class, 'truncate'])->name('truncate');
        });

    require __DIR__ . '/aqr.php';
    require __DIR__ . '/avicenna_way.php';
});


require __DIR__ . '/auth.php';

require __DIR__ . '/frontend.php';

if (app()->environment('local')) {
    require __DIR__ . '/test-gemini.php';
}
Route::get('siswa/{siswa}/qrcode', [App\Http\Controllers\MasterSiswaController::class, 'generateQrCode'])->name('siswa.generateQrCode');

// === Frontend Browser Audit Event Endpoint (Public + Authenticated, Rate-Limited) ===
Route::post('/audit-log/client-event', [\App\Http\Controllers\NewMigration\ClientAuditLogController::class, 'store'])
    ->middleware('throttle:20,1')
    ->name('audit-log.client-event');

// === Error Pages Preview & Global Fallback ===
Route::get('/errors/preview/{status?}', [\App\Http\Controllers\NewMigration\ErrorPageController::class, 'preview'])
    ->whereNumber('status')
    ->name('errors.preview');

Route::fallback([\App\Http\Controllers\NewMigration\ErrorPageController::class, 'fallback'])
    ->name('errors.fallback');
