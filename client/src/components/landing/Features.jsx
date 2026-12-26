import { useEffect, useRef, useState } from "react";
import AssistantDemo from "./demos/AssistantDemo";
import CollectDemo from "./demos/CollectDemo";
import FoldersDemo from "./demos/FoldersDemo";
import ShareDemo from "./demos/ShareDemo";
import TrashDemo from "./demos/TrashDemo";
import { prefersReducedMotion } from "./reducedMotion";
import SectionHeading from "./SectionHeading";
import { useReveal } from "./useReveal";

const FEATURES = [
  {
    title: "Share with one link",
    text: "Add a password, an end date or a download limit.",
    Demo: ShareDemo,
  },
  {
    title: "Collect files from anyone",
    text: "They open your link and upload. No account needed.",
    Demo: CollectDemo,
  },
  {
    title: "Folders you can spot fast",
    text: "Give each one its own icon and color.",
    Demo: FoldersDemo,
  },
  {
    title: "Ask AI to tidy up",
    text: "It finds, renames and moves files for you.",
    Demo: AssistantDemo,
  },
  {
    title: "Get deleted files back",
    text: "They wait in the trash until you empty it.",
    Demo: TrashDemo,
  },
];

const SECONDS_EACH = 7;

const DemoPanel = ({ index, className = "" }) => {
  const { Demo } = FEATURES[index];
  return (
    <div
      className={`relative flex items-center justify-center p-4 sm:p-8 rounded-3xl bg-green-50 border border-green-100 overflow-hidden ${className}`}
    >
      {/* A new key plays the demo from the start */}
      <div key={index} className="w-full flex justify-center xl:scale-115">
        <Demo />
      </div>
    </div>
  );
};

const Features = () => {
  const revealRef = useReveal();
  const listRef = useRef(null);
  const observerRef = useRef(null);
  const [active, setActive] = useState(0);
  // Goes through the features by itself, until someone picks one
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsPlaying(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(listRef.current);
    observerRef.current = observer;
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(
      () => setActive((active + 1) % FEATURES.length),
      SECONDS_EACH * 1000,
    );
    return () => clearTimeout(timer);
  }, [active, isPlaying]);

  const choose = (index) => {
    observerRef.current?.disconnect();
    setIsPlaying(false);
    setActive(index);
  };

  return (
    <section
      id="features"
      ref={revealRef}
      className="scroll-mt-18 py-24 lg:py-32 bg-surface border-y border-slate-200"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading
          label="Features"
          title="Everything you do with files, in one drive."
        />
        <div className="mt-12 lg:mt-16 grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-10 lg:gap-16 items-center">
          <ul ref={listRef} className="space-y-1.5">
            {FEATURES.map(({ title, text }, i) => {
              const isActive = i === active;
              return (
                <li key={title} data-reveal>
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => choose(i)}
                    className={`relative w-full flex gap-4 p-4 rounded-2xl border text-left cursor-pointer overflow-hidden transition-colors ${isActive ? "border-green-500 bg-green-50/60" : "border-transparent hover:bg-slate-100"}`}
                  >
                    <span
                      className={`size-8 shrink-0 flex items-center justify-center rounded-full text-sm font-semibold transition-colors ${isActive ? "bg-brand text-white" : "bg-slate-100 text-slate-500"}`}
                    >
                      {i + 1}
                    </span>
                    <span>
                      <span
                        className={`block text-lg leading-8 font-semibold transition-colors ${isActive ? "text-slate-900" : "text-slate-600"}`}
                      >
                        {title}
                      </span>
                      <span className="block text-[15px] text-slate-500">
                        {text}
                      </span>
                    </span>
                    {isActive && isPlaying && (
                      <span
                        aria-hidden="true"
                        style={{ "--duration": `${SECONDS_EACH}s` }}
                        className="landing-fill absolute inset-x-0 bottom-0 h-0.5 bg-green-500"
                      />
                    )}
                  </button>
                  {isActive && (
                    <DemoPanel index={i} className="lg:hidden mt-3 min-h-96" />
                  )}
                </li>
              );
            })}
          </ul>
          <div data-reveal className="hidden lg:block">
            <DemoPanel index={active} className="aspect-5/4" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;
