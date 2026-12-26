import { CopyIcon, ExternalLinkIcon, LockIcon, Trash2Icon } from "lucide-react";
import { copyShareLink, formatDate, getFileIcon } from "../../assets/assets";
import FolderSymbol from "../folder/FolderSymbol";
import { Detail } from "../ui/Detail";

const ShareCard = ({ share, onRevoke }) => {
  const { resource, permission, expires_at: expiresAt } = share;
  const isExpired = expiresAt && new Date(expiresAt) <= new Date();

  return (
    <div className="p-4 bg-surface border border-slate-200 rounded-2xl">
      <div className="flex items-center gap-2.5">
        {share.resource_type === "folder" ? (
          <FolderSymbol folder={resource} className="size-6" />
        ) : (
          <span className="shrink-0">{getFileIcon(resource.mime_type)}</span>
        )}
        <h2
          title={resource.name}
          className="flex-1 min-w-0 truncate text-sm font-semibold text-slate-900"
        >
          {resource.name}
        </h2>
        {share.has_password && (
          <LockIcon
            role="img"
            aria-label="Password on"
            className="size-4 shrink-0 text-slate-400"
          />
        )}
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
        {permission === "download" && (
          <Detail label="Downloads">
            {share.max_downloads === null
              ? share.download_count
              : `${share.download_count} of ${share.max_downloads}`}
          </Detail>
        )}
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

export default ShareCard;
