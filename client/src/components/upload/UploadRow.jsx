import { memo } from "react";
import { AlertCircleIcon, CheckIcon, RotateCwIcon, XIcon } from "lucide-react";
import { getFileIcon } from "../../assets/assets";
import { uploadQueue } from "../../context/useUpload";
import { ProgressRing } from "../ui/ProgressRing";

const RowButton = ({ icon: Icon, label, onClick }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
  >
    <Icon className="size-4" />
  </button>
);

const NOTES = { waiting: "Waiting", done: "Uploaded" };

const getNote = ({ status, error }, percentage) => {
  if (status === "failed") return error;
  if (status === "uploading")
    return percentage === 99 ? "Saving..." : "Uploading...";
  return NOTES[status];
};

const Status = ({ status, name, percentage }) => {
  if (status === "done") {
    return (
      <span className="size-10 shrink-0 flex items-center justify-center animate-fade-in">
        <CheckIcon className="size-7 p-1.5 rounded-full bg-brand text-white" />
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="size-10 shrink-0 flex items-center justify-center">
        <AlertCircleIcon className="size-5 text-red-600" />
      </span>
    );
  }
  return <ProgressRing percentage={percentage} label={name} />;
};

// Only redraws when its own file changes
const UploadRow = memo(({ item }) => {
  const { id, file, status, sent, size } = item;
  // 100% only after the server has saved the file
  const percentage = size ? Math.min(99, Math.round((sent / size) * 100)) : 0;

  return (
    <li className="flex items-center gap-3 px-4 py-2">
      {getFileIcon(file.type, "size-5 shrink-0")}
      <div className="flex-1 min-w-0">
        <p
          title={file.name}
          className="truncate text-sm font-medium text-slate-900"
        >
          {file.name}
        </p>
        <p
          className={`text-xs ${status === "failed" ? "text-red-600" : "text-slate-500"}`}
        >
          {getNote(item, percentage)}
        </p>
      </div>
      <Status status={status} name={file.name} percentage={percentage} />
      {status === "failed" && (
        <RowButton
          icon={RotateCwIcon}
          label={`Try ${file.name} again`}
          onClick={() => uploadQueue.retry(id)}
        />
      )}
      {status !== "done" && (
        <RowButton
          icon={XIcon}
          label={
            status === "failed" ? `Remove ${file.name}` : `Cancel ${file.name}`
          }
          onClick={() => uploadQueue.cancel(id)}
        />
      )}
    </li>
  );
});

export default UploadRow;
