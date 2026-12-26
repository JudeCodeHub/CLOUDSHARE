import { useState } from "react";

const getKey = (kind, item) => `${kind}:${item.id}`;

// The picked folders and files. Another scope, such as a new folder, starts empty.
export const useSelection = ({ folders, files, scope }) => {
  const [state, setState] = useState({ scope, keys: [] });
  const keys = state.scope === scope ? state.keys : [];
  const setKeys = (next) => setState({ scope, keys: next });

  const isSelected = (kind, item) => keys.includes(getKey(kind, item));
  // Only what is still on the page counts, for example after a delete
  const items = {
    folders: folders.filter((folder) => isSelected("folder", folder)),
    files: files.filter((file) => isSelected("file", file)),
  };
  const count = items.folders.length + items.files.length;

  return {
    items,
    count,
    isAll: count > 0 && count === folders.length + files.length,
    isSelected,
    toggle: (kind, item) => {
      const key = getKey(kind, item);
      setKeys(
        keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key],
      );
    },
    selectAll: () =>
      setKeys([
        ...folders.map((folder) => getKey("folder", folder)),
        ...files.map((file) => getKey("file", file)),
      ]),
    clear: () => setKeys([]),
  };
};
