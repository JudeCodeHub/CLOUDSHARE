import { useRef, useState } from "react";
import {
  FolderIcon,
  HardDriveIcon,
  InboxIcon,
  MousePointerClickIcon,
  Share2Icon,
} from "lucide-react";
import { useScene } from "./useScene";

// From the bottom of the stack to the top, right and left in turn
const LAYERS = [
  { title: "Store", items: "Files, photos, videos", icon: HardDriveIcon },
  { title: "Organize", items: "Folders, icons, colors", icon: FolderIcon },
  { title: "Share", items: "Links with a password", icon: Share2Icon },
  { title: "Collect", items: "Files from anyone", icon: InboxIcon },
];

// How much of the width a card takes
const CARD_WIDTH = 0.26;

const LayerText = ({ layer: { title, items, icon: Icon } }) => (
  <>
    <span className="size-8 shrink-0 flex items-center justify-center rounded-lg bg-green-50 text-green-600">
      <Icon className="size-4.5" />
    </span>
    <span className="min-w-0">
      <span className="block text-[15px] leading-tight font-semibold text-slate-900">
        {title}
      </span>
      <span className="block mt-0.5 text-xs leading-snug text-slate-500">
        {items}
      </span>
    </span>
  </>
);

const HeroVisual = () => {
  const [isOpen, setIsOpen] = useState(true);
  const [active, setActive] = useState(null);
  const cardRefs = useRef([]);
  const lineRefs = useRef([]);

  // Runs for every frame, so it goes around React
  const placeCards = (corners, open, width) => {
    const opacity = Math.max(0, (open - 0.55) / 0.45);
    corners.forEach((corner, i) => {
      const isRight = i % 2 === 0;
      const edge = width * (isRight ? 1 - CARD_WIDTH : CARD_WIDTH);
      const card = cardRefs.current[i];
      const line = lineRefs.current[i];
      if (!card || !line) return;
      card.style.opacity = opacity;
      card.style.transform = `translate(${(1 - opacity) * (isRight ? -24 : 24)}px, calc(${corner.y}px - 50%))`;
      line.style.opacity = opacity;
      line.setAttribute("d", `M${corner.x} ${corner.y}L${edge} ${corner.y}`);
    });
  };

  const { containerRef, sceneRef } = useScene(async () => {
    const { createStackScene } = await import("./scenes/stackScene");
    return (options) =>
      createStackScene({
        ...options,
        onLayout: placeCards,
        onHover: setActive,
      });
  });

  const focus = (index) => {
    setActive(index);
    sceneRef.current?.highlight(index);
  };

  const toggle = () => {
    sceneRef.current?.setOpen(!isOpen);
    setIsOpen(!isOpen);
  };

  return (
    <div>
      <div
        ref={containerRef}
        className="relative aspect-square w-full max-w-170 mx-auto"
      >
        <button
          type="button"
          aria-pressed={isOpen}
          aria-label="Open or close the layers of CloudShare"
          onClick={toggle}
          className="absolute inset-0 z-10 cursor-pointer rounded-3xl outline-none focus-visible:outline-2 focus-visible:outline-green-500"
        />
        <svg
          aria-hidden="true"
          className="hidden sm:block absolute inset-0 z-10 size-full pointer-events-none"
        >
          {LAYERS.map(({ title }, i) => (
            <path
              key={title}
              ref={(line) => {
                lineRefs.current[i] = line;
              }}
              strokeDasharray="4 4"
              className={`opacity-0 fill-none transition-[stroke] ${active === i ? "stroke-green-500 stroke-2" : "stroke-slate-400"}`}
            />
          ))}
        </svg>
        <ul className="hidden sm:block absolute inset-0 z-20 pointer-events-none">
          {LAYERS.map((layer, i) => (
            <li
              key={layer.title}
              ref={(card) => {
                cardRefs.current[i] = card;
              }}
              style={{ width: `${CARD_WIDTH * 100}%` }}
              className={`absolute top-0 opacity-0 ${i % 2 ? "left-0" : "right-0"}`}
            >
              <div
                onPointerEnter={() => focus(i)}
                onPointerLeave={() => focus(null)}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border bg-surface/85 backdrop-blur-md transition-colors ${isOpen ? "pointer-events-auto" : ""} ${active === i ? "border-green-500" : "border-slate-200"}`}
              >
                <LayerText layer={layer} />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="hidden sm:flex items-center justify-center gap-1.5 text-sm text-slate-500">
        <MousePointerClickIcon className="size-4 text-green-600" />
        Click the stack to {isOpen ? "close" : "open"} it
      </p>
      <ul className="sm:hidden grid grid-cols-2 gap-x-4 gap-y-5">
        {LAYERS.map((layer) => (
          <li key={layer.title} className="flex items-center gap-2.5">
            <LayerText layer={layer} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default HeroVisual;
