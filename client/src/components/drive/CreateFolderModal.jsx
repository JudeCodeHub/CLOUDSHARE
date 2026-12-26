import { useState } from "react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { useApp } from "../../context/AppContext";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import FolderNameField from "../folder/FolderNameField";
import { DEFAULT_LOOK } from "../folder/folderLook";

const CreateFolderModal = ({ folderId, isOpen, onClose }) => {
  const { fetchDriveContent } = useApp();
  const [name, setName] = useState("");
  const [look, setLook] = useState(DEFAULT_LOOK);
  const [isSaving, setIsSaving] = useState(false);

  const reset = () => {
    setName("");
    setLook(DEFAULT_LOOK);
    onClose();
  };

  const handleClose = () => {
    if (!isSaving) reset();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || isSaving) return;

    setIsSaving(true);
    try {
      await api.post("/api/folders", {
        name: trimmedName,
        parent_id: folderId,
        ...look,
      });
      toast.success("Folder created");
      reset();
      fetchDriveContent(folderId);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to create folder"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="New Folder">
      <form onSubmit={handleSubmit} className="space-y-6">
        <FolderNameField
          name={name}
          onNameChange={setName}
          look={look}
          onLookChange={setLook}
        />
        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={handleClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving} disabled={!name.trim()}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateFolderModal;
