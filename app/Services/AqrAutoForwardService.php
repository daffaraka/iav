<?php

namespace App\Services;

use App\Models\AqrDelegationConfig;
use App\Models\AqrDelegationRule;
use App\Models\ProgresTiket;
use App\Models\Tiket;
use App\Models\TiketWatcher;
use App\Models\User;
use App\Notifications\TiketNotification;
use Illuminate\Support\Facades\Schema;

class AqrAutoForwardService
{
    public function __construct(
        private readonly NotificationDispatcher $dispatcher
    ) {}

    /**
     * Menerapkan aturan Switcher Auto-Forward / Auto-CC Kepala Sekolah untuk tiket baru.
     * Status tiket dipertahankan 'New' sampai bawahan membuka/menanggapi pertama kali.
     */
    public function applyForNewTicket(Tiket $tiket): array
    {
        if (
            !Schema::hasTable('aqr_delegation_configs')
            || !Schema::hasTable('aqr_delegation_rules')
            || !Schema::hasTable('tiket_watchers')
        ) {
            return ['applied' => false, 'reason' => 'tables_missing'];
        }

        if (!$tiket->option_id) {
            return ['applied' => false, 'reason' => 'no_option'];
        }

        $kepsek = $this->resolvePrincipalForTicket($tiket);
        if (!$kepsek) {
            return ['applied' => false, 'reason' => 'no_principal'];
        }

        $config = AqrDelegationConfig::where('user_id', $kepsek->id)->first();
        if (!$config || !$config->isEffectivelyActive()) {
            return ['applied' => false, 'reason' => 'inactive'];
        }

        $rule = AqrDelegationRule::where('user_id', $kepsek->id)
            ->where('aqr_option_id', $tiket->option_id)
            ->first();

        if (!$rule || $rule->routing_mode === AqrDelegationRule::MODE_MANUAL) {
            return ['applied' => false, 'reason' => 'manual'];
        }

        $targetPic = $rule->target_pic_id ? User::find($rule->target_pic_id) : null;
        if (!$targetPic) {
            ProgresTiket::create([
                'tiket_id' => $tiket->id,
                'penanganan' => 'Fallback otomatis: PIC target delegasi tidak ditemukan. Tiket dikembalikan ke inbox Kepala Sekolah.',
                'status' => $tiket->status ?: 'New',
            ]);

            return ['applied' => false, 'fallback' => true, 'reason' => 'target_missing'];
        }

        $noteSuffix = $rule->catatan_disposisi ? '. Catatan: ' . $rule->catatan_disposisi : '';

        if ($rule->routing_mode === AqrDelegationRule::MODE_AUTO_FORWARD) {
            $tiket->update([
                'pic_id' => $targetPic->id,
                'admin_humas_id' => $tiket->admin_humas_id ?: $kepsek->id,
                'departemen' => $targetPic->departemen ?: $targetPic->jabatan,
                'is_auto_forwarded' => true,
                'auto_forwarded_by' => $kepsek->id,
                'status' => 'New',
            ]);

            TiketWatcher::updateOrCreate(
                ['tiket_id' => $tiket->id, 'user_id' => $kepsek->id],
                ['watch_role' => TiketWatcher::ROLE_SUPERVISOR]
            );

            ProgresTiket::create([
                'tiket_id' => $tiket->id,
                'penanganan' => "Auto-Forward oleh aturan delegasi Kepala Sekolah ({$kepsek->name}) ke {$targetPic->name}{$noteSuffix}",
                'status' => 'New',
            ]);

            $this->dispatcher->sendToUser(
                $targetPic,
                new TiketNotification(
                    $tiket,
                    "Tiket diteruskan otomatis (Auto-Forward) dari {$kepsek->name}: {$tiket->judul_kendala}",
                    'disposisi'
                ),
                $kepsek->id
            );

            return [
                'applied' => true,
                'mode' => AqrDelegationRule::MODE_AUTO_FORWARD,
                'kepsek_id' => $kepsek->id,
                'target_pic_id' => $targetPic->id,
            ];
        }

        if ($rule->routing_mode === AqrDelegationRule::MODE_AUTO_CC) {
            TiketWatcher::updateOrCreate(
                ['tiket_id' => $tiket->id, 'user_id' => $kepsek->id],
                ['watch_role' => TiketWatcher::ROLE_SUPERVISOR]
            );

            TiketWatcher::updateOrCreate(
                ['tiket_id' => $tiket->id, 'user_id' => $targetPic->id],
                ['watch_role' => TiketWatcher::ROLE_CC]
            );

            ProgresTiket::create([
                'tiket_id' => $tiket->id,
                'penanganan' => "Auto-CC oleh aturan delegasi Kepala Sekolah ({$kepsek->name}) ke {$targetPic->name}{$noteSuffix}",
                'status' => 'New',
            ]);

            $this->dispatcher->sendToUser(
                $targetPic,
                new TiketNotification(
                    $tiket,
                    "Anda di-CC otomatis oleh {$kepsek->name} pada tiket: {$tiket->judul_kendala}",
                    'disposisi'
                ),
                $kepsek->id
            );

            return [
                'applied' => true,
                'mode' => AqrDelegationRule::MODE_AUTO_CC,
                'kepsek_id' => $kepsek->id,
                'target_pic_id' => $targetPic->id,
            ];
        }

        return ['applied' => false, 'reason' => 'unsupported_mode'];
    }

