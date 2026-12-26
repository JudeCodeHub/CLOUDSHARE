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
import SettingsRow from "./SettingsRow";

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
    <>
      <SettingsRow
        title="Theme"
        description="System follows your device. Saved in this browser."
      >
        <div className="max-w-md">
          <SegmentedControl
            label="Theme"
            isLabelHidden
            options={THEMES}
            value={theme}
            onChange={setTheme}
          />
        </div>
      </SettingsRow>
      <SettingsRow
        title="Files and folders"
        description="How your drive and the trash are shown. Saved in this browser."
      >
        <div className="max-w-md">
          <SegmentedControl
            label="Files and folders"
            isLabelHidden
            options={VIEWS}
            value={view}
            onChange={setView}
          />
        </div>
      </SettingsRow>
    </>
  );
};

export default AppearanceSettings;
