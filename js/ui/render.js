const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function isAdjacentToRoom(rMap, x, y, roomId) {
  if (!roomId) return false;
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) {
    if (rMap[wrapCoord(y + dy)]?.[wrapCoord(x + dx)] === roomId) return true;
  }
  return false;
}

function rayBlocked(grid, rx, ry, tx, ty) {
  const steps = Math.max(Math.abs(rx), Math.abs(ry)) * 3;
  for (let i = 1; i < steps; i++) {
    const cx = wrapCoord(player.x + Math.round((rx * i) / steps));
    const cy = wrapCoord(player.y + Math.round((ry * i) / steps));
    if (cx === tx && cy === ty) break;
    const bk = grid[cy][cx];
    if (['WALL', 'H_WALL', 'H_SIGN', 'P_LOCKED', 'MOUNT', 'M_SOFT', 'M_HARD'].includes(bk)) return true;
  }
  return false;
}

function hasLineOfSight(rx, ry) {
  if (godMode || viewSize === 25) return true;
  if (rx === 0 && ry === 0) return true;
  const tx = wrapCoord(player.x + rx), ty = wrapCoord(player.y + ry), grid = getActiveGrid();
  if (depth === 0) {
    const rMap = player.floor === 0 ? rooms : roomsFloors[player.floor - 1];
    const tRoom = rMap[ty][tx], mRoom = rMap[player.y][player.x];
    const tk = grid[ty][tx], mk = grid[player.y][player.x];
    const isWallOrDoor = ['H_WALL', 'H_SIGN', 'DOOR', 'P_LOCKED'].includes(tk);

    if (mk === 'DOOR') {
      if (tRoom > 0) return isAdjacentToRoom(rMap, player.x, player.y, tRoom) && !rayBlocked(grid, rx, ry, tx, ty);
      return !rayBlocked(grid, rx, ry, tx, ty);
    }
    if (mRoom > 0) {
      if (tRoom === mRoom) return true;
      return isWallOrDoor && isAdjacentToRoom(rMap, tx, ty, mRoom);
    }
    if (tRoom > 0) return false;
    return !rayBlocked(grid, rx, ry, tx, ty);
  }
  return !rayBlocked(grid, rx, ry, tx, ty);
}

function getRenderTileKey(grid, wx, wy) {
  if (depth === 0 && viewSize === 25 && isInCapital(wx, wy)) {
    for (let f = houseFloors.length - 1; f >= 0; f--) {
      const k = houseFloors[f]?.[wy]?.[wx];
      if (k && k !== 'EMPTY') return 'I_FLOOR';
    }
    const base = levels[0][wy][wx];
    if (rooms[wy][wx] > 0 || ['H_WALL', 'H_SIGN', 'DOOR', 'P_LOCKED'].includes(base)) return 'I_FLOOR';
  }
  return grid[wy][wx];
}

function getUnderlayKey(key, wx, wy) {
  if (depth > 0) return 'M_FLOOR';
  if (player.floor > 0) return 'I_FLOOR';
  if (isInCapital(wx, wy)) {
    if (['GUARD', 'DOJO', 'SIGN'].includes(key)) return 'ROAD';
    return 'I_FLOOR';
  }
  return INTERIOR_OBJECTS.has(key) ? 'I_FLOOR' : 'GRASS';
}

function draw() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const targetW = Math.round(rect.width * dpr);
  if (targetW > 0 && canvas.width !== targetW) {
    canvas.width = targetW;
    canvas.height = targetW;
  }

  const half = Math.floor((viewSize - 1) / 2);
  const tilePx = canvas.width / viewSize;
  const grid = getActiveGrid();
  const pulse = 0.14 + Math.sin(Date.now() / 220) * 0.06;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.floor(tilePx * 0.68)}px "FusionPixel", monospace`;

  for (let vy = 0; vy < viewSize; vy++) for (let vx = 0; vx < viewSize; vx++) {
    const rx = vx - half, ry = vy - half;
    const wx = wrapCoord(player.x + rx), wy = wrapCoord(player.y + ry);
    const key = getRenderTileKey(grid, wx, wy), t = TILES[key], vis = hasLineOfSight(rx, ry);
    const px = Math.floor(vx * tilePx), py = Math.floor(vy * tilePx);
    const sz = Math.ceil(tilePx);

    if (!vis || key === 'EMPTY') {
      ctx.fillStyle = '#1a1c2c';
      ctx.fillRect(px, py, sz, sz);
      continue;
    }

    if (FLOOR_UNDERLAY.has(key)) {
      const floorKey = getUnderlayKey(key, wx, wy);
      if (Sprites[floorKey]) ctx.drawImage(Sprites[floorKey], px, py, sz, sz);
      else { ctx.fillStyle = TILES[floorKey].bg; ctx.fillRect(px, py, sz, sz); }
    }

    if (Sprites[key]) {
      if (key === 'GRASS' || key === 'ROAD') {
        const hash = ((wx * 73856093) ^ (wy * 19349663)) & 3;
        ctx.save();
        ctx.translate(px + sz / 2, py + sz / 2);
        if (hash & 1) ctx.scale(-1, 1);
        if (hash & 2) ctx.scale(1, -1);
        ctx.drawImage(Sprites[key], -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
        ctx.fillStyle = key === 'GRASS' ? 'rgba(18, 22, 34, 0.45)' : 'rgba(18, 22, 34, 0.25)';
        ctx.fillRect(px, py, sz, sz);
      } else {
        ctx.drawImage(Sprites[key], px, py, sz, sz);
      }

      if (key === 'DOOR') {
        ctx.strokeStyle = 'rgba(255, 205, 117, 0.55)';
        ctx.lineWidth = Math.max(1, Math.floor(tilePx * 0.05));
        ctx.strokeRect(px + 1, py + 1, sz - 2, sz - 2);
      }
      if (key === 'FURNACE') {
        ctx.fillStyle = `rgba(255, 145, 45, ${pulse.toFixed(2)})`;
        ctx.fillRect(px, py, sz, sz);
      }
      if (key === 'H_SIGN' && Sprites.SIGN_MINI) {
        const pad = Math.floor(sz * 0.24);
        ctx.drawImage(Sprites.SIGN_MINI, px + pad, py + pad, sz - pad * 2, sz - pad * 2);
      }
    } else {
      if (!FLOOR_UNDERLAY.has(key)) { ctx.fillStyle = t.bg; ctx.fillRect(px, py, sz, sz); }
      ctx.fillStyle = t.col;
      ctx.fillText(t.ch, px + sz / 2, py + sz / 2 + 1);
    }

    if (worldLoot[`${depth}:${wx},${wy}`]?.length) {
      ctx.fillStyle = '#ffcd75';
      ctx.fillText('*', px + sz / 2, py + sz / 2 + 1);
    }

    if (uiMode === 'LOOK' && lookPos.x === wx && lookPos.y === wy) {
      ctx.strokeStyle = '#ffcd75';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 2, py + 2, sz - 4, sz - 4);
    }
  }

  const hx = Math.floor(half * tilePx), hy = Math.floor(half * tilePx), hsz = Math.ceil(tilePx);
  if (Sprites.HERO) ctx.drawImage(Sprites.HERO, hx, hy, hsz, hsz);
  else {
    ctx.fillStyle = (grid[player.y][player.x] === 'WATER') ? '#73eff7' : '#f4f4f4';
    ctx.fillText('@', hx + hsz / 2, hy + hsz / 2 + 1);
  }
}
