import {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { toast } from "react-hot-toast";
import api from "../config/api";

const AppContext = createContext();

const ROOT_BREADCRUMB = [{ id: null, name: "My Drive" }];

const getErrMsg = (error, fallback) => {
  return error?.response?.data?.error || fallback || "Something went wrong";
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  //upload global state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  //drive view state
  const [currentFolder, setCurrentFolder] = useState(null);
  const [breadcrumbs, setBreadcrumbs] = useState(ROOT_BREADCRUMB);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [isDriveLoading, setIsDriveLoading] = useState(false);

  //Filter and Sort
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name_asc");

  //Refresh User profile and storage status
  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get("/api/auth/me");
      setUser(data.user);
      return data.user;
    } catch (error) {
      setUser(null);
      return null;
    }
  }, []);

  //check auth status on mount
  useEffect(() => {
    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  //Auth action helper function
  const authAction = async (requestFn, successMsg, errorFallback) => {
    try {
      const { data } = await requestFn();
      setUser(data.user);
      if (successMsg) toast.success(successMsg);
      return true;
    } catch (error) {
      toast.error(getErrMsg(error, errorFallback));
      return false;
    }
  };

  const login = (email, password) => {
    return authAction(
      () => api.post("/api/auth/login", { email, password }),
      "Welcome back!",
      "Failed to login",
    );
  };

  const register = (name, email, password) => {
    return authAction(
      () => api.post("/api/auth/register", { name, email, password }),
      "Account created successfully!",
      "Failed to create account",
    );
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
      setUser(null);
      toast.success("Logged out successfully");
    } catch (error) {
      toast.error(getErrMsg(error, "Failed to logout"));
    }
  };

  const isAuthenticated = !!user;
  const latestFetchId = useRef(0);

  // Resolves to true on success, false on failure, or undefined if a newer fetch
  // replaced this one. Pass the folder to load (null = My Drive). It is an argument rather than a
  // dependency so that loading a folder never changes this function's identity.
  const fetchDriveContent = useCallback(
    async (
      folderId = null,
      search = searchQuery,
      sort = sortBy,
    ) => {
      if (!isAuthenticated) return;
      const fetchId = ++latestFetchId.current;
      setIsDriveLoading(true);
      try {
        const parentParam = folderId || "null";
        const query = search.trim();
        // A search covers the whole drive; otherwise list the current folder
        const folderParams = query
          ? { search: query }
          : { parent_id: parentParam };
        folderParams.sort = sort;
        const fileParams = query
          ? { search: query, sort }
          : { folder_id: parentParam, sort };
        const [folderRes, fileRes, detailRes] = await Promise.all([
          api.get("/api/folders", { params: folderParams }),
          api.get("/api/files", { params: fileParams }),
          folderId
            ? api.get(`/api/folders/${folderId}`)
            : Promise.resolve({ data: { folder: null } }),
        ]);
        // Ignore a slow response once a newer request has started
        if (fetchId !== latestFetchId.current) return;
        setFolders(folderRes.data.folders || []);
        setFiles(fileRes.data.files || []);
        // The API returns only the ancestors, so add My Drive and the folder itself
        const { folder, breadcrumbs: ancestors = [] } = detailRes.data;
        setBreadcrumbs(
          folder
            ? [
                ...ROOT_BREADCRUMB,
                ...ancestors,
                { id: folder.id, name: folder.name },
              ]
            : ROOT_BREADCRUMB,
        );
        setCurrentFolder(folder);
        return true;
      } catch (error) {
        if (fetchId !== latestFetchId.current) return;
        toast.error(getErrMsg(error, "Failed to fetch drive content"));
        return false;
      } finally {
        if (fetchId === latestFetchId.current) setIsDriveLoading(false);
      }
    },
    [isAuthenticated, searchQuery, sortBy],
  );

  //Upload files into a folder (null = My Drive)
  const uploadFiles = async (selected, folderId = null) => {
    if (selected.length === 0 || isUploading) return;

    const totalSize = selected.reduce((acc, file) => acc + file.size, 0);
    const freeSpace = Number(user.storage_limit) - Number(user.storage_used);
    if (totalSize > freeSpace) {
      toast.error("Not enough storage space for this upload");
      return;
    }

    const formData = new FormData();
    selected.forEach((file) => formData.append("files", file));
    if (folderId) formData.append("folder_id", folderId);

    setUploadProgress(0);
    setIsUploading(true);
    try {
      await api.post("/api/files/upload", formData, {
        onUploadProgress: ({ loaded, total }) => {
          if (total) setUploadProgress(Math.round((loaded / total) * 100));
        },
      });
      toast.success(
        selected.length === 1
          ? "File uploaded"
          : `${selected.length} files uploaded`,
      );
      await Promise.all([refreshUser(), fetchDriveContent(folderId)]);
    } catch (error) {
      toast.error(getErrMsg(error, "Failed to upload files"));
    } finally {
      setIsUploading(false);
    }
  };

  const value = {
    user,
    setUser,
    login,
    register,
    logout,
    isLoading,
    isAuthenticated,
    isUploading,
    uploadProgress,
    uploadFiles,
    refreshUser,
    currentFolder,
    setCurrentFolder,
    currentFolderId: currentFolder?.id || null,
    breadcrumbs,
    setBreadcrumbs,
    folders,
    setFolders,
    files,
    setFiles,
    isDriveLoading,
    fetchDriveContent,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);
