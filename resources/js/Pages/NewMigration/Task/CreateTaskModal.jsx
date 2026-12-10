import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { X, Calendar, User, AlignLeft, Link2, Paperclip, Repeat, Users, Tag } from 'lucide-react';

export default function CreateTaskModal({
  isOpen,
  onClose,
  users = [],
  masterLabels = [],
  boardId,
  initialColumn = 'new',
  defaultRecurring = false,
}) {
  const [collabSearch, setCollabSearch] = useState('');

  const { data, setData, post, processing, errors, reset } = useForm({
    board_id: boardId || '',
    title: '',
    description: '',
    priority: 'low',
    column_id: initialColumn || 'new',
    pic_id: '',
    request_date: new Date().toISOString().split('T')[0],
    due_date: '',
    document_link: '',
    recurrence: defaultRecurring ? 'weekly' : '',
    attachment: null,
    collaborator_ids: [],
    label_ids: [],
  });

  useEffect(() => {
    if (isOpen) {
      setData((prev) => ({
        ...prev,
        board_id: boardId || '',
        column_id: initialColumn || 'new',
        priority: 'low',
        recurrence: defaultRecurring ? 'weekly' : '',
      }));
    }
  }, [isOpen, boardId, initialColumn, defaultRecurring]);

  if (!isOpen) return null;

  const toggleSelection = (field, id) => {
    const current = data[field] || [];
    const exists = current.includes(id);
    setData(field, exists ? current.filter((item) => item !== id) : [...current, id]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    post('/kanban/task', {
      forceFormData: true,
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  const filteredUsers = users.filter((u) =>
    u.name?.toLowerCase().includes(collabSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h2 className="text-lg font-bold text-gray-900">Buat Task Baru</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-gray-200 text-gray-500">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Judul Task <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={data.title}
                  onChange={(e) => setData('title', e.target.value)}
                  className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Apa yang perlu dikerjakan?"
                  required
                />
                {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                  <AlignLeft size={14} className="text-gray-400" /> Deskripsi
                </label>
                <textarea
                  value={data.description}
                  onChange={(e) => setData('description', e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Detail pekerjaan..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                  <select
                    value={data.priority}
                    onChange={(e) => setData('priority', e.target.value)}
                    className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="low">Low (1)</option>
                    <option value="medium">Medium (3)</option>
                    <option value="high">High (5)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kolom</label>
                  <select
                    value={data.column_id}
                    onChange={(e) => setData('column_id', e.target.value)}
                    className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="new">New</option>
                    <option value="progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                  <Repeat size={14} className="text-gray-400" /> Pengulangan (Opsional)
                </label>
                <select
                  value={data.recurrence}
                  onChange={(e) => setData('recurrence', e.target.value)}
                  className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="">Tidak Berulang (Task Biasa)</option>
                  <option value="daily">Harian (Daily)</option>
                  <option value="weekly">Mingguan (Weekly)</option>
                  <option value="monthly">Bulanan (Monthly)</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                  <User size={14} className="text-gray-400" /> PIC
                </label>
                <select
                  value={data.pic_id}
                  onChange={(e) => setData('pic_id', e.target.value)}
                  className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="">-- Pembuat Task (Saya) --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                    <Calendar size={14} className="text-gray-400" /> Request Date
                  </label>
                  <input
                    type="date"
                    value={data.request_date}
                    onChange={(e) => setData('request_date', e.target.value)}
                    className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                    <Calendar size={14} className="text-gray-400" /> Due Date
                  </label>
                  <input
                    type="date"
                    value={data.due_date}
                    onChange={(e) => setData('due_date', e.target.value)}
                    className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                  <Link2 size={14} className="text-gray-400" /> Link Dokumen
                </label>
                <input
                  type="url"
                  value={data.document_link}
                  onChange={(e) => setData('document_link', e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border-gray-300 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                  <Paperclip size={14} className="text-gray-400" /> Lampiran File
                </label>
                <input
                  type="file"
                  onChange={(e) => setData('attachment', e.target.files[0] || null)}
                  className="w-full text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {errors.attachment && <p className="mt-1 text-xs text-red-500">{errors.attachment}</p>}
              </div>
            </div>
          </div>

          {masterLabels.length > 0 && (
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-2">
                <Tag size={14} className="text-gray-400" /> Labels
              </label>
              <div className="flex flex-wrap gap-2">
                {masterLabels.map((lbl) => {
                  const selected = data.label_ids.includes(lbl.id);
                  return (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => toggleSelection('label_ids', lbl.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                        selected ? 'text-white border-transparent shadow-sm' : 'bg-white text-gray-600 border-gray-300'
                      }`}
                      style={selected ? { backgroundColor: lbl.color || '#3b82f6' } : {}}
                    >
                      {lbl.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-2">
              <Users size={14} className="text-gray-400" /> Kolaborator ({data.collaborator_ids.length} dipilih)
            </label>
            <input
              type="text"
              value={collabSearch}
              onChange={(e) => setCollabSearch(e.target.value)}
              placeholder="Cari nama kolaborator..."
              className="w-full rounded-xl border-gray-300 text-xs mb-2"
            />
            <div className="max-h-28 overflow-y-auto border border-gray-200 rounded-xl p-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {filteredUsers.map((u) => {
                const checked = data.collaborator_ids.includes(u.id);
                return (
                  <label
                    key={u.id}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer ${
                      checked ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelection('collaborator_ids', u.id)}
                      className="rounded border-gray-300 text-indigo-600"
                    />
                    <span className="truncate">{u.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-50"
            >
              {processing ? 'Menyimpan...' : 'Buat Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
