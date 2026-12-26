import { createContext, useContext, useState } from "react";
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
    refreshUser: auth.refreshUser,
  });

  // null until it is opened for the first time
  const [isAssistantOpen, setIsAssistantOpen] = useState(null);

  const logout = async () => {
    await auth.logout();
    setIsAssistantOpen(null);
    drive.setSearchQuery("");
  };

  const value = {
    features,
    ...auth,
    ...drive,
    ...upload,
    logout,
    isAssistantOpen,
    setIsAssistantOpen,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);
