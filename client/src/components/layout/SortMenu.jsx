import { ArrowUpDownIcon } from "lucide-react";
import { SORT_OPTIONS } from "../../assets/assets";
import { useApp } from "../../context/AppContext";
import { SelectMenu } from "../ui/SelectMenu";

const SortMenu = () => {
  const { sortBy, setSortBy } = useApp();

  return (
    <SelectMenu
      aria-label="Sort"
      icon={ArrowUpDownIcon}
      value={sortBy}
      options={SORT_OPTIONS}
      onChange={setSortBy}
      minWidth={190}
      className="h-8.5 px-3 sm:w-47.5 rounded-xl bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
      valueClassName="hidden sm:block"
    />
  );
};

export default SortMenu;
