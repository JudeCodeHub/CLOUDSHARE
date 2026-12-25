import { useEffect, useState } from "react";
import { FolderIcon, LinkIcon } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { formatBytes, getFileIcon } from "../assets/assets";
import api from "../config/api";
import { useApp } from "../context/AppContext";
import FilePreview from "../components/drive/FilePreview";
import { DownloadLink } from "../components/ui/DownloadLink";
import { EmptyState } from "../components/ui/EmptyState";
import { SectionLabel } from "../components/ui/SectionLabel";
import { Spinner } from "../components/ui/Spinner";

const FolderContents = ({ files, canDownload }) => (
  <>
    <SectionLabel>Contents</SectionLabel>
    {files.length === 0 ? (
      <p className="py-8 text-center text-sm text-slate-500 border border-slate-200 rounded-xl">
        This folder is empty
      </p>
    ) : (
      <ul className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-slate-50/50">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-3 px-4 py-3">
            <span className="shrink-0">
              {getFileIcon(file.mime_type, "size-5")}
            </span>
            <div className="flex-1 min-w-0">
              {file.preview_url ? (
                <a
                  href={file.preview_url}
                  target="_blank"
                  rel="noreferrer"
                  title={file.name}
                  className="block truncate text-sm font-medium text-slate-900 hover:text-green-600 transition"
                >
                  {file.name}
                </a>
              ) : (
                <p
                  title={file.name}
                  className="truncate text-sm font-medium text-slate-900"
                >
                  {file.name}
                </p>
              )}
              <p className="text-xs text-slate-500">{formatBytes(file.size)}</p>
            </div>
            {canDownload && (
              <DownloadLink url={file.download_url} fileName={file.name} />
            )}
          </li>
        ))}
      </ul>
    )}
  </>
);

// Public page behind a share link. It works without an account.
const SharedWithMe = () => {
  const { token } = useParams();
  const { isAuthenticated } = useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    setData(null);
    setError(null);
    api
      .get(`/api/shares/access/${token}`)
      .then((res) => isCurrent && setData(res.data))
      .catch((err) => {
        if (isCurrent) {
          setError(
            err?.response?.data?.error || "This link could not be opened",
          );
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [token]);

  const renderContent = () => {
    if (error) {
      return (
        <EmptyState
          icon={LinkIcon}
          title="Link unavailable"
          description={`${error}. Ask the owner for a new link.`}
        />
      );
    }
    if (!data) return <Spinner size="lg" />;

    const isFolder = data.resource_type === "folder";
    const resource = isFolder ? data.folder : data.file;
    const canDownload = data.permission === "download";

    return (
      <div className="w-full max-w-2xl p-5 sm:p-8 bg-white border border-slate-200 rounded-3xl animate-fade-in">
        <div className="flex items-center gap-3 mb-6">
          <div className="size-10.5 shrink-0 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center">
            {isFolder ? (
              <FolderIcon className="size-6 text-green-600 fill-green-200" />
            ) : (
              getFileIcon(resource.mime_type)
            )}
          </div>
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
          {!isFolder && canDownload && (
            <DownloadLink url={data.file.download_url} fileName={resource.name} />
          )}
        </div>
        {isFolder ? (
          <FolderContents files={data.files} canDownload={canDownload} />
        ) : (
          <FilePreview file={resource} url={data.file.preview_url} />
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="h-16 shrink-0 px-4 md:px-6 flex items-center justify-between bg-white border-b border-slate-200">
        <Link to="/" className="flex items-center gap-3">
          <img src="/logo.svg" alt="" className="size-8" />
          <span className="text-xl font-medium text-slate-900">CloudShare</span>
        </Link>
        <Link
          to={isAuthenticated ? "/" : "/login"}
          className="text-xs font-semibold text-green-600 hover:text-green-700 transition"
        >
          {isAuthenticated ? "My Drive" : "Sign In"}
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-4 md:p-6">
        {renderContent()}
      </main>
    </div>
  );
};

export default SharedWithMe;
