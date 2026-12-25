import { useEffect, useState } from "react";
import { FolderIcon, RotateCcwIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "react-hot-toast";
import { filterAndSort, formatBytes, getFileIcon } from "../assets/assets";
import api from "../config/api";
import { useApp } from "../context/AppContext";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { PageHeader } from "../components/ui/PageHeader";
import { SectionLabel } from "../components/ui/SectionLabel";
import { Spinner } from "../components/ui/Spinner";

const iconButtonStyle =
  "p-1.5 rounded-lg text-slate-500 transition disabled:opacity-50";

const TrashCard = ({ item, kind, disabled, onRestore, onDelete }) => (
  <div className="flex items-center gap-3 p-4 bg-white border border-slate-200 rounded-2xl">
    {kind === "folder" ? (
      <FolderIcon className="size-6 shrink-0 text-green-600" />
    ) : (
      <span className="shrink-0">{getFileIcon(item.mime_type)}</span>
    )}
    <div className="flex-1 min-w-0">
      <p title={item.name} className="truncate text-sm font-medium text-slate-900">
        {item.name}
      </p>
      <p className="text-[11px] text-slate-500">
        {kind === "folder" ? "Folder" : formatBytes(item.size)}
      </p>
    </div>
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={disabled}
        aria-label={`Restore ${item.name}`}
        title="Restore"
        onClick={() => onRestore(kind, item)}
        className={`${iconButtonStyle} hover:text-green-600 hover:bg-green-50`}
      >
        <RotateCcwIcon className="size-4" />
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-label={`Delete ${item.name} permanently`}
        title="Delete permanently"
        onClick={() => onDelete(kind, item)}
        className={`${iconButtonStyle} hover:text-red-600 hover:bg-red-50`}
      >
        <Trash2Icon className="size-4" />
      </button>
    </div>
  </div>
);

const Trash = () => {
  const { searchQuery, sortBy, refreshUser } = useApp();
  const [trash, setTrash] = useState(null); // { folders, files }
  const [hasError, setHasError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  // What the dialog is confirming: { kind, item }, or { all: true }
  const [toDelete, setToDelete] = useState(null);

  const loadTrash = () => {
    setHasError(false);
    return api
      .get("/api/trash")
      .then(({ data }) => setTrash(data))
      .catch(() => setHasError(true));
  };

  useEffect(() => {
    loadTrash();
  }, []);

  const runAction = async (request, successMsg, errorMsg) => {
    setIsBusy(true);
    try {
      await request();
      toast.success(successMsg);
      setToDelete(null);
      await Promise.all([loadTrash(), refreshUser()]);
    } catch (error) {
      toast.error(error?.response?.data?.error || errorMsg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRestore = (kind, item) =>
    runAction(
      () => api.post(`/api/${kind}s/${item.id}/restore`),
      `"${item.name}" restored`,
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
          () => api.delete(`/api/${toDelete.kind}s/${toDelete.item.id}/permanent`),
          `"${toDelete.item.name}" permanently deleted`,
          "Failed to delete",
        );

  const isEmpty = trash && trash.folders.length + trash.files.length === 0;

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
      return (
        <div className="flex justify-center py-24">
          <Spinner size="lg" />
        </div>
      );
    }
    if (isEmpty) {
      return (
        <EmptyState
          icon={Trash2Icon}
          title="Trash is empty"
          description="Files and folders you delete will appear here."
        />
      );
    }
    const sections = [
      { label: "Folders", kind: "folder", items: trash.folders },
      { label: "Files", kind: "file", items: trash.files },
    ]
      .map((s) => ({ ...s, items: filterAndSort(s.items, searchQuery, sortBy) }))
      .filter((s) => s.items.length > 0);

    if (sections.length === 0) {
      return (
        <EmptyState
          icon={SearchIcon}
          title="No results"
          description={`Nothing in the trash matches "${searchQuery.trim()}".`}
        />
      );
    }
    return (
      <div className="space-y-6">
        {sections.map(({ label, kind, items }) => (
          <section key={kind}>
            <SectionLabel>{label}</SectionLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {items.map((item) => (
                <TrashCard
                  key={item.id}
                  item={item}
                  kind={kind}
                  disabled={isBusy}
                  onRestore={handleRestore}
                  onDelete={(k, i) => setToDelete({ kind: k, item: i })}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  };

  return (
    <>
      <PageHeader
        icon={Trash2Icon}
        danger
        title="Trash"
        description="Items in trash are soft deleted"
        action={
          trash &&
          !isEmpty && (
            <Button
              variant="danger"
              size="sm"
              icon={Trash2Icon}
              disabled={isBusy}
              onClick={() => setToDelete({ all: true })}
            >
              Empty Trash
            </Button>
          )
        }
      />
      {renderContent()}
      <ConfirmDialog
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        title={toDelete?.all ? "Empty trash?" : "Delete permanently?"}
        message={
          toDelete?.all
            ? "Everything in the trash will be permanently deleted. This cannot be undone."
            : `"${toDelete?.item?.name}" will be permanently deleted. This cannot be undone.`
        }
        confirmText={toDelete?.all ? "Empty Trash" : "Delete"}
        isLoading={isBusy}
      />
    </>
  );
};

export default Trash;
