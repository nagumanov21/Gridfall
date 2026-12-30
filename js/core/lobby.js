// js/core/lobby.js — Окно выбора режима Лобби
function initLobbyUI() {
  const mount = document.getElementById('lobby-mount');
  if (!mount) return;

  mount.innerHTML = `
    <div id="lobby-screen" class="overlay-screen hidden">
      <div class="s16-card lobby-card">
        <div class="menu-logo-row">
          <img src="icons/uiicons/play.png" alt="">
          <h1 style="font-size:20px;">ЛОББИ</h1>
        </div>
        <div class="s16-div"></div>

        <div class="lobby-btn-list">
          <button id="btn-lobby-create" class="menu-item-btn play-btn">
            <img src="icons/uiicons/online.png" alt=""> Создать лобби
          </button>
          <button id="btn-lobby-join" class="menu-item-btn">
            <img src="icons/uiicons/online.png" alt=""> Войти в лобби
          </button>
          <button id="btn-lobby-arena" class="menu-item-btn">
            <img src="icons/uiicons/online.png" alt=""> Арена
          </button>
          <button id="btn-lobby-back" class="menu-item-btn exit-btn">
            <img src="icons/uiicons/cancel.png" alt=""> Назад
          </button>
        </div>
      </div>
    </div>
  `;

  const lobbyScreen = document.getElementById('lobby-screen');

  // 1. Создать лобби (вход в игровой мир)
  document.getElementById('btn-lobby-create').addEventListener('click', () => {
    lobbyScreen.classList.add('hidden');
    if (typeof startGameWorld === 'function') startGameWorld();
  });

  // 2. Войти в лобби
  document.getElementById('btn-lobby-join').addEventListener('click', () => {
    alert('Раздел «Войти в лобби» в разработке.');
  });

  // 3. Арена
  document.getElementById('btn-lobby-arena').addEventListener('click', () => {
    alert('Режим «Арена» в разработке.');
  });

  // Назад в главное меню
  document.getElementById('btn-lobby-back').addEventListener('click', () => {
    lobbyScreen.classList.add('hidden');
    if (typeof openMainMenu === 'function') openMainMenu();
  });

  // Навигация по окну Лобби с клавиатуры (Стрелки / Ц-Ы + Enter + Esc)
  const lobbyButtons = Array.from(mount.querySelectorAll('.lobby-btn-list .menu-item-btn'));
  let lobbyIdx = 0;

  function highlightLobbyBtn(idx) {
    lobbyButtons.forEach((btn, i) => {
      btn.style.borderColor = (i === idx) ? 'var(--s16-gold)' : '';
    });
  }
  highlightLobbyBtn(lobbyIdx);

  window.addEventListener('keydown', (e) => {
    if (!lobbyScreen || lobbyScreen.classList.contains('hidden')) return;

    if (['ArrowDown', 's', 'S', 'ы', 'Ы'].includes(e.key)) {
      e.preventDefault();
      lobbyIdx = (lobbyIdx + 1) % lobbyButtons.length;
      highlightLobbyBtn(lobbyIdx);
    } else if (['ArrowUp', 'w', 'W', 'ц', 'Ц'].includes(e.key)) {
      e.preventDefault();
      lobbyIdx = (lobbyIdx - 1 + lobbyButtons.length) % lobbyButtons.length;
      highlightLobbyBtn(lobbyIdx);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      lobbyButtons[lobbyIdx]?.click();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      document.getElementById('btn-lobby-back')?.click();
    }
  });
}

function openLobbyScreen() {
  let lobbyScreen = document.getElementById('lobby-screen');
  if (!lobbyScreen) {
    initLobbyUI();
    lobbyScreen = document.getElementById('lobby-screen');
  }
  if (lobbyScreen) lobbyScreen.classList.remove('hidden');
}
