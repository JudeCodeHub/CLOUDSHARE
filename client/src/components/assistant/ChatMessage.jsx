import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLink } from "../ui/ArrowLink";
import ToolSteps from "./ToolSteps";

const PLUGINS = [remarkGfm];
// A file name could contain a link or picture made to trick the reader
const NOT_ALLOWED = ["a", "img"];

// The one folder that an answer was about, if there is exactly one
const getOnlyFolder = (parts) => {
  const folders = new Map(
    parts
      .filter(({ state, folder }) => state === "done" && folder)
      .map(({ folder }) => [folder.id, folder]),
  );
  return folders.size === 1 ? [...folders.values()][0] : null;
};

const ChatMessage = ({ message, onOpenFolder }) => {
  const { role, text, parts, status } = message;

  if (role === "user") {
    return (
      <p className="self-end max-w-[85%] px-3.5 py-2 rounded-2xl rounded-br-md bg-brand text-white text-sm whitespace-pre-wrap wrap-anywhere">
        {text}
      </p>
    );
  }

  const isWriting = status === "streaming";
  const isWorking = parts.some(({ state }) => state === "running");
  const folder = isWriting ? null : getOnlyFolder(parts);

  return (
    <div className="space-y-2.5">
      {parts.length > 0 && <ToolSteps parts={parts} />}
      {text && (
        <div
          className={`text-sm leading-relaxed wrap-anywhere space-y-2 [&_strong]:font-semibold [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:my-1 [&_table]:block [&_table]:overflow-x-auto [&_th]:text-left [&_th]:font-semibold [&_th]:pr-4 [&_td]:pr-4 [&_td]:py-1 [&_tr]:border-b [&_tr]:border-slate-200 ${status === "error" ? "text-red-600" : "text-slate-800"}`}
        >
          <Markdown
            remarkPlugins={PLUGINS}
            disallowedElements={NOT_ALLOWED}
            unwrapDisallowed
          >
            {text}
          </Markdown>
        </div>
      )}
      {isWriting && !text && !isWorking && (
        <p className="text-sm text-slate-500 animate-pulse">Thinking...</p>
      )}
      {folder && (
        <div onClick={onOpenFolder}>
          <ArrowLink to={`/drive/${folder.id}`}>Open folder</ArrowLink>
        </div>
      )}
    </div>
  );
};

export default ChatMessage;
