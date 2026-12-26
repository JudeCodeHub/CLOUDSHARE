import { useRef } from "react";
import { CameraIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { useAvatarUpload } from "../../hooks/useAvatarUpload";
import { Avatar } from "../ui/Avatar";
import { Dropdown, DropdownItem } from "../ui/Dropdown";
import { PictureInput } from "../ui/PictureInput";
import { Spinner } from "../ui/Spinner";

// Shows a camera on hover. Touch screens have no hover, so there it always shows.
const PictureButton = ({ user, disabled, onClick }) => {
  const label = user?.avatar_url ? "Change picture" : "Add profile picture";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="group relative shrink-0 rounded-full cursor-pointer"
    >
      <Avatar user={user} className="size-10 text-sm" />
      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100 pointer-coarse:bg-black/35 transition-opacity">
        <CameraIcon className="size-4" />
      </span>
    </button>
  );
};

const AccountMenu = () => {
  const { user, logout, setSearchQuery } = useApp();
  const navigate = useNavigate();
  const { isSaving, uploadAvatar } = useAvatarUpload();
  const pictureInputRef = useRef(null);

  const openSettings = () => {
    setSearchQuery("");
    navigate("/settings");
  };

  return (
    <>
      <PictureInput inputRef={pictureInputRef} onSelect={uploadAvatar} />
      <Dropdown
        trigger={
          <button
            type="button"
            aria-label="Account menu"
            className="relative block rounded-full hover:opacity-85 transition cursor-pointer"
          >
            <Avatar user={user} />
            {isSaving && (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                <Spinner size="sm" className="text-white" />
              </span>
            )}
          </button>
        }
        className="w-64"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
          <PictureButton
            user={user}
            disabled={isSaving}
            onClick={() => pictureInputRef.current.click()}
          />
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
    </>
  );
};

export default AccountMenu;
