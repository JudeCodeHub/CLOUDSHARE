import { useState } from "react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import FolderNameField from "../folder/FolderNameField";

// Changes the name of a file, or the name, icon and color of a folder
const RenameModal = ({ item, kind, showsIcons, onClose, onDone }) => {
  const isFolder = kind === "folder";
  const [name, setName] = useState(item.name);
  const [look, setLook] = useState({ icon: item.icon, color: item.color });
  const [isSaving, setIsSaving] = useState(false);
  const newName = name.trim();
  const hasChanged =
    newName !== item.name ||
    look.icon !== item.icon ||
    look.color !== item.color;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.patch(`/api/${kind}s/${item.id}/rename`, {
        name: newName,
        ...(isFolder && look),
      });
      toast.success(isFolder ? "Folder updated" : "Renamed successfully");
      onDone();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save"));
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={isFolder ? "Edit folder" : "Rename file"}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {isFolder ? (
          <FolderNameField
            name={name}
            onNameChange={setName}
            look={look}
            onLookChange={setLook}
            startsOpen={showsIcons}
          />
        ) : (
          <Input
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
        )}
        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isSaving}
            disabled={!newName || !hasChanged}
          >
            {isFolder ? "Save" : "Rename"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default RenameModal;
