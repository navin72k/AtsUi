import { useMemo } from 'react'

/**
 * Reusable, enterprise-ready config-driven data grid with polished modern UI.
 */
function DataGrid({
  title,
  itemLabel = "item",
  data = [],
  columns = [],
  keyField = "id",
  loading = false,
  emptyMessage = "No records found.",
  searchTerm,
  onSearchChange,
  searchPlaceholder = "Search...",
  actions,
  headerVariant = "dark",
}) {
  const count = data.length
  const isLightHeader = headerVariant === "light"

  const countLabel = useMemo(
    () => `${count} ${itemLabel}${count !== 1 ? "s" : ""} found`,
    [count, itemLabel]
  )

  return (
    <div className="w-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">

      {/* Grid Top Control Action Bar */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between p-5 gap-4 ${isLightHeader ? "bg-white border-b border-slate-200" : "bg-slate-900 border-b border-slate-100"}`}>
        <div>
          <h1 className={`text-xl font-extrabold tracking-tight ${isLightHeader ? "text-slate-900" : "text-white"}`}>{title}</h1>
          {onSearchChange && (
            <p className="text-xs font-semibold text-indigo-600 mt-0.5">{countLabel}</p>
          )}
        </div>

        {onSearchChange && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            {/* Embedded Search Group */}
            <div className="relative flex-1 md:w-72">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {/* FIXED: Added missing 'M' path initialization below */}
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 outline-none transition duration-150 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100/50"
                placeholder={searchPlaceholder}
              />
            </div>
            {actions && <div className="shrink-0 flex items-center">{actions}</div>}
          </div>
        )}
      </div>

      {/* Main Content Body Conditionals */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] p-8">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-slate-500 text-sm font-medium animate-pulse">Retrieving records...</p>
        </div>
      ) : count === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] p-8 text-center">
          <div className="p-3 bg-slate-50 text-slate-400 rounded-full mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4a2 2 0 012-2m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293H9.414a1 1 0 01-.707-.293L6.293 13.293A1 1 0 005.586 13H4" />
            </svg>
          </div>
          <p className="text-slate-500 text-sm font-medium">{emptyMessage}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                {columns.map((col) => (
                  <th key={col.key} className="px-6 py-3.5 font-semibold">
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {data.map((row) => (
                <tr key={row[keyField]} className="hover:bg-indigo-50/30 transition-colors duration-150">
                  {columns.map((col) => (
                    <td key={col.key} className="px-6 py-4 align-middle">
                      {col.render ? col.render(row) : (
                        <span className="font-medium text-slate-900">{row[col.key] || '—'}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default DataGrid