    /**
     * Mengirim notifikasi ke Kepala Sekolah / Watcher saat tiket mulai diproses atau selesai.
     */
    public function notifyWatchersOnLifecycle(Tiket $tiket, string $event, string $message, ?int $actorId = null): void
    {
        if (!Schema::hasTable('tiket_watchers')) {
            return;
        }

        $watchers = TiketWatcher::with('user')
            ->where('tiket_id', $tiket->id)
            ->get();

        if ($watchers->isEmpty()) {
            return;
        }

        $configs = Schema::hasTable('aqr_delegation_configs')
            ? AqrDelegationConfig::whereIn('user_id', $watchers->pluck('user_id'))->get()->keyBy('user_id')
            : collect();

        $recipients = $watchers->filter(function (TiketWatcher $watcher) use ($event, $configs) {
            if (!$watcher->user) {
                return false;
            }

            $config = $configs->get($watcher->user_id);
            if (!$config) {
                return true;
            }

            return match ($event) {
                'proses', 'respon' => (bool) $config->notify_on_proses,
                'selesai' => (bool) $config->notify_on_selesai,
                default => true,
            };
        })->pluck('user');

        if ($recipients->isEmpty()) {
            return;
        }

        $this->dispatcher->sendToUsers(
            $recipients,
            new TiketNotification($tiket, $message, $event),
            $actorId
        );
    }

    private function resolvePrincipalForTicket(Tiket $tiket): ?User
    {
        $option = $tiket->relationLoaded('option') ? $tiket->option : $tiket->option()->first();
        $isKepsekOption = $option && $option->kategori_pic === 'Kepala Sekolah';

        if ($tiket->admin_humas_id) {
            $firstPic = User::find($tiket->admin_humas_id);
            if ($firstPic && $firstPic->hasRole('kepala-sekolah')) {
                return $firstPic;
            }
        }

        if (!$isKepsekOption) {
            return null;
        }

        $unit = $tiket->lokasi_sekolah;
        $jenjang = $tiket->jenjang;

        if (empty($unit) && !empty($tiket->lokasi_kendala)) {
            $parts = explode(' ', trim($tiket->lokasi_kendala));
            $unit = end($parts);
            if (count($parts) > 1 && in_array(strtoupper($parts[0]), ['KB', 'TK', 'SD', 'SMP', 'SMA'], true)) {
                $jenjang = strtoupper($parts[0]);
            }
        }

        $query = User::role('kepala-sekolah');
        if (!empty($unit)) {
            $query->where('unit', $unit);
        }

        if (!empty($jenjang)) {
            $exact = (clone $query)->where('jenjang', $jenjang)->first();
            if ($exact) {
                return $exact;
            }
        }

        return $query->first();
    }
}
