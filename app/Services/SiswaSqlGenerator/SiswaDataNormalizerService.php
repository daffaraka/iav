<?php

namespace App\Services\SiswaSqlGenerator;

class SiswaDataNormalizerService
{
    /**
     * Canonical column keys and their flexible aliases from CSV/XLSX headers (15-col & 12-col KB Pamulang).
     */
    private const HEADER_ALIASES = [
        'no' => ['no', 'no.', 'nomor', 'urut', '#'],
        'nama_siswa' => ['nama siswa', 'nama', 'nama lengkap', 'student name'],
        'nis' => ['nis', 'nipd', 'nis / nipd', 'no induk', 'nomor induk'],
        'nisn' => ['nisn'],
        'jenis_kelamin' => ['jenis kelamin', 'jk', 'kelamin', 'gender', 'l/p'],
        'tempat' => ['tempat', 'tempat lahir', 'tmp lahir', 'kota lahir'],
        'tanggal_lahir' => ['tanggal lahir', 'tgl lahir', 'tgl. lahir', 'ttl', 'birth date', 'dob'],
        'agama' => ['agama', 'religion'],
        'nama_ayah' => ['nama ayah', 'ayah', 'ayah / wali', 'father'],
        'nama_ibu' => ['nama ibu', 'ibu', 'mother'],
        'alamat' => ['alamat', 'alamat rumah', 'alamat lengkap', 'address'],
        'no_telepon' => ['no telepon', 'no. telepon', 'no telp', 'telepon', 'no hp', 'no. hp', 'hp', 'whatsapp', 'no wa', 'phone'],
        'email' => ['email', 'e-mail', 'surel'],
        'asal_sekolah' => ['asal sekolah', 'alamat sekolah', 'sekolah asal', 'sekolah', 'unit sekolah', 'nama sekolah'],
        'kelas' => ['kelas', 'rombel', 'class'],
    ];

    /**
     * Single-sheet entry point (backward-compatible).
     */
    public function process(array $headers, array $rows, array $options = [], string $sheetName = 'CSV Data'): array
    {
        return $this->processWorkbook([[
            'index' => 0,
            'name' => $sheetName,
            'column_count' => count($headers),
            'headers' => $headers,
            'rows' => $rows,
        ]], $options);
    }

