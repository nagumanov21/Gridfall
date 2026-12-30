// js/core/auth.js — Регистрация с карточкой персонажа и Вход
function initAuthUI(onAuthSuccess) {
  const container = document.getElementById('auth-mount');
  if (!container) return;

  container.innerHTML = `
    <div id="auth-screen" class="overlay-screen hidden">
      <div class="s16-card auth-card">
        <div class="menu-logo-row">
          <img src="icons/uiicons/zicon.png" alt="">
          <h1 id="auth-title" style="font-size:22px;">РЕГИСТРАЦИЯ</h1>
        </div>
        <div class="s16-div"></div>

        <!-- Блок регистрации -->
        <div id="reg-only-fields" class="auth-reg-block">
          <div class="gender-pick-row">
            <button id="gender-male" class="gender-btn active" type="button">
              <img src="icons/avatars/male.png" alt="М">
              <span>МУЖСКОЙ</span>
            </button>
            <button id="gender-female" class="gender-btn" type="button">
              <img src="icons/avatars/female.png" alt="Ж">
              <span>ЖЕНСКИЙ</span>
            </button>
          </div>

          <!-- Карточка героя в рамке craft.png -->
          <div class="hero-preview-card">
            <img id="preview-avatar" class="hero-preview-avatar" src="icons/avatars/male.png" alt="">
            <div class="hero-preview-info">
              <div id="preview-name" class="hero-preview-name">HERO#??????</div>
              <div class="hero-preview-class">Класс: Вторженец</div>
            </div>
            <div id="preview-rip" class="rip-stamp hidden">[R.I.P]</div>
          </div>

          <input id="auth-name" class="s16-input" type="text" placeholder="Имя героя (2-16 символов)" maxlength="16">
        </div>

        <form id="auth-form" class="auth-form">
          <input id="auth-email" class="s16-input" type="email" placeholder="Почта (Email)" required autocomplete="email">
          <input id="auth-pass" class="s16-input" type="password" placeholder="Пароль (мин. 6 символов)" required minlength="6" autocomplete="current-password">
          <div id="auth-status" class="auth-status"></div>

          <button id="btn-auth-switch-top" class="menu-item-btn" type="button">
            УЖЕ ЗАРЕГИСТРИРОВАНЫ?
          </button>

          <button id="btn-auth-main" class="menu-item-btn play-btn" type="submit">
            <img src="icons/uiicons/accept.png" alt=""> РЕГИСТРАЦИЯ
          </button>

          <button id="btn-auth-switch-bottom" class="menu-item-btn hidden" type="button">
            РЕГИСТРАЦИЯ
          </button>

          <button id="btn-auth-exit" class="menu-item-btn exit-btn" type="button">
            <img src="icons/uiicons/exit.png" alt=""> ВЫХОД
          </button>
        </form>
      </div>
    </div>
  `;

  let authMode = 'reg';
  let selectedGender = 'male';

  const authScreen = document.getElementById('auth-screen');
  const authTitle = document.getElementById('auth-title');
  const regOnlyFields = document.getElementById('reg-only-fields');
  const btnMale = document.getElementById('gender-male');
  const btnFemale = document.getElementById('gender-female');
  const previewAvatar = document.getElementById('preview-avatar');
  const previewName = document.getElementById('preview-name');
  const previewRip = document.getElementById('preview-rip');
  const nameInput = document.getElementById('auth-name');
  const btnSwitchTop = document.getElementById('btn-auth-switch-top');
  const btnMain = document.getElementById('btn-auth-main');
  const btnSwitchBottom = document.getElementById('btn-auth-switch-bottom');
  const statusBox = document.getElementById('auth-status');

  function updateCardPreview() {
    const raw = nameInput.value.trim().toUpperCase();
    previewName.textContent = (raw || 'HERO') + '#??????';
    previewAvatar.src = selectedGender === 'female' ? 'icons/avatars/female.png' : 'icons/avatars/male.png';
  }

  nameInput.addEventListener('input', updateCardPreview);

  function setMode(mode) {
    authMode = mode;
    statusBox.textContent = '';
    if (mode === 'reg') {
      authTitle.textContent = 'РЕГИСТРАЦИЯ';
      regOnlyFields.classList.remove('hidden');
      nameInput.required = true;
      btnSwitchTop.classList.remove('hidden');
      btnMain.innerHTML = '<img src="icons/uiicons/accept.png" alt=""> РЕГИСТРАЦИЯ';
      btnSwitchBottom.classList.add('hidden');
    } else {
      authTitle.textContent = 'ВХОД';
      regOnlyFields.classList.add('hidden');
      nameInput.required = false;
      btnSwitchTop.classList.add('hidden');
      btnMain.innerHTML = '<img src="icons/uiicons/accept.png" alt=""> ВОЙТИ';
      btnSwitchBottom.classList.remove('hidden');
    }
  }

  btnMale.addEventListener('click', () => {
    selectedGender = 'male';
    btnMale.classList.add('active');
    btnFemale.classList.remove('active');
    updateCardPreview();
  });

  btnFemale.addEventListener('click', () => {
    selectedGender = 'female';
    btnFemale.classList.add('active');
    btnMale.classList.remove('active');
    updateCardPreview();
  });

  btnSwitchTop.addEventListener('click', () => setMode('login'));
  btnSwitchBottom.addEventListener('click', () => setMode('reg'));

  document.getElementById('btn-auth-exit').addEventListener('click', () => {
    try { window.close(); } catch (e) {}
    document.body.innerHTML = '<div style="margin:auto;text-align:center;color:#94b0c2;padding:20px;"><h2>ВЫ ВЫШЛИ ИЗ ИГРЫ</h2><p style="font-size:12px;margin-top:8px;">Можете закрыть вкладку.</p></div>';
  });

  document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('auth-email').value;
    const pass = document.getElementById('auth-pass').value;
    const heroName = nameInput.value;

    btnMain.disabled = true;
    statusBox.style.color = '#73eff7';
    statusBox.textContent = 'Подключение к серверу...';

    try {
      if (authMode === 'reg') {
        const res = await cloudRegister(heroName, selectedGender, email, pass);
        if (!res.session) {
          statusBox.style.color = '#a7f070';
          statusBox.textContent = 'Отключите Confirm email в Supabase или подтвердите почту.';
          btnMain.disabled = false;
          return;
        }
        // Показываем присвоенный 6-значный ID и штамп [R.I.P] на карточке
        const assignedId = res.user?.user_metadata?.hero_id || '000000';
        previewName.textContent = (heroName.trim().toUpperCase() || 'HERO') + '#' + assignedId;
        previewRip.classList.remove('hidden');
        statusBox.style.color = '#a7f070';
        statusBox.textContent = `Аккаунт создан! Паспорт: #${assignedId}`;
        await new Promise((r) => setTimeout(r, 1200));
      } else {
        await cloudLogin(email, pass);
      }

      authScreen.classList.add('hidden');
      if (typeof onAuthSuccess === 'function') onAuthSuccess();
    } catch (err) {
      statusBox.style.color = '#ef7d57';
      statusBox.textContent = err.message || 'Ошибка авторизации';
    } finally {
      btnMain.disabled = false;
    }
  });

  setMode('reg');
}

function openAuthScreen() {
  const authScreen = document.getElementById('auth-screen');
  if (authScreen) authScreen.classList.remove('hidden');
}
