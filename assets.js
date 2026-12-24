// C:\Gridfall\assets.js
const SPRITE_PATHS = {
  // Полы (icons/floor)
  GRASS:   'icons/floor/earth.png',
  M_FLOOR: 'icons/floor/dirt.jpg',
  ROAD:    'icons/floor/road.png',
  WATER:   'icons/floor/water.jpg',
  I_FLOOR: 'icons/floor/planks.png',

  // Блоки и руды (icons/block)
  TREE:    'icons/block/forest.png',
  PINE:    'icons/block/forest.png',
  ROCK:    'icons/block/stone.png',
  ORE_1:   'icons/block/stone.png',
  ORE_2:   'icons/block/vein.png',
  ORE_3:   'icons/block/cluster.png',
  WALL:    'icons/block/rampart.png',
  M_SOFT:  'icons/block/gravel.png',
  MOUNT:   'icons/block/bedrock.png',
  M_HARD:  'icons/block/bedrock.png',

  // Интерьер (icons/home)
  H_WALL:  'icons/home/wall.png',
  TABLE:   'icons/home/table.png',

  // Персонажи и NPC (icons/npcs)
  HERO:    'icons/npcs/hero.png',
  GUARD:   'icons/npcs/quard.png',
  SMITH:   'icons/npcs/blacksmith.png',
  GUILD:   'icons/npcs/guildmaster.png',
  TAVERN:  'icons/npcs/barmen.png',
  DOJO:    'icons/npcs/master.png',
  TAILOR:  'icons/npcs/shion.png',
  LABOR:   'icons/npcs/shopper.png'
};

// Объекты, под которыми сначала рисуется подложка пола
const FLOOR_UNDERLAY = new Set([
  'TREE', 'PINE', 'ROCK', 'ORE_1', 'ORE_2', 'ORE_3',
  'DOOR', 'P_LOCKED', 'TABLE',
  'GUARD', 'SMITH', 'GUILD', 'TAVERN', 'DOJO', 'TAILOR', 'LABOR', 'MARKET',
  'BED', 'SHELF', 'CHEST', 'ANVIL', 'DUMMY', 'SIGN', 'OBELISK', 'LAMP',
  'MINE', 'FL_UP', 'FL_DN', 'ST_UP', 'ST_DN', 'RUG'
]);

const INTERIOR_OBJECTS = new Set([
  'TABLE', 'BED', 'SHELF', 'CHEST', 'ANVIL', 'DUMMY', 'RUG',
  'SMITH', 'GUILD', 'TAVERN', 'DOJO', 'TAILOR', 'LABOR', 'MARKET',
  'FL_UP', 'FL_DN'
]);

const Sprites = {};

function loadGameSprites(onDone) {
  const keys = Object.keys(SPRITE_PATHS);
  let count = 0;
  if (!keys.length) { if (onDone) onDone(); return; }

  keys.forEach(k => {
    const img = new Image();
    img.src = SPRITE_PATHS[k];
    img.onload = () => {
      Sprites[k] = img;
      if (++count >= keys.length && onDone) onDone();
    };
    img.onerror = () => {
      console.warn('Не удалось загрузить спрайт:', SPRITE_PATHS[k]);
      if (++count >= keys.length && onDone) onDone();
    };
  });
}

// Пасхалка комбо: по 3 иероглифа на каждую из 3 кнопок
const COMBO_POOLS = {
  1: ['icons/combo/combo_one.png', 'icons/combo/combo_two.png', 'icons/combo/combo_free.png'],
  2: ['icons/combo/combo_fo.png', 'icons/combo/combo_five.png', 'icons/combo/combo_six.png'],
  3: ['icons/combo/combo_seven.png', 'icons/combo/combo_eith.png', 'icons/combo/comno_nine.png']
};
const comboCycleIdx = { 1: 0, 2: 0, 3: 0 };

function cycleComboImg(btnId) {
  const pool = COMBO_POOLS[btnId];
  if (!pool) return;
  comboCycleIdx[btnId] = (comboCycleIdx[btnId] + 1) % pool.length;
  const img = document.getElementById(`rune-img-${btnId}`);
  if (img) img.src = pool[comboCycleIdx[btnId]];
}
