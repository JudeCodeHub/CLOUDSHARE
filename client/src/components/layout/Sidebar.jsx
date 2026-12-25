import React, { useRef } from "react";
import { useApp } from "../../context/AppContext";
import { Link, useLocation } from "react-router-dom";
import {
  FolderPlusIcon,
  HardDriveIcon,
  HardDriveUploadIcon,
  PlusIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { Dropdown, DropdownItem } from "../ui/Dropdown";
import { ProgressBar } from "../ui/ProgressBar";
import { formatBytes } from "../../assets/assets";

const Sidebar = ({ onCreateFolderClick, isMobileOpen, setIsMobileOpen }) => {
  const {
    user,
    currentFolderId,
    isUploading,
    uploadProgress,
    uploadFiles,
    setSearchQuery,
  } = useApp();
  const location = useLocation();
  const fileInputRef = useRef(null);

  const handleFilesSelected = (e) => {
    const selected = Array.from(e.target.files);
    // Reset so picking the same file again still fires onChange
    e.target.value = "";
    uploadFiles(selected, currentFolderId);
  };

  const storage_used = Number(user?.storage_used ?? 0);
  const storage_limit = Number(user?.storage_limit ?? 1073741824); // 1GB default limit

  const used_percentage = Math.min(
    100,
    Math.round((storage_used / storage_limit) * 100),
  );

  const navItems = [
    { label: "My Drive", path: "/", icon: HardDriveIcon },
    { label: "Shared Files", path: "/shared", icon: UsersIcon },
    { label: "Trash", path: "/trash", icon: Trash2Icon },
  ];

  return (
    <>
      {/* Mobile overlay backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 md:translate-x-0  ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Brand logo header */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-200">
          <img src="/logo.svg" alt="Logo" className="size-12" />
          <div>
            <h1 className="text-xl font-medium uppercase  text-slate-800">
              CloudShare
            </h1>
            <p className="text-xs text-slate-500 tracking-wider font-medium uppercase">
              Cloud Storage
            </p>
          </div>
        </div>

        {/* upload CTA Dropdown */}
        <div className="p-4 ">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFilesSelected}
            multiple
            className="hidden"
          />

          <Dropdown
            trigger={
              <button
                type="button"
                disabled={isUploading}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold text-sm rounded-lg transition-all disabled:opacity-50 cursor-pointer"
              >
                <PlusIcon className="size-5" />
                <span>
                  {isUploading ? `Uploading ${uploadProgress}%` : "New Item"}
                </span>
              </button>
            }
            align="left"
            className="w-32"
          >
            <DropdownItem
              icon={HardDriveUploadIcon}
              onClick={() => fileInputRef.current.click()}
            >
              Upload Files
            </DropdownItem>

            <DropdownItem
              icon={FolderPlusIcon}
              onClick={() => {
                setIsMobileOpen(false);
                onCreateFolderClick();
              }}
            >
              New Folder
            </DropdownItem>
          </Dropdown>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? location.pathname === "/" ||
                  location.pathname.startsWith("/drive")
                : location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => {
                  setSearchQuery("");
                  setIsMobileOpen(false);
                }}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-all ${isActive ? "border-r-3 border-green-500 bg-linear-to-r from-green-50 to-green-100 text-green-600" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`}
              >
                <Icon
                  className={`size-4.5 ${isActive ? "text-green-500" : "text-slate-500"}`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Storage usage widget */}
        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-600 font-medium">Storage </span>
            <span className="text-slate-900 font-semibold">
              {used_percentage}%
            </span>
          </div>
          <ProgressBar progress={used_percentage} color={used_percentage > 90 ? "bg-red-500" : used_percentage > 75 ? "bg-amber-600" : "bg-green-500"}/>
            <p className="text-[11px] text-slate-500 mt-2">
              {formatBytes(storage_used)} of {formatBytes(storage_limit)} used
            </p>
        </div>
      </aside>
    </>
  );
};
export default Sidebar;
