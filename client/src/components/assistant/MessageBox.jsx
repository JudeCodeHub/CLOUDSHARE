import { CornerDownLeftIcon, FolderIcon } from "lucide-react";
import { Spinner } from "../ui/Spinner";

const MAX_LENGTH = 4000;

const MessageBox = ({ ref, value, onChange, onSend, isBusy, folderName }) => {
  const canSend = value.trim() !== "" && !isBusy;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (canSend) onSend();
  };
  // Enter sends, Shift+Enter starts a new line
  const handleKeyDown = (event) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    // Enter also confirms a word in keyboards for other scripts
    if (event.nativeEvent.isComposing) return;
    handleSubmit(event);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="m-4 mt-0 p-3 bg-slate-50 border border-slate-200 focus-within:border-brand rounded-2xl transition-colors"
    >
      <textarea
        ref={ref}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={3}
        maxLength={MAX_LENGTH}
        placeholder="Ask, create, organize"
        aria-label="Message to the assistant"
        className="w-full resize-none bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none"
      />
      <div className="flex items-center justify-between gap-3">
        <span
          title="The assistant knows that this folder is open"
          className="min-w-0 flex items-center gap-1.5 text-xs text-slate-500"
        >
          <FolderIcon className="size-3.5 shrink-0" />
          <span className="truncate">{folderName}</span>
        </span>
        <button
          type="submit"
          aria-label="Send"
          title="Send"
          disabled={!canSend}
          className="size-8.5 shrink-0 flex items-center justify-center rounded-lg bg-brand hover:bg-brand-hover text-white cursor-pointer disabled:bg-slate-300 disabled:cursor-default transition"
        >
          {isBusy ? (
            <Spinner size="sm" className="text-white" />
          ) : (
            <CornerDownLeftIcon className="size-4" />
          )}
        </button>
      </div>
    </form>
  );
};

export default MessageBox;
