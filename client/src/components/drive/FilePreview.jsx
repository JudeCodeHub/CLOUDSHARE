import { getFileIcon } from "../../assets/assets";

// Shows a file inline. The server sends no preview url for types that a browser
// can't display.
const FilePreview = ({ file, url }) => {
  const mime = (url && file.mime_type) || "";

  if (mime.startsWith("image/")) {
    return (
      <img
        src={url}
        alt={file.name}
        className="max-h-[60vh] max-w-full mx-auto rounded-xl object-contain"
      />
    );
  }
  if (mime.startsWith("video/")) {
    return (
      <video src={url} controls className="max-h-[60vh] w-full rounded-xl" />
    );
  }
  if (mime.startsWith("audio/")) {
    return <audio src={url} controls className="w-full" />;
  }
  if (mime === "application/pdf") {
    return (
      <iframe
        src={url}
        title={file.name}
        className="w-full h-[60vh] rounded-xl border border-slate-200"
      />
    );
  }
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 rounded-xl bg-slate-50 border border-slate-200">
      {getFileIcon(file.mime_type, "size-12")}
      <p className="text-sm text-slate-500">
        No preview available for this file type
      </p>
    </div>
  );
};

export default FilePreview;
