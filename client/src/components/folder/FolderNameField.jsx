import { useState } from "react";
import { Input } from "../ui/Input";
import FolderPicture from "./FolderPicture";
import IconPicker from "./IconPicker";

// The name of a folder, with a button in front that opens the icons and colors
const FolderNameField = ({
  name,
  onNameChange,
  look,
  onLookChange,
  startsOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(startsOpen);

  return (
    <div className="space-y-3">
      <div className="flex items-end gap-3">
        <button
          type="button"
          aria-label="Choose an icon and color"
          title="Choose an icon and color"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="shrink-0 rounded-xl cursor-pointer hover:opacity-80 transition"
        >
          <FolderPicture folder={look} className="size-10.5 rounded-xl" />
        </button>
        <Input
          label="Folder name"
          placeholder="Untitled Folder"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          autoFocus
          required
        />
      </div>
      {isOpen && <IconPicker look={look} onChange={onLookChange} />}
    </div>
  );
};

export default FolderNameField;
