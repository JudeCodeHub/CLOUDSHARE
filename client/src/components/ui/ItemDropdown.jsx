import {
  MoreVerticalIcon,
  DownloadIcon,
  EyeIcon,
  Share2Icon,
  Edit2Icon,
  FolderInputIcon,
  PaletteIcon,
  Trash2Icon,
} from "lucide-react";
import { Dropdown, DropdownItem } from "./Dropdown";

export function ItemDropdown({
  item,
  isAlwaysVisible = false,
  hasOuterButtons = false,
  align,
  prefersUp = false,
  onPreview,
  onDownload,
  onShare,
  onRename,
  onChangeIcon,
  onMove,
  onDelete,
}) {
  // Wide lists show these actions as buttons next to the menu
  const outerClassName = hasOuterButtons ? "@2xl:hidden" : "";

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Dropdown
        align={align}
        prefersUp={prefersUp}
        trigger={
          <button
            type="button"
            aria-label={`Actions for ${item.name}`}
            className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 ${isAlwaysVisible ? "transition" : "pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100 transition-opacity"}`}
          >
            <MoreVerticalIcon className="size-4" />
          </button>
        }
      >
        <DropdownItem icon={Share2Icon} onClick={() => onShare(item)}>
          Share link
        </DropdownItem>
        {onPreview && (
          <DropdownItem icon={EyeIcon} onClick={() => onPreview(item)}>
            Preview
          </DropdownItem>
        )}
        <DropdownItem icon={Edit2Icon} onClick={() => onRename(item)}>
          Rename
        </DropdownItem>
        {onChangeIcon && (
          <DropdownItem icon={PaletteIcon} onClick={() => onChangeIcon(item)}>
            Edit icon
          </DropdownItem>
        )}
        <DropdownItem icon={FolderInputIcon} onClick={() => onMove(item)}>
          Move to...
        </DropdownItem>
        <DropdownItem
          icon={DownloadIcon}
          className={outerClassName}
          onClick={() => onDownload(item)}
        >
          Download
        </DropdownItem>
        <DropdownItem
          icon={Trash2Icon}
          danger
          className={outerClassName}
          onClick={() => onDelete(item)}
        >
          Move to trash
        </DropdownItem>
      </Dropdown>
    </div>
  );
}
