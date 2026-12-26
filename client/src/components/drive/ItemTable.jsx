import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { formatDate } from "../../assets/assets";
import { useApp } from "../../context/AppContext";
import { SectionLabel } from "../ui/SectionLabel";
import SelectCheckbox from "./SelectCheckbox";

// The first click on a column shows A-Z, the largest or the newest first
const COLUMNS = [
  { key: "name", label: "Name", firstDirection: "asc", className: "" },
  {
    key: "size",
    label: "Size",
    firstDirection: "desc",
    className: "hidden @lg:table-cell w-28",
  },
  {
    key: "date",
    label: "Date",
    firstDirection: "desc",
    className: "hidden @lg:table-cell w-36",
  },
];

const ColumnHeader = ({ column, sortBy, onSort }) => {
  const [sortKey, direction] = sortBy.split("_");
  const isSorted = sortKey === column.key;
  const isAscending = direction === "asc";
  const Arrow = isAscending ? ArrowUpIcon : ArrowDownIcon;

  const handleClick = () => {
    const opposite = isAscending ? "desc" : "asc";
    onSort(`${column.key}_${isSorted ? opposite : column.firstDirection}`);
  };

  return (
    <th
      scope="col"
      aria-sort={
        isSorted ? (isAscending ? "ascending" : "descending") : undefined
      }
      className={`py-1.5 pr-3 text-left ${column.className}`}
    >
      <button
        type="button"
        onClick={handleClick}
        className={`-ml-2 inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-100 transition ${isSorted ? "text-green-600" : "text-slate-500 hover:text-slate-900"}`}
      >
        {column.label}
        {isSorted && <Arrow className="size-3.5" />}
      </button>
    </th>
  );
};

// The name button covers the whole row, so the row is clickable and focusable
export const ItemRow = ({
  item,
  date: isoDate,
  picture,
  size,
  onOpen,
  isSelected,
  isSelecting,
  onToggle,
  children,
}) => {
  const date = formatDate(isoDate);

  return (
    <tr
      className={`group relative [&>td]:border-t [&>td]:border-slate-200 [&>td]:transition-colors last:[&>td:first-child]:rounded-bl-2xl last:[&>td:last-child]:rounded-br-2xl ${isSelected ? "[&>td]:bg-green-50" : "hover:[&>td]:bg-slate-50"}`}
    >
      <td className="pl-4">
        <SelectCheckbox
          name={item.name}
          isSelected={isSelected}
          isAlwaysVisible={isSelecting}
          onToggle={onToggle}
          className="relative w-fit"
        />
      </td>
      <td className="py-2 pr-3">
        <div className="flex items-center gap-3">
          {picture}
          <div className="flex-1 min-w-0">
            <button
              type="button"
              title={item.name}
              onClick={() => onOpen(item)}
              className="block w-full truncate text-left text-sm font-medium text-slate-900 cursor-pointer outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-green-500"
            >
              {item.name}
            </button>
            <p className="@lg:hidden truncate text-xs text-slate-500">
              {size ? `${size} · ${date}` : date}
            </p>
            {item.uploader_name && (
              <p className="truncate text-xs text-slate-500">
                From:{" "}
                <span className="font-medium text-slate-700">
                  {item.uploader_name}
                </span>
              </p>
            )}
          </div>
        </div>
      </td>
      {size && (
        <td className="hidden @lg:table-cell pr-3 text-xs text-slate-500 tabular-nums">
          {size}
        </td>
      )}
      <td className="hidden @lg:table-cell pr-3 text-xs text-slate-500 tabular-nums">
        {date}
      </td>
      <td className="pr-3 text-right">{children}</td>
    </tr>
  );
};

// Room for three buttons and a menu, or only the menu on small screens
const ACTIONS_CLASS =
  "w-18 @2xl:w-40 pr-4 @2xl:pr-0 @2xl:pl-7.5 text-right @2xl:text-left";

// A table of folders, or of files, which also have a size
export const ItemTable = ({
  title,
  hasSize = false,
  dateLabel = "Date",
  actionsClassName = ACTIONS_CLASS,
  children,
}) => {
  const { sortBy, setSortBy } = useApp();
  const columns = COLUMNS.filter(({ key }) => hasSize || key !== "size").map(
    (column) =>
      column.key === "date" ? { ...column, label: dateLabel } : column,
  );

  return (
    <section>
      <SectionLabel>{title}</SectionLabel>
      <div className="bg-surface border border-slate-200 rounded-2xl">
        <table
          aria-label={title}
          className="w-full table-fixed border-separate border-spacing-0"
        >
          <thead>
            <tr>
              <th scope="col" className="w-12">
                <span className="sr-only">Select</span>
              </th>
              {columns.map((column) => (
                <ColumnHeader
                  key={column.key}
                  column={column}
                  sortBy={sortBy}
                  onSort={setSortBy}
                />
              ))}
              <th
                scope="col"
                className={`${actionsClassName} text-xs font-semibold text-slate-500`}
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </section>
  );
};
