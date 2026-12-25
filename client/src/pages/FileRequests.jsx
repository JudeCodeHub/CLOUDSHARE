import { useCallback, useEffect, useState } from "react";
import { InboxIcon, PlusIcon, SearchIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { filterAndSort } from "../assets/assets";
import api, { getErrorMessage } from "../config/api";
import { useApp } from "../context/AppContext";
import { usePageTitle } from "../hooks/usePageTitle";
import RequestCard from "../components/requests/RequestCard";
import RequestModal from "../components/requests/RequestModal";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { PageHeader } from "../components/ui/PageHeader";
import { Loader } from "../components/ui/Loader";

const FileRequests = () => {
  const { searchQuery, sortBy, refreshUser } = useApp();
  usePageTitle("File requests");
  const [requests, setRequests] = useState(null);
  const [hasError, setHasError] = useState(false);
  // The open window: { request } to edit, or {} for a new request
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadRequests = useCallback(async () => {
    try {
      const { data } = await api.get("/api/requests");
      setRequests(data.requests);
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }, []);

  useEffect(() => {
    loadRequests();
    // Received files also use storage, so update the storage bar
    refreshUser();
  }, [loadRequests, refreshUser]);

  const handleToggle = async (request, is_closed) => {
    try {
      await api.patch(`/api/requests/${request.id}`, { is_closed });
      toast.success(is_closed ? "Request closed" : "Request reopened");
      loadRequests();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update request"));
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await api.delete(`/api/requests/${toDelete.id}`);
      toast.success("Request deleted");
      setToDelete(null);
      loadRequests();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete request"));
    } finally {
      setIsDeleting(false);
    }
  };

  const newButton = (
    <Button icon={PlusIcon} onClick={() => setForm({})}>
      New request
    </Button>
  );

  const renderContent = () => {
    if (hasError) {
      return (
        <EmptyState
          icon={InboxIcon}
          title="Couldn't load your requests"
          description="Something went wrong. Please try again."
          action={<Button onClick={loadRequests}>Try again</Button>}
        />
      );
    }
    if (!requests) {
      return <Loader />;
    }
    if (requests.length === 0) {
      return (
        <EmptyState
          icon={InboxIcon}
          title="No file requests yet"
          description="Create a link, and anyone can send files to your drive without an account."
          action={newButton}
        />
      );
    }
    const visible = filterAndSort(requests, searchQuery, sortBy, (r) => ({
      name: r.title,
      size: r.total_size,
    }));
    if (visible.length === 0) {
      return (
        <EmptyState
          icon={SearchIcon}
          title="No results"
          description={`None of your requests match "${searchQuery.trim()}".`}
        />
      );
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {visible.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            onEdit={(r) => setForm({ request: r })}
            onToggle={handleToggle}
            onDelete={setToDelete}
          />
        ))}
      </div>
    );
  };

  return (
    <>
      <PageHeader
        icon={InboxIcon}
        title="File Requests"
        description="Collect files from people without an account"
        action={requests?.length > 0 && newButton}
      />
      {renderContent()}
      {form && (
        <RequestModal
          request={form.request}
          onClose={() => setForm(null)}
          onSaved={loadRequests}
        />
      )}
      <ConfirmDialog
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        title="Delete file request?"
        message={`The link to "${toDelete?.title}" will stop working. The folder and the files you received stay in your drive.`}
        isLoading={isDeleting}
      />
    </>
  );
};

export default FileRequests;
