<?php

namespace App\Services;

use App\Models\AqrOption;
use App\Models\Tiket;
use App\Models\TopikPermasalahan;
use App\Support\AqrUrgencyLexicon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;

class AqrUrgencyMeasurementService
{
    public const FEATURE_WEIGHTS = [
        'base_prior' => 0.34,
        'frequency_signal' => 0.22,
        'nlp_severity' => 0.20,
        'backlog_pressure' => 0.14,
        'context_escalation' => 0.10,
    ];

    public const TANH_GAIN = 1.75;
    public const JENJANG_CONTEXT_WEIGHT = 0.65;
    public const RATING_CONTEXT_WEIGHT = 0.35;
    public const MIN_OPTION_MATCH_SIMILARITY = 0.05;

    private ?array $idfMap = null;
    private ?array $urgentCentroid = null;
    private ?array $routineCentroid = null;

    /**
     * Mengukur seluruh AqrOption berdasarkan turunan data tiket AQR jenjang SD-SMA.
     */
    public function measureAllOptions(array $jenjangFilter = AqrOption::JENJANG_SD_SMA, bool $onlyActive = false): array
    {
        $normalizedJenjang = $this->normalizeJenjangFilter($jenjangFilter);
        $query = AqrOption::with('departement:id,nama_dept')->orderBy('id');
        if ($onlyActive) {
            $query->where('is_aktif', true);
        }

        $options = $query->get();
        $tickets = $this->fetchSdSmaTickets($normalizedJenjang);
        $groupedTickets = $this->groupTicketsByOption($options, $tickets);
        $topicsByOption = $this->fetchTopicsByOption($options);

        $maxCount = max(
            1,
            $options->map(fn (AqrOption $opt) => ($groupedTickets[$opt->id] ?? collect())->count())->max() ?? 1
        );

        $measured = $options->map(function (AqrOption $option) use ($groupedTickets, $topicsByOption, $maxCount, $normalizedJenjang) {
            $optionTickets = $groupedTickets[$option->id] ?? collect();
            $optionTopics = $topicsByOption[$option->id] ?? [];

            return $this->computeOptionMeasurement($option, $optionTickets, $maxCount, $normalizedJenjang, $optionTopics);
        })->sortByDesc('urgency_score')->values();

        return [
            'options' => $measured->all(),
            'summary' => $this->buildSummary($measured, $tickets, $normalizedJenjang),
            'top_frequent_by_jenjang' => $this->buildTopFrequentByJenjang($options, $topicsByOption),
        ];
    }

    /**
     * Mengukur satu instance AqrOption secara spesifik.
     */
    public function measureOption(AqrOption $option, array $jenjangFilter = AqrOption::JENJANG_SD_SMA): array
    {
        $normalizedJenjang = $this->normalizeJenjangFilter($jenjangFilter);
        $allOptions = AqrOption::orderBy('id')->get();
        if (!$allOptions->contains('id', $option->id) && $option->exists) {
            $allOptions->push($option);
        }

        $tickets = $this->fetchSdSmaTickets($normalizedJenjang);
        $grouped = $this->groupTicketsByOption($allOptions, $tickets);
        $topicsByOption = $this->fetchTopicsByOption(collect([$option]));

        $maxCount = max(
            1,
            $allOptions->map(fn (AqrOption $opt) => ($grouped[$opt->id] ?? collect())->count())->max() ?? 1
        );

        return $this->computeOptionMeasurement(
            $option,
            $grouped[$option->id] ?? collect(),
            $maxCount,
            $normalizedJenjang,
            $topicsByOption[$option->id] ?? []
        );
    }

    /**
     * Menyinkronkan skor urgensi satu AqrOption ke database.
     */
    public function syncOption(AqrOption $option): array
    {
        $measured = $this->measureOption($option, AqrOption::JENJANG_SD_SMA);

        if ($option->exists) {
            AqrOption::where('id', $option->id)->update([
                'base_urgency_weight' => $measured['base_urgency_weight'],
                'urgency_score' => $measured['urgency_score'],
                'urgency_level' => $measured['scale']['label'],
                'jenjang_fokus' => $measured['jenjang_fokus'] ?: 'SD,SMP,SMA',
                'last_measured_at' => now(),
            ]);
        }

        return $measured;
    }

