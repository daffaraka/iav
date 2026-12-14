<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Resolves which departement IDs a user is allowed to view
 * based on Spatie roles and the role_department_views pivot table.
 */
class DepartmentVisibility
{
    /**
     * Check whether the user has unrestricted department visibility.
     */
    public static function isFullAccess(?User $user): bool
    {
        if (!$user) {
            return false;
        }

        $user->loadMissing('roles');

        return $user->roles->contains(function ($role) {
            $name = strtolower((string) $role->name);
            return in_array($name, ['super-admin', 'admin'], true);
        });
    }

    /**
     * Return null for unrestricted access, or an array of visible departement IDs.
     *
     * @return array<int, int>|null
     */
    public static function ids(?User $user): ?array
    {
        if (!$user) {
            return [];
        }

        if (self::isFullAccess($user)) {
            return null;
        }

        $roleIds = $user->roles->pluck('id')->all();

        if (!empty($roleIds)) {
            $configuredIds = DB::table('role_department_views')
                ->whereIn('role_id', $roleIds)
                ->pluck('departement_id')
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values()
                ->all();

            if (!empty($configuredIds)) {
                return $configuredIds;
            }
        }

        if (!empty($user->dept_id)) {
            return [(int) $user->dept_id];
        }

        return [];
    }

    /**
     * Filter a query by the user's visible departement IDs.
     */
    public static function apply(Builder $query, ?User $user, string $column = 'departement_id'): Builder
    {
        $ids = self::ids($user);

        if ($ids === null) {
            return $query;
        }

        if (empty($ids)) {
            return $query->whereRaw('1 = 0');
        }

        return $query->whereIn($column, $ids);
    }
}
