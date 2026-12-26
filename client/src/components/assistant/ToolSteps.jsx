import { CheckIcon, XIcon } from "lucide-react";
import { Spinner } from "../ui/Spinner";

// While it runs, when it worked, and when it failed
const LABELS = {
  listFolder: ["Looking in a folder", "Looked in a folder", "open a folder"],
  searchItems: ["Searching your drive", "Searched your drive", "search"],
  createFolder: ["Creating a folder", "Created a folder", "create a folder"],
  renameFolder: ["Renaming a folder", "Renamed a folder", "rename a folder"],
  renameFile: ["Renaming a file", "Renamed a file", "rename a file"],
  moveItems: ["Moving items", "Moved items", "move the items"],
};

const getLabel = ({ tool, state }) => {
  const [running, done, failed] = LABELS[tool] ?? [
    "Working",
    "Done",
    "do this",
  ];
  if (state === "running") return `${running}...`;
  return state === "done" ? done : `Could not ${failed}`;
};

const StepIcon = ({ state }) => {
  if (state === "running") return <Spinner size="sm" />;
  return state === "done" ? (
    <CheckIcon className="size-4 text-green-600" />
  ) : (
    <XIcon className="size-4 text-red-600" />
  );
};

const ToolSteps = ({ parts }) => (
  <ul className="space-y-1">
    {parts.map((part) => (
      <li
        key={part.call_id}
        className="flex items-center gap-2 text-xs text-slate-500"
      >
        <StepIcon state={part.state} />
        {getLabel(part)}
      </li>
    ))}
  </ul>
);

export default ToolSteps;
