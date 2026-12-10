import React, { useState } from 'react';
import { usePage, Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Target, Plus } from 'lucide-react';
import DashboardFilter from './Components/DashboardFilter';
import ProjectSectionCard from './Components/ProjectSectionCard';
import KpiModal from './Components/KpiModal';
import BoardModal from './Components/BoardModal';
import ProgramKerjaTab from './Components/ProgramKerjaTab';

export default function TimelineProjectIndex({
  projects = [],
  independentBoards = [],
  title,
  departements = [],
  kategoriPrograms = [],
}) {
  const { auth } = usePage().props;
  const user = auth?.user;
  const isAdmin = user?.roles?.some((r) =>
    ['admin', 'super-admin'].includes(r.name?.toLowerCase())
  );

  const [activeTab, setActiveTab] = useState('wig');
  const [searchKpi, setSearchKpi] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [isDeptDropdownOpen, setIsDeptDropdownOpen] = useState(false);

  const [isDeletingKpiId, setIsDeletingKpiId] = useState(null);
  const [isDeletingBoardId, setIsDeletingBoardId] = useState(null);

  const [isKpiModalOpen, setIsKpiModalOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState(null);

  const [isBoardModalOpen, setIsBoardModalOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState(null);
  const [initialTargetKpiId, setInitialTargetKpiId] = useState(null);
  const [initialBoardType, setInitialBoardType] = useState('kpi');

  const handleOpenKpiModal = (kpi = null) => {
    setEditingKpi(kpi);
    setIsKpiModalOpen(true);
  };

  const handleDeleteKpi = (id) => {
    if (
      confirm(
        'Apakah Anda yakin ingin menghapus Project ini? Semua Board dan Task di dalamnya akan ikut terhapus!'
      )
    ) {
      setIsDeletingKpiId(id);
      router.delete(`/timeline-project/${id}`, {
        onFinish: () => setIsDeletingKpiId(null),
      });
    }
  };

  const handleOpenBoardModal = (kpiId = null, board = null, boardType = 'kpi') => {
    setInitialTargetKpiId(kpiId);
    setEditingBoard(board);
    setInitialBoardType(board ? (board.boardable_type ? 'kpi' : 'non-kpi') : boardType);
    setIsBoardModalOpen(true);
  };

  const handleDeleteBoard = (id) => {
    if (
      confirm(
        'Apakah Anda yakin ingin menghapus Program Kerja (Board) ini? Semua task di dalamnya akan terhapus.'
      )
    ) {
      setIsDeletingBoardId(id);
      router.delete(`/kanban/board/${id}`, {
        onFinish: () => setIsDeletingBoardId(null),
      });
    }
  };

  const filteredKpis = projects
    .filter(
      (kpi) =>
        filterDepartment === 'all' || String(kpi.departement_id) === String(filterDepartment)
    )
    .filter((kpi) => {
      if (!searchKpi.trim()) return true;
      const q = searchKpi.toLowerCase();
      return (
        kpi.title?.toLowerCase().includes(q) ||
        kpi.description?.toLowerCase().includes(q) ||
        kpi.departement?.nama_dept?.toLowerCase().includes(q) ||
        kpi.boards?.some((b) => b.title?.toLowerCase().includes(q))
      );
    });

  return (
    <AuthenticatedLayout user={auth?.user}>
      <Head title={title || 'Timeline Project'} />

      <div className="max-w-10xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <Target className="w-8 h-8 text-brand-500" />
              Timeline Project
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
              Kelola WIG (Main Project) dan papan kerja Program Kerja per departemen.
            </p>
          </div>

          {activeTab === 'wig' && isAdmin && (
            <button
              type="button"
              onClick={() => handleOpenKpiModal(null)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg shadow-brand-500/25"
            >
              <Plus size={18} />
              <span>Buat Project Baru</span>
            </button>
          )}
        </div>

        <DashboardFilter
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          filterDepartment={filterDepartment}
          setFilterDepartment={setFilterDepartment}
          isDeptDropdownOpen={isDeptDropdownOpen}
          setIsDeptDropdownOpen={setIsDeptDropdownOpen}
          searchKpi={searchKpi}
          setSearchKpi={setSearchKpi}
          departments={departements}
        />

        {activeTab === 'wig' && (
          <div className="space-y-6">
            {filteredKpis.length > 0 ? (
              filteredKpis.map((kpi) => (
                <ProjectSectionCard
                  key={kpi.id}
                  kpi={kpi}
                  user={user}
                  isAdmin={isAdmin}
                  onEditKpi={handleOpenKpiModal}
                  onDeleteKpi={handleDeleteKpi}
                  isDeletingKpi={isDeletingKpiId === kpi.id}
                  onOpenBoardModal={handleOpenBoardModal}
                  onDeleteBoard={handleDeleteBoard}
                  isDeletingBoardId={isDeletingBoardId}
                />
              ))
            ) : (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-10 text-center border border-slate-200 dark:border-slate-700 shadow-sm">
                <Target className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200">
                  Belum Ada Project
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                  Tidak ada Main Project yang cocok dengan filter saat ini.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'program_kerja' && (
          <ProgramKerjaTab
            independentBoards={independentBoards}
            departements={departements}
            searchKpi={searchKpi}
            isAdmin={isAdmin}
            user={user}
            onCreateBoard={() => handleOpenBoardModal(null, null, 'non-kpi')}
            onEditBoard={(board) => handleOpenBoardModal(null, board, 'non-kpi')}
            onDeleteBoard={handleDeleteBoard}
            isDeletingBoardId={isDeletingBoardId}
          />
        )}
      </div>

      <KpiModal
        isOpen={isKpiModalOpen}
        onClose={() => setIsKpiModalOpen(false)}
        editingKpi={editingKpi}
        departements={departements}
      />

      <BoardModal
        isOpen={isBoardModalOpen}
        onClose={() => setIsBoardModalOpen(false)}
        editingBoard={editingBoard}
        initialTargetKpiId={initialTargetKpiId}
        initialBoardType={initialBoardType}
        kpis={projects}
        kategoriPrograms={kategoriPrograms}
        departements={departements}
      />
    </AuthenticatedLayout>
  );
}
