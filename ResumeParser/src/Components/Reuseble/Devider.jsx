/**
 * Reusable section divider — a horizontal rule with an optional centered label.
 * Use to visually separate groups of fields in long forms.
 *
 * @param {string} label  Optional text shown in the middle of the divider
 */
function Divider({ label }) {
  return (
    <div className="flex items-center gap-3 my-6">
      <div className="flex-1 h-px bg-gray-300" />
      {label && (
        <span className="text-xs font-semibold uppercase text-gray-500 tracking-wide whitespace-nowrap">
          {label}
        </span>
      )}
      <div className="flex-1 h-px bg-gray-300" />
    </div>
  )
}

export default Divider
