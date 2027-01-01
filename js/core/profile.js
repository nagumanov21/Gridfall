(function () {
  let activeOverlay = null;
  let keyHandler = null;

  function escHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function renderProfileHTML(hero, mode) {
    const d = window.getDerivedStats(hero);
    const isMenu = mode === 'menu';
    const avatarSrc = hero.gender === 'female' ? 'icons/avatars/female.png' : 'icons/avatars/male.png';
    const xpText = d.level >= d.maxLevel ? 'МАКС. УРОВЕНЬ' : `${hero.xp || 0} / ${hero.xpToNext || 100} XP`;
    const weaponName = hero.equipment?.weapon?.name || 'Не экипировано';
    const armorName = hero.equipment?.armor?.name || 'Не экипировано';

    const modulesHtml = (Array.isArray(hero.modules) && hero.modules.length)
      ? hero.modules.map(m => `<span class="gf-module-chip">${escHtml(m.name || m)}</span>`).join('')
      : '<span class="gf-modules-empty">Нет внедрённых модулей</span>';

    const st = hero.stats || {};
    const weightClass = d.overweight > 0 ? 'color: var(--s16-red);' : 'color: var(--s16-green);';
    const moveMs = Math.round((d.moveInterval || 0.5) * 1000);

    return `
      <div class="gf-profile-modal" role="dialog" aria-modal="true">
        <div class="gf-profile-header">
          <img class="gf-profile-avatar" src="${avatarSrc}" alt="Аватар">
          <div class="gf-profile-title">
            <div class="gf-profile-name">${escHtml(hero.name)}<span>#${escHtml(hero.id)}</span></div>
            <div class="gf-profile-lvl">Уровень: <b>${d.level}</b> / ${d.maxLevel} (${xpText})</div>
          </div>
          <button type="button" class="gf-profile-close" id="gfProfileCloseBtn" title="Закрыть [ESC]">
            <img src="icons/uiicons/cancel.png" alt="Закрыть">
          </button>
        </div>

        <div class="gf-profile-grid">
          <div class="gf-profile-box">
            <div class="gf-box-title">ПОКАЗАТЕЛИ</div>
            <div class="gf-stat-row"><span>Здоровье:</span><b>${hero.hp ?? d.maxHp} / ${d.maxHp}</b></div>
            <div class="gf-stat-row"><span>Энергия:</span><b>${Math.floor(hero.en ?? hero.energy ?? d.maxEnergy)} / ${d.maxEnergy}</b></div>
            <div class="gf-stat-row"><span>Восст. энергии:</span><b>+${d.energyRegen} / сек</b></div>
            <div class="gf-stat-row"><span>Физ. урон:</span><b>${d.physDamage}</b></div>
            <div class="gf-stat-row"><span>Маг. урон:</span><b>${d.magDamage}</b></div>
            <div class="gf-stat-row"><span>Точность:</span><b>${d.accuracy}%</b></div>
            <div class="gf-stat-row"><span>Уклонение:</span><b>${d.evasion}</b></div>
            <div class="gf-stat-row"><span>Крит. шанс:</span><b>${d.critChance}%</b></div>
            <div class="gf-stat-row"><span>Крит. урон:</span><b>+${d.critDamage}%</b></div>
            <div class="gf-stat-row"><span>Скорость шага:</span><b>${moveMs} мс</b></div>
            <div class="gf-stat-row"><span>Переносимый вес:</span><b style="${weightClass}">${d.currentWeight} / ${d.maxWeight} кг</b></div>
          </div>

          <div class="gf-profile-col">
            <div class="gf-profile-box">
              <div class="gf-box-title">ЗАЩИТА И СОПРОТИВЛЕНИЯ</div>
              <div class="gf-stat-row"><span>Физ. защита:</span><b>${d.physDefense}</b></div>
              <div class="gf-stat-row"><span>Маг. защита:</span><b>${d.magDefense}</b></div>
              <div class="gf-stat-row"><span>Защита от огня:</span><b>${d.fireDefense}</b></div>
              <div class="gf-stat-row"><span>Защита от льда:</span><b>${d.iceDefense}</b></div>
              <div class="gf-stat-row"><span>Защита от порчи:</span><b>${d.blightDefense}</b></div>
              <div class="gf-stat-row"><span>Защита от яда:</span><b>${d.poisonDefense}</b></div>
            </div>
            <div class="gf-profile-box">
              <div class="gf-box-title">ОДЕТОЕ СНАРЯЖЕНИЕ</div>
              <div class="gf-stat-row"><span>Оружие:</span><b>${escHtml(weaponName)}</b></div>
              <div class="gf-stat-row"><span>Броня:</span><b>${escHtml(armorName)}</b></div>
            </div>
          </div>
        </div>

        ${isMenu ? `
          <div class="gf-profile-box gf-modules-box">
            <div class="gf-box-title">ВНЕДРЁННЫЕ МОДУЛИ</div>
            <div class="gf-modules-list">${modulesHtml}</div>
          </div>

          <div class="gf-profile-box gf-stats-footer">
            <div class="gf-box-title">СТАТИСТИКА (ТЕКУЩАЯ ЖИЗНЬ)</div>
            <div class="gf-stats-grid">
              <div class="gf-stat-row"><span>Пройдено экспедиций:</span><b>${st.expeditionsCompleted || 0}</b></div>
              <div class="gf-stat-row"><span>Макс. ур. экспедиции:</span><b>${st.maxExpeditionLevel || 0}</b></div>
              <div class="gf-stat-row"><span>Пройдено нашествий:</span><b>${st.invasionsCompleted || 0}</b></div>
              <div class="gf-stat-row"><span>Макс. ур. нашествия:</span><b>${st.maxInvasionLevel || 0}</b></div>
              <div class="gf-stat-row"><span>Выполнено контрактов:</span><b>${st.contractsCompleted || 0}</b></div>
              <div class="gf-stat-row"><span>Убито других игроков:</span><b>${st.playersKilled || 0}</b></div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function closeProfile() {
    if (activeOverlay) {
      activeOverlay.remove();
      activeOverlay = null;
    }
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler, true);
      keyHandler = null;
    }
  }

  function openProfile(hero, mode = 'menu') {
    closeProfile();
    const targetHero = hero || window.hero || window.player || window.createHero?.();
    if (!targetHero) return;

    const overlay = document.createElement('div');
    overlay.className = 'gf-profile-overlay';
    overlay.innerHTML = renderProfileHTML(targetHero, mode);
    document.body.appendChild(overlay);
    activeOverlay = overlay;

    overlay.querySelector('#gfProfileCloseBtn')?.addEventListener('click', closeProfile);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeProfile();
    });

    keyHandler = (e) => {
      if (e.key === 'Escape' || e.code === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeProfile();
      }
    };
    window.addEventListener('keydown', keyHandler, true);
  }

  window.GridfallProfile = {
    open: openProfile,
    close: closeProfile,
    isOpen: () => Boolean(activeOverlay)
  };
})();
