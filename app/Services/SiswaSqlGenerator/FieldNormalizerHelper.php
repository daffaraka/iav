<?php

namespace App\Services\SiswaSqlGenerator;

class FieldNormalizerHelper
{
    private const MONTH_MAP = [
        'januari' => 1, 'january' => 1, 'jan' => 1,
        'februari' => 2, 'pebruari' => 2, 'february' => 2, 'feb' => 2, 'peb' => 2,
        'maret' => 3, 'march' => 3, 'mar' => 3,
        'april' => 4, 'apr' => 4,
        'mei' => 5, 'may' => 5,
        'juni' => 6, 'june' => 6, 'jun' => 6,
        'juli' => 7, 'july' => 7, 'jul' => 7,
        'agustus' => 8, 'august' => 8, 'agu' => 8, 'agt' => 8, 'aug' => 8,
        'september' => 9, 'sep' => 9, 'sept' => 9,
        'oktober' => 10, 'october' => 10, 'okt' => 10, 'oct' => 10,
        'november' => 11, 'nopember' => 11, 'nov' => 11, 'nop' => 11,
        'desember' => 12, 'december' => 12, 'des' => 12, 'dec' => 12,
    ];

    private const MALE_TOKENS = [
        'l', 'lk', 'laki', 'lelaki', 'lakilaki', 'laki2', 'pria', 'm', 'male', 'putra', 'cowok', 'boy',
    ];

    private const FEMALE_TOKENS = [
        'p', 'pr', 'perempuan', 'wanita', 'f', 'female', 'putri', 'cewek', 'girl',
    ];

