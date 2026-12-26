import { useEffect, useState } from "react";
import { ChevronDownIcon, XIcon } from "lucide-react";
import { isUnfinished } from "../../context/uploadQueue";
import { useApp } from "../../context/AppContext";
import { uploadQueue, useUploads } from "../../context/useUpload";
import { useTimeLeft } from "../../hooks/useTimeLeft";
import { CloudLoader } from "../ui/CloudLoader";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import UploadRow from "./UploadRow";

const CLOSE_DELAY_MS = 4000;

const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;

const getTitle = (items) => {
  const unfinished = items.filter(isUnfinished).length;
  if (unfinished > 0) return `Uploading ${count(unfinished, "item")}`;
  const failed = items.filter((item) => item.status === "failed").length;
  const done = items.length - failed;
  if (failed === 0) return `${count(done, "upload")} complete`;
  if (done === 0) return `${count(failed, "upload")} failed`;
  return `${done} complete, ${failed} failed`;
};

const HeaderButton = ({
  icon: Icon,
  label,
  onClick,
  iconClassName,
  ...props
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
    {...props}
  >
    <Icon className={`size-5 ${iconClassName ?? ""}`} />
  </button>
);

// The browser asks before the tab is closed during an upload
const useLeaveWarning = (isUploading) => {
  useEffect(() => {
    if (!isUploading) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isUploading]);
};

const UploadPanel = () => {
  const { isAssistantOpen } = useApp();
  const items = useUploads();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isStopOpen, setIsStopOpen] = useState(false);
  const [isInUse, setIsInUse] = useState(false);
  const isUploading = items.some(isUnfinished);
  const isAllDone =
    items.length > 0 && items.every((item) => item.status === "done");
  const timeLeft = useTimeLeft(isUploading);
  useLeaveWarning(isUploading);

  const close = () => {
    setIsStopOpen(false);
    setIsCollapsed(false);
    setIsInUse(false);
    uploadQueue.clear();
  };

  // Closes by itself, but not under the mouse or while a failed file needs help
  useEffect(() => {
    if (!isAllDone || isInUse) return;
    const timer = setTimeout(() => {
      setIsCollapsed(false);
      uploadQueue.clear();
    }, CLOSE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isAllDone, isInUse]);

  if (items.length === 0) return null;

  return (
    <>
      <section
        aria-label="Uploads"
        onMouseEnter={() => setIsInUse(true)}
        onMouseLeave={() => setIsInUse(false)}
        className={`fixed z-30 inset-x-0 bottom-0 sm:left-auto sm:right-4.5 sm:bottom-4.5 md:right-6.5 md:bottom-6.5 sm:w-96 overflow-hidden bg-raised border border-slate-300 rounded-t-2xl sm:rounded-2xl animate-slide-up ${isAssistantOpen ? "xl:right-105.5" : ""}`}
      >
        <div className="flex items-center gap-1 py-2 pl-3 pr-3">
          <CloudLoader
            className={`size-10 shrink-0 ${isUploading ? "" : "cloud-loader-paused"}`}
          />
          <p
            role="status"
            className="flex-1 min-w-0 truncate pl-2 text-sm font-semibold text-slate-900"
          >
            {getTitle(items)}
          </p>
          <HeaderButton
            icon={ChevronDownIcon}
            label={isCollapsed ? "Show the uploads" : "Hide the uploads"}
            aria-expanded={!isCollapsed}
            iconClassName={`transition-transform duration-300 ${isCollapsed ? "rotate-180" : ""}`}
            onClick={() => setIsCollapsed(!isCollapsed)}
          />
          <HeaderButton
            icon={XIcon}
            label="Close the uploads"
            onClick={isUploading ? () => setIsStopOpen(true) : close}
          />
        </div>

        <div
          inert={isCollapsed}
          className={`grid transition-[grid-template-rows] duration-300 ease-out ${isCollapsed ? "grid-rows-[0fr]" : "grid-rows-[1fr]"}`}
        >
          <div className="min-h-0 overflow-hidden">
            {isUploading && (
              <div className="flex items-center justify-between gap-3 px-4 py-2 bg-slate-100 text-xs">
                <span className="text-slate-600">{timeLeft}</span>
                <button
                  type="button"
                  onClick={uploadQueue.cancelUnfinished}
                  className="font-semibold text-green-600 hover:text-green-700 transition"
                >
                  Cancel
                </button>
              </div>
            )}
            <ul className="max-h-64 overflow-y-auto py-1 border-t border-slate-200">
              {items.map((item) => (
                <UploadRow key={item.id} item={item} />
              ))}
            </ul>
          </div>
        </div>
      </section>

      <ConfirmDialog
        isOpen={isStopOpen && isUploading}
        onClose={() => setIsStopOpen(false)}
        onConfirm={close}
        title="Stop uploading?"
        message="Files that are not finished will not be saved. Finished files stay in your drive."
        confirmText="Stop uploads"
      />
    </>
  );
};

export default UploadPanel;
