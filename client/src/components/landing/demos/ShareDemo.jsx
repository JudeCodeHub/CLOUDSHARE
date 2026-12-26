import {
  CalendarClockIcon,
  DownloadIcon,
  LinkIcon,
  LockIcon,
} from "lucide-react";
import DemoWindow from "./DemoWindow";

const SETTINGS = [
  { label: "Password", value: "On", icon: LockIcon },
  { label: "Expires", value: "In 7 days", icon: CalendarClockIcon },
  { label: "Download limit", value: "5 times", icon: DownloadIcon },
];

const ShareDemo = () => (
  <DemoWindow title="Share Brand photos">
    <div className="flex items-center gap-2 p-1.5 pl-3.5 border border-slate-300 rounded-xl">
      <LinkIcon className="size-4 shrink-0 text-slate-400" />
      <span className="flex-1 min-w-0 truncate text-sm text-slate-700">
        cloudshare/s/brand-photos
      </span>
      <span className="px-3 py-1.5 rounded-lg bg-brand text-xs font-semibold text-white">
        Copy link
      </span>
    </div>
    <ul className="mt-4 divide-y divide-slate-200">
      {SETTINGS.map(({ label, value, icon: Icon }, i) => (
        <li
          key={label}
          style={{ "--delay": `${0.25 + i * 0.22}s` }}
          className="landing-pop flex items-center gap-3 py-3.5"
        >
          <Icon className="size-4.5 text-green-600" />
          <span className="flex-1 text-sm font-medium text-slate-900">
            {label}
          </span>
          <span className="text-sm text-slate-500">{value}</span>
          <span className="w-9 p-0.5 rounded-full bg-brand flex justify-end">
            <span className="size-4 rounded-full bg-white" />
          </span>
        </li>
      ))}
    </ul>
  </DemoWindow>
);

export default ShareDemo;
