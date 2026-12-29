<?php

namespace App\Http\Controllers\AQR;

use App\Models\User;
use App\Models\Tiket;
use App\Models\TiketEscalation;
use App\Support\AqrTicketVisibility;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;

class AQRController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $isAdmin = AqrTicketVisibility::isFullAccess($user);

        $allowedSumber = ['semua', 'Warga Sekolah', 'Masyarakat Umum'];
        $sumberInput = (string) $request->query('sumber', 'semua');
        $sumber = ($isAdmin && in_array($sumberInput, $allowedSumber, true)) ? $sumberInput : 'semua';

        $allowedPeriode = ['all', '4_weeks', 'month', 'year'];
        $periodeInput = (string) $request->query('periode', 'all');
        $periode = in_array($periodeInput, $allowedPeriode, true) ? $periodeInput : 'all';

        // Bangun base query sesuai akses RBAC & departemen agar KPI, daftar tiket, dan seluruh chart sinkron
        $baseQuery = AqrTicketVisibility::apply(Tiket::query(), $user, humasPublicOnly: true);

        if ($isAdmin && $sumber !== 'semua') {
            $baseQuery->where('pengirim', $sumber);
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

        $statusCounts = (clone $baseQuery)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $tiketNew = (int) ($statusCounts['New'] ?? 0);
        $tiketProses = (int) ($statusCounts['Proses'] ?? 0);
        $tiketClosed = (int) ($statusCounts['Selesai'] ?? 0);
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
        $ticketRows = (clone $baseQuery)
            ->toBase()
            ->select(['lokasi_kendala', 'created_at'])
            ->orderBy('created_at')
            ->get();

        $countsByLocationWeek = [];
        $seenWeeks = [];
        $locations = [];

        foreach ($ticketRows as $row) {
            $week = \Carbon\Carbon::parse($row->created_at)->weekOfYear;
            $locationKey = $row->lokasi_kendala ?? '';

            $seenWeeks[$week] = true;
            if (! array_key_exists($locationKey, $locations)) {
                $locations[$locationKey] = $row->lokasi_kendala;
            }
            $countsByLocationWeek[$locationKey][$week] = ($countsByLocationWeek[$locationKey][$week] ?? 0) + 1;
        }

        if ($periode === '4_weeks') {
            $anchor = \Carbon\Carbon::now();
            $weekLabels = [];
            for ($i = 3; $i >= 0; $i--) {
                $weekLabels[] = (clone $anchor)->subWeeks($i)->weekOfYear;
            }
            $weekLabels = array_values(array_unique($weekLabels));
        } elseif ($seenWeeks !== []) {
            $weekLabels = array_slice(array_keys($seenWeeks), -8);
        } else {
            $now = \Carbon\Carbon::now();
            $weekLabels = [];
            for ($i = 3; $i >= 0; $i--) {
                $weekLabels[] = (clone $now)->subWeeks($i)->weekOfYear;
            }
        }

        $barChartData = [];
        foreach ($locations as $locationKey => $locationLabel) {
            $data = [];
            foreach ($weekLabels as $week) {
                $data[] = $countsByLocationWeek[$locationKey][$week] ?? 0;
            }
            $barChartData[] = [
                'name' => $locationLabel ?: 'Tidak Diketahui',
                'data' => $data,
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

        $escalatedPendingCount = TiketEscalation::whereIn('status', TiketEscalation::ACTIVE_STATUSES)->count();

        return \Inertia\Inertia::render('AQR/dashboard-aqr', [
            'stats' => [
                'new' => $tiketNew,
                'proses' => $tiketProses,
                'closed' => $tiketClosed,
                'total' => $totalTiket,
                'escalated_bps' => $escalatedPendingCount,
            ],
            'latestTiket' => $latestTiket,
            'latestProses' => $latestProses,
            'latestSelesai' => $latestSelesai,
            'pieChartData' => $pieChartData,
            'barChartData' => $barChartData,
            'weekLabels' => $weekLabels,
            'lokasiChartData' => $lokasiChartData,
            'typePengirimChart' => $typePengirimChart,
            'listPsikolog' => User::select(['id', 'name', 'unit', 'jabatan', 'departemen'])
                ->whereHas('roles', function ($q) {
                    $q->whereIn('name', ['psikolog', 'kepala-psikolog']);
                })->get(),
            'userRoles' => $user->getRoleNames(),
            'isAdmin' => $isAdmin,
            'canSeeNewTickets' => $user->hasAnyRole([
                'super-admin',
                'admin',
                'direktur',
                'kepala-tata-usaha',
                'kepala-psikolog',
                'psikolog',
                'humas',
                'kepala-sekolah',
            ]) || $user->isKadeptGa(),
            'filters' => [
                'sumber' => $sumber,
                'periode' => $periode,
            ],
        ]);
    }

    private function resolveJenjangGroup(string $jenjang): array
    {
        $normalized = strtoupper(trim($jenjang));
        if (in_array($normalized, ['KB', 'TK', 'KB-TK'], true)) {
            return ['KB', 'TK', 'KB-TK'];
        }

        return [$jenjang];
    }
}
