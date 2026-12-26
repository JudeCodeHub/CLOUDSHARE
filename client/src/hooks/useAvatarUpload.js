import { useState } from "react";
import { toast } from "react-hot-toast";
import api from "../config/api";
import { useApp } from "../context/AppContext";
import { showError } from "../context/showError";

const MAX_MB = 10;

// Adds or changes the profile picture of the logged-in user
export const useAvatarUpload = () => {
  const { setUser } = useApp();
  const [isSaving, setIsSaving] = useState(false);

  const uploadAvatar = async (file) => {
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`The picture can be at most ${MAX_MB} MB`);
      return;
    }
    const formData = new FormData();
    formData.append("avatar", file);
    setIsSaving(true);
    try {
      const { data } = await api.post("/api/auth/avatar", formData);
      setUser(data.user);
      toast.success("Profile picture saved");
    } catch (error) {
      showError(error, "Failed to save the picture");
    } finally {
      setIsSaving(false);
    }
  };

  return { isSaving, uploadAvatar };
};