    /**
     * Menyinkronkan AqrOption yang terdampak oleh perubahan data Tiket AQR.
     */
    public function syncAffectedByTicket(Tiket $tiket, ?int $previousOptionId = null): void
    {
        if (!Schema::hasTable('aqr_options') || !Schema::hasColumn('aqr_options', 'urgency_score')) {
            return;
        }

        $optionIds = array_filter(array_unique([
            $tiket->option_id ? (int) $tiket->option_id : null,
            $previousOptionId ? (int) $previousOptionId : null,
        ]));

        if (empty($optionIds) && !empty($tiket->masalah_dept)) {
            $normalizedDept = $this->normalizeOptionKey($tiket->masalah_dept);
            $matched = AqrOption::get(['id', 'nama_option'])
                ->first(fn (AqrOption $opt) => $this->normalizeOptionKey($opt->nama_option) === $normalizedDept);

            if ($matched) {
                $optionIds[] = (int) $matched->id;
            }
        }

        if (empty($optionIds)) {
            return;
        }

        foreach (AqrOption::whereIn('id', $optionIds)->get() as $option) {
            $this->syncOption($option);
        }
    }

    /**
     * Menyinkronkan hasil perhitungan skor ML [-1, +1] & level urgensi ke tabel aqr_options.
     */
    public function syncAllOptions(): int
    {
        $this->backfillNullTicketOptionIds();

        $result = $this->measureAllOptions(AqrOption::JENJANG_SD_SMA, false);
        $now = now();
        $updated = 0;

        foreach ($result['options'] as $item) {
            AqrOption::where('id', $item['id'])->update([
                'base_urgency_weight' => $item['base_urgency_weight'],
                'urgency_score' => $item['urgency_score'],
                'urgency_level' => $item['scale']['label'],
                'jenjang_fokus' => $item['jenjang_fokus'] ?: 'SD,SMP,SMA',
                'last_measured_at' => $now,
            ]);
            $updated++;
        }

        return $updated;
    }

    /**
     * Simulasi interaktif pengukuran masalah sekolah SD-SMA dengan pendekatan ML [-1, +1].
     */
    public function simulateCase(array $input): array
    {
        $allOptions = AqrOption::orderBy('nama_option')->get();
        $activeOptions = $allOptions->where('is_aktif', true)->values();
        $candidateOptions = $activeOptions->isNotEmpty() ? $activeOptions : $allOptions;

        $jenjang = in_array(strtoupper((string) ($input['jenjang'] ?? 'SMP')), AqrOption::JENJANG_SD_SMA, true)
            ? strtoupper((string) $input['jenjang'])
            : 'SMP';

        $judul = trim((string) ($input['judul_kendala'] ?? ''));
        $detail = trim((string) ($input['detail_kendala'] ?? ''));
        $combinedText = trim($judul . ' ' . $detail);

        $recommended = $this->predictNearestOptions($combinedText, $candidateOptions, 3);
        $explicitOptionSelected = !empty($input['option_id']);

        $selectedOption = $explicitOptionSelected
            ? $allOptions->firstWhere('id', (int) $input['option_id'])
            : null;

        if (!$selectedOption && !empty($recommended[0]['id']) && ($recommended[0]['similarity'] ?? 0) >= self::MIN_OPTION_MATCH_SIMILARITY) {
            $selectedOption = $candidateOptions->firstWhere('id', $recommended[0]['id']);
        }

        $nlpText = ($explicitOptionSelected && $selectedOption)
            ? trim($combinedText . ' ' . $selectedOption->nama_option)
            : $combinedText;
        $nlpAnalysis = $this->scoreTextTfIdfCosine($nlpText);

        $optionName = $selectedOption?->nama_option ?? $combinedText;
        $kategoriPic = $selectedOption?->kategori_pic ?? ($nlpAnalysis['score'] >= 0.65 ? 'Psikolog / Kepala Sekolah' : 'Kepala Sekolah');

        $basePrior = $selectedOption
            ? $this->resolveOptionBasePrior($selectedOption)
            : AqrOption::clampScore($nlpAnalysis['score'] * 0.70);

        $simFreq = max(0, (int) ($input['sim_frequency'] ?? 8));
        $referenceMax = max(5, $this->estimateReferenceMaxFrequency(AqrOption::JENJANG_SD_SMA));
        $frequencySignal = $this->computeFrequencySignal($simFreq, $referenceMax);

        $openRatio = max(0.0, min(100.0, (float) ($input['sim_open_ratio'] ?? 50.0))) / 100.0;
        $backlogPressure = $this->computeSimulatedBacklogPressure($simFreq, $openRatio);

        $avgRating = max(1.0, min(5.0, (float) ($input['sim_avg_rating'] ?? 3.0)));
        $ratingPenalty = AqrOption::clampScore((3.0 - $avgRating) / 2.0);
        $jenjangSensitivity = AqrUrgencyLexicon::resolveJenjangSensitivity(
            $jenjang,
            $optionName,
            $selectedOption?->kategori_pic ?? ''
        );
        $contextEscalation = AqrOption::clampScore(
            (self::JENJANG_CONTEXT_WEIGHT * $jenjangSensitivity) + (self::RATING_CONTEXT_WEIGHT * $ratingPenalty)
        );

        $mlOutput = $this->computeTanhMarginScore([
            'base_prior' => $basePrior,
            'frequency_signal' => $frequencySignal,
            'nlp_severity' => $nlpAnalysis['score'],
            'backlog_pressure' => $backlogPressure,
            'context_escalation' => $contextEscalation,
        ]);

        return [
            'jenjang' => $jenjang,
            'judul_kendala' => $judul,
            'detail_kendala' => $detail,
            'selected_option' => $selectedOption ? [
                'id' => $selectedOption->id,
                'nama_option' => $selectedOption->nama_option,
                'kategori_pic' => $selectedOption->kategori_pic,
            ] : null,
            'inferred_pic' => $kategoriPic,
            'sim_inputs' => [
                'sim_frequency' => $simFreq,
                'sim_open_ratio' => round($openRatio * 100, 1),
                'sim_avg_rating' => round($avgRating, 1),
            ],
            'urgency_score' => $mlOutput['urgency_score'],
            'weighted_sum' => $mlOutput['weighted_sum'],
            'activated_z' => $mlOutput['activated_z'],
            'scale' => $mlOutput['scale'],
            'features' => $mlOutput['feature_breakdown'],
            'nlp_detail' => $nlpAnalysis,
            'recommended_options' => $recommended,
        ];
    }

