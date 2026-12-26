// A small window that shows a part of the app
const DemoWindow = ({ title, className = "", children }) => (
  <div
    className={`w-full max-w-md bg-surface border border-slate-200 rounded-2xl overflow-hidden ${className}`}
  >
    <div className="flex items-center gap-1.5 px-4 h-10 border-b border-slate-200">
      <span className="size-2 rounded-full bg-green-500" />
      <span className="size-2 rounded-full bg-slate-300" />
      <span className="size-2 rounded-full bg-slate-300" />
      <span className="ml-2 text-xs font-medium text-slate-500">{title}</span>
    </div>
    <div className="p-4 sm:p-5">{children}</div>
  </div>
);

export default DemoWindow;