    /**
     * Normalize all sheets in a workbook (e.g. 9-tab All Jenjang XLSX) with cross-tab duplicate detection.
     *
     * @param array<int, array{index: int, name: string, column_count: int, headers: array<int, string>, rows: array<int, array<string, mixed>>}> $sheets
     * @param array<string, mixed> $options
     */
    public function processWorkbook(array $sheets, array $options = []): array
    {
        $genderFormat = (string) ($options['gender_format'] ?? 'full');
        $phoneFormat = (string) ($options['phone_format'] ?? 'local');
        $dateOrderOption = (string) ($options['date_order'] ?? 'auto');
        $defaultSekolahId = (int) ($options['default_sekolah_id'] ?? 1);

        $processedRows = [];
        $tabRecap = [];
        $missingHeadersByTab = [];
        $firstHeaderMap = [];

        $seenNis = [];
        $seenNisn = [];
        $seenEmail = [];

        foreach ($sheets as $sheet) {
            $sheetName = (string) ($sheet['name'] ?? 'Sheet1');
            $headers = $sheet['headers'] ?? [];
            $headerMap = $this->mapHeaders($headers);
            if (empty($firstHeaderMap)) {
                $firstHeaderMap = $headerMap;
            }

            $missingCore = $this->findMissingCoreHeaders($headerMap);
            if (!empty($missingCore)) {
                $missingHeadersByTab[$sheetName] = $missingCore;
            }

            $hasAgamaCol = isset($headerMap['agama']);
            $hasEmailCol = isset($headerMap['email']);
            $hasAsalCol = isset($headerMap['asal_sekolah']);
            $tabMeta = FieldNormalizerHelper::detectSekolahMeta($sheetName, '', $defaultSekolahId);
            $effectiveDateOrder = $dateOrderOption === 'auto'
                ? $this->detectTabDateOrder($sheet['rows'] ?? [], $headerMap['tanggal_lahir'] ?? null)
                : $dateOrderOption;

            $recap = [
                'name' => $sheetName,
                'column_count' => (int) ($sheet['column_count'] ?? count($headers)),
                'jenjang' => $tabMeta['jenjang'],
                'unit' => $tabMeta['unit'],
                'sekolah_id' => $tabMeta['sekolah_id'],
                'has_agama_col' => $hasAgamaCol,
                'has_email_col' => $hasEmailCol,
                'has_asal_sekolah_col' => $hasAsalCol,
                'total' => 0,
                'l_count' => 0,
                'p_count' => 0,
                'unclassified_jk' => 0,
                'nis_filled' => 0,
                'nisn_filled' => 0,
                'phone_filled' => 0,
                'email_filled' => 0,
                'asal_sekolah_filled' => 0,
                'kelas_empty' => 0,
                'kelas_fixed' => 0,
                'clean_rows' => 0,
                'fixed_rows' => 0,
                'warning_rows' => 0,
                'error_rows' => 0,
            ];

            foreach ($sheet['rows'] ?? [] as $rowData) {
                if ($this->isRepeatedHeaderRow($rowData, $headerMap)) {
                    continue;
                }

                $item = $this->processRow(
                    $rowData,
                    $headerMap,
                    $sheetName,
                    $genderFormat,
                    $phoneFormat,
                    $effectiveDateOrder,
                    $defaultSekolahId,
                    $hasAgamaCol,
                    $hasEmailCol,
                    $hasAsalCol
                );

                $globalIdx = count($processedRows);
                $processedRows[$globalIdx] = $item;

                $n = $item['normalized'];
                $recap['total']++;
                if ($item['gender_code'] === 'L') {
                    $recap['l_count']++;
                } elseif ($item['gender_code'] === 'P') {
                    $recap['p_count']++;
                } else {
                    $recap['unclassified_jk']++;
                }

                if ($n['nis'] !== null) {
                    $recap['nis_filled']++;
                    $seenNis[$n['nis']][] = $globalIdx;
                }
                if ($n['nisn'] !== null) {
                    $recap['nisn_filled']++;
                    $seenNisn[$n['nisn']][] = $globalIdx;
                }
                if ($n['no_telepon'] !== null) {
                    $recap['phone_filled']++;
                }
                if ($n['email'] !== null) {
                    $recap['email_filled']++;
                    $seenEmail[$n['email']][] = $globalIdx;
                }
                if ($n['asal_sekolah'] !== null) {
                    $recap['asal_sekolah_filled']++;
                }
                if ($n['kelas_label'] === null) {
                    $recap['kelas_empty']++;
                } elseif (isset($item['fixes']['kelas'])) {
                    $recap['kelas_fixed']++;
                }
            }

            $tabRecap[$sheetName] = $recap;
        }

        $this->flagDuplicates($processedRows, $seenNis, 'nis', 'NIS', 'error');
        $this->flagDuplicates($processedRows, $seenNisn, 'nisn', 'NISN', 'error');
        $this->flagDuplicates($processedRows, $seenEmail, 'email', 'Email', 'warning');

        // Recompute per-tab status counts after duplicate flagging
        foreach ($processedRows as $row) {
            $tab = $row['sheet'];
            if (!isset($tabRecap[$tab])) {
                continue;
            }
            $tabRecap[$tab][$row['status'] . '_rows']++;
        }

        $missingFlat = empty($missingHeadersByTab) ? [] : array_values(array_unique(array_merge(...array_values($missingHeadersByTab))));
        $summary = $this->buildSummary($processedRows, $missingFlat, $missingHeadersByTab, array_values($tabRecap));

        return [
            'header_map' => $firstHeaderMap,
            'missing_headers' => $missingFlat,
            'tab_recap' => array_values($tabRecap),
            'summary' => $summary,
            'rows' => $processedRows,
        ];
    }

