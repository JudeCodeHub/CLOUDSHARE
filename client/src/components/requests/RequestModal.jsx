import { useState } from "react";
import { CopyIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { copyLink, getRequestUrl } from "../../assets/assets";
import api, { getErrorMessage } from "../../config/api";
import { Button } from "../ui/Button";
import {
  ExpirySelect,
  getInitialExpiry,
  toExpiryDate,
} from "../ui/ExpirySelect";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { LinkField } from "../ui/LinkField";
import RequestFolderField from "./RequestFolderField";

// Creates a file request and then shows its link, or edits an existing one
const RequestModal = ({ request, onClose, onSaved }) => {
  const [title, setTitle] = useState(request?.title ?? "");
  const [message, setMessage] = useState(request?.message ?? "");
  const [expiry, setExpiry] = useState(() =>
    getInitialExpiry(request?.expires_at),
  );
  const [folderChoice, setFolderChoice] = useState("new");
  const [folderId, setFolderId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [created, setCreated] = useState(null);

  const usesExisting = folderChoice === "existing";
  const isComplete = title.trim() && (!usesExisting || folderId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = {
      title,
      message,
      expires_at: toExpiryDate(expiry, request?.expires_at),
    };
    setIsSaving(true);
    try {
      const { data } = request
        ? await api.patch(`/api/requests/${request.id}`, body)
        : await api.post("/api/requests", {
            ...body,
            folder_id: usesExisting ? folderId : null,
          });
      onSaved();
      if (request) {
        toast.success("Request updated");
        onClose();
      } else {
        setCreated(data.request);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save request"));
      setIsSaving(false);
    }
  };

  if (created) {
    const url = getRequestUrl(created.token);
    return (
      <Modal
        isOpen
        onClose={onClose}
        title="Your request is ready"
        maxWidth="max-w-xl"
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600">
            Send this link to anyone who should give you files. They will arrive
            in the folder &quot;{created.folder_name}&quot;.
          </p>
          <LinkField label="Request link" url={url} />
          <div className="flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={onClose}>
              Done
            </Button>
            <Button icon={CopyIcon} onClick={() => copyLink(url)}>
              Copy link
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={request ? "Edit request" : "New file request"}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={request || usesExisting ? "Title" : "Folder name"}
          placeholder="Homework"
          maxLength={100}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          required
        />
        {!request && (
          <RequestFolderField
            choice={folderChoice}
            onChoose={setFolderChoice}
            folderId={folderId}
            onFolderChange={setFolderId}
          />
        )}
        <label className="block text-xs font-medium text-slate-700">
          <span className="block mb-1.5">Message (optional)</span>
          <textarea
            rows={3}
            maxLength={1000}
            placeholder="Please send your essay as a PDF."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full resize-none bg-surface border border-slate-300 focus:border-brand focus:ring-1 focus:ring-brand rounded-xl text-sm font-normal text-slate-900 placeholder-slate-400 px-3.5 py-2.5 outline-none transition"
          />
        </label>
        <ExpirySelect
          label="Deadline"
          neverLabel="No deadline"
          currentDate={request?.expires_at}
          value={expiry}
          onChange={setExpiry}
        />
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving} disabled={!isComplete}>
            {request ? "Save changes" : "Create request"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default RequestModal;
