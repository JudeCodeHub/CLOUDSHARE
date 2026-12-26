// One box on a settings page, where action is shown next to the title
const SettingsCard = ({
  title,
  description,
  action,
  danger = false,
  children,
}) => (
  <section
    className={`p-5 sm:p-6 bg-surface border rounded-2xl ${danger ? "border-red-200" : "border-slate-200"}`}
  >
    {title && (
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex-1 basis-60">
          <h2
            className={`text-base font-medium ${danger ? "text-red-600" : "text-slate-900"}`}
          >
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-sm text-slate-500">{description}</p>
          )}
        </div>
        {action}
      </div>
    )}
    {children && <div className={title ? "mt-5" : ""}>{children}</div>}
  </section>
);

export default SettingsCard;
