import { useState } from "react";
import { formatDateTime, pluralizeFiles } from "../../assets/assets";
import api, { getErrorMessage } from "../../config/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { ProgressBar } from "../ui/ProgressBar";
import FileDropzone from "./FileDropzone";
import SelectedFiles from "./SelectedFiles";

const toFormData = (name, files) => {
  const formData = new FormData();
  formData.append("name", name);
  files.forEach((file) => formData.append("files", file));
  return formData;
};

const RequestInfo = ({ request }) => (
  <>
    <h1 className="text-xl font-medium text-slate-900 wrap-anywhere">
      {request.title}
    </h1>
    <p className="mt-0.5 text-xs text-slate-500">
      Requested by {request.owner.name}
      {request.expires_at && ` · Due ${formatDateTime(request.expires_at)}`}
    </p>
    {request.message && (
      <p className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 whitespace-pre-line wrap-anywhere">
        {request.message}
      </p>
    )}
  </>
);

const SendFilesForm = ({ token, request, defaultName, onSent, onClosed }) => {
  const [name, setName] = useState(defaultName);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(null); // null = not sending

  const isSending = progress !== null;
  const isTooBig = (file) => file.size > request.max_file_size;
  const hasTooMany = files.length > request.max_files;
  const canSend = files.length > 0 && !hasTooMany && !files.some(isTooBig);
  const message = hasTooMany
    ? `You can send at most ${request.max_files} files at once.`
    : error;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setProgress(0);
    try {
      await api.post(
        `/api/requests/access/${token}/upload`,
        toFormData(name, files),
        {
          onUploadProgress: ({ loaded, total }) => {
            if (total) setProgress(Math.round((loaded / total) * 100));
          },
        },
      );
      onSent({ name, count: files.length });
    } catch (err) {
      setProgress(null);
      if (err?.response?.status === 410) onClosed(getErrorMessage(err));
      else setError(getErrorMessage(err, "Sending failed. Please try again."));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-lg p-5 sm:p-8 bg-surface border border-slate-200 rounded-3xl animate-fade-in"
    >
      <RequestInfo request={request} />
      <div className="mt-6 space-y-4">
        <Input
          label="Your name"
          autoComplete="name"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={isSending}
          pattern=".*\S.*"
          required
        />
        <FileDropzone
          maxFiles={request.max_files}
          maxFileSize={request.max_file_size}
          disabled={isSending}
          onAdd={(added) => {
            setError("");
            setFiles((prev) => [...prev, ...added]);
          }}
        />
        {files.length > 0 && (
          <SelectedFiles
            files={files}
            isTooBig={isTooBig}
            disabled={isSending}
            onRemove={(index) => setFiles(files.filter((_, i) => i !== index))}
          />
        )}
        {message && (
          <p role="alert" className="text-xs text-red-600">
            {message}
          </p>
        )}
        {isSending && (
          <div>
            <ProgressBar progress={progress} />
            <p role="status" className="mt-1.5 text-xs text-slate-500">
              {progress < 100 ? `Sending ${progress}%` : "Almost done..."}
            </p>
          </div>
        )}
        <Button
          type="submit"
          className="w-full py-3"
          isLoading={isSending}
          disabled={!canSend}
        >
          {files.length > 0
            ? `Send ${pluralizeFiles(files.length)}`
            : "Send files"}
        </Button>
      </div>
    </form>
  );
};

export default SendFilesForm;
