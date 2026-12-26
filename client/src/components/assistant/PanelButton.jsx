const PanelButton = ({ icon: Icon, label, onClick }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition"
  >
    <Icon className="size-4.5" />
  </button>
);

export default PanelButton;
