import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  CheckIcon,
} from "lucide-react";
import { SORT_FIELDS } from "../../assets/assets";
import { useApp } from "../../context/AppContext";
import { Dropdown } from "../ui/Dropdown";

const Group = ({ title, options, value, onChoose }) => (
  <div role="group" aria-label={title}>
    <p className="px-4 pt-1.5 pb-1 text-xs font-medium text-slate-500">
      {title}
    </p>
    {options.map((option) => {
      const isChosen = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={isChosen}
          onClick={() => onChoose(option)}
          className={`w-full flex items-center justify-between gap-2 px-4 py-2 text-sm text-left cursor-pointer transition ${isChosen ? "font-medium text-green-600" : "text-slate-700"} hover:bg-slate-100`}
        >
          {option.label}
          {isChosen && <CheckIcon className="size-4 shrink-0" />}
        </button>
      );
    })}
  </div>
);

// What to sort by, and below it the order
const SortMenu = ({ align }) => {
  const { sortBy, setSortBy } = useApp();
  const [key, direction] = sortBy.split("_");
  const field = SORT_FIELDS.find((option) => option.value === key);
  const Icon =
    direction === "asc" ? ArrowUpNarrowWideIcon : ArrowDownWideNarrowIcon;

  return (
    <Dropdown
      align={align}
      className="w-44!"
      trigger={
        <button
          type="button"
          aria-label={`Sort by ${field.label}`}
          title="Sort"
          className="h-9 inline-flex items-center gap-2 px-2.5 bg-surface border border-slate-300 hover:border-green-500 rounded-lg text-sm font-medium text-slate-700 cursor-pointer transition-colors"
        >
          <Icon className="size-4 shrink-0 text-green-600" />
          <span className="hidden sm:inline">{field.label}</span>
        </button>
      }
    >
      <Group
        title="Sort by"
        options={SORT_FIELDS}
        value={key}
        onChoose={(option) =>
          option.value !== key &&
          setSortBy(`${option.value}_${option.orders[0].value}`)
        }
      />
      <div className="my-1.5 border-t border-slate-200" />
      <Group
        title="Order"
        options={field.orders}
        value={direction}
        onChoose={(option) => setSortBy(`${key}_${option.value}`)}
      />
    </Dropdown>
  );
};

export default SortMenu;
