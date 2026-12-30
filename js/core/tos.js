// js/core/tos.js — Пользовательское соглашение (ToS)
function initTosUI(onAccepted) {
  const mount = document.getElementById('tos-mount');
  if (!mount) return;

  let tosAccepted = false;
  try { tosAccepted = localStorage.getItem('gridfall_tos_accepted') === 'true'; } catch (e) {}

  if (tosAccepted) {
    if (typeof onAccepted === 'function') onAccepted();
    return;
  }

  mount.innerHTML = `
    <div id="tos-screen" class="overlay-screen">
      <div class="s16-card tos-card">
        <div class="menu-logo-row">
          <img src="icons/uiicons/zicon.png" alt="">
          <h1 style="font-size:20px;">ПОЛЬЗОВАТЕЛЬСКОЕ СОГЛАШЕНИЕ</h1>
        </div>
        <div class="s16-div"></div>

        <!-- УДОБНЫЙ БЛОК ДЛЯ РУЧНОГО РЕДАКТИРОВАНИЯ ТЕКСТА ToS -->
        <div id="tos-text-content" class="tos-body">
          <p><b>1. Бесплатный доступ и пожертвования:</b> GRIDFALL является бесплатной игрой. Любые пожертвования (донаты) вне игры являются исключительно добровольной поддержкой разработки и не дают внутриигровых преимуществ.</p>
          <p><b>2. Аккаунт и онлайн-режим:</b> Для облачного сохранения прогресса создаётся учётная запись. Использование читов, ботов и вмешательство в работу сервера запрещены.</p>
          <p><b>3. Права на проект:</b> Все права на GRIDFALL, код, графику и механики принадлежат автору. Игрок получает право только на личное использование игры.</p>
          <p><b>4. Отказ от гарантий:</b> Игра предоставляется «КАК ЕСТЬ». Администрация не несёт ответственности за потерю прогресса, сбои оборудования или сетевые задержки.</p>
          <div class="tos-font-credit">
            <b>Шрифт:</b> Fusion Pixel Font — Copyright (c) 2022, TakWolf (SIL Open Font License 1.1).
          </div>
        </div>

        <div class="tos-row-btns">
          <button id="btn-tos-accept" class="menu-item-btn play-btn">
            <img src="icons/uiicons/accept.png" alt=""> ПРИНЯТЬ
          </button>
          <button id="btn-tos-decline" class="menu-item-btn exit-btn">
            <img src="icons/uiicons/cancel.png" alt=""> ОТКЛОНИТЬ
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-tos-accept').onclick = () => {
    try { localStorage.setItem('gridfall_tos_accepted', 'true'); } catch (e) {}
    mount.innerHTML = '';
    if (typeof onAccepted === 'function') onAccepted();
  };

  document.getElementById('btn-tos-decline').onclick = () => {
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
    document.body.innerHTML = '<div style="margin:auto;text-align:center;color:#b13e53;padding:20px;"><h2>СОГЛАШЕНИЕ ОТКЛОНЕНО</h2><p style="color:#f4f4f4;font-size:13px;margin-top:8px;">Закройте вкладку.</p></div>';
  };
}
