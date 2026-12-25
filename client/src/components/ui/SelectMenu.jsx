// From Uiverse.io by 3bdel3ziz-T - https://uiverse.io/3bdel3ziz-T/gentle-vampirebat-46
// MIT License, Copyright (c) 3bdel3ziz-T (3bdel3zizT)
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const OPTION_HEIGHT = 36;

// Below the button, or above it when there is more space
const getPosition = (button, optionCount, minWidth) => {
  const rect = button.getBoundingClientRect();
  const width = Math.max(rect.width, minWidth);
  const below = window.innerHeight - rect.bottom;
  const needed = optionCount * OPTION_HEIGHT + 24;
  const opensUp = below < needed && rect.top > below;
  return {
    opensUp,
    style: {
      width,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
      maxHeight: (opensUp ? rect.top : below) - 8,
      ...(opensUp
        ? { bottom: window.innerHeight - rect.top }
        : { top: rect.bottom }),
    },
  };
};

export function SelectMenu({
  value,
  options,
  onChange,
  icon: Icon,
  minWidth = 0,
  className = "",
  valueClassName = "",
  ...props
}) {
  const id = useId();
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const [state, setState] = useState("closed"); // closed | open | closing
  const [position, setPosition] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const isOpen = state === "open";
  const selected = options.find((option) => option.value === value);
  const others = options.filter((option) => option !== selected);

  const open = (index = -1) => {
    setPosition(getPosition(buttonRef.current, others.length, minWidth));
    setActiveIndex(index);
    setState("open");
  };
  const close = () => setState((prev) => (prev === "open" ? "closing" : prev));
  const choose = (option) => {
    onChange(option.value);
    close();
  };

  // The menu does not move with the page, so scrolling closes it
  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event) => {
      const isInside = [buttonRef, menuRef].some((ref) =>
        ref.current?.contains(event.target),
      );
      if (!isInside) setState("closing");
    };
    const events = ["pointerdown", "scroll", "resize"];
    events.forEach((name) => window.addEventListener(name, closeOutside, true));
    return () =>
      events.forEach((name) =>
        window.removeEventListener(name, closeOutside, true),
      );
  }, [isOpen]);

  const handleKeyDown = (event) => {
    const { key } = event;
    if (key === "Tab") return close();
    const isMove = key === "ArrowDown" || key === "ArrowUp";
    const isPick = key === "Enter" || key === " ";
    if (!isMove && !isPick && !(key === "Escape" && isOpen)) return;

    event.preventDefault();
    // Escape closes only the menu, not the window around it
    event.stopPropagation();
    if (key === "Escape") close();
    else if (!isOpen) open(key === "ArrowUp" ? others.length - 1 : 0);
    else if (isPick) {
      if (others[activeIndex]) choose(others[activeIndex]);
      else close();
    } else {
      const step = key === "ArrowDown" ? 1 : -1;
      const start = activeIndex === -1 && step === -1 ? 0 : activeIndex;
      setActiveIndex((start + step + others.length) % others.length);
    }
  };

  return (
    <div>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? `${id}-list` : undefined}
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `${id}-${activeIndex}` : undefined
        }
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={handleKeyDown}
        className={`flex items-center justify-between gap-2 border focus-visible:border-brand outline-none transition duration-300 cursor-pointer ${className}`}
        {...props}
      >
        {Icon && <Icon className="size-3.5 shrink-0 text-slate-500" />}
        <span className={`flex-1 truncate text-left ${valueClassName}`}>
          {selected?.label}
        </span>
        <svg
          viewBox="0 0 512 512"
          aria-hidden="true"
          className={`h-2.5 w-4 shrink-0 fill-current transition-transform duration-300 ${valueClassName} ${isOpen ? "" : "-rotate-90"}`}
        >
          <path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" />
        </svg>
      </button>

      {state !== "closed" &&
        createPortal(
          <div
            ref={menuRef}
            style={position.style}
            className={`fixed z-60 flex flex-col overflow-hidden ${position.opensUp ? "pb-1" : "pt-1"} ${isOpen ? "" : "pointer-events-none"}`}
          >
            <ul
              id={`${id}-list`}
              role="listbox"
              onAnimationEnd={() => !isOpen && setState("closed")}
              style={{ "--menu-from": position.opensUp ? "100px" : "-100px" }}
              className={`min-h-0 overflow-y-auto p-1.5 rounded-lg bg-raised border border-slate-300 text-sm ${isOpen ? "animate-menu-in" : "animate-menu-out"}`}
            >
              {others.map((option, index) => (
                <li
                  key={option.value}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={false}
                  // Keeps the focus on the button
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(option)}
                  className={`px-2.5 py-2 rounded-md transition duration-300 cursor-pointer truncate ${index === activeIndex ? "bg-green-50 text-green-700" : "text-slate-700"}`}
                >
                  {option.label}
                </li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
}
