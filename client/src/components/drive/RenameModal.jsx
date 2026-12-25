import { useState } from "react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";

const RenameModal = ({ item, kind, onClose, onDone }) => {
  const [name, setName] = useState(item.name);
  const [isSaving, setIsSaving] = useState(false);
  const newName = name.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.patch(`/api/${kind}s/${item.id}/rename`, { name: newName });
      toast.success("Renamed successfully");
      onDone();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to rename"));
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={`Rename ${kind}`}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          required
        />
        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isSaving}
            disabled={!newName || newName === item.name}
          >
            Rename
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default RenameModal;
