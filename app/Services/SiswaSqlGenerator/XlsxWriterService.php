<?php

namespace App\Services\SiswaSqlGenerator;

use RuntimeException;
use ZipArchive;

class XlsxWriterService
{
    /**
     * Generate a multi-sheet .xlsx binary string using native ZipArchive + SpreadsheetML.
     *
     * @param  array<int, array{name: string, headers: array<int, string>, rows: array<int, array<int, mixed>>}>  $sheets
     */
    public function buildWorkbook(array $sheets): string
    {
        if (!class_exists(ZipArchive::class)) {
            throw new RuntimeException('Ekstensi PHP ZipArchive tidak aktif di server.');
        }

        if (empty($sheets)) {
            $sheets = [['name' => 'Data', 'headers' => [], 'rows' => []]];
        }

        $normalizedSheets = $this->normalizeSheetNames($sheets);

        $tmpFile = tempnam(sys_get_temp_dir(), 'xlsx_out_');
        if ($tmpFile === false) {
            throw new RuntimeException('Gagal membuat file sementara untuk ekspor XLSX.');
        }

        $zip = new ZipArchive();
        if ($zip->open($tmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            @unlink($tmpFile);
            throw new RuntimeException('Gagal membuka arsip XLSX sementara.');
        }

        try {
            $zip->addFromString('[Content_Types].xml', $this->buildContentTypesXml(count($normalizedSheets)));
            $zip->addFromString('_rels/.rels', $this->buildRootRelsXml());
            $zip->addFromString('xl/workbook.xml', $this->buildWorkbookXml($normalizedSheets));
            $zip->addFromString('xl/_rels/workbook.xml.rels', $this->buildWorkbookRelsXml(count($normalizedSheets)));
            $zip->addFromString('xl/styles.xml', $this->buildStylesXml());

            foreach ($normalizedSheets as $idx => $sheet) {
                $sheetNum = $idx + 1;
                $zip->addFromString(
                    "xl/worksheets/sheet{$sheetNum}.xml",
                    $this->buildWorksheetXml($sheet['headers'], $sheet['rows'])
                );
            }
        } finally {
            $zip->close();
        }

        $binary = file_get_contents($tmpFile);
        @unlink($tmpFile);

        if ($binary === false) {
            throw new RuntimeException('Gagal membaca hasil file XLSX.');
        }

        return $binary;
    }

    /**
     * @param  array<int, array{name: string, headers: array<int, string>, rows: array<int, array<int, mixed>>}>  $sheets
     * @return array<int, array{name: string, headers: array<int, string>, rows: array<int, array<int, mixed>>}>
     */
    private function normalizeSheetNames(array $sheets): array
    {
        $used = [];
        $result = [];

        foreach ($sheets as $idx => $sheet) {
            $raw = trim((string) ($sheet['name'] ?? 'Sheet' . ($idx + 1)));
            $clean = preg_replace('/[\\\\\/\?\*\:\[\]]/', ' ', $raw) ?? $raw;
            $clean = trim(preg_replace('/\s+/', ' ', $clean) ?? $clean);
            if ($clean === '') {
                $clean = 'Sheet' . ($idx + 1);
            }

            $base = mb_substr($clean, 0, 31);
            $candidate = $base;
            $suffix = 2;
            while (isset($used[strtolower($candidate)])) {
                $tag = " ({$suffix})";
                $candidate = mb_substr($base, 0, 31 - strlen($tag)) . $tag;
                $suffix++;
            }

            $used[strtolower($candidate)] = true;
            $result[] = [
                'name' => $candidate,
                'headers' => $sheet['headers'],
                'rows' => $sheet['rows'],
            ];
        }

        return $result;
    }

    private function buildContentTypesXml(int $sheetCount): string
    {
        $overrides = [
            '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
            '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
        ];
        for ($i = 1; $i <= $sheetCount; $i++) {
            $overrides[] = "<Override PartName=\"/xl/worksheets/sheet{$i}.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>";
        }

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            . '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            . '<Default Extension="xml" ContentType="application/xml"/>'
            . implode('', $overrides)
            . '</Types>';
    }

    private function buildRootRelsXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            . '</Relationships>';
    }

    /**
     * @param  array<int, array{name: string}>  $sheets
     */
    private function buildWorkbookXml(array $sheets): string
    {
        $sheetNodes = [];
        foreach ($sheets as $idx => $sheet) {
            $sheetId = $idx + 1;
            $name = $this->escapeXml($sheet['name']);
            $sheetNodes[] = "<sheet name=\"{$name}\" sheetId=\"{$sheetId}\" r:id=\"rId{$sheetId}\"/>";
        }

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
            . 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            . '<sheets>' . implode('', $sheetNodes) . '</sheets>'
            . '</workbook>';
    }

