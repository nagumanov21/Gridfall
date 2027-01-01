const CITY_EVENTS = {
  DOJO:   { msg: 'Мастер Додзё: обучение приёмам и спарринг [3 - тренировка].', col: '#d8b4fe' },
  SMITH:  { msg: 'Кузнец: ковка мечей, перчаток и кирок [3 - меню].', col: '#fca5a5' },
  TAILOR: { msg: 'Швея: пошив 6 слотов брони и рюкзаков [3 - меню].', col: '#7dd3fc' },
  TAVERN: { msg: 'Бармен: похлёбка восстанавливает HP и EN [3 - отдых].', col: '#fdba74' },
  GUILD:  { msg: 'Гильд-мастер: контракты на шахты и данжи [3 - квесты].', col: '#fde047' },
  LABOR:  { msg: 'Торговец: заказы и редкие товары [3 - торговать].', col: '#facc15' },
  GUARD:  { msg: 'Стражник: «Порядок в Столице под охраной. Снаружи закона нет.»', col: '#60a5fa' }
};

const TIER_NAMES = {
  small:  'Малый дом (1 этаж)',
  medium: 'Средний дом (2 этажа)',
  large:  'Большой дом (3–5 этажей)'
};

function checkLocationEvent(tileKey, nx, ny) {
  if (tileKey === 'SIGN' || tileKey === 'H_SIGN') {
    const h = houseSigns[`${nx},${ny}`];
    if (!h) return;
    if (h.owned) logMsg(`Ваш дом #${h.id} (${TIER_NAMES[h.tier]}). Дверь открыта.`, '#4ade80', false);
    else logMsg(`Продаётся: ${TIER_NAMES[h.tier]} — ${h.price} зол. Нажмите [3] перед табличкой для покупки.`, '#facc15', false);
    return;
  }
  if (CITY_EVENTS[tileKey]) logMsg(CITY_EVENTS[tileKey].msg, CITY_EVENTS[tileKey].col, false);
}

function interactWithTile(tileKey, nx, ny) {
  if (tileKey === 'SIGN' || tileKey === 'H_SIGN') {
    const h = houseSigns[`${nx},${ny}`];
    if (!h) return false;
    if (h.owned) { logMsg('Этот дом уже принадлежит вам!', '#4ade80'); return true; }
    if (hero.gold < h.price) { logMsg(`Не хватает золота! Нужно ${h.price} зол. (у вас ${hero.gold})`, '#ef4444'); return true; }
    hero.gold -= h.price;
    h.owned = true; levels[0][h.doorY][h.doorX] = 'DOOR';
    logMsg(`Вы купили ${TIER_NAMES[h.tier]} за ${h.price} зол.! Дверь отперта.`, '#4ade80');
    updateHud(); draw(); return true;
  }
  if (tileKey === 'TAVERN' || tileKey === 'BED') {
    const d = getDerivedStats(hero);
    hero.hp = d.maxHp; hero.en = d.maxEn;
    logMsg('Вы отдохнули: HP и Энергия полностью восстановлены!', '#4ade80');
    updateHud(); return true;
  }
  if (tileKey === 'CHEST') { logMsg('Сундук: личное хранилище (скоро)', '#facc15'); return true; }
  if (tileKey === 'FURNACE') { logMsg('Печь: переплавка руды (скоро)', '#ef7d57'); return true; }
  if (tileKey === 'WORKBENCH') { logMsg('Верстак: создание предметов и инструментов (скоро)', '#a7f070'); return true; }
  if (CITY_EVENTS[tileKey]) { logMsg(`Открыто окно: ${TILES[tileKey].name} (в разработке)`, '#facc15'); return true; }
  return false;
}

function snapToMatchingStair(targetFloor, preferTile) {
  const targetGrid = targetFloor === 0 ? levels[0] : houseFloors[targetFloor - 1];
  if (!targetGrid) return;
  if (targetGrid[player.y][player.x] === preferTile) return;
  for (let r = 1; r <= 3; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = player.x + dx, ty = player.y + dy;
        if (targetGrid[ty]?.[tx] === preferTile) {
          player.x = tx;
          player.y = ty;
          return;
        }
      }
    }
  }
}
