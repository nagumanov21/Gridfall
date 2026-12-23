// C:\Gridfall\config.js
const SIZE = 200, COMBO_TIME = 500;
let viewSize = 10, godMode = false, combo = [], comboTimer = null, comboAnim = null, lastLog = '';
let depth = 0, levels = [], houseFloors = []; // depth: 0=поверхность, 1..2=шахты; houseFloors[0..2]=2..4 этажи

const TILES = {
  GRASS:    { bg: '#192617', ch: '·', col: '#2f4d2b', pass: true,  block: false, name: 'Земля' },
  ROAD:     { bg: '#2e2e33', ch: '·', col: '#52525c', pass: true,  block: false, name: 'Мостовая столицы' },
  WALL:     { bg: '#3f3f46', ch: '#', col: '#f4f4f5', pass: false, block: true,  name: 'Стена столицы' },
  MOUNT:    { bg: '#1e1e24', ch: '▲', col: '#71717a', pass: false, block: true,  name: 'Горная порода' },
  MINE:     { bg: '#2b1b17', ch: 'Ω', col: '#fb923c', pass: true,  block: false, name: 'Вход в шахту [1 - вниз]' },
  WATER:    { bg: '#0f2942', ch: '≈', col: '#38bdf8', pass: true,  block: false, name: 'Вода (Река / Озеро)' },
  TREE:     { bg: '#162414', ch: '♣', col: '#4ade80', pass: false, block: true,  name: 'Лиственное дерево' },
  PINE:     { bg: '#132116', ch: '♠', col: '#22c55e', pass: false, block: true,  name: 'Хвойное дерево' },
  ROCK:     { bg: '#192617', ch: '●', col: '#94a3b8', pass: false, block: false, name: 'Валун' },
  ORE_1:    { bg: '#192617', ch: '♦', col: '#d97706', pass: false, block: false, name: 'Медная жила' },
  ORE_2:    { bg: '#292524', ch: '♦', col: '#38bdf8', pass: false, block: false, name: 'Железная жила' },
  ORE_3:    { bg: '#292524', ch: '♦', col: '#facc15', pass: false, block: false, name: 'Золотая жила' },
  SIGN:     { bg: '#2e2714', ch: 'З', col: '#facc15', pass: false, block: false, name: 'Продажа дома [1 - купить]' },
  OBELISK:  { bg: '#1e1b4b', ch: 'O', col: '#c084fc', pass: false, block: false, name: 'Обелиск Сезона' },
  LAMP:     { bg: '#2e2714', ch: '*', col: '#fde047', pass: false, block: false, name: 'Уличный фонарь' },
  GUARD:    { bg: '#2e2e33', ch: 'С', col: '#60a5fa', pass: false, block: false, name: 'Стражник ворот' },
  H_WALL:   { bg: '#2c2520', ch: '#', col: '#a89f91', pass: false, block: true,  name: 'Стена здания' },
  DOOR:     { bg: '#3d2b1f', ch: '+', col: '#facc15', pass: true,  block: false, name: 'Дверь' },
  P_LOCKED: { bg: '#3b1d1d', ch: '+', col: '#ef4444', pass: false, block: true,  name: 'Запертая дверь (Купите дом)' },
  I_FLOOR:  { bg: '#221f1d', ch: '·', col: '#4a443f', pass: true,  block: false, name: 'Деревянный пол' },
  RUG:      { bg: '#361c24', ch: '░', col: '#9f1239', pass: true,  block: false, name: 'Ковёр' },
  BED:      { bg: '#1e293b', ch: '=', col: '#93c5fd', pass: true,  block: false, name: 'Кровать' },
  SHELF:    { bg: '#2b1e16', ch: 'H', col: '#d97706', pass: false, block: false, name: 'Книжная полка' },
  TABLE:    { bg: '#2b1e16', ch: '╥', col: '#b48356', pass: false, block: false, name: 'Стол' },
  CHEST:    { bg: '#2e2416', ch: '▣', col: '#facc15', pass: false, block: false, name: 'Сундук' },
  ANVIL:    { bg: '#27272a', ch: '╤', col: '#cbd5e1', pass: false, block: false, name: 'Наковальня / Верстак' },
  DUMMY:    { bg: '#2c211b', ch: '†', col: '#fca5a5', pass: false, block: false, name: 'Тренировочный манекен' },
  FL_UP:    { bg: '#2b1b17', ch: '^', col: '#facc15', pass: true,  block: false, name: 'Лестница вверх' },
  FL_DN:    { bg: '#2b1b17', ch: 'v', col: '#facc15', pass: true,  block: false, name: 'Лестница вниз' },
  DOJO:     { bg: '#221f1d', ch: 'Д', col: '#d8b4fe', pass: false, block: false, name: 'Наставник (Додзё)' },
  SMITH:    { bg: '#221f1d', ch: 'К', col: '#fca5a5', pass: false, block: false, name: 'Кузнец (Кузница)' },
  TAILOR:   { bg: '#221f1d', ch: 'Ш', col: '#7dd3fc', pass: false, block: false, name: 'Швея (Мастерская)' },
  TAVERN:   { bg: '#221f1d', ch: 'Т', col: '#fdba74', pass: false, block: false, name: 'Трактирщик (Трактир)' },
  LIB:      { bg: '#221f1d', ch: 'Б', col: '#93c5fd', pass: false, block: false, name: 'Библиотекарь (Библиотека)' },
  GUILD:    { bg: '#221f1d', ch: 'Г', col: '#fde047', pass: false, block: false, name: 'Гильд-мастер (Гильдия)' },
  MARKET:   { bg: '#221f1d', ch: 'Р', col: '#4ade80', pass: false, block: false, name: 'Торговец (Рынок)' },
  LABOR:    { bg: '#221f1d', ch: 'М', col: '#facc15', pass: false, block: false, name: 'Маклер (Биржа труда)' },
  M_HARD:   { bg: '#27272a', ch: '█', col: '#71717a', pass: false, block: true,  name: 'Крепкий гранит' },
  M_SOFT:   { bg: '#292524', ch: '▓', col: '#a8a29e', pass: false, block: true,  name: 'Мягкая порода (кирка)' },
  M_FLOOR:  { bg: '#171514', ch: '·', col: '#44403c', pass: true,  block: false, name: 'Зал шахты' },
  ST_UP:    { bg: '#2b1b17', ch: '^', col: '#4ade80', pass: true,  block: false, name: 'Подъём вверх' },
  ST_DN:    { bg: '#2b1b17', ch: 'v', col: '#fb923c', pass: true,  block: false, name: 'Спуск на Ярус 2' }
};

let player = { x: 120, y: 100, floor: 0, dir: { dx: 1, dy: 0 } }; // floor: 0..3 (1..4 этажи)

function getActiveGrid() {
  if (depth > 0) return levels[depth];
  return player.floor === 0 ? levels[0] : houseFloors[player.floor - 1];
}

function logMsg(text, color = '#aaa', allowRepeat = true) {
  if (!allowRepeat && text === lastLog) return;
  lastLog = text;
  const el = document.getElementById('log');
  el.innerHTML += `<span style="color:${color}">> ${text}</span><br>`;
  el.scrollTop = el.scrollHeight;
}
