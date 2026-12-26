import { useState } from "react";
import { toast } from "react-hot-toast";
import api from "../config/api";
import { useApp } from "../context/AppContext";
import { showError } from "../context/showError";

const MAX_MB = 10;

// Adds, changes or removes the profile picture of the logged-in user
export const useAvatarUpload = () => {
  const { setUser } = useApp();
  const [isSaving, setIsSaving] = useState(false);

  const save = async (request, successMessage, errorMessage) => {
    setIsSaving(true);
    try {
      const { data } = await request();
      setUser(data.user);
      toast.success(successMessage);
    } catch (error) {
      showError(error, errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const uploadAvatar = (file) => {
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`The picture can be at most ${MAX_MB} MB`);
      return;
    }
    const formData = new FormData();
    formData.append("avatar", file);
    return save(
      () => api.post("/api/auth/avatar", formData),
      "Profile picture saved",
      "Failed to save the picture",
    );
  };

  const removeAvatar = () =>
    save(
      () => api.delete("/api/auth/avatar"),
      "Profile picture removed",
      "Failed to remove the picture",
    );

  return { isSaving, uploadAvatar, removeAvatar };
};
