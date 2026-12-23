// C:\Gridfall\combat.js
const HOLD_MS = 220; // порог зажатия руны (мс)
const COMBOS = {
  '1-2-1': { name: 'Соколиный взор (25x25)', en: 8, type: 'mag',  run: toggleView },
  '1-1-2': { name: 'Открыть инвентарь',      en: 0, type: 'util', run: openInventory },
  '1+-3':  { name: 'Подбор лута',            en: 0, type: 'util', run: pickupLoot }
};

let lastMoveAt = 0, activeHold = null;

function renderHeroPanel() {
  if (typeof hero === 'undefined' || !hero || uiMode !== 'WORLD') return;
  const d = getDerivedStats(hero);
  document.getElementById('hud-name').textContent = hero.fullName;
  document.getElementById('hud-lvl').textContent = `Ур.${hero.lvl} (${d.xpPercent}%)`;
  document.getElementById('hp-fill').style.width = `${Math.max(0, Math.min(100, (hero.hp / d.maxHp) * 100))}%`;
  document.getElementById('hp-text').textContent = `HP: ${Math.ceil(hero.hp)} / ${d.maxHp}`;
  document.getElementById('en-fill').style.width = `${Math.max(0, Math.min(100, (hero.en / d.maxEn) * 100))}%`;
  document.getElementById('en-text').textContent = `EN: ${Math.floor(hero.en)} / ${d.maxEn} (+${d.regenEn}/с)`;
  document.getElementById('hud-wp').textContent = `Ор: ${hero.equip.weapon.name}`;
  document.getElementById('hud-ar').textContent = `Бр: ${hero.equip.armor.name}`;
  const wtEl = document.getElementById('hud-wt');
  wtEl.textContent = `Вес: ${d.weight}/${d.maxWeight} кг`;
  wtEl.style.color = d.overloaded ? '#ef4444' : '#e4e4e7';
  document.getElementById('hud-gold').textContent = `Зол: ${hero.gold}`;

  let html = `<div class="hud-sec">БОЙ И ЗАЩИТА</div>`;
  html += `<div class="stat-row"><span>Урон Физ/Маг</span><span style="color:#fbbf24">${d.physDamage}/${d.magDamage}</span></div>`;
  html += `<div class="stat-row"><span>Точн / Укл</span><span>${d.accuracy}% / ${d.evasion}%</span></div>`;
  html += `<div class="stat-row"><span>Крит / Шаг</span><span style="color:#a855f7">${d.critChance}% (x${d.critMult}) | ${d.moveCooldown}мс</span></div>`;
  html += `<div class="stat-row"><span>Защ Ф/М/П/О</span><span>${d.physDef}/${d.magDef}/${d.rotDef}/${d.fireDef}</span></div>`;
  html += `<div class="hud-sec">ХАРАКТЕРИСТИКИ</div>`;
  for (const k of STAT_KEYS) {
    const next = getNextStatXp(hero.statPlus[k]);
    const xpTxt = hero.statPlus[k] >= 15 ? 'MAX' : `${hero.statXp[k]}/${next}`;
    html += `<div class="stat-row"><span>${STAT_NAMES[k]} (+${hero.statPlus[k]})</span><span><b>${hero.stats[k]}</b> <small style="color:#a1a1aa">[${xpTxt}]</small></span></div>`;
  }
  html += `<div class="stat-row" style="color:#ef4444"><span>Хладнокровие</span><b>${hero.cold}/10</b></div>`;
  document.getElementById('hud-stats').innerHTML = html;
}

