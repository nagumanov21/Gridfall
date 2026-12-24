// C:\Gridfall\map.js
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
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
function fillBox(grid, roomMap, id, x, y, w, h) {
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
    const edge = (dx === 0 || dy === 0 || dx === w - 1 || dy === h - 1);
    grid[y + dy][x + dx] = edge ? 'H_WALL' : 'I_FLOOR';
    if (!edge) roomMap[y + dy][x + dx] = id;
  }
}

function buildGuildHouse(surf, id, x, y, w, h, side, npc) {
  fillBox(surf, rooms, id, x, y, w, h);
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  if (side === 'S') { surf[y + h - 1][cx] = 'DOOR'; surf[y + 1][cx] = npc; }
  if (side === 'N') { surf[y][cx] = 'DOOR';         surf[y + h - 2][cx] = npc; }
  if (side === 'W') { surf[cy][x] = 'DOOR';         surf[cy][x + w - 2] = npc; }
  if (side === 'E') { surf[cy][x + w - 1] = 'DOOR'; surf[cy][x + 1] = npc; }
  if (npc === 'SMITH' || npc === 'TAILOR') surf[y + 1][x + 1] = 'ANVIL';
  if (npc === 'LIB') { surf[y + 1][x + 1] = 'SHELF'; surf[y + 1][x + w - 2] = 'SHELF'; }
  if (npc === 'TAVERN') { surf[y + 1][x + 1] = 'TABLE'; surf[y + h - 2][x + w - 2] = 'TABLE'; }
  if (npc === 'DOJO') { surf[y + 2][x + 2] = 'DUMMY'; surf[y + 2][x + w - 3] = 'RUG'; }
  if (npc === 'MARKET' || npc === 'GUILD' || npc === 'LABOR') surf[y + 1][x + w - 2] = 'CHEST';
}

