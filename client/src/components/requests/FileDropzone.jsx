import { UploadCloudIcon } from "lucide-react";
import { useDropzone } from "react-dropzone";
import { formatBytes } from "../../assets/assets";

const FileDropzone = ({ maxFiles, maxFileSize, disabled, onAdd }) => {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onAdd,
    disabled,
  });

  return (
    <div
      {...getRootProps({
        "aria-label": "Choose files",
        className: `flex flex-col items-center gap-1 px-4 py-8 rounded-xl border-2 border-dashed text-center transition outline-none focus-visible:border-green-500 ${
          disabled ? "opacity-50" : "cursor-pointer hover:border-green-400"
        } ${isDragActive ? "border-green-500 bg-green-50" : "border-slate-300"}`,
      })}
    >
      <input {...getInputProps()} />
      <UploadCloudIcon className="size-8 mb-1 text-green-600" />
      <p className="text-sm font-medium text-slate-900">
        Drop files here, or <span className="text-green-600">browse</span>
      </p>
      <p className="text-xs text-slate-500">
        Up to {maxFiles} files, {formatBytes(maxFileSize)} each
      </p>
    </div>
  );
};

export default FileDropzone;
