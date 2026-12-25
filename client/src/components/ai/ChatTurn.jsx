import { SparklesIcon } from "lucide-react";
import { getFileIcon } from "../../assets/assets";
import { Spinner } from "../ui/Spinner";

// Answers are plain text, because parts can come from files of other people
const ChatTurn = ({ turn, onOpenFile }) => (
  <div className="space-y-4">
    <p className="ml-auto w-fit max-w-[85%] px-4 py-2.5 rounded-2xl rounded-br-md bg-green-600 text-white text-sm whitespace-pre-line wrap-anywhere">
      {turn.question}
    </p>
    <div className="flex gap-3">
      <div className="size-8 shrink-0 rounded-full bg-green-50 border border-green-100 text-green-600 flex items-center justify-center">
        <SparklesIcon className="size-4" />
      </div>
      <div className="flex-1 min-w-0 pt-1.5 space-y-3 text-sm text-slate-800">
        {turn.answer && (
          <p className="leading-relaxed whitespace-pre-line wrap-anywhere">
            {turn.answer}
          </p>
        )}
        {turn.isLoading && (
          <p role="status" className="flex items-center gap-2 text-slate-500">
            <Spinner size="sm" />
            {turn.status}
          </p>
        )}
        {turn.error && (
          <p role="alert" className="text-red-600">
            {turn.error}
          </p>
        )}
        {turn.sources?.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            Looked in:
            {turn.sources.map((file) => (
              <button
                key={file.id}
                type="button"
                onClick={() => onOpenFile(file)}
                className="flex items-center gap-1.5 max-w-60 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-green-400 font-medium text-slate-700 transition"
              >
                {getFileIcon(file.mime_type, "size-3.5 shrink-0")}
                <span className="truncate">{file.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);

export default ChatTurn;
