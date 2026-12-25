import { useState } from "react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { useApp } from "../../context/AppContext";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";

const CreateFolderModal = ({ isOpen, onClose }) => {
  const { currentFolderId, fetchDriveContent } = useApp();
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleClose = () => {
    if (isSaving) return;
    setName("");
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || isSaving) return;

    setIsSaving(true);
    try {
      await api.post("/api/folders", {
        name: trimmedName,
        parent_id: currentFolderId,
      });
      toast.success("Folder created");
      setName("");
      onClose();
      fetchDriveContent(currentFolderId);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to create folder"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="New Folder">
      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          label="Folder name"
          placeholder="Untitled Folder"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          required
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
