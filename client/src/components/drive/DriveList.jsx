import { formatBytes } from "../../assets/assets";
import FileThumbnail from "./FileThumbnail";
import FolderPicture from "../folder/FolderPicture";
import { ItemRow, ItemTable } from "./ItemTable";
import RowActions from "./RowActions";

// The menus of the last rows on the page open upwards
const ROWS_OPENING_UP = 3;

const DriveList = ({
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
      <ItemTable title="Folders">
        {folders.map((folder, index) => (
          <ItemRow
            key={folder.id}
            item={folder}
            date={folder.created_at}
            onOpen={onOpen}
            isSelected={selection.isSelected("folder", folder)}
            isSelecting={selection.count > 0}
            onToggle={() => selection.toggle("folder", folder)}
            picture={<FolderPicture folder={folder} />}
          >
            <RowActions
              item={folder}
              prefersUp={
                files.length === 0 && index >= folders.length - ROWS_OPENING_UP
              }
              {...folderActions}
            />
          </ItemRow>
        ))}
      </ItemTable>
    )}
    {files.length > 0 && (
      <ItemTable title="Files" hasSize>
        {files.map((file, index) => (
          <ItemRow
            key={file.id}
            item={file}
            date={file.created_at}
            size={formatBytes(file.size)}
            onOpen={onPreview}
            isSelected={selection.isSelected("file", file)}
            isSelecting={selection.count > 0}
            onToggle={() => selection.toggle("file", file)}
            picture={
              <FileThumbnail
                file={file}
                className="size-9 rounded-lg"
                iconClassName="size-5"
              />
            }
          >
            <RowActions
              item={file}
              prefersUp={index >= files.length - ROWS_OPENING_UP}
              onPreview={onPreview}
              {...fileActions}
            />
          </ItemRow>
        ))}
      </ItemTable>
    )}
  </div>
);

export default DriveList;
