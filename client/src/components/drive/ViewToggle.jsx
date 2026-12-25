import { LayoutGridIcon, ListIcon } from "lucide-react";
import { SegmentedControl } from "../ui/SegmentedControl";

const VIEWS = [
  { value: "grid", label: "Grid view", icon: LayoutGridIcon },
  { value: "list", label: "List view", icon: ListIcon },
];

const ViewToggle = ({ view, onChange }) => (
  <SegmentedControl
    label="View"
    options={VIEWS}
    value={view}
    onChange={onChange}
    isIconOnly
  />
);

export default ViewToggle;
