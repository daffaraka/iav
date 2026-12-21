import React, { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '../../../Layouts/AuthenticatedLayout';
import HelpdeskLayout from '../../Helpdesk/Components/HelpdeskLayout';
import DemoHeaderToolbar from './Components/DemoHeaderToolbar';
import UrgencyScaleBanner from './Components/UrgencyScaleBanner';
import FrequentSchoolIssuesSection from './Components/FrequentSchoolIssuesSection';
import UrgencySimulatorLab from './Components/UrgencySimulatorLab';
import AqrOptionUrgencyTable from './Components/AqrOptionUrgencyTable';

export default function AqrUrgencyDemoIndex({
    mode = 'dashboard',
    canManageOptions = false,
    selectedJenjang = 'ALL',
    measuredOptions = [],
    summary,
    topFrequentByJenjang = {},
    presets = [],
    simulationResult,
    hasFreshSimulation = false,
    modelMetadata,
}) {
    const [externalSelection, setExternalSelection] = useState(null);
    const [activeSimulation, setActiveSimulation] = useState(simulationResult);
    const [syncing, setSyncing] = useState(false);

    useEffect(() => {
        if (hasFreshSimulation || !activeSimulation) {
            setActiveSimulation(simulationResult);
        }
    }, [simulationResult, hasFreshSimulation]);

    const isDashboard = mode === 'dashboard';
    const baseUrl = isDashboard ? '/dashboard/aqr/urgency-demo' : '/helpdesk/urgency-demo';
    const simulateUrl = `${baseUrl}/simulate`;

    const handleChangeJenjang = (jenjangKey) => {
        router.get(
            baseUrl,
            jenjangKey === 'ALL' ? {} : { jenjang: jenjangKey },
            { preserveState: true, preserveScroll: true }
        );
    };

    const handleSyncDatabase = () => {
        setSyncing(true);
        router.post('/dashboard/aqr/urgency-demo/recalculate', {}, {
            preserveScroll: true,
            onFinish: () => setSyncing(false),
        });
    };

    const handleJumpToSimulator = (opt, jenjangOverride = null) => {
        const stats = opt.ticket_stats || {};
        const targetJenjang = jenjangOverride
            || (selectedJenjang !== 'ALL' ? selectedJenjang : (opt.dominant_jenjang || 'SMP'));

        setExternalSelection({
            id: opt.id,
            nama_option: opt.nama_option,
            jenjang: targetJenjang,
            count: opt.count ?? stats.total_sd_sma ?? 8,
            open_ratio: stats.open_ratio_pct ?? 50,
            avg_rating: stats.avg_rating ?? 3.2,
            ts: Date.now(),
        });
        document.getElementById('simulator-lab')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const content = (
        <div className="w-full min-w-0 max-w-[1680px] 2xl:max-w-[1920px] mx-auto space-y-6">
            <DemoHeaderToolbar
                selectedJenjang={selectedJenjang}
                canManageOptions={canManageOptions}
                syncing={syncing}
                onChangeJenjang={handleChangeJenjang}
                onSyncDatabase={handleSyncDatabase}
            />

            <UrgencyScaleBanner
                selectedJenjang={selectedJenjang}
                levelDistribution={summary?.level_distribution || []}
                summary={summary}
                modelMetadata={modelMetadata}
            />

            <UrgencySimulatorLab
                presets={presets}
                measuredOptions={measuredOptions}
                simulationResult={activeSimulation}
                simulateUrl={simulateUrl}
                externalSelection={externalSelection}
            />

            <FrequentSchoolIssuesSection
                selectedJenjang={selectedJenjang}
                topFrequentByJenjang={topFrequentByJenjang}
                measuredOptions={measuredOptions}
                onSelectOptionForSim={handleJumpToSimulator}
            />

            <AqrOptionUrgencyTable
                measuredOptions={measuredOptions}
                onSimulateOption={(opt) => handleJumpToSimulator(opt)}
            />
        </div>
    );

    if (!isDashboard) {
        return (
            <HelpdeskLayout title="Demo Urgensi Masalah AQR">
                <div className="px-3 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">{content}</div>
            </HelpdeskLayout>
        );
    }

    return (
        <AuthenticatedLayout>
            <Head title="Demo Urgensi Masalah AQR" />
            {content}
        </AuthenticatedLayout>
    );
}
