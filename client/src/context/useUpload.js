import { useState } from "react";
import { toast } from "react-hot-toast";
import { pluralizeFiles } from "../assets/assets";
import api from "../config/api";
import { showError } from "./showError";

const hasSpaceFor = (files, user) => {
  const uploadSize = files.reduce((sum, file) => sum + file.size, 0);
  return uploadSize <= user.storage_limit - user.storage_used;
};

const toFormData = (files, folderId) => {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));
  if (folderId) formData.append("folder_id", folderId);
  return formData;
};

export const useUpload = ({ user, onUploaded }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadName, setUploadName] = useState("");

  const uploadFiles = async (files, folderId = null) => {
    if (files.length === 0 || isUploading) return;
    if (!hasSpaceFor(files, user)) {
      toast.error("Not enough storage space for this upload");
      return;
    }

    setUploadProgress(0);
    setUploadName(
      files.length === 1 ? files[0].name : pluralizeFiles(files.length),
    );
    setIsUploading(true);
    try {
      await api.post("/api/files/upload", toFormData(files, folderId), {
        onUploadProgress: ({ loaded, total }) => {
          // 100% only after the server has saved the files
          if (total)
            setUploadProgress(Math.min(99, Math.round((loaded / total) * 100)));
        },
      });
      setUploadProgress(100);
      toast.success(
        files.length === 1 ? "File uploaded" : `${files.length} files uploaded`,
      );
      await onUploaded(folderId);
    } catch (error) {
      showError(error, "Failed to upload files");
    } finally {
      setIsUploading(false);
    }
  };

  return { isUploading, uploadProgress, uploadName, uploadFiles };
};
