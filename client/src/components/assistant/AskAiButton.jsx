import { SparklesIcon } from "lucide-react";
import { useApp } from "../../context/AppContext";

const AskAiButton = () => {
  const { features, isAssistantOpen, setIsAssistantOpen } = useApp();
  if (!features?.assistant) return null;

  return (
    <button
      type="button"
      aria-label="Ask AI"
      aria-expanded={!!isAssistantOpen}
      onClick={() => setIsAssistantOpen(!isAssistantOpen)}
      className={`h-8.5 shrink-0 flex items-center gap-2 px-2.5 border rounded-xl text-sm font-medium cursor-pointer transition ${
        isAssistantOpen
          ? "bg-brand border-brand text-white"
          : "bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700"
      }`}
    >
      <SparklesIcon className="size-4" />
      <span className="hidden sm:inline">Ask AI</span>
    </button>
  );
};

export default AskAiButton;
