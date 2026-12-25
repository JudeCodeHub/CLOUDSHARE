import { FolderIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { formatBytes, getFileIcon } from "../../assets/assets";

const iconButtonStyle =
  "p-1.5 rounded-lg text-slate-500 transition disabled:opacity-50";

const TrashCard = ({ item, kind, disabled, onRestore, onDelete }) => (
  <div className="flex items-center gap-3 p-4 bg-surface border border-slate-200 rounded-2xl">
    {kind === "folder" ? (
      <FolderIcon className="size-6 shrink-0 text-green-600" />
    ) : (
      <span className="shrink-0">{getFileIcon(item.mime_type)}</span>
    )}
    <div className="flex-1 min-w-0">
      <p
        title={item.name}
        className="truncate text-sm font-medium text-slate-900"
      >
        {item.name}
      </p>
      <p className="text-[11px] text-slate-500">
        {kind === "folder" ? "Folder" : formatBytes(item.size)}
      </p>
    </div>
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={disabled}
        aria-label={`Restore ${item.name}`}
        title="Restore"
        onClick={() => onRestore(kind, item)}
        className={`${iconButtonStyle} hover:text-green-600 hover:bg-green-50`}
      >
        <RotateCcwIcon className="size-4" />
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-label={`Delete ${item.name} permanently`}
        title="Delete permanently"
        onClick={() => onDelete(kind, item)}
        className={`${iconButtonStyle} hover:text-red-600 hover:bg-red-50`}
      >
        <Trash2Icon className="size-4" />
      </button>
    </div>
  </div>
);

export default TrashCard;
