import {
  CircleSlashIcon,
  CopyIcon,
  Edit2Icon,
  FolderOpenIcon,
  MoreVerticalIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  copyLink,
  formatBytes,
  formatDate,
  getRequestUrl,
} from "../../assets/assets";
import { Detail } from "../ui/Detail";
import { Dropdown, DropdownItem } from "../ui/Dropdown";

const STATUS = {
  open: ["Open", "bg-green-50 text-green-700 border-green-200"],
  closed: ["Closed", "bg-slate-100 text-slate-600 border-slate-200"],
  expired: ["Deadline passed", "bg-amber-50 text-amber-700 border-amber-200"],
  in_trash: ["Folder in trash", "bg-red-50 text-red-700 border-red-200"],
};

const RequestCard = ({ request, onEdit, onToggle, onDelete }) => {
  const [statusLabel, statusStyle] = STATUS[request.status];

  return (
    <div className="p-4 bg-white border border-slate-200 rounded-2xl">
      <div className="flex items-center gap-2.5">
        <h2
          title={request.title}
          className="flex-1 min-w-0 truncate text-sm font-semibold text-slate-900"
        >
          {request.title}
        </h2>
        <span
          className={`shrink-0 px-2 py-0.5 rounded-full border text-[11px] font-medium ${statusStyle}`}
        >
          {statusLabel}
        </span>
        <Dropdown
          trigger={
            <button
              type="button"
              aria-label={`Actions for ${request.title}`}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            >
              <MoreVerticalIcon className="size-4" />
            </button>
          }
        >
          <DropdownItem icon={Edit2Icon} onClick={() => onEdit(request)}>
            Edit
          </DropdownItem>
          {request.status === "open" && (
            <DropdownItem
              icon={CircleSlashIcon}
              onClick={() => onToggle(request, true)}
            >
              Close
            </DropdownItem>
          )}
          {request.status === "closed" && (
            <DropdownItem
              icon={RotateCcwIcon}
              onClick={() => onToggle(request, false)}
            >
              Reopen
            </DropdownItem>
          )}
          <DropdownItem
            icon={Trash2Icon}
            danger
            onClick={() => onDelete(request)}
          >
            Delete
          </DropdownItem>
        </Dropdown>
      </div>

      <div className="mt-3 space-y-1 text-xs text-slate-500">
        <Detail label="Files">
          {request.file_count}
          {request.file_count > 0 && ` · ${formatBytes(request.total_size)}`}
        </Detail>
        <Detail label="Deadline">
          {request.expires_at ? formatDate(request.expires_at) : "None"}
        </Detail>
        <Detail label="Created">{formatDate(request.created_at)}</Detail>
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-xs font-medium">
        <button
          type="button"
          onClick={() => copyLink(getRequestUrl(request.token))}
          className="flex items-center gap-1.5 text-green-600 hover:text-green-700 transition"
        >
          <CopyIcon className="size-3.5" />
          Copy Link
        </button>
        {request.status !== "in_trash" && (
          <Link
            to={`/drive/${request.folder_id}`}
            className="flex items-center gap-1.5 text-slate-500 hover:text-green-600 transition"
          >
            <FolderOpenIcon className="size-3.5" />
            Open folder
          </Link>
        )}
      </div>
    </div>
  );
};

export default RequestCard;
