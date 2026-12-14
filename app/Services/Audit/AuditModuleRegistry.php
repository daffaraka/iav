<?php

namespace App\Services\Audit;

use Illuminate\Database\Eloquent\Model;

/**
 * Registri terpusat modul audit, pemetaan model ke modul/label,
 * tingkat kekritisan event, dan daftar field sensitif yang wajib di-redact.
 */
final class AuditModuleRegistry
{
    public const SEVERITY_INFO = 'info';
    public const SEVERITY_WARNING = 'warning';
    public const SEVERITY_CRITICAL = 'critical';

    public const CATEGORY_ACTIVITY = 'activity';
    public const CATEGORY_VALIDATION = 'validation';
    public const CATEGORY_ERROR = 'error';

    /** @var array<string, string> */
    public const CATEGORIES = [
        self::CATEGORY_ACTIVITY => 'Aktivitas & Data',
        self::CATEGORY_VALIDATION => 'Validasi & Upload',
        self::CATEGORY_ERROR => 'Error Sistem & Frontend',
    ];

    /** @var array<string, string> */
    public const MODULES = [
        'auth' => 'Auth & Keamanan',
        'iam' => 'User & RBAC',
        'aqr_tiket' => 'AQR Helpdesk & Tiket',
        'aqr_tiket_karyawan' => 'AQR Tiket Karyawan',
        'kanban_project' => 'Timeline Project & Kanban',
        'wig_sdm' => 'WIG & Departemen',
        'akademik' => 'Master Akademik & Prestasi',
        'siswa_sql_generator' => 'Generator SQL Siswa',
        'penjemputan' => 'Penjemputan & QR',
        'sdm_budaya' => 'Rekrutmen & Avicenna Way',
        'operasional' => 'Operasional & Ekspor',
        'frontend' => 'Frontend Browser (React)',
        'system' => 'Sistem',
    ];

    /** @var array<string, string> */
    public const EVENT_LABELS = [
        'created' => 'Dibuat',
        'updated' => 'Diperbarui',
        'deleted' => 'Dihapus',
        'restored' => 'Dipulihkan',
        'login' => 'Login Berhasil',
        'logout' => 'Logout',
        'login_failed' => 'Login Gagal',
        'lockout' => 'Akun Terkunci (Rate Limit)',
        'password_reset' => 'Reset Password',
        'password_changed' => 'Ganti Password',
        'profile_updated' => 'Update Profil',
        'account_deleted' => 'Hapus Akun',
        'roles_synced' => 'Sinkronisasi Role',
        'permissions_synced' => 'Sinkronisasi Permission',
        'direct_permissions_updated' => 'Update Permission Langsung',
        'public_ticket_submitted' => 'Tiket Publik Dikirim',
        'ticket_assigned' => 'Disposisi PIC Tiket',
        'ticket_forwarded' => 'Tiket Diteruskan',
        'ticket_processed' => 'Tiket Diproses',
        'ticket_finished' => 'Tiket Diselesaikan',
        'ticket_rated' => 'Rating Kepuasan Tiket',
        'tickets_truncated' => 'Hapus Semua Tiket (Truncate)',
        'faq_promoted' => 'Promosi Tiket ke FAQ',
        'ai_analyzed' => 'Analisis AI Tiket',
        'ai_bulk_analyzed' => 'Analisis AI Massal',
        'urgency_recalculated' => 'Hitung Ulang Skor Urgensi',
        'ticket_karyawan_submitted' => 'Tiket Karyawan Dikirim',
        'progress_added' => 'Progres Ditambahkan',
        'ticket_karyawan_rated' => 'Rating Tiket Karyawan',
        'pic_changed' => 'Perubahan PIC',
        'task_moved' => 'Pindah Kolom Task',
        'task_recurrence_toggled' => 'Update Task Berulang',
        'checklist_toggled' => 'Toggle Checklist',
        'collaborators_synced' => 'Sinkronisasi Kolaborator',
        'labels_synced' => 'Sinkronisasi Label',
        'task_status_toggled' => 'Toggle Status Task WIG',
        'wig_created_by_dept' => 'WIG Dibuat per Departemen',
        'sql_source_uploaded' => 'Upload Sumber SQL Siswa',
        'sql_rebuilt' => 'Rebuild SQL Siswa',
        'sql_downloaded' => 'Unduh File SQL Siswa',
        'normalized_exported' => 'Ekspor Data Siswa (CSV/XLSX)',
        'anomalies_downloaded' => 'Unduh Laporan Anomali Siswa',
        'qr_pickup_scanned' => 'Scan QR Penjemputan',
        'satpam_confirm_arrival' => 'Satpam Konfirmasi Kedatangan',
        'satpam_confirm_exit' => 'Satpam Konfirmasi Keluar',
        'satpam_confirm_ojol' => 'Satpam Konfirmasi Ojol',
        'guru_confirm_handover' => 'Guru Konfirmasi Penyerahan',
        'daily_pickup_generated' => 'Generate Penjemputan Harian',
        'daily_pickup_reset' => 'Reset Penjemputan Harian',
        'aw_batch_saved' => 'Simpan Batch Avicenna Way',
        'notification_pref_updated' => 'Update Preferensi Notifikasi',
        'validation_failed' => 'Validasi Form Gagal',
        'upload_failed' => 'Upload File / Gambar Gagal',
        'upload_too_large' => 'Ukuran Upload Terlalu Besar (413)',
        'http_error' => 'Error Akses / Server (HTTP)',
        'client_js_error' => 'Error JavaScript Browser',
        'client_react_crash' => 'Crash Komponen React',
        'client_network_error' => 'Gagal Koneksi / Request Browser',
        'client_upload_rejected' => 'Upload Ditolak di Browser',
        'controller_mutation' => 'Aksi Perubahan Controller',
        'file_exported' => 'Ekspor / Unduh File',
    ];