    private function buildWorkbookRelsXml(int $sheetCount): string
    {
        $rels = [];
        for ($i = 1; $i <= $sheetCount; $i++) {
            $rels[] = "<Relationship Id=\"rId{$i}\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet{$i}.xml\"/>";
        }
        $stylesId = $sheetCount + 1;
        $rels[] = "<Relationship Id=\"rId{$stylesId}\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/>";

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . implode('', $rels)
            . '</Relationships>';
    }

    private function buildStylesXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            . '<fonts count="2">'
            . '<font><sz val="11"/><name val="Calibri"/></font>'
            . '<font><b/><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>'
            . '</fonts>'
            . '<fills count="3">'
            . '<fill><patternFill patternType="none"/></fill>'
            . '<fill><patternFill patternType="gray125"/></fill>'
            . '<fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/><bgColor indexed="64"/></patternFill></fill>'
            . '</fills>'
            . '<borders count="2">'
            . '<border><left/><right/><top/><bottom/><diagonal/></border>'
            . '<border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>'
            . '</borders>'
            . '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
            . '<cellXfs count="2">'
            . '<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
            . '<xf numFmtId="49" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>'
            . '</cellXfs>'
            . '</styleSheet>';
    }

    /**
     * @param  array<int, string>  $headers
     * @param  array<int, array<int, mixed>>  $rows
     */
    private function buildWorksheetXml(array $headers, array $rows): string
    {
        $colWidths = [];
        foreach ($headers as $idx => $h) {
            $colWidths[$idx] = max(12, min(42, mb_strlen((string) $h) + 4));
        }

        $rowNodes = [];

        if (!empty($headers)) {
            $cells = [];
            foreach ($headers as $colIdx => $header) {
                $ref = $this->indexToColumnLetters($colIdx) . '1';
                $text = $this->escapeXml((string) $header);
                $cells[] = "<c r=\"{$ref}\" t=\"inlineStr\" s=\"1\"><is><t>{$text}</t></is></c>";
            }
            $rowNodes[] = '<row r="1">' . implode('', $cells) . '</row>';
        }

        $rowOffset = empty($headers) ? 1 : 2;
        foreach ($rows as $rIdx => $rowValues) {
            $rowNum = $rIdx + $rowOffset;
            $cells = [];
            foreach ($rowValues as $colIdx => $val) {
                if ($val === null || $val === '') {
                    continue;
                }
                $ref = $this->indexToColumnLetters($colIdx) . $rowNum;
                $strVal = (string) $val;
                $len = mb_strlen($strVal) + 3;
                $colWidths[$colIdx] = max($colWidths[$colIdx] ?? 12, min(48, $len));

                // Always emit explicit text (inlineStr + Text format s=0) to preserve leading zeros on NISN/NIS/Phone
                $escaped = $this->escapeXml($strVal);
                $preserve = preg_match('/^\s|\s$/', $strVal) ? ' xml:space="preserve"' : '';
                $cells[] = "<c r=\"{$ref}\" t=\"inlineStr\" s=\"0\"><is><t{$preserve}>{$escaped}</t></is></c>";
            }
            $rowNodes[] = "<row r=\"{$rowNum}\">" . implode('', $cells) . '</row>';
        }

        $colsXml = '';
        if (!empty($colWidths)) {
            $colDefs = [];
            foreach ($colWidths as $idx => $width) {
                $colNum = $idx + 1;
                $colDefs[] = "<col min=\"{$colNum}\" max=\"{$colNum}\" width=\"{$width}\" customWidth=\"1\"/>";
            }
            $colsXml = '<cols>' . implode('', $colDefs) . '</cols>';
        }

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            . $colsXml
            . '<sheetData>' . implode('', $rowNodes) . '</sheetData>'
            . '</worksheet>';
    }

    private function indexToColumnLetters(int $index): string
    {
        $letters = '';
        $num = $index + 1;
        while ($num > 0) {
            $mod = ($num - 1) % 26;
            $letters = chr(65 + $mod) . $letters;
            $num = intdiv($num - 1, 26);
        }

        return $letters;
    }

    private function escapeXml(string $value): string
    {
        // Strip invalid XML 1.0 control characters (keep tab, LF, CR)
        $clean = preg_replace('/[^\x{0009}\x{000A}\x{000D}\x{0020}-\x{D7FF}\x{E000}-\x{FFFD}]/u', '', $value) ?? $value;

        return htmlspecialchars($clean, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }
}
