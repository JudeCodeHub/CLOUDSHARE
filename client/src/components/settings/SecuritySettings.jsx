import { useState } from "react";
import { useApp } from "../../context/AppContext";
import ChangePasswordModal from "./ChangePasswordModal";
import { Button } from "../ui/Button";
import DeviceList from "./DeviceList";
import SettingsRow from "./SettingsRow";

const SecuritySettings = () => {
  const { user, features } = useApp();
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  // Changing the password logs out the other devices, so the list loads again
  const [listKey, setListKey] = useState(0);

  const closePassword = () => {
    setIsPasswordOpen(false);
    setListKey((key) => key + 1);
  };

  return (
    <>
      <SettingsRow
        title="Password"
        description={
          user.has_password
            ? "Changing it logs you out on all other devices."
            : "You log in with Google. Set a password to also log in with your email."
        }
      >
        <Button variant="secondary" onClick={() => setIsPasswordOpen(true)}>
          {user.has_password ? "Change password" : "Set a password"}
        </Button>
      </SettingsRow>
      {(user.has_google || features?.google_login) && (
        <SettingsRow
          title="Google login"
          description={
            user.has_google
              ? "You can log in with your Google account."
              : "Your account isn't connected to Google."
          }
        >
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-medium ${user.has_google ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500"}`}
          >
            {user.has_google ? "Connected" : "Not connected"}
          </span>
        </SettingsRow>
      )}
      <DeviceList key={listKey} />
      {isPasswordOpen && <ChangePasswordModal onClose={closePassword} />}
    </>
  );
};

export default SecuritySettings;
