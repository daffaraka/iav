import React, { useMemo, useState } from 'react';
import { Briefcase, Plus } from 'lucide-react';
import KpiBoardCard from './KpiBoardCard';

export default function ProgramKerjaTab({
  independentBoards = [],
  departements = [],
  searchKpi = '',
  isAdmin = false,
  user = null,
  onCreateBoard,
  onEditBoard,
  onDeleteBoard,
  isDeletingBoardId = null,
}) {
  const [filterDept, setFilterDept] = useState('all');

  const filteredBoards = useMemo(() => {
    return independentBoards.filter((board) => {
      if (filterDept !== 'all' && String(board.departement_id) !== String(filterDept)) {
        return false;
      }

      if (!searchKpi.trim()) return true;
      const q = searchKpi.toLowerCase();
      return (
        board.title?.toLowerCase().includes(q) ||
        board.description?.toLowerCase().includes(q) ||
        board.pic?.name?.toLowerCase().includes(q) ||
        board.kategori?.name?.toLowerCase().includes(q)
      );
    });
  }, [independentBoards, filterDept, searchKpi]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 shadow-sm"
          >
            <option value="all">Semua Departemen</option>
            {departements.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.nama_dept}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onCreateBoard}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg shadow-brand-500/25"
        >
          <Plus size={18} />
          <span>Buat Program Kerja</span>
        </button>
      </div>

      {filteredBoards.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-10 text-center border border-slate-200 dark:border-slate-700 shadow-sm">
          <Briefcase className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200">
            Belum Ada Board Program Kerja
          </h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Buat Program Kerja non-WIG untuk mulai mengelola tugas di papan Kanban.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredBoards.map((board) => (
            <KpiBoardCard
              key={board.id}
              board={board}
              user={user}
              isAdmin={isAdmin}
              kpiUserId={board.pic_id}
              onEdit={(b, e) => {
                e.stopPropagation();
                onEditBoard(b);
              }}
              onDelete={(boardId, e) => {
                e.stopPropagation();
                onDeleteBoard(boardId);
              }}
              isDeleting={isDeletingBoardId === board.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
