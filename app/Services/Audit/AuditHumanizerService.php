<?php

namespace App\Services\Audit;

use App\Models\NewMigration\AuditLog;
use Illuminate\Support\Carbon;

/**
 * Mengubah entri AuditLog menjadi payload terstruktur dengan dua sudut pandang:
 * bahasa awam (non-teknis) dan detail teknis (developer).
 */
class AuditHumanizerService
{
    /** @var array<string, string> */
    private const FIELD_LABELS = [
        'name' => 'Nama',
        'nama' => 'Nama',
        'username' => 'Username',
        'email' => 'Email',
        'no_hp' => 'No. HP',
        'kode_karyawan' => 'Kode Karyawan',
        'unit' => 'Unit Sekolah',
        'jenjang' => 'Jenjang',
        'kelas' => 'Kelas',
        'sub_kelas' => 'Sub Kelas',
        'departemen' => 'Departemen',
        'departement_id' => 'Departemen',
        'dept_id' => 'Departemen',
        'jabatan' => 'Jabatan',
        'roles' => 'Hak Akses (Role)',
        'permissions' => 'Izin Akses',
        'direct_permissions' => 'Izin Langsung',
        'status' => 'Status',
        'status_wig' => 'Status WIG',
        'column_id' => 'Kolom Kanban',
        'priority' => 'Prioritas',
        'title' => 'Judul',
        'judul_kendala' => 'Judul Kendala',
        'detail_kendala' => 'Detail Kendala',
        'lokasi_sekolah' => 'Unit Sekolah',
        'lokasi_kendala' => 'Lokasi Kendala',
        'pic_id' => 'Penanggung Jawab (PIC)',
        'admin_humas_id' => 'Admin Humas',
        'admin_id' => 'Admin',
        'user_id' => 'Pengguna',
        'is_active' => 'Status Aktif',
        'is_pinned' => 'Disematkan',
        'is_published' => 'Dipublikasikan',
        'rating' => 'Rating Kepuasan',
        'kepuasan' => 'Ulasan Kepuasan',
        'penanganan' => 'Catatan Penanganan',
        'waktu_dijemput' => 'Waktu Jemput',
        'confirm_satpam_at' => 'Konfirmasi Keluar Satpam',
        'confirm_guru_at' => 'Konfirmasi Guru',
        'due_date' => 'Tenggat Waktu',
        'start_date' => 'Tanggal Mulai',
        'target_date' => 'Target Selesai',
        'urgency_score' => 'Skor Urgensi',
        'urgency_level' => 'Level Urgensi',
        'nama_option' => 'Nama Opsi',
        'kategori_pic' => 'Kategori PIC',
        'password' => 'Kata Sandi',
        'filter_sheet' => 'Cakupan Tab',
        'schema_preset' => 'Preset Skema SQL',
        'table_name' => 'Nama Tabel SQL',
        'sql_mode' => 'Mode Query SQL',
        'chunk_size' => 'Jumlah Baris / Batch',
        'include_warnings' => 'Sertakan Baris Warning',
        'include_errors' => 'Sertakan Baris Error',
        'include_timestamps' => 'Sertakan Timestamps',
        'tahun_ajaran' => 'Tahun Ajaran',
        'status_siswa' => 'Status Siswa',
        'export_format' => 'Format Keluaran',
    ];

    /** @var array<string, array{label: string, badge: string}> */
    private const SEVERITY_META = [
        AuditModuleRegistry::SEVERITY_INFO => ['label' => 'Normal', 'badge' => 'info'],
        AuditModuleRegistry::SEVERITY_WARNING => ['label' => 'Perlu Perhatian', 'badge' => 'warning'],
        AuditModuleRegistry::SEVERITY_CRITICAL => ['label' => 'Kritis', 'badge' => 'critical'],
    ];

