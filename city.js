const CITY_EVENTS = {
  DOJO:   { msg: 'Наставник Додзё: обучение приёмам и спарринг [1 - тренировка].', col: '#d8b4fe' },
  SMITH:  { msg: 'Кузнец: ковка мечей, перчаток и кирок [1 - меню].', col: '#fca5a5' },
  TAILOR: { msg: 'Швея: пошив 6 слотов брони и рюкзаков [1 - меню].', col: '#7dd3fc' },
  TAVERN: { msg: 'Трактирщик: похлёбка восстанавливает HP и СТМ [1 - отдых].', col: '#fdba74' },
  LIB:    { msg: 'Библиотекарь: чертежи и свитки комбинаций [1 - изучить].', col: '#93c5fd' },
  GUILD:  { msg: 'Гильд-мастер: контракты на шахты, данжи и ПК [1 - квесты].', col: '#fde047' },
  MARKET: { msg: 'Торговец Рынка: торговые ряды и скупщики [1 - торговать].', col: '#4ade80' },
  LABOR:  { msg: 'Маклер Биржи труда: заказы на руду и охрану [1 - заказы].', col: '#facc15' },
  GUARD:  { msg: 'Стражник: «Порядок в Столице под охраной. Снаружи закона нет.»', col: '#60a5fa' }
};

const TIER_NAMES = {
  small: 'Малый дом (4x4, 1 этаж)',
  medium: 'Средний дом (5x5, 2 этажа)',
  large: 'Большой дом (7x7, 4 этажа)'
};

function checkLocationEvent(tileKey, nx, ny) {
  if (tileKey === 'SIGN') {
    const h = houseSigns[`${nx},${ny}`];
    if (!h) return;
    if (h.owned) logMsg(`Ваш дом #${h.id} (${TIER_NAMES[h.tier]}). Дверь открыта.`, '#4ade80', false);
    else logMsg(`Продаётся: ${TIER_NAMES[h.tier]} — ${h.price} зол. Нажмите [1] у таблички для покупки.`, '#facc15', false);
    return;
  }
  if (tileKey === 'OBELISK') { logMsg('Обелиск Сезона: до конца сезона осталось 31 дн. (90 игровых суток).', '#c084fc', false); return; }
  if (CITY_EVENTS[tileKey]) logMsg(CITY_EVENTS[tileKey].msg, CITY_EVENTS[tileKey].col, false);
}

function interactWithTile(tileKey, nx, ny) {
  if (tileKey === 'SIGN') {
    const h = houseSigns[`${nx},${ny}`];
    if (!h) return false;
    if (h.owned) { logMsg('Этот дом уже принадлежит вам!', '#4ade80'); return true; }
    h.owned = true; levels[0][h.doorY][h.doorX] = 'DOOR';
    logMsg(`Вы купили ${TIER_NAMES[h.tier]} за ${h.price} зол.! Дверь отперта.`, '#4ade80');
    draw(); return true;
  }
  if (tileKey === 'TAVERN' || tileKey === 'BED') { logMsg('Вы отдохнули: HP и Выносливость восстановлены!', '#4ade80'); return true; }
  if (tileKey === 'CHEST') { logMsg('Сундук: хранилище вещей (скоро)', '#facc15'); return true; }
  if (tileKey === 'SHELF') { logMsg('Книжная полка: записи и рецепты крафта', '#93c5fd'); return true; }
  if (tileKey === 'DUMMY') { logMsg('Вы ударили тренировочный манекен!', '#fca5a5'); return true; }
  if (CITY_EVENTS[tileKey]) { logMsg(`Открыто окно: ${TILES[tileKey].name} (в разработке)`, '#facc15'); return true; }
  return false;
}
