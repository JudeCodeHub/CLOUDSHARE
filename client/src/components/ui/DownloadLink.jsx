import { DownloadIcon } from "lucide-react";

// A link rather than a button, so the browser handles the download itself
export function DownloadLink({ url, fileName }) {
  return (
    <a
      href={url}
      download={fileName}
      target="_blank"
      rel="noreferrer"
      className="inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27c45e] hover:bg-[#20a74e] text-white text-xs font-semibold transition"
    >
      <DownloadIcon className="size-3.5" />
      Download
    </a>
  );
}
