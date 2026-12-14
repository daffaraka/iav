import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import RoleFormLayout from './Components/RoleFormLayout';

export default function RoleCreate({ title, permissions = [] }) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        permission: [],
    });

    const submit = (e) => {
        e.preventDefault();
        post('/role');
    };

    return (
        <AuthenticatedLayout>
            <Head title={title || 'Tambah Role'} />
            <RoleFormLayout
                heading={title || 'Tambah Role'}
                subtitle="Buat role baru beserta hak akses modul sistem."
                submitLabel="Simpan Role"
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
