const SIZE = 200, COMBO_TIME = 500;
let viewSize = 10, godMode = false, combo = [], comboTimer = null, comboAnim = null, lastLog = '';
let depth = 0, levels = [], houseFloors = [], tileHp = {};
let player = { x: 120, y: 100, floor: 0, z: 0, dir: { dx: 1, dy: 0 } }; // floor: 0..4 (F0..F4)

const TILES = {
  GRASS:     { name: 'Трава',            ch: '.', col: '#38b764', bg: '#1a1c2c', pass: true,  block: false, h: 0, hp: 0,        stand: true  },
  M_FLOOR:   { name: 'Земляной пол',     ch: '.', col: '#94b0c2', bg: '#1a1c2c', pass: true,  block: false, h: 0, hp: 0,        stand: true  },
  ROAD:      { name: 'Мостовая',         ch: '·', col: '#94b0c2', bg: '#333c57', pass: true,  block: false, h: 0, hp: 0,        stand: true  },
  WATER:     { name: 'Вода',             ch: '≈', col: '#73eff7', bg: '#29366f', pass: true,  block: false, h: 0, hp: 0,        stand: true  },
  I_FLOOR:   { name: 'Дощатый пол',      ch: '.', col: '#ef7d57', bg: '#333c57', pass: true,  block: false, h: 0, hp: 500,      stand: true  },
  EMPTY:     { name: 'Воздух',           ch: ' ', col: '#1a1c2c', bg: '#1a1c2c', pass: false, block: false, h: 0, hp: Infinity, stand: false },

  TREE:      { name: 'Дерево',           ch: '♣', col: '#38b764', bg: '#1a1c2c', pass: false, block: true,  h: 2, hp: 450,      stand: true  },
  PINE:      { name: 'Сосна',            ch: '♠', col: '#257179', bg: '#1a1c2c', pass: false, block: true,  h: 2, hp: 500,      stand: true  },
  ROCK:      { name: 'Валун',            ch: '●', col: '#94b0c2', bg: '#1a1c2c', pass: false, block: true,  h: 1, hp: 600,      stand: true  },
  ORE_1:     { name: 'Медная руда',      ch: '♦', col: '#ffcd75', bg: '#1a1c2c', pass: false, block: true,  h: 1, hp: 800,      stand: true  },
  ORE_2:     { name: 'Рудная жила',      ch: '♦', col: '#41a6f6', bg: '#1a1c2c', pass: false, block: true,  h: 1, hp: 1400,     stand: true  },
  ORE_3:     { name: 'Кристалл-кластер', ch: '❖', col: '#73eff7', bg: '#1a1c2c', pass: false, block: true,  h: 1, hp: 2200,     stand: true  },
  WALL:      { name: 'Крепостная стена', ch: '#', col: '#94b0c2', bg: '#333c57', pass: false, block: true,  h: 5, hp: Infinity, stand: true  },
  H_WALL:    { name: 'Стена дома',       ch: '#', col: '#ef7d57', bg: '#333c57', pass: false, block: true,  h: 1, hp: 1500,     stand: true  },
  H_SIGN:    { name: 'Стена с табличкой',ch: '¶', col: '#ffcd75', bg: '#333c57', pass: false, block: true,  h: 1, hp: Infinity, stand: true  },
  M_SOFT:    { name: 'Гравийная порода', ch: '▒', col: '#94b0c2', bg: '#333c57', pass: false, block: true,  h: 1, hp: 400,      stand: true  },
  MOUNT:     { name: 'Скала',            ch: '▲', col: '#566c86', bg: '#1a1c2c', pass: false, block: true,  h: 3, hp: Infinity, stand: true  },
  M_HARD:    { name: 'Коренная порода',  ch: '█', col: '#566c86', bg: '#1a1c2c', pass: false, block: true,  h: 1, hp: 2500,     stand: true  },

  DOOR:      { name: 'Дверь',            ch: '+', col: '#ffcd75', bg: '#333c57', pass: true,  block: false, h: 1, hp: 350,      stand: true  },
  P_LOCKED:  { name: 'Запертая дверь',   ch: '╬', col: '#b13e53', bg: '#333c57', pass: false, block: true,  h: 1, hp: 750,      stand: true  },
  SIGN:      { name: 'Табличка дома',    ch: '¶', col: '#ffcd75', bg: '#333c57', pass: false, block: false, h: 1, hp: Infinity, stand: true  },
  MINE:      { name: 'Вход в шахту',     ch: 'Ω', col: '#ef7d57', bg: '#1a1c2c', pass: true,  block: false, h: 0, hp: Infinity, stand: true  },
  ST_UP:     { name: 'Подъём наверх',    ch: '<', col: '#a7f070', bg: '#1a1c2c', pass: true,  block: false, h: 0, hp: Infinity, stand: true  },
  ST_DN:     { name: 'Спуск глубже',     ch: '>', col: '#ef7d57', bg: '#1a1c2c', pass: true,  block: false, h: 0, hp: Infinity, stand: true  },
  FL_UP:     { name: 'Лестница наверх',  ch: '<', col: '#a7f070', bg: '#333c57', pass: true,  block: false, h: 1, hp: 500,      stand: true  },
  FL_DN:     { name: 'Лестница вниз',    ch: '>', col: '#ef7d57', bg: '#333c57', pass: true,  block: false, h: 0, hp: 500,      stand: true  }
};
Object.assign(TILES, {
  TABLE:     { name: 'Стол',             ch: '╤', col: '#ef7d57', bg: '#333c57', pass: false, block: false, h: 1, hp: 250,      stand: true  },
  BED:       { name: 'Кровать',          ch: '═', col: '#41a6f6', bg: '#333c57', pass: false, block: false, h: 1, hp: 220,      stand: true  },
  CHEST:     { name: 'Сундук',           ch: '■', col: '#ffcd75', bg: '#333c57', pass: false, block: false, h: 1, hp: 400,      stand: true  },
  ANVIL:     { name: 'Наковальня',       ch: '╥', col: '#94b0c2', bg: '#333c57', pass: false, block: false, h: 1, hp: 1200,     stand: true  },
  FURNACE:   { name: 'Печь',             ch: '♨', col: '#ef7d57', bg: '#333c57', pass: false, block: true,  h: 1, hp: 900,      stand: true  },
  WORKBENCH: { name: 'Верстак',          ch: '┬', col: '#a7f070', bg: '#333c57', pass: false, block: false, h: 1, hp: 350,      stand: true  },

  GUARD:     { name: 'Стражник',         ch: 'G', col: '#41a6f6', bg: '#333c57', pass: false, block: false, h: 1, hp: Infinity, stand: false },
  SMITH:     { name: 'Кузнец',           ch: 'S', col: '#b13e53', bg: '#333c57', pass: false, block: false, h: 1, hp: Infinity, stand: false },
  GUILD:     { name: 'Гильд-мастер',     ch: 'M', col: '#ffcd75', bg: '#333c57', pass: false, block: false, h: 1, hp: Infinity, stand: false },
  TAVERN:    { name: 'Трактирщик',       ch: 'T', col: '#ef7d57', bg: '#333c57', pass: false, block: false, h: 1, hp: Infinity, stand: false },
  DOJO:      { name: 'Мастер Додзё',     ch: 'D', col: '#73eff7', bg: '#333c57', pass: false, block: false, h: 1, hp: Infinity, stand: false },
  TAILOR:    { name: 'Швея',             ch: 'W', col: '#73eff7', bg: '#333c57', pass: false, block: false, h: 1, hp: Infinity, stand: false },
  LABOR:     { name: 'Торговец',         ch: 'B', col: '#ffcd75', bg: '#333c57', pass: false, block: false, h: 1, hp: Infinity, stand: false }
});

