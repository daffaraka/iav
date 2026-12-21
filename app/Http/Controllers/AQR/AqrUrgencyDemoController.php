<?php

namespace App\Http\Controllers\AQR;

use App\Http\Controllers\Controller;
use App\Models\AqrOption;
use App\Services\AqrUrgencyMeasurementService;
use App\Support\AqrUrgencyLexicon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AqrUrgencyDemoController extends Controller
{
    private const MANAGE_ROLES = ['super-admin', 'humas', 'direktur', 'koordinator'];

    public function __construct(
        private readonly AqrUrgencyMeasurementService $measurementService
    ) {}

    public function index(Request $request)
    {
        return $this->renderDemoPage($request, 'dashboard');
    }

    public function publicDemo(Request $request)
    {
        return $this->renderDemoPage($request, 'public');
    }

    public function simulate(Request $request)
    {
        $validated = $request->validate([
            'option_id' => 'nullable|integer|exists:aqr_options,id',
            'jenjang' => 'required|string|in:SD,SMP,SMA',
            'judul_kendala' => 'required|string|max:255',
            'detail_kendala' => 'required|string|max:2000',
            'sim_frequency' => 'required|integer|min:0|max:200',
            'sim_open_ratio' => 'required|numeric|min:0|max:100',
            'sim_avg_rating' => 'required|numeric|min:1|max:5',
        ], [
            'jenjang.in' => 'Jenjang fokus demo harus dipilih antara SD, SMP, atau SMA.',
            'judul_kendala.required' => 'Judul kasus masalah sekolah wajib diisi.',
            'detail_kendala.required' => 'Deskripsi detail masalah wajib diisi untuk analisis TF-IDF.',
        ]);

        $simulationResult = $this->measurementService->simulateCase($validated);

        return redirect()->back()
            ->with('simulation_result', $simulationResult)
            ->with('success', 'Pengukuran urgensi masalah berhasil dihitung dengan model ML [-1, +1].');
    }

    public function recalculate(Request $request)
    {
        $user = $request->user();
        if (!$user || !$user->hasAnyRole(self::MANAGE_ROLES)) {
            abort(403, 'Anda tidak memiliki izin untuk menyinkronkan master skor AQR Option.');
        }

        $count = $this->measurementService->syncAllOptions();

        return redirect()->back()
            ->with('success', "Berhasil menyinkronkan skor urgensi ML [-1, +1] untuk {$count} data AQR Option.");
    }

    private function renderDemoPage(Request $request, string $mode)
    {
        $rawJenjang = strtoupper(trim((string) $request->query('jenjang', 'ALL')));
        $selectedJenjang = in_array($rawJenjang, AqrOption::JENJANG_SD_SMA, true) ? $rawJenjang : 'ALL';

        $jenjangFilter = $selectedJenjang === 'ALL'
            ? AqrOption::JENJANG_SD_SMA
            : [$selectedJenjang];

        $measured = $this->measurementService->measureAllOptions($jenjangFilter, true);
        $presets = $this->resolvePresetsWithOptionIds();

        $flashedSimulation = $request->hasSession()
            ? $request->session()->get('simulation_result')
            : null;

        $hasFreshSimulation = is_array($flashedSimulation);
        $simulationResult = $flashedSimulation;

        if (!$simulationResult && !empty($presets[0])) {
            $simulationResult = $this->measurementService->simulateCase($presets[0]);
        }

        $user = $request->user();
        $canManageOptions = $mode === 'dashboard' && $user !== null && $user->hasAnyRole(self::MANAGE_ROLES);

        return Inertia::render('AQR/UrgencyDemo/AqrUrgencyDemoIndex', [
            'mode' => $mode,
            'canManageOptions' => $canManageOptions,
            'selectedJenjang' => $selectedJenjang,
            'measuredOptions' => $measured['options'],
            'summary' => $measured['summary'],
            'topFrequentByJenjang' => $measured['top_frequent_by_jenjang'],
            'urgencyScales' => AqrOption::URGENCY_LEVELS,
            'presets' => $presets,
            'simulationResult' => $simulationResult,
            'hasFreshSimulation' => $hasFreshSimulation,
            'modelMetadata' => [
                'name' => 'Hybrid TF-IDF Cosine Polarity + Tanh Margin Activation',
                'range' => [-1.0, 1.0],
                'hyperplane' => 0.0,
                'tanh_gain' => AqrUrgencyMeasurementService::TANH_GAIN,
                'weights' => AqrUrgencyMeasurementService::FEATURE_WEIGHTS,
                'formula' => 'U = tanh(1.75 × ∑ wₖ · xₖ) ∈ [-1.00, +1.00]',
            ],
        ]);
    }

    private function resolvePresetsWithOptionIds(): array
    {
        $options = AqrOption::active()->get(['id', 'nama_option']);
        $map = [];
        foreach ($options as $opt) {
            $normKey = mb_strtolower((string) preg_replace('/\s+/u', ' ', trim($opt->nama_option)));
            $map[$normKey] = $opt->id;
        }

        return array_map(function (array $preset) use ($map) {
            $hintKey = mb_strtolower((string) preg_replace('/\s+/u', ' ', trim($preset['option_hint'] ?? '')));
            $preset['option_id'] = $map[$hintKey] ?? null;

            return $preset;
        }, AqrUrgencyLexicon::getSchoolProblemPresets());
    }
}
