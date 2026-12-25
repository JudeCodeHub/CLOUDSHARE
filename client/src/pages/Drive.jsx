import { useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "react-hot-toast";
import { useNavigate, useParams } from "react-router-dom";
import { FolderXIcon, SearchIcon, UploadCloudIcon } from "lucide-react";
import api, { getErrorMessage } from "../config/api";
import { useApp } from "../context/AppContext";
import { usePageTitle } from "../hooks/usePageTitle";
import { useThumbnailRefresh } from "../hooks/useThumbnailRefresh";
import Breadcrumbs from "../components/drive/Breadcrumbs";
import CreateFolderModal from "../components/drive/CreateFolderModal";
import FileCard from "../components/drive/FileCard";
import FolderCard from "../components/drive/FolderCard";
import MoveModal from "../components/drive/MoveModal";
import NewItemMenu from "../components/drive/NewItemMenu";
import PreviewModal from "../components/drive/PreviewModal";
import RenameModal from "../components/drive/RenameModal";
import ShareModal from "../components/drive/ShareModal";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { SectionLabel } from "../components/ui/SectionLabel";
import { Loader } from "../components/ui/Loader";

const MODALS = {
  preview: PreviewModal,
  share: ShareModal,
  rename: RenameModal,
  move: MoveModal,
};

const gridStyle =
  "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4";

const Drive = () => {
  const { folderId = null } = useParams();
  const navigate = useNavigate();
  const {
    folders,
    files,
    breadcrumbs,
    fetchDriveContent,
    searchQuery,
    setSearchQuery,
    uploadFiles,
    uploadVersion,
  } = useApp();

  // Which folder the last finished fetch was for, and whether it succeeded
  const [loaded, setLoaded] = useState(null);
  const [modal, setModal] = useState(null); // { type, kind, item }
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const isReady = loaded?.folderId === folderId;
  const isSearching = searchQuery.trim() !== "";
  usePageTitle(breadcrumbs.at(-1).name);

  useEffect(() => {
    let isCurrent = true;
    // Wait for a pause in typing before searching
    const timer = setTimeout(
      async () => {
        const ok = await fetchDriveContent(folderId);
        if (isCurrent && ok !== undefined) setLoaded({ folderId, ok });
      },
      searchQuery ? 250 : 0,
    );
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
    // Also reloads when uploadVersion says that new files were saved
  }, [folderId, fetchDriveContent, searchQuery, uploadVersion]);

  useThumbnailRefresh(files, folderId, fetchDriveContent);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (accepted) => uploadFiles(accepted, folderId),
    noClick: true,
    noKeyboard: true,
  });

  const openFolder = (folder) => {
    setSearchQuery("");
    navigate(`/drive/${folder.id}`);
  };

  const moveToTrash = async (kind, item) => {
    try {
      await api.delete(`/api/${kind}s/${item.id}`);
      toast.success(`"${item.name}" moved to trash`);
      fetchDriveContent(folderId);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete"));
    }
  };

  const getActions = (kind) => ({
    onShare: (item) => setModal({ type: "share", kind, item }),
    onRename: (item) => setModal({ type: "rename", kind, item }),
    onMove: (item) => setModal({ type: "move", kind, item }),
    onDelete: (item) => moveToTrash(kind, item),
  });

  const renderContent = () => {
    if (!isReady) {
      return <Loader />;
    }
    if (!loaded.ok) {
      return (
        <EmptyState
          icon={FolderXIcon}
          title="This folder can't be opened"
          description="It may have been deleted, or something went wrong while loading it."
          action={<Button onClick={() => navigate("/")}>Go to My Drive</Button>}
        />
      );
    }
    if (folders.length === 0 && files.length === 0) {
      return isSearching ? (
        <EmptyState
          icon={SearchIcon}
          title="No results"
          description={`Nothing in your drive matches "${searchQuery.trim()}".`}
        />
      ) : (
        <EmptyState
          title="This folder is empty"
          description="Drag & drop files here or click New Item to get started."
        />
      );
    }
    return (
      <div className="space-y-6">
        {folders.length > 0 && (
          <section>
            <SectionLabel>Folders</SectionLabel>
            <div className={gridStyle}>
              {folders.map((folder) => (
                <FolderCard
                  key={folder.id}
                  folder={folder}
                  onOpen={openFolder}
                  {...getActions("folder")}
                />
              ))}
            </div>
          </section>
        )}
        {files.length > 0 && (
          <section>
            <SectionLabel>Files</SectionLabel>
            <div className={gridStyle}>
              {files.map((file) => (
                <FileCard
                  key={file.id}
                  file={file}
                  onPreview={(item) =>
                    setModal({ type: "preview", kind: "file", item })
                  }
                  {...getActions("file")}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  };

  const ActiveModal = modal && MODALS[modal.type];

  return (
    <>
      <div
        {...getRootProps({ className: "relative min-h-[calc(100vh-7rem)]" })}
      >
        <input {...getInputProps()} />

        <div className="flex items-center justify-between gap-4 min-h-9 mt-3 mb-6">
          {isSearching ? (
            <p className="min-w-0 truncate text-sm text-slate-500">
              Search results for{" "}
              <span className="font-medium text-slate-900">
                {searchQuery.trim()}
              </span>
            </p>
          ) : (
            isReady && loaded.ok && <Breadcrumbs items={breadcrumbs} />
          )}
          {isReady && loaded.ok && (
            <NewItemMenu
              folderId={folderId}
              onCreateFolder={() => setIsCreateFolderOpen(true)}
            />
          )}
        </div>

        {renderContent()}

        {isDragActive && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-green-500 bg-green-50/90 text-green-700">
            <UploadCloudIcon className="size-10" />
            <p className="text-sm font-medium">
              Drop files to upload them here
            </p>
          </div>
        )}
      </div>

      <CreateFolderModal
        folderId={folderId}
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
      />
      {ActiveModal && (
        <ActiveModal
          item={modal.item}
          kind={modal.kind}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            fetchDriveContent(folderId);
          }}
        />
      )}
    </>
  );
};

export default Drive;
