import FileCard from "./FileCard";
import FolderCard from "./FolderCard";
import GridSection from "./GridSection";

const DriveGrid = ({
  folders,
  files,
  onOpen,
  onPreview,
  folderActions,
  fileActions,
  selection,
}) => (
  <div className="space-y-6">
    {folders.length > 0 && (
      <GridSection title="Folders">
        {folders.map((folder) => (
          <FolderCard
            key={folder.id}
            folder={folder}
            onOpen={onOpen}
            {...folderActions}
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
            onPreview={onPreview}
            isSelected={selection.isSelected("file", file)}
            isSelecting={selection.count > 0}
            onToggle={() => selection.toggle("file", file)}
            {...fileActions}
          />
        ))}
      </GridSection>
    )}
  </div>
);

export default DriveGrid;
