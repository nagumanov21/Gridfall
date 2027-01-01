const HOLD_MS = 220;
const COMBOS = {
  '1-2-1': { name: 'Соколиный взор (25x25)', en: 8, type: 'mag',  run: toggleView },
  '1-1-2': { name: 'Открыть инвентарь',      en: 0, type: 'util', run: openInventory }
};

let activeHold = null;

function dirStrike(dx, dy) {
  resetCombo();
  player.dir = { dx, dy };
  const d = getDerivedStats(hero);
  const cost = 4;
  if (hero.en < cost) { logMsg(`Не хватает энергии (${cost} EN) для удара!`, '#ef4444', false); return; }

  onHeroAction(hero, 'skill');
  onHeroAction(hero, 'phys_hit');
  hero.en = Math.max(0, +(hero.en - cost).toFixed(2));

  const grid = getActiveGrid(), fx = wrapCoord(player.x + dx), fy = wrapCoord(player.y + dy);
  const front = grid[fy][fx];
  const isCrit = Math.random() * 100 < d.critChance;
  const baseDmg = d.physDamage * (isCrit ? d.critMult : 1);
  if (isCrit) onHeroAction(hero, 'crit');
  const critTxt = isCrit ? ' [КРИТ!]' : '';

  if (front === 'DUMMY') {
    logMsg(`Удар по манекену: ${Math.round(baseDmg)} физ. урона${critTxt}`, '#fbbf24');
    updateHud(); draw(); return;
  }

  const maxHp = getTileMaxHp(front, fx, fy);
  if (maxHp <= 0 || maxHp === Infinity) {
    const why = isInCapital(fx, fy) ? ' (охраняется законом Столицы)' : ' — неразрушимо';
    logMsg(`Удар по [${TILES[front].name}]${why}${critTxt}`, '#94b0c2');
    updateHud(); draw(); return;
  }

  const tool = hero.equip.weapon?.tool || null;
  const mult = getToolBlockMult(front, tool);
  const dmg = Math.max(1, Math.round(baseDmg * mult));
  const hpKey = `${depth}:${player.floor}:${fx},${fy}`;
  const curHp = (tileHp[hpKey] ?? maxHp) - dmg;

  if (curHp <= 0) {
    delete tileHp[hpKey];
    grid[fy][fx] = depth > 0 ? 'M_FLOOR' : (isInCapital(fx, fy) ? 'ROAD' : 'GRASS');
    logMsg(`Разрушено: [${TILES[front].name}]!${critTxt}`, '#4ade80');
  } else {
    tileHp[hpKey] = curHp;
    logMsg(`Удар по [${TILES[front].name}]: -${dmg} HP (${curHp}/${maxHp})${critTxt}`, '#f97316');
  }
  updateHud(); draw();
}

function resetCombo(manual = false) {
  clearTimeout(comboTimer); clearInterval(comboAnim);
  if (manual && combo.length > 0) logMsg('Комбинация отменена', '#888');
  combo = []; document.getElementById('combo-text').textContent = 'Связка: —'; document.getElementById('combo-fill').style.width = '0%';
}

function executeCombo(seq, len) {
  const sk = COMBOS[seq], cost = sk.en || 0;
  if (hero.en < cost) { logMsg(`Не хватает энергии (${cost} EN)!`, '#ef4444'); resetCombo(); return; }
  onHeroAction(hero, 'skill'); hero.en = Math.max(0, +(hero.en - cost).toFixed(2));
  if (sk.type === 'phys') onHeroAction(hero, 'phys_hit');
  if (sk.type === 'mag') onHeroAction(hero, 'mag_cast');
  if (len >= 4) onHeroAction(hero, 'combo', { runes: len });
  logMsg(`Успех: ${sk.name}`, '#4ade80'); sk.run(); resetCombo(); updateHud();
}

function runeDown(btnId) {
  if (activeHold && activeHold.btn === btnId) return;
  clearTimeout(activeHold?.timer);
  const state = { btn: btnId, fired: false, used: false, timer: null };
  state.timer = setTimeout(() => { state.fired = true; if (!state.used) pushRune(`${btnId}+`); }, HOLD_MS);
  activeHold = state;
}

