import { FolderIcon } from "lucide-react";
import { DEFAULT_LOOK, getFolderColor } from "./folderLook";
import { useAllIcons } from "./useAllIcons";

// The icon of a folder in its color
const FolderSymbol = ({ folder, className = "size-5" }) => {
  const isDefault = !folder.icon || folder.icon === DEFAULT_LOOK.icon;
  const icons = useAllIcons(!isDefault);
  const Icon = (!isDefault && icons?.[folder.icon]) || FolderIcon;

  return (
    <Icon
      style={{ "--folder": getFolderColor(folder.color) }}
      className={`shrink-0 text-(--folder) ${Icon === FolderIcon ? "fill-(--folder)/25" : ""} ${className}`}
    />
  );
};

export default FolderSymbol;
