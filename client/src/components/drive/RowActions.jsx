import { DownloadIcon, LinkIcon, Trash2Icon } from "lucide-react";
import { IconButton } from "../ui/IconButton";
import { ItemDropdown } from "../ui/ItemDropdown";

// On small screens the buttons are in the menu instead
const RowActions = ({ item, onCopyLink, ...menuProps }) => (
  <div className="relative flex items-center justify-end gap-1">
    <div className="hidden @2xl:flex items-center gap-1">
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
