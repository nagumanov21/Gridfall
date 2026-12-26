// C:\Gridfall\player.js
const STAT_KEYS = [
  'con', // 11. Телосложение
  'str', // 12. Сила
  'cha', // 13. Харизма
  'int', // 14. Интеллект
  'wis', // 15. Мудрость
  'dex', // 16. Ловкость
  'ath', // 17. Атлетика
  'end', // 18. Выносливость
  'itu', // 19. Интуиция
  'elo'  // 20. Красноречие
];

const STAT_NAMES = {
  con: 'Телосложение', str: 'Сила', cha: 'Харизма', int: 'Интеллект',
  wis: 'Мудрость', dex: 'Ловкость', ath: 'Атлетика', end: 'Выносливость',
  itu: 'Интуиция', elo: 'Красноречие', cold: 'Хладнокровие'
};

function createHero(name = 'HERO') {
  const idNum = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  const stats = {}, statPlus = {}, statXp = {};
  for (const k of STAT_KEYS) { stats[k] = 4; statPlus[k] = 0; statXp[k] = 0; }

  const hero = {
    name, id: idNum, fullName: `${name}#${idNum}`,
    lvl: 1, xp: 0,
    stats, statPlus, statXp,
    cold: 0, // 0..10, при 10 — пермасмерть
    hp: 200, en: 100,
    gold: 150,
    guildTag: null, party: [],
    wounds: [], // { penalty: number, expiresAt: number }
    equip: {
      weapon: { name: 'Кулаки', dmg: 2, weight: 0, accBonus: 0, tool: null, desc: 'Голые руки. Всегда при себе.' },
      armor:  { name: 'Обноски', weight: 1, physDef: 0, magDef: 0, rotDef: 0, fireDef: 0, evaBonus: 0, desc: 'Рваная одежда бродяги.' }
    },

    bag: [], // { name, weight, count }
    permadeath: false
  };
  const d = getDerivedStats(hero);
  hero.hp = d.maxHp;
  hero.en = d.maxEn;
  return hero;
}

function getNextLevelXp(lvl) {
  if (lvl >= 25) return Infinity;
  return lvl < 10 ? 100 * lvl : 1000 + 450 * Math.pow(lvl - 9, 2);
}

function getNextStatXp(plus) {
  return plus >= 15 ? Infinity : 150 * Math.pow(plus + 1, 2);
}
function getTotalWeight(hero) {
  let w = (hero.equip.weapon?.weight || 0) + (hero.equip.armor?.weight || 0);
  for (const item of hero.bag) w += (item.weight || 0) * (item.count || 1);
  return Math.round(w * 10) / 10;
}

function getDerivedStats(hero, lightBonus = 0, darkPenalty = 0) {
  const s = hero.stats, now = Date.now();
  hero.wounds = hero.wounds.filter(w => w.expiresAt > now);
  const woundPenalty = hero.wounds.reduce((acc, w) => acc + w.penalty, 0);

  const maxHp = Math.round(100 + s.con * 15 + s.end * 10 + hero.lvl * 12);
  const maxEn = Math.round(50 + s.str * 4 + s.dex * 4 + s.int * 6 + s.cha * 4 + hero.lvl * 5);
  const regenEn = +(1.5 + s.end * 0.25 + s.wis * 0.25 + hero.lvl * 0.1).toFixed(2);

  const weight = getTotalWeight(hero);
  const maxWeight = 15 + s.str * 4 + s.con * 3;
  const loadRatio = weight / Math.max(1, maxWeight);
  const freeWeightRatio = Math.max(0, 1 - loadRatio);
  const overloaded = weight > maxWeight;

  const stepEn = +((0.5 + Math.min(1.5, loadRatio) * 2.5) * (overloaded ? 2 : 1)).toFixed(2);
  const moveCooldown = Math.max(160, Math.round(560 - s.dex * 6 - s.ath * 6 - freeWeightRatio * 60)) + (overloaded ? 250 : 0);

  const wp = hero.equip.weapon || { dmg: 2, accBonus: 0 };
  const ar = hero.equip.armor || { physDef: 0, magDef: 0, rotDef: 0, fireDef: 0, evaBonus: 0 };

  const physDamage = +(wp.dmg + s.str * 1.8 + s.dex * 1.2).toFixed(1);
  const magDamage = +(s.int * 2.0 + s.wis * 1.0).toFixed(1);
  const accuracy = Math.max(5, Math.round(100 - woundPenalty - darkPenalty + (wp.accBonus || 0)));
  const evasion = Math.round(s.dex * 3 + s.ath * 2 + s.itu * 2 - 20 + lightBonus + (ar.evaBonus || 0) - (overloaded ? 25 : 0));

  const rawCrit = s.itu * 2.0 + hero.cold * 1.5 + s.int * 1.0 + s.cha * 0.5 - 10;
  const critChance = Math.max(5, +rawCrit.toFixed(1));
  const overCritBonus = rawCrit > 100 ? (rawCrit - 100) * 0.02 : 0;
  const critMult = +(1.10 + s.str * 0.03 + s.dex * 0.03 + s.cha * 0.02 + overCritBonus).toFixed(2);

  const nextXp = getNextLevelXp(hero.lvl);
  const xpPercent = hero.lvl >= 25 ? 100 : Math.floor((hero.xp / nextXp) * 100);

  return {
    maxHp, maxEn, regenEn, weight, maxWeight, overloaded, stepEn, moveCooldown,
    physDamage, magDamage, accuracy, evasion, critChance, critMult, woundPenalty,
    physDef: ar.physDef || 0, magDef: ar.magDef || 0, rotDef: ar.rotDef || 0, fireDef: ar.fireDef || 0,
    nextXp, xpPercent
  };
}

