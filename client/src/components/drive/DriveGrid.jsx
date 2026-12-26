import { SectionLabel } from "../ui/SectionLabel";
import FileCard from "./FileCard";
import FolderCard from "./FolderCard";

const Section = ({ title, children }) => (
  <section>
    <SectionLabel>{title}</SectionLabel>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {children}
    </div>
  </section>
);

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
      <Section title="Folders">
        {folders.map((folder) => (
          <FolderCard
            key={folder.id}
            folder={folder}
            onOpen={onOpen}
            {...folderActions}
          />
        ))}
      </Section>
    )}
    {files.length > 0 && (
      <Section title="Files">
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
      </Section>
    )}
  </div>
);

export default DriveGrid;
