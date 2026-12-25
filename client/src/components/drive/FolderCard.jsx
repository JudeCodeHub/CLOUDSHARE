import { FolderIcon } from "lucide-react";
import { ItemDropdown } from "../ui/ItemDropdown";

// The name button covers the whole card, so the card is clickable and focusable
const FolderCard = ({ folder, onOpen, ...actions }) => (
  <div className="group relative flex items-center gap-3 p-4 bg-surface border border-slate-200 hover:border-green-400 rounded-2xl transition-colors">
    <div className="size-11.5 shrink-0 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center">
      <FolderIcon className="size-6 text-green-600 fill-green-200" />
    </div>
    <button
      type="button"
      title={folder.name}
      onClick={() => onOpen(folder)}
      className="flex-1 min-w-0 truncate text-left text-sm font-medium text-slate-900 cursor-pointer outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-green-500"
    >
      {folder.name}
    </button>
    <ItemDropdown item={folder} {...actions} />
  </div>
);

export default FolderCard;
