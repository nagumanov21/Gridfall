// C:\Gridfall\config.js
const SIZE = 200, COMBO_TIME = 500;
let viewSize = 10, godMode = false, combo = [], comboTimer = null, comboAnim = null, lastLog = '';
let depth = 0, levels = [], houseFloors = [];
let player = { x: 120, y: 100, floor: 0, dir: { dx: 1, dy: 0 } }; // floor: 0..3 (1..4 этажи)

const TILES = {
  GRASS:    { name: 'Трава',           ch: '.', col: '#38b764', bg: '#1a1c2c', pass: true,  block: false },
  M_FLOOR:  { name: 'Земляной пол',    ch: '.', col: '#94b0c2', bg: '#1a1c2c', pass: true,  block: false },
  ROAD:     { name: 'Мостовая',        ch: '·', col: '#94b0c2', bg: '#333c57', pass: true,  block: false },
  WATER:    { name: 'Вода',            ch: '≈', col: '#73eff7', bg: '#29366f', pass: true,  block: false },
  I_FLOOR:  { name: 'Дощатый пол',     ch: '.', col: '#ef7d57', bg: '#333c57', pass: true,  block: false },

  TREE:     { name: 'Дерево',          ch: '♣', col: '#38b764', bg: '#1a1c2c', pass: false, block: true  },
  PINE:     { name: 'Дерево',          ch: '♠', col: '#257179', bg: '#1a1c2c', pass: false, block: true  },
  ROCK:     { name: 'Валун',           ch: '●', col: '#94b0c2', bg: '#1a1c2c', pass: false, block: true  },
  ORE_1:    { name: 'Валун',           ch: '♦', col: '#ffcd75', bg: '#1a1c2c', pass: false, block: true  },
  ORE_2:    { name: 'Рудная жила',     ch: '♦', col: '#41a6f6', bg: '#1a1c2c', pass: false, block: true  },
  ORE_3:    { name: 'Кристалл-кластер',ch: '❖', col: '#73eff7', bg: '#1a1c2c', pass: false, block: true  },
  WALL:     { name: 'Крепостная стена',ch: '#', col: '#94b0c2', bg: '#333c57', pass: false, block: true  },
  H_WALL:   { name: 'Стена дома',      ch: '#', col: '#ef7d57', bg: '#333c57', pass: false, block: true  },
  M_SOFT:   { name: 'Гравийная порода',ch: '▒', col: '#94b0c2', bg: '#333c57', pass: false, block: true  },
  MOUNT:    { name: 'Скала',           ch: '▲', col: '#566c86', bg: '#1a1c2c', pass: false, block: true  },
  M_HARD:   { name: 'Коренная порода', ch: '█', col: '#566c86', bg: '#1a1c2c', pass: false, block: true  },

  DOOR:     { name: 'Дверь',           ch: '+', col: '#ffcd75', bg: '#333c57', pass: true,  block: false },
  P_LOCKED: { name: 'Запертая дверь',  ch: '╬', col: '#b13e53', bg: '#333c57', pass: false, block: true  },
  SIGN:     { name: 'Табличка дома',   ch: '¶', col: '#ffcd75', bg: '#333c57', pass: false, block: false },
  OBELISK:  { name: 'Обелиск Сезона',  ch: 'I', col: '#73eff7', bg: '#333c57', pass: false, block: false },
  LAMP:     { name: 'Фонарь',          ch: '¡', col: '#ffcd75', bg: '#333c57', pass: false, block: false },
  MINE:     { name: 'Вход в шахту',    ch: 'Ω', col: '#ef7d57', bg: '#1a1c2c', pass: true,  block: false },
  ST_UP:    { name: 'Подъём наверх',   ch: '<', col: '#a7f070', bg: '#1a1c2c', pass: true,  block: false },
  ST_DN:    { name: 'Спуск глубже',    ch: '>', col: '#ef7d57', bg: '#1a1c2c', pass: true,  block: false },
  FL_UP:    { name: 'Лестница вверх',  ch: '<', col: '#a7f070', bg: '#333c57', pass: true,  block: false },
  FL_DN:    { name: 'Лестница вниз',   ch: '>', col: '#ef7d57', bg: '#333c57', pass: true,  block: false }
};
Object.assign(TILES, {
  TABLE:    { name: 'Стол',            ch: '╤', col: '#ef7d57', bg: '#333c57', pass: false, block: false },
  BED:      { name: 'Кровать',         ch: '═', col: '#41a6f6', bg: '#333c57', pass: false, block: false },
  SHELF:    { name: 'Книжная полка',   ch: '≡', col: '#ef7d57', bg: '#333c57', pass: false, block: false },
  CHEST:    { name: 'Сундук',          ch: '■', col: '#ffcd75', bg: '#333c57', pass: false, block: false },
  ANVIL:    { name: 'Наковальня',      ch: '╥', col: '#94b0c2', bg: '#333c57', pass: false, block: false },
  DUMMY:    { name: 'Манекен',         ch: '†', col: '#ef7d57', bg: '#333c57', pass: false, block: false },
  RUG:      { name: 'Ковёр',           ch: '░', col: '#b13e53', bg: '#333c57', pass: true,  block: false },

  GUARD:    { name: 'Стражник',        ch: 'G', col: '#41a6f6', bg: '#333c57', pass: false, block: false },
  SMITH:    { name: 'Кузнец',          ch: 'S', col: '#b13e53', bg: '#333c57', pass: false, block: false },
  GUILD:    { name: 'Гильд-мастер',    ch: 'M', col: '#ffcd75', bg: '#333c57', pass: false, block: false },
  TAVERN:   { name: 'Трактирщик',      ch: 'T', col: '#ef7d57', bg: '#333c57', pass: false, block: false },
  DOJO:     { name: 'Наставник Додзё', ch: 'D', col: '#73eff7', bg: '#333c57', pass: false, block: false },
  TAILOR:   { name: 'Швея',            ch: 'W', col: '#73eff7', bg: '#333c57', pass: false, block: false },
  LIB:      { name: 'Библиотекарь',    ch: 'L', col: '#41a6f6', bg: '#333c57', pass: false, block: false },
  LABOR:    { name: 'Маклер Биржи',    ch: 'B', col: '#ffcd75', bg: '#333c57', pass: false, block: false },
  MARKET:   { name: 'Торговец Рынка',  ch: '$', col: '#38b764', bg: '#333c57', pass: false, block: false }
});

function getActiveGrid() {
  if (depth > 0) return levels[depth];
  return player.floor === 0 ? levels[0] : houseFloors[player.floor - 1];
}

function logMsg(text, color = '#94b0c2', allowRepeat = true) {
  if (!allowRepeat && text === lastLog) return;
  lastLog = text;
  const el = document.getElementById('log');
  el.innerHTML += `<span style="color:${color}">> ${text}</span><br>`;
  el.scrollTop = el.scrollHeight;
}
