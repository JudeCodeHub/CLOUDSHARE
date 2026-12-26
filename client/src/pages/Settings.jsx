import {
  DatabaseIcon,
  HardDriveIcon,
  PaletteIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react";
import { Navigate, useParams } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle";
import AppearanceSettings from "../components/settings/AppearanceSettings";
import DataSettings from "../components/settings/DataSettings";
import ProfileSettings from "../components/settings/ProfileSettings";
import SecuritySettings from "../components/settings/SecuritySettings";
import SettingsNav from "../components/settings/SettingsNav";
import StorageSettings from "../components/settings/StorageSettings";

const SECTIONS = [
  {
    id: "profile",
    label: "Profile",
    icon: UserIcon,
    Content: ProfileSettings,
  },
  {
    id: "security",
    label: "Security",
    icon: ShieldCheckIcon,
    Content: SecuritySettings,
  },
  {
    id: "appearance",
    label: "Appearance",
    icon: PaletteIcon,
    Content: AppearanceSettings,
  },
  {
    id: "storage",
    label: "Storage",
    icon: HardDriveIcon,
    Content: StorageSettings,
  },
  {
    id: "data",
    label: "Your data",
    icon: DatabaseIcon,
    Content: DataSettings,
  },
];

const Settings = () => {
  const { section = "profile" } = useParams();
  usePageTitle("Settings");
  const active = SECTIONS.find(({ id }) => id === section);

  if (!active) return <Navigate to="/settings" replace />;

  return (
    <div className="flex flex-col @3xl:flex-row gap-5 @3xl:gap-8">
      <SettingsNav sections={SECTIONS} activeId={active.id} />
      <div className="flex-1 min-w-0 max-w-3xl space-y-4">
        <active.Content />
      </div>
    </div>
  );
};

export default Settings;
