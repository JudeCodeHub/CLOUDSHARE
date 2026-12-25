import { ArrowUpDownIcon } from "lucide-react";
import { SORT_OPTIONS } from "../../assets/assets";
import { useApp } from "../../context/AppContext";
import { Dropdown, DropdownItem } from "../ui/Dropdown";

const SortMenu = () => {
  const { sortBy, setSortBy } = useApp();

  return (
    <Dropdown
      trigger={
        <button
          type="button"
          aria-label="Sort"
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition"
        >
          <ArrowUpDownIcon className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden sm:inline">Sort</span>
        </button>
      }
    >
      {SORT_OPTIONS.map(({ value, label }) => (
        <DropdownItem key={value} onClick={() => setSortBy(value)}>
          <span
            className={sortBy === value ? "text-green-600 font-semibold" : ""}
          >
            {label}
          </span>
        </DropdownItem>
      ))}
    </Dropdown>
  );
};

export default SortMenu;
