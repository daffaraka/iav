<?php

namespace App\Console\Commands;

use App\Services\NewMigration\Hris\HrisEmployeeSyncService;
use Illuminate\Console\Command;
use Throwable;

class SyncHrisEmployeesCommand extends Command
{
    protected $signature = 'hris:sync-employees
        {--mode=full : Mode sinkronisasi (full atau incremental)}
        {--since= : Timestamp updated_since untuk mode incremental (YYYY-MM-DD HH:MM:SS)}
        {--dry-run : Simulasi sinkronisasi tanpa menulis ke database}
        {--auto-create : Otomatis buat akun users baru bagi karyawan AKTIF HRIS yang belum terdaftar}
        {--from-json= : Gunakan file JSON lokal alih-alih memanggil API HRIS}';

    protected $description = 'Sinkronisasi master data karyawan dari API HRIS Avicenna ke hris_employees dan tabel users.';

    public function handle(HrisEmployeeSyncService $syncService): int
    {
        if (! config('services.hris.sync_enabled', true) && ! $this->option('from-json')) {
            $this->warn('HRIS_SYNC_ENABLED bernilai false. Melewati sinkronisasi API.');

            return self::SUCCESS;
        }

        $mode = (string) $this->option('mode');
        $dryRun = (bool) $this->option('dry-run');
        $autoCreate = (bool) $this->option('auto-create');
        $jsonPath = $this->option('from-json');
        $since = $this->option('since') ? (string) $this->option('since') : null;

        try {
            if (is_string($jsonPath) && $jsonPath !== '') {
                if (! is_file($jsonPath)) {
                    $this->error("File JSON tidak ditemukan: {$jsonPath}");

                    return self::FAILURE;
                }
                $decoded = json_decode((string) file_get_contents($jsonPath), true);
                $records = is_array($decoded['data'] ?? null) ? $decoded['data'] : [];
                $result = $syncService->syncFromRecords(
                    records: $records,
                    dryRun: $dryRun,
                    mode: $mode,
                    source: 'json',
                    updatedSince: $since,
                    autoCreateUsers: $autoCreate
                );
            } else {
                $result = $syncService->syncFromApi(
                    dryRun: $dryRun,
                    mode: $mode,
                    updatedSince: $since,
                    autoCreateUsers: $autoCreate
                );
            }

            $stats = $result['stats'];
            $label = $dryRun ? 'DRY-RUN' : 'LIVE';
            $this->info("[{$label}] Sinkronisasi HRIS selesai (total fetch: {$result['log']->total_fetched}).");
            $this->table(
                ['Metrik', 'Jumlah'],
                [
                    ['HRIS Master Baru', $stats['hris_created']],
                    ['HRIS Master Diperbarui', $stats['hris_updated']],
                    ['User Tertaut (Matched)', $stats['user_matched']],
                    ['User Diperbarui', $stats['user_updated']],
                    ['User Baru Dibuat', $stats['user_created']],
                    ['User Dinonaktifkan', $stats['user_deactivated']],
                    ['Kandidat User Baru Eligible', count($stats['eligible_new_users'])],
                    ['Konflik', count($stats['conflicts'])],
                ]
            );

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->error('Sinkronisasi HRIS gagal: ' . $e->getMessage());

            return self::FAILURE;
        }
    }
}
