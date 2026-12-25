import { useRef } from "react";
import { FolderPlusIcon, HardDriveUploadIcon, PlusIcon } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Dropdown, DropdownItem } from "../ui/Dropdown";

const NewItemMenu = ({ onCreateFolder, onUpload }) => {
  const { currentFolderId, isUploading, uploadFiles } = useApp();
  const fileInputRef = useRef(null);

  const handleFilesSelected = (e) => {
    const selected = Array.from(e.target.files);
    // Reset so picking the same file again still fires onChange
    e.target.value = "";
    uploadFiles(selected, currentFolderId);
    onUpload();
  };

  return (
    <div className="p-4">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFilesSelected}
        multiple
        className="hidden"
      />
      <Dropdown
        trigger={
          <button
            type="button"
            disabled={isUploading}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-green-500 hover:bg-green-600 dark:bg-brand dark:hover:bg-brand-hover text-white font-semibold text-sm rounded-lg transition-all disabled:opacity-50 cursor-pointer"
          >
            <PlusIcon className="size-5" />
            <span>New Item</span>
          </button>
        }
        align="left"
        className="w-32"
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
