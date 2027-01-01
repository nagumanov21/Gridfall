// js/core/menu.js — Главное меню игры
let hero = null;

function initMainMenuUI() {
  const mount = document.getElementById('menu-mount');
  if (!mount) return;

  mount.innerHTML = `
    <div id="main-menu-screen" class="overlay-screen hidden">
      <div class="s16-card main-menu-card">
        <div class="menu-zlogo-box">
          <img class="menu-zlogo" src="icons/uiicons/zlogo.png" alt="GRIDFALL">
        </div>


        <div class="menu-btn-list">
          <button id="btn-menu-play" class="menu-item-btn play-btn">
            <img src="icons/uiicons/play.png" alt=""> Лобби
          </button>
          <button id="btn-menu-profile" class="menu-item-btn">
            <img src="icons/uiicons/stats.png" alt=""> Профиль
          </button>
          <button id="btn-menu-quests" class="menu-item-btn">
            <img src="icons/uiicons/forums.png" alt=""> Задания
          </button>
          <button id="btn-menu-inv" class="menu-item-btn">
            <img src="icons/uiicons/inventare.png" alt=""> Инвентарь
          </button>
          <button id="btn-menu-shop" class="menu-item-btn">
            <img src="icons/uiicons/shop.png" alt=""> Обменник
          </button>
          <button id="btn-menu-chat" class="menu-item-btn">
            <img src="icons/uiicons/chat.png" alt=""> Чат
          </button>
          <button id="btn-menu-top" class="menu-item-btn">
            <img src="icons/uiicons/top.png" alt=""> Чемпионы
          </button>
          <button id="btn-menu-settings" class="menu-item-btn">
            <img src="icons/uiicons/settings.png" alt=""> Настройки
          </button>
          <button id="btn-menu-site" class="menu-item-btn">
            <img src="icons/uiicons/forum.png" alt=""> Сайт игры
          </button>
          <button id="btn-menu-exit" class="menu-item-btn exit-btn">
            <img src="icons/uiicons/exit.png" alt=""> Выход
          </button>
        </div>
      </div>
    </div>
  `;
  // Кнопка «Лобби» открывает окно выбора режима
  document.getElementById('btn-menu-play').addEventListener('click', () => {
    document.getElementById('main-menu-screen').classList.add('hidden');
    if (typeof openLobbyScreen === 'function') openLobbyScreen();
  });

  // Кнопка «Профиль» открывает окно персонажа в режиме главного меню
  document.getElementById('btn-menu-profile')?.addEventListener('click', () => {
    if (window.GridfallProfile) {
      window.GridfallProfile.open(hero, 'menu');
    }
  });

  // Кнопка «Сайт игры» открывает страницу Boosty в новой вкладке
  document.getElementById('btn-menu-site')?.addEventListener('click', () => {
    window.open('https://boosty.to/gridfall', '_blank', 'noopener,noreferrer');
  });

  // Заглушки для разделов (сделаем по очереди)
  const wipButtons = [
    'btn-menu-quests', 'btn-menu-inv',
    'btn-menu-shop', 'btn-menu-chat', 'btn-menu-top',
    'btn-menu-settings'
  ];

  wipButtons.forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', () => {
        alert('Раздел «' + btn.textContent.trim() + '» в разработке.');
      });
    }
  });

  wipButtons.forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', () => {
        alert('Раздел «' + btn.textContent.trim() + '» в разработке.');
      });
    }
  });

  // Выход из игры
  document.getElementById('btn-menu-exit').addEventListener('click', () => {
    if (typeof cloudSaveProgress === 'function') cloudSaveProgress();
    try { window.close(); } catch (e) {}
    document.body.innerHTML = '<div style="margin:auto;text-align:center;color:#94b0c2;padding:20px;"><h2>ВЫ ВЫШЛИ ИЗ ИГРЫ</h2><p style="font-size:12px;margin-top:8px;">Прогресс сохранён. Можете закрыть вкладку.</p></div>';
  });
}

function openMainMenu() {
  if (!hero && typeof createHero === 'function') {
    const saved = (typeof cloudSaveData !== 'undefined' && cloudSaveData?.save_data?.hero) || null;
    const meta = (typeof currentUser !== 'undefined' && currentUser?.user_metadata) || {};
    hero = saved ? Object.assign(createHero(), saved) : createHero({
      name: meta.hero_name || 'HERO',
      id: meta.hero_id || '000000',
      gender: meta.gender || 'male'
    });
  }
  const menuScreen = document.getElementById('main-menu-screen');
  if (menuScreen) menuScreen.classList.remove('hidden');
}

