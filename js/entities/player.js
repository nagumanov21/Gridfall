/* js/entities/player.js — Часть 1/2 */
(function () {
  const MAX_LEVEL = 25;
  const XP_PER_LEVEL = 100;

  function createDefaultStats() {
    return {
      expeditionsCompleted: 0,
      maxExpeditionLevel: 0,
      invasionsCompleted: 0,
      maxInvasionLevel: 0,
      contractsCompleted: 0,
      playersKilled: 0
    };
  }

  function createHero(options = {}) {
    const hero = {
      name: (options.name || 'HERO').toUpperCase(),
      id: String(options.id || '000000').padStart(6, '0'),
      gender: options.gender === 'female' ? 'female' : 'male',
      level: 1,
      xp: 0,
      xpToNext: XP_PER_LEVEL,
      attributes: { str: 5, agi: 5, con: 5, int: 5 },
      equipment: { weapon: null, armor: null },
      inventory: [],
      warehouse: [],
      modules: [],
      buffs: [],
      stats: createDefaultStats(),
      hp: 0,
      maxHp: 0,
      energy: 0,
      maxEnergy: 0
    };
    const d = getDerivedStats(hero);
    hero.maxHp = hero.hp = d.maxHp;
    hero.maxEnergy = hero.energy = d.maxEnergy;
    return hero;
  }

  function resetHeroPermadeath(hero) {
    if (!hero) return createHero();
    const fresh = createHero({ name: hero.name, id: hero.id, gender: hero.gender });
    Object.assign(hero, fresh);
    return hero;
  }

  function collectModifiers(hero) {
    hero = hero || {};
    const mods = {
      str: 0, agi: 0, con: 0, int: 0,
      maxHpFlat: 0, maxHpPct: 0, maxEnergyFlat: 0, maxEnergyPct: 0,
      energyRegenFlat: 0, energyRegenPct: 0, accuracyFlat: 0, evasionFlat: 0,
      critChanceFlat: 0, critDmgFlat: 0, physDmgFlat: 0, physDmgPct: 0,
      magDmgFlat: 0, magDmgPct: 0, physDefFlat: 0, magDefFlat: 0,
      fireDefFlat: 0, iceDefFlat: 0, blightDefFlat: 0, poisonDefFlat: 0,
      carryWeightFlat: 0, moveDelayFlat: 0,
      zeroMagDamage: false
    };
    const add = (src) => {
      if (!src) return;
      for (const k of Object.keys(mods)) {
        if (k === 'zeroMagDamage') { if (src.zeroMagDamage) mods.zeroMagDamage = true; }
        else if (typeof src[k] === 'number') mods[k] += src[k];
      }
      if (Array.isArray(src.modules)) {
        src.modules.forEach(itemMod => add(itemMod?.mods || itemMod));
      }
    };
    add(hero.equipment?.weapon);
    add(hero.equipment?.armor);
    (hero.modules || []).forEach(m => add(m?.mods || m));
    (hero.buffs || []).forEach(b => add(b?.mods || b));
    return mods;
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function calcWeight(hero) {
    if (!hero) return 0;
    let w = (hero.equipment?.weapon?.weight || 0) + (hero.equipment?.armor?.weight || 0);
    for (const it of (hero.inventory || [])) {
      if (it && typeof it.weight === 'number') w += it.weight * (it.count || 1);
    }
    return Math.round(w * 10) / 10;
  }

  function getDerivedStats(hero) {
    hero = hero || {};
    const lvl = clamp(Number(hero.level) || 1, 1, MAX_LEVEL);
    const a = hero.attributes || { str: 5, agi: 5, con: 5, int: 5 };
    const m = collectModifiers(hero);

    const str = Math.max(1, (a.str ?? 5) + m.str);
    const agi = Math.max(1, (a.agi ?? 5) + m.agi);
    const con = Math.max(1, (a.con ?? 5) + m.con);
    const int = Math.max(1, (a.int ?? 5) + m.int);

    const maxHp = Math.max(1, Math.round((80 + lvl * 25 + con * 14 + m.maxHpFlat) * (1 + m.maxHpPct / 100)));
    const maxEnergy = Math.max(1, Math.round((40 + lvl * 8 + int * 4 + m.maxEnergyFlat) * (1 + m.maxEnergyPct / 100)));
    const energyRegen = Math.max(0, Math.round((2 + int * 0.6 + con * 0.4 + m.energyRegenFlat) * (1 + m.energyRegenPct / 100) * 10) / 10);

    const accuracy = clamp(Math.round(100 + m.accuracyFlat), 0, 100);
    const evasion = clamp(Math.round(agi + m.evasionFlat), 0, 80);
    const critChance = clamp(Math.round((agi * 1.5 + m.critChanceFlat) * 10) / 10, 0, 100);
    const critDamage = Math.max(0, Math.round(30 + str * 4 + m.critDmgFlat));

    const physDamage = Math.max(1, Math.round((str * 2 + m.physDmgFlat) * (1 + m.physDmgPct / 100)));
    const magDamage = m.zeroMagDamage
      ? 0
      : Math.max(1, Math.round((int * 2 + m.magDmgFlat) * (1 + m.magDmgPct / 100)));

    const physDefense = clamp(Math.round(m.physDefFlat), 0, 90);
    const magDefense = clamp(Math.round(m.magDefFlat), 0, 100);
    const fireDefense = clamp(Math.round(m.fireDefFlat), 0, 100);
    const iceDefense = clamp(Math.round(m.iceDefFlat), 0, 100);
    const blightDefense = clamp(Math.round(m.blightDefFlat), 0, 100);
    const poisonDefense = clamp(Math.round(m.poisonDefFlat), 0, 100);

    const maxWeight = Math.max(10, Math.round((36 + lvl * 4 + m.carryWeightFlat) * 10) / 10);
    const currentWeight = calcWeight(hero);
    const overweight = Math.max(0, currentWeight - maxWeight);
    const moveInterval = Math.max(0.15, Math.round((0.5 + m.moveDelayFlat + Math.floor(overweight) * 0.1) * 100) / 100);

    return {
      level: lvl, maxLevel: MAX_LEVEL, maxHp, maxEnergy, energyRegen,
      accuracy, evasion, critChance, critDamage, physDamage, magDamage,
      physDefense, magDefense, fireDefense, iceDefense, blightDefense, poisonDefense,
      currentWeight, maxWeight, overweight, moveInterval
    };
  }

  function addHeroXp(hero, amount) {
    if (!hero || hero.level >= MAX_LEVEL) return false;
    hero.xp = (hero.xp || 0) + Math.max(0, Math.floor(amount));
    let up = false;
    while (hero.xp >= XP_PER_LEVEL && hero.level < MAX_LEVEL) {
      hero.xp -= XP_PER_LEVEL;
      hero.level += 1;
      up = true;
    }
    hero.xpToNext = hero.level >= MAX_LEVEL ? 0 : XP_PER_LEVEL;
    if (hero.level >= MAX_LEVEL) hero.xp = 0;
    if (up) {
      const d = getDerivedStats(hero);
      hero.hp = Math.min(d.maxHp, (hero.hp || 0) + Math.max(0, d.maxHp - hero.maxHp));
      hero.maxHp = d.maxHp;
      hero.maxEnergy = hero.energy = d.maxEnergy;
    }
    return up;
  }

  const calcHitChance = (acc, eva) => clamp(acc - clamp(eva, 0, 80) * 0.5, 5, 100);
  const calcFinalDamage = (dmg, crit, critDmg, def, isMag = false) => {
    const d = clamp(def, 0, isMag ? 100 : 90);
    return d >= 100 ? 0 : Math.max(1, Math.round(dmg * (crit ? 1 + critDmg / 100 : 1) * (1 - d / 100)));
  };

  window.GridfallPlayer = { MAX_LEVEL, XP_PER_LEVEL, createHero, resetHeroPermadeath, getDerivedStats, addHeroXp, calcHitChance, calcFinalDamage };
  window.createHero = createHero;
  window.getDerivedStats = getDerivedStats;
})();