    /**
     * Menghitung proyeksi TF-IDF + Bipolar Cosine Similarity + bobot leksikal dalam [-1, +1].
     */
    public function scoreTextTfIdfCosine(string $text): array
    {
        $this->bootTfIdfModel();

        $tokens = $this->tokenize($text);
        if (empty($tokens)) {
            return [
                'score' => 0.0,
                'urgent_similarity' => 0.0,
                'routine_similarity' => 0.0,
                'matched_urgent_terms' => [],
                'matched_routine_terms' => [],
            ];
        }

        $docVec = $this->vectorizeTokens($tokens);
        $urgentSim = $this->cosineSimilarity($docVec, $this->urgentCentroid ?? []);
        $routineSim = $this->cosineSimilarity($docVec, $this->routineCentroid ?? []);

        $cosinePolar = ($urgentSim + $routineSim) > 0.0001
            ? ($urgentSim - $routineSim) / max($urgentSim + $routineSim, 0.35)
            : 0.0;

        $lexicalSum = 0.0;
        $lexicalHits = 0;
        $matchedUrgent = [];
        $matchedRoutine = [];

        foreach (array_unique($tokens) as $token) {
            if (isset(AqrUrgencyLexicon::HIGH_RISK_KEYWORDS[$token])) {
                $lexicalSum += AqrUrgencyLexicon::HIGH_RISK_KEYWORDS[$token];
                $lexicalHits++;
                $matchedUrgent[] = $token;
            } elseif (isset(AqrUrgencyLexicon::ROUTINE_KEYWORDS[$token])) {
                $lexicalSum += AqrUrgencyLexicon::ROUTINE_KEYWORDS[$token];
                $lexicalHits++;
                $matchedRoutine[] = $token;
            }
        }

        $lexicalScore = $lexicalHits > 0
            ? AqrOption::clampScore($lexicalSum / max(1.0, sqrt($lexicalHits)))
            : 0.0;

        $blended = ($lexicalHits > 0)
            ? (0.55 * $cosinePolar) + (0.45 * $lexicalScore)
            : $cosinePolar;

        return [
            'score' => AqrOption::clampScore($blended),
            'urgent_similarity' => round($urgentSim, 4),
            'routine_similarity' => round($routineSim, 4),
            'matched_urgent_terms' => array_values($matchedUrgent),
            'matched_routine_terms' => array_values($matchedRoutine),
        ];
    }

