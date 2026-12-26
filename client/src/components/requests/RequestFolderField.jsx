import { FolderIcon, FolderPlusIcon } from "lucide-react";
import { useFolderOptions } from "../../hooks/useFolderOptions";
import FolderPicker from "../drive/FolderPicker";
import { Loader } from "../ui/Loader";
import { SegmentedControl } from "../ui/SegmentedControl";

const CHOICES = [
  { value: "new", label: "New folder", icon: FolderPlusIcon },
  { value: "existing", label: "Existing folder", icon: FolderIcon },
];

const ExistingFolders = ({ folderId, onChange }) => {
  const { options, hasError } = useFolderOptions();

  if (hasError) {
    return (
      <p role="alert" className="text-xs text-red-600">
        Couldn&apos;t load your folders. Please try again.
      </p>
    );
  }
  if (!options) return <Loader size="md" className="py-6" />;
  if (options.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        You have no folders yet. Choose &quot;New folder&quot; instead.
      </p>
    );
  }
  return (
    <FolderPicker
      options={options}
      value={folderId}
      onChange={onChange}
      className="max-h-44"
    />
  );
};

// Where the received files go: a new folder, or one that is already there
const RequestFolderField = ({ choice, onChoose, folderId, onFolderChange }) => (
  <div className="space-y-2">
    <SegmentedControl
      label="Save the files in"
      options={CHOICES}
      value={choice}
      onChange={onChoose}
    />
    {choice === "new" ? (
      <p className="text-xs text-slate-500">
        A folder with this name is made in My Drive. It is also the title of the
        request.
      </p>
    ) : (
      <ExistingFolders folderId={folderId} onChange={onFolderChange} />
    )}
  </div>
);

export default RequestFolderField;
