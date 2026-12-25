import {
  HardDriveIcon,
  InboxIcon,
  SparklesIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import NewItemMenu from "./NewItemMenu";
import StorageUsage from "./StorageUsage";

const NAV_ITEMS = [
  { label: "My Drive", path: "/", icon: HardDriveIcon },
  { label: "Shared Files", path: "/shared", icon: UsersIcon },
  { label: "File Requests", path: "/requests", icon: InboxIcon },
  { label: "Ask AI", path: "/ask", icon: SparklesIcon, feature: "ai" },
  { label: "Trash", path: "/trash", icon: Trash2Icon },
];

const isActivePath = (path, pathname) =>
  pathname === path || (path === "/" && pathname.startsWith("/drive"));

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

const Sidebar = ({ onCreateFolderClick, isMobileOpen, setIsMobileOpen }) => {
  const { features, setSearchQuery } = useApp();
  const { pathname } = useLocation();
  const close = () => setIsMobileOpen(false);

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs md:hidden"
          onClick={close}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 md:translate-x-0 ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-200">
          <img src="/logo.svg" alt="Logo" className="size-12" />
          <div>
            <h1 className="text-xl font-medium uppercase text-slate-800">
              CloudShare
            </h1>
            <p className="text-xs text-slate-500 tracking-wider font-medium uppercase">
              Cloud Storage
            </p>
          </div>
        </div>

        <NewItemMenu
          onCreateFolder={() => {
            close();
            onCreateFolderClick();
          }}
        />

        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.filter(
            ({ feature }) => !feature || features?.[feature],
          ).map((item) => (
            <NavItem
              key={item.path}
              {...item}
              isActive={isActivePath(item.path, pathname)}
              onClick={() => {
                setSearchQuery("");
                close();
              }}
            />
          ))}
        </nav>

        <StorageUsage />
      </aside>
    </>
  );
};

export default Sidebar;
