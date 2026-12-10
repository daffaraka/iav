import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { Briefcase, Calendar, ArrowRight, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';

export default function TaskMyJobs({ auth, tasks = [] }) {
  return (
    <AuthenticatedLayout
      user={auth?.user}
      header={
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Briefcase className="text-indigo-600" size={22} />
            Tugas Saya ({tasks.length})
          </h2>
          <Link
            href="/timeline-project"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            Kembali ke Main Project
          </Link>
        </div>
      }
    >
      <Head title="Tugas Saya" />

      <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        {tasks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-800">Semua Tugas Selesai</h3>
            <p className="text-sm text-gray-500 mt-1">Tidak ada task aktif yang ditugaskan kepada Anda saat ini.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <Link
                key={task.id}
                href={`/kanban/board/${task.board_id}`}
                className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 uppercase">
                      {task.column_id}
                    </span>
                    <span className="text-[11px] font-bold uppercase text-gray-500">
                      {task.priority}
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                    {task.title}
                  </h4>
                  {task.board?.title && (
                    <p className="text-xs text-gray-500 mt-1">Board: {task.board.title}</p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Calendar size={12} />
                    {task.due_date ? format(new Date(task.due_date), 'dd MMM yyyy') : 'Tanpa deadline'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-indigo-600 font-semibold">
                    Buka Board <ArrowRight size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AuthenticatedLayout>
  );
}
