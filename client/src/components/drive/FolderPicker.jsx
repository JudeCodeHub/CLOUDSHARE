import { useState } from "react";
import { ChevronRightIcon, HardDriveIcon } from "lucide-react";
import FolderSymbol from "../folder/FolderSymbol";

const INDENT = 38;

// Straight under the folder icon of the level above
const getLineLeft = (level) => level * INDENT + 2;

const getAncestorIds = (options, id) => {
  const parentId = options.find((option) => option.id === id)?.parentId;
  return parentId ? [parentId, ...getAncestorIds(options, parentId)] : [];
};

const isLastSibling = (options, option) =>
  options.findLast((o) => o.parentId === option.parentId) === option;

// The lines that connect a folder with the folder it is in
const TreeLines = ({ options, option, hasLineBelow }) => {
  const { id, depth, hasChildren } = option;
  // Lines that go on to a folder further down
  const passingLevels = [id, ...getAncestorIds(options, id)]
    .map((itemId) => options.find((o) => o.id === itemId))
    .filter((item) => item.depth > 0 && !isLastSibling(options, item))
    .map((item) => item.depth);

  return (
    <span aria-hidden="true" className="absolute inset-0 pointer-events-none">
      {passingLevels.map((level) => (
        <span
          key={level}
          style={{ left: getLineLeft(level) }}
          className="absolute inset-y-0 border-l border-slate-300"
        />
      ))}
      {depth > 0 && (
        <span
          style={{ left: getLineLeft(depth), width: hasChildren ? 4 : 20 }}
          className="absolute top-0 h-1/2 border-l border-b border-slate-300 rounded-bl-md"
        />
      )}
      {hasLineBelow && (
        <span
          style={{ left: getLineLeft(depth + 1) }}
          className="absolute top-[calc(50%+10px)] bottom-0 border-l border-slate-300"
        />
      )}
    </span>
  );
};

const Row = ({
  option,
  isOpen,
  isSelected,
  isCurrent,
  lines,
  onToggle,
  onSelect,
}) => {
  const { id, name, depth, hasChildren } = option;
  // Covers the whole row of a root folder, but starts at a subfolder's icon
  const isRoot = depth === 0;
  const highlight = isSelected
    ? "bg-green-200 text-green-900 dark:text-green-700 font-medium"
    : "text-slate-700 hover:bg-slate-100";

  return (
    <div
      style={{ paddingLeft: depth * INDENT }}
      className={`relative flex items-center rounded-lg text-sm transition ${isRoot ? highlight : ""}`}
    >
      {lines}
      {hasChildren ? (
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`Folders in ${name}`}
          onClick={onToggle}
          className="shrink-0 self-stretch flex items-center px-1 cursor-pointer"
        >
          <ChevronRightIcon
            className={`size-4 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`}
          />
        </button>
      ) : (
        <span
          onClick={isRoot ? onSelect : undefined}
          className={`shrink-0 self-stretch w-6 ${isRoot ? "cursor-pointer" : ""}`}
        />
      )}
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={onSelect}
        className={`flex-1 min-w-0 flex items-center gap-2.5 pl-2 pr-3 py-2.5 rounded-lg text-left cursor-pointer transition ${isRoot ? "" : highlight}`}
      >
        {id ? (
          <FolderSymbol folder={option} className="size-4" />
        ) : (
          <HardDriveIcon className="size-4 shrink-0" />
        )}
        <span className="truncate">{name}</span>
        {isCurrent && (
          <span className="ml-auto shrink-0 text-xs font-normal text-slate-500">
            Current location
          </span>
        )}
      </button>
    </div>
  );
};

// A folder tree to choose one folder from. The option without an id is My Drive.
const FolderPicker = ({
  options,
  value,
  onChange,
  currentId,
  className = "max-h-72",
}) => {
  // Starts closed, except for the way to the chosen folder
  const [openIds, setOpenIds] = useState(() => getAncestorIds(options, value));
  const visible = options.filter((option) =>
    getAncestorIds(options, option.id).every((id) => openIds.includes(id)),
  );

  // Only one folder per level is open, so opening one closes the others
  const toggle = (id) => {
    const ancestorIds = getAncestorIds(options, id);
    setOpenIds(openIds.includes(id) ? ancestorIds : [...ancestorIds, id]);
  };

  // A click also opens or closes the folder, but never closes it while choosing it
  const select = ({ id, hasChildren }) => {
    if (hasChildren && (id === value || !openIds.includes(id))) toggle(id);
    onChange(id);
  };

  return (
    <div
      className={`overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-xl border border-slate-200 p-1.5 ${className}`}
    >
      {visible.map((option) => (
        <Row
          key={option.id ?? "root"}
          option={option}
          isOpen={openIds.includes(option.id)}
          isSelected={option.id === value}
          isCurrent={option.id === currentId}
          lines={
            <TreeLines
              options={options}
              option={option}
              hasLineBelow={
                option.id ? openIds.includes(option.id) : options.length > 1
              }
            />
          }
          onToggle={() => toggle(option.id)}
          onSelect={() => select(option)}
        />
      ))}
    </div>
  );
};

export default FolderPicker;