    /**
     * @param array<int, string> $headers
     * @return array<string, int>
     */
    private function mapHeaders(array $headers): array
    {
        $map = [];
        foreach ($headers as $colIndex => $rawHeader) {
            $clean = strtolower(trim(preg_replace('/\s+/', ' ', $rawHeader) ?? $rawHeader));
            foreach (self::HEADER_ALIASES as $canonical => $aliases) {
                if (isset($map[$canonical])) {
                    continue;
                }
                if (in_array($clean, $aliases, true)) {
                    $map[$canonical] = $colIndex;
                    break;
                }
            }
        }

        // Positional fallback for 15-col standard sheets or 12-col KB Pamulang sheet
        if (count($map) < 5) {
            $ordered = count($headers) === 12
                ? ['no', 'nama_siswa', 'nis', 'nisn', 'jenis_kelamin', 'tempat', 'tanggal_lahir', 'nama_ayah', 'nama_ibu', 'alamat', 'no_telepon', 'kelas']
                : array_keys(self::HEADER_ALIASES);

            if (count($headers) >= 12) {
                foreach ($ordered as $idx => $canonical) {
                    if (!isset($map[$canonical]) && isset($headers[$idx])) {
                        $map[$canonical] = $idx;
                    }
                }
            }
        }

        return $map;
    }

    private function findMissingCoreHeaders(array $headerMap): array
    {
        $required = ['nama_siswa', 'jenis_kelamin', 'tanggal_lahir', 'no_telepon'];
        $missing = [];
        foreach ($required as $key) {
            if (!isset($headerMap[$key])) {
                $missing[] = $key;
            }
        }

        return $missing;
    }

    private function detectTabDateOrder(array $rows, ?int $tglColIdx): string
    {
        if ($tglColIdx === null) {
            return 'DMY';
        }

        $dmyEvidence = 0;
        $mdyEvidence = 0;

        foreach ($rows as $rowData) {
            $val = trim((string) ($rowData['cells'][$tglColIdx]['value'] ?? ''));
            if (preg_match('/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/', $val, $m)) {
                $p1 = (int) $m[1];
                $p2 = (int) $m[2];
                if ($p1 > 12 && $p2 <= 12) {
                    $dmyEvidence++;
                } elseif ($p2 > 12 && $p1 <= 12) {
                    $mdyEvidence++;
                }
            }
        }

        if ($mdyEvidence > 0 && $dmyEvidence === 0) {
            return 'MDY';
        }

        return 'DMY';
    }

    private function isRepeatedHeaderRow(array $rowData, array $headerMap): bool
    {
        $nameIdx = $headerMap['nama_siswa'] ?? 1;
        $val = strtolower(trim((string) ($rowData['cells'][$nameIdx]['value'] ?? '')));
        return in_array($val, ['nama siswa', 'nama lengkap', 'nama'], true);
    }