    /**
     * Transformasikan satu record AuditLog untuk tampilan tabel & drawer UI.
     *
     * @return array<string, mixed>
     */
    public function formatRecord(AuditLog $log): array
    {
        $changes = is_iterable($log->attribute_changes)
            ? collect($log->attribute_changes)->toArray()
            : [];
        $properties = is_iterable($log->properties)
            ? collect($log->properties)->toArray()
            : [];

        $diffRows = $this->buildDiffRows($changes);
        $severity = (string) ($log->severity ?: AuditModuleRegistry::SEVERITY_INFO);
        $severityMeta = self::SEVERITY_META[$severity] ?? self::SEVERITY_META[AuditModuleRegistry::SEVERITY_INFO];
        $networkScope = (string) ($properties['network_scope'] ?? 'unknown');

        $actorName = $log->actor_name
            ?: ($log->causer?->name ?? ($properties['guest_name'] ?? 'Tamu / Sistem'));

        $createdAt = $log->created_at?->timezone(config('app.timezone', 'Asia/Jakarta'));

        return [
            'id' => (int) $log->id,
            'created_at_formatted' => $createdAt?->format('d M Y, H:i:s') ?? '-',
            'created_at_human' => $createdAt?->diffForHumans() ?? '-',
            'created_at_iso' => $createdAt?->toIso8601String(),
            'actor' => [
                'name' => $actorName,
                'role' => $log->actor_role ?: ($log->causer ? 'Pengguna Internal' : 'Publik / Sistem'),
                'unit' => $log->actor_unit ?: '-',
                'causer_type' => $log->causer_type,
                'causer_id' => $log->causer_id,
            ],
            'human' => [
                'category' => (string) ($log->category ?: AuditModuleRegistry::CATEGORY_ACTIVITY),
                'category_label' => AuditModuleRegistry::categoryLabel($log->category),
                'module_label' => AuditModuleRegistry::moduleLabel((string) $log->module),
                'event_label' => AuditModuleRegistry::eventLabel($log->event),
                'summary' => $this->buildHumanSummary($log, $actorName, $diffRows, $properties),
                'change_summary' => $this->buildChangeSummaryText($diffRows, $properties),
                'device_summary' => $this->buildDeviceSummary($log, $networkScope),
                'network_label' => $this->networkScopeLabel($networkScope),
                'severity_label' => $severityMeta['label'],
                'diff_rows' => $diffRows,
                'anomalies' => $this->extractAnomalies($properties),
            ],
            'developer' => [
                'log_name' => $log->log_name,
                'module' => $log->module,
                'event' => $log->event,
                'severity' => $severity,
                'subject_type' => $log->subject_type,
                'subject_basename' => $log->subject_type ? class_basename($log->subject_type) : null,
                'subject_id' => $log->subject_id,
                'batch_key' => $log->batch_key,
                'http_method' => $log->http_method,
                'url' => $log->url,
                'ip_address' => $log->ip_address,
                'network_scope' => $networkScope,
                'device_type' => $log->device_type,
                'device_name' => $log->device_name,
                'os_name' => $log->os_name,
                'browser_name' => $log->browser_name,
                'device_fingerprint' => $log->device_fingerprint,
                'user_agent' => $log->user_agent,
                'attribute_changes' => $changes,
                'properties' => $properties,
            ],
        ];
    }

    /**
     * Susun daftar baris perbandingan nilai lama vs baru dengan label awam.
     *
     * @param  array<string, mixed>  $changes
     * @return array<int, array{field: string, label: string, old: string, new: string, raw_old: mixed, raw_new: mixed}>
     */
    public function buildDiffRows(array $changes): array
    {
        $oldMap = is_array($changes['old'] ?? null) ? $changes['old'] : [];
        $newMap = is_array($changes['attributes'] ?? null) ? $changes['attributes'] : [];
        $keys = array_values(array_unique(array_merge(array_keys($oldMap), array_keys($newMap))));

        $rows = [];
        foreach ($keys as $key) {
            $rawOld = $oldMap[$key] ?? null;
            $rawNew = $newMap[$key] ?? null;

            $rows[] = [
                'field' => (string) $key,
                'label' => $this->translateFieldLabel((string) $key),
                'old' => $this->formatValueForHuman($rawOld),
                'new' => $this->formatValueForHuman($rawNew),
                'raw_old' => $rawOld,
                'raw_new' => $rawNew,
            ];
        }

        return $rows;
    }

    public function translateFieldLabel(string $field): string
    {
        $normalized = strtolower($field);

        return self::FIELD_LABELS[$normalized]
            ?? ucfirst(str_replace('_', ' ', $field));
    }

    public function formatValueForHuman(mixed $value): string
    {
        if ($value === null || $value === '') {
            return 'Kosong';
        }

        if (is_bool($value)) {
            return $value ? 'Ya' : 'Tidak';
        }

        if (is_array($value)) {
            if ($value === []) {
                return 'Kosong';
            }

            $flat = array_map(
                fn ($item) => is_scalar($item) ? (string) $item : json_encode($item, JSON_UNESCAPED_UNICODE),
                $value
            );

            return mb_strimwidth(implode(', ', $flat), 0, 140, '...');
        }

        $stringValue = (string) $value;
        if (preg_match('/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/', $stringValue) === 1) {
            try {
                return Carbon::parse($stringValue)
                    ->timezone(config('app.timezone', 'Asia/Jakarta'))
                    ->format('d M Y, H:i');
            } catch (\Throwable) {
                return $stringValue;
            }
        }

        return mb_strimwidth($stringValue, 0, 140, '...');
    }

