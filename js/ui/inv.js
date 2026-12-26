let invIdx = 0;
let bagIdx = 0;
let bagCoordKey = null;
let worldLoot = {}; // ключ "depth:x,y" -> массив предметов на земле

function setHudInvMode(active) {
  const hud = document.querySelector('.hud');
  if (!hud) return;
  if (active) hud.classList.add('inv-mode');
  else hud.classList.remove('inv-mode');
}

function openGroundBag(key) {
  const pile = worldLoot[key];
  if (!pile || pile.length === 0) return false;
  resetCombo();
  bagCoordKey = key;
  bagIdx = 0;
  uiMode = 'BAG';
  setHudInvMode(true);
  logMsg('Открыта сумка с предметами.', '#ffcd75');
  renderBag();
  return true;
}

function takeFromBag() {
  if (!bagCoordKey || !worldLoot[bagCoordKey]) return;
  const pile = worldLoot[bagCoordKey];
  if (pile.length === 0) return;

  const item = pile.splice(bagIdx, 1)[0];
  const existing = hero.bag.find(b => b.name === item.name && !b.equipType && b.dmg === undefined && b.physDef === undefined);
  if (existing) existing.count = (existing.count || 1) + (item.count || 1);
  else hero.bag.push(item);

  logMsg(`Забрано в рюкзак: ${item.name}`, '#4ade80');

  if (pile.length === 0) {
    delete worldLoot[bagCoordKey];
    bagCoordKey = null;
    uiMode = 'WORLD';
    setHudInvMode(false);
    updateHud();
    draw();
    return;
  }
  bagIdx = Math.min(bagIdx, pile.length - 1);
  renderBag();
}

function getAllInvItems() {
  const list = [];
  if (hero.equip.weapon) list.push({ item: hero.equip.weapon, source: 'weapon', equipped: true });
  if (hero.equip.armor)  list.push({ item: hero.equip.armor,  source: 'armor',  equipped: true });
  hero.bag.forEach((b, idx) => {
    list.push({ item: b, source: 'bag', bagIndex: idx, equipped: false });
  });
  return list;
}
function openInventory() {
  uiMode = 'INV';
  invIdx = 0;
  setHudInvMode(true);
  logMsg('Инвентарь открыт.', '#fbbf24');
  renderInventory();
}

function closeInventoryOrBag() {
  uiMode = 'WORLD';
  bagCoordKey = null;
  setHudInvMode(false);
  logMsg('Закрыто.', '#888');
  updateHud();
  draw();
}

function moveGridCursor(dx, dy, len, currentIdx) {
  if (len <= 0) return 0;
  const cols = 3;
  let next = currentIdx;
  if (dx !== 0) next += dx;
  if (dy !== 0) next += dy * cols;
  if (next < 0) next = (len + (next % len)) % len;
  if (next >= len) next = next % len;
  return next;
}

function moveInvCursor(dx, dy) {
  const list = getAllInvItems();
  invIdx = moveGridCursor(dx, dy, list.length, invIdx);
  renderInventory();
}

function moveBagCursor(dx, dy) {
  const pile = worldLoot[bagCoordKey] || [];
  bagIdx = moveGridCursor(dx, dy, pile.length, bagIdx);
  renderBag();
}

