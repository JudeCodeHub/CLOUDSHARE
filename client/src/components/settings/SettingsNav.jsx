import { Link } from "react-router-dom";

const SettingsNav = ({ sections, activeId }) => (
  <nav
    aria-label="Settings"
    className="flex gap-6 @3xl:gap-8 px-5 @3xl:px-8 overflow-x-auto [scrollbar-width:none]"
  >
    {sections.map(({ id, label, icon: Icon }) => {
      const isActive = id === activeId;
      return (
        <Link
          key={id}
          to={`/settings/${id}`}
          aria-current={isActive ? "page" : undefined}
          className={`flex items-center gap-2 py-3.5 border-b-2 text-sm font-medium whitespace-nowrap transition-colors ${isActive ? "border-green-500 text-green-600" : "border-transparent text-slate-500 hover:text-slate-900"}`}
        >
          <Icon className="size-4 shrink-0" />
          {label}
        </Link>
      );
    })}
  </nav>
);

export default SettingsNav;
