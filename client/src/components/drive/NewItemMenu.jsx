import { useRef } from "react";
import { FolderPlusIcon, HardDriveUploadIcon, PlusIcon } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Button } from "../ui/Button";
import { Dropdown, DropdownItem } from "../ui/Dropdown";

// Adds files and folders to the folder that is open
const NewItemMenu = ({ folderId, onCreateFolder }) => {
  const { isUploading, uploadFiles } = useApp();
  const fileInputRef = useRef(null);

  const handleFilesSelected = (e) => {
    const selected = Array.from(e.target.files);
    // Reset so picking the same file again still fires onChange
    e.target.value = "";
    uploadFiles(selected, folderId);
  };

  return (
    <div className="shrink-0">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFilesSelected}
        multiple
        className="hidden"
      />
      <Dropdown
        trigger={
          <Button icon={PlusIcon} disabled={isUploading}>
            New Item
          </Button>
        }
        className="w-40"
      >
        <DropdownItem
          icon={HardDriveUploadIcon}
          onClick={() => fileInputRef.current.click()}
        >
          Upload Files
        </DropdownItem>
        <DropdownItem icon={FolderPlusIcon} onClick={onCreateFolder}>
          New Folder
        </DropdownItem>
      </Dropdown>
    </div>
  );
};

export default NewItemMenu;
