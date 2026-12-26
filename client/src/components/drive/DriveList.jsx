import { ArrowDownIcon, ArrowUpIcon, FolderIcon } from "lucide-react";
import { formatBytes, formatDate } from "../../assets/assets";
import { useApp } from "../../context/AppContext";
import { SectionLabel } from "../ui/SectionLabel";
import FileThumbnail from "./FileThumbnail";
import RowActions from "./RowActions";
import SelectCheckbox from "./SelectCheckbox";

// The first click on a column shows A-Z, the largest or the newest first
const COLUMNS = [
  { key: "name", label: "Name", firstDirection: "asc", className: "" },
  {
    key: "size",
    label: "Size",
    firstDirection: "desc",
    className: "hidden sm:table-cell w-28",
  },
  {
    key: "date",
    label: "Date",
    firstDirection: "desc",
    className: "hidden sm:table-cell w-36",
  },
];

// Folders have no size
const FOLDER_COLUMNS = COLUMNS.filter((column) => column.key !== "size");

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
const Row = ({
  item,
  picture,
  size,
  onOpen,
  isSelected,
  isSelecting,
  onToggle,
  children,
}) => {
  const date = formatDate(item.created_at);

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
            <p className="sm:hidden truncate text-xs text-slate-500">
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
        <td className="hidden sm:table-cell pr-3 text-xs text-slate-500 tabular-nums">
          {size}
        </td>
      )}
      <td className="hidden sm:table-cell pr-3 text-xs text-slate-500 tabular-nums">
        {date}
      </td>
      <td className="pr-3 text-right">{children}</td>
    </tr>
  );
};

const Section = ({ title, columns, children }) => {
  const { sortBy, setSortBy } = useApp();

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
                className="w-18 lg:w-40 pr-4 lg:pr-0 lg:pl-7.5 text-right lg:text-left text-xs font-semibold text-slate-500"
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

// The menus of the last rows on the page open upwards
const ROWS_OPENING_UP = 3;

const DriveList = ({
  folders,
  files,
  onOpen,
  onPreview,
  folderActions,
  fileActions,
  selection,
}) => (
  <div className="space-y-6">
    {folders.length > 0 && (
      <Section title="Folders" columns={FOLDER_COLUMNS}>
        {folders.map((folder, index) => (
          <Row
            key={folder.id}
            item={folder}
            onOpen={onOpen}
            isSelected={selection.isSelected("folder", folder)}
            isSelecting={selection.count > 0}
            onToggle={() => selection.toggle("folder", folder)}
            picture={
              <div className="size-9 shrink-0 rounded-lg bg-green-50 border border-green-100 flex items-center justify-center">
                <FolderIcon className="size-5 text-green-600 fill-green-200" />
              </div>
            }
          >
            <RowActions
              item={folder}
              prefersUp={
                files.length === 0 && index >= folders.length - ROWS_OPENING_UP
              }
              {...folderActions}
            />
          </Row>
        ))}
      </Section>
    )}
    {files.length > 0 && (
      <Section title="Files" columns={COLUMNS}>
        {files.map((file, index) => (
          <Row
            key={file.id}
            item={file}
            size={formatBytes(file.size)}
            onOpen={onPreview}
            isSelected={selection.isSelected("file", file)}
            isSelecting={selection.count > 0}
            onToggle={() => selection.toggle("file", file)}
            picture={
              <FileThumbnail
                file={file}
                className="size-9 rounded-lg"
                iconClassName="size-5"
              />
            }
          >
            <RowActions
              item={file}
              prefersUp={index >= files.length - ROWS_OPENING_UP}
              onPreview={onPreview}
              {...fileActions}
            />
          </Row>
        ))}
      </Section>
    )}
  </div>
);

export default DriveList;
