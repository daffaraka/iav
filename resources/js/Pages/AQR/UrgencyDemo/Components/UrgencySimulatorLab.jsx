import React, { useState, useEffect } from 'react';
import { router, useForm } from '@inertiajs/react';
import UrgencyGaugeResultCard from './UrgencyGaugeResultCard';
import SimulatorPresetStrip from './SimulatorPresetStrip';
import SimulatorFormFields from './SimulatorFormFields';

export default function UrgencySimulatorLab({
    presets = [],
    measuredOptions = [],
    simulationResult,
    simulateUrl,
    externalSelection,
}) {
    const initialPreset = presets[0] || {};
    const [activePresetKey, setActivePresetKey] = useState(initialPreset.key || null);
    const [submittingQuickSim, setSubmittingQuickSim] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        option_id: simulationResult?.selected_option?.id || initialPreset.option_id || '',
        jenjang: simulationResult?.jenjang || initialPreset.jenjang || 'SMP',
        judul_kendala: simulationResult?.judul_kendala || initialPreset.judul_kendala || '',
        detail_kendala: simulationResult?.detail_kendala || initialPreset.detail_kendala || '',
        sim_frequency: simulationResult?.sim_inputs?.sim_frequency ?? initialPreset.sim_frequency ?? 10,
        sim_open_ratio: simulationResult?.sim_inputs?.sim_open_ratio ?? initialPreset.sim_open_ratio ?? 50,
        sim_avg_rating: simulationResult?.sim_inputs?.sim_avg_rating ?? initialPreset.sim_avg_rating ?? 3.0,
    });

    const runQuickSimulation = (payload) => {
        setData(payload);
        setSubmittingQuickSim(true);
        router.post(simulateUrl, payload, {
            preserveScroll: true,
            preserveState: true,
            onFinish: () => setSubmittingQuickSim(false),
        });
    };

    useEffect(() => {
        if (!externalSelection) return;
        setActivePresetKey(null);
        const nextJenjang = externalSelection.jenjang || data.jenjang || 'SMP';
        runQuickSimulation({
            option_id: externalSelection.id || '',
            jenjang: nextJenjang,
            judul_kendala: externalSelection.judul_kendala || `Laporan terkait ${externalSelection.nama_option}`,
            detail_kendala: externalSelection.detail_kendala || `Keluhan warga sekolah jenjang ${nextJenjang} mengenai ${externalSelection.nama_option} yang memerlukan tindak lanjut.`,
            sim_frequency: externalSelection.count ?? 8,
            sim_open_ratio: externalSelection.open_ratio ?? 50,
            sim_avg_rating: externalSelection.avg_rating ?? 3.2,
        });
    }, [externalSelection]);

    const applyPreset = (preset) => {
        setActivePresetKey(preset.key);
        runQuickSimulation({
            option_id: preset.option_id || '',
            jenjang: preset.jenjang,
            judul_kendala: preset.judul_kendala,
            detail_kendala: preset.detail_kendala,
            sim_frequency: preset.sim_frequency,
            sim_open_ratio: preset.sim_open_ratio,
            sim_avg_rating: preset.sim_avg_rating,
        });
    };

    const handleFieldChange = (field, value) => {
        setActivePresetKey(null);
        setData(field, value);
    };

    const handlePickRecommendedOption = (optId) => {
        setActivePresetKey(null);
        runQuickSimulation({ ...data, option_id: optId });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post(simulateUrl, { preserveScroll: true, preserveState: true });
    };

    return (
        <section id="simulator-lab" className="space-y-4">
            <SimulatorPresetStrip
                presets={presets}
                activePresetKey={activePresetKey}
                onSelectPreset={applyPreset}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
                <SimulatorFormFields
                    data={data}
                    errors={errors}
                    measuredOptions={measuredOptions}
                    isBusy={processing || submittingQuickSim}
                    onChangeField={handleFieldChange}
                    onSubmit={handleSubmit}
                />

                <div className="lg:col-span-5">
                    <UrgencyGaugeResultCard
                        result={simulationResult}
                        onPickRecommendedOption={handlePickRecommendedOption}
                    />
                </div>
            </div>
        </section>
    );
}
