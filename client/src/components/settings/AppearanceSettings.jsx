import {
  LayoutGridIcon,
  ListIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
} from "lucide-react";
import { useDriveView } from "../../hooks/useDriveView";
import { useTheme } from "../../hooks/useTheme";
import { SegmentedControl } from "../ui/SegmentedControl";
import SettingsCard from "./SettingsCard";

const THEMES = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: MonitorIcon },
];

const VIEWS = [
  { value: "list", label: "List", icon: ListIcon },
  { value: "grid", label: "Grid", icon: LayoutGridIcon },
];

const AppearanceSettings = () => {
  const { theme, setTheme } = useTheme();
  const [view, setView] = useDriveView();

  return (
    <SettingsCard
      title="Appearance"
      description="These choices are saved in this browser."
    >
      <div className="max-w-md space-y-5">
        <SegmentedControl
          label="Theme (System follows your device)"
          options={THEMES}
          value={theme}
          onChange={setTheme}
        />
        <SegmentedControl
          label="Show files and folders as"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
      </div>
    </SettingsCard>
  );
};

export default AppearanceSettings;
