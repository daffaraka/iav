import React from 'react';
import { Target, Briefcase, Calendar, Info, Edit, Trash2, Plus } from 'lucide-react';
import KpiBoardCard from './KpiBoardCard';
import { getDaysRemaining } from '../utils';

export default function ProjectSectionCard({
  kpi,
  user,
  isAdmin,
  onEditKpi,
  onDeleteKpi,
  isDeletingKpi,
  onOpenBoardModal,
  onDeleteBoard,
  isDeletingBoardId,
}) {
  const canViewDetails = isAdmin || kpi.pic_id === user?.id;
  const bobotWig = Number(kpi.bobot ?? 100);
  const usedBobot = (kpi.boards || []).reduce(
    (acc, board) => acc + Number(board.bobot_board ?? 0),
    0
  );
  const sisaBobot = bobotWig - usedBobot;
  const remaining = kpi.target_date ? getDaysRemaining(kpi.target_date) : null;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-md transition-all">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6 pb-5 border-b border-slate-100 dark:border-slate-700/70">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-700 flex items-center justify-center text-white shadow-md shadow-brand-500/20 shrink-0">
              <Target size={20} />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Main Project - {kpi.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400 pl-0 sm:pl-[52px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200/80 dark:border-slate-600/60">
              <Briefcase size={13} className="text-brand-500" />
              {kpi.departement?.nama_dept || 'Semua Departemen'}
            </span>

            {kpi.description && (
              <div className="relative group flex items-center">
                <button
                  type="button"
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white transition-colors cursor-help"
                >
                  <Info size={13} />
                  <span className="text-[11px] font-semibold tracking-wide">
                    Target WIG
                  </span>
                </button>

                <div className="absolute left-0 top-full mt-2 w-72 sm:w-80 p-3 bg-slate-900 text-white text-xs sm:text-sm rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none border border-slate-700">
                  {kpi.description}
                  <div className="absolute -top-1.5 left-6 w-3 h-3 bg-slate-900 rotate-45 border-l border-t border-slate-700" />
                </div>
              </div>
            )}

            <span className="inline-flex items-center gap-1.5 flex-wrap text-xs text-slate-600 dark:text-slate-300">
              <Calendar size={13} className="text-brand-500" />
              {kpi.target_date ? (
                <>
                  <span>{new Date(kpi.target_date).toLocaleDateString('id-ID')}</span>
                  {remaining && (
                    <span
                      className={`font-semibold text-[11px] px-2 py-0.5 rounded-md ${
                        remaining.isOverdue
                          ? 'text-rose-600 bg-rose-50 dark:bg-rose-500/15 dark:text-rose-400'
                          : 'text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400'
                      }`}
                    >
                      ({remaining.text})
                    </span>
                  )}
                </>
              ) : (
                '-'
              )}
            </span>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center bg-brand-50 dark:bg-brand-500/15 text-brand-700 dark:text-brand-300 px-2.5 py-1 rounded-lg text-xs font-semibold border border-brand-200 dark:border-brand-500/30">
                Bobot WIG: {bobotWig}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                  sisaBobot < 0
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30'
                }`}
              >
                Sisa Bobot: {sisaBobot}
              </span>
            </div>
          </div>
        </div>

        {canViewDetails && (
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onEditKpi(kpi)}
              className="p-2 text-amber-600 bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20 rounded-xl border border-amber-200/80 dark:border-amber-500/30 transition-all"
              title="Edit Project"
            >
              <Edit size={16} />
            </button>
            <button
              type="button"
              onClick={() => onDeleteKpi(kpi.id)}
              disabled={isDeletingKpi}
              className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 rounded-xl border border-rose-200/80 dark:border-rose-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              title="Hapus Project"
            >
              {isDeletingKpi ? (
                <div className="w-4 h-4 border-2 border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
              ) : (
                <Trash2 size={16} />
              )}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <div
          onClick={() => onOpenBoardModal(kpi.id, null)}
          className="bg-slate-50/80 dark:bg-slate-900/40 rounded-xl p-4 sm:p-5 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-brand-400 dark:hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-brand-500/10 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col items-center justify-center min-h-[140px] sm:min-h-[160px]"
        >
          <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-2 group-hover:scale-110 group-hover:bg-brand-500 group-hover:text-white transition-all duration-300">
            <Plus size={20} />
          </div>
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors text-center">
            Tambah Board Project
          </span>
        </div>

        {kpi.boards &&
          kpi.boards.map((board) => (
            <KpiBoardCard
              key={board.id}
              board={board}
              user={user}
              isAdmin={isAdmin}
              kpiUserId={kpi.pic_id}
              onEdit={(b, e) => {
                e.stopPropagation();
                onOpenBoardModal(kpi.id, b);
              }}
              onDelete={(boardId, e) => {
                e.stopPropagation();
                onDeleteBoard(boardId);
              }}
              isDeleting={isDeletingBoardId === board.id}
            />
          ))}
      </div>
    </div>
  );
}