function useOrEquipSelected() {
  const list = getAllInvItems();
  const entry = list[invIdx];
  if (!entry) return;
  const it = entry.item;

  if (entry.equipped) {
    if (entry.source === 'weapon') {
      if (it.name === 'Кулаки') { logMsg('Кулаки нельзя снять.', '#888', false); return; }
      hero.bag.push(it);
      hero.equip.weapon = { name: 'Кулаки', dmg: 2, weight: 0, accBonus: 0, tool: null, desc: 'Голые руки.' };
      logMsg(`Снято оружие: ${it.name}`, '#73eff7');
    } else if (entry.source === 'armor') {
      hero.bag.push(it);
      hero.equip.armor = null;
      logMsg(`Снята броня: ${it.name}`, '#73eff7');
    }
    invIdx = Math.min(invIdx, getAllInvItems().length - 1);
    renderInventory();
    return;
  }

  const isWeapon = it.dmg !== undefined || it.equipType === 'weapon';
  const isArmor  = it.physDef !== undefined || it.equipType === 'armor';

  if (isWeapon) {
    const old = hero.equip.weapon;
    hero.bag.splice(entry.bagIndex, 1);
    if (old && old.name !== 'Кулаки') hero.bag.push(old);
    hero.equip.weapon = it;
    logMsg(`Экипировано оружие: ${it.name}`, '#4ade80');
  } else if (isArmor) {
    const old = hero.equip.armor;
    hero.bag.splice(entry.bagIndex, 1);
    if (old) hero.bag.push(old);
    hero.equip.armor = it;
    logMsg(`Надета броня: ${it.name}`, '#4ade80');
  } else if (it.healHp || it.healEn || it.onUse) {
    const d = getDerivedStats(hero);
    if (it.healHp) hero.hp = Math.min(d.maxHp, hero.hp + it.healHp);
    if (it.healEn) hero.en = Math.min(d.maxEn, hero.en + it.healEn);
    if (typeof it.onUse === 'function') it.onUse(hero);
    if ((it.count || 1) > 1) it.count--;
    else hero.bag.splice(entry.bagIndex, 1);
    logMsg(`Использовано: ${it.name}`, '#a7f070');
  } else {
    logMsg(`Предмет [${it.name}] нельзя надеть или использовать.`, '#94b0c2', false);
  }

  invIdx = Math.max(0, Math.min(invIdx, getAllInvItems().length - 1));
  renderInventory();
}
function dropSelected() {
  const list = getAllInvItems();
  const entry = list[invIdx];
  if (!entry) return;
  const it = entry.item;

  if (entry.equipped && entry.source === 'weapon' && it.name === 'Кулаки') {
    logMsg('Нельзя выбросить кулаки!', '#ef4444', false);
    return;
  }

  let droppedItem;
  if (entry.equipped) {
    droppedItem = { ...it };
    if (entry.source === 'weapon') {
      hero.equip.weapon = { name: 'Кулаки', dmg: 2, weight: 0, accBonus: 0, tool: null, desc: 'Голые руки.' };
    } else if (entry.source === 'armor') {
      hero.equip.armor = null;
    }
  } else {
    if ((it.count || 1) > 1) {
      it.count--;
      droppedItem = { ...it, count: 1 };
    } else {
      droppedItem = hero.bag.splice(entry.bagIndex, 1)[0];
    }
  }

  const key = `${depth}:${player.x},${player.y}`;
  if (!worldLoot[key]) worldLoot[key] = [];
  worldLoot[key].push(droppedItem);

  logMsg(`Выброшено под ноги: ${droppedItem.name}`, '#ef7d57');
  invIdx = Math.max(0, Math.min(invIdx, getAllInvItems().length - 1));
  renderInventory();
}

function renderItemInspectPanel(it, title, hintLeft, hintRight) {
  let statsLine = `Вес: ${it.weight || 0} кг`;
  if (it.dmg !== undefined) statsLine += ` | Урон: +${it.dmg}`;
  if (it.physDef !== undefined) statsLine += ` | Защ Ф/М/П/О: ${it.physDef}/${it.magDef}/${it.rotDef}/${it.fireDef}`;
  if (it.healHp) statsLine += ` | +${it.healHp} HP`;
  if (it.healEn) statsLine += ` | +${it.healEn} EN`;

  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#41a6f6'; ctx.lineWidth = 4; ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcd75'; ctx.font = 'bold 28px "FusionPixel", monospace';
  ctx.fillText(it.name, canvas.width / 2, 110);
  ctx.fillStyle = '#73eff7'; ctx.font = '18px "FusionPixel", monospace';
  ctx.fillText(title, canvas.width / 2, 155);
  ctx.fillStyle = '#f4f4f4'; ctx.font = '18px "FusionPixel", monospace';
  ctx.fillText(statsLine, canvas.width / 2, 220);
  ctx.fillStyle = '#a7f070'; ctx.font = '16px "FusionPixel", monospace';
  ctx.fillText(it.desc || 'Обычный предмет.', canvas.width / 2, 280);

  return `
    <div class="inv-inspect-box">
      <div style="color:#ffcd75;font-weight:bold;font-size:11px;">${it.name}</div>
      <div style="color:#73eff7;margin-top:2px;">${statsLine}</div>
      <div style="color:#a7f070;margin-top:3px;">${it.desc || 'Обычный предмет.'}</div>
      <div class="inv-controls-hint">
        <span>${hintLeft}</span>
        <span>${hintRight}</span>
      </div>
    </div>
  `;
}

