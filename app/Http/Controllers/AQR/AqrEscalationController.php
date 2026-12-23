<?php

namespace App\Http\Controllers\AQR;

use App\Http\Controllers\Controller;
use App\Models\Tiket;
use App\Models\TiketEscalation;
use App\Services\AqrEscalationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AqrEscalationController extends Controller
{
    public function __construct(
        private readonly AqrEscalationService $escalationService
    ) {}

    public function index(Request $request): Response
    {
        $user = Auth::user();
        abort_unless($this->canReviewEscalation($user), 403);

        $statusFilter = (string) $request->query('status', 'all');
        $allowedStatuses = [
            'all',
            TiketEscalation::STATUS_PENDING_REVIEW,
            TiketEscalation::STATUS_ACCEPTED,
            TiketEscalation::STATUS_RETURNED,
            TiketEscalation::STATUS_RESOLVED,
        ];

        if (!in_array($statusFilter, $allowedStatuses, true)) {
            $statusFilter = 'all';
        }

        $query = TiketEscalation::with([
            'tiket:id,no_tiket,judul_kendala,lokasi_sekolah,jenjang,status,pengirim,option_id,created_at',
            'tiket.option:id,nama_option,kategori_pic',
            'escalatedBy:id,name,unit,jenjang,jabatan',
            'handledBy:id,name,unit,jabatan',
        ])->latest('id');

        if ($statusFilter !== 'all') {
            $query->where('status', $statusFilter);
        }

        $counts = [
            'all' => TiketEscalation::count(),
            'pending_review' => TiketEscalation::where('status', TiketEscalation::STATUS_PENDING_REVIEW)->count(),
            'accepted' => TiketEscalation::where('status', TiketEscalation::STATUS_ACCEPTED)->count(),
            'returned' => TiketEscalation::where('status', TiketEscalation::STATUS_RETURNED)->count(),
            'resolved' => TiketEscalation::where('status', TiketEscalation::STATUS_RESOLVED)->count(),
        ];

        return Inertia::render('AQR/Escalation/AqrEscalationIndex', [
            'escalations' => $query->get(),
            'counts' => $counts,
            'activeStatus' => $statusFilter,
            'reasonOptions' => TiketEscalation::REASON_OPTIONS,
        ]);
    }

    public function store(Request $request, Tiket $tiket): RedirectResponse
    {
        $user = Auth::user();
        abort_unless($this->canEscalate($user), 403);

        $validated = $request->validate([
            'reason_code' => ['required', 'string', Rule::in(array_keys(TiketEscalation::REASON_OPTIONS))],
            'reason_detail' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $this->escalationService->submit(
            $tiket,
            $user,
            $validated['reason_code'],
            $validated['reason_detail']
        );

        return redirect()->back()->with('success', 'Tiket berhasil dieskalasi ke tim BPS.');
    }

    public function accept(Request $request, TiketEscalation $escalation): RedirectResponse
    {
        $user = Auth::user();
        abort_unless($this->canReviewEscalation($user), 403);

        $validated = $request->validate([
            'bps_response_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->escalationService->accept(
            $escalation,
            $user,
            $validated['bps_response_note'] ?? null
        );

        return redirect()->back()->with('success', 'Eskalasi diterima. Anda kini menjadi PIC penanganan tiket ini.');
    }

    public function returnToUnit(Request $request, TiketEscalation $escalation): RedirectResponse
    {
        $user = Auth::user();
        abort_unless($this->canReviewEscalation($user), 403);

        $validated = $request->validate([
            'bps_response_note' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $this->escalationService->returnToUnit(
            $escalation,
            $user,
            $validated['bps_response_note']
        );

        return redirect()->back()->with('success', 'Eskalasi dikembalikan ke unit sekolah.');
    }

    public function resolve(Request $request, TiketEscalation $escalation): RedirectResponse
    {
        $user = Auth::user();
        abort_unless($this->canReviewEscalation($user), 403);

        $validated = $request->validate([
            'bps_response_note' => ['required', 'string', 'min:5', 'max:1500'],
        ]);

        $this->escalationService->resolve(
            $escalation,
            $user,
            $validated['bps_response_note']
        );

        return redirect()->back()->with('success', 'Penanganan eskalasi BPS ditandai selesai.');
    }

    private function canEscalate($user): bool
    {
        if (!$user) {
            return false;
        }

        if ($user->can('aqr.escalate.bps')) {
            return true;
        }

        return $user->hasAnyRole(['super-admin', 'kepala-sekolah', 'kepala-tata-usaha', 'kepala-psikolog']);
    }

    private function canReviewEscalation($user): bool
    {
        if (!$user) {
            return false;
        }

        if ($user->can('aqr.escalation.review') || $user->hasRole('super-admin')) {
            return true;
        }

        return in_array($user->email, AqrEscalationService::DEFAULT_BPS_EMAILS, true);
    }
}
