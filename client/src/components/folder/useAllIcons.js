import { useEffect, useState } from "react";

let loadedIcons = null;
let loading = null;

const loadIcons = () => {
  loading ??= import("./allIcons")
    .then(({ icons }) => {
      loadedIcons = icons;
    })
    .catch(() => {
      // Tries again the next time
      loading = null;
    });
  return loading;
};

// Every icon by its name, or null while loading or when none are needed yet
export const useAllIcons = (isNeeded = true) => {
  const [icons, setIcons] = useState(loadedIcons);

  useEffect(() => {
    if (!isNeeded || icons) return;
    let isCurrent = true;
    loadIcons().then(() => isCurrent && setIcons(loadedIcons));
    return () => {
      isCurrent = false;
    };
  }, [isNeeded, icons]);

  return icons;
};