    /**
     * @param  array<int, array{field: string, label: string, old: string, new: string}>  $diffRows
     * @param  array<string, mixed>  $properties
     */
    private function buildHumanSummary(
        AuditLog $log,
        string $actorName,
        array $diffRows,
        array $properties
    ): string {
        $base = trim((string) $log->description);
        $anomalies = $this->extractAnomalies($properties);

        if ($anomalies !== []) {
            $flags = implode(' & ', $anomalies);
            $deviceText = $this->buildDeviceSummary($log, (string) ($properties['network_scope'] ?? 'unknown'));

            return "{$actorName}: {$base} ({$flags} — {$deviceText})";
        }

        if ($log->event === 'updated' && $diffRows !== []) {
            $firstChanges = array_slice(array_map(
                fn (array $row): string => "{$row['label']} ({$row['old']} → {$row['new']})",
                $diffRows
            ), 0, 2);

            $suffix = count($diffRows) > 2 ? ' (+' . (count($diffRows) - 2) . ' kolom lain)' : '';

            return "{$base}: " . implode(', ', $firstChanges) . $suffix;
        }

        return $base !== '' ? $base : AuditModuleRegistry::eventLabel($log->event);
    }

    /**
     * @param  array<int, array{field: string, label: string, old: string, new: string}>  $diffRows
     * @param  array<string, mixed>  $properties
     */
    private function buildChangeSummaryText(array $diffRows, array $properties = []): string
    {
        if ($diffRows === []) {
            if (! empty($properties['files']) && is_array($properties['files'])) {
                $firstFile = $properties['files'][0] ?? null;
                if (is_array($firstFile)) {
                    $name = $firstFile['original_name'] ?? 'file';
                    $size = $firstFile['size_human'] ?? '';
                    return trim("File: {$name} ({$size})");
                }
            }

            if (! empty($properties['failed_fields']) && is_array($properties['failed_fields'])) {
                return 'Kolom gagal: ' . implode(', ', array_slice($properties['failed_fields'], 0, 3));
            }

            if (! empty($properties['status_code'])) {
                return 'HTTP ' . $properties['status_code'];
            }

            return '-';
        }

        $parts = array_slice(array_map(
            fn (array $row): string => "{$row['label']}: {$row['old']} → {$row['new']}",
            $diffRows
        ), 0, 2);

        if (count($diffRows) > 2) {
            $parts[] = '+' . (count($diffRows) - 2) . ' perubahan lain';
        }

        return implode(' · ', $parts);
    }

    private function buildDeviceSummary(AuditLog $log, string $networkScope): string
    {
        if ($log->device_type === 'cli') {
            return 'Perintah Sistem (CLI)';
        }

        $deviceCategory = match ($log->device_type) {
            'mobile' => 'HP',
            'tablet' => 'Tablet',
            'desktop' => 'Komputer',
            'bot' => 'Bot / Otomatis',
            default => 'Perangkat Tidak Dikenal',
        };

        $detail = $log->device_name ?: ($log->os_name ?: '');
        $browser = $log->browser_name ?: '';
        $devicePart = $detail !== '' ? "{$deviceCategory} ({$detail})" : $deviceCategory;
        if ($browser !== '' && ! str_contains($devicePart, $browser)) {
            $devicePart .= " · {$browser}";
        }

        $networkPart = $this->networkScopeLabel($networkScope);

        return "{$devicePart} · {$networkPart}";
    }

    private function networkScopeLabel(string $scope): string
    {
        return match ($scope) {
            'local_network' => 'Jaringan Lokal / Wi-Fi Sekolah',
            'public_internet' => 'Internet Publik',
            'cli' => 'Server / Terminal Lokal',
            default => 'Jaringan Tidak Diketahui',
        };
    }

    /**
     * @param  array<string, mixed>  $properties
     * @return array<int, string>
     */
    private function extractAnomalies(array $properties): array
    {
        $flags = [];

        if (! empty($properties['is_new_device'])) {
            $flags[] = 'Perangkat Baru';
        }

        if (! empty($properties['is_new_ip'])) {
            $flags[] = 'IP Baru';
        }

        return $flags;
    }
}