    private function processRow(
        array $rowData,
        array $headerMap,
        string $sheetName,
        string $genderFormat,
        string $phoneFormat,
        string $dateOrder,
        int $defaultSekolahId,
        bool $hasAgamaCol,
        bool $hasEmailCol,
        bool $hasAsalCol
    ): array {
        $cell = fn (string $key): array => isset($headerMap[$key], $rowData['cells'][$headerMap[$key]])
            ? $rowData['cells'][$headerMap[$key]]
            : ['value' => '', 'is_excel_date' => false];

        $raw = [];
        foreach (array_keys(self::HEADER_ALIASES) as $key) {
            $raw[$key] = $cell($key)['value'];
        }
        $raw['alamat_sekolah'] = $raw['asal_sekolah'];

        $issues = [];
        $fixes = [];

        $nama = $this->cleanText($raw['nama_siswa']);
        if ($nama === null) {
            $issues[] = $this->issue('nama_siswa', 'error', 'Nama siswa kosong');
        }

        $nisRes = FieldNormalizerHelper::normalizeIdentifier($raw['nis'], 'NIS');
        $nisnRes = FieldNormalizerHelper::normalizeIdentifier($raw['nisn'], 'NISN', 10);
        $jkRes = FieldNormalizerHelper::normalizeJenisKelamin($raw['jenis_kelamin'], $genderFormat);
        $tglCell = $cell('tanggal_lahir');
        $tglRes = FieldNormalizerHelper::normalizeTanggalLahir($tglCell['value'], $tglCell['is_excel_date'], $dateOrder);
        $phoneRes = FieldNormalizerHelper::normalizeNoTelepon($raw['no_telepon'], $phoneFormat);

        $agamaRes = $hasAgamaCol
            ? FieldNormalizerHelper::normalizeAgama($raw['agama'])
            : ['value' => null, 'status' => 'clean', 'note' => null];

        $emailRes = $hasEmailCol
            ? FieldNormalizerHelper::normalizeEmail($raw['email'])
            : ['value' => null, 'status' => 'clean', 'note' => null];

        $asalSekolah = $hasAsalCol ? $this->cleanText($raw['asal_sekolah']) : null;
        $sekolahMeta = FieldNormalizerHelper::detectSekolahMeta($sheetName, $asalSekolah ?? '', $defaultSekolahId);
        $kelasRes = FieldNormalizerHelper::normalizeKelas($raw['kelas'], $sekolahMeta['jenjang']);

        $checkedFields = [
            'nis' => $nisRes,
            'nisn' => $nisnRes,
            'jenis_kelamin' => $jkRes,
            'tanggal_lahir' => $tglRes,
            'agama' => $agamaRes,
            'no_telepon' => $phoneRes,
            'email' => $emailRes,
            'kelas' => $kelasRes,
        ];

        foreach ($checkedFields as $field => $res) {
            if ($res['status'] === 'fixed' && $res['note'] !== null) {
                $fixes[$field] = [
                    'raw' => $raw[$field],
                    'normalized' => $res['value'],
                    'note' => $res['note'],
                ];
            } elseif (in_array($res['status'], ['warning', 'error'], true) && $res['note'] !== null) {
                $issues[] = $this->issue($field, $res['status'], $res['note']);
                if ($res['value'] !== null && $res['value'] !== $raw[$field]) {
                    $fixes[$field] = [
                        'raw' => $raw[$field],
                        'normalized' => $res['value'],
                        'note' => $res['note'],
                    ];
                }
            }
        }

        $tempat = $this->cleanText($raw['tempat']);
        if ($tempat === null) {
            $issues[] = $this->issue('tempat', 'warning', 'Tempat lahir kosong');
        }

        $namaAyah = $this->cleanText($raw['nama_ayah']);
        $namaIbu = $this->cleanText($raw['nama_ibu']);
        $namaOrangTua = $namaAyah ?? $namaIbu ?? '-';
        $alamat = $this->cleanText($raw['alamat']);

        $normalized = [
            'no' => $this->cleanText($raw['no']),
            'nama_siswa' => $nama,
            'nis' => $nisRes['value'],
            'nisn' => $nisnRes['value'],
            'jenis_kelamin' => $jkRes['value'],
            'tempat' => $tempat,
            'tanggal_lahir' => $tglRes['value'],
            'agama' => $agamaRes['value'],
            'nama_ayah' => $namaAyah,
            'nama_ibu' => $namaIbu,
            'nama_orang_tua' => $namaOrangTua,
            'alamat' => $alamat,
            'no_telepon' => $phoneRes['value'],
            'email' => $emailRes['value'],
            'asal_sekolah' => $asalSekolah,
            'alamat_sekolah' => $asalSekolah,
            'kelas_label' => $kelasRes['value'],
            'kelas' => $kelasRes['kelas'],
            'sub_kelas' => $kelasRes['sub_kelas'],
            'jenjang' => $sekolahMeta['jenjang'],
            'unit' => $sekolahMeta['unit'],
            'sekolah_id' => $sekolahMeta['sekolah_id'],
        ];

        return [
            'sheet' => $sheetName,
            'row_number' => $rowData['row_number'],
            'gender_code' => $jkRes['gender_code'],
            'raw' => [
                'nama_siswa' => $raw['nama_siswa'],
                'nis' => $raw['nis'],
                'nisn' => $raw['nisn'],
                'jenis_kelamin' => $raw['jenis_kelamin'],
                'tanggal_lahir' => $raw['tanggal_lahir'],
                'no_telepon' => $raw['no_telepon'],
                'email' => $raw['email'],
                'asal_sekolah' => $raw['asal_sekolah'],
                'kelas' => $raw['kelas'],
            ],
            'normalized' => $normalized,
            'fixes' => $fixes,
            'issues' => $issues,
            'status' => $this->resolveRowStatus($issues, $fixes),
        ];
    }

