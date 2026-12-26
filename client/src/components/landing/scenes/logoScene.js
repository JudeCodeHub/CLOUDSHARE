import { animate } from "animejs";
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createStage } from "./createStage";
import { getLogoPoints } from "./logoShapes";

const { damp, lerp, randFloatSpread, smoothstep } = MathUtils;

const LOGO_WIDTH = 5.4;
const STEP = 0.029;
const TILE = STEP * LOGO_WIDTH * 0.8;
const PUSH_RADIUS = 1.1;
const COLORS = ["#ffffff", "#bbf7d0", "#86efac", "#4ade80", "#22c55e"];

// Small tiles that fly together and form the logo, and make way for the pointer
export const createLogoScene = ({ container, isStill }) => {
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  const tiles = getLogoPoints(STEP).map(([x, y]) => ({
    home: new Vector3(x * LOGO_WIDTH, y * LOGO_WIDTH, 0),
    start: new Vector3(
      randFloatSpread(16),
      randFloatSpread(10),
      randFloatSpread(8),
    ),
    spin: randFloatSpread(8),
    // From left to right, with a bit of chance
    delay: ((x + 0.5) * 0.7 + Math.random() * 0.3) * 0.5,
    push: new Vector2(),
  }));

  const mesh = new InstancedMesh(
    new RoundedBoxGeometry(TILE, TILE, TILE * 0.7, 2, TILE * 0.18),
    new MeshStandardMaterial({ roughness: 0.4 }),
    tiles.length,
  );
  // The tiles move far away from the box that is measured at the start
  mesh.frustumCulled = false;
  const color = new Color();
  tiles.forEach(({ home }, i) => {
    const height = home.y / LOGO_WIDTH + 0.5;
    const shade = Math.floor((1 - height) * 4 + Math.random() * 1.4);
    mesh.setColorAt(i, color.set(COLORS[MathUtils.clamp(shade, 0, 4)]));
  });

  const motion = { formed: isStill ? 1 : 0 };
  const pointer = new Vector2(9, 9);
  const pointerInWorld = new Vector3(99, 99, 0);
  const raycaster = new Raycaster();
  const logoPlane = new Plane(new Vector3(0, 0, 1), 0);
  const dummy = new Object3D();

  const moveTile = (tile, i, time, delta) => {
    const { home, start, spin, delay, push } = tile;
    const progress = smoothstep(motion.formed, delay, delay + 0.5);
    const x = home.x - pointerInWorld.x;
    const y = home.y - pointerInWorld.y;
    const distance = Math.hypot(x, y) || 1;
    const force = Math.max(0, 1 - distance / PUSH_RADIUS) * progress;
    push.x = damp(push.x, (x / distance) * force * 0.7, 7, delta);
    push.y = damp(push.y, (y / distance) * force * 0.7, 7, delta);

    const wave = Math.sin(time * 1.4 + home.x * 1.3 + home.y) * 0.06;
    dummy.position.set(
      lerp(start.x, home.x, progress) + push.x,
      lerp(start.y, home.y, progress) + push.y,
      lerp(start.z, wave, progress) + push.length() * 1.2,
    );
    dummy.rotation.set(
      (1 - progress) * spin + push.y * 2,
      (1 - progress) * spin + push.x * 2,
      0,
    );
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };

  const stage = createStage({
    container,
    camera,
    isStill,
    onResize: (width, height) => {
      camera.aspect = width / height;
      // Far enough away to fit the width of the logo as well
      camera.position.z = Math.max(9, 10.5 / camera.aspect);
      camera.updateProjectionMatrix();
    },
    onFrame: ({ time, delta }) => {
      if (Math.abs(pointer.x) <= 1) {
        raycaster.setFromCamera(pointer, camera);
        raycaster.ray.intersectPlane(logoPlane, pointerInWorld);
      } else pointerInWorld.set(99, 99, 0);
      tiles.forEach((tile, i) => moveTile(tile, i, time, delta));
      mesh.instanceMatrix.needsUpdate = true;
    },
  });

  const key = new DirectionalLight("#ffffff", 2.4);
  key.position.set(-3, 4, 6);
  stage.scene.add(mesh, key, new HemisphereLight("#ffffff", "#14532d", 1.4));

  const handlePointerMove = (event) => {
    const box = container.getBoundingClientRect();
    pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
  };
  const handlePointerLeave = () => pointer.set(9, 9);
  if (!isStill) {
    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);
  }
  const forming =
    !isStill &&
    animate(motion, { formed: 1, duration: 2600, ease: "inOutQuad" });
  stage.start();

  return {
    dispose: () => {
      if (forming) forming.pause();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      stage.dispose();
    },
  };
};
