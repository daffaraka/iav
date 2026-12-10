import React, { useState, useEffect } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import HistoryModal from './Components/HistoryModal';
import HistoryEditModal from './Components/HistoryEditModal';
import TaskModal from './Components/TaskModal';
import ViewTasksModal from './Components/ViewTasksModal';
import WigProgressTerbaru from './WigProgressTerbaru';
import WigHeaderCard from './Components/WigHeaderCard';
import WigChartSection from './Components/WigChartSection';
import LeadMeasureBoard from './Components/LeadMeasureBoard';

export default function WigShow({
    title,
    wig,
    departement,
    progressTerbaru,
    data_lm,
    chartWig,
    score: propScore
}) {
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [isHistoryEditModalOpen, setIsHistoryEditModalOpen] = useState(false);
    const [activeHistoryId, setActiveHistoryId] = useState(null);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isViewTasksModalOpen, setIsViewTasksModalOpen] = useState(false);
    const [activeLmId, setActiveLmId] = useState(null);
    const [activeMonth, setActiveMonth] = useState(null);
    const [viewTasksData, setViewTasksData] = useState([]);
    const [localDataLm, setLocalDataLm] = useState(data_lm || {});

    // Sync localDataLm when data_lm updates from server partial reload
    useEffect(() => {
        setLocalDataLm(data_lm || {});
    }, [data_lm]);

    const score = propScore !== undefined ? parseFloat(propScore) : (chartWig && chartWig.length > 0 ? parseFloat(chartWig[chartWig.length - 1]?.progress || 0) : 0);

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    };

    // Forms for History
    const { data: histData, setData: setHistData, post: postHist, processing: histProcessing, reset: histReset } = useForm({
        wig_id: wig.id,
        riwayat_wig: '',
        realisasi: '',
        tanggal: new Date().toISOString().split('T')[0],
        lampiran: null
    });

    const { data: editHistData, setData: setEditHistData, post: postEditHist, processing: editHistProcessing, reset: editHistReset } = useForm({
        _method: 'put',
        riwayat_wig: '',
        realisasi: '',
        tanggal: '',
        lampiran: null
    });

    // Form for Task Process
    const { data: taskData, setData: setTaskData, post: postTask, processing: taskProcessing, reset: taskReset, errors: taskErrors } = useForm({
        nama_tugas: '',
        deskripsi: '',
        jumlah_realisasi: '',
        tanggal_realisasi: new Date().toISOString().split('T')[0],
        status_tugas: '0'
    });

    // Auto-sync ViewTasksModal data when data_lm updates from server
    useEffect(() => {
        if (isViewTasksModalOpen && activeLmId && activeMonth && localDataLm) {
            const lmData = localDataLm[activeLmId] || {};
            const tasks = lmData[activeMonth] || [];
            setViewTasksData(tasks);
        }
    }, [localDataLm, isViewTasksModalOpen, activeLmId, activeMonth]);

    const submitHistory = (e) => {
        e.preventDefault();
        postHist(`/wig/${wig.id}/history`, {
            forceFormData: true,
            preserveScroll: true,
            preserveState: true,
            only: ['score', 'progressTerbaru', 'chartWig', 'wig'],
            onSuccess: () => {
                setIsHistoryModalOpen(false);
                histReset();
            }
        });
    };

    const openHistoryEditModal = (history) => {
        setActiveHistoryId(history.id);
        setEditHistData({
            _method: 'put',
            riwayat_wig: history.riwayat_wig || '',
            realisasi: history.realisasi || '',
            tanggal: history.tanggal ? history.tanggal.split('T')[0] : '',
            lampiran: null
        });
        setIsHistoryEditModalOpen(true);
    };

    const submitHistoryEdit = (e) => {
        e.preventDefault();
        postEditHist(`/wig/${wig.id}/history/${activeHistoryId}`, {
            forceFormData: true,
            preserveScroll: true,
            preserveState: true,
            only: ['score', 'progressTerbaru', 'chartWig', 'wig'],
            onSuccess: () => {
                setIsHistoryEditModalOpen(false);
                editHistReset();
                setActiveHistoryId(null);
            }
        });
    };

    const handleDeleteHistory = (history) => {
        if (confirm('Apakah Anda yakin ingin menghapus riwayat ini?')) {
            router.delete(`/wig/${wig.id}/history/${history.id}`, {
                preserveScroll: true,
                preserveState: true,
                only: ['score', 'progressTerbaru', 'chartWig', 'wig']
            });
        }
    };

    const openAddTaskModal = (lmId) => {
        setActiveLmId(lmId);
        taskReset();
        setIsTaskModalOpen(true);
    };

    const submitTask = (e) => {
        e.preventDefault();
        if (!activeLmId) return;
        postTask(`/lead-measure/${activeLmId}/task`, {
            preserveScroll: true,
            preserveState: true,
            only: ['data_lm'],
            onSuccess: () => {
                setIsTaskModalOpen(false);
                taskReset();
            }
        });
    };

    const toggleTaskStatus = (taskId, currentStatus) => {
        const newStatus = (currentStatus === 1 || currentStatus === '1') ? '0' : '1';

        // 1. Optimistic Update pada data modal secara instan
        setViewTasksData(prev => prev.map(t => t.id === taskId ? { ...t, status_tugas: newStatus } : t));

        // 2. Optimistic Update pada board Lead Measure (counter selesai/total)
        setLocalDataLm(prev => {
            if (!prev || !activeLmId || !activeMonth || !prev[activeLmId] || !prev[activeLmId][activeMonth]) {
                return prev;
            }
            const updatedTasks = prev[activeLmId][activeMonth].map(t =>
                t.id === taskId ? { ...t, status_tugas: newStatus } : t
            );
            return {
                ...prev,
                [activeLmId]: {
                    ...prev[activeLmId],
                    [activeMonth]: updatedTasks
                }
            };
        });

        // 3. Background request dengan partial reload (hanya ambil prop data_lm)
        router.post('/tasks/toggle-status', { id: taskId, status_tugas: newStatus }, {
            preserveScroll: true,
            preserveState: true,
            only: ['data_lm'],
            onError: () => {
                // Rollback jika gagal
                setViewTasksData(prev => prev.map(t => t.id === taskId ? { ...t, status_tugas: currentStatus } : t));
                setLocalDataLm(data_lm || {});
            }
        });
    };

    const openViewTasksModal = (lmId, bulan) => {
        setActiveLmId(lmId);
        setActiveMonth(bulan);
        const lmData = localDataLm?.[lmId] || {};
        const tasks = lmData[bulan] || [];
        setViewTasksData(tasks);
        setIsViewTasksModalOpen(true);
    };

    return (
        <AuthenticatedLayout>
            <Head title={title || `Detail WIG - ${wig.judul_wig}`} />

            <div className="py-6 max-w-7xl mx-auto space-y-8 px-4 sm:px-6 lg:px-8">
                {/* Header Card with Overall Progress Gauge */}
                <WigHeaderCard
                    wig={wig}
                    departement={departement}
                    score={score}
                    formatDate={formatDate}
                />

                {/* Chart & Recent Progress Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                        <WigChartSection
                            wig={wig}
                            chartWig={chartWig}
                            onAddHistoryClick={() => setIsHistoryModalOpen(true)}
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <WigProgressTerbaru
                            progressTerbaru={progressTerbaru}
                            formatDate={formatDate}
                            onEditClick={openHistoryEditModal}
                            onDeleteClick={handleDeleteHistory}
                        />
                    </div>
                </div>

                {/* Lead Measure Board and Tasks Matrix */}
                <LeadMeasureBoard
                    wig={wig}
                    data_lm={localDataLm}
                    onAddTaskClick={openAddTaskModal}
                    onViewTasksClick={openViewTasksModal}
                />
            </div>

            {/* Modals */}
            <HistoryModal
                isOpen={isHistoryModalOpen}
                onClose={() => { setIsHistoryModalOpen(false); histReset(); }}
                histData={histData}
                setHistData={setHistData}
                submitHistory={submitHistory}
                histProcessing={histProcessing}
            />

            <HistoryEditModal
                isOpen={isHistoryEditModalOpen}
                onClose={() => { setIsHistoryEditModalOpen(false); editHistReset(); setActiveHistoryId(null); }}
                histData={editHistData}
                setHistData={setEditHistData}
                submitHistory={submitHistoryEdit}
                histProcessing={editHistProcessing}
            />

            <TaskModal
                isOpen={isTaskModalOpen}
                onClose={() => { setIsTaskModalOpen(false); taskReset(); }}
                taskData={taskData}
                setTaskData={setTaskData}
                submitTask={submitTask}
                taskErrors={taskErrors}
                taskProcessing={taskProcessing}
            />

            <ViewTasksModal
                isOpen={isViewTasksModalOpen}
                onClose={() => setIsViewTasksModalOpen(false)}
                activeMonth={activeMonth}
                viewTasksData={viewTasksData}
                toggleTaskStatus={toggleTaskStatus}
            />
        </AuthenticatedLayout>
    );
}
