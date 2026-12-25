import { useApp } from "../../context/AppContext";
import { CloudLoader } from "../ui/CloudLoader";
import { PercentageBar } from "../ui/PercentageBar";

const getStatus = (progress) => {
  if (progress === 100) return "Done";
  return progress === 99 ? "Saving..." : "Uploading...";
};

const UploadProgress = () => {
  const { isUploading, uploadProgress, uploadName } = useApp();
  if (!isUploading) return null;

  return (
    <div className="fixed bottom-6 left-1/2 md:left-[calc(50%+8rem)] -translate-x-1/2 z-30 w-80 max-w-[calc(100vw-2rem)] p-5 flex flex-col items-center bg-raised border border-slate-200 rounded-2xl animate-slide-up">
      <CloudLoader />
      <p role="status" className="mt-2 text-sm font-semibold text-slate-900">
        {getStatus(uploadProgress)}
      </p>
      <p className="mt-0.5 mb-4 max-w-full truncate text-xs text-slate-500">
        {uploadName}
      </p>
      <PercentageBar percentage={uploadProgress} label="Upload progress" />
    </div>
  );
};

export default UploadProgress;