function buildCompoundHouse(surf, id, rects, doorInfo, tier, price, doors) {
  const cells = new Set();
  for (const [rx, ry, rw, rh] of rects) {
    for (let dy = 0; dy < rh; dy++) for (let dx = 0; dx < rw; dx++) {
      cells.add(`${rx + dx},${ry + dy}`);
    }
  }
  let minX = 999, minY = 999, maxX = 0, maxY = 0;
  for (const key of cells) {
    const [x, y] = key.split(',').map(Number);
    const isEdge = !cells.has(`${x - 1},${y}`) || !cells.has(`${x + 1},${y}`) ||
                   !cells.has(`${x},${y - 1}`) || !cells.has(`${x},${y + 1}`);
    surf[y][x] = isEdge ? 'H_WALL' : 'I_FLOOR';
    if (!isEdge) {
      rooms[y][x] = id;
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
  }
  const [dx, dy, sx, sy] = doorInfo;
  doors.push({ id, tier, price, dx, dy, sx, sy });

  surf[minY][minX] = 'BED';
  surf[maxY][maxX] = 'CHEST';
  if (tier !== 'small') {
    surf[minY][maxX] = 'TABLE';
    const mx = Math.floor((minX + maxX) / 2), my = Math.floor((minY + maxY) / 2);
    if (rooms[my][mx] === id) surf[my][mx] = 'RUG';
    surf[maxY][minX] = 'FL_UP';

    const maxFl = (tier === 'medium') ? 1 : 3;
    for (let f = 0; f < maxFl; f++) {
      const flGrid = houseFloors[f];
      for (const key of cells) {
        const [x, y] = key.split(',').map(Number);
        const isEdge = !cells.has(`${x - 1},${y}`) || !cells.has(`${x + 1},${y}`) ||
                       !cells.has(`${x},${y - 1}`) || !cells.has(`${x},${y + 1}`);
        flGrid[y][x] = isEdge ? 'H_WALL' : 'I_FLOOR';
        if (!isEdge) roomsFloors[f][y][x] = id;
      }
      flGrid[maxY][minX] = (f === maxFl - 1) ? 'FL_DN' : 'FL_UP';
      if (f < maxFl - 1) flGrid[maxY][minX + 1] = 'FL_DN';
      flGrid[minY][maxX] = 'SHELF';
      if (f === maxFl - 1) {
        flGrid[minY][minX] = 'BED';
        flGrid[maxY][maxX] = 'CHEST';
      }
    }
  }
}

function buildCapital(surf) {
  for (let y = 81; y <= 118; y++) for (let x = 81; x <= 118; x++) {
    const gate = (x === 118 && (y === 99 || y === 100));
    surf[y][x] = ((x === 81 || x === 118 || y === 81 || y === 118) && !gate) ? 'WALL' : 'ROAD';
  }
  surf[98][117] = 'GUARD'; surf[101][117] = 'GUARD';
  const doors = []; let id = 10;

  // === СЕВЕРНЫЙ И СЕВЕРО-ЗАПАДНЫЙ СЕКТОР ===
  buildGuildHouse(surf, 1, 82, 82, 7, 5, 'S', 'SMITH');                                   // Кузница в СЗ углу
  buildCompoundHouse(surf, id++, [[88, 82, 8, 5]], [92, 86, 93, 86], 'medium', 320, doors); // Дом мастера (общая стена)
  buildCompoundHouse(surf, id++, [[97, 82, 7, 5]], [100, 86, 101, 86], 'medium', 340, doors);
  buildCompoundHouse(surf, id++, [[105, 82, 6, 6]], [105, 86, 105, 85], 'medium', 350, doors);
  buildGuildHouse(surf, 2, 112, 82, 6, 6, 'W', 'LIB');                                     // Библиотека в СВ углу

  // === ЦЕНТР СЗ И СВ (Г-образные усадьбы и Трактир на изгибе магистрали) ===
  buildGuildHouse(surf, 3, 82, 89, 6, 7, 'E', 'TAILOR');                                   // Швея у западной стены
  buildCompoundHouse(surf, id++, [[89, 89, 5, 5], [91, 93, 5, 3]], [89, 91, 89, 90], 'large', 780, doors); // Г-усадьба
  buildCompoundHouse(surf, id++, [[96, 88, 9, 5]], [100, 92, 101, 92], 'large', 850, doors);
  buildCompoundHouse(surf, id++, [[110, 89, 8, 8], [111, 96, 7, 2]], [110, 90, 110, 89], 'large', 950, doors); // Дворец у ворот

  // === СРЕДНИЙ ПОЯС (Ломаная магистраль 2 клетки, Додзё, Гильдия и Рынок) ===
  buildGuildHouse(surf, 4, 82, 97, 6, 7, 'E', 'DOJO');                                     // Додзё у западной стены
  buildGuildHouse(surf, 5, 89, 97, 7, 6, 'E', 'GUILD');                                    // Дом Гильдии в центре
  buildGuildHouse(surf, 6, 99, 97, 10, 6, 'S', 'TAVERN');                                  // Главный Трактир на изгибе!

  // === ЮЖНЫЙ ПОЯС И ТРУЩОБЫ У КРЕПОСТНОЙ СТЕНЫ ===
  buildGuildHouse(surf, 7, 82, 106, 8, 6, 'N', 'MARKET');                                  // Крытый Рынок
  buildCompoundHouse(surf, id++, [[91, 106, 5, 6]], [93, 106, 94, 106], 'medium', 310, doors);
  buildCompoundHouse(surf, id++, [[99, 105, 6, 5], [100, 109, 6, 3]], [102, 105, 103, 105], 'large', 760, doors);
  buildCompoundHouse(surf, id++, [[106, 105, 4, 4]], [107, 105, 108, 105], 'small', 95, doors);
  buildGuildHouse(surf, 8, 111, 103, 7, 5, 'W', 'LABOR');                                  // Биржа труда у ЮВ проспекта
  buildCompoundHouse(surf, id++, [[112, 108, 6, 5]], [112, 110, 112, 109], 'medium', 330, doors);

  // Пристроенные к южной крепостной стене хибары и угловые сараи бедняков
  buildCompoundHouse(surf, id++, [[82, 113, 4, 5]], [83, 113, 84, 113], 'small', 50, doors);
  buildCompoundHouse(surf, id++, [[86, 114, 5, 4]], [88, 114, 89, 114], 'small', 60, doors);
  buildCompoundHouse(surf, id++, [[90, 114, 5, 4]], [92, 114, 93, 114], 'small', 60, doors);
  buildCompoundHouse(surf, id++, [[96, 114, 5, 4]], [98, 114, 99, 114], 'small', 70, doors);
  buildCompoundHouse(surf, id++, [[100, 114, 6, 4]], [102, 114, 103, 114], 'small', 75, doors);
  buildCompoundHouse(surf, id++, [[107, 113, 5, 5]], [109, 113, 110, 113], 'small', 85, doors);
  buildCompoundHouse(surf, id++, [[113, 114, 5, 4]], [115, 114, 116, 114], 'small', 55, doors);

  for (const d of doors) {
    surf[d.dy][d.dx] = 'P_LOCKED'; surf[d.sy][d.sx] = 'SIGN';
    houseSigns[`${d.sx},${d.sy}`] = { id: d.id, tier: d.tier, price: d.price, doorX: d.dx, doorY: d.dy, owned: false };
  }
}



function initWorld() {
  const surf = Array.from({ length: SIZE }, () => Array(SIZE).fill('GRASS'));
  houseFloors = Array.from({ length: 3 }, () => Array.from({ length: SIZE }, () => Array(SIZE).fill('GRASS')));
  houseSigns = {}; portalSpawns = [];

  // 1. Природные перелески и луговые долины (без случайного «перца»)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const grove = fbmNoise(x, y, 16, 11);
    const detail = hash2D(x, y, 42);
    if (grove > 0.54 && detail < 0.48) surf[y][x] = fbmNoise(x, y, 24, 77) > 0.55 ? 'PINE' : 'TREE';
    else if (grove < 0.26 && detail < 0.04) surf[y][x] = 'ROCK';
  }

  // 2. Три глухие чащи (1 огромная + 2 средних) со скрытыми полянами и тайным озером
  for (const [fx, fy, rad, lake] of [[160, 96, 23, true], [34, 102, 15, false], [136, 166, 15, false]]) {
    for (let dy = -rad - 3; dy <= rad + 3; dy++) for (let dx = -rad - 3; dx <= rad + 3; dx++) {
      const d = Math.hypot(dx, dy) + (fbmNoise(fx + dx, fy + dy, 8, 91) - 0.5) * 6;
      const wx = wrapCoord(fx + dx), wy = wrapCoord(fy + dy);
      if (d <= 5) surf[wy][wx] = (lake && d <= 2.6) ? 'WATER' : 'GRASS';
      else if (d <= rad && hash2D(wx, wy, 19) < 0.88) surf[wy][wx] = 'PINE';
    }
  }

  // 3. Горные хребты с каменными предгорьями, рудой ♦ у подножия и «Расщелиной Смерти»
  const ridges = [
    { cx: 54,  cy: 24,  rx: 28, ry: 9,  ang: 0.15, seed: 12 }, // Северный хребет
    { cx: 148, cy: 32,  rx: 20, ry: 7,  ang: -0.35, seed: 24 }, // Северо-восточная гряда
    { cx: 170, cy: 152, rx: 16, ry: 8,  ang: 0.5,  seed: 36 }, // Юго-восточный кряж
    { cx: 30,  cy: 156, rx: 19, ry: 8,  ang: -0.25, seed: 48 }, // Юго-западный хребет
    { cx: 88,  cy: 63,  rx: 14, ry: 6,  ang: 0.1,  seed: 60 }, // Верхний массив Расщелины
    { cx: 87,  cy: 78,  rx: 13, ry: 5,  ang: -0.1, seed: 72 }  // Нижний массив Расщелины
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

  // 4. Живая Главная Река с открытыми берегами + озёра в рощах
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

  // 5. Чистая долина у ворот, Столица 38x38 и 4 скальных грота шахт Ω
  for (let y = 79; y <= 120; y++) for (let x = 79; x <= 136; x++) if (surf[y][x] === 'MOUNT') surf[y][x] = 'GRASS';
  buildCapital(surf);

  const mineSpots = [[30, 165], [126, 85], [168, 162], [54, 34]];
  mineSpots.forEach(([sx, sy]) => carveMineGrotto(surf, sx, sy));
  const mines = mineSpots.map(([sx, sy]) => [sx, wrapCoord(sy - 1)]);
  const d1 = [[55, 55], [145, 65], [65, 145], [140, 150]];
  levels = [surf, buildMineLayer(1, mines, d1), buildMineLayer(2, d1, [])];
}

function hasLineOfSight(rx, ry) {
  if (godMode) return true;
  const tx = wrapCoord(player.x + rx), ty = wrapCoord(player.y + ry), grid = getActiveGrid();
  if (depth === 0) {
    const rMap = player.floor === 0 ? rooms : roomsFloors[player.floor - 1];
    const tRoom = rMap[ty][tx], mRoom = rMap[player.y][player.x];
    if (player.floor > 0) return tRoom > 0 && tRoom === mRoom;
    if (levels[0][player.y][player.x] === 'DOOR' && Math.hypot(rx, ry) <= 6) return true;
    return !(tRoom > 0 && tRoom !== mRoom);
  }
  if (rx === 0 && ry === 0) return true;
  const steps = Math.max(Math.abs(rx), Math.abs(ry)) * 3;
  for (let i = 1; i < steps; i++) {
    const cx = wrapCoord(player.x + Math.round((rx * i) / steps));
    const cy = wrapCoord(player.y + Math.round((ry * i) / steps));
    if (cx === tx && cy === ty) break;
    if (TILES[grid[cy][cx]].block) return false;
  }
  return true;
}

function draw() {
  const half = Math.floor((viewSize - 1) / 2), tilePx = canvas.width / viewSize, grid = getActiveGrid();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.floor(tilePx * 0.68)}px "FusionPixel", monospace`;

  for (let vy = 0; vy < viewSize; vy++) for (let vx = 0; vx < viewSize; vx++) {
    const rx = vx - half, ry = vy - half, wx = wrapCoord(player.x + rx), wy = wrapCoord(player.y + ry);
    const key = grid[wy][wx], t = TILES[key], vis = hasLineOfSight(rx, ry);
    const px = vx * tilePx, py = vy * tilePx;

    if (!vis) {
      ctx.fillStyle = '#1a1c2c';
      ctx.fillRect(px, py, tilePx, tilePx);
    } else {
      // 1. Подложка пола под объектами/NPC
      if (FLOOR_UNDERLAY.has(key)) {
        const floorKey = INTERIOR_OBJECTS.has(key) ? 'I_FLOOR' : (depth > 0 ? 'M_FLOOR' : 'GRASS');
        if (Sprites[floorKey]) {
          ctx.drawImage(Sprites[floorKey], px, py, tilePx, tilePx);
        } else {
          ctx.fillStyle = TILES[floorKey].bg;
          ctx.fillRect(px, py, tilePx, tilePx);
        }
      }

      // 2. Спрайт тайла или запасной ASCII-символ
      if (Sprites[key]) {
        ctx.drawImage(Sprites[key], px, py, tilePx, tilePx);
      } else {
        if (!FLOOR_UNDERLAY.has(key)) {
          ctx.fillStyle = t.bg;
          ctx.fillRect(px, py, tilePx, tilePx);
        }
        ctx.fillStyle = t.col;
        ctx.fillText(t.ch, px + tilePx / 2, py + tilePx / 2 + 1);
      }

      // 3. Лут на земле
      if (worldLoot[`${depth}:${wx},${wy}`]?.length) {
        ctx.fillStyle = '#ffcd75';
        ctx.fillText('*', px + tilePx / 2, py + tilePx / 2 + 1);
      }
    }

    if (uiMode === 'LOOK' && lookPos.x === wx && lookPos.y === wy) {
      ctx.strokeStyle = '#ffcd75';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 2, py + 2, tilePx - 4, tilePx - 4);
    }
  }

  // 4. Герой в центре экрана
  const hx = half * tilePx, hy = half * tilePx;
  if (Sprites.HERO) {
    ctx.drawImage(Sprites.HERO, hx, hy, tilePx, tilePx);
  } else {
    ctx.fillStyle = (grid[player.y][player.x] === 'WATER') ? '#73eff7' : '#f4f4f4';
    ctx.fillText('@', hx + tilePx / 2, hy + tilePx / 2 + 1);
  }
}
