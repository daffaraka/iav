<?php

namespace App\Services;

use App\Models\ProgresTiket;
use App\Models\Tiket;
use App\Models\TiketEscalation;
use App\Models\TiketWatcher;
use App\Models\User;
use App\Notifications\TiketNotification;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AqrEscalationService
{
    public const DEFAULT_BPS_EMAILS = [
        'admin@gmail.com',
        'daffa.mahendra@sekolah-avicenna.sch.id',
        'tommy.hendrawan@sekolah-avicenna.sch.id',
        'imam.sukendro@sekolah-avicenna.sch.id',
    ];

    public function __construct(
        private readonly NotificationDispatcher $dispatcher
    ) {}

    /**
     * Mengajukan eskalasi manual dari unit sekolah ke tim BPS.
     */
    public function submit(Tiket $tiket, User $actor, string $reasonCode, string $reasonDetail): TiketEscalation
    {
        if ($tiket->status === 'Selesai') {
            throw ValidationException::withMessages([
                'escalation' => 'Tiket yang sudah selesai tidak dapat dieskalasi ke BPS.',
            ]);
        }

        $hasActive = $tiket->escalations()
            ->whereIn('status', TiketEscalation::ACTIVE_STATUSES)
            ->exists();

        if ($hasActive) {
            throw ValidationException::withMessages([
                'escalation' => 'Tiket ini sedang dalam proses eskalasi aktif di BPS.',
            ]);
        }

        $reasonLabel = TiketEscalation::REASON_OPTIONS[$reasonCode] ?? $reasonCode;

        $escalation = DB::transaction(function () use ($tiket, $actor, $reasonCode, $reasonDetail, $reasonLabel) {
            $record = TiketEscalation::create([
                'tiket_id' => $tiket->id,
                'escalated_by' => $actor->id,
                'reason_code' => $reasonCode,
                'reason_detail' => $reasonDetail,
                'status' => TiketEscalation::STATUS_PENDING_REVIEW,
            ]);

            $tiket->update([
                'is_escalated_bps' => true,
                'escalation_status' => TiketEscalation::STATUS_PENDING_REVIEW,
            ]);

            TiketWatcher::updateOrCreate(
                ['tiket_id' => $tiket->id, 'user_id' => $actor->id],
                ['watch_role' => TiketWatcher::ROLE_SUPERVISOR]
            );

            ProgresTiket::create([
                'tiket_id' => $tiket->id,
                'penanganan' => "Eskalasi ke BPS diajukan oleh {$actor->name} ({$reasonLabel}). Detail: {$reasonDetail}",
                'status' => $tiket->status ?: 'Proses',
                'direspon_at' => now(),
            ]);

            return $record;
        });

        $recipients = $this->resolveBpsRecipients();
        if ($recipients->isNotEmpty()) {
            $this->dispatcher->sendToUsers(
                $recipients,
                new TiketNotification(
                    $tiket,
                    "Eskalasi ke BPS dari {$actor->name} ({$reasonLabel}): {$tiket->judul_kendala}",
                    'disposisi'
                ),
                $actor->id
            );
        }

        return $escalation;
    }

    /**
     * Tim BPS menerima eskalasi dan mengambil alih penanganan tiket.
     */
    public function accept(TiketEscalation $escalation, User $bpsUser, ?string $note = null): TiketEscalation
    {
        if ($escalation->status !== TiketEscalation::STATUS_PENDING_REVIEW) {
            throw ValidationException::withMessages([
                'escalation' => 'Hanya eskalasi berstatus menunggu tinjauan yang dapat diterima.',
            ]);
        }

        $tiket = $escalation->tiket;
        $cleanNote = trim((string) $note);

        DB::transaction(function () use ($escalation, $tiket, $bpsUser, $cleanNote) {
            $escalation->update([
                'status' => TiketEscalation::STATUS_ACCEPTED,
                'handled_by' => $bpsUser->id,
                'bps_response_note' => $cleanNote !== '' ? $cleanNote : $escalation->bps_response_note,
                'accepted_at' => now(),
            ]);

            $tiket->update([
                'escalation_status' => TiketEscalation::STATUS_ACCEPTED,
                'pic_id' => $bpsUser->id,
                'departemen' => 'BPS',
                'status' => $tiket->status === 'New' ? 'Proses' : $tiket->status,
                'waktu_proses' => $tiket->waktu_proses ?? now(),
            ]);

            $suffix = $cleanNote !== '' ? ". Catatan: {$cleanNote}" : '';
            ProgresTiket::create([
                'tiket_id' => $tiket->id,
                'penanganan' => "Eskalasi BPS diterima oleh {$bpsUser->name}{$suffix}",
                'status' => $tiket->status,
                'direspon_at' => now(),
            ]);
        });

        $this->notifyOriginAndWatchers(
            $tiket,
            $escalation,
            "Eskalasi tiket {$tiket->no_tiket} diterima oleh tim BPS ({$bpsUser->name}).",
            'proses',
            $bpsUser->id
        );

        return $escalation->fresh(['escalatedBy', 'handledBy']);
    }

    /**
     * Tim BPS mengembalikan eskalasi ke unit asal dengan catatan arahan.
     */
    public function returnToUnit(TiketEscalation $escalation, User $bpsUser, string $note): TiketEscalation
    {
        if (!in_array($escalation->status, TiketEscalation::ACTIVE_STATUSES, true)) {
            throw ValidationException::withMessages([
                'escalation' => 'Eskalasi ini tidak lagi berada dalam status aktif.',
            ]);
        }

        $tiket = $escalation->tiket;
        $originUser = $escalation->escalatedBy;

        DB::transaction(function () use ($escalation, $tiket, $bpsUser, $originUser, $note) {
            $escalation->update([
                'status' => TiketEscalation::STATUS_RETURNED,
                'handled_by' => $bpsUser->id,
                'bps_response_note' => $note,
                'returned_at' => now(),
            ]);

            $tiket->update([
                'escalation_status' => TiketEscalation::STATUS_RETURNED,
                'pic_id' => $originUser?->id ?? $tiket->pic_id,
                'departemen' => $originUser?->departemen ?: ($originUser?->jabatan ?: $tiket->departemen),
            ]);

            ProgresTiket::create([
                'tiket_id' => $tiket->id,
                'penanganan' => "Eskalasi dikembalikan ke unit oleh {$bpsUser->name}. Arahan: {$note}",
                'status' => $tiket->status,
                'direspon_at' => now(),
            ]);
        });

        $this->notifyOriginAndWatchers(
            $tiket,
            $escalation,
            "Eskalasi tiket {$tiket->no_tiket} dikembalikan ke unit oleh {$bpsUser->name}: {$note}",
            'respon',
            $bpsUser->id
        );

        return $escalation->fresh(['escalatedBy', 'handledBy']);
    }

    /**
     * Tim BPS menyatakan penanganan eskalasi selesai dan siap ditutup oleh unit/BPS.
     */
    public function resolve(TiketEscalation $escalation, User $bpsUser, string $note): TiketEscalation
    {
        if (!in_array($escalation->status, TiketEscalation::ACTIVE_STATUSES, true)) {
            throw ValidationException::withMessages([
                'escalation' => 'Hanya eskalasi aktif yang dapat diselesaikan.',
            ]);
        }

        $tiket = $escalation->tiket;

        DB::transaction(function () use ($escalation, $tiket, $bpsUser, $note) {
            $escalation->update([
                'status' => TiketEscalation::STATUS_RESOLVED,
                'handled_by' => $bpsUser->id,
                'bps_response_note' => $note,
                'accepted_at' => $escalation->accepted_at ?? now(),
                'resolved_at' => now(),
            ]);

            $tiket->update([
                'escalation_status' => TiketEscalation::STATUS_RESOLVED,
                'status' => $tiket->status === 'New' ? 'Proses' : $tiket->status,
                'waktu_proses' => $tiket->waktu_proses ?? now(),
            ]);

            ProgresTiket::create([
                'tiket_id' => $tiket->id,
                'penanganan' => "Penanganan eskalasi BPS diselesaikan oleh {$bpsUser->name}. Hasil: {$note}",
                'status' => $tiket->status,
                'direspon_at' => now(),
            ]);
        });

        $this->notifyOriginAndWatchers(
            $tiket,
            $escalation,
            "Penanganan eskalasi BPS untuk tiket {$tiket->no_tiket} selesai: {$note}",
            'respon',
            $bpsUser->id
        );

        return $escalation->fresh(['escalatedBy', 'handledBy']);
    }

    /**
     * Menentukan penerima notifikasi eskalasi BPS berbasis permission Spatie + fallback daftar default.
     *
     * @return Collection<int, User>
     */
    public function resolveBpsRecipients(): Collection
    {
        $recipients = collect();

        try {
            $recipients = User::permission('aqr.escalation.review')->get();
        } catch (\Throwable $e) {
            // Abaikan jika permission belum tersinkron pada environment awal
        }

        $defaultUsers = User::whereIn('email', self::DEFAULT_BPS_EMAILS)->get();

        return $recipients->merge($defaultUsers)->filter()->unique('id')->values();
    }

    private function notifyOriginAndWatchers(
        Tiket $tiket,
        TiketEscalation $escalation,
        string $message,
        string $tipe,
        int $actorId
    ): void {
        $watchers = TiketWatcher::with('user')
            ->where('tiket_id', $tiket->id)
            ->get()
            ->pluck('user');

        $recipients = collect([$escalation->escalatedBy])
            ->merge($watchers)
            ->filter()
            ->unique('id')
            ->values();

        if ($recipients->isNotEmpty()) {
            $this->dispatcher->sendToUsers(
                $recipients,
                new TiketNotification($tiket, $message, $tipe),
                $actorId
            );
        }
    }
}
