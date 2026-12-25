import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "lucide-react";

const FOCUSABLE =
  "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), iframe, video, audio";

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = "max-w-md",
}) {
  const titleId = useId();
  const dialogRef = useRef(null);

  // Move focus into the dialog, and back to where it was when it closes
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement;
    const dialog = dialogRef.current;
    if (!dialog.contains(previous)) dialog.focus();
    return () => {
      if (previous?.isConnected && !dialog.contains(previous)) previous.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;

      // Keep Tab inside the dialog
      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)];
      const [first, last] = [items[0], items.at(-1)];
      const active = document.activeElement;
      const isOutside = !dialogRef.current.contains(active);
      if (
        event.shiftKey &&
        (active === first || active === dialogRef.current || isOutside)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || isOutside)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // On the body, because the blurred header would trap a window inside it
  return createPortal(
    <div
      // Not onClick: selecting text and letting go outside would close it
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/60 backdrop-blur-xs animate-fade-in"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`w-full ${maxWidth} bg-raised border border-slate-200 rounded-2xl overflow-hidden flex flex-col max-h-[90vh] outline-none animate-slide-up`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3
            id={titleId}
            className="text-base font-medium text-slate-900 truncate"
          >
            {title}
          </h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <XIcon className="size-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
