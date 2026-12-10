import React from 'react';
import { Link } from '@inertiajs/react';
import { FolderKanban, Info, Calendar, Target, Edit, Trash2 } from 'lucide-react';
import { getDaysRemaining } from '../utils';

export default function KpiBoardCard({
  board,
  isAdmin,
  kpiUserId,
  user,
  onEdit,
  onDelete,
  isDeleting,
}) {
  const canModify = isAdmin || user?.id === kpiUserId || user?.id === board.pic_id;
  const tasks = board.tasks || [];

  const todoTasks = tasks.filter((t) => t.column_id === 'new').length;
  const progressTasks = tasks.filter((t) => t.column_id === 'progress').length;
  const doneTasks = tasks.filter((t) => t.column_id === 'done').length;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:border-brand-300 dark:hover:border-brand-500/40 transition-all cursor-pointer group flex flex-col min-h-[140px] sm:min-h-[160px] relative">
      <Link href={`/kanban/board/${board.id}`} className="absolute inset-0 z-0" />

      <div className="flex items-start justify-between mb-3 relative z-10 pointer-events-none">
        <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center text-brand-600 dark:text-brand-400 group-hover:bg-brand-500 group-hover:text-white transition-colors shrink-0">
          <FolderKanban size={20} />
        </div>

        {canModify && (
          <div className="flex gap-1 pointer-events-auto">
            <button
              type="button"
              onClick={(e) => onEdit(board, e)}
              className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/15 rounded-lg transition-colors"
            >
              <Edit size={16} />
            </button>
            <button
              type="button"
              onClick={(e) => onDelete(board.id, e)}
              disabled={isDeleting}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-lg transition-colors disabled:opacity-50"
            >
              {isDeleting ? (
                <div className="w-4 h-4 border-2 border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
              ) : (
                <Trash2 size={16} />
              )}
            </button>
          </div>
        )}
      </div>

      <div className="mb-3 flex-1 mt-2 sm:mt-0 relative z-10 pointer-events-none">
        <h5 className="font-semibold text-sm sm:text-base text-slate-800 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-all mb-1 line-clamp-2 leading-tight pr-4">
          {board.title}
        </h5>

        {(board.description || board.bobot_board !== null) && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2 mb-1 pointer-events-auto">
            {board.description && (
              <div className="relative group/desc w-fit">
                <button
                  type="button"
                  className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white transition-colors cursor-help"
                >
                  <Info size={12} />
                  <span className="text-[10px] font-semibold tracking-wide">
                    Target Board
                  </span>
                </button>
                <div className="absolute left-0 top-full mt-2 w-64 sm:w-72 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl opacity-0 invisible group-hover/desc:opacity-100 group-hover/desc:visible transition-all duration-200 z-[60] pointer-events-none border border-slate-700">
                  {board.description}
                  <div className="absolute -top-1.5 left-4 w-3 h-3 bg-slate-900 rotate-45 border-l border-t border-slate-700" />
                </div>
              </div>
            )}

            {board.bobot_board !== null && (
              <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300 border border-brand-200 dark:border-brand-500/30">
                Bobot: {board.bobot_board}
              </span>
            )}

            {board.score !== null && board.score !== undefined && (
              <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                Skor: {board.score}
              </span>
            )}
          </div>
        )}

        <p className="text-[11px] text-brand-600 dark:text-brand-400 mt-2 font-medium">
          Oleh: {board.pic?.name || 'Sistem'}
        </p>

        {(board.start_date || board.target_date) && (
          <div className="flex flex-wrap gap-1.5 mt-2.5 pointer-events-auto">
            {board.start_date && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600/60">
                <Calendar size={10} />
                {new Date(board.start_date).toLocaleDateString('id-ID')}
              </span>
            )}
            {board.target_date && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600/60">
                <Target size={10} />
                {new Date(board.target_date).toLocaleDateString('id-ID')}
                {(() => {
                  const r = getDaysRemaining(board.target_date);
                  return (
                    <span
                      className={`ml-0.5 font-semibold ${
                        r.isOverdue
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      ({r.text})
                    </span>
                  );
                })()}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-center mt-auto relative z-10 pointer-events-none">
        <div className="bg-slate-50 dark:bg-slate-900/60 rounded-lg p-1.5 border border-slate-200/80 dark:border-slate-700/70">
          <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 font-medium tracking-wider">
            NEW
          </div>
          <div className="font-bold text-blue-600 dark:text-blue-400 text-sm">{todoTasks}</div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/60 rounded-lg p-1.5 border border-slate-200/80 dark:border-slate-700/70">
          <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 font-medium tracking-wider">
            PROG
          </div>
          <div className="font-bold text-amber-500 dark:text-amber-400 text-sm">
            {progressTasks}
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/60 rounded-lg p-1.5 border border-slate-200/80 dark:border-slate-700/70">
          <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 font-medium tracking-wider">
            DONE
          </div>
          <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">{doneTasks}</div>
        </div>
      </div>

      {board.prioritas && (
        <div className="mt-2.5 relative z-10 pointer-events-none">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
              board.prioritas === 'high'
                ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30'
                : board.prioritas === 'medium'
                  ? 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30'
            }`}
          >
            {board.prioritas === 'high'
              ? 'Prioritas Tinggi'
              : board.prioritas === 'medium'
                ? 'Prioritas Sedang'
                : 'Prioritas Rendah'}
          </span>
        </div>
      )}
    </div>
  );
}
