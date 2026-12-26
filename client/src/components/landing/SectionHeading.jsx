const SectionHeading = ({ label, title, children, className = "" }) => (
  <div data-reveal className={`max-w-2xl ${className}`}>
    <p className="mb-4 flex items-center gap-2.5 text-sm font-semibold text-green-600">
      <span aria-hidden="true" className="size-2 rounded-full bg-green-500" />
      {label}
    </p>
    <h2 className="landing-heading font-semibold text-slate-900 text-balance">
      {title}
    </h2>
    {children && (
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-500 text-pretty">
        {children}
      </p>
    )}
  </div>
);

export default SectionHeading;
