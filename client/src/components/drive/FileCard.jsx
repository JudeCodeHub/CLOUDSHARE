import { formatBytes, formatDate } from "../../assets/assets";
import { ItemDropdown } from "../ui/ItemDropdown";
import FileThumbnail from "./FileThumbnail";

const FileCard = ({ file, onPreview, ...actions }) => (
  <div className="group relative p-3 bg-surface border border-slate-200 hover:border-green-400 rounded-2xl transition-colors">
    <FileThumbnail
      file={file}
      className="h-32 rounded-xl"
      iconClassName="size-9"
    />
    <div className="flex items-center gap-1 mt-2 pl-1">
      <button
        type="button"
        title={file.name}
        onClick={() => onPreview(file)}
        className="flex-1 min-w-0 truncate text-left text-sm font-medium text-slate-900 cursor-pointer outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-green-500"
      >
        {file.name}
      </button>
      {/* After the name button, to stay clickable above its overlay */}
      <div className="relative">
        <ItemDropdown item={file} onPreview={onPreview} {...actions} />
      </div>
    </div>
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
