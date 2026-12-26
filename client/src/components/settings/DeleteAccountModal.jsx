import { useState } from "react";
import { getErrorMessage } from "../../config/api";
import { useApp } from "../../context/AppContext";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";

const DeleteAccountModal = ({ onClose }) => {
  const { user, deleteAccount } = useApp();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // People who only use Google have no password, so they type their email
  const field = user.has_password
    ? {
        label: "Your password",
        type: "password",
        autoComplete: "current-password",
      }
    : { label: `Type ${user.email}`, type: "email", autoComplete: "off" };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsDeleting(true);
    try {
      await deleteAccount({
        [user.has_password ? "password" : "email"]: value,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete your account"));
      setIsDeleting(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Delete your account?">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-600 leading-relaxed">
          All your files, folders, share links, file requests and AI chats will
          be deleted. This cannot be undone.
        </p>
        <Input
          {...field}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={error}
          autoFocus
          required
        />
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" isLoading={isDeleting}>
            Delete account
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default DeleteAccountModal;
