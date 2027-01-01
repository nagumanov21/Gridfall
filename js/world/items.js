/* js/world/items.js — Часть 1/2: Генератор предметов и реестр */
(function () {
  const ITEMS_DB = {};

  function rollStatRange(range) {
    if (typeof range === 'number') return { value: range, pct: null };
    if (!range || typeof range.min !== 'number' || typeof range.max !== 'number') {
      return { value: 0, pct: null };
    }
    if (range.min === range.max) return { value: range.min, pct: 100 };
    const pct = Math.floor(Math.random() * 100) + 1;
    const value = Math.round(range.min + (range.max - range.min) * (pct / 100));
    return { value, pct };
  }

  function pickWeightedTrait(traits) {
    if (!Array.isArray(traits) || traits.length === 0) return null;
    const total = traits.reduce((sum, t) => sum + (t.chance || 0), 0);
    if (total <= 0) return traits[0];
    let r = Math.random() * total;
    for (const t of traits) {
      r -= (t.chance || 0);
      if (r <= 0) return t;
    }
    return traits[traits.length - 1];
  }

  function generateItem(templateId, count = 1) {
    const tpl = ITEMS_DB[templateId];
    if (!tpl) return null;

    if (tpl.stackable) {
      return {
        uid: 'stk_' + templateId,
        templateId: tpl.id,
        name: tpl.name,
        itemClass: tpl.itemClass || '',
        type: tpl.type,
        icon: tpl.icon || '',
        weight: tpl.weight || 0,
        desc: tpl.desc || '',
        stackable: true,
        count: Math.max(1, count)
      };
    }

    const item = {
      uid: 'itm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
      templateId: tpl.id,
      name: tpl.name,
      itemClass: tpl.itemClass || '',
      type: tpl.type,
      moduleTarget: tpl.moduleTarget || null,
      icon: tpl.icon || '',
      desc: tpl.desc || '',
      signature: '',
      serialNumber: '',
      traitId: null,
      durability: tpl.durability || 0,
      maxDurability: tpl.durability || 0,
      moduleSlots: 0,
      modules: [],
      rolls: {},
      mods: tpl.mods ? { ...tpl.mods } : null
    };
    if (tpl.ranges) {
      for (const [statKey, range] of Object.entries(tpl.ranges)) {
        const res = rollStatRange(range);
        item[statKey] = res.value;
        if (res.pct !== null) item.rolls[statKey] = res.pct;
      }
    }

    if (tpl.moduleSlotsRange) {
      const slotRes = rollStatRange(tpl.moduleSlotsRange);
      item.moduleSlots = slotRes.value;
      if (slotRes.pct !== null) item.rolls.moduleSlots = slotRes.pct;
    }

    const trait = pickWeightedTrait(tpl.traits);
    if (trait) {
      item.traitId = trait.id;
      if (trait.name) item.name = trait.name;
      if (trait.desc) item.desc = trait.desc;
      if (trait.signature) item.signature = trait.signature;
      if (trait.serialNumber) item.serialNumber = trait.serialNumber;
      if (trait.scaleAllStats) {
        const keys = ['physDmgFlat', 'magDmgFlat', 'accuracyFlat', 'evasionFlat', 'critChanceFlat', 'critDmgFlat', 'weight', 'moduleSlots'];
        keys.forEach(k => {
          if (typeof item[k] === 'number' && item[k] !== 0) {
            item[k] = Math.round(item[k] * trait.scaleAllStats);
          }
        });
      }
      if (trait.mods) {
        for (const [k, v] of Object.entries(trait.mods)) {
          if (typeof v === 'boolean') item[k] = v;
          else if (typeof v === 'number') item[k] = (item[k] || 0) + v;
        }
      }
      if (item.magDmgFlat < 0) item.magDmgFlat = 0;
      if (trait.overrides) Object.assign(item, trait.overrides);
      if (trait.serialStruck !== undefined) item.serialStruck = trait.serialStruck;
      if (trait.unlockBranch) item.unlockBranch = trait.unlockBranch;
      if (trait.hasKillCounter) {
        item.hasKillCounter = true;
        item.kills = 0;
      }
    }

    return item;
  }

  function registerItemKill(item) {
    if (!item || !item.hasKillCounter) return;
    item.kills = (item.kills || 0) + 1;
    if (item.kills >= 10 && item.traitId === 'ravager') {
      item.unlockBranch = 'ravager';
    }
    if (item.kills >= 25 && item.traitId === 'ravager') {
      item.unlockBranchExtra = 'annihilator';
    }
  }

  function getItemDisplayName(item) {
    if (!item) return '';
    return item.hasKillCounter ? `${item.name} [${item.kills || 0}]` : item.name;
  }

  ITEMS_DB.axe_greataxe = {
    id: 'axe_greataxe',
    name: 'Секира',
    itemClass: 'Секира',
    type: 'weapon',
    icon: 'icons/items/weapons/axe.png',
    durability: 1000,
    moduleSlotsRange: { min: 0, max: 4 },
    ranges: {
      physDmgFlat: { min: 5, max: 85 },
      magDmgFlat: 0,
      accuracyFlat: 0,
      evasionFlat: { min: 0, max: 15 },
      critChanceFlat: { min: 10, max: 40 },
      critDmgFlat: { min: 30, max: 200 },
      weight: { min: 15, max: 60 }
    },
    craft: [
      { itemId: 'mat_shink', count: 2 },
      { itemId: 'mat_ingot_mage', count: 1 }
    ],
    traits: [
      {
        id: 'striker',
        chance: 40,
        name: 'Штурмовой топор "Striker"',
        desc: 'Особая сборка оружия, созданная учёными во время войны Страйкеров с Магами. Изначально использовалась для штурма зданий, но к концу войны стала главным инструментом пробивания брони спец. служб магов.',
        signature: 'Подпись: Безымянный Страйкер',
        serialNumber: 'ABB.0103552354',
        mods: { physDmgFlat: 10, zeroMagDamage: true }
      },
      {
        id: 'sfme',
        chance: 40,
        name: 'Секира "SFME"',
        desc: 'Предназначалась для казни бунтующего расходного материала магов и стояла на вооружении спецслужб корпорации, но в начале войны её эффективность упала до нуля, и модель списали с производства.',
        signature: 'Подпись: Габриэль Аравуль',
        mods: { magDmgFlat: 12, weight: 12, critDmgFlat: 30, accuracyFlat: -10 }
      },
      {
        id: 'dukhun',
        chance: 20,
        name: 'Топорик "Dukhun"',
        desc: 'Модель топора была придумана задолго до восстания Страйкеров и выпущена в единичном экземпляре, но желающих заполучить её было много. С кастомной прошивкой такой топор в первую очередь обозначал статус Страйкера.',
        signature: 'Я убил весь род того мага, их фамилия стала моим именем, такова правда этого мира...',
        serialNumber: 'NEE.0000000395',
        mods: { evasionFlat: 50, accuracyFlat: -30 },
        overrides: { weight: 15 }
      }
    ]
  };
  ITEMS_DB.harima_cleimon = {
    id: 'harima_cleimon',
    name: 'Харима',
    itemClass: 'Харима',
    type: 'weapon',
    bossDropOnly: true,
    icon: 'icons/items/weapons/cleimon.png',
    durability: 1000,
    moduleSlotsRange: { min: 0, max: 5 },
    ranges: {
      physDmgFlat: { min: 20, max: 180 },
      magDmgFlat: { min: 20, max: 50 },
      accuracyFlat: { min: -40, max: 10 },
      evasionFlat: -100,
      critChanceFlat: { min: 0, max: 100 },
      critDmgFlat: { min: 60, max: 400 },
      weight: { min: 100, max: 200 }
    },
    craft: null,
    traits: [
      {
        id: 'absolute_power',
        chance: 50,
        name: 'Харима "Абсолютная Власть"',
        desc: 'Однорукий кузнец на протяжении нескольких десятилетий ковал металл, чтобы получить это оружие, вот только воспользоваться им не сумел — кузнеца ликвидировали за нарушение правил.',
        signature: 'Подпись: Хлам',
        scaleAllStats: 0.5,
        overrides: { durability: 300, maxDurability: 300 }
      },
      {
        id: 'mira_patron',
        chance: 49,
        name: 'Харима "Покровитель Миры"',
        desc: 'Была создана для телохранителя принцессы Миры, но во время войны телохранителя отравили, и оружие осталось никому не подвластным.',
        signature: 'Подпись: Покровитель Миры',
        serialNumber: 'SSS778',
        unlockBranch: 'mira_harima'
      },
      {
        id: 'ravager',
        chance: 1,
        name: 'Опустошитель',
        desc: 'До войны Страйкеры были поделены на несколько лагерей, и перед некоторыми стояла задача уничтожить хранителя Миры. Одним из планов было создать оружие, которое превзойдёт его. Так появился Опустошитель — и хотя другой лагерь избавился от хранителя раньше, этот клинок стал главным козырем в войне.',
        signature: 'Подпись: За свободу и месть!',
        mods: { weight: 100 },
        hasKillCounter: true
      }
    ]
  };
  ITEMS_DB.rod_fisherman = {
    id: 'rod_fisherman',
    name: 'Удочка',
    itemClass: 'Удочка',
    type: 'weapon',
    icon: 'icons/items/weapons/fisherman.png',
    durability: 1000,
    moduleSlotsRange: { min: 0, max: 5 },
    ranges: {
      physDmgFlat: { min: 5, max: 10 },
      magDmgFlat: { min: 10, max: 20 },
      accuracyFlat: { min: -20, max: 40 },
      evasionFlat: { min: 0, max: 20 },
      critChanceFlat: { min: -10, max: 20 },
      critDmgFlat: 0,
      weight: { min: 1, max: 10 }
    },
    craft: [
      { itemId: 'mat_mutagen', count: 3 }
    ],
    traits: [
      {
        id: 'rupture',
        chance: 70.75,
        name: 'Удочка "Разрыв"',
        desc: 'Изначально планировалось, что это будет обычная удочка с отличной подсечкой, но один маг допустил просчёт в формулах — и получилась удочка, которая при подсечке разрывала цель. Клиентам она очень понравилась, а во время войны стала передовым оружием для рассечения врагов.',
        signature: 'Подпись: Самая удобная удочка для ловли Страйкеров.',
        mods: { physDmgFlat: -8, magDmgFlat: 4, critChanceFlat: 40 }
      },
      {
        id: 'felisia',
        chance: 0.25,
        name: 'Удочка "Felisia"',
        desc: 'Ходит легенда, что Фелисия, обожавшая рыбалку, выловила в озере Короля рыб. Тот не стал умолять о пощаде, а лишь попросил забрать его с собой и больше никогда не трогать других рыб. Фелисия согласилась, использовала Короля рыб как модификацию для своей удочки и сдержала слово — а раз рыбу ловить стало негде, вышла на охоту за другими рыбаками.',
        signature: 'Подпись: Felisia & FishKing',
        unlockBranch: 'felisia_rod',
        overrides: { durability: 10000, maxDurability: 10000, forestDmgBonus: 100 }
      },
      {
        id: 'five_sails',
        chance: 29,
        name: 'Удочка "Пять Парусов"',
        desc: 'У этой удочки всегда был один значительный дефект — леска постоянно рвалась, но во время войны она стала отличным оружием в качестве замены меча.',
        signature: 'Подпись: Gulion — только качественный товар!',
        unlockBranch: 'rod_sword',
        overrides: { durability: 500, maxDurability: 500 }
      }
    ]
  };
  ITEMS_DB.hammer_warhammer = {
    id: 'hammer_warhammer',
    name: 'Молот',
    itemClass: 'Молот',
    type: 'weapon',
    icon: 'icons/items/weapons/hammer.png',
    durability: 1000,
    moduleSlotsRange: { min: 0, max: 2 },
    ranges: {
      physDmgFlat: { min: 10, max: 50 },
      magDmgFlat: { min: 10, max: 50 },
      accuracyFlat: { min: -20, max: 0 },
      evasionFlat: { min: -10, max: 0 },
      critChanceFlat: { min: 0, max: 30 },
      critDmgFlat: { min: 150, max: 400 },
      weight: { min: 40, max: 80 }
    },
    craft: [
      { itemId: 'mat_ingot_mage', count: 1 },
      { itemId: 'mat_shink', count: 1 },
      { itemId: 'mat_energy_charge', count: 1 }
    ],
    traits: [
      {
        id: 'inquisitor',
        chance: 47,
        name: 'Молот "Инквизитор"',
        desc: 'Стоял на вооружении спецслужб корпораций и был способен останавливать целые группы Страйкеров. Массовое производство свернули по вполне логичным причинам.',
        signature: 'Маркировка: TEN SFME',
        mods: { physDefFlat: 10, magDmgFlat: 5, weight: 15 }
      },
      {
        id: 'stanok',
        chance: 5,
        name: 'Кувалда "Станок"',
        desc: 'Однажды один из Страйкеров напился, пробрался в производственный цех, разобрал передовой станок и прицепил его голову к палке — так получилось нечто похожее на кувалду. Самого его убили, а желающих чинить станок не нашлось, из-за чего цех снесли, но молот так и остался там стоять.',
        signature: 'Подпись: Работаю за спасибо.',
        mods: { physDmgFlat: 420, magDmgFlat: 120, accuracyFlat: 100 },
        overrides: { weight: 1200, moduleSlots: 1 }
      },
      {
        id: 'suffering',
        chance: 48,
        name: 'Кувалда "Страдания"',
        desc: 'Страйкеру под прикрытием кузнеца дали задание за три дня выковать удобную кувалду, не выдав никаких материалов. Тогда он создал её из собственного тела — и умер, когда за ней пришли, забрав с собой пару жизней этим же оружием. Впрочем, работу оценили по достоинству.',
        signature: 'Подпись: Ничто не вечно, мы... (стёрто)',
        serialNumber: 'GEE58513591',
        mods: { weight: -30, magDmgFlat: -30 }
      }
    ]
  };

  window.GridfallItems = { ITEMS_DB, generateItem, registerItemKill, getItemDisplayName };
})();