    /**
     * Menghitung aktivasi margin Hyperbolic Tangent tanh(gamma * w^T x) pada domain [-1, +1].
     */
    public function computeTanhMarginScore(array $features): array
    {
        $weightedSum = 0.0;
        $breakdown = [];

        $labels = [
            'base_prior' => 'Prior Risiko Kategori AQR',
            'frequency_signal' => 'Frekuensi Kejadian SD-SMA',
            'nlp_severity' => 'Severitas Teks (TF-IDF Cosine)',
            'backlog_pressure' => 'Tekanan Tiket Belum Selesai',
            'context_escalation' => 'Sensitivitas Jenjang & Rating',
        ];

        foreach (self::FEATURE_WEIGHTS as $key => $weight) {
            $val = AqrOption::clampScore((float) ($features[$key] ?? 0.0));
            $contribution = round($val * $weight, 4);
            $weightedSum += $contribution;

            $breakdown[] = [
                'key' => $key,
                'label' => $labels[$key] ?? $key,
                'value' => $val,
                'weight' => $weight,
                'contribution' => $contribution,
            ];
        }

        $weightedSum = round($weightedSum, 4);
        $activatedZ = round(self::TANH_GAIN * $weightedSum, 4);
        $urgencyScore = AqrOption::clampScore(tanh($activatedZ));

        return [
            'weighted_sum' => $weightedSum,
            'activated_z' => $activatedZ,
            'urgency_score' => $urgencyScore,
            'scale' => AqrOption::resolveUrgencyScale($urgencyScore),
            'feature_breakdown' => $breakdown,
        ];
    }

    public function predictNearestOptions(string $text, Collection $options, int $limit = 3): array
    {
        $this->bootTfIdfModel();
        $tokens = $this->tokenize($text);

        if (empty($tokens) || $options->isEmpty()) {
            return [];
        }

        $queryVec = $this->vectorizeTokens($tokens);
        $sdSmaTickets = $this->fetchSdSmaTickets(AqrOption::JENJANG_SD_SMA);
        $groupedTickets = $this->groupTicketsByOption($options, $sdSmaTickets);
        $topicsByOption = $this->fetchTopicsByOption($options);

        return $options->map(function (AqrOption $opt) use ($queryVec, $groupedTickets, $topicsByOption) {
            $semanticTerms = AqrUrgencyLexicon::expandOptionSemanticTerms($opt->nama_option, (string) $opt->kategori_pic);
            $ticketCorpus = ($groupedTickets[$opt->id] ?? collect())
                ->take(10)
                ->map(fn ($t) => ($t->judul_kendala ?? '') . ' ' . ($t->detail_kendala ?? ''))
                ->implode(' ');
            $topicCorpus = implode(' ', $topicsByOption[$opt->id] ?? []);

            // Bobot berulang pada nama_option agar istilah utama opsi tetap dominan dibanding noise tiket
            $optionDoc = implode(' ', [
                $opt->nama_option,
                $opt->nama_option,
                (string) $opt->kategori_pic,
                $semanticTerms,
                $topicCorpus,
                $ticketCorpus,
            ]);

            $optVec = $this->vectorizeTokens($this->tokenize($optionDoc));
            $sim = $this->cosineSimilarity($queryVec, $optVec);

            return [
                'id' => $opt->id,
                'nama_option' => $opt->nama_option,
                'kategori_pic' => $opt->kategori_pic,
                'similarity' => round($sim, 4),
            ];
        })
            ->filter(fn (array $row) => $row['similarity'] >= self::MIN_OPTION_MATCH_SIMILARITY)
            ->sortByDesc('similarity')
            ->take($limit)
            ->values()
            ->all();
    }

    /**
     * Menyamakan pencocokan masalah_dept -> option_id secara case-insensitive & tahan spasi berlebih.
     */
    public function backfillNullTicketOptionIds(): int
    {
        $options = AqrOption::get(['id', 'nama_option']);
        if ($options->isEmpty()) {
            return 0;
        }

        $nameMap = [];
        foreach ($options as $option) {
            $nameMap[$this->normalizeOptionKey($option->nama_option)] = $option->id;
        }

        $unlinkedTickets = Tiket::whereNull('option_id')
            ->whereNotNull('masalah_dept')
            ->get(['id', 'masalah_dept']);

        $idsByOption = [];
        foreach ($unlinkedTickets as $ticket) {
            $key = $this->normalizeOptionKey((string) $ticket->masalah_dept);
            if ($key !== '' && isset($nameMap[$key])) {
                $idsByOption[$nameMap[$key]][] = $ticket->id;
            }
        }

        $updatedCount = 0;
        foreach ($idsByOption as $optionId => $ticketIds) {
            $updatedCount += Tiket::whereIn('id', $ticketIds)->update(['option_id' => $optionId]);
        }

        return $updatedCount;
    }

