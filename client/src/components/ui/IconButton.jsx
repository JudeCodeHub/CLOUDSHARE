export const IconButton = ({ icon: Icon, label, danger = false, ...props }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`p-1.5 rounded-lg text-slate-500 cursor-pointer transition disabled:opacity-50 disabled:pointer-events-none ${
      danger
        ? "hover:text-white hover:bg-danger"
        : "hover:text-white hover:bg-brand"
    }`}
    {...props}
  >
    <Icon className="size-4" />
  </button>
);
