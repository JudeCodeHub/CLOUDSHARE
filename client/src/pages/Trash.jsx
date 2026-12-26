import { useEffect, useState } from "react";
import { RotateCcwIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "react-hot-toast";
import { filterAndSort } from "../assets/assets";
import api, { getErrorMessage } from "../config/api";
import { useApp } from "../context/AppContext";
import { useDriveView } from "../hooks/useDriveView";
import { describeItems, toIds } from "../hooks/useItemActions";
import { usePageTitle } from "../hooks/usePageTitle";
import { useSelection } from "../hooks/useSelection";
import SelectionBar from "../components/drive/SelectionBar";
import ViewToggle from "../components/drive/ViewToggle";
import SortMenu from "../components/layout/SortMenu";
import TrashGrid from "../components/trash/TrashGrid";
import TrashList from "../components/trash/TrashList";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { Loader } from "../components/ui/Loader";

const NOTHING = { folders: [], files: [] };

// Sorting by date means the date when an item was deleted
const byDeletedDate = (item) => ({ ...item, created_at: item.trashed_at });

const Trash = () => {
  const { searchQuery, sortBy, refreshUser, reloadCount } = useApp();
  usePageTitle("Trash");
  const [trash, setTrash] = useState(null); // { folders, files }
  const [hasError, setHasError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  // What the dialog is confirming: { items }, or { all: true }
  const [toDelete, setToDelete] = useState(null);
  const [view, setView] = useDriveView();

  const { folders, files } = trash ?? NOTHING;
  const total = folders.length + files.length;
  const sort = (items) =>
    filterAndSort(items, searchQuery, sortBy, byDeletedDate);
  const visible = { folders: sort(folders), files: sort(files) };
  const selection = useSelection({
    // Folders can only be picked in the list, as in My Drive
    folders: view === "list" ? visible.folders : [],
    files: visible.files,
    scope: searchQuery.trim(),
  });

  const loadTrash = () => {
    setHasError(false);
    return api
      .get("/api/trash")
      .then(({ data }) => setTrash(data))
      .catch(() => setHasError(true));
  };

  useEffect(() => {
    loadTrash();
  }, [reloadCount]);

  const runAction = async (request, successMsg, errorMsg) => {
    setIsBusy(true);
    try {
      await request();
      toast.success(successMsg);
      setToDelete(null);
      await Promise.all([loadTrash(), refreshUser()]);
    } catch (error) {
      toast.error(getErrorMessage(error, errorMsg));
    } finally {
      setIsBusy(false);
    }
  };

  const restore = (items) =>
    runAction(
      () => api.post("/api/items/restore", toIds(items)),
      `${describeItems(items)} restored`,
      "Failed to restore",
    );

  const handleDelete = () =>
    toDelete.all
      ? runAction(
          () => api.delete("/api/trash/empty"),
          "Trash emptied",
          "Failed to empty trash",
        )
      : runAction(
          () => api.post("/api/items/delete", toIds(toDelete.items)),
          `${describeItems(toDelete.items)} permanently deleted`,
          "Failed to delete",
        );

  const getActions = (kind, item) => {
    const items = { ...NOTHING, [`${kind}s`]: [item] };
    return {
      disabled: isBusy,
      onRestore: () => restore(items),
      onDelete: () => setToDelete({ items }),
    };
  };

  const renderContent = () => {
    if (hasError) {
      return (
        <EmptyState
          icon={Trash2Icon}
          title="Couldn't load the trash"
          description="Something went wrong. Please try again."
          action={<Button onClick={loadTrash}>Try again</Button>}
        />
      );
    }
    if (!trash) {
      return <Loader />;
    }
    if (total === 0) {
      return (
        <EmptyState
          icon={Trash2Icon}
          title="Trash is empty"
          description="Files and folders you delete will appear here."
        />
      );
    }
    if (visible.folders.length + visible.files.length === 0) {
      return (
        <EmptyState
          icon={SearchIcon}
          title="No results"
          description={`Nothing in the trash matches "${searchQuery.trim()}".`}
        />
      );
    }
    const Items = view === "list" ? TrashList : TrashGrid;
    return <Items {...visible} selection={selection} getActions={getActions} />;
  };

  return (
    <>
      {total > 0 && !hasError && (
        <div className="flex flex-wrap @xl:flex-nowrap items-center justify-between gap-x-4 gap-y-3 min-h-9 mb-6">
          {selection.count > 0 ? (
            <SelectionBar
              selection={selection}
              actions={[
                {
                  icon: RotateCcwIcon,
                  label: "Restore",
                  disabled: isBusy,
                  onClick: () => restore(selection.items),
                },
                {
                  icon: Trash2Icon,
                  label: "Delete permanently",
                  danger: true,
                  disabled: isBusy,
                  onClick: () => setToDelete({ items: selection.items }),
                },
              ]}
            />
          ) : (
            <p className="text-sm text-slate-500">
              {total} {total === 1 ? "item" : "items"} in trash
            </p>
          )}
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <ViewToggle view={view} onChange={setView} />
            <SortMenu align="left" />
            <Button
              variant="danger"
              icon={Trash2Icon}
              disabled={isBusy}
              onClick={() => setToDelete({ all: true })}
            >
              Empty trash
            </Button>
          </div>
        </div>
      )}
      {renderContent()}
      <ConfirmDialog
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        title={toDelete?.all ? "Empty trash?" : "Delete permanently?"}
        message={
          toDelete?.all
            ? "Everything in the trash will be permanently deleted. This cannot be undone."
            : `${describeItems(toDelete?.items ?? NOTHING)} will be permanently deleted. This cannot be undone.`
        }
        confirmText={toDelete?.all ? "Empty trash" : "Delete"}
        isLoading={isBusy}
      />
    </>
  );
};

export default Trash;
