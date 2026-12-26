import { formatBytes, formatDate } from "../../assets/assets";
import FileThumbnail from "../drive/FileThumbnail";
import FolderPicture from "../folder/FolderPicture";
import GridSection from "../drive/GridSection";
import SelectCheckbox from "../drive/SelectCheckbox";
import TrashActions from "./TrashActions";

const FolderCard = ({ folder, actions }) => (
  <div className="flex items-center gap-3 p-4 bg-surface border border-slate-200 rounded-2xl">
    <FolderPicture folder={folder} />
    <p
      title={folder.name}
      className="flex-1 min-w-0 truncate text-sm font-medium text-slate-900"
    >
      {folder.name}
    </p>
    <TrashActions item={folder} {...actions} />
  </div>
);

// Items in trash can't be opened, so a click on a file ticks it
const FileCard = ({ file, actions, isSelected, isSelecting, onToggle }) => (
  <div
    className={`group relative p-3 border hover:border-green-400 rounded-2xl transition-colors ${isSelected ? "bg-green-50 border-green-500" : "bg-surface border-slate-200"}`}
  >
    <FileThumbnail
      file={file}
      className="h-32 rounded-xl"
      iconClassName="size-9"
    />
    <div className="flex items-center gap-1 mt-2 pl-1">
      <button
        type="button"
        title={file.name}
        aria-pressed={isSelected}
        onClick={onToggle}
        className="flex-1 min-w-0 truncate text-left text-sm font-medium text-slate-900 cursor-pointer outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-green-500"
      >
        {file.name}
      </button>
      <TrashActions item={file} {...actions} />
    </div>
    <SelectCheckbox
      name={file.name}
      isSelected={isSelected}
      isAlwaysVisible={isSelecting}
      onToggle={onToggle}
      className="absolute top-5 right-5"
    />
    <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
      <span>{formatBytes(file.size)}</span>
      <span>Deleted {formatDate(file.trashed_at)}</span>
    </div>
  </div>
);

const TrashGrid = ({ folders, files, selection, getActions }) => (
  <div className="space-y-6">
    {folders.length > 0 && (
      <GridSection title="Folders">
        {folders.map((folder) => (
          <FolderCard
            key={folder.id}
            folder={folder}
            actions={getActions("folder", folder)}
          />
        ))}
      </GridSection>
    )}
    {files.length > 0 && (
      <GridSection title="Files">
        {files.map((file) => (
          <FileCard
            key={file.id}
            file={file}
            actions={getActions("file", file)}
            isSelected={selection.isSelected("file", file)}
            isSelecting={selection.count > 0}
            onToggle={() => selection.toggle("file", file)}
          />
        ))}
      </GridSection>
    )}
  </div>
);

export default TrashGrid;
