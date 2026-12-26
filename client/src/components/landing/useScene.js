import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./reducedMotion";

// Loads a 3D scene once its container is near the screen.
// Without WebGL the container stays empty, and the page works as before.
export const useScene = (load) => {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const loadRef = useRef(load);

  useEffect(() => {
    const container = containerRef.current;
    let isCurrent = true;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        try {
          const create = await loadRef.current();
          if (!isCurrent) return;
          sceneRef.current = create({
            container,
            isStill: prefersReducedMotion(),
          });
        } catch (error) {
          console.warn("The 3D scene could not start:", error);
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(container);
    return () => {
      isCurrent = false;
      observer.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  return { containerRef, sceneRef };
};
