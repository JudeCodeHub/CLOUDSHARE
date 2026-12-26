import { DownloadIcon, FolderInputIcon, Trash2Icon, XIcon } from "lucide-react";

const BarButton = ({ icon: Icon, label, danger = false, onClick }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition ${
      danger
        ? "text-red-600 hover:bg-red-50 hover:text-red-700"
        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
    }`}
  >
    <Icon className="size-4 shrink-0" />
    <span className="hidden xl:inline">{label}</span>
  </button>
);

// Takes the place of the folder path while selecting
const SelectionBar = ({ selection, onDownload, onMove, onTrash }) => (
  <div
    role="toolbar"
    aria-label="Selected items"
    className="flex-1 min-w-0 flex flex-wrap items-center gap-x-1 px-1.5 py-0.5 bg-surface border border-green-500 rounded-lg animate-fade-in"
  >
    <button
      type="button"
      aria-label="Stop selecting"
      title="Stop selecting"
      onClick={selection.clear}
      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition"
    >
      <XIcon className="size-4" />
    </button>
    <p
      role="status"
      className="px-1 text-sm font-semibold text-slate-900 whitespace-nowrap tabular-nums"
    >
      {selection.count} selected
    </p>
    {!selection.isAll && (
      <button
        type="button"
        onClick={selection.selectAll}
        className="px-2 py-1.5 rounded-lg text-sm font-medium text-green-600 hover:text-green-700 cursor-pointer transition"
      >
        Select all
      </button>
    )}
    <div className="flex items-center gap-1 ml-auto">
      <BarButton icon={DownloadIcon} label="Download" onClick={onDownload} />
      <BarButton icon={FolderInputIcon} label="Move to..." onClick={onMove} />
      <BarButton
        icon={Trash2Icon}
        label="Move to trash"
        danger
        onClick={onTrash}
      />
    </div>
  </div>
);

export default SelectionBar;
