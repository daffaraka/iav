import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import ProfileSummaryCard from './Components/ProfileSummaryCard';
import ProfileInfoForm from './Components/ProfileInfoForm';
import ProfilePasswordForm from './Components/ProfilePasswordForm';

export default function ProfileEdit({ title, user, mustVerifyEmail, status }) {
    return (
        <AuthenticatedLayout>
            <Head title={title || 'Edit Profil'} />

            <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white">
                            {title || 'Edit Profil'}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Kelola informasi akun dan keamanan password Anda.
                        </p>
                    </div>
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700 hover:bg-surface-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-sm font-semibold transition-colors self-start sm:self-auto"
                    >
                        <i className="ph ph-arrow-left text-base"></i>
                        Kembali
                    </Link>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-4 xl:col-span-3 min-w-0">
                        <ProfileSummaryCard user={user} />
                    </div>

                    <div className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-6">
                        <ProfileInfoForm
                            user={user}
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                        />
                        <ProfilePasswordForm />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
