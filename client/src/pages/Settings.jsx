import {
  CreditCardIcon,
  DatabaseIcon,
  HardDriveIcon,
  PaletteIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react";
import { Navigate, useParams } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle";
import AccountSummary from "../components/settings/AccountSummary";
import AppearanceSettings from "../components/settings/AppearanceSettings";
import DataSettings from "../components/settings/DataSettings";
import PlanSettings from "../components/settings/PlanSettings";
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
    id: "plan",
    label: "Plan",
    icon: CreditCardIcon,
    Content: PlanSettings,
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
    <div className="space-y-4">
      <div className="bg-surface border border-slate-200 rounded-2xl divide-y divide-slate-200 overflow-hidden">
        <AccountSummary />
        <SettingsNav sections={SECTIONS} activeId={active.id} />
      </div>
      <div className="bg-surface border border-slate-200 rounded-2xl divide-y divide-slate-200">
        <active.Content />
      </div>
    </div>
  );
};

export default Settings;
