import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { useFolderOptions } from "../../hooks/useFolderOptions";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Loader } from "../ui/Loader";
import FolderPicker from "./FolderPicker";

const MY_DRIVE = { id: null, name: "My Drive", depth: 0 };

const MoveModal = ({ item, kind, onClose, onDone }) => {
  const isFolder = kind === "folder";
  const currentParentId = (isFolder ? item.parent_id : item.folder_id) || null;

  const { options, hasError } = useFolderOptions(isFolder ? item.id : null);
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
          disabled={!options || targetId === currentParentId}
        >
          Move here
        </Button>
      </div>
    </Modal>
  );
};

export default MoveModal;
