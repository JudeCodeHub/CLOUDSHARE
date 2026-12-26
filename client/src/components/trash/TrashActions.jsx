import { RotateCcwIcon, Trash2Icon } from "lucide-react";
import { IconButton } from "../ui/IconButton";

// Above the button that covers the card or row
const TrashActions = ({ item, disabled, onRestore, onDelete }) => (
  <div className="relative flex shrink-0 items-center justify-end gap-1">
    <IconButton
      icon={RotateCcwIcon}
      label="Restore"
      aria-label={`Restore ${item.name}`}
      disabled={disabled}
      onClick={onRestore}
    />
    <IconButton
      icon={Trash2Icon}
      label="Delete permanently"
      aria-label={`Delete ${item.name} permanently`}
      danger
      disabled={disabled}
      onClick={onDelete}
    />
  </div>
);

export default TrashActions;