    private function computeOptionMeasurement(
        AqrOption $option,
        Collection $optionTickets,
        int $maxCount,
        array $jenjangFilter,
        array $optionTopics = []
    ): array {
        $basePrior = $this->resolveOptionBasePrior($option);

        $count = $optionTickets->count();
        $frequencySignal = $this->computeFrequencySignal($count, max($maxCount, 5));

        $newCount = $optionTickets->where('status', 'New')->count();
        $prosesCount = $optionTickets->where('status', 'Proses')->count();
        $openCount = $newCount + $prosesCount;
        $resolvedCount = $optionTickets->where('status', 'Selesai')->count();
        $otherCount = max(0, $count - $openCount - $resolvedCount);

        $statusScoreSum = ($newCount * 1.00) + ($prosesCount * 0.50) - ($resolvedCount * 0.75) - ($otherCount * 0.80);
        $backlogPressure = $count > 0
            ? AqrOption::clampScore($statusScoreSum / ($count + 1.0))
            : -0.25;

        $sampleText = implode(' ', [
            $option->nama_option,
            implode(' ', $optionTopics),
            $optionTickets
                ->take(15)
                ->map(fn ($t) => ($t->judul_kendala ?? '') . ' ' . ($t->detail_kendala ?? ''))
                ->implode(' '),
        ]);
        $nlp = $this->scoreTextTfIdfCosine($sampleText);

        $sdCount = $optionTickets->filter(fn ($t) => $this->extractTicketJenjang($t) === 'SD')->count();
        $smpCount = $optionTickets->filter(fn ($t) => $this->extractTicketJenjang($t) === 'SMP')->count();
        $smaCount = $optionTickets->filter(fn ($t) => $this->extractTicketJenjang($t) === 'SMA')->count();

        $dominantJenjang = ($sdCount + $smpCount + $smaCount) > 0
            ? collect(['SD' => $sdCount, 'SMP' => $smpCount, 'SMA' => $smaCount])->sortDesc()->keys()->first()
            : $this->resolveFallbackJenjang($option, $jenjangFilter);

        $jenjangSensitivity = AqrUrgencyLexicon::resolveJenjangSensitivity(
            $dominantJenjang,
            $option->nama_option,
            $option->kategori_pic ?? ''
        );

        $ratedTickets = $optionTickets->whereNotNull('rating');
        $avgRating = $ratedTickets->isNotEmpty() ? (float) $ratedTickets->avg('rating') : 3.2;
        $ratingPenalty = AqrOption::clampScore((3.0 - $avgRating) / 2.0);
        $contextEscalation = AqrOption::clampScore(
            (self::JENJANG_CONTEXT_WEIGHT * $jenjangSensitivity) + (self::RATING_CONTEXT_WEIGHT * $ratingPenalty)
        );

        $ml = $this->computeTanhMarginScore([
            'base_prior' => $basePrior,
            'frequency_signal' => $frequencySignal,
            'nlp_severity' => $nlp['score'],
            'backlog_pressure' => $backlogPressure,
            'context_escalation' => $contextEscalation,
        ]);

        $openRatioPct = $count > 0 ? round(($openCount / $count) * 100, 1) : 0.0;

        return [
            'id' => $option->id,
            'nama_option' => $option->nama_option,
            'kategori_pic' => $option->kategori_pic,
            'departement_id' => $option->departement_id,
            'departement_name' => $option->departement?->nama_dept,
            'is_aktif' => (bool) $option->is_aktif,
            'jenjang_fokus' => $option->jenjang_fokus ?: 'SD,SMP,SMA',
            'dominant_jenjang' => $dominantJenjang,
            'base_urgency_weight' => $basePrior,
            'urgency_score' => $ml['urgency_score'],
            'weighted_sum' => $ml['weighted_sum'],
            'scale' => $ml['scale'],
            'features' => $ml['feature_breakdown'],
            'nlp_detail' => $nlp,
            'ticket_stats' => [
                'total_sd_sma' => $count,
                'sd_count' => $sdCount,
                'smp_count' => $smpCount,
                'sma_count' => $smaCount,
                'open_count' => $openCount,
                'resolved_count' => $resolvedCount,
                'open_ratio_pct' => $openRatioPct,
                'avg_rating' => round($avgRating, 2),
            ],
        ];
    }

