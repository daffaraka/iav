<?php

namespace App\Http\Controllers\AQR;

use App\Models\User;
use App\Models\Tiket;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;

class AQRController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $unit = $user->unit;
        $jenjang = $user->jenjang;
        $isAdmin = $user->hasRole(['super-admin', 'admin']);

        $allowedSumber = ['semua', 'Warga Sekolah', 'Masyarakat Umum'];
        $sumberInput = (string) $request->query('sumber', 'semua');
        $sumber = ($isAdmin && in_array($sumberInput, $allowedSumber, true)) ? $sumberInput : 'semua';

        $allowedPeriode = ['all', '4_weeks', 'month', 'year'];
        $periodeInput = (string) $request->query('periode', 'all');
        $periode = in_array($periodeInput, $allowedPeriode, true) ? $periodeInput : 'all';

        // Bangun base query sesuai akses role agar KPI, daftar tiket, dan seluruh chart sinkron
        $baseQuery = Tiket::query();

        if ($user->hasAnyRole(['super-admin', 'humas'])) {
            if ($isAdmin) {
                if ($sumber !== 'semua') {
                    $baseQuery->where('pengirim', $sumber);
                }
            } else {
                $baseQuery->where('pengirim', 'Masyarakat Umum');
            }
        } elseif ($user->hasAnyRole(['kepala-tata-usaha', 'kepala-sekolah', 'kepala-psikolog', 'psikolog'])) {
            if ($user->hasRole('kepala-tata-usaha')) {
                $baseQuery->whereHas('option', function ($query) {
                    $query->where('kategori_pic', 'Kepala TU');
                })->where('lokasi_sekolah', $unit);
            } elseif ($user->hasRole('kepala-sekolah')) {
                $baseQuery->whereHas('option', function ($query) {
                    $query->where('kategori_pic', 'Kepala Sekolah');
                })->where('lokasi_sekolah', $unit);
            } elseif ($user->hasRole('kepala-psikolog') || $user->hasRole('psikolog')) {
                $baseQuery->whereHas('option', function ($query) {
                    $query->where('kategori_pic', 'Psikolog');
                });

                if ($unit !== 'BPS') {
                    $baseQuery->where('jenjang', $jenjang)->where('lokasi_sekolah', $unit);
                }
            }
        } else {
            $baseQuery->where('lokasi_sekolah', $unit)->where('pic_id', $user->id);
        }

        // Terapkan filter periode ke baseQuery agar KPI, kolom tiket, dan semua chart sebanding
        switch ($periode) {
            case '4_weeks':
                $baseQuery->where('created_at', '>=', \Carbon\Carbon::now()->subWeeks(4)->startOfDay());
                break;
            case 'month':
                $baseQuery->where('created_at', '>=', \Carbon\Carbon::now()->startOfMonth());
                break;
            case 'year':
                $baseQuery->where('created_at', '>=', \Carbon\Carbon::now()->startOfYear());
                break;
            default:
                break;
        }

        $tiketNew = (clone $baseQuery)->where('status', 'New')->count();
        $tiketProses = (clone $baseQuery)->where('status', 'Proses')->count();
        $tiketClosed = (clone $baseQuery)->where('status', 'Selesai')->count();
        $totalTiket = $tiketNew + $tiketProses + $tiketClosed;

        $latestTiket = (clone $baseQuery)->with('option')->where('status', 'New')->latest()->limit(5)->get();
        $latestProses = (clone $baseQuery)->with('option')->where('status', 'Proses')->latest()->limit(5)->get();
        $latestSelesai = (clone $baseQuery)->with('option')->where('status', 'Selesai')->latest()->limit(5)->get();

        // Chart Data
        $pieChartData = [
            ['name' => 'Baru', 'y' => $tiketNew],
            ['name' => 'Proses', 'y' => $tiketProses],
            ['name' => 'Selesai', 'y' => $tiketClosed]
        ];

        // Bar Chart Data - Weekly by Location (sinkron dengan baseQuery & filter periode)
        $tickets = (clone $baseQuery)->orderBy('created_at')->get();
        if ($periode === '4_weeks') {
            $anchor = \Carbon\Carbon::now();
            $weekLabels = [];
            for ($i = 3; $i >= 0; $i--) {
                $weekLabels[] = (clone $anchor)->subWeeks($i)->weekOfYear;
            }
            $weekLabels = array_values(array_unique($weekLabels));
        } elseif ($tickets->isNotEmpty()) {
            $weekLabels = $tickets
                ->map(fn($t) => \Carbon\Carbon::parse($t->created_at)->weekOfYear)
                ->unique()
                ->values()
                ->take(-8)
                ->values()
                ->toArray();
        } else {
            $now = \Carbon\Carbon::now();
            $weekLabels = [];
            for ($i = 3; $i >= 0; $i--) {
                $weekLabels[] = (clone $now)->subWeeks($i)->weekOfYear;
            }
        }

        $barChartData = [];
        $locations = $tickets->pluck('lokasi_kendala')->unique()->values();

        foreach ($locations as $location) {
            $data = [];
            foreach ($weekLabels as $week) {
                $count = $tickets->filter(function ($ticket) use ($location, $week) {
                    return $ticket->lokasi_kendala === $location &&
                           \Carbon\Carbon::parse($ticket->created_at)->weekOfYear === $week;
                })->count();
                $data[] = $count;
            }
            $barChartData[] = [
                'name' => $location ?: 'Tidak Diketahui',
                'data' => $data
            ];
        }

        // Grouping by lokasi_kendala (terfilter role & periode)
        $lokasiChartData = (clone $baseQuery)
            ->selectRaw('lokasi_kendala, COUNT(*) as total')
            ->groupBy('lokasi_kendala')
            ->get()
            ->map(fn($item) => ['name' => $item->lokasi_kendala ?: 'Tidak Diketahui', 'y' => (int) $item->total])
            ->toArray();

        $typePengirimChart = (clone $baseQuery)
            ->selectRaw('pengirim, COUNT(*) as total_pengirim')
            ->groupBy('pengirim')
            ->get()
            ->map(fn($item) => ['name' => $item->pengirim ?: 'Tidak Diketahui', 'y' => (int) $item->total_pengirim])
            ->toArray();

        return \Inertia\Inertia::render('AQR/dashboard-aqr', [
            'stats' => [
                'new' => $tiketNew,
                'proses' => $tiketProses,
                'closed' => $tiketClosed,
                'total' => $totalTiket,
            ],
            'latestTiket' => $latestTiket,
            'latestProses' => $latestProses,
            'latestSelesai' => $latestSelesai,
            'pieChartData' => $pieChartData,
            'barChartData' => $barChartData,
            'weekLabels' => $weekLabels,
            'lokasiChartData' => $lokasiChartData,
            'typePengirimChart' => $typePengirimChart,
            'listPsikolog' => User::whereHas('roles', function ($q) {
                $q->whereIn('name', ['psikolog', 'kepala-psikolog']);
            })->get(),
            'userRoles' => $user->getRoleNames(),
            'isAdmin' => $isAdmin,
            'filters' => [
                'sumber' => $sumber,
                'periode' => $periode,
            ],
        ]);
    }
}
