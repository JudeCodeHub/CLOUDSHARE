import { formatBytes } from "../../assets/assets";
import FileThumbnail from "../drive/FileThumbnail";
import { SectionLabel } from "../ui/SectionLabel";

const FolderContents = ({ files, renderDownload }) => (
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
            <FileThumbnail
              file={file}
              className="size-10 rounded-lg"
              iconClassName="size-5"
            />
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
            {renderDownload(file)}
          </li>
        ))}
      </ul>
    )}
  </>
);

export default FolderContents;