    /**
     * Normalize Jenis Kelamin (L/Lelaki/Laki-Laki & P/Perempuan/Wanita).
     *
     * @return array{value: ?string, gender_code: ?string, status: string, note: ?string}
     */
    public static function normalizeJenisKelamin(string $raw, string $targetFormat = 'full'): array
    {
        $trimmed = trim($raw);
        if ($trimmed === '' || $trimmed === '-') {
            return ['value' => null, 'gender_code' => null, 'status' => 'error', 'note' => 'Jenis kelamin kosong'];
        }

        $token = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $trimmed) ?? '');
        $maleTarget = $targetFormat === 'short' ? 'L' : 'Laki-laki';
        $femaleTarget = $targetFormat === 'short' ? 'P' : 'Perempuan';

        if (in_array($token, self::MALE_TOKENS, true)) {
            $changed = $trimmed !== $maleTarget;
            return [
                'value' => $maleTarget,
                'gender_code' => 'L',
                'status' => $changed ? 'fixed' : 'clean',
                'note' => $changed ? "Jenis kelamin '{$trimmed}' diseragamkan ke '{$maleTarget}'" : null,
            ];
        }

        if (in_array($token, self::FEMALE_TOKENS, true)) {
            $changed = $trimmed !== $femaleTarget;
            return [
                'value' => $femaleTarget,
                'gender_code' => 'P',
                'status' => $changed ? 'fixed' : 'clean',
                'note' => $changed ? "Jenis kelamin '{$trimmed}' diseragamkan ke '{$femaleTarget}'" : null,
            ];
        }

        return [
            'value' => null,
            'gender_code' => null,
            'status' => 'error',
            'note' => "Nilai jenis kelamin tidak dikenali (bukan L/P): '{$trimmed}'",
        ];
    }

    /**
     * Normalize Tanggal Lahir from Excel serial, DMY/MDY/ISO, or Indonesian/English month names to YYYY-MM-DD.
     *
     * @return array{value: ?string, status: string, note: ?string}
     */
    public static function normalizeTanggalLahir(string $raw, bool $isExcelDate = false, string $dateOrder = 'DMY'): array
    {
        $trimmed = trim($raw);
        if ($trimmed === '' || $trimmed === '-') {
            return ['value' => null, 'status' => 'error', 'note' => 'Tanggal lahir kosong'];
        }

        $extraNote = null;
        if (str_contains($trimmed, ',') && preg_match('/^[a-zA-Z\s\.]+,\s*(.+)$/', $trimmed, $m)) {
            $trimmed = trim($m[1]);
            $extraNote = 'Nama tempat di kolom tanggal dipisahkan otomatis';
        }

        if (is_numeric($trimmed) && ($isExcelDate || ((float) $trimmed >= 18264 && (float) $trimmed <= 55000))) {
            $serial = (int) floor((float) $trimmed);
            $unix = ($serial - 25569) * 86400;
            $formatted = gmdate('Y-m-d', $unix);
            return self::validateCalendarDate($formatted, "Serial tanggal Excel '{$raw}' dikonversi ke {$formatted}", true);
        }

        if (preg_match('/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/', $trimmed, $m)) {
            $y = (int) $m[1];
            $mo = (int) $m[2];
            $d = (int) $m[3];
            if (!checkdate($mo, $d, $y)) {
                return ['value' => null, 'status' => 'error', 'note' => "Tanggal tidak valid di kalender: '{$raw}'"];
            }
            $formatted = sprintf('%04d-%02d-%02d', $y, $mo, $d);
            $wasCleanIso = $trimmed === $formatted && $extraNote === null;
            $note = $wasCleanIso ? null : ($extraNote ?? "Format tanggal '{$raw}' dinormalisasi ke {$formatted}");
            return self::validateCalendarDate($formatted, $note, !$wasCleanIso);
        }

        if (preg_match('/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/', $trimmed, $m)) {
            return self::parseNumericSlashDate((int) $m[1], (int) $m[2], (int) $m[3], $raw, $dateOrder, $extraNote);
        }

        $textParsed = self::parseTextualDate($trimmed);
        if ($textParsed !== null) {
            $typoNote = $textParsed['typo_month'] !== null
                ? "Typo bulan '{$textParsed['typo_month']}' dikoreksi & dikonversi ke {$textParsed['date']}"
                : "Format tanggal teks '{$raw}' dikonversi ke {$textParsed['date']}";
            $note = $extraNote ? "{$extraNote}; {$typoNote}" : $typoNote;
            return self::validateCalendarDate($textParsed['date'], $note, true, $textParsed['typo_month'] !== null);
        }

        return ['value' => null, 'status' => 'error', 'note' => "Format tanggal lahir tidak dapat dibaca: '{$raw}'"];
    }

    /**
     * Normalize Nomor Telepon (handles missing leading 0, +62/62, separators, multi-number, scientific notation).
     *
     * @return array{value: ?string, status: string, note: ?string}
     */
    public static function normalizeNoTelepon(string $raw, string $phoneFormat = 'local'): array
    {
        $trimmed = ltrim(trim($raw), "'");
        if ($trimmed === '' || $trimmed === '-' || in_array(strtolower($trimmed), ['tidak ada', 'n/a', 'na', 'null'], true)) {
            return ['value' => null, 'status' => 'warning', 'note' => 'Nomor telepon kosong'];
        }

        if (preg_match('/^\d+[\.,]\d+e\+?\d+$/i', str_replace(' ', '', $trimmed))) {
            return [
                'value' => null,
                'status' => 'error',
                'note' => "Notasi ilmiah Excel terdeteksi ('{$trimmed}') — digit belakang hilang, ubah format sel ke Text di Excel",
            ];
        }

        $notes = [];
        $working = $trimmed;

        // Split multi-number cells separated by newline, slash, comma, semicolon, pipe, or "atau"
        if (preg_match('/[\r\n\/,;|]|\batau\b/i', $working)) {
            $parts = preg_split('/[\r\n\/,;|]+|\batau\b/i', $working) ?: [$working];
            $parts = array_values(array_filter(array_map(fn ($p) => ltrim(trim((string) $p), "'"), $parts), fn ($p) => $p !== ''));

            // If at least one part looks like a valid phone number (>= 9 digits without prose words), pick the best valid candidate
            $validPart = null;
            foreach ($parts as $part) {
                if (!preg_match('/[a-zA-Z]{2,}/', $part)) {
                    $partDigits = preg_replace('/\D+/', '', $part) ?? '';
                    if (strlen($partDigits) >= 9 && strlen($partDigits) <= 15) {
                        $validPart = $part;
                        break;
                    }
                }
            }

            if ($validPart !== null) {
                $working = $validPart;
                if (count($parts) > 1) {
                    $notes[] = 'Lebih dari 1 nomor terdeteksi, mengambil nomor utama';
                }
            } else {
                $working = $parts[0] ?? $working;
            }
        }

        // Handle labeled or space-separated multiple numbers (e.g. "08122489040 (Ayah) 081320519116(Ibu)" or "081284951889 021 29318950")
        $spaceParts = preg_split('/\s+(?=(?:\+?62|0)[1-9]\d)/', $working) ?: [$working];
        if (count($spaceParts) > 1 && !preg_match('/[a-zA-Z]{2,}/', $spaceParts[0])) {
            $firstDigits = preg_replace('/\D+/', '', $spaceParts[0]) ?? '';
            if (strlen($firstDigits) >= 9 && strlen($firstDigits) <= 15) {
                $working = trim($spaceParts[0]);
                $notes[] = 'Lebih dari 1 nomor terdeteksi, mengambil nomor utama';
            }
        } elseif (preg_match_all('/(?:\+?62|0)\d{2,3}(?:[\-\.]?\d{3,5}){1,3}/', $working, $phoneMatches) && count($phoneMatches[0]) >= 1) {
            $strippedProse = preg_replace('/\b(?:ayah|ibu|wali|mama|papa|bapak|hp|wa|telp|rumah|kantor)\b/i', '', $working) ?? $working;
            if (count($phoneMatches[0]) > 1 || $strippedProse !== $working) {
                $working = trim($phoneMatches[0][0]);
                $notes[] = count($phoneMatches[0]) > 1
                    ? 'Lebih dari 1 nomor terdeteksi, mengambil nomor utama'
                    : 'Label teks pada nomor telepon dibersihkan';
            }
        }

        if (preg_match('/[a-zA-Z]/', $working)) {
            return ['value' => null, 'status' => 'error', 'note' => "Nomor telepon mengandung huruf: '{$raw}'"];
        }

        $digits = preg_replace('/\D+/', '', $working) ?? '';
        if ($digits === '') {
            return ['value' => null, 'status' => 'error', 'note' => "Nomor telepon tidak valid: '{$raw}'"];
        }

        if (str_starts_with($digits, '0062')) {
            $digits = '0' . ltrim(substr($digits, 4), '0');
            $notes[] = 'Prefix 0062 dikonversi';
        } elseif (str_starts_with($digits, '62')) {
            $digits = '0' . ltrim(substr($digits, 2), '0');
            $notes[] = 'Prefix 62/+62 dikonversi';
        } elseif (str_starts_with($digits, '8') && strlen($digits) >= 9 && strlen($digits) <= 13) {
            $digits = '0' . $digits;
            $notes[] = 'Angka 0 di awal hilang (format angka Excel), ditambahkan otomatis';
        } elseif (str_starts_with($digits, '008')) {
            $digits = '0' . ltrim($digits, '0');
            $notes[] = 'Angka 0 ganda di awal dirapikan';
        }

        $len = strlen($digits);
        if ($len < 9 || $len > 15) {
            return [
                'value' => $digits,
                'status' => 'error',
                'note' => "Panjang nomor telepon tidak wajar ({$len} digit): '{$raw}'",
            ];
        }

        $finalValue = match ($phoneFormat) {
            'international' => str_starts_with($digits, '0') ? '62' . substr($digits, 1) : $digits,
            'e164' => str_starts_with($digits, '0') ? '+62' . substr($digits, 1) : '+' . $digits,
            default => $digits,
        };

        $hasWarning = str_contains(implode(' ', $notes), 'Lebih dari 1 nomor');
        $changed = $finalValue !== $trimmed;
        if ($changed && empty($notes)) {
            $notes[] = "Nomor telepon '{$trimmed}' dibersihkan ke '{$finalValue}'";
        }

        return [
            'value' => $finalValue,
            'status' => $hasWarning ? 'warning' : ($changed ? 'fixed' : 'clean'),
            'note' => !empty($notes) ? implode('; ', $notes) : null,
        ];
    }

    /**
     * Normalize Kelas consistently across KB, TK, SD, SMP, SMA (removes "Kelas " prefix & standardizes spacing).
     *
     * @return array{value: ?string, kelas: ?string, sub_kelas: ?string, status: string, note: ?string}
     */
    public static function normalizeKelas(string $raw, string $jenjang): array
    {
        $trimmed = trim(preg_replace('/\s+/', ' ', $raw) ?? $raw);
        if ($trimmed === '' || $trimmed === '-') {
            return [
                'value' => null,
                'kelas' => null,
                'sub_kelas' => null,
                'status' => 'warning',
                'note' => 'Kolom Kelas kosong (belum ditempatkan ke rombel)',
            ];
        }

        $notes = [];
        $working = $trimmed;

        // Remove redundant "Kelas " / "Kls " prefix (e.g. KB Pamulang: "Kelas B" -> "B")
        if (preg_match('/^(?:kelas|kls)\.?\s+(.+)$/i', $working, $m)) {
            $working = trim($m[1]);
            $notes[] = "Prefix 'Kelas' dihapus agar seragam ('{$trimmed}' -> '{$working}')";
        }

        $upper = strtoupper($working);

        // SD (1A - 6C) & SMA (10A - 12D): standardize to no-space label (e.g. "10 A" -> "10A") + split kelas/sub_kelas
        if (in_array($jenjang, ['SD', 'SMA'], true) && preg_match('/^(1[0-2]|[1-6])\s*([A-Z])$/', $upper, $m)) {
            $label = $m[1] . $m[2];
            if ($label !== $trimmed && empty($notes)) {
                $notes[] = "Penulisan kelas {$jenjang} diseragamkan tanpa spasi ('{$trimmed}' -> '{$label}')";
            }
            return [
                'value' => $label,
                'kelas' => $m[1],
                'sub_kelas' => $m[2],
                'status' => !empty($notes) ? 'fixed' : 'clean',
                'note' => !empty($notes) ? implode('; ', $notes) : null,
            ];
        }

        // SMP (VII A - IX C, or 7A - 9C): standardize to Roman + single space + Sub (e.g. "VIIA" / "7A" -> "VII A")
        if ($jenjang === 'SMP') {
            $romanMap = ['7' => 'VII', '8' => 'VIII', '9' => 'IX'];
            if (preg_match('/^(VII|VIII|IX|[7-9])\s*([A-Z])$/', $upper, $m)) {
                $grade = $romanMap[$m[1]] ?? $m[1];
                $sub = $m[2];
                $label = "{$grade} {$sub}";
                if ($label !== $trimmed && empty($notes)) {
                    $notes[] = "Penulisan kelas SMP diseragamkan ('{$trimmed}' -> '{$label}')";
                }
                return [
                    'value' => $label,
                    'kelas' => $grade,
                    'sub_kelas' => $sub,
                    'status' => !empty($notes) ? 'fixed' : 'clean',
                    'note' => !empty($notes) ? implode('; ', $notes) : null,
                ];
            }
        }

        // KB / TK (A, B, A1, A2, B1, B2)
        if (in_array($jenjang, ['KB', 'TK'], true) && preg_match('/^([A-Z])\s*([1-9])?$/', $upper, $m)) {
            $label = $m[1] . ($m[2] ?? '');
            $sub = isset($m[2]) && $m[2] !== '' ? $m[2] : null;
            if ($label !== $trimmed && empty($notes)) {
                $notes[] = "Penulisan kelas {$jenjang} diseragamkan ('{$trimmed}' -> '{$label}')";
            }
            return [
                'value' => $label,
                'kelas' => $m[1],
                'sub_kelas' => $sub,
                'status' => !empty($notes) ? 'fixed' : 'clean',
                'note' => !empty($notes) ? implode('; ', $notes) : null,
            ];
        }

        return [
            'value' => $working,
            'kelas' => $working,
            'sub_kelas' => null,
            'status' => !empty($notes) ? 'fixed' : 'clean',
            'note' => !empty($notes) ? implode('; ', $notes) : null,
        ];
    }

    /**
     * Normalize NIS or NISN string identifiers cleanly (preserving leading zeros).
     *
     * @return array{value: ?string, status: string, note: ?string}
     */
    public static function normalizeIdentifier(string $raw, string $label, ?int $expectedLength = null): array
    {
        $trimmed = ltrim(trim($raw), "'");
        if ($trimmed === '' || $trimmed === '-' || $trimmed === '0') {
            return ['value' => null, 'status' => 'warning', 'note' => "{$label} kosong (diisi NULL)"];
        }

        if (preg_match('/^\d+[\.,]\d+e\+?\d+$/i', str_replace(' ', '', $trimmed))) {
            return [
                'value' => null,
                'status' => 'error',
                'note' => "{$label} terbaca notasi ilmiah Excel ('{$trimmed}')",
            ];
        }

        $cleaned = preg_replace('/\.0+$/', '', $trimmed) ?? $trimmed;
        $cleaned = preg_replace('/\s+/', '', $cleaned) ?? $cleaned;

        if (!preg_match('/^\d+$/', $cleaned)) {
            return [
                'value' => $cleaned,
                'status' => 'warning',
                'note' => "{$label} mengandung karakter non-angka: '{$trimmed}'",
            ];
        }

        if ($expectedLength !== null && strlen($cleaned) !== $expectedLength) {
            return [
                'value' => $cleaned,
                'status' => 'warning',
                'note' => "{$label} memiliki " . strlen($cleaned) . " digit (standar {$expectedLength} digit)",
            ];
        }

        $changed = $cleaned !== $trimmed;
        return [
            'value' => $cleaned,
            'status' => $changed ? 'fixed' : 'clean',
            'note' => $changed ? "{$label} dibersihkan dari '{$trimmed}'" : null,
        ];
    }

    /**
     * Normalize Email address.
     *
     * @return array{value: ?string, status: string, note: ?string}
     */
    public static function normalizeEmail(string $raw): array
    {
        $trimmed = trim($raw);
        if ($trimmed === '' || $trimmed === '-') {
            return ['value' => null, 'status' => 'warning', 'note' => 'Email kosong (diisi NULL)'];
        }

        $cleaned = strtolower(preg_replace('/\s+/', '', $trimmed) ?? $trimmed);
        if (!filter_var($cleaned, FILTER_VALIDATE_EMAIL)) {
            return [
                'value' => $cleaned,
                'status' => 'warning',
                'note' => "Format email tidak valid: '{$trimmed}'",
            ];
        }

        $changed = $cleaned !== $trimmed;
        return [
            'value' => $cleaned,
            'status' => $changed ? 'fixed' : 'clean',
            'note' => $changed ? 'Email dinormalisasi ke huruf kecil/tanpa spasi' : null,
        ];
    }

    public static function normalizeAgama(string $raw): array
    {
        $trimmed = trim($raw);
        if ($trimmed === '' || $trimmed === '-') {
            return ['value' => null, 'status' => 'warning', 'note' => 'Agama kosong'];
        }

        $map = [
            'islam' => 'Islam',
            'kristen' => 'Kristen',
            'kristen protestan' => 'Kristen',
            'protestan' => 'Kristen',
            'katolik' => 'Katolik',
            'katholik' => 'Katolik',
            'hindu' => 'Hindu',
            'buddha' => 'Buddha',
            'budha' => 'Buddha',
            'konghucu' => 'Konghucu',
            'khonghucu' => 'Konghucu',
        ];

        $key = strtolower(preg_replace('/\s+/', ' ', $trimmed) ?? $trimmed);
        if (isset($map[$key])) {
            $normalized = $map[$key];
            $changed = $normalized !== $trimmed;
            return [
                'value' => $normalized,
                'status' => $changed ? 'fixed' : 'clean',
                'note' => $changed ? "Agama '{$trimmed}' diseragamkan ke '{$normalized}'" : null,
            ];
        }

        return ['value' => $trimmed, 'status' => 'warning', 'note' => "Agama tidak standar: '{$trimmed}'"];
    }

    /**
     * Detect jenjang, unit, and sekolah_id primarily from Sheet/Tab Name (9 official Avicenna tabs),
     * falling back to asalSekolah only when sheet name is generic.
     *
     * @return array{jenjang: string, unit: string, sekolah_id: int}
     */
    public static function detectSekolahMeta(string $sheetName, string $asalSekolah = '', int $defaultSekolahId = 1): array
    {
        $lowerSheet = strtolower(trim($sheetName));
        $isGenericSheet = $lowerSheet === '' || in_array($lowerSheet, ['csv data', 'sheet1', 'sheet 1', 'data'], true);
        $source = $isGenericSheet ? strtolower(trim($asalSekolah)) : $lowerSheet;

        $unit = 'Jagakarsa';
        if (str_contains($source, 'cinere')) {
            $unit = 'Cinere';
        } elseif (str_contains($source, 'pamulang')) {
            $unit = 'Pamulang';
        }

        $jenjang = 'SD';
        $sekolahJenjang = 'SD';

        if (preg_match('/\btkia\b|\btk\b/i', $source)) {
            $jenjang = 'TK';
            $sekolahJenjang = 'KB-TK';
        } elseif (preg_match('/\bkb\b|\bpaud\b/i', $source)) {
            $jenjang = 'KB';
            $sekolahJenjang = 'KB-TK';
        } elseif (preg_match('/\bsma\b/i', $source)) {
            $jenjang = 'SMA';
            $sekolahJenjang = 'SMA';
        } elseif (preg_match('/\bsmp\b/i', $source)) {
            $jenjang = 'SMP';
            $sekolahJenjang = 'SMP';
        } elseif (preg_match('/\bsd\b/i', $source)) {
            $jenjang = 'SD';
            $sekolahJenjang = 'SD';
        }

        $sekolahIdMap = [
            'Jagakarsa|KB-TK' => 1,
            'Jagakarsa|SD' => 2,
            'Jagakarsa|SMP' => 3,
            'Jagakarsa|SMA' => 4,
            'Cinere|KB-TK' => 5,
            'Cinere|SD' => 6,
            'Cinere|SMP' => 7,
            'Cinere|SMA' => 8,
            'Pamulang|KB-TK' => 9,
        ];

        return [
            'jenjang' => $jenjang,
            'unit' => $unit,
            'sekolah_id' => $sekolahIdMap["{$unit}|{$sekolahJenjang}"] ?? $defaultSekolahId,
        ];
    }

    private static function parseNumericSlashDate(
        int $p1,
        int $p2,
        int $yRaw,
        string $raw,
        string $dateOrder,
        ?string $extraNote
    ): array {
        $year = $yRaw < 100 ? ($yRaw >= 50 ? 1900 + $yRaw : 2000 + $yRaw) : $yRaw;
        $swapped = false;

        if ($dateOrder === 'MDY') {
            $month = $p1;
            $day = $p2;
            if ($month > 12 && $day <= 12) {
                [$day, $month] = [$p1, $p2];
                $swapped = true;
            }
        } else {
            $day = $p1;
            $month = $p2;
            if ($month > 12 && $day <= 12) {
                [$month, $day] = [$p1, $p2];
                $swapped = true;
            }
        }

        if (!checkdate($month, $day, $year)) {
            return ['value' => null, 'status' => 'error', 'note' => "Tanggal lahir tidak valid di kalender: '{$raw}'"];
        }

        $formatted = sprintf('%04d-%02d-%02d', $year, $month, $day);
        $noteParts = [];
        if ($extraNote !== null) {
            $noteParts[] = $extraNote;
        }
        if ($swapped) {
            $noteParts[] = "Urutan bulan/hari terbalik pada '{$raw}', otomatis disesuaikan ke {$formatted}";
        } else {
            $noteParts[] = "Format tanggal '{$raw}' dikonversi ke {$formatted}";
        }

        return self::validateCalendarDate($formatted, implode('; ', $noteParts), true, $swapped);
    }

    /**
     * @return array{date: string, typo_month: ?string}|null
     */
    private static function parseTextualDate(string $text): ?array
    {
        $clean = preg_replace('/[,]+/', ' ', strtolower($text)) ?? strtolower($text);
        $clean = preg_replace('/[\-\.]+/', ' ', $clean) ?? $clean;
        // Separate fused digits and letters (e.g. "19 Januari2012" -> "19 januari 2012")
        $clean = preg_replace('/([a-z])(\d)/i', '$1 $2', $clean) ?? $clean;
        $clean = preg_replace('/(\d)([a-z])/i', '$1 $2', $clean) ?? $clean;
        $clean = trim(preg_replace('/\s+/', ' ', $clean) ?? $clean);

        if (preg_match('/^(\d{1,2})\s+([a-z]+)\s+(\d{2,4})$/', $clean, $m)) {
            $day = (int) $m[1];
            [$month, $typo] = self::resolveMonthToken($m[2]);
            $yRaw = (int) $m[3];
            $year = $yRaw < 100 ? ($yRaw >= 50 ? 1900 + $yRaw : 2000 + $yRaw) : $yRaw;
            if ($month !== null && checkdate($month, $day, $year)) {
                return ['date' => sprintf('%04d-%02d-%02d', $year, $month, $day), 'typo_month' => $typo];
            }
        }

        if (preg_match('/^([a-z]+)\s+(\d{1,2})\s+(\d{2,4})$/', $clean, $m)) {
            [$month, $typo] = self::resolveMonthToken($m[1]);
            $day = (int) $m[2];
            $yRaw = (int) $m[3];
            $year = $yRaw < 100 ? ($yRaw >= 50 ? 1900 + $yRaw : 2000 + $yRaw) : $yRaw;
            if ($month !== null && checkdate($month, $day, $year)) {
                return ['date' => sprintf('%04d-%02d-%02d', $year, $month, $day), 'typo_month' => $typo];
            }
        }

        return null;
    }

    /**
     * @return array{0: ?int, 1: ?string}
     */
    private static function resolveMonthToken(string $token): array
    {
        if (isset(self::MONTH_MAP[$token])) {
            return [self::MONTH_MAP[$token], null];
        }

        $len = strlen($token);
        if ($len < 4) {
            return [null, null];
        }

        $maxDist = $len >= 6 ? 2 : 1;
        $bestMonth = null;
        $bestDist = $maxDist + 1;

        foreach (self::MONTH_MAP as $known => $monthNum) {
            if (strlen($known) < 4) {
                continue;
            }
            $dist = levenshtein($token, $known);
            if ($dist < $bestDist) {
                $bestDist = $dist;
                $bestMonth = $monthNum;
            }
        }

        return $bestMonth !== null ? [$bestMonth, $token] : [null, null];
    }

    private static function validateCalendarDate(string $isoDate, ?string $note, bool $changed, bool $isWarning = false): array
    {
        $year = (int) substr($isoDate, 0, 4);
        $currentYear = (int) date('Y');

        if ($year < 1980 || $isoDate > date('Y-m-d')) {
            return [
                'value' => $isoDate,
                'status' => 'warning',
                'note' => trim(($note ? $note . '; ' : '') . "Tahun lahir ({$year}) di luar rentang wajar siswa (1980–{$currentYear})"),
            ];
        }

        return [
            'value' => $isoDate,
            'status' => $isWarning ? 'warning' : ($changed ? 'fixed' : 'clean'),
            'note' => $note,
        ];
    }
}
