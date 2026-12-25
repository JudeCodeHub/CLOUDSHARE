import { useState } from "react";
import { KeyRoundIcon, LogOutIcon, UserIcon } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Dropdown, DropdownItem } from "../ui/Dropdown";
import ChangePasswordModal from "./ChangePasswordModal";

const AccountMenu = () => {
  const { user, logout } = useApp();
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);

  return (
    <>
      <Dropdown
        trigger={
          <button
            type="button"
            aria-label="Account menu"
            className="size-9 rounded-full bg-green-600 text-white font-semibold text-sm flex items-center justify-center border border-green-700 hover:bg-green-700 dark:bg-brand dark:border-brand dark:hover:bg-brand-hover transition"
          >
            {user?.name?.charAt(0).toUpperCase() || (
              <UserIcon className="size-4" />
            )}
          </button>
        }
      >
        <div className="px-4 py-3 border-b border-slate-200">
          <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
        </div>
        <DropdownItem
          icon={KeyRoundIcon}
          onClick={() => setIsPasswordOpen(true)}
        >
          {user?.has_password ? "Change password" : "Set a password"}
        </DropdownItem>
        <DropdownItem icon={LogOutIcon} danger onClick={logout}>
          Log out
        </DropdownItem>
      </Dropdown>
      {isPasswordOpen && (
        <ChangePasswordModal onClose={() => setIsPasswordOpen(false)} />
      )}
    </>
  );
};

export default AccountMenu;