    /** @var array<int, string> */
    public const SENSITIVE_FIELDS = [
        'password',
        'remember_token',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'password_confirmation',
        'current_password',
        'api_key',
        'token',
    ];

    /**
     * Peta model Eloquent ke [module, label entitas].
     *
     * @var array<class-string, array{module: string, label: string}>
     */
    private const MODEL_META = [
        \App\Models\User::class => ['module' => 'iam', 'label' => 'User'],
        \Spatie\Permission\Models\Role::class => ['module' => 'iam', 'label' => 'Role'],
        \Spatie\Permission\Models\Permission::class => ['module' => 'iam', 'label' => 'Permission'],
        \App\Models\Tiket::class => ['module' => 'aqr_tiket', 'label' => 'Tiket AQR'],
        \App\Models\ProgresTiket::class => ['module' => 'aqr_tiket', 'label' => 'Progres Tiket AQR'],
        \App\Models\AqrOption::class => ['module' => 'aqr_tiket', 'label' => 'Opsi AQR'],
        \App\Models\TopikPermasalahan::class => ['module' => 'aqr_tiket', 'label' => 'Topik Permasalahan'],
        \App\Models\FeaturedQuestion::class => ['module' => 'aqr_tiket', 'label' => 'Featured Question'],
        \App\Models\TiketKaryawan::class => ['module' => 'aqr_tiket_karyawan', 'label' => 'Tiket Karyawan'],
        \App\Models\ProgresTiketKaryawan::class => ['module' => 'aqr_tiket_karyawan', 'label' => 'Progres Tiket Karyawan'],
        \App\Models\NewMigration\Project::class => ['module' => 'kanban_project', 'label' => 'Project'],
        \App\Models\NewMigration\ProgramKerja::class => ['module' => 'kanban_project', 'label' => 'Program Kerja'],
        \App\Models\NewMigration\Board::class => ['module' => 'kanban_project', 'label' => 'Board Kanban'],
        \App\Models\NewMigration\Task::class => ['module' => 'kanban_project', 'label' => 'Task Kanban'],
        \App\Models\NewMigration\Checklist::class => ['module' => 'kanban_project', 'label' => 'Checklist Task'],
        \App\Models\NewMigration\Comment::class => ['module' => 'kanban_project', 'label' => 'Komentar Task'],
        \App\Models\NewMigration\TaskLabel::class => ['module' => 'kanban_project', 'label' => 'Label Task'],
        \App\Models\Meeting::class => ['module' => 'kanban_project', 'label' => 'Meeting'],
        \App\Models\TaskWeight::class => ['module' => 'kanban_project', 'label' => 'Bobot Task'],
        \App\Models\KategoriProgramKerja::class => ['module' => 'kanban_project', 'label' => 'Kategori Program Kerja'],
        \App\Models\MasterLabel::class => ['module' => 'kanban_project', 'label' => 'Master Label'],
        \App\Models\Departement::class => ['module' => 'wig_sdm', 'label' => 'Departemen'],
        \App\Models\Wig::class => ['module' => 'wig_sdm', 'label' => 'WIG'],
        \App\Models\WigHistory::class => ['module' => 'wig_sdm', 'label' => 'Histori WIG'],
        \App\Models\WigProgress::class => ['module' => 'wig_sdm', 'label' => 'Progres WIG'],
        \App\Models\LeadMeasure::class => ['module' => 'wig_sdm', 'label' => 'Lead Measure'],
        \App\Models\TaskProcess::class => ['module' => 'wig_sdm', 'label' => 'Task WIG'],
        \App\Models\Sekolah::class => ['module' => 'akademik', 'label' => 'Sekolah'],
        \App\Models\MasterKelas::class => ['module' => 'akademik', 'label' => 'Master Kelas'],
        \App\Models\MasterSiswa::class => ['module' => 'akademik', 'label' => 'Data Siswa'],
        \App\Models\MasterPt::class => ['module' => 'akademik', 'label' => 'Master PTN/PTS'],
        \App\Models\PersebaranPt::class => ['module' => 'akademik', 'label' => 'Persebaran PT'],
        \App\Models\DataPtnSiswa::class => ['module' => 'akademik', 'label' => 'Data PTN Siswa'],
        \App\Models\MasterPrestasiSiswa::class => ['module' => 'akademik', 'label' => 'Prestasi Siswa'],
        \App\Models\MasterPrestasiGuru::class => ['module' => 'akademik', 'label' => 'Prestasi Guru'],
        \App\Models\PenjemputanHarian::class => ['module' => 'penjemputan', 'label' => 'Penjemputan Harian'],
        \App\Models\LowonganPekerjaan::class => ['module' => 'sdm_budaya', 'label' => 'Lowongan Pekerjaan'],
        \App\Models\LowonganApply::class => ['module' => 'sdm_budaya', 'label' => 'Pelamar Lowongan'],
        \App\Models\LowonganProgress::class => ['module' => 'sdm_budaya', 'label' => 'Progres Rekrutmen'],
        \App\Models\AwActivity::class => ['module' => 'sdm_budaya', 'label' => 'Avicenna Way'],
        \App\Models\NewMigration\NotificationPreference::class => ['module' => 'sdm_budaya', 'label' => 'Preferensi Notifikasi'],
    ];

