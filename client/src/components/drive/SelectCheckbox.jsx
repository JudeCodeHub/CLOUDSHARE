import { CheckIcon } from "lucide-react";

// Shows on hover, and always once something is ticked or on touch screens.
// Its parent needs the class "group".
const SelectCheckbox = ({
  name,
  isSelected,
  isAlwaysVisible,
  onToggle,
  className = "",
}) => (
  <label
    className={`z-10 flex p-1 -m-1 cursor-pointer transition-opacity ${
      isAlwaysVisible
        ? ""
        : "pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:has-focus-visible:opacity-100"
    } ${className}`}
  >
    <input
      type="checkbox"
      aria-label={`Select ${name}`}
      checked={isSelected}
      onChange={onToggle}
      className="peer sr-only"
    />
    <span className="size-5 flex items-center justify-center rounded-md border border-slate-300 hover:border-brand bg-surface text-transparent peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-green-500 transition-colors">
      <CheckIcon className="size-3.5" strokeWidth={3} />
    </span>
  </label>
);

export default SelectCheckbox;
