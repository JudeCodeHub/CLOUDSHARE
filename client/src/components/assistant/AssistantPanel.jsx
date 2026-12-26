import { useEffect, useRef, useState } from "react";
import { HistoryIcon, MessageSquarePlusIcon, XIcon } from "lucide-react";
import { useMatch } from "react-router-dom";
import api from "../../config/api";
import { socket } from "../../config/socket";
import { useApp } from "../../context/AppContext";
import { showError } from "../../context/showError";
import { useChat } from "../../hooks/useChat";
import { Button } from "../ui/Button";
import { Loader } from "../ui/Loader";
import ChatHistory from "./ChatHistory";
import ChatMessage from "./ChatMessage";
import MessageBox from "./MessageBox";
import PanelButton from "./PanelButton";
import Suggestions from "./Suggestions";

// Below this width the panel covers the page
const COVERS_PAGE = "(max-width: 79.99rem)";

const AssistantPanel = () => {
  const {
    isAssistantOpen,
    setIsAssistantOpen,
    breadcrumbs,
    reloadItems,
    setSearchQuery,
  } = useApp();
  const folderId = useMatch("/drive/:folderId")?.params.folderId ?? null;
  const [threadId, setThreadId] = useState(null);
  const [isStarting, setIsStarting] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [text, setText] = useState("");
  const textRef = useRef(null);
  const chat = useChat(threadId, {
    onItemsChanged: reloadItems,
    onMissing: () => setThreadId(null),
  });
  const openFolder = breadcrumbs.find(({ id }) => id === folderId);

  // Goes on with the last chat
  useEffect(() => {
    let isCurrent = true;
    api
      .get("/api/assistant/current-thread")
      .then(({ data }) => isCurrent && setThreadId(data.thread_id))
      .catch(() => {})
      .finally(() => isCurrent && setIsStarting(false));
    return () => {
      isCurrent = false;
      // The next login needs a connection of its own
      socket.disconnect();
    };
  }, []);

  if (!isAssistantOpen) return null;

  const close = () => setIsAssistantOpen(false);

  const switchTo = (id) => {
    setThreadId(id);
    setIsHistoryOpen(false);
    // Only decides which chat opens next time, so a failure doesn't matter
    api.put("/api/assistant/current-thread", { thread_id: id }).catch(() => {});
  };

  const send = async () => {
    setIsSending(true);
    try {
      const { data } = await api.post("/api/assistant/messages", {
        text,
        thread_id: threadId,
        folder_id: folderId,
      });
      setText("");
      if (data.thread_id === threadId) await chat.reload();
      else setThreadId(data.thread_id);
    } catch (error) {
      showError(error, "Failed to send the message");
    } finally {
      setIsSending(false);
    }
  };

  const handleSuggestion = (suggestion) => {
    setText(suggestion);
    textRef.current?.focus();
  };

  const handleOpenFolder = () => {
    setSearchQuery("");
    if (matchMedia(COVERS_PAGE).matches) close();
  };

  const renderChat = () => {
    if (isStarting || chat.isLoading) {
      return <Loader size="md" className="py-16" />;
    }
    if (chat.hasError) {
      return (
        <div className="py-16 text-center text-sm text-slate-500">
          <p className="mb-3">This chat could not be loaded.</p>
          <Button variant="secondary" size="sm" onClick={chat.reload}>
            Try again
          </Button>
        </div>
      );
    }
    if (!threadId) return <Suggestions onChoose={handleSuggestion} />;
    return (
      <div className="flex flex-col gap-5 p-5" aria-live="polite">
        {chat.messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            onOpenFolder={handleOpenFolder}
          />
        ))}
      </div>
    );
  };

  return (
    <aside
      aria-label="CloudShare AI"
      className="fixed z-40 sm:z-25 inset-0 sm:left-auto sm:top-19 sm:right-3 sm:bottom-3 sm:w-96 flex flex-col overflow-hidden bg-surface sm:border border-slate-200 sm:rounded-2xl animate-fade-in"
    >
      <div className="relative flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-1">
          <PanelButton
            icon={HistoryIcon}
            label="Your chats"
            onClick={() => setIsHistoryOpen(true)}
          />
          <PanelButton
            icon={MessageSquarePlusIcon}
            label="New chat"
            onClick={() => switchTo(null)}
          />
        </div>
        <h2 className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2 text-sm font-semibold text-slate-900 whitespace-nowrap">
          <img src="/logo.svg" alt="" className="size-5" />
          CloudShare AI
        </h2>
        <PanelButton icon={XIcon} label="Close" onClick={close} />
      </div>

      {/* The reversed column keeps the newest message in view */}
      <div
        className={`flex-1 min-h-0 flex overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${threadId ? "flex-col-reverse" : "flex-col"}`}
      >
        <div className={threadId ? "mb-auto" : "flex-1"}>{renderChat()}</div>
      </div>

      <MessageBox
        ref={textRef}
        value={text}
        onChange={setText}
        onSend={send}
        isBusy={isSending || isStarting || chat.isLoading || chat.isAnswering}
        folderName={openFolder?.name ?? "My Drive"}
      />

      {isHistoryOpen && (
        <ChatHistory
          currentId={threadId}
          onChoose={switchTo}
          onDeleted={(id) => id === threadId && setThreadId(null)}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}
    </aside>
  );
};

export default AssistantPanel;
