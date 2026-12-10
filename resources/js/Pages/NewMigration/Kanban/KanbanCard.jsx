import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CheckSquare, MessageSquare, FileText, Paperclip, Users } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';

const DEFAULT_WEIGHTS = {
  high: 5,
  medium: 3,
  low: 1,
};

const getPriorityColors = (priority) => {
  switch (priority?.toLowerCase()) {
    case 'high':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'medium':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'low':
    default:
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  }
};

const getProgressBorderColors = (columnId) => {
  switch (columnId) {
    case 'new':
      return 'border-blue-400/80 hover:border-blue-500 dark:border-blue-500/60 dark:hover:border-blue-400';
    case 'progress':
      return 'border-amber-400/80 hover:border-amber-500 dark:border-amber-500/60 dark:hover:border-amber-400';
    case 'done':
      return 'border-emerald-400/80 hover:border-emerald-500 dark:border-emerald-500/60 dark:hover:border-emerald-400';
    default:
      return 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600';
  }
};

const formatNumericDate = (value) => {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '-';
  return format(parsed, 'dd/MM/yy');
};

const getDueStatus = (dueDate, columnId) => {
  if (!dueDate || columnId === 'done') return null;
  const target = new Date(dueDate);
  if (Number.isNaN(target.getTime())) return null;

  const today = new Date();
  target.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { text: `Terlewat ${Math.abs(diffDays)} hari`, className: 'text-red-600 font-semibold' };
  }
  if (diffDays === 0) {
    return { text: 'Hari ini', className: 'text-amber-600 font-semibold' };
  }
  return { text: `Sisa ${diffDays} hari`, className: 'text-emerald-600 font-medium' };
};

export default function KanbanCard({ task, taskWeights = [], onClick, isOverlay = false }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'Task',
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const priorityKey = (task.priority || 'low').toLowerCase();
  const matchedWeight = taskWeights.find((w) => w.level?.toLowerCase() === priorityKey);
  const weightValue = matchedWeight?.weight ?? DEFAULT_WEIGHTS[priorityKey] ?? 1;

  const labels = task.master_labels || task.labels?.map((l) => l.master_label).filter(Boolean) || [];
  const dueStatus = getDueStatus(task.due_date, task.column_id);
  const entryTimestamp = task.new_date || task.created_at;

  const checklistTotal = task.checklists?.length || 0;
  const checklistDone = task.checklists?.filter((c) => Boolean(c.completed)).length || 0;
  const checklistProgress = checklistTotal > 0 ? (checklistDone / checklistTotal) * 100 : 0;
  const commentsCount = task.comments?.length || task.comments_count || 0;
  const collaboratorsCount = task.collaborators?.length || 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx(
        'group relative w-full rounded-xl p-4 cursor-grab active:cursor-grabbing',
        'bg-white dark:bg-gray-800 border-2 shadow-md hover:shadow-lg transition-all duration-200',
        getProgressBorderColors(task.column_id),
        isOverlay && 'drag-overlay-card',
        'font-sans'
      )}
      {...attributes}
      {...listeners}
      onClick={() => onClick && onClick(task)}
    >
      <div className="flex flex-col gap-2.5">
        {labels.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {labels.map((label) => (
              <span
                key={label.id}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: label.color || '#3b82f6' }}
              >
                {label.name}
              </span>
            ))}
          </div>
        )}

        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-snug line-clamp-2">
          {task.title}
        </h4>

        <div className="grid grid-cols-3 gap-1.5">
          <span className="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md bg-gray-50 dark:bg-gray-700/60 border border-gray-200/80 dark:border-gray-600/60 text-[10.5px] text-gray-600 dark:text-gray-300 whitespace-nowrap">
            <span className="font-semibold text-gray-700 dark:text-gray-200">Masuk:</span>
            <span className="tabular-nums">{formatNumericDate(entryTimestamp)}</span>
          </span>
          <span className="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md bg-gray-50 dark:bg-gray-700/60 border border-gray-200/80 dark:border-gray-600/60 text-[10.5px] text-gray-600 dark:text-gray-300 whitespace-nowrap">
            <span className="font-semibold text-gray-700 dark:text-gray-200">Mulai:</span>
            <span className="tabular-nums">{formatNumericDate(task.request_date)}</span>
          </span>
          <span className="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md bg-gray-50 dark:bg-gray-700/60 border border-gray-200/80 dark:border-gray-600/60 text-[10.5px] text-gray-600 dark:text-gray-300 whitespace-nowrap">
            <span className="font-semibold text-gray-700 dark:text-gray-200">Target:</span>
            <span className="tabular-nums">{formatNumericDate(task.due_date)}</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {task.attachment ? (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200/80 dark:border-indigo-700/60 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 w-fit max-w-full truncate"
                title={task.attachment}
              >
                <Paperclip size={11} className="shrink-0" />
                <span className="truncate">Lampiran Tersedia</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-50 dark:bg-gray-700/50 border border-gray-200/80 dark:border-gray-600/50 text-[11px] text-gray-400 dark:text-gray-500 w-fit">
                <FileText size={11} className="shrink-0" />
                <span>Tidak Ada</span>
              </span>
            )}

            {dueStatus && (
              <span className={clsx('text-[11px] whitespace-nowrap', dueStatus.className)}>
                ({dueStatus.text})
              </span>
            )}
          </div>

          <span
            className={clsx(
              'shrink-0 whitespace-nowrap text-[10px] font-bold px-2.5 py-1 rounded-md border tracking-wide',
              getPriorityColors(priorityKey)
            )}
          >
            {priorityKey.toUpperCase()} • BOBOT {weightValue}
          </span>
        </div>

        {checklistTotal > 0 && (
          <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1 overflow-hidden">
            <div
              className={clsx(
                'h-1 rounded-full transition-all duration-500',
                checklistDone === checklistTotal ? 'bg-emerald-500' : 'bg-indigo-400'
              )}
              style={{ width: `${checklistProgress}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-gray-700/60">
          {task.pic ? (
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                {task.pic.name?.substring(0, 1).toUpperCase()}
              </div>
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300 truncate">
                {task.pic.name}
              </span>
            </div>
          ) : (
            <span className="text-xs text-gray-400 italic">Belum ada PIC</span>
          )}

          {(checklistTotal > 0 || commentsCount > 0 || collaboratorsCount > 0) && (
            <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400 shrink-0">
              {checklistTotal > 0 && (
                <span
                  className={clsx(
                    'inline-flex items-center gap-1',
                    checklistDone === checklistTotal && 'text-emerald-600 font-medium'
                  )}
                  title={`${checklistDone}/${checklistTotal} Checklist`}
                >
                  <CheckSquare size={12} />
                  {checklistDone}/{checklistTotal}
                </span>
              )}
              {commentsCount > 0 && (
                <span className="inline-flex items-center gap-1">
                  <MessageSquare size={12} />
                  {commentsCount}
                </span>
              )}
              {collaboratorsCount > 0 && (
                <span className="inline-flex items-center gap-1" title={`${collaboratorsCount} kolaborator`}>
                  <Users size={12} />
                  {collaboratorsCount}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