function addHeroXp(hero, amount) {
  if (hero.lvl >= 25 || amount <= 0) return;
  hero.xp += amount;
  while (hero.lvl < 25 && hero.xp >= getNextLevelXp(hero.lvl)) {
    hero.xp -= getNextLevelXp(hero.lvl);
    hero.lvl++;
    const d = getDerivedStats(hero);
    hero.hp = Math.min(d.maxHp, hero.hp + 12);
    hero.en = Math.min(d.maxEn, hero.en + 5);
    if (typeof logMsg === 'function') logMsg(`Новый уровень: ${hero.lvl}!`, '#facc15');
  }
}
function addStatXp(hero, key, amount) {
  if (!STAT_KEYS.includes(key) || hero.statPlus[key] >= 15 || amount <= 0) return;
  hero.statXp[key] += amount;
  while (hero.statPlus[key] < 15 && hero.statXp[key] >= getNextStatXp(hero.statPlus[key])) {
    hero.statXp[key] -= getNextStatXp(hero.statPlus[key]);
    hero.statPlus[key]++;
    hero.stats[key]++;
    if (typeof logMsg === 'function') logMsg(`Характеристика выросла: ${STAT_NAMES[key]} (${hero.stats[key]})`, '#4ade80');
  }
}

function onHeroAction(hero, type, payload = {}) {
  const d = getDerivedStats(hero);
  const enBeforeLow = hero.en < d.maxEn * 0.5;

  if (type === 'move' || type === 'skill') {
    const wholeKg = Math.floor(d.weight);
    for (let i = 0; i < wholeKg; i++) if (Math.random() < 0.10) addStatXp(hero, 'con', 1);
    if (enBeforeLow) addStatXp(hero, 'ath', 1);
  }
  if (type === 'phys_hit') addStatXp(hero, 'str', 1);
  if (type === 'mag_cast') addStatXp(hero, 'int', 1);
  if (type === 'combo' && (payload.runes || 0) >= 4) addStatXp(hero, 'elo', payload.runes);
  if (type === 'contract') addStatXp(hero, 'cha', 15);
  if (type === 'evade') addStatXp(hero, 'dex', 1);
  if (type === 'crit') addStatXp(hero, 'itu', 2);
}

function addColdness(hero, targetLvl = 5) {
  const gain = targetLvl < 5 ? 2 : 1;
  hero.cold = Math.min(10, hero.cold + gain);
  if (typeof logMsg === 'function') logMsg(`Хладнокровие выросло до ${hero.cold}/10`, '#ef4444');
  if (hero.cold >= 10) {
    hero.permadeath = true;
    if (typeof logMsg === 'function') logMsg('ВНИМАНИЕ: Хладнокровие достигло 10! Следующая смерть — окончательная.', '#dc2626');
  }
}

function applyIncomingDamage(hero, rawDmg, dmgType = 'phys', hitAcc = 100, critChance = 5, critMult = 1.2) {
  const d = getDerivedStats(hero);
  const hitChance = d.evasion < 0
    ? hitAcc + Math.abs(d.evasion)
    : Math.max(5, hitAcc * (100 / (100 + d.evasion * 1.5)));

  if (Math.random() * 100 > hitChance) {
    onHeroAction(hero, 'evade');
    return { hit: false, dmg: 0, crit: false };
  }

  let dmg = rawDmg;
  if (dmgType === 'phys') dmg = Math.max(0, dmg - d.physDef);
  else if (dmgType === 'mag') dmg = Math.max(0, dmg * (1 - Math.min(25, d.magDef) * 0.04));
  else if (dmgType === 'rot') dmg = Math.max(0, dmg * (1 - Math.min(20, d.rotDef) * 0.05));
  else if (dmgType === 'fire') dmg = Math.max(0, dmg - d.fireDef);

  const isCrit = Math.random() * 100 < critChance;
  if (isCrit) dmg *= critMult;
  dmg = Math.round(dmg);

  const hpBeforeLow = hero.hp < d.maxHp * 0.5;
  hero.hp = Math.max(0, hero.hp - dmg);
  if (hpBeforeLow && dmg > 0) addStatXp(hero, 'end', Math.max(1, Math.round(dmg * 0.5)));

  if (dmg > d.maxHp * 0.02) {
    const pen = Math.max(0, (dmg / d.maxHp) * 50 - hero.cold);
    if (pen > 0) hero.wounds.push({ penalty: pen, expiresAt: Date.now() + 60000 });
  }
  return { hit: true, dmg, crit: isCrit, dead: hero.hp <= 0, permadeath: hero.hp <= 0 && hero.cold >= 10 };
}


