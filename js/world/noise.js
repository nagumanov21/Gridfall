let rooms = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
let roomsFloors = Array.from({ length: 3 }, () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0)));
let houseSigns = {};
let portalSpawns = [];

function wrapCoord(v) { return (v % SIZE + SIZE) % SIZE; }

function hash2D(ix, iy, seed) {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y, scale, seed) {
  const fx = x / scale, fy = y / scale;
  const x0 = Math.floor(fx), y0 = Math.floor(fy);
  const ux = fx - x0, uy = fy - y0;
  const sx = ux * ux * (3 - 2 * ux), sy = uy * uy * (3 - 2 * uy);
  const a = hash2D(x0, y0, seed), b = hash2D(x0 + 1, y0, seed);
  const c = hash2D(x0, y0 + 1, seed), d = hash2D(x0 + 1, y0 + 1, seed);
  return (a + (b - a) * sx) + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbmNoise(x, y, scale, seed) {
  return valueNoise(x, y, scale, seed) * 0.65 + valueNoise(x, y, scale * 0.42, seed + 29) * 0.35;
}
