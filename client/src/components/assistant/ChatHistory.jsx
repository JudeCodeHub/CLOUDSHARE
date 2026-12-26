import { useCallback, useEffect, useState } from "react";
import { ArrowLeftIcon, PencilIcon, Trash2Icon } from "lucide-react";
import api from "../../config/api";
import { formatDate } from "../../assets/assets";
import { showError } from "../../context/showError";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { Input } from "../ui/Input";
import { Loader } from "../ui/Loader";
import { Modal } from "../ui/Modal";
import PanelButton from "./PanelButton";

const RenameChatModal = ({ thread, onClose, onRenamed }) => {
  const [title, setTitle] = useState(thread.title);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const { data } = await api.patch(`/api/assistant/threads/${thread.id}`, {
        title: title.trim(),
      });
      onRenamed(data.thread);
    } catch (error) {
      showError(error, "Failed to rename the chat");
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Rename chat">
      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          label="Name"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={80}
          autoFocus
          required
        />
        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving} disabled={!title.trim()}>
            Rename
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// All earlier chats, on top of the open one
const ChatHistory = ({ currentId, onChoose, onDeleted, onClose }) => {
  const [threads, setThreads] = useState(null);
  const [nextOffset, setNextOffset] = useState(null);
  const [toRename, setToRename] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async (offset) => {
    try {
      const { data } = await api.get("/api/assistant/threads", {
        params: { offset },
      });
      setThreads((prev) =>
        offset === 0 ? data.threads : [...prev, ...data.threads],
      );
      setNextOffset(data.next_offset);
    } catch (error) {
      showError(error, "Failed to load your chats");
      setThreads((prev) => prev ?? []);
    }
  }, []);

  useEffect(() => {
    load(0);
  }, [load]);

  const handleRenamed = (renamed) => {
    setThreads(threads.map((t) => (t.id === renamed.id ? renamed : t)));
    setToRename(null);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await api.delete(`/api/assistant/threads/${toDelete.id}`);
      onDeleted(toDelete.id);
      await load(0);
      setToDelete(null);
    } catch (error) {
      showError(error, "Failed to delete the chat");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="absolute inset-0 z-10 flex flex-col bg-surface animate-fade-in">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-200">
        <PanelButton icon={ArrowLeftIcon} label="Back" onClick={onClose} />
        <h2 className="text-sm font-semibold text-slate-900">Your chats</h2>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto p-3">
        {!threads && <Loader size="md" className="py-12" />}
        {threads?.length === 0 && (
          <p className="py-12 text-center text-sm text-slate-500">
            No chats yet
          </p>
        )}
        <ul className="space-y-1">
          {threads?.map((thread) => (
            <li
              key={thread.id}
              className={`flex items-center rounded-xl pr-1 transition ${thread.id === currentId ? "bg-green-50" : "hover:bg-slate-100"}`}
            >
              <button
                type="button"
                onClick={() => onChoose(thread.id)}
                className="flex-1 min-w-0 px-3 py-2 text-left cursor-pointer"
              >
                <span className="block truncate text-sm font-medium text-slate-900">
                  {thread.title}
                </span>
                <span className="block text-xs text-slate-500">
                  {formatDate(thread.updated_at)}
                </span>
              </button>
              <PanelButton
                icon={PencilIcon}
                label={`Rename ${thread.title}`}
                onClick={() => setToRename(thread)}
              />
              <PanelButton
                icon={Trash2Icon}
                label={`Delete ${thread.title}`}
                onClick={() => setToDelete(thread)}
              />
            </li>
          ))}
        </ul>
        {nextOffset !== null && (
          <Button
            variant="ghost"
            className="w-full mt-2"
            onClick={() => load(nextOffset)}
          >
            Show more
          </Button>
        )}
      </div>

      {toRename && (
        <RenameChatModal
          thread={toRename}
          onClose={() => setToRename(null)}
          onRenamed={handleRenamed}
        />
      )}
      <ConfirmDialog
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        title="Delete chat?"
        message={`"${toDelete?.title}" will be deleted. Your files and folders stay as they are.`}
        isLoading={isDeleting}
      />
    </div>
  );
};

export default ChatHistory;
