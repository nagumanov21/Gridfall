function renderHeroPanel() {
  if (typeof hero === 'undefined' || !hero || uiMode !== 'WORLD') return;
  const d = getDerivedStats(hero);
  document.getElementById('hud-name').textContent = hero.fullName;
  document.getElementById('hud-lvl').textContent = `Ур.${hero.lvl} (${d.xpPercent}%)`;
  document.getElementById('hp-fill').style.width = `${Math.max(0, Math.min(100, (hero.hp / d.maxHp) * 100))}%`;
  document.getElementById('hp-text').textContent = `HP: ${Math.ceil(hero.hp)} / ${d.maxHp}`;
  document.getElementById('en-fill').style.width = `${Math.max(0, Math.min(100, (hero.en / d.maxEn) * 100))}%`;
  document.getElementById('en-text').textContent = `EN: ${Math.floor(hero.en)} / ${d.maxEn} (+${d.regenEn}/с)`;
  document.getElementById('hud-wp').textContent = `Ор: ${hero.equip.weapon?.name || 'Нет'}`;
  document.getElementById('hud-ar').textContent = `Бр: ${hero.equip.armor?.name || 'Нет'}`;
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
  if (uiMode === 'BAG') return renderBag();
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
  if (hasRoofAbove(player.x, player.y)) { logMsg('Сокол не может взлететь под крышей или под землёй!', '#ef4444'); return; }
  viewSize = (viewSize === 10) ? 25 : 10; updateHud();
  logMsg(`Соколиный взор: ${viewSize === 25 ? 'ВКЛ (25x25)' : 'ВЫКЛ (10x10)'}`, '#fbbf24'); draw();
}
