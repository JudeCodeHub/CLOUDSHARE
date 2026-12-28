import { useState } from "react";
import { DownloadIcon, Trash2Icon } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../config/api";
import { showError } from "../../context/showError";
import { startZipDownload } from "../../hooks/startDownload";
import { toIds } from "../../hooks/useItemActions";
import { Button } from "../ui/Button";
import DeleteAccountModal from "./DeleteAccountModal";
import SettingsRow from "./SettingsRow";

// The items in My Drive itself, because folders bring their contents along
const fetchTopItems = async () => {
  const [folders, files] = await Promise.all([
    api.get("/api/folders", { params: { parent_id: "null" } }),
    api.get("/api/files", { params: { folder_id: "null" } }),
  ]);
  return { folders: folders.data.folders, files: files.data.files };
};

const DataSettings = () => {
  const [isPreparing, setIsPreparing] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const handleDownload = async () => {
    setIsPreparing(true);
    try {
      const items = await fetchTopItems();
      if (items.folders.length + items.files.length === 0) {
        toast.error("Your drive is empty");
        return;
      }
      await api.post("/api/items/zip/check", toIds(items));
      startZipDownload(toIds(items));
      toast.success("Downloading all your files");
    } catch (error) {
      showError(error, "Failed to download your files");
    } finally {
      setIsPreparing(false);
    }
  };

  return (
    <>
      <SettingsRow
        title="Download all files"
        description="One ZIP with all your folders and files, without the trash."
      >
        <div className="flex justify-end">
          <Button
            variant="secondary"
            icon={DownloadIcon}
            isLoading={isPreparing}
            onClick={handleDownload}
          >
            Download
          </Button>
        </div>
      </SettingsRow>
      <SettingsRow
        danger
        title="Delete account"
        description="Deletes your account and all your files for good."
      >
        <div className="flex justify-end">
          <Button
            variant="danger"
            icon={Trash2Icon}
            onClick={() => setIsDeleteOpen(true)}
          >
            Delete account
          </Button>
        </div>
      </SettingsRow>
      {isDeleteOpen && (
        <DeleteAccountModal onClose={() => setIsDeleteOpen(false)} />
      )}
    </>
  );
};

export default DataSettings;
