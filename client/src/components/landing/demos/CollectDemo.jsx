import { CheckIcon, FolderIcon, ImageIcon, VideoIcon } from "lucide-react";
import DemoWindow from "./DemoWindow";

const FILES = [
  { name: "Beach.jpg", from: "Sent by Priya", icon: ImageIcon },
  { name: "Sunset.mp4", from: "Sent by Mateo", icon: VideoIcon },
  { name: "Group.png", from: "Sent by Ayla", icon: ImageIcon },
];

const CollectDemo = () => (
  <DemoWindow title="File request">
    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-green-50">
      <FolderIcon className="size-7 text-green-600 fill-green-200" />
      <div>
        <p className="text-sm font-semibold text-slate-900">Holiday photos</p>
        <p className="text-xs text-slate-500">
          Anyone with the link can add files
        </p>
      </div>
    </div>
    <ul className="mt-3 space-y-2">
      {FILES.map(({ name, from, icon: Icon }, i) => (
        <li
          key={name}
          style={{ "--delay": `${0.2 + i * 0.5}s` }}
          className="landing-drop flex items-center gap-3 p-3 border border-slate-200 rounded-xl"
        >
          <Icon className="size-5 shrink-0 text-green-600" />
          <div className="flex-1 min-w-0">
            <div className="flex justify-between gap-3 text-sm">
              <span className="font-medium text-slate-900">{name}</span>
              <span className="text-xs text-slate-500">{from}</span>
            </div>
            <div className="mt-2 h-1 rounded-full bg-slate-200 overflow-hidden">
              <div
                style={{
                  "--delay": `${0.7 + i * 0.5}s`,
                  "--duration": "1.1s",
                }}
                className="landing-fill h-full rounded-full bg-brand"
              />
            </div>
          </div>
          <span
            style={{ "--delay": `${1.8 + i * 0.5}s` }}
            className="landing-pop size-5 flex items-center justify-center rounded-full bg-brand text-white"
          >
            <CheckIcon className="size-3" strokeWidth={3} />
          </span>
        </li>
      ))}
    </ul>
  </DemoWindow>
);

export default CollectDemo;
