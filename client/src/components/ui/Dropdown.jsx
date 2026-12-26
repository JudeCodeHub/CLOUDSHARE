import {
  cloneElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

const TOP_BAR_HEIGHT = 80;

// "side" puts the menu to the left of the button, on the same line
const POSITIONS = {
  right: { down: "right-0 top-full mt-2", up: "right-0 bottom-full mb-2" },
  left: { down: "left-0 top-full mt-2", up: "left-0 bottom-full mb-2" },
  side: { down: "right-full mr-2 top-0", up: "right-full mr-2 bottom-0" },
};

export function Dropdown({
  trigger,
  children,
  align = "right", // right | left | side
  prefersUp = false,
  className = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [opensUp, setOpensUp] = useState(false);
  const dropdownRef = useRef(null);
  const menuRef = useRef(null);

  // Opens down and scrolls the menu into view, or up if asked and there is room
  useLayoutEffect(() => {
    if (!isOpen) return;
    const menu = menuRef.current;
    const button = dropdownRef.current.getBoundingClientRect();
    const spaceAbove = align === "side" ? button.bottom : button.top;
    if (prefersUp && spaceAbove > menu.offsetHeight + TOP_BAR_HEIGHT) {
      setOpensUp(true);
    } else {
      menu.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    return () => setOpensUp(false);
  }, [isOpen, prefersUp, align]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (event) => {
    if (event.key !== "Escape" || !isOpen) return;
    setIsOpen(false);
    dropdownRef.current.querySelector("button")?.focus();
  };

  const position = POSITIONS[align][opensUp ? "up" : "down"];

  return (
    <div
      className="relative inline-block text-left"
      ref={dropdownRef}
      onKeyDown={handleKeyDown}
    >
      {cloneElement(trigger, {
        "aria-expanded": isOpen,
        onClick: () => setIsOpen(!isOpen),
      })}

      {isOpen && (
        <div
          ref={menuRef}
          className={`absolute ${position} w-56 scroll-mb-4 rounded-xl bg-raised border border-slate-200 py-1.5 z-50 animate-fade-in ${className}`}
          onClick={() => setIsOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function DropdownItem({
  children,
  icon: Icon,
  onClick,
  danger = false,
  disabled = false,
  className = "",
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 transition ${
        danger
          ? "text-red-600 hover:bg-red-50 hover:text-red-700"
          : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
      } disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {Icon && <Icon className="size-4 shrink-0" />}
      <span>{children}</span>
    </button>
  );
}
