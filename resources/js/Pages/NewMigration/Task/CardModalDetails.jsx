import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { AlignLeft, Send, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { format } from 'date-fns';

export default function CardModalDetails({
  task,
  activeTab,
  isOwner,
  onUpdateField,
}) {
  const [newComment, setNewComment] = useState('');
  const [newChecklist, setNewChecklist] = useState('');

  const handleAddChecklist = (e) => {
    e.preventDefault();
    if (!newChecklist.trim()) return;
    router.post(
      '/kanban/checklist',
      { task_id: task.id, text: newChecklist.trim() },
      { preserveScroll: true, onSuccess: () => setNewChecklist('') }
    );
  };

  const handleToggleChecklist = (checklistId) => {
    router.post(
      `/kanban/checklist/${checklistId}/toggle`,
      {},
      { preserveScroll: true }
    );
  };

  const handleDeleteChecklist = (checklistId) => {
    router.delete(`/kanban/checklist/${checklistId}`, {
      preserveScroll: true,
    });
  };

  const handleAddComment = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    router.post(
      '/kanban/comment',
      { task_id: task.id, text: newComment.trim() },
      { preserveScroll: true, onSuccess: () => setNewComment('') }
    );
  };

  const handleDeleteComment = (commentId) => {
    router.delete(`/kanban/comment/${commentId}`, {
      preserveScroll: true,
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      {activeTab === 'details' && (
        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-2">
              <AlignLeft size={16} className="text-gray-400" /> Deskripsi
            </h3>
            {isOwner ? (
              <textarea
                key={`desc-${task.id}`}
                defaultValue={task.description || ''}
                onBlur={(e) => {
                  if (e.target.value !== (task.description || '')) {
                    onUpdateField('description', e.target.value);
                  }
                }}
                rows={5}
                className="w-full rounded-xl border-gray-200 bg-gray-50 p-3 text-sm text-gray-800 focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                placeholder="Tambahkan deskripsi task..."
              />
            ) : (
              <div className="p-4 rounded-xl bg-gray-50 text-sm text-gray-700 whitespace-pre-wrap">
                {task.description || <span className="text-gray-400 italic">Tidak ada deskripsi.</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'checklist' && (
        <div className="space-y-4">
          <div className="space-y-2">
            {(task.checklists || []).map((item) => (
              <div key={item.id} className="flex items-center gap-3 group bg-gray-50/70 px-3 py-2 rounded-lg">
                <input
                  type="checkbox"
                  checked={Boolean(item.completed)}
                  onChange={() => handleToggleChecklist(item.id)}
                  disabled={!isOwner}
                  className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span
                  className={clsx(
                    'text-sm flex-1',
                    item.completed ? 'text-gray-400 line-through' : 'text-gray-800'
                  )}
                >
                  {item.text}
                </span>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => handleDeleteChecklist(item.id)}
                    className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {isOwner && (
            <form onSubmit={handleAddChecklist} className="flex gap-2">
              <input
                type="text"
                value={newChecklist}
                onChange={(e) => setNewChecklist(e.target.value)}
                placeholder="Tambah item checklist..."
                className="flex-1 text-sm rounded-xl border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={!newChecklist.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 text-sm font-medium disabled:opacity-50"
              >
                Tambah
              </button>
            </form>
          )}
        </div>
      )}

      {activeTab === 'comments' && (
        <div className="flex flex-col h-full space-y-4">
          <div className="flex-1 space-y-3 overflow-y-auto">
            {task.comments?.length > 0 ? (
              task.comments.map((comment) => (
                <div key={comment.id} className="flex gap-3 group">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                    {comment.user?.name?.substring(0, 2).toUpperCase() || 'U'}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-gray-900">{comment.user?.name}</span>
                        <span className="text-xs text-gray-400">
                          {comment.created_at ? format(new Date(comment.created_at), 'dd MMM, HH:mm') : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment.id)}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 p-1"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div className="mt-1 text-sm text-gray-700 bg-gray-50 p-3 rounded-xl border border-gray-100">
                      {comment.text}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center py-6 text-gray-400 text-sm">Belum ada komentar.</p>
            )}
          </div>

          <form onSubmit={handleAddComment} className="border-t border-gray-100 pt-3 flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Tulis komentar..."
              className="flex-1 text-sm rounded-xl border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!newComment.trim()}
              className="px-3.5 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-2.5">
          {task.histories?.length > 0 ? (
            task.histories.map((h) => (
              <div key={h.id} className="flex items-center justify-between text-xs bg-gray-50 px-3 py-2.5 rounded-xl border border-gray-100">
                <div>
                  <span className="font-semibold text-gray-800">{h.user?.name || 'User'}</span>{' '}
                  <span className="text-gray-600">melakukan aksi</span>{' '}
                  <span className="font-bold uppercase text-indigo-600">{h.action}</span>
                </div>
                <span className="text-gray-400">
                  {h.created_at ? format(new Date(h.created_at), 'dd MMM yyyy HH:mm') : ''}
                </span>
              </div>
            ))
          ) : (
            <p className="text-center py-8 text-gray-400 text-sm">Belum ada riwayat aktivitas.</p>
          )}
        </div>
      )}
    </div>
  );
}
