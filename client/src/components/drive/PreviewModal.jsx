import { useEffect, useState } from "react";
import { formatBytes } from "../../assets/assets";
import api from "../../config/api";
import { DownloadLink } from "../ui/DownloadLink";
import { Modal } from "../ui/Modal";
import { Spinner } from "../ui/Spinner";
import FilePreview from "./FilePreview";

const PreviewModal = ({ item, onClose }) => {
  const [urls, setUrls] = useState(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    api
      .get(`/api/files/${item.id}/preview`)
      .then(({ data }) => isCurrent && setUrls(data))
      .catch(() => isCurrent && setHasError(true));
    return () => {
      isCurrent = false;
    };
  }, [item.id]);

  return (
    <Modal isOpen onClose={onClose} title={item.name} maxWidth="max-w-3xl">
      {urls ? (
        <>
          <FilePreview file={item} url={urls.preview_url} />
          <div className="flex items-center justify-between gap-4 mt-5">
            <span className="text-xs text-slate-500">
              {formatBytes(item.size)}
              {item.uploader_name && ` · From ${item.uploader_name}`}
            </span>
            <DownloadLink url={urls.download_url} fileName={item.name} />
          </div>
        </>
      ) : (
        <div className="flex justify-center py-16">
          {hasError ? (
            <p className="text-sm text-slate-500">
              This file could not be loaded.
            </p>
          ) : (
            <Spinner />
          )}
        </div>
      )}
    </Modal>
  );
};

export default PreviewModal;
