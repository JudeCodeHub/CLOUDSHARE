import { useState } from "react";
import { getFileIcon } from "../../assets/assets";

// A small picture of the file, or its icon while there is none
const FileThumbnail = ({ file, className, iconClassName }) => {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = file.thumbnail_url;

  return (
    <div
      className={`shrink-0 flex items-center justify-center overflow-hidden bg-slate-50 border border-slate-100 ${className}`}
    >
      {url && url !== failedUrl ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(url)}
          className="size-full object-cover animate-fade-in"
        />
      ) : (
        getFileIcon(file.mime_type, iconClassName)
      )}
    </div>
  );
};

export default FileThumbnail;
