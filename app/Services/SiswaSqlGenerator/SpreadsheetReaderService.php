<?php

namespace App\Services\SiswaSqlGenerator;

use RuntimeException;
use SimpleXMLElement;
use ZipArchive;

class SpreadsheetReaderService
{
    private const EXCEL_BUILTIN_DATE_FORMATS = [
        14, 15, 16, 17, 18, 19, 20, 21, 22,
        27, 28, 29, 30, 31, 32, 33, 34, 35, 36,
        45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58,
    ];

    /**
     * Read single sheet (backward-compatible helper).
     */
    public function read(string $filePath, string $extension, int $sheetIndex = 0): array
    {
        $bundle = $this->readAll($filePath, $extension, $sheetIndex);
        $first = $bundle['sheets'][0] ?? ['name' => 'Sheet1', 'headers' => [], 'rows' => []];

        return [
            'headers' => $first['headers'],
            'rows' => $first['rows'],
            'sheets' => $bundle['sheet_names'],
            'active_sheet' => $first['index'] ?? 0,
        ];
    }

    /**
     * Read all sheets from XLSX (or single dataset from CSV/TSV).
     *
     * @return array{
     *     sheets: array<int, array{
     *         index: int,
     *         name: string,
     *         column_count: int,
     *         headers: array<int, string>,
     *         rows: array<int, array{row_number: int, cells: array<int, array{value: string, is_excel_date: bool}>}>
     *     }>,
     *     sheet_names: array<int, string>
     * }
     */
    public function readAll(string $filePath, string $extension, ?int $onlySheetIndex = null, ?string $fallbackName = null): array
    {
        $ext = strtolower(trim($extension));

        return match ($ext) {
            'csv', 'tsv', 'txt' => $this->readCsvBundle($filePath, $fallbackName),
            'xlsx' => $this->readXlsxBundle($filePath, $onlySheetIndex),
            default => throw new RuntimeException("Format file .{$ext} tidak didukung. Gunakan file .csv atau .xlsx."),
        };
    }

    private function readCsvBundle(string $filePath, ?string $fallbackName = null): array
    {
        $rawContent = file_get_contents($filePath);
        if ($rawContent === false) {
            throw new RuntimeException('Gagal membaca file CSV.');
        }

        $rawContent = preg_replace('/^\xEF\xBB\xBF/', '', $rawContent) ?? $rawContent;
        $delimiter = $this->detectCsvDelimiter($rawContent);

        $handle = fopen('php://temp', 'r+');
        if ($handle === false) {
            throw new RuntimeException('Gagal membuka stream sementara untuk parsing CSV.');
        }

        fwrite($handle, $rawContent);
        rewind($handle);

        $headers = [];
        $rows = [];
        $lineNumber = 0;

        while (($record = fgetcsv($handle, 0, $delimiter, '"', '\\')) !== false) {
            $lineNumber++;
            if ($this->isEmptyRow($record)) {
                continue;
            }

            if (empty($headers)) {
                $headers = array_map(fn ($v) => trim((string) $v), $record);
                continue;
            }

            $cells = [];
            $colCount = max(count($headers), count($record));
            for ($i = 0; $i < $colCount; $i++) {
                $cells[$i] = [
                    'value' => isset($record[$i]) ? trim((string) $record[$i]) : '',
                    'is_excel_date' => false,
                ];
            }

            $rows[] = [
                'row_number' => $lineNumber,
                'cells' => $cells,
            ];
        }

        fclose($handle);

        $sheetName = $fallbackName !== null && trim($fallbackName) !== ''
            ? pathinfo($fallbackName, PATHINFO_FILENAME)
            : 'CSV Data';

        return [
            'sheets' => [[
                'index' => 0,
                'name' => $sheetName,
                'column_count' => count($headers),
                'headers' => $headers,
                'rows' => $rows,
            ]],
            'sheet_names' => [$sheetName],
        ];
    }

    private function detectCsvDelimiter(string $content): string
    {
        $firstLine = strtok($content, "\r\n") ?: '';
        $candidates = ["\t", ';', ','];
        $bestDelimiter = ',';
        $bestCount = -1;

        foreach ($candidates as $delimiter) {
            $count = substr_count($firstLine, $delimiter);
            if ($count > $bestCount) {
                $bestCount = $count;
                $bestDelimiter = $delimiter;
            }
        }

        return $bestDelimiter;
    }

