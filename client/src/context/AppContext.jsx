import { createContext, useContext } from "react";
import { useAuth } from "./useAuth";
import { useDrive } from "./useDrive";
import { useFeatures } from "./useFeatures";
import { useUpload } from "./useUpload";

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const features = useFeatures();
  const auth = useAuth();
  const drive = useDrive(auth.isAuthenticated);
  const upload = useUpload({
    user: auth.user,
    onUploaded: (folderId) =>
      Promise.all([auth.refreshUser(), drive.fetchDriveContent(folderId)]),
  });

  const logout = async () => {
    await auth.logout();
    drive.setSearchQuery("");
  };

  const value = { features, ...auth, ...drive, ...upload, logout };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);
