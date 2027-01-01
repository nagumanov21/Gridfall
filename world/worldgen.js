function carveMineGrotto(surf, mx, my) {
  for (let dy = -3; dy <= 5; dy++) {
    for (let dx = -3; dx <= 3; dx++) surf[wrapCoord(my + dy)][wrapCoord(mx + dx)] = 'GRASS';
  }
  for (let dy = -2; dy <= 1; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (dy === -2 || (Math.abs(dx) === 2 && dy <= 0)) surf[wrapCoord(my + dy)][wrapCoord(mx + dx)] = 'MOUNT';
    }
  }
  surf[wrapCoord(my - 1)][mx] = 'MINE';
  surf[wrapCoord(my + 2)][wrapCoord(mx - 2)] = 'ORE_1';
  surf[wrapCoord(my + 2)][wrapCoord(mx + 2)] = 'ROCK';
}

function buildMineLayer(lvl, upCoords, downCoords) {
  const g = Array.from({ length: SIZE }, (_, y) => Array.from({ length: SIZE }, (_, x) => {
    const cave = fbmNoise(x, y, 11, lvl * 97);
    const r = hash2D(x, y, lvl * 313);
    if (lvl === 1) {
      if (cave > 0.47) {
        if (r < 0.035) return 'ORE_1';
        if (r < 0.065) return 'ROCK';
        if (r > 0.995 && portalSpawns.length < 10) portalSpawns.push({ x, y });
        return 'M_FLOOR';
      }
      return r < 0.72 ? 'M_SOFT' : 'M_HARD';
    }
    if (r < 0.011) return 'ORE_3';
    if (r < 0.036) return 'ORE_2';
    return cave > 0.72 ? 'M_HARD' : 'M_SOFT';
  }));

  if (lvl === 1) {
    const pts = [...upCoords, ...downCoords];
    for (let i = 0; i < pts.length; i++) {
      let [cx, cy] = pts[i], [tx, ty] = pts[(i + 1) % pts.length];
      for (let step = 0; step < 300 && (cx !== tx || cy !== ty); step++) {
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) g[wrapCoord(cy + oy)][wrapCoord(cx + ox)] = 'M_FLOOR';
        const dx = Math.sign(((tx - cx + SIZE + 100) % SIZE) - 100);
        const dy = Math.sign(((ty - cy + SIZE + 100) % SIZE) - 100);
        if (hash2D(cx, step, 17) < 0.55 && dx !== 0) cx = wrapCoord(cx + dx);
        else if (dy !== 0) cy = wrapCoord(cy + dy);
      }
    }
    for (const [dx, dy] of downCoords) {
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) g[wrapCoord(dy + oy)][wrapCoord(dx + ox)] = 'M_SOFT';
      g[wrapCoord(dy + 1)][dx] = 'M_FLOOR'; g[wrapCoord(dy + 2)][dx] = 'M_FLOOR';
    }
  } else {
    for (const [lx, ly] of upCoords) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) g[wrapCoord(ly + dy)][wrapCoord(lx + dx)] = 'M_FLOOR';
    }
  }
  for (const [ux, uy] of upCoords) g[uy][ux] = 'ST_UP';
  for (const [dx, dy] of downCoords) g[dy][dx] = 'ST_DN';
  return g;
}
function initWorld() {
  const surf = Array.from({ length: SIZE }, () => Array(SIZE).fill('GRASS'));
  houseFloors = Array.from({ length: 3 }, () => Array.from({ length: SIZE }, () => Array(SIZE).fill('GRASS')));
  houseSigns = {}; portalSpawns = [];

  // 1. Природные перелески и луговые долины
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const grove = fbmNoise(x, y, 16, 11);
    const detail = hash2D(x, y, 42);
    if (grove > 0.54 && detail < 0.48) surf[y][x] = fbmNoise(x, y, 24, 77) > 0.55 ? 'PINE' : 'TREE';
    else if (grove < 0.26 && detail < 0.04) surf[y][x] = 'ROCK';
  }

  // 2. Три глухие чащи со скрытыми полянами и тайным озером
  for (const [fx, fy, rad, lake] of [[160, 96, 23, true], [34, 102, 15, false], [136, 166, 15, false]]) {
    for (let dy = -rad - 3; dy <= rad + 3; dy++) for (let dx = -rad - 3; dx <= rad + 3; dx++) {
      const d = Math.hypot(dx, dy) + (fbmNoise(fx + dx, fy + dy, 8, 91) - 0.5) * 6;
      const wx = wrapCoord(fx + dx), wy = wrapCoord(fy + dy);
      if (d <= 5) surf[wy][wx] = (lake && d <= 2.6) ? 'WATER' : 'GRASS';
      else if (d <= rad && hash2D(wx, wy, 19) < 0.88) surf[wy][wx] = 'PINE';
    }
  }

  // 3. Горные хребты и «Расщелина Смерти»
  const ridges = [
    { cx: 54,  cy: 24,  rx: 28, ry: 9,  ang: 0.15, seed: 12 },
    { cx: 148, cy: 32,  rx: 20, ry: 7,  ang: -0.35, seed: 24 },
    { cx: 170, cy: 152, rx: 16, ry: 8,  ang: 0.5,  seed: 36 },
    { cx: 30,  cy: 156, rx: 19, ry: 8,  ang: -0.25, seed: 48 },
    { cx: 88,  cy: 63,  rx: 14, ry: 6,  ang: 0.1,  seed: 60 },
    { cx: 87,  cy: 78,  rx: 13, ry: 5,  ang: -0.1, seed: 72 }
  ];
  for (const g of ridges) {
    for (let dy = -g.ry - 6; dy <= g.ry + 6; dy++) for (let dx = -g.rx - 6; dx <= g.rx + 6; dx++) {
      const rx = dx * Math.cos(g.ang) - dy * Math.sin(g.ang), ry = dx * Math.sin(g.ang) + dy * Math.cos(g.ang);
      const warp = (fbmNoise(g.cx + dx, g.cy + dy, 9, g.seed) - 0.5) * 0.45;
      const dist = (rx * rx) / (g.rx * g.rx) + (ry * ry) / (g.ry * g.ry) + warp;
      const wx = wrapCoord(g.cx + dx), wy = wrapCoord(g.cy + dy);
      if (Math.abs(wy - (71 + Math.sin(wx * 0.25) * 1.4)) <= 1) continue;
      if (dist <= 0.88) surf[wy][wx] = 'MOUNT';
      else if (dist <= 1.25) {
        const h = hash2D(wx, wy, 55);
        surf[wy][wx] = h < 0.09 ? 'ORE_1' : (h < 0.22 ? 'ROCK' : 'GRASS');
      }
    }
  }

  // 4. Главная Река + озёра в рощах
  for (let y = 0; y < SIZE; y++) {
    const rx = Math.floor(64 + (fbmNoise(0, y, 28, 33) - 0.5) * 26);
    for (let k = -2; k < 8; k++) {
      const wx = wrapCoord(rx + k);
      if (k >= 0 && k < 6) surf[y][wx] = 'WATER';
      else if (surf[y][wx] === 'TREE' || surf[y][wx] === 'PINE') surf[y][wx] = 'GRASS';
    }
  }
  for (const [lx, ly, r] of [[124, 58, 6], [116, 144, 6], [24, 62, 5], [156, 134, 4]]) {
    for (let dy = -r - 1; dy <= r + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) {
      const d = Math.hypot(dx, dy) + (fbmNoise(lx + dx, ly + dy, 6, 81) - 0.5) * 2;
      const wx = wrapCoord(lx + dx), wy = wrapCoord(ly + dy);
      if (d <= r) surf[wy][wx] = 'WATER';
      else if (d <= r + 1.5 && surf[wy][wx] !== 'MOUNT') surf[wy][wx] = 'GRASS';
    }
  }

  // 5. Долина у ворот, Столица 38x38 и 4 грота шахт
  for (let y = 79; y <= 120; y++) for (let x = 79; x <= 136; x++) if (surf[y][x] === 'MOUNT') surf[y][x] = 'GRASS';
  buildCapital(surf);

  const mineSpots = [[30, 165], [126, 85], [168, 162], [54, 34]];
  mineSpots.forEach(([sx, sy]) => carveMineGrotto(surf, sx, sy));
  const mines = mineSpots.map(([sx, sy]) => [sx, wrapCoord(sy - 1)]);
  const d1 = [[55, 55], [145, 65], [65, 145], [140, 150]];
  levels = [surf, buildMineLayer(1, mines, d1), buildMineLayer(2, d1, [])];
}
