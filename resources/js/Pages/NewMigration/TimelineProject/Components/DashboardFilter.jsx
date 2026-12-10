import React from 'react';
import { Target, Briefcase, Filter, ChevronDown, Search, X } from 'lucide-react';

export default function DashboardFilter({
  activeTab,
  setActiveTab,
  filterDepartment,
  setFilterDepartment,
  isDeptDropdownOpen,
  setIsDeptDropdownOpen,
  searchKpi,
  setSearchKpi,
  departments = [],
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl w-fit shadow-inner">
          <button
            type="button"
            className={`py-2 px-5 sm:px-6 text-sm font-bold transition-all duration-200 rounded-lg flex items-center gap-2 ${
              activeTab === 'wig'
                ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-sm ring-1 ring-slate-200/70 dark:ring-slate-600'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
            onClick={() => setActiveTab('wig')}
          >
            <Target
              size={17}
              className={activeTab === 'wig' ? 'text-brand-500' : 'opacity-70'}
            />
            WIG (Main Project)
          </button>
          <button
            type="button"
            className={`py-2 px-5 sm:px-6 text-sm font-bold transition-all duration-200 rounded-lg flex items-center gap-2 ${
              activeTab === 'program_kerja'
                ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-sm ring-1 ring-slate-200/70 dark:ring-slate-600'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
            onClick={() => setActiveTab('program_kerja')}
          >
            <Briefcase
              size={17}
              className={activeTab === 'program_kerja' ? 'text-brand-500' : 'opacity-70'}
            />
            Program Kerja
          </button>
        </div>

        {activeTab === 'wig' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDeptDropdownOpen(!isDeptDropdownOpen)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all shadow-sm ${
                  filterDepartment !== 'all'
                    ? 'bg-brand-50 dark:bg-brand-500/15 border-brand-300 dark:border-brand-500/40 text-brand-700 dark:text-brand-300'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700/70'
                }`}
              >
                <Filter size={15} className="text-brand-500" />
                <span>
                  {filterDepartment === 'all'
                    ? 'Semua Departemen'
                    : departments.find((d) => String(d.id) === String(filterDepartment))?.nama_dept ||
                      'Departemen'}
                </span>
                <ChevronDown
                  size={14}
                  className={`transition-transform ${isDeptDropdownOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {isDeptDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsDeptDropdownOpen(false)}
                  />
                  <div className="absolute left-0 mt-2 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 py-1 max-h-72 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setFilterDepartment('all');
                        setIsDeptDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                        filterDepartment === 'all'
                          ? 'bg-brand-50 dark:bg-brand-500/15 text-brand-600 dark:text-brand-400 font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      Semua Departemen
                    </button>
                    {departments.map((dept) => (
                      <button
                        type="button"
                        key={dept.id}
                        onClick={() => {
                          setFilterDepartment(String(dept.id));
                          setIsDeptDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-sm transition-colors border-t border-slate-100 dark:border-slate-700/60 ${
                          String(filterDepartment) === String(dept.id)
                            ? 'bg-brand-50 dark:bg-brand-500/15 text-brand-600 dark:text-brand-400 font-semibold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                        }`}
                      >
                        {dept.nama_dept}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {filterDepartment !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterDepartment('all')}
                className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:text-rose-500 transition-colors underline"
              >
                Reset
              </button>
            )}

            <div className="relative flex-1 min-w-[220px] sm:w-64">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={16}
              />
              <input
                type="text"
                placeholder="Cari project, board..."
                value={searchKpi}
                onChange={(e) => setSearchKpi(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 pl-10 pr-8 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all shadow-sm"
              />
              {searchKpi && (
                <button
                  type="button"
                  onClick={() => setSearchKpi('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
