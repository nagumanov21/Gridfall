let lookPos = { x: 0, y: 0 };

function toggleLookMode() {
  if (uiMode === 'LOOK') {
    uiMode = 'WORLD';
    logMsg('Режим осмотра выключен.', '#888');
    updateHud(); draw(); return;
  }
  uiMode = 'LOOK';
  lookPos = { x: player.x, y: player.y };
  logMsg('Режим осмотра: двигайте курсор стрелками, [2] — выход.', '#00f0ff');
  renderLookInfo(); draw();
}

function moveLookCursor(dx, dy) {
  const half = Math.floor((viewSize - 1) / 2);
  const nx = wrapCoord(lookPos.x + dx), ny = wrapCoord(lookPos.y + dy);
  const rx = ((nx - player.x + SIZE + 100) % SIZE) - 100;
  const ry = ((ny - player.y + SIZE + 100) % SIZE) - 100;
  if (Math.abs(rx) > half || Math.abs(ry) > half) return;
  lookPos = { x: nx, y: ny };
  renderLookInfo(); draw();
}

function renderLookInfo() {
  const rx = ((lookPos.x - player.x + SIZE + 100) % SIZE) - 100;
  const ry = ((lookPos.y - player.y + SIZE + 100) % SIZE) - 100;
  const vis = hasLineOfSight(rx, ry);
  const panel = document.getElementById('hud-stats');
  document.getElementById('coords').textContent = `ОСМОТР: ${lookPos.x},${lookPos.y}`;
  if (!vis) {
    panel.innerHTML = `<div class="hud-sec">ОСМОТР: НЕИЗВЕСТНО</div><div class="stat-row"><span>Скрыто из поля зрения</span></div>`;
    return;
  }
  const tileKey = getActiveGrid()[lookPos.y][lookPos.x];
  const tile = TILES[tileKey];
  const loot = worldLoot[`${depth}:${lookPos.x},${lookPos.y}`];
  const sign = depth === 0 ? houseSigns[`${lookPos.x},${lookPos.y}`] : null;
  let html = `<div class="hud-sec">ОСМОТР ОБЪЕКТА [2 - выход]</div>`;
  html += `<div class="stat-row"><span>Объект</span><b style="color:${tile.col}">${tile.name}</b></div>`;
  html += `<div class="stat-row"><span>Координаты</span><span>${lookPos.x}, ${lookPos.y}</span></div>`;
  html += `<div class="stat-row"><span>Проходимость</span><span>${tile.pass ? 'Свободно' : 'Блок'}</span></div>`;
  if (sign) html += `<div class="stat-row" style="color:#fbbf24"><span>Дом #${sign.id} (${sign.tier})</span><b>${sign.owned ? 'Куплен' : sign.price + ' зол.'}</b></div>`;
  if (loot && loot.length) html += `<div class="stat-row" style="color:#4ade80"><span>Сумка на земле</span><b>${loot.length} предм.</b></div>`;
  if (lookPos.x === player.x && lookPos.y === player.y) {
    html += `<div class="stat-row" style="color:#00f0ff"><span>Существо</span><b>${hero.fullName} (Вы)</b></div>`;
  }
  panel.innerHTML = html;
}
