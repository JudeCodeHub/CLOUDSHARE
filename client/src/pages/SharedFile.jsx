import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  CopyIcon,
  ExternalLinkIcon,
  FolderIcon,
  LinkIcon,
  SearchIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { copyShareLink, filterAndSort, getFileIcon } from "../assets/assets";
import api from "../config/api";
import { useApp } from "../context/AppContext";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";

const formatDate = (date) => format(new Date(date), "MMM d, yyyy");

const Detail = ({ label, children }) => (
  <p>
    {label}: <span className="font-medium text-slate-900">{children}</span>
  </p>
);

const ShareCard = ({ share, onRevoke }) => {
  const { resource, permission, expires_at: expiresAt } = share;
  const isExpired = expiresAt && new Date(expiresAt) <= new Date();

  return (
    <div className="p-4 bg-white border border-slate-200 rounded-2xl">
      <div className="flex items-center gap-2.5">
        {share.resource_type === "folder" ? (
          <FolderIcon className="size-6 shrink-0 text-green-600" />
        ) : (
          <span className="shrink-0">{getFileIcon(resource.mime_type)}</span>
        )}
        <h2
          title={resource.name}
          className="flex-1 min-w-0 truncate text-sm font-semibold text-slate-900"
        >
          {resource.name}
        </h2>
        <button
          type="button"
          aria-label={`Revoke link for ${resource.name}`}
          title="Revoke link"
          onClick={() => onRevoke(share)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
        >
          <Trash2Icon className="size-4" />
        </button>
      </div>

      <div className="mt-3 space-y-1 text-xs text-slate-500">
        <Detail label="Access">
          Anyone with link{permission === "view" && " (view only)"}
        </Detail>
        <Detail label="Views">{share.access_count}</Detail>
        <Detail label="Created">{formatDate(share.created_at)}</Detail>
        {expiresAt && (
          <Detail label={isExpired ? "Expired" : "Expires"}>
            {formatDate(expiresAt)}
          </Detail>
        )}
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => copyShareLink(share.token)}
          className="flex items-center gap-1.5 text-xs font-medium text-green-600 hover:text-green-700 transition"
        >
          <CopyIcon className="size-3.5" />
          Copy Link
        </button>
        <a
          href={`/s/${share.token}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open link for ${resource.name}`}
          title="Open link"
          className="p-1 text-slate-400 hover:text-green-600 transition"
        >
          <ExternalLinkIcon className="size-3.5" />
        </a>
      </div>
    </div>
  );
};

// Lists the share links the user has created
const SharedFile = () => {
  const { searchQuery, sortBy } = useApp();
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
      toast.error(error?.response?.data?.error || "Failed to revoke link");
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
      return (
        <div className="flex justify-center py-24">
          <Spinner size="lg" />
        </div>
      );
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
    const visible = filterAndSort(shares, searchQuery, sortBy, (s) => s.resource);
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
