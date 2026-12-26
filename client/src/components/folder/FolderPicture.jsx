import { getFolderColor } from "./folderLook";
import FolderSymbol from "./FolderSymbol";

const FolderPicture = ({
  folder,
  className = "size-9 rounded-lg",
  iconClassName,
}) => (
  <div
    style={{ "--folder": getFolderColor(folder.color) }}
    className={`shrink-0 bg-(--folder)/10 border border-(--folder)/20 flex items-center justify-center ${className}`}
  >
    <FolderSymbol folder={folder} className={iconClassName} />
  </div>
);

export default FolderPicture;
