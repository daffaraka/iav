<?php

namespace App\Http\Controllers;

use App\Models\Departement;
use App\Models\User;
use App\Services\Audit\AuditTrailService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index()
    {
        $users = User::select([
            'id',
            'kode_karyawan',
            'name',
            'email',
            'jabatan',
            'departemen',
            'unit',
            'jenjang',
            'kelas',
            'sub_kelas',
            'st_kerja',
            'is_active',
            'is_hris_managed',
            'created_at',
        ])->with('roles:id,name')->latest()->get();

        $totalUsers = $users->count();
        $activeUsers = $users->filter(fn (User $user) => (bool) $user->is_active)->count();
        $inactiveUsers = $totalUsers - $activeUsers;
        $hrisManagedUsers = $users->filter(fn (User $user) => (bool) $user->is_hris_managed)->count();
        $localUsers = $totalUsers - $hrisManagedUsers;
        $unitCount = $users->pluck('unit')
            ->filter(fn ($unit) => filled($unit))
            ->unique()
            ->count();
        $roleAssignedUsers = $users->filter(fn (User $user) => $user->roles->isNotEmpty())->count();

        return Inertia::render('User/UserIndex', [
            'users' => $users,
            'summary' => [
                'total_users' => $totalUsers,
                'active_users' => $activeUsers,
                'inactive_users' => $inactiveUsers,
                'hris_managed_users' => $hrisManagedUsers,
                'local_users' => $localUsers,
                'unit_count' => $unitCount,
                'role_assigned_users' => $roleAssignedUsers,
            ],
            'title' => 'Manajemen User',
        ]);
    }

    public function create()
    {
        $roles = Role::all();
        return Inertia::render('User/UserCreate', ['roles' => $roles]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'employee_code' => 'nullable|string|max:50',
            'position' => 'nullable|string|max:100',
            'department' => 'nullable|string|max:100',
            'departemen' => 'nullable|string|max:100',
            'dept_id' => 'nullable|integer|exists:departements,id',
            'location' => 'nullable|string|max:100',
            'role' => 'required|exists:roles,name'
        ]);

        $validated['password'] = Hash::make($validated['password']);

        $user = User::create($validated);
        $user->assignRole($validated['role']);

        return redirect()->route('dashboard.user.index')
            ->with('success', 'User berhasil dibuat');
    }

    public function show($id)
    {
        $user = User::with('roles')->findOrFail($id);
        return Inertia::render('User/UserShow', ['user' => $user]);
    }

    public function edit($id)
    {
        $user = User::with('roles')->findOrFail($id);
        $roles = Role::orderBy('name')->get(['id', 'name']);
        $jabatans = User::whereNotNull('jabatan')
            ->where('jabatan', '!=', '')
            ->distinct()
            ->orderBy('jabatan')
            ->pluck('jabatan')
            ->values();
        $departemens = User::whereNotNull('departemen')
            ->where('departemen', '!=', '')
            ->distinct()
            ->orderBy('departemen')
            ->pluck('departemen')
            ->values();
        $departementOptions = Departement::orderBy('id')->get(['id', 'nama_dept']);
        $title = 'Edit User '.$user->name;
        $permissions = \Spatie\Permission\Models\Permission::all();
        $userPermissions = $user->getDirectPermissions()->pluck('id', 'id')->all();
        return Inertia::render('User/UserEdit', [
            'user' => $user,
            'roles' => $roles,
            'jabatans' => $jabatans,
            'departemens' => $departemens,
            'departementOptions' => $departementOptions,
            'title' => $title,
            'permissions' => $permissions,
            'userPermissions' => $userPermissions
        ]);
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        // Jika yang disubmit adalah form permissions
        if ($request->has('update_permissions')) {
            $request->validate([
                'direct_permission' => 'nullable|array',
            ]);
            $beforePerms = $user->getDirectPermissions()->pluck('name')->values()->all();
            $user->syncPermissions($request->input('direct_permission', []));
            $afterPerms = $user->fresh()->getDirectPermissions()->pluck('name')->values()->all();

            app(AuditTrailService::class)->log(
                module: 'iam',
                event: 'direct_permissions_updated',
                description: "Memperbarui izin langsung user ({$user->name})",
                subject: $user,
                changes: [
                    'old' => ['direct_permissions' => $beforePerms],
                    'attributes' => ['direct_permissions' => $afterPerms],
                ]
            );

            return redirect()->route('user.edit', $id)
                ->with('success', 'Permissions user berhasil diupdate');
        }

        $validated = $request->validate([
            'name' => 'string|max:255',
            'email' => 'email|unique:users,email,' . $id,
            'password' => 'nullable|string|min:8',
            'department' => 'nullable|string|max:100',
            'departemen' => 'nullable|string|max:100',
            'dept_id' => 'nullable|integer|exists:departements,id',
            'location' => 'nullable|string|max:100',
            'roles' => 'required|array',
            'roles.*' => 'exists:roles,name',
            'unit' => 'nullable|string',
            'jenjang' => 'nullable|string',
            'kelas' => 'nullable|string',
            'sub_kelas' => 'nullable|string'
        ]);

        if ($request->has('password') && $validated['password']) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $beforeRoles = $user->getRoleNames()->values()->all();
        $user->update($validated);
        $user->syncRoles($validated['roles']);
        $afterRoles = $user->fresh()->getRoleNames()->values()->all();

        if ($beforeRoles !== $afterRoles) {
            app(AuditTrailService::class)->log(
                module: 'iam',
                event: 'roles_synced',
                description: "Menyesuaikan role user ({$user->name})",
                subject: $user,
                changes: [
                    'old' => ['roles' => $beforeRoles],
                    'attributes' => ['roles' => $afterRoles],
                ]
            );
        }

        return redirect()->route('user.index')
            ->with('success', 'User berhasil diupdate');
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);
        $user->delete();

        return redirect()->route('dashboard.user.index')
            ->with('success', 'User berhasil dihapus');
    }
}
