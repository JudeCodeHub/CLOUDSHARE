import { useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useNavigate, useParams } from "react-router-dom";
import {
  DownloadIcon,
  FolderInputIcon,
  FolderXIcon,
  SearchIcon,
  Trash2Icon,
  UploadCloudIcon,
} from "lucide-react";
import { copyShareLink } from "../assets/assets";
import api from "../config/api";
import { useApp } from "../context/AppContext";
import { showError } from "../context/showError";
import { useDriveView } from "../hooks/useDriveView";
import { useItemActions } from "../hooks/useItemActions";
import { usePageTitle } from "../hooks/usePageTitle";
import { useSelection } from "../hooks/useSelection";
import { useThumbnailRefresh } from "../hooks/useThumbnailRefresh";
import Breadcrumbs from "../components/drive/Breadcrumbs";
import CreateFolderModal from "../components/drive/CreateFolderModal";
import DriveGrid from "../components/drive/DriveGrid";
import DriveList from "../components/drive/DriveList";
import MoveModal from "../components/drive/MoveModal";
import NewItemMenu from "../components/drive/NewItemMenu";
import PreviewModal from "../components/drive/PreviewModal";
import RenameModal from "../components/drive/RenameModal";
import SelectionBar from "../components/drive/SelectionBar";
import ShareModal from "../components/drive/ShareModal";
import ViewToggle from "../components/drive/ViewToggle";
import SortMenu from "../components/layout/SortMenu";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { Loader } from "../components/ui/Loader";

const MODALS = {
  preview: PreviewModal,
  share: ShareModal,
  rename: RenameModal,
  move: MoveModal,
};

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
    reloadCount,
  } = useApp();

  // Which folder the last finished fetch was for, and whether it succeeded
  const [loaded, setLoaded] = useState(null);
  const [modal, setModal] = useState(null); // { type, kind, item } or { type, items }
  const [view, setView] = useDriveView();
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const isReady = loaded?.folderId === folderId;
  const isSearching = searchQuery.trim() !== "";
  const { moveToTrash, download } = useItemActions();
  const selection = useSelection({
    // Folders can only be picked in the list
    folders: view === "list" ? folders : [],
    files,
    scope: `${folderId} ${searchQuery.trim()}`,
  });
  const isSelecting = isReady && loaded.ok && selection.count > 0;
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
    // Also reloads after new files were saved, or a delete was undone
  }, [folderId, fetchDriveContent, searchQuery, uploadVersion, reloadCount]);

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

  // An action of one item in its menu, for the functions that take many
  const asItems = (kind, item) => ({
    folders: kind === "folder" ? [item] : [],
    files: kind === "file" ? [item] : [],
  });

  // Without a working link the share window opens, so nothing is shared by accident
  const copyLinkOf = async (kind, item) => {
    try {
      const { data } = await api.get("/api/shares");
      const share = data.shares.find(
        (s) => s.resource_type === kind && s.resource_id === item.id,
      );
      const isExpired =
        share?.expires_at && new Date(share.expires_at) <= new Date();
      if (share && !isExpired) await copyShareLink(share.token);
      else setModal({ type: "share", kind, item });
    } catch (error) {
      showError(error, "Failed to copy the link");
    }
  };

  const getActions = (kind) => ({
    onCopyLink: (item) => copyLinkOf(kind, item),
    onDownload: (item) => download(asItems(kind, item)),
    onShare: (item) => setModal({ type: "share", kind, item }),
    onRename: (item) => setModal({ type: "rename", kind, item }),
    onMove: (item) => setModal({ type: "move", items: asItems(kind, item) }),
    onDelete: (item) => moveToTrash(asItems(kind, item)),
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
    const Items = view === "list" ? DriveList : DriveGrid;
    return (
      <Items
        folders={folders}
        files={files}
        onOpen={openFolder}
        onPreview={(item) => setModal({ type: "preview", kind: "file", item })}
        folderActions={{
          ...getActions("folder"),
          onChangeIcon: (item) =>
            setModal({
              type: "rename",
              kind: "folder",
              item,
              showsIcons: true,
            }),
        }}
        fileActions={getActions("file")}
        selection={selection}
      />
    );
  };

  const ActiveModal = modal && MODALS[modal.type];

  return (
    <>
      <div
        {...getRootProps({
          className: "relative min-h-[calc(100vh-104px)]",
        })}
      >
        <input {...getInputProps()} />

        <div className="flex flex-wrap @xl:flex-nowrap items-center justify-between gap-x-4 gap-y-3 min-h-9 mb-6">
          {isSelecting ? (
            <SelectionBar
              selection={selection}
              actions={[
                {
                  icon: DownloadIcon,
                  label: "Download",
                  onClick: () => download(selection.items),
                },
                {
                  icon: FolderInputIcon,
                  label: "Move to...",
                  onClick: () =>
                    setModal({ type: "move", items: selection.items }),
                },
                {
                  icon: Trash2Icon,
                  label: "Move to trash",
                  danger: true,
                  onClick: () => {
                    moveToTrash(selection.items);
                    selection.clear();
                  },
                },
              ]}
            />
          ) : isSearching ? (
            <p className="min-w-0 max-w-full truncate text-sm text-slate-500">
              Search results for{" "}
              <span className="font-medium text-slate-900">
                {searchQuery.trim()}
              </span>
            </p>
          ) : (
            isReady && loaded.ok && <Breadcrumbs items={breadcrumbs} />
          )}
          {isReady && loaded.ok && (
            <div className="flex items-center gap-2 shrink-0 ml-auto">
              <ViewToggle view={view} onChange={setView} />
              <SortMenu align="left" />
              <NewItemMenu
                folderId={folderId}
                onCreateFolder={() => setIsCreateFolderOpen(true)}
              />
            </div>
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
          items={modal.items}
          showsIcons={modal.showsIcons}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            if (modal.type === "move") selection.clear();
            fetchDriveContent(folderId);
          }}
        />
      )}
    </>
  );
};

export default Drive;
