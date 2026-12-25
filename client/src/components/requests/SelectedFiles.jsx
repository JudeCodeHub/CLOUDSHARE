import { XIcon } from "lucide-react";
import { formatBytes, getFileIcon } from "../../assets/assets";

const SelectedFiles = ({ files, isTooBig, disabled, onRemove }) => (
  <ul className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-200">
    {files.map((file, index) => (
      <li key={index} className="flex items-center gap-3 px-3.5 py-2.5">
        <span className="shrink-0">{getFileIcon(file.type, "size-5")}</span>
        <div className="flex-1 min-w-0">
          <p title={file.name} className="truncate text-sm text-slate-900">
            {file.name}
          </p>
          <p
            className={`text-xs ${isTooBig(file) ? "text-red-600" : "text-slate-500"}`}
          >
            {formatBytes(file.size)}
            {isTooBig(file) && " · Too big to send"}
          </p>
        </div>
        <button
          type="button"
          aria-label={`Remove ${file.name}`}
          disabled={disabled}
          onClick={() => onRemove(index)}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition"
        >
          <XIcon className="size-4" />
        </button>
      </li>
    ))}
  </ul>
);

export default SelectedFiles;
