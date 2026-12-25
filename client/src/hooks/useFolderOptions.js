import { useEffect, useState } from "react";
import api from "../config/api";

// Flattens the folder tree, without the excluded folder and its contents
const buildOptions = (folders, excludedId, parentId = null, depth = 0) =>
  folders
    .filter((f) => (f.parent_id || null) === parentId && f.id !== excludedId)
    .flatMap((f) => {
      const children = buildOptions(folders, excludedId, f.id, depth + 1);
      const hasChildren = children.length > 0;
      return [
        { id: f.id, name: f.name, parentId, depth, hasChildren },
        ...children,
      ];
    });

// Every folder of the user, for a FolderPicker. options is null while loading.
export const useFolderOptions = (excludedId = null) => {
  const [options, setOptions] = useState(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    api
      .get("/api/folders")
      .then(({ data }) => {
        if (isCurrent) setOptions(buildOptions(data.folders, excludedId));
      })
      .catch(() => {
        if (isCurrent) setHasError(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [excludedId]);

  return { options, hasError };
};