    public static function resolveModuleForSubject(?Model $subject): string
    {
        if ($subject === null) {
            return 'system';
        }

        return self::MODEL_META[$subject::class]['module'] ?? 'system';
    }

    public static function resolveEntityLabel(?Model $subject): string
    {
        if ($subject === null) {
            return 'Entitas';
        }

        return self::MODEL_META[$subject::class]['label'] ?? class_basename($subject);
    }

    public static function defaultSeverityForEvent(string $event): string
    {
        return match ($event) {
            'tickets_truncated', 'lockout', 'account_deleted', 'client_react_crash' => self::SEVERITY_CRITICAL,
            'deleted', 'login_failed', 'roles_synced', 'permissions_synced',
            'direct_permissions_updated', 'sql_downloaded', 'daily_pickup_reset',
            'validation_failed', 'upload_failed', 'upload_too_large', 'http_error',
            'client_js_error', 'client_network_error', 'client_upload_rejected' => self::SEVERITY_WARNING,
            default => self::SEVERITY_INFO,
        };
    }

    public static function resolveCategoryForEvent(string $event, string $module = ''): string
    {
        if (in_array($event, [
            'validation_failed',
            'upload_failed',
            'upload_too_large',
            'client_upload_rejected',
        ], true)) {
            return self::CATEGORY_VALIDATION;
        }

        if (in_array($event, [
            'http_error',
            'client_js_error',
            'client_react_crash',
            'client_network_error',
        ], true) || $module === 'frontend') {
            return self::CATEGORY_ERROR;
        }

        return self::CATEGORY_ACTIVITY;
    }

    public static function categoryLabel(?string $category): string
    {
        return self::CATEGORIES[$category ?? self::CATEGORY_ACTIVITY] ?? 'Aktivitas & Data';
    }

    public static function moduleLabel(string $module): string
    {
        return self::MODULES[$module] ?? $module;
    }

    public static function eventLabel(?string $event): string
    {
        if ($event === null || $event === '') {
            return '-';
        }

        return self::EVENT_LABELS[$event] ?? ucfirst(str_replace('_', ' ', $event));
    }

    /**
     * Masking rekursif field sensitif agar kredensial tidak pernah tersimpan di log.
     *
     * @param  array<mixed>  $data
     * @return array<mixed>
     */
    public static function redactArray(array $data): array
    {
        $result = [];

        foreach ($data as $key => $value) {
            $normalizedKey = is_string($key) ? strtolower($key) : '';
            if ($normalizedKey !== '' && in_array($normalizedKey, self::SENSITIVE_FIELDS, true)) {
                $result[$key] = '[REDACTED]';

                continue;
            }

            if (is_array($value)) {
                $result[$key] = self::redactArray($value);

                continue;
            }

            $result[$key] = $value;
        }

        return $result;
    }
}
