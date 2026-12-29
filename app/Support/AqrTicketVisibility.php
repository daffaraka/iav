<?php

namespace App\Support;

use App\Models\Departement;
use App\Models\Tiket;
use App\Models\User;
use App\Services\AqrEscalationService;
use Illuminate\Database\Eloquent\Builder;

/**
 * Mengelola aturan visibilitas tiket AQR berdasarkan RBAC, departemen BPS,
 * koordinator bidang (departements.koor_id), dan unit/jenjang sekolah.
 */
class AqrTicketVisibility
{
    /**
     * Role dengan akses monitoring penuh lintas unit & departemen.
     */
    public const FULL_ACCESS_ROLES = ['super-admin', 'admin', 'direktur'];

    public static function isFullAccess(?User $user): bool
    {
        return $user !== null && $user->hasAnyRole(self::FULL_ACCESS_ROLES);
    }

    /**
     * Mengambil daftar departement_id yang menjadi cakupan user BPS
     * (gabungan dari departements.koor_id dan users.dept_id).
     *
     * @return array<int, int>
     */
    public static function getVisibleDepartmentIds(?User $user): array
    {
        if (! $user) {
            return [];
        }

        $deptIds = Departement::where('koor_id', $user->id)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if (! empty($user->dept_id)) {
            $deptIds[] = (int) $user->dept_id;
        }

        return array_values(array_unique($deptIds));
    }

    public static function canReviewBpsEscalation(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->can('aqr.escalation.review')
            || $user->hasRole('super-admin')
            || in_array($user->email, AqrEscalationService::DEFAULT_BPS_EMAILS, true);
    }

    /**
     * Terapkan filter visibilitas tiket AQR pada Eloquent query.
     */
    public static function apply(Builder $query, ?User $user, bool $humasPublicOnly = false): Builder
    {
        if (! $user) {
            return $query->whereRaw('1 = 0');
        }

        if (self::isFullAccess($user)) {
            return $query;
        }

        if ($user->hasRole('humas')) {
            return $query->where('pengirim', 'Masyarakat Umum');
        }

        $unit = $user->unit;
        $jenjang = $user->jenjang;
        $isBps = strtoupper((string) $unit) === 'BPS';
        $deptIds = $isBps ? self::getVisibleDepartmentIds($user) : [];
        $isBpsReviewer = self::canReviewBpsEscalation($user);

        return $query->where(function (Builder $scope) use ($user, $unit, $jenjang, $isBps, $deptIds, $isBpsReviewer) {
            // 1. Selalu boleh melihat tiket yang ditugaskan langsung atau sedang dipantau sebagai watcher
            $scope->where('pic_id', $user->id)
                ->orWhereHas('watchers', fn (Builder $w) => $w->where('user_id', $user->id));

            if ($isBpsReviewer) {
                $scope->orWhere('is_escalated_bps', true);
            }

            // 2. Cakupan BPS berdasarkan departemen yang dinaungi (koor_id / dept_id)
            if ($isBps && ! empty($deptIds)) {
                $scope->orWhereHas('option', function (Builder $opt) use ($deptIds) {
                    $opt->whereIn('departement_id', $deptIds);
                });
            }

            // 3. Psikolog / Kepala Psikolog -> eksklusif kategori Psikolog (Bullying, dll.)
            if ($user->hasAnyRole(['kepala-psikolog', 'psikolog'])) {
                $scope->orWhere(function (Builder $sub) use ($isBps, $unit, $jenjang) {
                    $sub->whereHas('option', fn (Builder $opt) => $opt->where('kategori_pic', 'Psikolog'));

                    if (! $isBps && ! empty($unit)) {
                        $sub->where('lokasi_sekolah', $unit);
                        if (! empty($jenjang)) {
                            $sub->whereIn('jenjang', self::resolveJenjangGroup($jenjang));
                        }
                    }
                });
            }

            // 4. Kepala Sekolah (unit sekolah) -> kategori Kepala Sekolah di unit & jenjangnya
            if (! $isBps && $user->hasRole('kepala-sekolah')) {
                $scope->orWhere(function (Builder $sub) use ($unit, $jenjang) {
                    $sub->whereHas('option', fn (Builder $opt) => $opt->where('kategori_pic', 'Kepala Sekolah'));

                    if (! empty($unit)) {
                        $sub->where('lokasi_sekolah', $unit);
                    }
                    if (! empty($jenjang)) {
                        $sub->whereIn('jenjang', self::resolveJenjangGroup($jenjang));
                    }
                });
            }

            // 5. Kepala TU (unit sekolah) -> kategori Kepala TU di unitnya (lintas jenjang dalam 1 unit)
            if (! $isBps && $user->hasRole('kepala-tata-usaha')) {
                $scope->orWhere(function (Builder $sub) use ($unit) {
                    $sub->whereHas('option', fn (Builder $opt) => $opt->where('kategori_pic', 'Kepala TU'));

                    if (! empty($unit)) {
                        $sub->where('lokasi_sekolah', $unit);
                    }
                });
            }

            // 5b. Kepala Departemen GA (BPS) / KTU pusat BPS -> seluruh tiket kategori Kepala TU lintas unit
            if ($user->isKadeptGa() || ($isBps && $user->hasRole('kepala-tata-usaha'))) {
                $scope->orWhereHas('option', fn (Builder $opt) => $opt->where('kategori_pic', 'Kepala TU'));
            }
        });
    }

    /**
     * Memeriksa apakah user berhak melihat detail tiket tertentu.
     */
    public static function canView(Tiket $tiket, ?User $user): bool
    {
        if (! $user) {
            return false;
        }

        if (self::isFullAccess($user)) {
            return true;
        }

        return self::apply(Tiket::query()->whereKey($tiket->getKey()), $user)->exists();
    }

    /**
     * @return array<int, string>
     */
    public static function resolveJenjangGroup(string $jenjang): array
    {
        $normalized = strtoupper(trim($jenjang));
        if (in_array($normalized, ['KB', 'TK', 'KB-TK'], true)) {
            return ['KB', 'TK', 'KB-TK'];
        }

        return [$jenjang];
    }
}
