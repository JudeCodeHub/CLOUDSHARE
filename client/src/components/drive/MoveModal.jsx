import { useEffect, useState } from "react";
import { FolderIcon, HardDriveIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Loader } from "../ui/Loader";

// Flattens the folder tree, without the moved folder and its contents
const buildOptions = (folders, excludedId, parentId = null, depth = 1) =>
  folders
    .filter((f) => (f.parent_id || null) === parentId && f.id !== excludedId)
    .flatMap((f) => [
      { id: f.id, name: f.name, depth },
      ...buildOptions(folders, excludedId, f.id, depth + 1),
    ]);

const MoveModal = ({ item, kind, onClose, onDone }) => {
  const isFolder = kind === "folder";
  const currentParentId = (isFolder ? item.parent_id : item.folder_id) || null;

  const [options, setOptions] = useState(null);
  const [targetId, setTargetId] = useState(currentParentId);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    api
      .get("/api/folders")
      .then(({ data }) => {
        if (!isCurrent) return;
        setOptions([
          { id: null, name: "My Drive", depth: 0 },
          ...buildOptions(data.folders, isFolder ? item.id : null),
        ]);
      })
      .catch(() => {
        if (!isCurrent) return;
        toast.error("Failed to load folders");
        onClose();
      });
    return () => {
      isCurrent = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mounted once per item
  }, []);

  const handleMove = async () => {
    setIsSaving(true);
    try {
      await api.patch(
        `/api/${kind}s/${item.id}/move`,
        isFolder ? { target_parent: targetId } : { target_folder: targetId },
      );
      toast.success("Moved successfully");
      onDone();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to move"));
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={`Move "${item.name}"`}>
      {options ? (
        <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 p-1.5">
          {options.map((option) => {
            const Icon = option.id ? FolderIcon : HardDriveIcon;
            const isSelected = option.id === targetId;
            return (
              <button
                key={option.id ?? "root"}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setTargetId(option.id)}
                style={{ paddingLeft: `${12 + option.depth * 18}px` }}
                className={`w-full flex items-center gap-2.5 pr-3 py-2.5 rounded-lg text-sm text-left transition ${
                  isSelected
                    ? "bg-green-50 text-green-700 font-medium"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{option.name}</span>
                {option.id === currentParentId && (
                  <span className="ml-auto shrink-0 text-xs font-normal text-slate-500">
                    Current location
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <Loader size="md" className="py-12" />
      )}
      <div className="flex items-center justify-end gap-3 mt-6">
        <Button variant="ghost" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button
          onClick={handleMove}
          isLoading={isSaving}
          disabled={!options || targetId === currentParentId}
        >
          Move here
        </Button>
      </div>
    </Modal>
  );
};

export default MoveModal;
