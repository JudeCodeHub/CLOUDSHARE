import { useCallback, useEffect, useState } from "react";
import { LaptopIcon, LogOutIcon, SmartphoneIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { formatDateTime } from "../../assets/assets";
import api from "../../config/api";
import { showError } from "../../context/showError";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { IconButton } from "../ui/IconButton";
import { Loader } from "../ui/Loader";
import SettingsCard from "./SettingsCard";

const Device = ({ session, disabled, onLogOut }) => {
  const Icon = session.is_mobile ? SmartphoneIcon : LaptopIcon;

  return (
    <li className="flex items-center gap-3 py-3">
      <span className="size-9 shrink-0 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        <Icon className="size-4.5" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900">
          {session.device ?? "Unknown device"}
        </p>
        <p className="text-xs text-slate-500">
          Logged in {formatDateTime(session.created_at)}
        </p>
      </div>
      {session.is_current ? (
        <span className="px-2.5 py-1 rounded-full bg-green-100 text-xs font-medium text-green-600">
          This device
        </span>
      ) : (
        <IconButton
          icon={LogOutIcon}
          label="Log out this device"
          danger
          disabled={disabled}
          onClick={onLogOut}
        />
      )}
    </li>
  );
};

const DeviceList = () => {
  const [sessions, setSessions] = useState(null);
  const [hasError, setHasError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const loadSessions = useCallback(
    () =>
      api
        .get("/api/auth/sessions")
        .then(({ data }) => {
          setSessions(data.sessions);
          setHasError(false);
        })
        .catch(() => setHasError(true)),
    [],
  );

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const logOut = async (path, message) => {
    setIsBusy(true);
    try {
      await api.delete(path);
      toast.success(message);
    } catch (error) {
      showError(error, "Failed to log out the device");
    }
    await loadSessions();
    setIsBusy(false);
    setIsConfirming(false);
  };

  const renderList = () => {
    if (hasError) {
      return (
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
          Couldn't load your devices.
          <Button variant="secondary" size="sm" onClick={loadSessions}>
            Try again
          </Button>
        </div>
      );
    }
    if (!sessions) return <Loader className="py-6" />;
    return (
      <ul className="-my-3 divide-y divide-slate-200">
        {sessions.map((session) => (
          <Device
            key={session.id}
            session={session}
            disabled={isBusy}
            onLogOut={() =>
              logOut(`/api/auth/sessions/${session.id}`, "Device logged out")
            }
          />
        ))}
      </ul>
    );
  };

  return (
    <SettingsCard
      title="Your devices"
      description="Where you are logged in right now."
      action={
        sessions?.length > 1 && (
          <Button
            variant="secondary"
            disabled={isBusy}
            onClick={() => setIsConfirming(true)}
          >
            Log out all others
          </Button>
        )
      }
    >
      {renderList()}
      <ConfirmDialog
        isOpen={isConfirming}
        onClose={() => setIsConfirming(false)}
        onConfirm={() =>
          logOut("/api/auth/sessions", "Other devices were logged out")
        }
        title="Log out all other devices?"
        message="You stay logged in here. Everywhere else you have to log in again."
        confirmText="Log out"
        isLoading={isBusy}
      />
    </SettingsCard>
  );
};

export default DeviceList;