function isInCapital(x, y) {
  return depth === 0 && x >= 81 && x <= 118 && y >= 81 && y <= 118;
}

function getTileMaxHp(key, x, y) {
  if (isInCapital(x, y)) return Infinity;
  return TILES[key]?.hp ?? 0;
}

function getToolBlockMult(key, tool) {
  const stone = ['ROCK', 'ORE_1', 'ORE_2', 'ORE_3', 'M_SOFT', 'M_HARD', 'MOUNT'];
  const wood  = ['TREE', 'PINE', 'I_FLOOR', 'DOOR', 'P_LOCKED', 'TABLE', 'BED', 'SHELF', 'CHEST', 'WORKBENCH', 'FL_UP', 'FL_DN'];
  const build = ['H_WALL', 'H_SIGN', 'WALL', 'FURNACE', 'ANVIL'];
  if (stone.includes(key)) return tool === 'pickaxe' ? 3.0 : 0.35;
  if (wood.includes(key))  return tool === 'axe'     ? 3.0 : 0.45;
  if (build.includes(key)) return tool === 'hammer'  ? 3.0 : 0.35;
  return 1.0;
}

function getActiveGrid() {
  if (depth > 0) return levels[depth];
  return player.floor === 0 ? levels[0] : houseFloors[player.floor - 1];
}

function hasRoofAbove(x, y) {
  if (depth > 0) return true;
  if (!isInCapital(x, y)) return false;
  for (let f = player.floor; f < houseFloors.length; f++) {
    const k = houseFloors[f]?.[y]?.[x];
    if (k && k !== 'EMPTY' && k !== 'GRASS' && k !== 'ROAD') return true;
  }
  if (player.floor === 0 && rooms[y]?.[x] > 0) return true;
  return false;
}

function logMsg(text, color = '#94b0c2', allowRepeat = true) {
  if (!allowRepeat && text === lastLog) return;
  lastLog = text;
  const el = document.getElementById('log');
  el.innerHTML += `<span style="color:${color}">> ${text}</span><br>`;
  el.scrollTop = el.scrollHeight;
}
