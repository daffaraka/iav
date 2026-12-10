import React, { useMemo, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import KanbanBoard from './KanbanBoard';
import BoardSummaryTable from './BoardSummaryTable';
import RecurringTasksBoard from './RecurringTasksBoard';
import { ArrowLeft, Target, Plus, LayoutDashboard, Search, Repeat, Columns3 } from 'lucide-react';
import CreateTaskModal from '../Task/CreateTaskModal';
import CardModal from '../Task/CardModal';
import '../../../../css/kanban.css';

export default function BoardView({
  auth,
  board,
  tasks = [],
  users = [],
  masterLabels = [],
  taskWeights = [],
}) {
  const [activeTab, setActiveTab] = useState('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterPic, setFilterPic] = useState('all');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedColumnForNew, setSelectedColumnForNew] = useState('new');
  const [defaultRecurringForNew, setDefaultRecurringForNew] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (filterPriority !== 'all' && task.priority !== filterPriority) return false;
      if (filterPic !== 'all' && String(task.pic_id) !== String(filterPic)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = task.title?.toLowerCase().includes(q);
        const matchDesc = task.description?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc) return false;
      }
      return true;
    });
  }, [tasks, filterPriority, filterPic, searchQuery]);

  const regularTasks = useMemo(
    () => filteredTasks.filter((t) => !t.recurrence),
    [filteredTasks]
  );

  const recurringTasks = useMemo(
    () => filteredTasks.filter((t) => Boolean(t.recurrence)),
    [filteredTasks]
  );

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const handleOpenCreate = (columnId = 'new', isRecurring = false) => {
    setSelectedColumnForNew(columnId);
    setDefaultRecurringForNew(isRecurring);
    setIsCreateModalOpen(true);
  };

  return (
    <AuthenticatedLayout
      user={auth?.user}
      header={
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/timeline-project"
              className="p-2 rounded-lg bg-white hover:bg-gray-50 text-gray-600 shadow-sm border border-gray-200 transition-all"
            >
              <ArrowLeft size={18} />
            </Link>
            <div>
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <LayoutDashboard className="text-indigo-600" size={22} />
                {board?.title || 'Kanban Board'}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mt-0.5">
                {board?.boardable?.title && (
                  <>
                    <Target size={14} className="text-indigo-500" />
                    <span className="font-medium">{board.boardable.title}</span>
                    <span className="text-gray-300 px-1">•</span>
                  </>
                )}
                {board?.departement?.nama_dept && (
                  <span>{board.departement.nama_dept}</span>
                )}
                {board?.kategori?.name && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
                    {board.kategori.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white border border-gray-200 px-3.5 py-2 rounded-xl flex items-center gap-2 shadow-sm">
              <span className="text-xs text-gray-500 font-medium">Bobot:</span>
              <span className="text-sm font-bold text-indigo-600">{board?.bobot_board ?? 0}</span>
              <span className="text-gray-300">|</span>
              <span className="text-xs text-gray-500 font-medium">Skor:</span>
              <span className="text-sm font-bold text-emerald-600">{board?.score ?? 0}</span>
            </div>
            <button
              onClick={() => handleOpenCreate('new', activeTab === 'recurring')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl shadow-sm transition-all flex items-center gap-2 font-medium text-sm"
            >
              <Plus size={16} />
              New Task
            </button>
          </div>
        </div>
      }
    >
      <Head title={`${board?.title || 'Kanban'} - Board`} />

      <div className="py-5 px-4 sm:px-6 lg:px-8 h-[calc(100vh-145px)] min-h-[600px] flex flex-col font-sans">
        {/* Tabs & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex bg-gray-100 border border-gray-200 rounded-xl p-1">
            <button
              onClick={() => setActiveTab('kanban')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'kanban' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Columns3 size={15} /> Buat Pekerjaan ({regularTasks.length})
            </button>
            <button
              onClick={() => setActiveTab('recurring')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'recurring' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Repeat size={15} /> Pekerjaan Mengulang ({recurringTasks.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari task..."
                className="pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="py-2 px-3 text-sm bg-white border border-gray-200 rounded-xl focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">Semua Priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={filterPic}
              onChange={(e) => setFilterPic(e.target.value)}
              className="py-2 px-3 text-sm bg-white border border-gray-200 rounded-xl focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">Semua PIC</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <BoardSummaryTable tasks={filteredTasks} boardWeight={board?.bobot_board || 0} />

        <div className="flex-1 overflow-hidden relative">
          {activeTab === 'kanban' ? (
            <KanbanBoard
              initialTasks={regularTasks}
              auth={auth}
              taskWeights={taskWeights}
              onTaskClick={(task) => setSelectedTaskId(task.id)}
              onAddTask={(colId) => handleOpenCreate(colId, false)}
            />
          ) : (
            <RecurringTasksBoard
              tasks={recurringTasks}
              onTaskClick={(task) => setSelectedTaskId(task.id)}
              onAddRecurringTask={() => handleOpenCreate('new', true)}
            />
          )}
        </div>
      </div>

      {isCreateModalOpen && (
        <CreateTaskModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          users={users}
          masterLabels={masterLabels}
          boardId={board?.id}
          initialColumn={selectedColumnForNew}
          defaultRecurring={defaultRecurringForNew}
        />
      )}

      {selectedTask && (
        <CardModal
          isOpen={Boolean(selectedTask)}
          onClose={() => setSelectedTaskId(null)}
          task={selectedTask}
          users={users}
          masterLabels={masterLabels}
          auth={auth}
        />
      )}
    </AuthenticatedLayout>
  );
}
