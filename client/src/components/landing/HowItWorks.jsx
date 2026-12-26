import { useEffect, useRef } from "react";
import { animate, svg } from "animejs";
import { FolderHeartIcon, SendIcon, UploadCloudIcon } from "lucide-react";
import { prefersReducedMotion } from "./reducedMotion";
import SectionHeading from "./SectionHeading";
import { useReveal } from "./useReveal";

const STEPS = [
  {
    title: "Upload",
    text: "Drop your files anywhere on the page. You see the progress of each one.",
    icon: UploadCloudIcon,
    className: "",
  },
  {
    title: "Organize",
    text: "Sort them into folders with their own icon and color, or let the AI do it.",
    icon: FolderHeartIcon,
    className: "lg:mt-24",
  },
  {
    title: "Share",
    text: "Copy the link and send it. You decide how long it works.",
    icon: SendIcon,
    className: "lg:mt-48",
  },
];

const HowItWorks = () => {
  const revealRef = useReveal();
  const pathRef = useRef(null);

  // The line draws itself while the section scrolls by
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const [line] = svg.createDrawable(pathRef.current);
    const drawing = animate(line, {
      draw: ["0 0", "0 1"],
      ease: "linear",
      duration: 1000,
      autoplay: false,
    });
    const handleScroll = () => {
      const { top, height } =
        pathRef.current.ownerSVGElement.getBoundingClientRect();
      const progress =
        (innerHeight * 0.85 - top) / (height * 0.5 + innerHeight * 0.2);
      drawing.seek(Math.min(1, Math.max(0, progress)) * 1000);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      drawing.revert();
    };
  }, []);

  return (
    <section
      id="how-it-works"
      ref={revealRef}
      className="scroll-mt-18 py-24 lg:py-32 overflow-x-clip"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading
          label="How it works"
          title="From your computer to theirs in three steps."
        />
        <div className="relative mt-14 lg:mt-10">
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 420"
            preserveAspectRatio="none"
            className="hidden lg:block absolute inset-0 size-full"
          >
            <path
              ref={pathRef}
              d="M-60 30C120 30 180 40 330 60S460 190 640 175S860 290 1010 285S1160 330 1290 420"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              className="stroke-green-400"
            />
          </svg>
          <ol className="relative grid lg:grid-cols-3 gap-12 lg:gap-14">
            {STEPS.map(({ title, text, icon: Icon, className }, i) => (
              <li key={title} data-reveal className={className}>
                <span className="size-18 flex items-center justify-center rounded-3xl bg-surface border border-green-400 text-green-600">
                  <Icon className="size-8" strokeWidth={1.6} />
                </span>
                <h3 className="mt-6 text-2xl font-semibold text-slate-900">
                  <span className="mr-2 text-green-600">{i + 1}.</span>
                  {title}
                </h3>
                <p className="mt-2.5 max-w-xs text-base leading-relaxed text-slate-500">
                  {text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
