export function PageHeader({
  icon: Icon,
  title,
  description,
  danger = false,
  action,
}) {
  return (
    <div className="flex items-center justify-between gap-4 mb-6">
      <div className="flex items-center gap-3">
        <div
          className={`size-10.5 shrink-0 rounded-xl border flex items-center justify-center ${
            danger
              ? "bg-red-50 border-red-200 text-red-600"
              : "bg-green-50 border-green-100 text-green-600"
          }`}
        >
          <Icon className="size-5" />
        </div>
        <div>
          <h1 className="text-xl font-medium text-slate-900 leading-tight">
            {title}
          </h1>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}
