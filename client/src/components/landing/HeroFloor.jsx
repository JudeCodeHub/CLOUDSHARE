import { useEffect, useRef } from "react";

const SPOT_SIZE = 360;

const Grid = ({ id, className }) => (
  <svg aria-hidden="true" className={`size-full ${className}`}>
    <pattern id={id} width="84" height="48" patternUnits="userSpaceOnUse">
      <path
        d="M0 24L42 0L84 24M0 24L42 48L84 24"
        fill="none"
        stroke="currentColor"
      />
    </pattern>
    <rect width="100%" height="100%" fill={`url(#${id})`} />
  </svg>
);

// A quiet grid, with a green copy that shows around the mouse
const HeroFloor = () => {
  const ref = useRef(null);
  const spotRef = useRef(null);
  const litRef = useRef(null);

  useEffect(() => {
    const section = ref.current.parentElement;
    const handleMove = (event) => {
      if (event.pointerType !== "mouse") return;
      const box = section.getBoundingClientRect();
      const x = event.clientX - box.left - SPOT_SIZE / 2;
      const y = event.clientY - box.top - SPOT_SIZE / 2;
      spotRef.current.style.opacity = 1;
      spotRef.current.style.transform = `translate(${x}px, ${y}px)`;
      // Moves the other way, so both grids stay on top of each other
      litRef.current.style.transform = `translate(${-x}px, ${-y}px)`;
      litRef.current.style.width = `${box.width}px`;
      litRef.current.style.height = `${box.height}px`;
    };
    const handleLeave = () => {
      spotRef.current.style.opacity = 0;
    };
    section.addEventListener("pointermove", handleMove);
    section.addEventListener("pointerleave", handleLeave);
    return () => {
      section.removeEventListener("pointermove", handleMove);
      section.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="landing-floor absolute inset-0 -z-10 overflow-hidden pointer-events-none"
    >
      <Grid id="floor" className="text-slate-200" />
      <div
        ref={spotRef}
        style={{ width: SPOT_SIZE, height: SPOT_SIZE }}
        className="landing-spot absolute top-0 left-0 overflow-hidden opacity-0 transition-opacity duration-300"
      >
        <div ref={litRef}>
          <Grid id="floor-lit" className="text-green-500" />
        </div>
      </div>
    </div>
  );
};

export default HeroFloor;
