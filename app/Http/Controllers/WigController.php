<?php

namespace App\Http\Controllers;

use App\Models\Departement;
use App\Models\Sekolah;
use App\Models\User;
use App\Models\Wig;
use App\Models\WigHistory;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class WigController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('Wig/WigIndex', [
            'departements' => fn() => Departement::orderBy('nama_dept')->get(['id', 'nama_dept']),
            'wigs' => function () use ($request) {
                $wigsQuery = Wig::withCount('lead_measures')
                    ->with(['deptartement', 'user', 'wig_progresses', 'wig_histories'])
                    ->latest();

                if ($request->filled('departement_id')) {
                    $wigsQuery->where('departement_id', $request->departement_id);
                }

                $wigs = $wigsQuery->get();

                // Hitung total progres per WIG (dari wig_histories atau wig_progresses)
                $wigs->each(function ($w) {
                    $realisasiSum = (float) $w->wig_histories->sum('realisasi');
                    $progressSum = (float) $w->wig_progresses->sum('progress_wig');
                    $w->total_progress = $realisasiSum > 0 ? $realisasiSum : $progressSum;
                });

                return $wigs;
            },
            'totalWigs' => fn() => Wig::count(),
            'activeWigs' => fn() => Wig::where('status_wig', '1')->count(),
            'averageProgress' => function () {
                $allWigs = Wig::with(['wig_progresses', 'wig_histories'])->get();
                $totalWigs = $allWigs->count();
                $totalProgress = 0;
                foreach ($allWigs as $w) {
                    $realisasiSum = (float) $w->wig_histories->sum('realisasi');
                    $progressSum = (float) $w->wig_progresses->sum('progress_wig');
                    $totalProgress += ($realisasiSum > 0 ? $realisasiSum : $progressSum);
                }
                return $totalWigs > 0 ? round($totalProgress / $totalWigs, 2) : 0;
            },
            'filters' => fn() => $request->only('departement_id')
        ]);
    }

    public function create()
    {
        $departements = Departement::all();
        $users = User::all();

        return Inertia::render('Wig/WigCreate', [
            'departements' => $departements,
            'users' => $users
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'judul_wig' => 'required|unique:wigs,judul_wig',
            'deskripsi_wig' => 'required',
            'tanggal_mulai_wig' => 'required|date',
            'tanggal_berakhir_wig' => 'required|date',
            'departement_id' => 'required|exists:departements,id',
            'bobot_kpi' => 'nullable|numeric|min:0|max:100',
            'status_wig' => 'nullable'
        ]);

        $validated['user_id'] = Auth::id();
        $validated['unit_wig'] = '%';
        $validated['from_x'] = 0;
        $validated['to_y'] = 100;
        $validated['bobot_kpi'] = $validated['bobot_kpi'] ?? 100;

        if (!empty($validated['status_wig'])) {
            $val = (string) $validated['status_wig'];
            if ($val === 'Aktif' || $val === '1') $validated['status_wig'] = '1';
            elseif ($val === 'Selesai' || $val === '2') $validated['status_wig'] = '2';
            elseif ($val === 'Tidak Aktif' || $val === '3' || $val === '0') $validated['status_wig'] = '3';
        } else {
            $validated['status_wig'] = '1';
        }

        Wig::create($validated);

        return redirect()->route('wig.index')->with('success', 'WIG berhasil ditambahkan');
    }

    public function historyIndex(\Illuminate\Http\Request $request, Wig $wig)
    {
        $query = $wig->wig_histories()->with('user')->orderBy('tanggal', 'desc');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where('riwayat_wig', 'like', "%{$search}%")
                ->orWhereHas('user', function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%");
                });
        }

        $histories = $query->paginate(10)->withQueryString();

        return Inertia::render('Wig/WigHistoriesAll', [
            'wig' => fn() => $wig,
            'histories' => fn() => $histories,
            'filters' => fn() => $request->only('search')
        ]);
    }

    public function storeHistory(\Illuminate\Http\Request $request, Wig $wig)
    {
        $request->validate([
            'riwayat_wig' => 'required|string',
            'realisasi' => 'required|numeric',
            'tanggal' => 'required|date',
            'lampiran' => 'nullable|file|max:5120'
        ]);

        $data = $request->only(['riwayat_wig', 'realisasi', 'tanggal']);
        $data['user_id'] = auth()->id();

        if ($request->hasFile('lampiran')) {
            $data['lampiran'] = $request->file('lampiran')->store('lampiran_wig', 'public');
        }

        $wig->wig_histories()->create($data);

        return redirect()->back()->with('success', 'Riwayat berhasil ditambahkan.');
    }

    public function show(Wig $wig)
    {
        return Inertia::render('Wig/WigShow', [
            'wig' => fn() => $wig->load([
                'lead_measures',
                'deptartement',
                'user',
                'wig_progresses'
            ]),
            'boards' => fn() => $wig->lead_measures,
            'score' => fn() => (float) $wig->wig_histories()->sum('realisasi'),
            'data_lm' => fn() => DB::table('task_processes')
                ->select(
                    'id',
                    'lead_measure_id',
                    DB::raw("DATE_FORMAT(tanggal_realisasi, '%M') as bulan"),
                    'nama_tugas',
                    'deskripsi',
                    'jumlah_realisasi',
                    'dokumen',
                    'tanggal_realisasi',
                    'status_tugas'
                )
                ->whereIn('lead_measure_id', $wig->lead_measures->pluck('id'))
                ->orderBy(DB::raw("MONTH(tanggal_realisasi)"))
                ->get()
                ->groupBy(['lead_measure_id', 'bulan']),
            'progressTerbaru' => fn() => $wig->wig_histories()
                ->orderBy('tanggal', 'desc')
                ->orderBy('created_at', 'desc')
                ->take(5)
                ->get(),
            'chartWig' => fn() => $this->calculateChartWig($wig),
            'departement' => fn() => $wig->deptartement
        ]);
    }

    public function edit(Wig $wig)
    {
        $departements = Departement::all();
        $users = User::all();

        return Inertia::render('Wig/WigEdit', [
            'wig' => $wig,
            'departements' => $departements,
            'users' => $users
        ]);
    }

    public function update(Request $request, Wig $wig)
    {
        $validated = $request->validate([
            'judul_wig' => 'required|unique:wigs,judul_wig,' . $wig->id,
            'deskripsi_wig' => 'required',
            'tanggal_mulai_wig' => 'required|date',
            'tanggal_berakhir_wig' => 'required|date',
            'departement_id' => 'required|exists:departements,id',
            'bobot_kpi' => 'nullable|numeric|min:0|max:100',
            'status_wig' => 'nullable'
        ]);

        if (isset($validated['status_wig'])) {
            $val = (string) $validated['status_wig'];
            if ($val === 'Aktif' || $val === '1') $validated['status_wig'] = '1';
            elseif ($val === 'Selesai' || $val === '2') $validated['status_wig'] = '2';
            elseif ($val === 'Tidak Aktif' || $val === '3' || $val === '0') $validated['status_wig'] = '3';
        }

        $wig->update($validated);

        return redirect()->route('wig.index')->with('success', 'WIG berhasil diupdate');
    }

    public function destroy(Wig $wig)
    {
        $wig->delete();
        return redirect()->route('wig.index')->with('success', 'WIG berhasil dihapus');
    }

    public function storeByDept(Request $request)
    {
        // Keep this method as it might be used by DepartementController
        $request->validate([
            'nama_wig' => 'required|string|max:255',
            'deskripsi_wig' => 'required|string',
            'tanggal_mulai_wig' => 'required|date',
            'tanggal_berakhir_wig' => 'required|date|after:tanggal_mulai_wig',
            'from_x' => 'required|numeric',
            'to_y' => 'required|numeric',
            'satuan' => 'required|in:%,Angka'
        ]);

        try {
            $wig = Wig::create([
                'judul_wig' => $request->nama_wig,
                'deskripsi_wig' => $request->deskripsi_wig,
                'tanggal_mulai_wig' => $request->tanggal_mulai_wig,
                'tanggal_berakhir_wig' => $request->tanggal_berakhir_wig,
                'from_x' => $request->from_x,
                'to_y' => $request->to_y,
                'unit_wig' => $request->satuan,
                'status_wig' => 1,
                'departement_id' => $request->departement_id,
                'user_id' => Auth::id() ?? 1
            ]);
            return response()->json(['status' => 'success', 'data' => $wig], 201);
        } catch (Exception $e) {
            return response()->json(['status' => 'error'], 500);
        }
    }

    public function editByDept(Departement $departement, Wig $wig)
    {
        return Inertia::render('Wig/WigEdit', [
            'wig' => $wig,
            'dept' => $departement
        ]);
    }

    public function wigChart($id)
    {
        $wig = Wig::findOrFail($id);
        return response()->json(['chartWig' => $this->calculateChartWig($wig)]);
    }

    private function calculateChartWig(Wig $wig): array
    {
        $histories = $wig->wig_histories()->orderBy('tanggal')->get();
        $monthlySums = [];
        foreach ($histories as $h) {
            $month = (int) \Carbon\Carbon::parse($h->tanggal)->format('n');
            if (!isset($monthlySums[$month])) $monthlySums[$month] = 0;
            $monthlySums[$month] += (float) $h->realisasi;
        }

        $chartWig = [];
        $runningTotal = 0;
        $maxMonth = !empty($monthlySums) ? max(array_keys($monthlySums)) : (int) date('n');

        for ($m = 1; $m <= $maxMonth; $m++) {
            $sumThisMonth = $monthlySums[$m] ?? 0;
            $runningTotal += $sumThisMonth;
            $chartWig[] = [
                'bulan' => \Illuminate\Support\Carbon::create()->month($m)->locale('id')->translatedFormat('F'),
                'progress' => (float) $runningTotal,
                'realisasi_bulanan' => (float) $sumThisMonth,
            ];
        }

        return $chartWig;
    }


    public function showHistory(Wig $wig, WigHistory $history)
    {
        abort_if($history->wig_id !== $wig->id, 404);

        return Inertia::render('WigHistories/WigHistoriesShow', [
            'wig' => $wig,
            'history' => $history->load('user'),
        ]);
    }

    public function updateHistory(Request $request, Wig $wig, WigHistory $history)
    {
        abort_if($history->wig_id !== $wig->id, 404);

        $request->validate([
            'riwayat_wig' => 'required|string',
            'realisasi' => 'required|numeric',
            'tanggal' => 'required|date',
            'lampiran' => 'nullable|file|max:5120'
        ]);

        $data = $request->only(['riwayat_wig', 'realisasi', 'tanggal']);
        $data['user_id'] = auth()->id();

        if ($request->hasFile('lampiran')) {
            $data['lampiran'] = $request->file('lampiran')->store('lampiran_wig', 'public');
        }

        $history->update($data);

        return redirect()->back()->with('success', 'Riwayat berhasil diperbarui');
    }

    public function destroyHistory(Wig $wig, WigHistory $history)
    {
        abort_if($history->wig_id !== $wig->id, 404);
        $history->delete();
        return redirect()->back()->with('success', 'Riwayat berhasil dihapus');
    }
}
