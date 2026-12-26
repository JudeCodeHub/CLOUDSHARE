import { Link } from "react-router-dom";

// A list on the left, or a row of tabs where there is little space
const SettingsNav = ({ sections, activeId }) => (
  <nav
    aria-label="Settings"
    className="flex @3xl:flex-col gap-1 @3xl:w-48 shrink-0 overflow-x-auto [scrollbar-width:none]"
  >
    {sections.map(({ id, label, icon: Icon }) => {
      const isActive = id === activeId;
      return (
        <Link
          key={id}
          to={`/settings/${id}`}
          aria-current={isActive ? "page" : undefined}
          className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${isActive ? "bg-green-100 text-green-600" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`}
        >
          <Icon className="size-4 shrink-0" />
          {label}
        </Link>
      );
    })}
  </nav>
);

export default SettingsNav;
