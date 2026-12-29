<?php

namespace App\Http\Controllers;

use App\Models\AqrOption;
use App\Models\Departement;
use App\Services\AqrUrgencyMeasurementService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AqrOptionController extends Controller
{
    public function __construct(
        private readonly AqrUrgencyMeasurementService $measurementService
    ) {}

    public function index()
    {
        $measuredData = $this->measurementService->measureAllOptions(AqrOption::JENJANG_SD_SMA);

        return Inertia::render('AQROption/Index', [
            'aqrOptions' => $measuredData['options'],
            'urgencySummary' => $measuredData['summary'],
            'urgencyScales' => AqrOption::URGENCY_LEVELS,
        ]);
    }

    public function create()
    {
        return Inertia::render('AQROption/Create', [
            'urgencyScales' => AqrOption::URGENCY_LEVELS,
            'departements' => Departement::orderBy('nama_dept')->get(['id', 'nama_dept']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama_option' => 'required|string|max:255',
            'kategori_pic' => 'required|string|max:100',
            'departement_id' => 'nullable|exists:departements,id',
            'is_aktif' => 'nullable|boolean',
            'base_urgency_weight' => 'nullable|numeric|between:-1,1',
            'jenjang_fokus' => 'nullable|string|max:50',
        ]);

        $baseWeight = array_key_exists('base_urgency_weight', $validated) && $validated['base_urgency_weight'] !== null
            ? AqrOption::clampScore((float) $validated['base_urgency_weight'])
            : AqrOption::inferDefaultBaseWeight($validated['nama_option'], $validated['kategori_pic']);

        $scale = AqrOption::resolveUrgencyScale($baseWeight);

        $option = AqrOption::create([
            'nama_option' => $validated['nama_option'],
            'kategori_pic' => $validated['kategori_pic'],
            'departement_id' => $validated['departement_id'] ?? null,
            'is_aktif' => $validated['is_aktif'] ?? true,
            'base_urgency_weight' => $baseWeight,
            'urgency_score' => $baseWeight,
            'urgency_level' => $scale['label'],
            'jenjang_fokus' => $validated['jenjang_fokus'] ?: 'SD,SMP,SMA',
            'last_measured_at' => now(),
        ]);

        $option->syncUrgencyScore();

        return redirect()->route('aqr-option.index')->with('success', 'AQR Option berhasil ditambahkan beserta skor urgensi awal.');
    }

    public function edit(AqrOption $aqrOption)
    {
        return Inertia::render('AQROption/Edit', [
            'aqrOption' => $aqrOption,
            'measurement' => $aqrOption->measureUrgency(),
            'urgencyScales' => AqrOption::URGENCY_LEVELS,
            'departements' => Departement::orderBy('nama_dept')->get(['id', 'nama_dept']),
        ]);
    }

    public function update(Request $request, AqrOption $aqrOption)
    {
        $validated = $request->validate([
            'nama_option' => 'required|string|max:255',
            'kategori_pic' => 'required|string|max:100',
            'departement_id' => 'nullable|exists:departements,id',
            'is_aktif' => 'nullable|boolean',
            'base_urgency_weight' => 'nullable|numeric|between:-1,1',
            'jenjang_fokus' => 'nullable|string|max:50',
        ]);

        $baseWeight = array_key_exists('base_urgency_weight', $validated) && $validated['base_urgency_weight'] !== null
            ? AqrOption::clampScore((float) $validated['base_urgency_weight'])
            : AqrOption::inferDefaultBaseWeight($validated['nama_option'], $validated['kategori_pic']);

        $aqrOption->update([
            'nama_option' => $validated['nama_option'],
            'kategori_pic' => $validated['kategori_pic'],
            'departement_id' => $validated['departement_id'] ?? null,
            'is_aktif' => $validated['is_aktif'] ?? $aqrOption->is_aktif,
            'base_urgency_weight' => $baseWeight,
            'jenjang_fokus' => $validated['jenjang_fokus'] ?: ($aqrOption->jenjang_fokus ?: 'SD,SMP,SMA'),
            'last_measured_at' => now(),
        ]);

        $aqrOption->fresh()->syncUrgencyScore();

        return redirect()->route('aqr-option.index')->with('success', 'AQR Option & pengukuran urgensi berhasil diperbarui.');
    }

    public function destroy(AqrOption $aqrOption)
    {
        $aqrOption->delete();

        return redirect()->route('aqr-option.index')->with('success', 'AQR Option berhasil dihapus');
    }
}
