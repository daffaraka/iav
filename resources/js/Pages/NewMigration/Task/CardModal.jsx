import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { X, AlignLeft, CheckSquare, MessageSquare, History, Flag } from 'lucide-react';
import clsx from 'clsx';
import CardModalDetails from './CardModalDetails';
import CardModalSidebar from './CardModalSidebar';

export default function CardModal({
  isOpen,
  onClose,
  task,
  users = [],
  masterLabels = [],
  auth,
}) {
  const [activeTab, setActiveTab] = useState('details');

  if (!isOpen || !task) return null;

  const isAdmin = auth?.user?.roles?.some((r) =>
    ['admin', 'super-admin'].includes(r.name?.toLowerCase())
  );
  const isCollaborator = task.collaborators?.some(
    (c) => Number(c.id) === Number(auth?.user?.id)
  );
  const isOwner =
    Boolean(isAdmin) ||
    Number(auth?.user?.id) === Number(task.pic_id) ||
    Boolean(isCollaborator);

  const handleUpdateField = (field, value) => {
    if (!isOwner) return;
    router.put(
      `/kanban/task/${task.id}`,
      { [field]: value },
      { preserveScroll: true }
    );
  };

  const handleDeleteTask = () => {
    if (!isOwner) return;
    if (!confirm('Hapus task ini secara permanen?')) return;
    router.delete(`/kanban/task/${task.id}`, {
      preserveScroll: true,
      onSuccess: () => onClose(),
    });
  };

  const getPriorityBadge = (p) => {
    if (p === 'high') return 'text-red-600 bg-red-50 border-red-200';
    if (p === 'medium') return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-emerald-600 bg-emerald-50 border-emerald-200';
  };

  const tabs = [
    { id: 'details', label: 'Details', icon: AlignLeft },
    { id: 'checklist', label: 'Checklist', icon: CheckSquare, count: task.checklists?.length },
    { id: 'comments', label: 'Comments', icon: MessageSquare, count: task.comments?.length },
    { id: 'history', label: 'History', icon: History, count: task.histories?.length },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[85vh] border border-gray-200 overflow-hidden flex flex-col">
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div className="flex-1 pr-8">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-gray-200 text-gray-700 uppercase">
                {task.column_id}
              </span>
              <span
                className={clsx(
                  'text-xs font-semibold px-2.5 py-0.5 rounded-md border capitalize flex items-center gap-1',
                  getPriorityBadge(task.priority)
                )}
              >
                <Flag size={11} /> {task.priority || 'low'}
              </span>
            </div>

            {isOwner ? (
              <input
                type="text"
                key={`title-${task.id}`}
                defaultValue={task.title}
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  if (val && val !== task.title) {
                    handleUpdateField('title', val);
                  }
                }}
                className="w-full text-xl font-bold text-gray-900 bg-transparent border-0 p-0 focus:ring-0"
              />
            ) : (
              <h2 className="text-xl font-bold text-gray-900">{task.title}</h2>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-200 text-gray-500"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="flex border-b border-gray-100 px-3 pt-2 bg-gray-50/40">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={clsx(
                    'flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors',
                    activeTab === tab.id
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  )}
                >
                  <tab.icon size={15} />
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700">
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <CardModalDetails
              task={task}
              activeTab={activeTab}
              isOwner={isOwner}
              onUpdateField={handleUpdateField}
            />
          </div>

          <CardModalSidebar
            task={task}
            users={users}
            masterLabels={masterLabels}
            isOwner={isOwner}
            onUpdateField={handleUpdateField}
            onDeleteTask={handleDeleteTask}
          />
        </div>
      </div>
    </div>
  );
}
