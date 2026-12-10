import React from 'react';
import { router } from '@inertiajs/react';
import { Calendar, Link2, Paperclip, Tag, Trash2, User, Users, Repeat } from 'lucide-react';

export default function CardModalSidebar({
  task,
  users = [],
  masterLabels = [],
  isOwner,
  onUpdateField,
  onDeleteTask,
}) {
  const attachedLabels = task.labels || [];
  const attachedLabelIds = attachedLabels.map((l) => l.master_label_id);
  const currentCollaboratorIds = (task.collaborators || []).map((c) => c.id);

  const handleToggleLabel = (masterLabelId) => {
    if (!isOwner) return;
    const existing = attachedLabels.find((l) => l.master_label_id === masterLabelId);
    if (existing) {
      router.delete(`/kanban/task-label/${existing.id}`, { preserveScroll: true });
    } else {
      router.post(
        '/kanban/task-label',
        { task_id: task.id, master_label_id: masterLabelId },
        { preserveScroll: true }
      );
    }
  };

  const handleToggleCollaborator = (userId) => {
    if (!isOwner) return;
    const next = currentCollaboratorIds.includes(userId)
      ? currentCollaboratorIds.filter((id) => id !== userId)
      : [...currentCollaboratorIds, userId];
    onUpdateField('collaborator_ids', next);
  };

  const handleAttachmentUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !isOwner) return;
    router.post(
      `/kanban/task/${task.id}`,
      { attachment: file },
      { forceFormData: true, preserveScroll: true }
    );
  };

  return (
    <div className="w-full md:w-72 bg-gray-50 p-5 flex flex-col gap-4 overflow-y-auto border-t md:border-t-0 md:border-l border-gray-100">
      <div>
        <label className="text-xs font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1.5">
          <User size={13} /> PIC
        </label>
        <select
          disabled={!isOwner}
          value={task.pic_id || ''}
          onChange={(e) => onUpdateField('pic_id', e.target.value || null)}
          className="w-full text-sm rounded-xl border-gray-200 bg-white"
        >
          <option value="">Unassigned</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Status</label>
          <select
            disabled={!isOwner}
            value={task.column_id}
            onChange={(e) => onUpdateField('column_id', e.target.value)}
            className="w-full text-xs rounded-xl border-gray-200 bg-white"
          >
            <option value="new">New</option>
            <option value="progress">Progress</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Priority</label>
          <select
            disabled={!isOwner}
            value={task.priority || 'low'}
            onChange={(e) => onUpdateField('priority', e.target.value)}
            className="w-full text-xs rounded-xl border-gray-200 bg-white"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1.5">
          <Repeat size={13} /> Pengulangan
        </label>
        <select
          disabled={!isOwner}
          value={task.recurrence || ''}
          onChange={(e) => onUpdateField('recurrence', e.target.value || null)}
          className="w-full text-xs rounded-xl border-gray-200 bg-white"
        >
          <option value="">Tidak Berulang</option>
          <option value="daily">Harian</option>
          <option value="weekly">Mingguan</option>
          <option value="monthly">Bulanan</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[11px] font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
            <Calendar size={12} /> Request
          </label>
          <input
            type="date"
            disabled={!isOwner}
            value={task.request_date ? String(task.request_date).substring(0, 10) : ''}
            onChange={(e) => onUpdateField('request_date', e.target.value || null)}
            className="w-full text-xs rounded-xl border-gray-200 bg-white"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
            <Calendar size={12} /> Due Date
          </label>
          <input
            type="date"
            disabled={!isOwner}
            value={task.due_date ? String(task.due_date).substring(0, 10) : ''}
            onChange={(e) => onUpdateField('due_date', e.target.value || null)}
            className="w-full text-xs rounded-xl border-gray-200 bg-white"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1.5">
          <Link2 size={13} /> Link Dokumen
        </label>
        <input
          type="url"
          disabled={!isOwner}
          key={`doc-${task.id}`}
          defaultValue={task.document_link || ''}
          onBlur={(e) => {
            if (e.target.value !== (task.document_link || '')) {
              onUpdateField('document_link', e.target.value || null);
            }
          }}
          placeholder="https://..."
          className="w-full text-xs rounded-xl border-gray-200 bg-white"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1.5">
          <Paperclip size={13} /> Lampiran
        </label>
        {task.attachment && (
          <a
            href={`/storage/${task.attachment}`}
            target="_blank"
            rel="noreferrer"
            className="block text-xs text-indigo-600 hover:underline mb-1.5 truncate"
          >
            Lihat Lampiran Tersimpan
          </a>
        )}
        {isOwner && (
          <input
            type="file"
            onChange={handleAttachmentUpload}
            className="w-full text-[11px] text-gray-600 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700"
          />
        )}
      </div>

      {masterLabels.length > 0 && (
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 flex items-center gap-1.5">
            <Tag size={13} /> Labels
          </label>
          <div className="flex flex-wrap gap-1.5">
            {masterLabels.map((lbl) => {
              const active = attachedLabelIds.includes(lbl.id);
              return (
                <button
                  key={lbl.id}
                  type="button"
                  disabled={!isOwner}
                  onClick={() => handleToggleLabel(lbl.id)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-all ${
                    active ? 'text-white border-transparent' : 'bg-white text-gray-600 border-gray-200'
                  }`}
                  style={active ? { backgroundColor: lbl.color || '#3b82f6' } : {}}
                >
                  {lbl.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 flex items-center gap-1.5">
          <Users size={13} /> Kolaborator
        </label>
        <div className="max-h-28 overflow-y-auto bg-white border border-gray-200 rounded-xl p-2 space-y-1">
          {users.map((u) => (
            <label key={u.id} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                disabled={!isOwner}
                checked={currentCollaboratorIds.includes(u.id)}
                onChange={() => handleToggleCollaborator(u.id)}
                className="rounded border-gray-300 text-indigo-600"
              />
              <span className="truncate">{u.name}</span>
            </label>
          ))}
        </div>
      </div>

      {isOwner && (
        <div className="mt-auto pt-3 border-t border-gray-200">
          <button
            type="button"
            onClick={onDeleteTask}
            className="w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors flex items-center justify-center gap-2 font-medium"
          >
            <Trash2 size={15} /> Hapus Task
          </button>
        </div>
      )}
    </div>
  );
}
