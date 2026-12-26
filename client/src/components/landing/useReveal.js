import { useLayoutEffect, useRef } from "react";
import { animate, stagger } from "animejs";
import { prefersReducedMotion } from "./reducedMotion";

// Everything with data-reveal inside the element rises once it is scrolled into view
export const useReveal = () => {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const items = ref.current.querySelectorAll("[data-reveal]");
    if (prefersReducedMotion() || items.length === 0) return;
    for (const item of items) item.style.opacity = 0;

    let animation;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        animation = animate(items, {
          opacity: [0, 1],
          translateY: [36, 0],
          duration: 900,
          delay: stagger(90),
          ease: "outExpo",
          // A leftover transform would trap sticky and fixed children
          onComplete: () => {
            for (const item of items) item.style.transform = "";
          },
        });
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      animation?.pause();
      for (const item of items) item.style.opacity = item.style.transform = "";
    };
  }, []);

  return ref;
};