function updateHud() {
  if (uiMode === 'INV') return renderInventory();
  if (uiMode === 'LOOK') return renderLookInfo();
  const grid = getActiveGrid(), tile = TILES[grid[player.y][player.x]];
  const fl = player.floor > 0 ? ` (${player.floor + 1} ЭТАЖ)` : '';
  const loc = depth === 0 ? `${player.x},${player.y}${fl}` : `ШАХТА Ярус ${depth}`;
  document.getElementById('coords').textContent = `${loc} [${viewSize}x${viewSize}]`;
  const stat = document.getElementById('terrain-stat');
  stat.textContent = `Почва: ${tile.name}`;
  stat.style.color = (grid[player.y][player.x] === 'WATER') ? '#38bdf8' : '#22c55e';
  renderHeroPanel();
}
function toggleView() {
  if (depth > 0 || player.floor > 0) { logMsg('Сокол не может взлететь в помещении или под землёй!', '#ef4444'); return; }
  viewSize = (viewSize === 10) ? 25 : 10; updateHud();
  logMsg(`Соколиный взор: ${viewSize === 25 ? 'ВКЛ (25x25)' : 'ВЫКЛ (10x10)'}`, '#fbbf24'); draw();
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
    if (token === '1') renderInventory(true);
    if (token === '2') { uiMode = 'WORLD'; logMsg('Инвентарь закрыт.', '#888'); updateHud(); draw(); }
    return;
  }
  if (uiMode === 'LOOK') { if (token === '2') toggleLookMode(); return; }
  const grid = getActiveGrid(), here = grid[player.y][player.x];
  const fx = wrapCoord(player.x + player.dir.dx), fy = wrapCoord(player.y + player.dir.dy), front = grid[fy][fx];

  if (token === '3' && combo.length === 0) {
    if (here === 'FL_UP' || here === 'FL_DN') { player.floor += (here === 'FL_UP') ? 1 : -1; viewSize = 10; logMsg(`Вы перешли на ${player.floor + 1}-й этаж.`, '#fbbf24'); updateHud(); draw(); return; }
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

function move(dx, dy) {
  if (uiMode === 'INV') return moveInvCursor(dy !== 0 ? dy : dx);
  if (uiMode === 'LOOK') return moveLookCursor(dx, dy);
  if (activeHold && activeHold.btn === 1) { activeHold.used = true; return dirStrike(dx, dy, true); }
  if (combo.length === 1 && combo[0] === '1') return dirStrike(dx, dy, false);

  const now = Date.now(), d = getDerivedStats(hero);
  if (now - lastMoveAt < d.moveCooldown) return;
  player.dir = { dx, dy };
  const grid = getActiveGrid(), nx = wrapCoord(player.x + dx), ny = wrapCoord(player.y + dy), target = grid[ny][nx];
  if (!TILES[target].pass) { lastMoveAt = now; checkLocationEvent(target, nx, ny); if (!['SIGN', 'P_LOCKED'].includes(target) && !interactWithTile(target, nx, ny)) logMsg(`Препятствие: ${TILES[target].name}`, '#777', false); draw(); return; }
  if (hero.en < d.stepEn) { logMsg(`Усталость! Нужно ${d.stepEn} EN для шага`, '#ef4444', false); return; }
  lastMoveAt = now; onHeroAction(hero, 'move'); hero.en = Math.max(0, +(hero.en - d.stepEn).toFixed(2));
  player.x = nx; player.y = ny;
  if (viewSize === 25) { viewSize = 10; logMsg('Соколиный взор рассеялся при движении', '#888'); }
  updateHud();
  if (['MINE', 'ST_DN', 'ST_UP', 'FL_UP', 'FL_DN'].includes(target)) logMsg(`${TILES[target].name}: нажмите [3]`, '#fb923c', false);
  draw();
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'w', 'W', 'ц', 'Ц'].includes(e.key)) move(0, -1);
  if (['ArrowDown', 's', 'S', 'ы', 'Ы'].includes(e.key)) move(0, 1);
  if (['ArrowLeft', 'a', 'A', 'ф', 'Ф'].includes(e.key)) move(-1, 0);
  if (['ArrowRight', 'd', 'D', 'в', 'В'].includes(e.key)) move(1, 0);
  if (['1', '2', '3'].includes(e.key) && !e.repeat) runeDown(Number(e.key));
});
window.addEventListener('keyup', (e) => { if (['1', '2', '3'].includes(e.key)) runeUp(Number(e.key)); });

initWorld(); updateHud(); draw();
