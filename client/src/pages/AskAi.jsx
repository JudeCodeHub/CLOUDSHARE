import { useEffect, useRef, useState } from "react";
import { SparklesIcon } from "lucide-react";
import { Navigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { usePageTitle } from "../hooks/usePageTitle";
import ChatTurn from "../components/ai/ChatTurn";
import QuestionForm from "../components/ai/QuestionForm";
import { useChat } from "../components/ai/useChat";
import PreviewModal from "../components/drive/PreviewModal";
import { PageHeader } from "../components/ui/PageHeader";

const EXAMPLES = [
  "What files do I have?",
  "Summarize my newest document",
  "Which dates and deadlines are in my files?",
];

const Examples = ({ onSelect }) => (
  <div className="py-12 text-center">
    <p className="mb-4 text-sm text-slate-500">
      Ask a question about your files, for example:
    </p>
    <div className="flex flex-col items-center gap-2">
      {EXAMPLES.map((example) => (
        <button
          key={example}
          type="button"
          onClick={() => onSelect(example)}
          className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-green-400 text-sm text-slate-700 transition"
        >
          {example}
        </button>
      ))}
    </div>
  </div>
);

const AskAi = () => {
  const { features } = useApp();
  usePageTitle("Ask AI");
  const { turns, isLoading, ask, stop } = useChat();
  const [preview, setPreview] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (turns.length > 0) endRef.current.scrollIntoView({ block: "end" });
  }, [turns]);

  if (features && !features.ai) return <Navigate to="/" replace />;

  return (
    <div className="max-w-3xl mx-auto min-h-[calc(100vh-7rem)] flex flex-col">
      <PageHeader
        icon={SparklesIcon}
        title="Ask AI"
        description="Find answers in your text and PDF files"
      />
      <div className="flex-1 pb-6 space-y-8">
        {turns.length === 0 && <Examples onSelect={ask} />}
        {turns.map((turn, index) => (
          <ChatTurn key={index} turn={turn} onOpenFile={setPreview} />
        ))}
      </div>
      <div
        ref={endRef}
        className="sticky bottom-0 -mb-4 md:-mb-6 pb-4 bg-slate-50"
      >
        <QuestionForm isLoading={isLoading} onAsk={ask} onStop={stop} />
        <p className="mt-2 text-center text-[11px] text-slate-500">
          Your question and the matching parts of your files are sent to Claude.
          Answers can be wrong.
        </p>
      </div>
      {preview && (
        <PreviewModal item={preview} onClose={() => setPreview(null)} />
      )}
    </div>
  );
};

export default AskAi;
