import { toast } from "react-hot-toast";
import api from "../config/api";
import { useApp } from "../context/AppContext";
import { showError } from "../context/showError";
import { showUndoToast } from "../components/ui/showUndoToast";
import { startDownload, startZipDownload } from "./startDownload";

export const toIds = ({ folders, files }) => ({
  folder_ids: folders.map((folder) => folder.id),
  file_ids: files.map((file) => file.id),
});

// For example "beach.jpeg" with quotes, or 3 items
export const describeItems = ({ folders, files }) => {
  const all = [...folders, ...files];
  return all.length === 1 ? `"${all[0].name}"` : `${all.length} items`;
};

// Actions for one or many items: { folders, files }
export const useItemActions = () => {
  const { reloadItems } = useApp();

  const restore = async (items) => {
    try {
      await api.post("/api/items/restore", toIds(items));
      toast.success(`${describeItems(items)} restored`);
    } catch (error) {
      showError(error, "Failed to restore");
    }
    reloadItems();
  };

  const moveToTrash = async (items) => {
    try {
      await api.post("/api/items/trash", toIds(items));
      showUndoToast(`${describeItems(items)} moved to trash`, () =>
        restore(items),
      );
    } catch (error) {
      showError(error, "Failed to move to trash");
    }
    reloadItems();
  };

  // One file comes straight from storage, anything else as a ZIP
  const download = async (items) => {
    try {
      if (items.folders.length === 0 && items.files.length === 1) {
        const { data } = await api.get(
          `/api/files/${items.files[0].id}/preview`,
        );
        startDownload(data.download_url);
      } else {
        const { data } = await api.post("/api/items/zip/check", toIds(items));
        startZipDownload(toIds(items));
        toast.success(`Downloading "${data.name}"`);
      }
    } catch (error) {
      showError(error, "Failed to download");
    }
  };

  return { moveToTrash, download };
};
