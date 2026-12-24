// C:\Gridfall\actions.js
let uiMode = 'WORLD'; // 'WORLD' | 'INV' | 'LOOK'
let holdBtn1 = false;
let invIdx = 0;
let lookPos = { x: 0, y: 0 };
let worldLoot = {}; // ключ "depth:x,y" -> массив предметов на земле

function setHold1(state) {
  holdBtn1 = state;
}

function dirStrike(dx, dy) {
  resetCombo();
  player.dir = { dx, dy };
  const d = getDerivedStats(hero);
  const cost = 4;
  if (hero.en < cost) { logMsg(`Не хватает энергии (${cost} EN) для удара!`, '#ef4444', false); return; }

  onHeroAction(hero, 'skill');
  onHeroAction(hero, 'phys_hit');
  hero.en = Math.max(0, +(hero.en - cost).toFixed(2));

  const fx = wrapCoord(player.x + dx), fy = wrapCoord(player.y + dy);
  const front = getActiveGrid()[fy][fx];
  const isCrit = Math.random() * 100 < d.critChance;
  const dmg = Math.round(d.physDamage * (isCrit ? d.critMult : 1));
  if (isCrit) onHeroAction(hero, 'crit');

  const critTxt = isCrit ? ' [КРИТ!]' : '';
  if (front === 'DUMMY') logMsg(`Удар по манекену: ${dmg} физ. урона${critTxt}`, '#fbbf24');
  else logMsg(`Удар (${dx},${dy}) по [${TILES[front].name}]: мощь ${dmg}${critTxt}`, '#f97316');
  updateHud(); draw();
}

function pickupLoot() {
  resetCombo();
  const key = `${depth}:${player.x},${player.y}`;
  const pile = worldLoot[key];
  if (!pile || pile.length === 0) { logMsg('Здесь нечего подобрать.', '#888', false); return; }
  const item = pile.shift();
  if (pile.length === 0) delete worldLoot[key];
  const existing = hero.bag.find(b => b.name === item.name && !b.equipType);
  if (existing) existing.count = (existing.count || 1) + (item.count || 1);
  else hero.bag.push(item);
  logMsg(`Подобрано: ${item.name} (${item.weight || 0} кг)`, '#4ade80');
  updateHud();
}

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
  if (loot && loot.length) html += `<div class="stat-row" style="color:#4ade80"><span>На земле</span><b>${loot.map(i => i.name).join(', ')}</b></div>`;
  if (lookPos.x === player.x && lookPos.y === player.y) {
    html += `<div class="stat-row" style="color:#00f0ff"><span>Существо</span><b>${hero.fullName} (Вы)</b></div>`;
  }
  panel.innerHTML = html;
}

function getAllInvItems() {
  return [
    { ...hero.equip.weapon, slotTag: '[ОРУЖИЕ]' },
    { ...hero.equip.armor, slotTag: '[БРОНЯ]' },
    ...hero.bag.map(b => ({ ...b, slotTag: b.count > 1 ? `x${b.count}` : '' }))
  ];
}

function openInventory() {
  uiMode = 'INV';
  invIdx = 0;
  logMsg('Инвентарь открыт: стрелки — выбор, [1] — осмотр, [2] — выход.', '#fbbf24');
  renderInventory();
}

function moveInvCursor(delta) {
  const list = getAllInvItems();
  if (list.length === 0) return;
  invIdx = (invIdx + delta + list.length) % list.length;
  renderInventory();
}

function renderInventory(showDetail = false) {
  const list = getAllInvItems();
  const cur = list[invIdx] || { name: 'Пусто', weight: 0 };
  document.getElementById('coords').textContent = `ИНВЕНТАРЬ [${invIdx + 1}/${list.length}]`;

  let html = `<div class="hud-sec">ИНВЕНТАРЬ [1-осмотр | 2-выход]</div>`;
  list.forEach((it, idx) => {
    const sel = idx === invIdx;
    html += `<div class="stat-row" style="${sel ? 'background:#5d275d;color:#ffcd75;padding:3px 4px;' : ''}">` +
            `<span>${sel ? '► ' : ''}${it.name} <small style="color:#73eff7">${it.slotTag || ''}</small></span>` +
            `<span>${(it.weight || 0) * (it.count || 1)} кг</span></div>`;
  });
  document.getElementById('hud-stats').innerHTML = html;

  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#ffcd75'; ctx.lineWidth = 4; ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffcd75'; ctx.font = 'bold 26px "FusionPixel", monospace';
  ctx.fillText(cur.name, canvas.width / 2, 85);
  ctx.fillStyle = '#73eff7'; ctx.font = '18px "FusionPixel", monospace';
  ctx.fillText(cur.slotTag || 'ПРЕДМЕТ РЮКЗАКА', canvas.width / 2, 125);
  ctx.fillStyle = '#f4f4f4'; ctx.font = '18px "FusionPixel", monospace';
  ctx.fillText(`Вес: ${cur.weight || 0} кг`, canvas.width / 2, 185);
  if (cur.dmg !== undefined) ctx.fillText(`Урон оружия: +${cur.dmg}`, canvas.width / 2, 225);
  if (cur.physDef !== undefined) ctx.fillText(`Защ Ф/М/П/О: ${cur.physDef}/${cur.magDef}/${cur.rotDef}/${cur.fireDef}`, canvas.width / 2, 225);
  if (showDetail) {
    ctx.fillStyle = '#a7f070'; ctx.font = '16px "FusionPixel", monospace';
    ctx.fillText(cur.desc || 'Базовый предмет снаряжения.', canvas.width / 2, 290);
  }
}
