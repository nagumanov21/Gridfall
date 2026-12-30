let uiMode = 'WORLD'; // 'WORLD' | 'INV' | 'LOOK' | 'BAG'
let lastMoveAt = 0;
if (window.matchMedia('(pointer: fine)').matches) {
  ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach((evt) => {
    document.addEventListener(evt, (e) => {
      const gs = document.getElementById('game-screen');
      if (gs && !gs.classList.contains('hidden')) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  });
}

function move(dx, dy) {
  if (uiMode === 'INV') return moveInvCursor(dx, dy);
  if (uiMode === 'BAG') return moveBagCursor(dx, dy);
  if (uiMode === 'LOOK') return moveLookCursor(dx, dy);
  if (activeHold && activeHold.btn === 1) { activeHold.used = true; return dirStrike(dx, dy); }
  if (combo.length === 1 && combo[0] === '1') return dirStrike(dx, dy);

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
  if (worldLoot[`${depth}:${nx},${ny}`]?.length) logMsg('На земле лежит сумка: нажмите [3]', '#ffcd75', false);
  else if (['MINE', 'ST_DN', 'ST_UP', 'FL_UP', 'FL_DN'].includes(target)) logMsg(`${TILES[target].name}: нажмите [3]`, '#fb923c', false);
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

initWorld();
const settingsBtn = document.querySelector('.settings-btn, #settingsBtn, .bottom button');
if (settingsBtn) {
  settingsBtn.onclick = () => {
    godMode = !godMode;
    if (godMode && typeof hero !== 'undefined') {
      const d = getDerivedStats(hero);
      hero.gold = Math.max(hero.gold || 0, 99999);
      hero.hp = d.maxHp;
      hero.en = d.maxEn;
      hero.wounds = [];
    }
    logMsg(`Режим Бога: ${godMode ? 'ВКЛ (рентген, 99999 зол.)' : 'ВЫКЛ'}`, godMode ? '#a7f070' : '#ef7d57');
    if (typeof updateHud === 'function') updateHud();
    if (typeof draw === 'function') draw();
  };
}