    private function flagDuplicates(array &$processedRows, array $seenMap, string $field, string $label, string $severity): void
    {
        foreach ($seenMap as $value => $indexes) {
            if (count($indexes) < 2) {
                continue;
            }
            $refs = array_map(
                fn (int $i) => $processedRows[$i]['sheet'] . ' #' . $processedRows[$i]['row_number'],
                array_slice($indexes, 0, 5)
            );
            $suffix = count($indexes) > 5 ? ' (+' . (count($indexes) - 5) . ' lainnya)' : '';
            $refList = implode(', ', $refs) . $suffix;

            foreach ($indexes as $i) {
                $processedRows[$i]['issues'][] = $this->issue(
                    $field,
                    $severity,
                    "{$label} duplikat ('{$value}') muncul pada: {$refList}",
                    'duplicate'
                );
                $processedRows[$i]['status'] = $this->resolveRowStatus(
                    $processedRows[$i]['issues'],
                    $processedRows[$i]['fixes']
                );
            }
        }
    }

    private function buildSummary(array $rows, array $missingHeaders, array $missingByTab, array $tabRecap): array
    {
        $counts = ['total' => count($rows), 'clean' => 0, 'fixed' => 0, 'warning' => 0, 'error' => 0];
        $genderTotals = ['L' => 0, 'P' => 0, 'unclassified' => 0];

        $breakdown = [
            'jenis_kelamin_fixed' => 0,
            'jenis_kelamin_error' => 0,
            'tanggal_lahir_fixed' => 0,
            'tanggal_lahir_error' => 0,
            'no_telepon_fixed' => 0,
            'no_telepon_error' => 0,
            'kelas_fixed' => 0,
            'empty_kelas' => 0,
            'duplicate_nis' => 0,
            'duplicate_nisn' => 0,
            'duplicate_email' => 0,
        ];

        foreach ($rows as $row) {
            $counts[$row['status']]++;
            if ($row['gender_code'] === 'L') {
                $genderTotals['L']++;
            } elseif ($row['gender_code'] === 'P') {
                $genderTotals['P']++;
            } else {
                $genderTotals['unclassified']++;
            }

            if (isset($row['fixes']['jenis_kelamin'])) {
                $breakdown['jenis_kelamin_fixed']++;
            }
            if (isset($row['fixes']['tanggal_lahir'])) {
                $breakdown['tanggal_lahir_fixed']++;
            }
            if (isset($row['fixes']['no_telepon'])) {
                $breakdown['no_telepon_fixed']++;
            }
            if (isset($row['fixes']['kelas'])) {
                $breakdown['kelas_fixed']++;
            }

            foreach ($row['issues'] as $iss) {
                if ($iss['field'] === 'jenis_kelamin' && $iss['severity'] === 'error') {
                    $breakdown['jenis_kelamin_error']++;
                } elseif ($iss['field'] === 'tanggal_lahir' && $iss['severity'] === 'error') {
                    $breakdown['tanggal_lahir_error']++;
                } elseif ($iss['field'] === 'no_telepon' && $iss['severity'] === 'error') {
                    $breakdown['no_telepon_error']++;
                } elseif (($iss['category'] ?? '') === 'duplicate') {
                    if ($iss['field'] === 'nis') {
                        $breakdown['duplicate_nis']++;
                    } elseif ($iss['field'] === 'nisn') {
                        $breakdown['duplicate_nisn']++;
                    } elseif ($iss['field'] === 'email') {
                        $breakdown['duplicate_email']++;
                    }
                } elseif ($iss['field'] === 'kelas') {
                    $breakdown['empty_kelas']++;
                }
            }
        }

        return [
            'counts' => $counts,
            'gender_totals' => $genderTotals,
            'tab_count' => count($tabRecap),
            'breakdown' => $breakdown,
            'missing_headers' => $missingHeaders,
            'missing_headers_by_tab' => $missingByTab,
        ];
    }

    private function resolveRowStatus(array $issues, array $fixes): string
    {
        foreach ($issues as $iss) {
            if ($iss['severity'] === 'error') {
                return 'error';
            }
        }
        if (!empty($issues)) {
            return 'warning';
        }
        if (!empty($fixes)) {
            return 'fixed';
        }

        return 'clean';
    }

    private function issue(string $field, string $severity, string $message, string $category = 'validation'): array
    {
        return [
            'field' => $field,
            'severity' => $severity,
            'message' => $message,
            'category' => $category,
        ];
    }

    private function cleanText(string $value): ?string
    {
        $cleaned = trim(preg_replace('/\s+/', ' ', $value) ?? $value);
        if ($cleaned === '' || $cleaned === '-') {
            return null;
        }

        return $cleaned;
    }
}
