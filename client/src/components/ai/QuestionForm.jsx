import { useState } from "react";
import { SendIcon, SquareIcon } from "lucide-react";

const QuestionForm = ({ isLoading, onAsk, onStop }) => {
  const [question, setQuestion] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLoading) return;
    onAsk(question);
    setQuestion("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 p-2 bg-white border border-slate-300 focus-within:border-[#27c45e] rounded-2xl transition"
    >
      <input
        type="text"
        aria-label="Your question"
        placeholder="Ask about your files..."
        maxLength={1000}
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        className="flex-1 min-w-0 px-2.5 py-1.5 text-sm text-slate-900 placeholder-slate-400 outline-none"
      />
      {isLoading ? (
        <button
          type="button"
          aria-label="Stop"
          onClick={onStop}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
        >
          <SquareIcon className="size-4 fill-current" />
        </button>
      ) : (
        <button
          type="submit"
          aria-label="Send"
          disabled={!question.trim()}
          className="p-2.5 rounded-xl bg-[#27c45e] hover:bg-[#20a74e] text-white disabled:opacity-50 transition"
        >
          <SendIcon className="size-4" />
        </button>
      )}
    </form>
  );
};

export default QuestionForm;
