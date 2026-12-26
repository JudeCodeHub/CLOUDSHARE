import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LOGO_POLYGONS } from "./logoShapes";

export const SLAB = { size: 2.3, height: 0.3 };

const COLORS = {
  light: {
    slabs: ["#e8eef0", "#b4f5cb", "#4ade80", "#1fb053"],
    white: "#ffffff",
    pale: "#86efac",
    mid: "#22c55e",
    deep: "#15803d",
    grey: "#cbd5e1",
  },
  dark: {
    slabs: ["#2b2b2b", "#14532d", "#15803d", "#22b857"],
    white: "#f5f5f5",
    pale: "#86efac",
    mid: "#22c55e",
    deep: "#14532d",
    grey: "#525252",
  },
};

// Materials by name, so a change of theme only has to recolor them
export const createPaint = () => {
  const make = (options) =>
    new MeshPhysicalMaterial({
      roughness: 0.38,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
      ...options,
    });
  const slabs = COLORS.light.slabs.map(() => make());
  const parts = Object.fromEntries(
    ["white", "pale", "mid", "deep", "grey"].map((name) => [name, make()]),
  );

  const setTheme = (isDark) => {
    const colors = COLORS[isDark ? "dark" : "light"];
    slabs.forEach((material, i) => material.color.set(colors.slabs[i]));
    for (const [name, material] of Object.entries(parts))
      material.color.set(colors[name]);
  };
  return { slabs, ...parts, setTheme };
};

const box = (width, height, depth, material, radius = 0.03) =>
  new Mesh(new RoundedBoxGeometry(width, height, depth, 3, radius), material);

const at = (object, x, y, z) => {
  object.position.set(x, y, z);
  return object;
};

export const createSlab = (material) => {
  const { size, height } = SLAB;
  return new Mesh(
    new RoundedBoxGeometry(size, height, size, 6, 0.13),
    material,
  );
};

// Store: blocks of different heights, like files of different sizes
const createFiles = (paint) => {
  const group = new Group();
  const heights = [0.34, 0.16, 0.24, 0.12, 0.46, 0.2, 0.18, 0.3, 0.4];
  const materials = [paint.mid, paint.grey, paint.pale];
  heights.forEach((height, i) => {
    const block = box(0.42, height, 0.42, materials[(i * 2) % 3], 0.05);
    const x = ((i % 3) - 1) * 0.58;
    const z = (Math.floor(i / 3) - 1) * 0.58;
    group.add(at(block, x, height / 2, z));
  });
  return group;
};

const createFolder = (material, front) => {
  const folder = new Group();
  folder.add(
    at(box(0.62, 0.44, 0.07, material), 0, 0.22, 0),
    at(box(0.26, 0.1, 0.07, material), -0.18, 0.46, 0),
    at(box(0.62, 0.36, 0.05, front), 0, 0.18, 0.08),
  );
  return folder;
};

// Organize: a few folders that stand on the slab
const createFolders = (paint) => {
  const group = new Group();
  group.add(
    at(createFolder(paint.deep, paint.mid), -0.42, 0, 0.42),
    at(createFolder(paint.grey, paint.white), 0.42, 0, -0.42),
    at(createFolder(paint.mid, paint.pale), 0.5, 0, 0.5),
  );
  group.children.forEach((folder) => folder.rotateY(Math.PI / 4));
  return group;
};

// Share: one point that is connected with four others
const createLinks = (paint) => {
  const group = new Group();
  const center = new Vector3(0, 0.22, 0);
  group.add(
    at(new Mesh(new SphereGeometry(0.22, 32, 24), paint.deep), 0, 0.22, 0),
  );
  for (const [x, z] of [
    [-0.72, -0.5],
    [0.6, -0.68],
    [0.72, 0.45],
    [-0.45, 0.72],
  ]) {
    const end = new Vector3(x, 0.16, z);
    const line = new Mesh(
      new CylinderGeometry(0.025, 0.025, end.distanceTo(center), 12),
      paint.white,
    );
    line.position.copy(end).add(center).divideScalar(2);
    line.quaternion.setFromUnitVectors(
      new Vector3(0, 1, 0),
      end.clone().sub(center).normalize(),
    );
    const node = new Mesh(new SphereGeometry(0.14, 24, 18), paint.white);
    group.add(line, at(node, x, 0.16, z));
  }
  return group;
};

const createLogo = (paint) => {
  const logo = new Group();
  for (const polygon of LOGO_POLYGONS) {
    const shape = new Shape();
    polygon.forEach(([x, y], i) =>
      i ? shape.lineTo(x, y) : shape.moveTo(x, y),
    );
    const geometry = new ExtrudeGeometry(shape, {
      depth: 0.07,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 3,
    });
    logo.add(new Mesh(geometry, paint.white));
  }
  logo.scale.setScalar(1.55);
  // Lies on the slab and faces the camera
  logo.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  return logo;
};

export const createLayerContents = (paint) => [
  createFiles(paint),
  createFolders(paint),
  createLinks(paint),
  createLogo(paint),
];

// A sheet of paper with a few lines of text
export const createDocument = (paint, accent = paint.mid) => {
  const paper = new Group();
  paper.add(box(0.4, 0.52, 0.035, paint.white, 0.015));
  [0.24, 0.28, 0.18].forEach((width, i) => {
    const line = new Mesh(
      new BoxGeometry(width, 0.035, 0.01),
      i ? paint.grey : accent,
    );
    paper.add(at(line, width / 2 - 0.14, 0.13 - i * 0.12, 0.022));
  });
  return paper;
};

// A soft round shadow, much cheaper than a real one
export const createGroundShadow = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(5, 46, 22, 0.55)");
  gradient.addColorStop(1, "rgba(5, 46, 22, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const shadow = new Mesh(
    new PlaneGeometry(4.2, 4.2),
    new MeshBasicMaterial({
      map: new CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
};
