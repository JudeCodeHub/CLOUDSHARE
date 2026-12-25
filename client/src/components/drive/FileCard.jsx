import { format } from "date-fns";
import { formatBytes, getFileIcon } from "../../assets/assets";
import { ItemDropdown } from "../ui/ItemDropdown";

const FileCard = ({ file, onPreview, ...actions }) => (
  <div className="group relative p-4 bg-white border border-slate-200 hover:border-green-400 rounded-2xl transition-colors">
    <div className="size-11.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
      {getFileIcon(file.mime_type)}
    </div>
    <button
      type="button"
      title={file.name}
      onClick={() => onPreview(file)}
      className="block w-full mt-3 truncate text-left text-sm font-medium text-slate-900 cursor-pointer outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-green-500"
    >
      {file.name}
    </button>
    <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-slate-500">
      <span>{formatBytes(file.size)}</span>
      <span>{format(new Date(file.created_at), "MMM d, yyyy")}</span>
    </div>
    {/* Last in the card so it stays clickable above the name button's overlay */}
    <div className="absolute top-4 right-4">
      <ItemDropdown item={file} onPreview={onPreview} {...actions} />
    </div>
  </div>
);

export default FileCard;
