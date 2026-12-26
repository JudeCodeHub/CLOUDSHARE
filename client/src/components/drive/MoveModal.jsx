import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { useFolderOptions } from "../../hooks/useFolderOptions";
import { describeItems, toIds } from "../../hooks/useItemActions";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Loader } from "../ui/Loader";
import FolderPicker from "./FolderPicker";

const MY_DRIVE = { id: null, name: "My Drive", depth: 0 };

// The folder that all items are in, or undefined if they come from different ones
const getCommonParentId = ({ folders, files }) => {
  const parentIds = new Set([
    ...folders.map((folder) => folder.parent_id ?? null),
    ...files.map((file) => file.folder_id ?? null),
  ]);
  return parentIds.size === 1 ? [...parentIds][0] : undefined;
};

// items: { folders, files }
const MoveModal = ({ items, onClose, onDone }) => {
  const currentParentId = getCommonParentId(items);

  const { options, hasError } = useFolderOptions(toIds(items).folder_ids);
  const [targetId, setTargetId] = useState(currentParentId);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!hasError) return;
    toast.error("Failed to load folders");
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when loading fails
  }, [hasError]);

  const handleMove = async () => {
    setIsSaving(true);
    try {
      await api.post("/api/items/move", {
        items: toIds(items),
        target_folder: targetId,
      });
      toast.success("Moved successfully");
      onDone();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to move"));
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={`Move ${describeItems(items)}`}>
      {options ? (
        <FolderPicker
          options={[
            MY_DRIVE,
            ...options.map((o) => ({ ...o, depth: o.depth + 1 })),
          ]}
          value={targetId}
          onChange={setTargetId}
          currentId={currentParentId}
        />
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
          disabled={
            !options || targetId === undefined || targetId === currentParentId
          }
        >
          Move here
        </Button>
      </div>
    </Modal>
  );
};

export default MoveModal;
