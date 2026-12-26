import { FileTextIcon, ImageIcon, RotateCcwIcon } from "lucide-react";
import DemoWindow from "./DemoWindow";

const FILES = [
  { name: "Contract.pdf", icon: FileTextIcon },
  { name: "Cover.png", icon: ImageIcon },
  { name: "Notes.txt", icon: FileTextIcon },
];

const TrashDemo = () => (
  <DemoWindow title="Trash">
    <ul className="space-y-2">
      {FILES.map(({ name, icon: Icon }, i) => (
        <li
          key={name}
          style={{ "--delay": `${0.1 + i * 0.12}s` }}
          className="landing-pop flex items-center gap-3 p-3 border border-slate-200 rounded-xl"
        >
          <Icon className="size-5 text-slate-400" />
          <span className="flex-1 text-sm font-medium text-slate-900">
            {name}
          </span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-green-600">
            <RotateCcwIcon className="size-3.5" />
            Restore
          </span>
        </li>
      ))}
    </ul>
    <p
      style={{ "--delay": "1s" }}
      className="landing-pop mt-4 mx-auto w-fit px-4 py-2.5 rounded-xl bg-brand text-sm font-semibold text-white"
    >
      Contract.pdf is back in My Drive
    </p>
  </DemoWindow>
);

export default TrashDemo;