    private function readXlsxBundle(string $filePath, ?int $onlySheetIndex): array
    {
        if (!class_exists(ZipArchive::class)) {
            throw new RuntimeException('Ekstensi PHP ZipArchive tidak aktif di server.');
        }

        $zip = new ZipArchive();
        if ($zip->open($filePath) !== true) {
            throw new RuntimeException('Gagal membuka file XLSX. Pastikan file tidak rusak atau terproteksi password.');
        }

        try {
            $sheetEntries = $this->extractWorkbookSheets($zip);
            if (empty($sheetEntries)) {
                throw new RuntimeException('File XLSX tidak memiliki sheet yang dapat dibaca.');
            }

            $sharedStrings = $this->extractSharedStrings($zip);
            $dateStyleIndexes = $this->extractDateStyleIndexes($zip);
            $sheetNames = array_column($sheetEntries, 'name');

            $targetIndexes = $onlySheetIndex !== null && isset($sheetEntries[$onlySheetIndex])
                ? [$onlySheetIndex]
                : array_keys($sheetEntries);

            $sheets = [];
            foreach ($targetIndexes as $idx) {
                $entry = $sheetEntries[$idx];
                $sheetXmlStr = $zip->getFromName($entry['target']);
                if ($sheetXmlStr === false) {
                    continue;
                }

                $parsed = $this->parseWorksheetXml($sheetXmlStr, $sharedStrings, $dateStyleIndexes);
                if (empty($parsed['headers']) && empty($parsed['rows'])) {
                    continue;
                }

                $sheets[] = [
                    'index' => $idx,
                    'name' => $entry['name'],
                    'column_count' => count($parsed['headers']),
                    'headers' => $parsed['headers'],
                    'rows' => $parsed['rows'],
                ];
            }

            return [
                'sheets' => $sheets,
                'sheet_names' => $sheetNames,
            ];
        } finally {
            $zip->close();
        }
    }

