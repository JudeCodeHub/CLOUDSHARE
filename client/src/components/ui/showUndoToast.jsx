import { toast } from "react-hot-toast";

// A message with an Undo button, shown long enough to notice a mistake
export const showUndoToast = (message, onUndo) =>
  toast.success(
    ({ id }) => (
      <span className="flex items-center gap-4">
        <span className="line-clamp-2 wrap-anywhere">{message}</span>
        <button
          type="button"
          onClick={() => {
            toast.dismiss(id);
            onUndo();
          }}
          className="shrink-0 px-2.5 py-1 rounded-md bg-white/20 hover:bg-white/30 font-semibold text-white transition"
        >
          Undo
        </button>
      </span>
    ),
    { duration: 7000 },
  );
