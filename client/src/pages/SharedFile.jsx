import { useEffect, useState } from "react";
import { LinkIcon, SearchIcon, UsersIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { filterAndSort } from "../assets/assets";
import api, { getErrorMessage } from "../config/api";
import { useApp } from "../context/AppContext";
import { usePageTitle } from "../hooks/usePageTitle";
import ShareCard from "../components/share/ShareCard";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { PageHeader } from "../components/ui/PageHeader";
import { Loader } from "../components/ui/Loader";

// Lists the share links the user has created
const SharedFile = () => {
  const { searchQuery, sortBy } = useApp();
  usePageTitle("Shared links");
  const [shares, setShares] = useState(null);
  const [hasError, setHasError] = useState(false);
  const [shareToRevoke, setShareToRevoke] = useState(null);
  const [isRevoking, setIsRevoking] = useState(false);

  const loadShares = () => {
    setHasError(false);
    return api
      .get("/api/shares")
      .then(({ data }) => setShares(data.shares))
      .catch(() => setHasError(true));
  };

  useEffect(() => {
    loadShares();
  }, []);

  const handleRevoke = async () => {
    setIsRevoking(true);
    try {
      await api.delete(`/api/shares/${shareToRevoke.id}`);
      setShares((prev) => prev.filter((s) => s.id !== shareToRevoke.id));
      setShareToRevoke(null);
      toast.success("Share link revoked");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to revoke link"));
    } finally {
      setIsRevoking(false);
    }
  };

  const renderContent = () => {
    if (hasError) {
      return (
        <EmptyState
          icon={LinkIcon}
          title="Couldn't load your links"
          description="Something went wrong. Please try again."
          action={<Button onClick={loadShares}>Try again</Button>}
        />
      );
    }
    if (!shares) {
      return <Loader />;
    }
    if (shares.length === 0) {
      return (
        <EmptyState
          icon={LinkIcon}
          title="No shared links yet"
          description="Choose Share Link from the menu of any file or folder to create one."
        />
      );
    }
    const visible = filterAndSort(
      shares,
      searchQuery,
      sortBy,
      (s) => s.resource,
    );
    if (visible.length === 0) {
      return (
        <EmptyState
          icon={SearchIcon}
          title="No results"
          description={`None of your shared links match "${searchQuery.trim()}".`}
        />
      );
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {visible.map((share) => (
          <ShareCard key={share.id} share={share} onRevoke={setShareToRevoke} />
        ))}
      </div>
    );
  };

  return (
    <>
      <PageHeader
        icon={UsersIcon}
        title="Shared Links"
        description="Share links you have created"
      />
      {renderContent()}
      <ConfirmDialog
        isOpen={!!shareToRevoke}
        onClose={() => setShareToRevoke(null)}
        onConfirm={handleRevoke}
        title="Revoke share link?"
        message={`Anyone using the link to "${shareToRevoke?.resource.name}" will lose access. The ${shareToRevoke?.resource_type} itself is not deleted.`}
        confirmText="Revoke"
        isLoading={isRevoking}
      />
    </>
  );
};

export default SharedFile;
