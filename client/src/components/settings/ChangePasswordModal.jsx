import { useState } from "react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { useApp } from "../../context/AppContext";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";

const ChangePasswordModal = ({ onClose }) => {
  const { user, refreshUser } = useApp();
  // People who signed up with Google have no password yet
  const [hasPassword] = useState(user.has_password);
  const title = hasPassword ? "Change password" : "Set a password";
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      await api.post("/api/auth/password", {
        current_password: hasPassword ? current : undefined,
        new_password: next,
      });
      toast.success(
        `Password ${hasPassword ? "changed" : "set"}. Other devices were logged out.`,
      );
      refreshUser();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to change password"));
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {hasPassword && (
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoFocus
            required
          />
        )}
        <Input
          label="New password (at least 8 characters)"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={next}
          onChange={(e) => setNext(e.target.value)}
          required
        />
        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving}>
            {title}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ChangePasswordModal;
