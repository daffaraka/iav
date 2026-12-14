import React, { useMemo } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import RoleFormLayout from './Components/RoleFormLayout';
import { extractInitialPermissionNames } from './Components/rolePermissionGroups';

export default function RoleEdit({ title, role, permissions = [], rolePermissions = {} }) {
    const initialPermissions = useMemo(
        () => extractInitialPermissionNames(permissions, rolePermissions),
        [permissions, rolePermissions]
    );

    const { data, setData, put, processing, errors } = useForm({
        name: role.name || '',
        permission: initialPermissions,
    });

    const submit = (e) => {
        e.preventDefault();
        put(`/role/${role.id}`);
    };

    return (
        <AuthenticatedLayout>
            <Head title={title || 'Edit Role'} />
            <RoleFormLayout
                heading={title || 'Edit Role'}
                subtitle={
                    <span>
                        Ubah detail dan hak akses untuk role{' '}
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300 text-xs font-semibold">
                            {role.name}
                        </span>
                    </span>
                }
                submitLabel="Simpan Perubahan"
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                permissions={permissions}
                onSubmit={submit}
            />
        </AuthenticatedLayout>
    );
}
