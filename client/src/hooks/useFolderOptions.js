import { useEffect, useState } from "react";
import api from "../config/api";

// Flattens the folder tree, without the excluded folders and their contents
const buildOptions = (folders, excludedIds, parentId = null, depth = 0) =>
  folders
    .filter(
      (f) => (f.parent_id || null) === parentId && !excludedIds.includes(f.id),
    )
    .flatMap((f) => {
      const children = buildOptions(folders, excludedIds, f.id, depth + 1);
      const hasChildren = children.length > 0;
      return [
        { id: f.id, name: f.name, parentId, depth, hasChildren },
        ...children,
      ];
    });

// Every folder of the user, for a FolderPicker. options is null while loading.
export const useFolderOptions = (excludedIds = []) => {
  const [folders, setFolders] = useState(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    api
      .get("/api/folders")
      .then(({ data }) => {
        if (isCurrent) setFolders(data.folders);
      })
      .catch(() => {
        if (isCurrent) setHasError(true);
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  return { options: folders && buildOptions(folders, excludedIds), hasError };
};
