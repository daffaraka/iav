<?php

namespace App\Http\Controllers;

use App\Services\Audit\AuditTrailService;
use Illuminate\Http\Request;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RoleController extends Controller
{
    public function index() {
        $data['title'] = 'Manajemen Roles';
        $data['roles'] = Role::withCount(['users', 'permissions'])
            ->with('permissions:id,name')
            ->orderBy('id', 'DESC')
            ->get();
        $data['permissions'] = Permission::orderBy('name')->get(['id', 'name']);
        return Inertia::render('Role/role-index', $data);
    }

    public function create() {
        $data['title'] = 'Tambah Role';
        $data['permissions'] = Permission::get();
        return Inertia::render('Role/role-create', $data);
    }

    public function store(Request $request) {
        $this->validate($request, [
            'name' => 'required|unique:roles,name',
            'permission' => 'nullable|array',
        ]);

        $role = Role::create(['name' => $request->input('name')]);
        if($request->has('permission')) {
            $role->syncPermissions($request->input('permission'));
        }

        app(AuditTrailService::class)->log(
            module: 'iam',
            event: 'permissions_synced',
            description: "Membuat role baru ({$role->name})",
            subject: $role,
            changes: [
                'attributes' => ['permissions' => $role->permissions()->pluck('name')->values()->all()],
            ]
        );

        return redirect()->route('role.index')
                        ->with('success','Role berhasil ditambahkan');
    }

    public function edit($id) {
        $data['title'] = 'Edit Role';
        $data['role'] = Role::find($id);
        $data['permissions'] = Permission::get();
        $data['rolePermissions'] = DB::table("role_has_permissions")->where("role_has_permissions.role_id",$id)
            ->pluck('role_has_permissions.permission_id','role_has_permissions.permission_id')
            ->all();

        return Inertia::render('Role/role-edit', $data);
    }

    public function update($id, Request $request) {
        $this->validate($request, [
            'name' => 'required',
            'permission' => 'nullable|array',
        ]);

        $role = Role::find($id);
        $beforePerms = $role->permissions()->pluck('name')->values()->all();
        $role->name = $request->input('name');
        $role->save();

        if($request->has('permission')) {
            $role->syncPermissions($request->input('permission'));
        } else {
            $role->syncPermissions([]);
        }

        app(AuditTrailService::class)->log(
            module: 'iam',
            event: 'permissions_synced',
            description: "Memperbarui izin role ({$role->name})",
            subject: $role,
            changes: [
                'old' => ['permissions' => $beforePerms],
                'attributes' => ['permissions' => $role->permissions()->pluck('name')->values()->all()],
            ]
        );

        return redirect()->route('role.index')
                        ->with('success','Role berhasil diupdate');
    }

    public function destroy($id) {
        $role = Role::findOrFail($id);
        $roleName = $role->name;
        $role->delete();

        app(AuditTrailService::class)->log(
            module: 'iam',
            event: 'deleted',
            description: "Menghapus role ({$roleName})",
            properties: ['role_id' => $id, 'role_name' => $roleName]
        );

        return redirect()->route('role.index')
                        ->with('success','Role berhasil dihapus');
    }
}
