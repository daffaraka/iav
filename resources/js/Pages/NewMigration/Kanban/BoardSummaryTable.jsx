import React from 'react';

const PRIORITY_ROWS = [
  { key: 'high', label: 'High', weight: 5, textClass: 'text-red-500' },
  { key: 'medium', label: 'Medium', weight: 3, textClass: 'text-amber-500' },
  { key: 'low', label: 'Low', weight: 1, textClass: 'text-emerald-500' },
];

export default function BoardSummaryTable({ tasks = [], boardWeight = 0 }) {
  const totalWeightedMax = tasks.reduce((acc, t) => {
    const row = PRIORITY_ROWS.find((r) => r.key === (t.priority || 'low'));
    return acc + (row ? row.weight : 1) * (t.recurrence_count || 1);
  }, 0);

  const computeRow = (priorityKey, weight) => {
    const matching = tasks.filter((t) => (t.priority || 'low') === priorityKey);
    const newCount = matching.filter((t) => t.column_id === 'new').length;
    const progressCount = matching.filter((t) => t.column_id === 'progress').length;
    const doneCount = matching.filter((t) => t.column_id === 'done').length;

    const completedWeight = matching.reduce((acc, t) => {
      if (t.recurrence) {
        const statuses = t.recurrence_statuses || {};
        const dates = t.occurrence_dates || [];
        const doneOcc = dates.filter((d) => statuses[d] === 'done').length;
        return acc + weight * doneOcc;
      }
      return t.column_id === 'done' ? acc + weight : acc;
    }, 0);

    const score =
      totalWeightedMax > 0
        ? boardWeight > 0
          ? ((completedWeight / totalWeightedMax) * Number(boardWeight)).toFixed(2)
          : ((completedWeight / totalWeightedMax) * 100).toFixed(1) + '%'
        : '0';

    return { newCount, progressCount, doneCount, score };
  };

  return (
    <div className="mb-5 bg-white dark:bg-gray-800/90 rounded-xl p-4 overflow-x-auto border-2 border-indigo-300/80 dark:border-indigo-500/50 shadow-md ring-2 ring-indigo-500/10 dark:ring-indigo-400/10">
      <table className="w-full text-sm text-left">
        <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-gray-50/70 dark:bg-gray-800/50">
          <tr>
            <th className="px-4 py-2 rounded-tl-lg">Priority</th>
            <th className="px-4 py-2">New</th>
            <th className="px-4 py-2">In Progress</th>
            <th className="px-4 py-2">Done</th>
            <th className="px-4 py-2 rounded-tr-lg">Score</th>
          </tr>
        </thead>
        <tbody className="text-gray-700 dark:text-gray-200 divide-y divide-gray-100 dark:divide-gray-800">
          {PRIORITY_ROWS.map((row) => {
            const stats = computeRow(row.key, row.weight);
            return (
              <tr key={row.key}>
                <td className={`px-4 py-2 font-semibold ${row.textClass}`}>
                  {row.label} <span className="text-[11px] text-gray-400">({row.weight})</span>
                </td>
                <td className="px-4 py-2">{stats.newCount}</td>
                <td className="px-4 py-2">{stats.progressCount}</td>
                <td className="px-4 py-2">{stats.doneCount}</td>
                <td className="px-4 py-2 font-bold">{stats.score}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
