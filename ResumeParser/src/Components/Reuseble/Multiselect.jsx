import { useState, useRef, useEffect } from "react"

/**
 * Reusable multi-select dropdown.
 * Renders as a button showing a summary of what's selected; clicking it
 * opens a checkbox list. Selection is controlled — caller owns the array
 * of selected ids.
 *
 * @param {Array}  options       [{ id, name }]
 * @param {Array}  selected      Array of currently selected ids
 * @param {function} onChange   (newSelectedIdsArray) => void
 * @param {string} placeholder  Text shown when nothing is selected
 * @param {string} className    Extra classes for the trigger button (e.g. to match sibling inputs)
 */
function MultiSelect({ options = [], selected = [], onChange, placeholder = "Select…", className = "" }) {
    const [open, setOpen] = useState(false)
    const containerRef = useRef(null)

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    const toggleOption = (id) => {
        const idStr = String(id)
        const isSelected = selected.map(String).includes(idStr)
        if (isSelected) {
            onChange(selected.filter((s) => String(s) !== idStr))
        } else {
            onChange([...selected, id])
        }
    }

    const selectedNames = options
        .filter((opt) => selected.map(String).includes(String(opt.id)))
        .map((opt) => opt.name)

    const summary = selectedNames.length === 0
        ? placeholder
        : selectedNames.length <= 2
            ? selectedNames.join(", ")
            : `${selectedNames.length} selected`

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className={`w-full text-left border border-gray-300 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 ${className}`}
            >
                <span className={selectedNames.length === 0 ? "text-gray-400" : "text-gray-800"}>
                    {summary}
                </span>
            </button>

            {open && (
                <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-gray-300 rounded-md shadow-lg">
                    {options.length === 0 ? (
                        <p className="text-sm text-gray-400 px-3 py-2">No options available.</p>
                    ) : (
                        options.map((opt) => {
                            const checked = selected.map(String).includes(String(opt.id))
                            return (
                                <label
                                    key={opt.id}
                                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleOption(opt.id)}
                                    />
                                    {opt.name}
                                </label>
                            )
                        })
                    )}
                </div>
            )}
        </div>
    )
}

export default MultiSelect
