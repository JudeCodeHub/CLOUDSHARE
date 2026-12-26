import { useCallback, useEffect, useState } from "react";
import { LinkIcon, ShieldCheckIcon } from "lucide-react";
import { useParams } from "react-router-dom";
import { formatBytes, getFileIcon } from "../assets/assets";
import FolderPicture from "../components/folder/FolderPicture";
import api, { getErrorMessage } from "../config/api";
import { usePageTitle } from "../hooks/usePageTitle";
import FilePreview from "../components/drive/FilePreview";
import PublicLayout from "../components/layout/PublicLayout";
import DownloadButton from "../components/share/DownloadButton";
import FolderContents from "../components/share/FolderContents";
import UnlockForm from "../components/share/UnlockForm";
import { EmptyState } from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Spinner";

const DownloadsLeft = ({ count }) => (
  <div className="flex flex-col items-center gap-2 px-4 py-10 rounded-xl bg-slate-50 border border-slate-200 text-center">
    <ShieldCheckIcon className="size-8 text-green-600" />
    <p className="text-sm font-medium text-slate-900">
      {count === 0 ? "No" : count} {count === 1 ? "download" : "downloads"} left
    </p>
    <p className="text-xs text-slate-500">
      The owner limited how often this file can be downloaded, so it has no
      preview.
    </p>
  </div>
);

// Public page behind a share link, which works without an account
const SharedWithMe = () => {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null); // { title, message }
  usePageTitle((data?.folder ?? data?.file)?.name ?? "Shared item");

  const showUsedUp = (message) => setError({ title: "Link used up", message });

  // Returns a function that ignores the response if the page has moved on
  const load = useCallback(() => {
    let isCurrent = true;
    api
      .get(`/api/shares/access/${token}`)
      .then((res) => isCurrent && setData(res.data))
      .catch((err) => {
        if (!isCurrent) return;
        const message = getErrorMessage(err, "This link could not be opened");
        if (err?.response?.status === 410) showUsedUp(message);
        else setError({ title: "Link unavailable", message });
      });
    return () => {
      isCurrent = false;
    };
  }, [token]);

  useEffect(() => {
    setData(null);
    setError(null);
    return load();
  }, [load]);

  const renderContent = () => {
    if (error) {
      return (
        <EmptyState
          icon={LinkIcon}
          title={error.title}
          description={`${error.message}. Ask the owner for a new link.`}
        />
      );
    }
    if (!data) return <Spinner size="lg" />;
    if (data.requires_password) {
      return <UnlockForm token={token} onUnlock={load} />;
    }

    const isFolder = data.resource_type === "folder";
    const resource = isFolder ? data.folder : data.file;
    const downloadsLeft = data.downloads_left;
    const renderDownload = (file) =>
      data.permission === "download" && (
        <DownloadButton
          token={token}
          file={file}
          disabled={downloadsLeft === 0}
          onDownload={(downloads_left) => setData({ ...data, downloads_left })}
          onUsedUp={showUsedUp}
        />
      );

    return (
      <div className="w-full max-w-2xl p-5 sm:p-8 bg-surface border border-slate-200 rounded-3xl animate-fade-in">
        <div className="flex items-center gap-3 mb-6">
          {isFolder ? (
            <FolderPicture
              folder={resource}
              className="size-10.5 rounded-xl"
              iconClassName="size-6"
            />
          ) : (
            <div className="size-10.5 shrink-0 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center">
              {getFileIcon(resource.mime_type)}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1
              title={resource.name}
              className="truncate text-xl font-medium text-slate-900 leading-tight"
            >
              {resource.name}
            </h1>
            <p className="text-xs text-slate-500">
              Shared {isFolder ? "Folder" : "File"} by {data.owner.name}
              {!isFolder && ` · ${formatBytes(resource.size)}`}
            </p>
          </div>
          {!isFolder && renderDownload(data.file)}
        </div>
        {isFolder && (
          <FolderContents files={data.files} renderDownload={renderDownload} />
        )}
        {!isFolder && downloadsLeft === null && (
          <FilePreview file={resource} url={data.file.preview_url} />
        )}
        {downloadsLeft !== null && <DownloadsLeft count={downloadsLeft} />}
      </div>
    );
  };

  return <PublicLayout>{renderContent()}</PublicLayout>;
};

export default SharedWithMe;
