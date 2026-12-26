import { formatBytes, formatDate } from "../../assets/assets";
import { ItemDropdown } from "../ui/ItemDropdown";
import FileThumbnail from "./FileThumbnail";
import SelectCheckbox from "./SelectCheckbox";

const FileCard = ({
  file,
  onPreview,
  isSelected,
  isSelecting,
  onToggle,
  ...actions
}) => (
  <div
    className={`group relative p-3 border hover:border-green-400 rounded-2xl transition-colors ${isSelected ? "bg-green-50 border-green-500" : "bg-surface border-slate-200"}`}
  >
    <FileThumbnail
      file={file}
      className="h-32 rounded-xl"
      iconClassName="size-9"
    />
    <div className="flex items-center gap-1 mt-2 pl-1">
      <button
        type="button"
        title={file.name}
        aria-pressed={isSelecting ? isSelected : undefined}
        onClick={() => (isSelecting ? onToggle() : onPreview(file))}
        className="flex-1 min-w-0 truncate text-left text-sm font-medium text-slate-900 cursor-pointer outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-green-500"
      >
        {file.name}
      </button>
      {/* After the name button, to stay clickable above its overlay */}
      <div className={isSelecting ? "invisible" : "relative"}>
        <ItemDropdown item={file} onPreview={onPreview} {...actions} />
      </div>
    </div>
    <SelectCheckbox
      name={file.name}
      isSelected={isSelected}
      isAlwaysVisible={isSelecting}
      onToggle={onToggle}
      className="absolute top-5 right-5"
    />
    <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
      <span>{formatBytes(file.size)}</span>
      <span>{formatDate(file.created_at)}</span>
    </div>
    {file.uploader_name && (
      <p
        title={file.uploader_name}
        className="mt-1 px-1 truncate text-[11px] text-slate-500"
      >
        From:{" "}
        <span className="font-medium text-slate-700">{file.uploader_name}</span>
      </p>
    )}
  </div>
);

export default FileCard;
