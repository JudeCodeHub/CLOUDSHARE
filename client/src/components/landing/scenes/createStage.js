import { Scene, WebGLRenderer } from "three";

const MAX_PIXEL_RATIO = 2;

const disposeScene = (scene) =>
  scene.traverse((object) => {
    object.geometry?.dispose();
    for (const material of [object.material ?? []].flat()) {
      material.map?.dispose();
      material.dispose();
    }
    if (object.isInstancedMesh) object.dispose();
  });

// A canvas that fills its container and only draws while someone can see it
export const createStage = ({
  container,
  camera,
  isStill,
  onResize,
  onFrame,
  onTheme,
}) => {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.domElement.className = "absolute inset-0 size-full";
  container.append(renderer.domElement);

  const scene = new Scene();
  let time = 0;
  let lastFrame = 0;

  const draw = (delta) => {
    time += delta;
    onFrame({ time, delta });
    renderer.render(scene, camera);
  };

  const loop = (now) => {
    // After a pause the scene goes on where it stopped
    const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
    lastFrame = now;
    draw(delta);
  };

  // With reduced motion there is no loop, only a new picture after a change
  const redraw = () => isStill && draw(0);

  const sizes = new ResizeObserver(([{ contentRect }]) => {
    const { width, height } = contentRect;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    onResize(width, height);
    // Setting the size clears the canvas
    draw(0);
  });

  const visibility = new IntersectionObserver(([entry]) => {
    if (isStill) return;
    lastFrame = 0;
    renderer.setAnimationLoop(entry.isIntersecting ? loop : null);
  });

  const root = document.documentElement;
  const updateTheme = () => {
    onTheme?.(root.classList.contains("dark"));
    redraw();
  };
  const theme = new MutationObserver(updateTheme);

  const start = () => {
    updateTheme();
    sizes.observe(container);
    visibility.observe(container);
    theme.observe(root, { attributeFilter: ["class"] });
  };

  const dispose = () => {
    for (const observer of [sizes, visibility, theme]) observer.disconnect();
    renderer.setAnimationLoop(null);
    disposeScene(scene);
    scene.environment?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };

  return { scene, renderer, start, dispose };
};
