import { LogOutIcon, SettingsIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { Avatar } from "../ui/Avatar";
import { Dropdown, DropdownItem } from "../ui/Dropdown";

const AccountMenu = () => {
  const { user, logout, setSearchQuery } = useApp();
  const navigate = useNavigate();

  const openSettings = () => {
    setSearchQuery("");
    navigate("/settings");
  };

  return (
    <Dropdown
      trigger={
        <button
          type="button"
          aria-label="Account menu"
          className="block rounded-full hover:opacity-85 transition cursor-pointer"
        >
          <Avatar user={user} />
        </button>
      }
      className="w-64"
    >
      <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
        <Avatar user={user} className="size-10 text-sm" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 truncate">
            {user?.name}
          </p>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
        </div>
      </div>
      <DropdownItem icon={SettingsIcon} onClick={openSettings}>
        Settings
      </DropdownItem>
      <DropdownItem icon={LogOutIcon} danger onClick={logout}>
        Log out
      </DropdownItem>
    </Dropdown>
  );
};

export default AccountMenu;
