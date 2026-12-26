import { CheckIcon } from "lucide-react";
import DemoWindow from "./DemoWindow";

const STEPS = [
  "Looked in My Drive",
  "Created the folder Invoices",
  "Moved 8 files",
];

const AssistantDemo = () => (
  <DemoWindow title="CloudShare AI">
    <p className="landing-pop ml-auto w-fit max-w-[85%] px-4 py-2.5 rounded-2xl rounded-br-md bg-brand text-sm text-white">
      Put all my invoices in one folder
    </p>
    <ul className="mt-5 space-y-3">
      {STEPS.map((step, i) => (
        <li
          key={step}
          style={{ "--delay": `${0.6 + i * 0.55}s` }}
          className="landing-pop flex items-center gap-2.5 text-sm text-slate-600"
        >
          <span className="size-5 flex items-center justify-center rounded-full bg-green-100 text-green-600">
            <CheckIcon className="size-3" strokeWidth={3} />
          </span>
          {step}
        </li>
      ))}
    </ul>
    <p
      style={{ "--delay": "2.4s" }}
      className="landing-pop mt-5 text-sm leading-relaxed text-slate-900"
    >
      Done. Your 8 invoices are now in{" "}
      <span className="font-semibold text-green-600">Invoices</span>.
    </p>
  </DemoWindow>
);

export default AssistantDemo;