function renderInventory() {
  const list = getAllInvItems();
  const d = getDerivedStats(hero);
  document.getElementById('coords').textContent = `ИНВЕНТАРЬ | ВЕС: ${d.weight}/${d.maxWeight} кг`;

  let html = `<div class="hud-sec" style="margin-top:0;border:none;">ИНВЕНТАРЬ (${list.length})</div>`;
  html += `<div class="inv-grid">`;

  list.forEach((entry, idx) => {
    const isTarget = idx === invIdx;
    const frameSrc = isTarget ? 'icons/ui/target.png' : (entry.equipped ? 'icons/ui/equipped.png' : 'icons/ui/slot.png');
    const iconHtml = entry.item.icon ? `<img class="slot-item-icon" src="${entry.item.icon}" alt="">` : `<span class="slot-fallback">${entry.item.name[0]}</span>`;
    const countHtml = (entry.item.count && entry.item.count > 1) ? `<span class="slot-count">x${entry.item.count}</span>` : '';

    html += `<div class="inv-slot" onclick="invIdx=${idx};renderInventory();">${iconHtml}${countHtml}<img class="slot-frame" src="${frameSrc}" alt=""></div>`;
  });
  html += `</div>`;

  const current = list[invIdx]?.item || { name: 'Пусто', weight: 0, desc: 'Рюкзак пуст.' };
  const actionLabel = list[invIdx]?.equipped ? '[1] Снять' : '[1] Надеть/Исп.';
  html += renderItemInspectPanel(current, 'ОСМОТР ПРЕДМЕТА', `${actionLabel} | [3] Выбросить`, '[2] Закрыть');
  document.getElementById('hud-stats').innerHTML = html;
}

function renderBag() {
  const pile = worldLoot[bagCoordKey] || [];
  document.getElementById('coords').textContent = `СУМКА НА ПОЛУ [${pile.length}]`;

  let html = `<div class="hud-sec" style="margin-top:0;border:none;color:#ffcd75;">СУМКА (${pile.length})</div>`;
  html += `<div class="inv-grid">`;

  pile.forEach((it, idx) => {
    const isTarget = idx === bagIdx;
    const frameSrc = isTarget ? 'icons/ui/target.png' : 'icons/ui/slot.png';
    const iconHtml = it.icon ? `<img class="slot-item-icon" src="${it.icon}" alt="">` : `<span class="slot-fallback">${it.name[0]}</span>`;
    const countHtml = (it.count && it.count > 1) ? `<span class="slot-count">x${it.count}</span>` : '';

    html += `<div class="inv-slot" onclick="bagIdx=${idx};renderBag();">${iconHtml}${countHtml}<img class="slot-frame" src="${frameSrc}" alt=""></div>`;
  });
  html += `</div>`;

  const current = pile[bagIdx] || { name: 'Пусто', weight: 0, desc: 'В сумке пусто.' };
  html += renderItemInspectPanel(current, 'ОСМОТР В СУМКЕ', '[1] Забрать', '[2] Закрыть');
  document.getElementById('hud-stats').innerHTML = html;
}
