import React from 'react';
import { router } from '@inertiajs/react';
import { Repeat, Calendar, User, Plus } from 'lucide-react';
import clsx from 'clsx';

const STATUS_CYCLES = {
  new: 'progress',
  progress: 'done',
  done: 'new',
};

const STATUS_BADGE = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  progress: 'bg-amber-50 text-amber-700 border-amber-200',
  done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const STATUS_LABEL = {
  new: 'New',
  progress: 'Progress',
  done: 'Done',
};

export default function RecurringTasksBoard({
  tasks = [],
  onTaskClick,
  onAddRecurringTask,
}) {
  const handleToggleDateStatus = (e, task, dateStr) => {
    e.stopPropagation();
    const current = (task.recurrence_statuses && task.recurrence_statuses[dateStr]) || 'new';
    const nextStatus = STATUS_CYCLES[current] || 'progress';

    router.post(
      `/kanban/task/${task.id}/recurrence-status`,
      { date: dateStr, status: nextStatus },
      { preserveScroll: true }
    );
  };

  if (tasks.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center">
        <Repeat className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <h3 className="text-base font-bold text-gray-700">Belum Ada Pekerjaan Mengulang</h3>
        <p className="text-sm text-gray-500 mt-1 mb-4">
          Buat tugas dengan jadwal harian, mingguan, atau bulanan agar muncul pada kalender dan perhitungan skor.
        </p>
        <button
          onClick={onAddRecurringTask}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <Plus size={16} /> Tambah Pekerjaan Mengulang
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 overflow-y-auto pb-6">
      {tasks.map((task) => {
        const dates = task.occurrence_dates || [];
        const statuses = task.recurrence_statuses || {};
        const doneCount = dates.filter((d) => statuses[d] === 'done').length;

        return (
          <div
            key={task.id}
            onClick={() => onTaskClick && onTaskClick(task)}
            className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all cursor-pointer"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 capitalize">
                    <Repeat size={12} /> {task.recurrence}
                  </span>
                  <span className="text-xs font-semibold text-gray-500">
                    {doneCount}/{dates.length} selesai
                  </span>
                </div>
                <h4 className="text-base font-bold text-gray-900">{task.title}</h4>
              </div>

              <div className="flex items-center gap-3 text-xs text-gray-500">
                {task.pic && (
                  <span className="inline-flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-200">
                    <User size={12} /> {task.pic.name}
                  </span>
                )}
                {task.request_date && (
                  <span className="inline-flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-200">
                    <Calendar size={12} /> {task.request_date}
                    {task.due_date ? ` → ${task.due_date}` : ''}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {dates.map((dateStr) => {
                const st = statuses[dateStr] || 'new';
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={(e) => handleToggleDateStatus(e, task, dateStr)}
                    title="Klik untuk ubah status (New → Progress → Done)"
                    className={clsx(
                      'px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all flex items-center gap-1.5 hover:scale-[1.02]',
                      STATUS_BADGE[st] || STATUS_BADGE.new
                    )}
                  >
                    <span>{dateStr}</span>
                    <span className="font-bold uppercase text-[10px]">
                      {STATUS_LABEL[st] || 'New'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