    private function resolveOptionBasePrior(AqrOption $option): float
    {
        if ($option->last_measured_at !== null && $option->base_urgency_weight !== null) {
            return AqrOption::clampScore((float) $option->base_urgency_weight);
        }

        if ($option->base_urgency_weight !== null && abs((float) $option->base_urgency_weight) > 0.0001) {
            return AqrOption::clampScore((float) $option->base_urgency_weight);
        }

        return AqrOption::inferDefaultBaseWeight($option->nama_option, $option->kategori_pic ?? '');
    }

    private function resolveFallbackJenjang(AqrOption $option, array $jenjangFilter): string
    {
        if (count($jenjangFilter) === 1 && in_array($jenjangFilter[0], AqrOption::JENJANG_SD_SMA, true)) {
            return $jenjangFilter[0];
        }

        $fokusParts = preg_split('/[\s,\/|-]+/u', strtoupper((string) $option->jenjang_fokus), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $validFokus = array_values(array_intersect($fokusParts, AqrOption::JENJANG_SD_SMA));

        if (count($validFokus) === 1) {
            return $validFokus[0];
        }

        if (in_array('SMP', $validFokus, true)) {
            return 'SMP';
        }

        return $validFokus[0] ?? 'SMP';
    }

    private function computeSimulatedBacklogPressure(int $simFreq, float $openRatio): float
    {
        if ($simFreq <= 0) {
            return -0.25;
        }

        $openTickets = $simFreq * $openRatio;
        $resolvedTickets = $simFreq * (1.0 - $openRatio);
        $statusScore = ($openTickets * 0.90) - ($resolvedTickets * 0.75);

        return AqrOption::clampScore($statusScore / ($simFreq + 1.0));
    }

    private function computeFrequencySignal(int $count, int $maxReference): float
    {
        if ($count <= 0) {
            return -0.85;
        }

        $denom = log(1 + max(1, $maxReference));
        if ($denom <= 0.0001) {
            return 0.0;
        }

        $ratio = min(1.0, log(1 + $count) / $denom);

        return AqrOption::clampScore((2.0 * $ratio) - 1.0);
    }

    private function fetchSdSmaTickets(array $jenjangFilter): Collection
    {
        return Tiket::query()
            ->get([
                'id', 'option_id', 'masalah_dept', 'jenjang', 'lokasi_kendala',
                'judul_kendala', 'detail_kendala', 'status', 'rating', 'created_at',
            ])
            ->filter(function (Tiket $tiket) use ($jenjangFilter) {
                $jenjang = $this->extractTicketJenjang($tiket);

                return $jenjang !== null && in_array($jenjang, $jenjangFilter, true);
            })
            ->values();
    }

    private function fetchTopicsByOption(Collection $options): array
    {
        if ($options->isEmpty() || !Schema::hasTable('topik_permasalahans')) {
            return [];
        }

        $topics = TopikPermasalahan::whereIn('aqr_option_id', $options->pluck('id')->all())
            ->get(['aqr_option_id', 'nama_topik']);

        $grouped = [];
        foreach ($topics as $topic) {
            if (!empty($topic->nama_topik)) {
                $grouped[$topic->aqr_option_id][] = $topic->nama_topik;
            }
        }

        return $grouped;
    }

    private function extractTicketJenjang(Tiket $tiket): ?string
    {
        $direct = strtoupper(trim((string) $tiket->jenjang));
        if (in_array($direct, AqrOption::JENJANG_SD_SMA, true)) {
            return $direct;
        }

        $lokasi = strtoupper(trim((string) $tiket->lokasi_kendala));
        foreach (AqrOption::JENJANG_SD_SMA as $code) {
            if (str_starts_with($lokasi, $code . ' ') || $lokasi === $code) {
                return $code;
            }
        }

        return null;
    }

    private function groupTicketsByOption(Collection $options, Collection $tickets): array
    {
        $nameToId = [];
        foreach ($options as $opt) {
            $nameToId[$this->normalizeOptionKey($opt->nama_option)] = $opt->id;
        }

        $grouped = [];
        foreach ($tickets as $ticket) {
            $optId = $ticket->option_id;
            if (!$optId && !empty($ticket->masalah_dept)) {
                $optId = $nameToId[$this->normalizeOptionKey($ticket->masalah_dept)] ?? null;
            }
            if ($optId) {
                $grouped[$optId] ??= collect();
                $grouped[$optId]->push($ticket);
            }
        }

        return $grouped;
    }

    private function buildTopFrequentByJenjang(Collection $options, array $topicsByOption = []): array
    {
        $allSdSma = $this->fetchSdSmaTickets(AqrOption::JENJANG_SD_SMA);
        $result = [];

        foreach (AqrOption::JENJANG_SD_SMA as $jenjang) {
            $subset = $allSdSma->filter(fn ($t) => $this->extractTicketJenjang($t) === $jenjang);
            $grouped = $this->groupTicketsByOption($options, $subset);
            $maxSub = max(1, collect($grouped)->map->count()->max() ?? 1);

            $ranked = $options->map(function (AqrOption $opt) use ($grouped, $topicsByOption, $maxSub, $jenjang) {
                $optTickets = $grouped[$opt->id] ?? collect();
                $measured = $this->computeOptionMeasurement(
                    $opt,
                    $optTickets,
                    $maxSub,
                    [$jenjang],
                    $topicsByOption[$opt->id] ?? []
                );

                return [
                    'id' => $opt->id,
                    'nama_option' => $opt->nama_option,
                    'kategori_pic' => $opt->kategori_pic,
                    'count' => $optTickets->count(),
                    'urgency_score' => $measured['urgency_score'],
                    'scale' => $measured['scale'],
                    'ticket_stats' => $measured['ticket_stats'],
                ];
            })
                ->filter(fn ($row) => $row['count'] > 0)
                ->sortByDesc(fn ($row) => ($row['count'] * 100) + ($row['urgency_score'] * 10))
                ->take(5)
                ->values()
                ->all();

            $result[$jenjang] = [
                'jenjang' => $jenjang,
                'total_tickets' => $subset->count(),
                'top_options' => $ranked,
            ];
        }

        return $result;
    }

    private function buildSummary(Collection $measured, Collection $tickets, array $jenjangFilter): array
    {
        $levelCounts = [];
        foreach (AqrOption::URGENCY_LEVELS as $lvl) {
            $levelCounts[$lvl['code']] = array_merge($lvl, [
                'count' => $measured->filter(fn ($m) => $m['scale']['level'] === $lvl['level'])->count(),
            ]);
        }

        $mostFrequentCandidate = $measured->sortByDesc(fn ($m) => $m['ticket_stats']['total_sd_sma'])->first();
        $mostFrequent = ($mostFrequentCandidate && $mostFrequentCandidate['ticket_stats']['total_sd_sma'] > 0)
            ? $mostFrequentCandidate
            : null;

        $mostCritical = $measured->sortByDesc('urgency_score')->first();

        return [
            'jenjang_filter' => $jenjangFilter,
            'total_options' => $measured->count(),
            'active_options' => $measured->where('is_aktif', true)->count(),
            'total_tickets_sd_sma' => $tickets->count(),
            'sd_tickets' => $tickets->filter(fn ($t) => $this->extractTicketJenjang($t) === 'SD')->count(),
            'smp_tickets' => $tickets->filter(fn ($t) => $this->extractTicketJenjang($t) === 'SMP')->count(),
            'sma_tickets' => $tickets->filter(fn ($t) => $this->extractTicketJenjang($t) === 'SMA')->count(),
            'avg_urgency_score' => $measured->isNotEmpty() ? round((float) $measured->avg('urgency_score'), 4) : 0.0,
            'level_distribution' => array_values($levelCounts),
            'most_frequent_option' => $mostFrequent ? [
                'id' => $mostFrequent['id'],
                'nama_option' => $mostFrequent['nama_option'],
                'count' => $mostFrequent['ticket_stats']['total_sd_sma'],
                'urgency_score' => $mostFrequent['urgency_score'],
                'level_label' => $mostFrequent['scale']['label'],
            ] : null,
            'most_critical_option' => $mostCritical ? [
                'id' => $mostCritical['id'],
                'nama_option' => $mostCritical['nama_option'],
                'urgency_score' => $mostCritical['urgency_score'],
                'level_label' => $mostCritical['scale']['label'],
            ] : null,
        ];
    }

    private function estimateReferenceMaxFrequency(array $jenjangFilter = AqrOption::JENJANG_SD_SMA): int
    {
        $options = AqrOption::get(['id', 'nama_option']);
        if ($options->isEmpty()) {
            return 10;
        }

        $tickets = $this->fetchSdSmaTickets($jenjangFilter);
        if ($tickets->isEmpty()) {
            return 10;
        }

        $grouped = $this->groupTicketsByOption($options, $tickets);
        $max = collect($grouped)->map->count()->max();

        return max(5, (int) ($max ?: 10));
    }

    private function normalizeJenjangFilter(array $jenjangFilter): array
    {
        $valid = array_values(array_intersect(
            array_map(fn ($j) => strtoupper(trim((string) $j)), $jenjangFilter),
            AqrOption::JENJANG_SD_SMA
        ));

        return !empty($valid) ? $valid : AqrOption::JENJANG_SD_SMA;
    }

    private function normalizeOptionKey(string $value): string
    {
        return mb_strtolower((string) preg_replace('/\s+/u', ' ', trim($value)));
    }

    private function bootTfIdfModel(): void
    {
        if ($this->idfMap !== null) {
            return;
        }

        $optionDocs = [];
        if (Schema::hasTable('aqr_options')) {
            foreach (AqrOption::get(['nama_option', 'kategori_pic']) as $opt) {
                $optionDocs[] = $opt->nama_option . ' ' . AqrUrgencyLexicon::expandOptionSemanticTerms(
                    $opt->nama_option,
                    (string) $opt->kategori_pic
                );
            }
        }

        $docs = array_merge(
            AqrUrgencyLexicon::URGENT_PROTOTYPE_DOCS,
            AqrUrgencyLexicon::ROUTINE_PROTOTYPE_DOCS,
            $optionDocs
        );

        $docCount = count($docs);
        $df = [];
        foreach ($docs as $doc) {
            foreach (array_unique($this->tokenize($doc)) as $term) {
                $df[$term] = ($df[$term] ?? 0) + 1;
            }
        }

        $this->idfMap = [];
        foreach ($df as $term => $freq) {
            $this->idfMap[$term] = log(($docCount + 1) / ($freq + 1)) + 1.0;
        }

        $urgentTokens = $this->tokenize(implode(' ', AqrUrgencyLexicon::URGENT_PROTOTYPE_DOCS));
        $routineTokens = $this->tokenize(implode(' ', AqrUrgencyLexicon::ROUTINE_PROTOTYPE_DOCS));

        $this->urgentCentroid = $this->vectorizeTokens($urgentTokens);
        $this->routineCentroid = $this->vectorizeTokens($routineTokens);
    }

    private function tokenize(string $text): array
    {
        $clean = mb_strtolower($text);
        $parts = preg_split('/[^a-z0-9]+/u', $clean, -1, PREG_SPLIT_NO_EMPTY) ?: [];

        return array_values(array_filter(
            $parts,
            fn (string $word) => strlen($word) >= 2 && !in_array($word, AqrUrgencyLexicon::STOPWORDS, true)
        ));
    }

    private function vectorizeTokens(array $tokens): array
    {
        if (empty($tokens)) {
            return [];
        }

        $counts = array_count_values($tokens);
        $vec = [];
        $normSq = 0.0;

        foreach ($counts as $term => $count) {
            $tf = 1.0 + log($count);
            $idf = $this->idfMap[$term] ?? 1.5;
            $weight = $tf * $idf;
            $vec[$term] = $weight;
            $normSq += $weight * $weight;
        }

        $norm = sqrt($normSq);
        if ($norm > 0.00001) {
            foreach ($vec as $term => $weight) {
                $vec[$term] = $weight / $norm;
            }
        }

        return $vec;
    }

    private function cosineSimilarity(array $vecA, array $vecB): float
    {
        if (empty($vecA) || empty($vecB)) {
            return 0.0;
        }

        $dot = 0.0;
        foreach ($vecA as $term => $valA) {
            if (isset($vecB[$term])) {
                $dot += $valA * $vecB[$term];
            }
        }

        return max(0.0, min(1.0, $dot));
    }
}
