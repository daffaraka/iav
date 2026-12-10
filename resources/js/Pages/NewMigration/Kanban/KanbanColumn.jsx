import React, { useMemo } from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import KanbanCard from './KanbanCard';
import clsx from 'clsx';
import { CirclePlus, ClipboardPlus, Plus } from 'lucide-react';

const COLUMN_STYLES = {
  new: {
    container: 'bg-blue-50/40 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800/60',
    header: 'bg-blue-50/90 border-b border-blue-200/80 dark:bg-blue-900/30 dark:border-blue-800/60',
    dot: 'bg-blue-500',
    badge: 'bg-blue-600 text-white',
    addButton: 'text-blue-600 hover:bg-blue-100/80 dark:text-blue-400 dark:hover:bg-blue-900/40',
    dropOver: 'bg-blue-50/70 ring-2 ring-inset ring-blue-300/70',
  },
  progress: {
    container: 'bg-amber-50/40 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800/60',
    header: 'bg-amber-50/90 border-b border-amber-200/80 dark:bg-amber-900/30 dark:border-amber-800/60',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500 text-white',
    addButton: 'text-amber-600 hover:bg-amber-100/80 dark:text-amber-400 dark:hover:bg-amber-900/40',
    dropOver: 'bg-amber-50/70 ring-2 ring-inset ring-amber-300/70',
  },
  done: {
    container: 'bg-emerald-50/40 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/60',
    header: 'bg-emerald-50/90 border-b border-emerald-200/80 dark:bg-emerald-900/30 dark:border-emerald-800/60',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-600 text-white',
    addButton: 'text-emerald-600 hover:bg-emerald-100/80 dark:text-emerald-400 dark:hover:bg-emerald-900/40',
    dropOver: 'bg-emerald-50/70 ring-2 ring-inset ring-emerald-300/70',
  },
};

export default function KanbanColumn({ column, tasks, taskWeights = [], onTaskClick, onAddTask }) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: 'Column',
      column,
    },
  });

  const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);
  const theme = COLUMN_STYLES[column.id] || COLUMN_STYLES.new;

  return (
    <div
      className={clsx(
        'flex flex-col flex-1 min-w-[300px] h-full rounded-xl border overflow-hidden shadow-sm transition-colors duration-200',
        theme.container
      )}
    >
      <div className={clsx('flex items-center justify-between px-4 py-3 shrink-0', theme.header)}>
        <div className="flex items-center gap-2.5">
          <div className={clsx('w-2.5 h-2.5 rounded-full shadow-sm', theme.dot)} />
          <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm">{column.title}</h3>
          <span
            className={clsx(
              'inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-xs font-bold',
              theme.badge
            )}
          >
            {tasks.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onAddTask(column.id)}
          title="Add Task"
          className={clsx('p-1.5 rounded-lg transition-colors', theme.addButton)}
        >
          <ClipboardPlus size={24} />
        </button>
      </div>

      <div
        ref={setNodeRef}
        className={clsx(
          'flex-1 flex flex-col gap-3 p-3 overflow-y-auto overflow-x-hidden kanban-column-scroll transition-colors duration-200',
          isOver && theme.dropOver
        )}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              taskWeights={taskWeights}
              onClick={onTaskClick}
            />
          ))}
          {tasks.length === 0 && (
            <div className="flex-1 flex items-center justify-center min-h-[120px] text-gray-400/80 dark:text-gray-500 text-xs font-medium">
              Belum ada tugas
            </div>
          )}
        </SortableContext>
      </div>
    </div>
  );
}
