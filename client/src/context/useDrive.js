import { useCallback, useRef, useState } from "react";
import api from "../config/api";
import { showError } from "./showError";

const MY_DRIVE = { id: null, name: "My Drive" };

// A search covers the whole drive; otherwise only the open folder is listed
const loadContent = async (folderId, search, sort) => {
  const parent = folderId ?? "null";
  const [folders, files, detail] = await Promise.all([
    api.get("/api/folders", {
      params: search ? { search, sort } : { parent_id: parent, sort },
    }),
    api.get("/api/files", {
      params: search ? { search, sort } : { folder_id: parent, sort },
    }),
    folderId && api.get(`/api/folders/${folderId}`),
  ]);
  return {
    folders: folders.data.folders,
    files: files.data.files,
    folder: detail?.data.folder ?? null,
    ancestors: detail?.data.breadcrumbs ?? [],
  };
};

const toBreadcrumbs = (ancestors, folder) =>
  folder
    ? [MY_DRIVE, ...ancestors, { id: folder.id, name: folder.name }]
    : [MY_DRIVE];

// The open folder with its contents, and how they are searched and sorted
export const useDrive = (isAuthenticated) => {
  const [breadcrumbs, setBreadcrumbs] = useState([MY_DRIVE]);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name_asc");
  // Goes up when the open page has to load its items again
  const [reloadCount, setReloadCount] = useState(0);
  const latestFetchId = useRef(0);

  // Resolves to whether it worked, or undefined if a newer fetch replaced it
  const fetchDriveContent = useCallback(
    async (folderId = null) => {
      if (!isAuthenticated) return;
      const fetchId = ++latestFetchId.current;
      const isOutdated = () => fetchId !== latestFetchId.current;
      try {
        const content = await loadContent(folderId, searchQuery.trim(), sortBy);
        if (isOutdated()) return;
        setFolders(content.folders);
        setFiles(content.files);
        setBreadcrumbs(toBreadcrumbs(content.ancestors, content.folder));
        return true;
      } catch (error) {
        if (isOutdated()) return;
        showError(error, "Failed to fetch drive content");
        return false;
      }
    },
    [isAuthenticated, searchQuery, sortBy],
  );

  return {
    breadcrumbs,
    folders,
    files,
    fetchDriveContent,
    reloadCount,
    reloadItems: () => setReloadCount((count) => count + 1),
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
  };
};