function runeUp(btnId) {
  if (!activeHold || activeHold.btn !== btnId) return;
  clearTimeout(activeHold.timer);
  const wasFired = activeHold.fired, wasUsed = activeHold.used;
  activeHold = null;
  if (!wasFired && !wasUsed) pushRune(String(btnId));
}

function pushRune(token) {
  if (uiMode === 'INV') {
    if (token === '1') useOrEquipSelected();
    if (token === '2') closeInventoryOrBag();
    if (token === '3') dropSelected();
    return;
  }
  if (uiMode === 'BAG') { if (token === '1') takeFromBag(); if (token === '2') closeInventoryOrBag(); return; }
  if (uiMode === 'LOOK') { if (token === '2') toggleLookMode(); return; }

  const grid = getActiveGrid(), here = grid[player.y][player.x];
  const fx = wrapCoord(player.x + player.dir.dx), fy = wrapCoord(player.y + player.dir.dy), front = grid[fy][fx];

  if (token === '3' && combo.length === 0) {
    const underKey = `${depth}:${player.x},${player.y}`, frontKey = `${depth}:${fx},${fy}`;
    if (worldLoot[underKey]?.length) { openGroundBag(underKey); return; }
    if (worldLoot[frontKey]?.length) { openGroundBag(frontKey); return; }
    if (here === 'FL_UP' || here === 'FL_DN') {
      const goingUp = (here === 'FL_UP');
      player.floor += goingUp ? 1 : -1;
      const prefer = goingUp ? 'FL_DN' : 'FL_UP';
      const targetGrid = getActiveGrid();
      if (targetGrid[player.y][player.x] !== prefer) {
        let found = false;
        for (let r = 1; r <= 3 && !found; r++) {
          for (let dy = -r; dy <= r && !found; dy++) {
            for (let dx = -r; dx <= r && !found; dx++) {
              const tx = player.x + dx, ty = player.y + dy;
              if (targetGrid[ty]?.[tx] === prefer) { player.x = tx; player.y = ty; found = true; }
            }
          }
        }
      }
      viewSize = 10; logMsg(`Вы перешли на ${player.floor + 1}-й этаж.`, '#fbbf24'); updateHud(); draw(); return;
    }
    if (here === 'MINE' || here === 'ST_DN' || here === 'ST_UP') { depth += (here === 'ST_UP') ? -1 : 1; viewSize = 10; logMsg(depth === 0 ? 'Вы поднялись на поверхность.' : `Шахта: Ярус ${depth}`, '#fb923c'); updateHud(); draw(); return; }
    if (interactWithTile(front, fx, fy)) return;
    logMsg('Здесь не с чем взаимодействовать.', '#777', false); return;
  }
  if (token === '2' && combo.length === 0) { toggleLookMode(); return; }

  combo.push(token); const seq = combo.join('-');
  const keys = Object.keys(COMBOS), hasLonger = keys.some(k => k.startsWith(seq + '-'));
  if (!keys.some(k => k === seq || k.startsWith(seq + '-'))) { logMsg(`Провал! Неверная связка (${seq})`, '#ef4444'); resetCombo(); return; }
  if (COMBOS[seq] && !hasLonger) { executeCombo(seq, combo.length); return; }

  document.getElementById('combo-text').textContent = COMBOS[seq] ? `Готово: ${COMBOS[seq].name} [дожать?]` : `Связка: ${seq}`;
  clearTimeout(comboTimer); clearInterval(comboAnim);
  const wait = COMBOS[seq] ? 300 : COMBO_TIME; let left = wait;
  document.getElementById('combo-fill').style.width = '100%';
  comboAnim = setInterval(() => { left -= 40; document.getElementById('combo-fill').style.width = `${Math.max(0, (left / wait) * 100)}%`; }, 40);
  comboTimer = setTimeout(() => { if (COMBOS[seq]) executeCombo(seq, combo.length); else { logMsg(`Провал! Время вышло (${seq})`, '#ef4444'); resetCombo(); } }, wait);
}
