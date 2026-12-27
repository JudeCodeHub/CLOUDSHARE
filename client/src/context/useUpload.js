import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getCurrentPlan } from "../assets/plans";
import api from "../config/api";
import { describeError } from "./showError";
import { createUploadQueue, isUnfinished } from "./uploadQueue";

const REFRESH_DELAY_MS = 500;

const send = ({ file, folderId }, { signal, onProgress }) => {
  const formData = new FormData();
  formData.append("files", file);
  if (folderId) formData.append("folder_id", folderId);
  return api.post("/api/files/upload", formData, {
    signal,
    onUploadProgress: ({ loaded, total }) => {
      if (total) onProgress(loaded / total);
    },
  });
};

export const uploadQueue = createUploadQueue({
  send,
  describeError: (error) => describeError(error, "Failed to upload"),
});

export const useUploads = () =>
  useSyncExternalStore(uploadQueue.subscribe, uploadQueue.getItems);

export const useUpload = ({ user, refreshUser }) => {
  const savedCount = useSyncExternalStore(
    uploadQueue.subscribe,
    uploadQueue.getSavedCount,
  );
  // Goes up after files were saved, so the open folder knows when to reload
  const [uploadVersion, setUploadVersion] = useState(0);
  const refreshTimer = useRef(null);

  // Many small files can finish together, so they share one refresh
  useEffect(() => {
    if (savedCount === 0 || refreshTimer.current) return;
    refreshTimer.current = setTimeout(() => {
      refreshTimer.current = null;
      setUploadVersion((version) => version + 1);
      refreshUser();
    }, REFRESH_DELAY_MS);
  }, [savedCount, refreshUser]);

  // Uploads never continue after a logout
  const userId = user?.id;
  useEffect(() => {
    if (!userId) uploadQueue.clear();
  }, [userId]);

  const uploadFiles = (files, folderId = null) => {
    if (files.length === 0) return;
    const pendingSize = uploadQueue
      .getItems()
      .filter(isUnfinished)
      .reduce((sum, item) => sum + item.size, 0);
    uploadQueue.add(files, {
      folderId,
      freeSpace: user.storage_limit - user.storage_used - pendingSize,
      maxFileSize: getCurrentPlan(user).limits.fileSize,
    });
  };

  return { uploadFiles, uploadVersion };
};
