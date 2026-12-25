import { useEffect, useRef } from "react";

const MAX_CHECKS = 10;
const CHECK_DELAY_MS = 1500;

// Thumbnails are made shortly after an upload, so reload a few times for them
export const useThumbnailRefresh = (files, folderId, reload) => {
  const isPending = files.some((file) => file.is_thumbnail_pending);
  const checksLeft = useRef(0);

  useEffect(() => {
    checksLeft.current = MAX_CHECKS;
  }, [folderId, isPending]);

  useEffect(() => {
    if (!isPending || checksLeft.current === 0) return;
    const timer = setTimeout(() => {
      checksLeft.current -= 1;
      reload(folderId);
    }, CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [files, isPending, folderId, reload]);
};