    /**
     * @return array<int, array{name: string, target: string}>
     */
    private function extractWorkbookSheets(ZipArchive $zip): array
    {
        $workbookStr = $zip->getFromName('xl/workbook.xml');
        $relsStr = $zip->getFromName('xl/_rels/workbook.xml.rels');

        if ($workbookStr === false) {
            return [['name' => 'Sheet1', 'target' => 'xl/worksheets/sheet1.xml']];
        }

        $relMap = [];
        if ($relsStr !== false) {
            $relsXml = @simplexml_load_string($relsStr);
            if ($relsXml instanceof SimpleXMLElement) {
                foreach ($relsXml->Relationship as $rel) {
                    $id = (string) $rel['Id'];
                    $target = ltrim((string) $rel['Target'], '/');
                    if (!str_starts_with($target, 'xl/')) {
                        $target = 'xl/' . ltrim($target, './');
                    }
                    $relMap[$id] = $target;
                }
            }
        }

        $sheets = [];
        $wbXml = @simplexml_load_string($workbookStr);
        if ($wbXml instanceof SimpleXMLElement) {
            $wbXml->registerXPathNamespace('m', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main');
            $nodes = $wbXml->xpath('//m:sheets/m:sheet') ?: [];
            foreach ($nodes as $index => $sheetNode) {
                $name = trim((string) $sheetNode['name']) ?: ('Sheet' . ($index + 1));
                $rAttrs = $sheetNode->attributes('http://schemas.openxmlformats.org/officeDocument/2006/relationships');
                $rId = $rAttrs ? (string) $rAttrs['id'] : '';
                $target = $relMap[$rId] ?? ('xl/worksheets/sheet' . ($index + 1) . '.xml');
                $sheets[] = ['name' => $name, 'target' => $target];
            }
        }

        return $sheets;
    }

    /**
     * @return array<int, string>
     */
    private function extractSharedStrings(ZipArchive $zip): array
    {
        $xmlStr = $zip->getFromName('xl/sharedStrings.xml');
        if ($xmlStr === false) {
            return [];
        }

        $xml = @simplexml_load_string($xmlStr);
        if (!$xml instanceof SimpleXMLElement) {
            return [];
        }

        $strings = [];
        foreach ($xml->si as $si) {
            if (isset($si->t)) {
                $strings[] = (string) $si->t;
                continue;
            }
            $text = '';
            foreach ($si->r as $run) {
                $text .= (string) $run->t;
            }
            $strings[] = $text;
        }

        return $strings;
    }

    /**
     * @return array<int, bool>
     */
    private function extractDateStyleIndexes(ZipArchive $zip): array
    {
        $xmlStr = $zip->getFromName('xl/styles.xml');
        if ($xmlStr === false) {
            return [];
        }

        $xml = @simplexml_load_string($xmlStr);
        if (!$xml instanceof SimpleXMLElement) {
            return [];
        }

        $customNumFmts = [];
        if (isset($xml->numFmts->numFmt)) {
            foreach ($xml->numFmts->numFmt as $nf) {
                $customNumFmts[(int) $nf['numFmtId']] = (string) $nf['formatCode'];
            }
        }

        $dateStyles = [];
        if (isset($xml->cellXfs->xf)) {
            $idx = 0;
            foreach ($xml->cellXfs->xf as $xf) {
                $numFmtId = (int) $xf['numFmtId'];
                $isDate = in_array($numFmtId, self::EXCEL_BUILTIN_DATE_FORMATS, true);

                if (!$isDate && isset($customNumFmts[$numFmtId])) {
                    $cleanFmt = preg_replace('/"[^"]*"|\[[^\]]*\]/', '', $customNumFmts[$numFmtId]) ?? '';
                    $isDate = (bool) preg_match('/[dmy]/i', $cleanFmt);
                }

                if ($isDate) {
                    $dateStyles[$idx] = true;
                }
                $idx++;
            }
        }

        return $dateStyles;
    }

    /**
     * @param array<int, string> $sharedStrings
     * @param array<int, bool> $dateStyleIndexes
     */
    private function parseWorksheetXml(string $sheetXmlStr, array $sharedStrings, array $dateStyleIndexes): array
    {
        $xml = @simplexml_load_string($sheetXmlStr);
        if (!$xml instanceof SimpleXMLElement) {
            throw new RuntimeException('XML worksheet XLSX tidak valid.');
        }

        $headers = [];
        $rows = [];

        if (!isset($xml->sheetData->row)) {
            return ['headers' => [], 'rows' => []];
        }

        foreach ($xml->sheetData->row as $rowNode) {
            $rowNumber = (int) $rowNode['r'];
            $cellMap = [];
            $maxCol = -1;

            foreach ($rowNode->c as $cell) {
                $ref = (string) $cell['r'];
                $colIdx = $this->columnLettersToIndex(preg_replace('/\d+/', '', $ref) ?? 'A');
                $maxCol = max($maxCol, $colIdx);

                $type = (string) $cell['t'];
                $styleIdx = isset($cell['s']) ? (int) $cell['s'] : -1;
                $isDateStyle = isset($dateStyleIndexes[$styleIdx]);

                if ($type === 's') {
                    $val = $sharedStrings[(int) $cell->v] ?? '';
                    $isExcelDate = false;
                } elseif ($type === 'inlineStr') {
                    if (isset($cell->is->t)) {
                        $val = (string) $cell->is->t;
                    } elseif (isset($cell->is->r)) {
                        $val = '';
                        foreach ($cell->is->r as $run) {
                            $val .= (string) $run->t;
                        }
                    } else {
                        $val = '';
                    }
                    $isExcelDate = false;
                } elseif ($type === 'str' || $type === 'b' || $type === 'e') {
                    $val = (string) $cell->v;
                    $isExcelDate = false;
                } else {
                    $val = isset($cell->v) ? (string) $cell->v : '';
                    $isExcelDate = $isDateStyle && is_numeric($val);
                    if (!$isExcelDate && $val !== '') {
                        $val = $this->expandXmlNumeric($val);
                    }
                }

                $cellMap[$colIdx] = [
                    'value' => trim($val),
                    'is_excel_date' => $isExcelDate,
                ];
            }

            if ($maxCol < 0) {
                continue;
            }

            $flatValues = [];
            $colCount = max($maxCol + 1, count($headers));
            $orderedCells = [];

            for ($i = 0; $i < $colCount; $i++) {
                $orderedCells[$i] = $cellMap[$i] ?? ['value' => '', 'is_excel_date' => false];
                $flatValues[] = $orderedCells[$i]['value'];
            }

            if ($this->isEmptyRow($flatValues)) {
                continue;
            }

            if (empty($headers)) {
                // Trim trailing empty header columns so 12-col KB Pamulang stays 12 columns
                while (count($flatValues) > 0 && trim((string) end($flatValues)) === '') {
                    array_pop($flatValues);
                }
                $headers = $flatValues;
                continue;
            }

            $rows[] = [
                'row_number' => $rowNumber > 0 ? $rowNumber : (count($rows) + 2),
                'cells' => $orderedCells,
            ];
        }

        return [
            'headers' => $headers,
            'rows' => $rows,
        ];
    }

    private function expandXmlNumeric(string $raw): string
    {
        $trimmed = trim($raw);

        // Expand exact XML integer values stored in scientific notation (e.g. 8.5645493853E10 -> 85645493853)
        if (preg_match('/^(\d+)(?:\.(\d+))?[eE]\+?(\d+)$/', $trimmed, $m)) {
            $intPart = $m[1];
            $fracPart = $m[2] ?? '';
            $exp = (int) $m[3];
            $digits = $intPart . $fracPart;
            $fracLen = strlen($fracPart);

            if ($exp >= $fracLen && $exp <= 20) {
                return $digits . str_repeat('0', $exp - $fracLen);
            }
        }

        // Strip trailing .0 on numeric integer XML values (e.g. 12345.0 -> 12345)
        if (preg_match('/^\d+\.0+$/', $trimmed)) {
            return preg_replace('/\.0+$/', '', $trimmed) ?? $trimmed;
        }

        return $trimmed;
    }

    private function columnLettersToIndex(string $letters): int
    {
        $letters = strtoupper($letters);
        $index = 0;
        $len = strlen($letters);
        for ($i = 0; $i < $len; $i++) {
            $index = $index * 26 + (ord($letters[$i]) - ord('A') + 1);
        }

        return max(0, $index - 1);
    }

    /**
     * @param array<int, mixed> $values
     */
    private function isEmptyRow(array $values): bool
    {
        foreach ($values as $v) {
            if (trim((string) $v) !== '') {
                return false;
            }
        }

        return true;
    }
}
