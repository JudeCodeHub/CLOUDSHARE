// The two parts of public/logo.svg
const LOGO_SIZE = { width: 705, height: 591 };
const LOGO_PARTS = [
  [
    [309.6, 335],
    [236.6, 215.5],
    [59.6, 536.2],
    [201.2, 536.2],
  ],
  [
    [325, 42.5],
    [260.6, 180.6],
    [476.7, 535.7],
    [623.6, 535.7],
  ],
];

// Centered, one unit wide and with y pointing up
export const LOGO_POLYGONS = LOGO_PARTS.map((points) =>
  points.map(([x, y]) => [
    (x - LOGO_SIZE.width / 2) / LOGO_SIZE.width,
    (LOGO_SIZE.height / 2 - y) / LOGO_SIZE.width,
  ]),
);

const isInside = (polygon, x, y) => {
  let inside = false;
  polygon.forEach(([x1, y1], i) => {
    const [x2, y2] = polygon.at(i - 1);
    const crosses = y1 > y !== y2 > y;
    if (crosses && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1)
      inside = !inside;
  });
  return inside;
};

// Points on a grid that lie inside the logo
export const getLogoPoints = (step) => {
  const points = [];
  for (let y = -0.5; y <= 0.5; y += step) {
    for (let x = -0.5; x <= 0.5; x += step) {
      if (LOGO_POLYGONS.some((polygon) => isInside(polygon, x, y)))
        points.push([x, y]);
    }
  }
  return points;
};
