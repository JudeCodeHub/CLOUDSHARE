import { DownloadIcon, LinkIcon, Trash2Icon } from "lucide-react";
import { ItemDropdown } from "../ui/ItemDropdown";

const IconButton = ({ icon: Icon, label, danger = false, onClick }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={`p-1.5 rounded-lg text-slate-500 cursor-pointer transition ${
      danger
        ? "hover:text-white hover:bg-danger"
        : "hover:text-white hover:bg-brand"
    }`}
  >
    <Icon className="size-4" />
  </button>
);

// On small screens the buttons are in the menu instead
const RowActions = ({ item, onCopyLink, ...menuProps }) => (
  <div className="relative flex items-center justify-end gap-1">
    <div className="hidden lg:flex items-center gap-1">
      <IconButton
        icon={LinkIcon}
        label="Copy link"
        onClick={() => onCopyLink(item)}
      />
      <IconButton
        icon={DownloadIcon}
        label="Download"
        onClick={() => menuProps.onDownload(item)}
      />
      <IconButton
        icon={Trash2Icon}
        label="Move to trash"
        danger
        onClick={() => menuProps.onDelete(item)}
      />
    </div>
    <ItemDropdown
      item={item}
      isAlwaysVisible
      hasOuterButtons
      align="side"
      {...menuProps}
    />
  </div>
);

export default RowActions;
