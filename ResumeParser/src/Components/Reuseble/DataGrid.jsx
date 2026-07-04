import { useMemo } from 'react'
import searchlogo from "../../assets/search.png"

/**
 * Reusable, config-driven data grid.
 *
 * Handles: header bar (title + count + search + optional action button),
 * loading state, empty state, and semantic <table> markup.
 * Callers own their data-fetching and just pass rows + column config in.
 *
 * @param {string} title                 Heading shown top-left (e.g. "Job Postings")
 * @param {string} itemLabel             Singular noun used in the count text (e.g. "Job")
 * @param {Array}  data                  Rows to render (already filtered by the caller)
 * @param {Array}  columns               [{ key, header, render?(row) }]
 * @param {string} keyField              Field on each row to use as the React key (default "id")
 * @param {boolean} loading              Shows a loading state instead of the table
 * @param {string} emptyMessage          Shown when data is empty and not loading
 * @param {string} searchTerm            Controlled search input value
 * @param {function} onSearchChange      (value) => void, called on every keystroke
 * @param {string} searchPlaceholder     Placeholder text for the search input
 * @param {node}   actions               Optional node rendered on the right of the header (e.g. an "Add" button)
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
}) {
  const count = data.length

  const countLabel = useMemo(
    () => `${count} ${itemLabel}${count !== 1 ? "s" : ""} found`,
    [count, itemLabel]
  )

  return (
    <div>
      <div className="flex flex-col sm:flex-row bg-blue-300 w-full gap-2 sm:gap-0 p-2 sm:p-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-center gap-1 sm:gap-2 p-1">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800">{title}</h1>
          {onSearchChange && (
            <p className="text-sm text-slate-800 sm:mt-1 sm:ml-10">{countLabel}</p>
          )}
        </div>

        {onSearchChange && (
          <div className="flex items-center justify-start sm:justify-end flex-1 p-1 gap-2 sm:gap-0">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="border-none bg-white rounded-lg h-8 flex-1 sm:flex-none sm:w-auto mr-0 sm:mr-2 outline-none focus:outline-none focus:ring-0 px-2"
              placeholder={searchPlaceholder}
            />
            <img src={searchlogo} alt="Search" className="h-8 w-8 shrink-0" />
            {actions}
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[200px]">
          <p className="text-slate-400 text-sm">Loading…</p>
        </div>
      ) : count === 0 ? (
        <div className="flex items-center justify-center min-h-[200px]">
          <p className="text-slate-400 text-sm">{emptyMessage}</p>
        </div>
      ) : (
        <table className="min-w-full bg-white border-2 border-gray-300">
          <thead className="bg-gray-200 text-gray-700">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="text-left px-3 py-2 font-semibold">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-gray-700">
            {data.map((row) => (
              <tr key={row[keyField]} className="border-t border-gray-200">
                {columns.map((col) => (
                  <td key={col.key} className="px-3 py-2">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default DataGrid
