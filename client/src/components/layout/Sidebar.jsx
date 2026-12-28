import {
  HardDriveIcon,
  InboxIcon,
  SettingsIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import PlanBadge from "./PlanBadge";
import StorageUsage from "./StorageUsage";
import UpgradeCard from "./UpgradeCard";

const NAV_ITEMS = [
  { label: "My Drive", path: "/", icon: HardDriveIcon },
  { label: "Shared Files", path: "/shared", icon: UsersIcon },
  { label: "File Requests", path: "/requests", icon: InboxIcon },
  { label: "Trash", path: "/trash", icon: Trash2Icon },
];

const SETTINGS = { label: "Settings", path: "/settings", icon: SettingsIcon };

const isActivePath = (path, pathname) =>
  pathname === path ||
  pathname.startsWith(path === "/" ? "/drive/" : `${path}/`);

const NavItem = ({ label, path, icon: Icon, isActive, onClick }) => (
  <Link
    to={path}
    onClick={onClick}
    className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-all ${isActive ? "border-r-3 border-green-500 bg-linear-to-r from-green-50 to-green-100 text-green-600" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`}
  >
    <Icon
      className={`size-4.5 ${isActive ? "text-green-500" : "text-slate-500"}`}
    />
    <span>{label}</span>
  </Link>
);

const Sidebar = ({ isMobileOpen, setIsMobileOpen }) => {
  const { user, setSearchQuery } = useApp();
  const { pathname } = useLocation();
  const close = () => setIsMobileOpen(false);

  const renderItem = (item) => (
    <NavItem
      key={item.path}
      {...item}
      isActive={isActivePath(item.path, pathname)}
      onClick={() => {
        setSearchQuery("");
        close();
      }}
    />
  );

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 dark:bg-black/60 backdrop-blur-xs md:hidden"
          onClick={close}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 md:bottom-3 z-40 w-64 overflow-hidden bg-surface border-r md:border-b border-slate-200 md:rounded-br-2xl flex flex-col transition-transform duration-300 md:translate-x-0 ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="h-16 shrink-0 flex items-center gap-3 px-6 border-b border-slate-200">
          <img src="/logo.svg" alt="Logo" className="size-9" />
          <div className="min-w-0">
            <div className="flex items-start gap-1.5">
              <h1 className="text-base leading-tight font-medium uppercase text-slate-800">
                CloudShare
              </h1>
              <PlanBadge user={user} />
            </div>
            <p className="text-[11px] leading-tight text-slate-500 tracking-wider font-medium uppercase">
              Cloud Storage
            </p>
          </div>
        </div>

        <nav className="flex-1 flex flex-col gap-1 px-3 py-4 overflow-y-auto">
          {NAV_ITEMS.map(renderItem)}
          {renderItem(SETTINGS)}
          <div className="mt-auto">
            <UpgradeCard onClick={close} />
          </div>
        </nav>

        <StorageUsage />
      </aside>
    </>
  );
};

export default Sidebar;
