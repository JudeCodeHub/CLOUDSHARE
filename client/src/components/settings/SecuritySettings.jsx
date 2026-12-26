import { useState } from "react";
import { useApp } from "../../context/AppContext";
import ChangePasswordModal from "./ChangePasswordModal";
import { Button } from "../ui/Button";
import DeviceList from "./DeviceList";
import SettingsCard from "./SettingsCard";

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
      <SettingsCard
        title="Password"
        description={
          user.has_password
            ? "Changing it logs you out on all other devices."
            : "You log in with Google. Set a password to also log in with your email."
        }
        action={
          <Button variant="secondary" onClick={() => setIsPasswordOpen(true)}>
            {user.has_password ? "Change password" : "Set a password"}
          </Button>
        }
      />
      {(user.has_google || features?.google_login) && (
        <SettingsCard
          title="Google login"
          description={
            user.has_google
              ? "You can log in with your Google account."
              : "Your account isn't connected to Google."
          }
          action={
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${user.has_google ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500"}`}
            >
              {user.has_google ? "Connected" : "Not connected"}
            </span>
          }
        />
      )}
      <DeviceList key={listKey} />
      {isPasswordOpen && <ChangePasswordModal onClose={closePassword} />}
    </>
  );
};

export default SecuritySettings;
