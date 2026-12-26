import { animate } from "animejs";
import {
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  OrthographicCamera,
  PMREMGenerator,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createStage } from "./createStage";
import {
  createDocument,
  createGroundShadow,
  createLayerContents,
  createPaint,
  createSlab,
  SLAB,
} from "./stackModels";

const { clamp, damp, lerp, smoothstep } = MathUtils;

const VIEW_HEIGHT = 7.4;
const OPEN_GAP = 1.36;
const ORBIT_RADIUS = 2.35;
const ORBIT_DOCUMENTS = 5;
const FALLING_DOCUMENTS = 3;

const createLights = () => {
  const key = new DirectionalLight("#ffffff", 1.5);
  key.position.set(-3, 7, 5);
  const rim = new DirectionalLight("#86efac", 0.5);
  rim.position.set(5, 2, -4);
  return [key, rim, new HemisphereLight("#ffffff", "#bbf7d0", 0.35)];
};

// A stack of four slabs that opens into the layers of CloudShare.
// onLayout gets, for every frame, where the corners of the slabs are in pixels.
export const createStackScene = ({ container, isStill, onLayout, onHover }) => {
  const camera = new OrthographicCamera();
  camera.position.set(6, 5.6, 6);
  camera.lookAt(0, 0, 0);

  const paint = createPaint();
  const stack = new Group();
  const layers = createLayerContents(paint).map((content, i) => {
    const layer = new Group();
    const slab = createSlab(paint.slabs[i]);
    slab.userData.index = i;
    content.position.y = SLAB.height / 2;
    layer.add(slab, content);
    stack.add(layer);
    return { layer, slab, content, push: 0 };
  });
  const shadow = createGroundShadow();
  const orbit = Array.from({ length: ORBIT_DOCUMENTS }, (_, i) =>
    createDocument(paint, i % 2 ? paint.pale : paint.mid),
  );
  const falling = Array.from({ length: FALLING_DOCUMENTS }, () =>
    createDocument(paint, paint.mid),
  );

  const motion = { open: isStill ? 1 : 0, drop: isStill ? 1 : 0 };
  const pointer = new Vector2(9, 9);
  const tilt = new Vector2();
  const raycaster = new Raycaster();
  const corner = new Vector3();
  const size = { width: 1, height: 1 };
  let hovered = null;
  let highlighted = null;

  const updateHover = () => {
    raycaster.setFromCamera(pointer, camera);
    const [hit] = raycaster.intersectObjects(
      layers.map(({ slab }) => slab),
      false,
    );
    const next = hit?.object.userData.index ?? null;
    if (next === hovered) return;
    hovered = highlighted = next;
    onHover(next);
  };

  // The outermost point of a slab on the left or right of the screen
  const getCorner = (layer, side) => {
    const half = SLAB.size / 2 - 0.05;
    corner.set(half * side, 0, -half * side);
    layer.localToWorld(corner).project(camera);
    return {
      x: ((corner.x + 1) / 2) * size.width,
      y: ((1 - corner.y) / 2) * size.height,
    };
  };

  const moveLayers = (time, delta) => {
    layers.forEach((entry, i) => {
      const closedY = (i - 1.5) * (SLAB.height + 0.03);
      const openY = (i - 1.5) * OPEN_GAP - 0.25;
      // Every slab lands a moment after the one below it
      const landed = smoothstep(motion.drop, i * 0.18, i * 0.18 + 0.46);
      const bob = isStill ? 0 : Math.sin(time * 1.1 + i * 0.7) * 0.035;
      const push = i === highlighted ? 0.16 : 0;
      entry.push = isStill ? push : damp(entry.push, push, 9, delta);

      entry.layer.position.set(
        entry.push,
        lerp(closedY, openY, motion.open) + (1 - landed) * 4 + bob,
        entry.push,
      );
      entry.layer.visible = landed > 0;
      entry.slab.material.emissive.set("#22c55e");
      entry.slab.material.emissiveIntensity = entry.push * 1.2;
      // The logo on top always shows, the rest only fits once there is space
      if (i < layers.length - 1) {
        const grown = smoothstep(motion.open, 0.2 + i * 0.1, 0.7 + i * 0.1);
        entry.content.visible = grown > 0.01;
        entry.content.scale.y = Math.max(grown, 0.01);
      }
    });
  };

  const moveDocuments = (time) => {
    const spread = smoothstep(motion.drop, 0.7, 1);
    orbit.forEach((paper, i) => {
      const angle = (i / ORBIT_DOCUMENTS) * Math.PI * 2 + time * 0.22;
      const radius = ORBIT_RADIUS * spread;
      paper.position.set(
        Math.cos(angle) * radius,
        Math.sin(time * 0.8 + i * 2) * 0.25 - 0.2,
        Math.sin(angle) * radius,
      );
      paper.rotation.set(0.15, Math.PI / 4 + Math.sin(time * 0.5 + i) * 0.5, 0);
      // Makes room for the cards while the stack is open
      paper.scale.setScalar(
        Math.max(spread * (1 - smoothstep(motion.open, 0, 0.5)), 0.001),
      );
    });
    falling.forEach((paper, i) => {
      const progress = (time * 0.22 + i / FALLING_DOCUMENTS) % 1;
      const top = layers.at(-1).layer.position.y;
      const fade = Math.min(progress * 6, (1 - progress) * 4, 1);
      paper.position.set(
        (i - 1) * 0.42,
        top + lerp(1.75, 0.45, progress),
        (1 - i) * 0.42,
      );
      paper.rotation.set(
        lerp(-0.2, -1.2, progress),
        Math.PI / 4 + (1 - progress) * 0.8,
        0,
      );
      paper.scale.setScalar(clamp(fade * motion.open, 0.001, 1) * 0.9);
    });
  };

  const stage = createStage({
    container,
    camera,
    isStill,
    onTheme: paint.setTheme,
    onResize: (width, height) => {
      Object.assign(size, { width, height });
      const halfHeight = VIEW_HEIGHT / 2;
      const halfWidth = (halfHeight * width) / height;
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
    },
    onFrame: ({ time, delta }) => {
      const isInside = Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1;
      tilt.x = damp(tilt.x, isInside ? pointer.x : 0, 4, delta);
      tilt.y = damp(tilt.y, isInside ? pointer.y : 0, 4, delta);
      stack.rotation.set(-tilt.y * 0.07, tilt.x * 0.16, 0);

      moveLayers(time, delta);
      moveDocuments(time);
      shadow.position.y = layers[0].layer.position.y - 0.42;
      shadow.material.opacity = smoothstep(motion.drop, 0, 0.4) * 0.6;
      stack.updateWorldMatrix(true, true);
      onLayout(
        layers.map(({ layer }, i) => getCorner(layer, i % 2 ? -1 : 1)),
        motion.open,
        size.width,
      );
    },
  });

  const { scene, renderer } = stage;
  const room = new RoomEnvironment();
  const environments = new PMREMGenerator(renderer);
  scene.environment = environments.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.42;
  room.dispose();
  environments.dispose();
  stack.add(shadow, ...orbit, ...falling);
  scene.add(stack, ...createLights());

  const handlePointerMove = (event) => {
    const box = container.getBoundingClientRect();
    pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    updateHover();
  };
  const handlePointerLeave = () => {
    pointer.set(9, 9);
    hovered = highlighted = null;
    onHover(null);
  };
  if (!isStill) {
    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);
  }

  let opening;
  const setOpen = (isOpen) => {
    opening?.pause();
    if (isStill) motion.open = Number(isOpen);
    else {
      opening = animate(motion, {
        open: Number(isOpen),
        duration: isOpen ? 1500 : 900,
        ease: isOpen ? "outBack(1.15)" : "inOutQuart",
      });
    }
  };

  let intro;
  if (!isStill) {
    intro = animate(motion, {
      drop: 1,
      duration: 1500,
      ease: "outCubic",
      onComplete: () => setOpen(true),
    });
  }
  stage.start();

  return {
    setOpen,
    highlight: (index) => {
      highlighted = index;
    },
    dispose: () => {
      intro?.pause();
      opening?.pause();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      stage.dispose();
    },
  };
};
