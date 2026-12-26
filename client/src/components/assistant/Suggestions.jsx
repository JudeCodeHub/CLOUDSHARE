import {
  FileTextIcon,
  FolderPlusIcon,
  HardDriveIcon,
  ImageIcon,
  PencilIcon,
  SparklesIcon,
} from "lucide-react";

const SUGGESTED = [
  { text: "Organize the files in this folder", icon: SparklesIcon },
  { text: "Create a folder called Invoices", icon: FolderPlusIcon },
  { text: "Give my files clearer names", icon: PencilIcon },
];
const FEATURED = [
  { text: "Find all my PDFs", icon: FileTextIcon },
  { text: "Move all images into a Photos folder", icon: ImageIcon },
  { text: "Show my largest files", icon: HardDriveIcon },
];

const Group = ({ title, items, onChoose }) => (
  <section>
    <h3 className="mb-2 text-sm font-medium text-slate-500">{title}</h3>
    {items.map(({ text, icon: Icon }) => (
      <button
        key={text}
        type="button"
        onClick={() => onChoose(text)}
        className="group w-full flex items-center gap-3 p-2 rounded-xl text-left text-sm text-slate-900 hover:bg-slate-100 cursor-pointer transition"
      >
        <span className="size-9 shrink-0 flex items-center justify-center rounded-lg bg-green-50 text-green-600 group-hover:bg-green-100 transition">
          <Icon className="size-4.5" />
        </span>
        {text}
      </button>
    ))}
  </section>
);

// Fills the message box, so the text can be changed before sending
const Suggestions = ({ onChoose }) => (
  <div className="min-h-full flex flex-col gap-6 p-5">
    <div className="flex-1 flex flex-col items-center justify-center py-4 text-center">
      <p className="text-lg font-semibold text-slate-900">
        How can I help you?
      </p>
      <p className="mt-1 text-sm text-slate-500">
        I can find, organize and rename your files.
      </p>
    </div>
    <Group title="Suggested" items={SUGGESTED} onChoose={onChoose} />
    <Group title="Featured" items={FEATURED} onChoose={onChoose} />
  </div>
);

export default Suggestions;
