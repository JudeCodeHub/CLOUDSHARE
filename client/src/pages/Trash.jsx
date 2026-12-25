import { useEffect, useState } from "react";
import { SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "react-hot-toast";
import { filterAndSort } from "../assets/assets";
import api, { getErrorMessage } from "../config/api";
import { useApp } from "../context/AppContext";
import { usePageTitle } from "../hooks/usePageTitle";
import TrashCard from "../components/trash/TrashCard";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { PageHeader } from "../components/ui/PageHeader";
import { SectionLabel } from "../components/ui/SectionLabel";
import { Loader } from "../components/ui/Loader";

const Trash = () => {
  const { searchQuery, sortBy, refreshUser } = useApp();
  usePageTitle("Trash");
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
      toast.error(getErrorMessage(error, errorMsg));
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
          () =>
            api.delete(`/api/${toDelete.kind}s/${toDelete.item.id}/permanent`),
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
      return <Loader />;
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
      .map((s) => ({
        ...s,
        items: filterAndSort(s.items, searchQuery, sortBy),
      }))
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
