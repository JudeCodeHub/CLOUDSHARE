import { formatBytes } from "../../assets/assets";
import FileThumbnail from "../drive/FileThumbnail";
import FolderPicture from "../folder/FolderPicture";
import { ItemRow, ItemTable } from "../drive/ItemTable";
import TrashActions from "./TrashActions";

// Items in trash can't be opened, so a click on a row ticks it
const TrashList = ({ folders, files, selection, getActions }) => {
  const renderRow = (kind, item, props) => {
    const toggle = () => selection.toggle(kind, item);
    return (
      <ItemRow
        key={item.id}
        item={item}
        date={item.trashed_at}
        isSelected={selection.isSelected(kind, item)}
        isSelecting={selection.count > 0}
        onToggle={toggle}
        onOpen={toggle}
        {...props}
      >
        <TrashActions item={item} {...getActions(kind, item)} />
      </ItemRow>
    );
  };
  const tableProps = {
    dateLabel: "Deleted",
    actionsClassName: "w-24 pl-7.5 text-left",
  };

  return (
    <div className="space-y-6">
      {folders.length > 0 && (
        <ItemTable title="Folders" {...tableProps}>
          {folders.map((folder) =>
            renderRow("folder", folder, {
              picture: <FolderPicture folder={folder} />,
            }),
          )}
        </ItemTable>
      )}
      {files.length > 0 && (
        <ItemTable title="Files" hasSize {...tableProps}>
          {files.map((file) =>
            renderRow("file", file, {
              size: formatBytes(file.size),
              picture: (
                <FileThumbnail
                  file={file}
                  className="size-9 rounded-lg"
                  iconClassName="size-5"
                />
              ),
            }),
          )}
        </ItemTable>
      )}
    </div>
  );
};

export default TrashList;
