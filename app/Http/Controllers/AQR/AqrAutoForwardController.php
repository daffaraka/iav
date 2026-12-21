<?php

namespace App\Http\Controllers\AQR;

use App\Http\Controllers\Controller;
use App\Models\AqrDelegationConfig;
use App\Models\AqrDelegationRule;
use App\Models\AqrOption;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AqrAutoForwardController extends Controller
{
    public function index(Request $request)
    {
        $authUser = Auth::user();
        abort_unless($authUser->hasAnyRole(['kepala-sekolah', 'super-admin']), 403);

        $isSuperAdmin = $authUser->hasRole('super-admin');
        $kepsekList = $isSuperAdmin
            ? User::role('kepala-sekolah')->orderBy('unit')->orderBy('jenjang')->orderBy('name')
                ->get(['id', 'name', 'unit', 'jenjang', 'jabatan'])
            : collect();

        $targetKepsek = $this->resolveTargetPrincipal($request, $authUser, $kepsekList);

        $config = $targetKepsek
            ? AqrDelegationConfig::firstOrCreate(
                ['user_id' => $targetKepsek->id],
                [
                    'is_master_active' => false,
                    'notify_on_proses' => true,
                    'notify_on_selesai' => true,
                ]
            )
            : null;

        $options = AqrOption::where('kategori_pic', 'Kepala Sekolah')
            ->where('is_aktif', true)
            ->orderBy('nama_option')
            ->get(['id', 'nama_option', 'kategori_pic']);

        $existingRules = $targetKepsek
            ? AqrDelegationRule::where('user_id', $targetKepsek->id)->get()->keyBy('aqr_option_id')
            : collect();

        $rules = $options->map(function (AqrOption $option) use ($existingRules) {
            $rule = $existingRules->get($option->id);

            return [
                'aqr_option_id' => $option->id,
                'nama_option' => $option->nama_option,
                'routing_mode' => $rule?->routing_mode ?? AqrDelegationRule::MODE_MANUAL,
                'target_pic_id' => $rule?->target_pic_id ?? '',
                'catatan_disposisi' => $rule?->catatan_disposisi ?? '',
            ];
        })->values();

        $subordinates = $targetKepsek
            ? $this->getSubordinateCandidates($targetKepsek)
            : collect();

        return Inertia::render('AQR/AutoForward/AqrAutoForwardIndex', [
            'isSuperAdmin' => $isSuperAdmin,
            'kepsekList' => $kepsekList,
            'targetKepsek' => $targetKepsek?->only(['id', 'name', 'unit', 'jenjang', 'jabatan']),
            'config' => $config ? [
                'is_master_active' => (bool) $config->is_master_active,
                'is_effectively_active' => $config->isEffectivelyActive(),
                'active_from' => $config->active_from?->format('Y-m-d') ?? '',
                'active_until' => $config->active_until?->format('Y-m-d') ?? '',
                'notify_on_proses' => (bool) $config->notify_on_proses,
                'notify_on_selesai' => (bool) $config->notify_on_selesai,
            ] : null,
            'rules' => $rules,
            'subordinates' => $subordinates,
        ]);
    }

    public function updateConfig(Request $request)
    {
        $authUser = Auth::user();
        abort_unless($authUser->hasAnyRole(['kepala-sekolah', 'super-admin']), 403);

        $validated = $request->validate([
            'target_user_id' => 'nullable|integer|exists:users,id',
            'is_master_active' => 'required|boolean',
            'active_from' => 'nullable|date',
            'active_until' => 'nullable|date|after_or_equal:active_from',
            'notify_on_proses' => 'required|boolean',
            'notify_on_selesai' => 'required|boolean',
        ]);

        $targetUserId = $authUser->hasRole('super-admin') && !empty($validated['target_user_id'])
            ? (int) $validated['target_user_id']
            : $authUser->id;

        AqrDelegationConfig::updateOrCreate(
            ['user_id' => $targetUserId],
            [
                'is_master_active' => $validated['is_master_active'],
                'active_from' => $validated['active_from'] ?: null,
                'active_until' => $validated['active_until'] ?: null,
                'notify_on_proses' => $validated['notify_on_proses'],
                'notify_on_selesai' => $validated['notify_on_selesai'],
            ]
        );

        return redirect()->back()->with('success', 'Pengaturan Master Switcher Auto-Forward berhasil disimpan.');
    }

    public function updateRules(Request $request)
    {
        $authUser = Auth::user();
        abort_unless($authUser->hasAnyRole(['kepala-sekolah', 'super-admin']), 403);

        $validated = $request->validate([
            'target_user_id' => 'nullable|integer|exists:users,id',
            'rules' => 'required|array',
            'rules.*.aqr_option_id' => 'required|integer|exists:aqr_options,id',
            'rules.*.routing_mode' => 'required|in:manual,auto_forward,auto_cc',
            'rules.*.target_pic_id' => 'nullable|integer|exists:users,id',
            'rules.*.catatan_disposisi' => 'nullable|string|max:500',
        ]);

        foreach ($validated['rules'] as $index => $item) {
            if ($item['routing_mode'] !== AqrDelegationRule::MODE_MANUAL && empty($item['target_pic_id'])) {
                return redirect()->back()->withErrors([
                    "rules.{$index}.target_pic_id" => 'PIC bawahan wajib dipilih jika mode Auto-Forward atau Auto-CC aktif.',
                ]);
            }
        }

        $targetUserId = $authUser->hasRole('super-admin') && !empty($validated['target_user_id'])
            ? (int) $validated['target_user_id']
            : $authUser->id;

        foreach ($validated['rules'] as $item) {
            AqrDelegationRule::updateOrCreate(
                [
                    'user_id' => $targetUserId,
                    'aqr_option_id' => $item['aqr_option_id'],
                ],
                [
                    'routing_mode' => $item['routing_mode'],
                    'target_pic_id' => $item['routing_mode'] === AqrDelegationRule::MODE_MANUAL ? null : $item['target_pic_id'],
                    'catatan_disposisi' => $item['catatan_disposisi'] ?? null,
                ]
            );
        }

        return redirect()->back()->with('success', 'Aturan Auto-Forward / Auto-CC per kategori masalah berhasil diperbarui.');
    }

    private function resolveTargetPrincipal(Request $request, User $authUser, $kepsekList): ?User
    {
        if (!$authUser->hasRole('super-admin')) {
            return $authUser;
        }

        $requestedId = (int) $request->query('kepsek_id', 0);
        if ($requestedId > 0) {
            $found = $kepsekList->firstWhere('id', $requestedId);
            if ($found) {
                return $found;
            }
        }

        if ($authUser->hasRole('kepala-sekolah')) {
            return $authUser;
        }

        return $kepsekList->first();
    }

    private function getSubordinateCandidates(User $kepsek)
    {
        $query = User::query()
            ->where('id', '!=', $kepsek->id);

        if (!empty($kepsek->unit) && $kepsek->unit !== 'BPS') {
            $query->where('unit', $kepsek->unit);
        }

        $users = $query->orderBy('jenjang')->orderBy('jabatan')->orderBy('name')
            ->get(['id', 'name', 'unit', 'jenjang', 'jabatan', 'departemen']);

        // Prioritaskan pegawai di jenjang yang sama di bagian atas dropdown
        return $users->sortByDesc(fn (User $u) => $u->jenjang === $kepsek->jenjang ? 1 : 0)->values();
    }
}
