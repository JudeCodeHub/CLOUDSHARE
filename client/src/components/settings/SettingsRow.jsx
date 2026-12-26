// One setting: what it is on the left, and its controls on the right
const SettingsRow = ({ title, description, danger = false, children }) => (
  <section className="grid @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-12 gap-y-4 p-5 @3xl:px-8 @3xl:py-7">
    <div>
      <h2
        className={`text-base font-medium ${danger ? "text-red-600" : "text-slate-900"}`}
      >
        {title}
      </h2>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-slate-500 leading-relaxed">
          {description}
        </p>
      )}
    </div>
    <div className="min-w-0 @3xl:self-center">{children}</div>
  </section>
);

export default SettingsRow;
