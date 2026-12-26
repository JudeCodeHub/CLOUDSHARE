import {
  BriefcaseIcon,
  CameraIcon,
  GraduationCapIcon,
  MusicIcon,
  PlaneIcon,
  ReceiptIcon,
} from "lucide-react";
import { getFolderColor } from "../../folder/folderLook";
import DemoWindow from "./DemoWindow";

const FOLDERS = [
  { name: "Work", color: "green", icon: BriefcaseIcon },
  { name: "Photos", color: "blue", icon: CameraIcon },
  { name: "Travel", color: "amber", icon: PlaneIcon },
  { name: "Music", color: "violet", icon: MusicIcon },
  { name: "Studies", color: "teal", icon: GraduationCapIcon },
  { name: "Invoices", color: "rose", icon: ReceiptIcon },
];

const FoldersDemo = () => (
  <DemoWindow title="My Drive">
    <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {FOLDERS.map(({ name, color, icon: Icon }, i) => (
        <li
          key={name}
          style={{
            "--delay": `${0.1 + i * 0.11}s`,
            "--folder": getFolderColor(color),
          }}
          className="landing-pop p-3.5 border border-slate-200 rounded-xl"
        >
          <span className="size-11 mb-4 flex items-center justify-center rounded-xl bg-(--folder)/10 border border-(--folder)/20 text-(--folder)">
            <Icon className="size-5.5" />
          </span>
          <span className="text-sm font-semibold text-slate-900">{name}</span>
        </li>
      ))}
    </ul>
  </DemoWindow>
);

export default FoldersDemo;
