// js/core/lobby.js — Часть 1/4: Константы, описания и состояние
(function () {
  const LOBBY_INFO = {
    solo: {
      title: 'ОДИНОЧНАЯ',
      text: 'Испытайте себя в режиме все против вас одного, но учтите, ваша легенда, не попадет на общее обозрение, ведь никто вас не видел.'
    },
    coop: {
      title: 'КО-ОП',
      text: 'Сразитесь с другими вторженцами, полагаясь на них, или предавая их в самый последний момент. Но помните, живые пишут правила, а мертвые становятся легендой, насколько ярким их был путь, настолько ярко будет светить их звезда в ночном небе.'
    },
    expedition: {
      title: 'ЭКСПЕДИЦИЯ',
      text: 'Стандартный режим, противники, не обучены на сражение. Рекомендуется для практики, но все также остается опасным.'
    },
    invasion: {
      title: 'НАШЕСТВИЕ',
      text: 'Противники в этом режиме настоящий кошмар, а каждое ваше решение влияет на исход.'
    },
    nova: {
      title: 'НОВА',
      text: 'Бесконечный лабиринт, мир меняется постоянно, режим для настоящих легенд, доступно с 25-го уровня, рекомендуется идти в команде, только 1 выход.'
    }
  };

  const state = {
    view: 'main',         // 'main' | 'create' | 'join' | 'room'
    format: 'solo',       // 'solo' | 'coop'
    mode: 'expedition',   // 'expedition' | 'invasion' | 'nova'
    hostId: '',
    players: [],          // до 4 активных игроков [{ id, name, gender, ready, joinedAt }]
    spectators: [],       // наблюдатели (5+ по очереди)
    channel: null,
    tooltipKey: null
  };

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function getSelfPlayer() {
    const h = window.hero || {};
    const meta = (typeof currentUser !== 'undefined' && currentUser?.user_metadata) ? currentUser.user_metadata : {};
    return {
      id: String(h.id || meta.hero_id || '000001').padStart(6, '0'),
      name: String(h.name || meta.hero_name || 'HERO').toUpperCase(),
      gender: h.gender || meta.gender || 'male',
      level: Number(h.level || 1),
      ready: false,
      joinedAt: Date.now()
    };
  }
  function renderTooltip() {
    if (!state.tooltipKey || !LOBBY_INFO[state.tooltipKey]) return '';
    const info = LOBBY_INFO[state.tooltipKey];
    return `
      <div class="lobby-tooltip-box">
        <div class="lobby-tooltip-title">${esc(info.title)}</div>
        <div class="lobby-tooltip-text">${esc(info.text)}</div>
      </div>
    `;
  }

  function renderMainView() {
    return `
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
    `;
  }

  function renderOptionCol(group, key, label, disabled = false) {
    const isSelected = state[group] === key;
    return `
      <div class="lobby-opt-wrap ${isSelected ? 'active' : ''} ${disabled ? 'disabled' : ''}">
        <button type="button"
          class="menu-item-btn lobby-opt-btn ${isSelected ? 'active' : ''}"
          data-group="${group}" data-key="${key}" ${disabled ? 'disabled' : ''}>
          <span>${esc(label)}</span>
        </button>
        <button type="button" class="lobby-about-btn" data-about="${key}" title="Описание">
          <img src="icons/uiicons/about.png" alt="?">
        </button>
      </div>
    `;
  }

  function renderCreateView() {
    const self = getSelfPlayer();
    const novaLocked = self.level < 25;
    if (novaLocked && state.mode === 'nova') state.mode = 'expedition';

    return `
      <div class="menu-logo-row">
        <h1 style="font-size:18px;">СОЗДАНИЕ ЛОББИ</h1>
      </div>
      <div class="s16-div"></div>
      <div class="lobby-sec-label">КОЛ-ВО ИГРОКОВ</div>
      <div class="lobby-opt-row cols-2">
        ${renderOptionCol('format', 'solo', 'Одиночная')}
        ${renderOptionCol('format', 'coop', 'Ко-оп')}
      </div>
      <div class="lobby-sec-label">РЕЖИМ ИГРЫ</div>
      <div class="lobby-opt-row cols-3">
        ${renderOptionCol('mode', 'expedition', 'Экспедиция')}
        ${renderOptionCol('mode', 'invasion', 'Нашествие')}
        ${renderOptionCol('mode', 'nova', novaLocked ? 'Нова [25 ур]' : 'Нова', novaLocked)}
      </div>
      ${renderTooltip()}
      <div class="tos-row-btns" style="margin-top:6px;">
        <button id="btn-create-confirm" class="menu-item-btn play-btn">
          <img src="icons/uiicons/accept.png" alt=""> Создать
        </button>
        <button id="btn-create-cancel" class="menu-item-btn exit-btn">
          <img src="icons/uiicons/cancel.png" alt=""> Отмена
        </button>
      </div>
    `;
  }
  function renderJoinView() {
    return `
      <div class="menu-logo-row">
        <h1 style="font-size:18px;">ВОЙТИ В ЛОББИ</h1>
      </div>
      <div class="s16-div"></div>
      <div class="lobby-sec-label">ВВЕДИТЕ ID ВЛАДЕЛЬЦА ЛОББИ</div>
      <input id="lobby-join-id-input" class="s16-input" type="text" maxlength="6" placeholder="000000" autocomplete="off">
      <div id="lobby-join-status" class="auth-status"></div>
      <div class="tos-row-btns">
        <button id="btn-join-confirm" class="menu-item-btn play-btn">
          <img src="icons/uiicons/accept.png" alt=""> Войти
        </button>
        <button id="btn-join-cancel" class="menu-item-btn exit-btn">
          <img src="icons/uiicons/cancel.png" alt=""> Отмена
        </button>
      </div>
    `;
  }

  function renderRoomView() {
    const self = getSelfPlayer();
    const isHost = state.players[0]?.id === self.id;
    const isPlayer = state.players.some(p => p.id === self.id);
    const hasFreeSlot = state.players.length < 4;
    const modeLabel = LOBBY_INFO[state.mode]?.title || 'ЭКСПЕДИЦИЯ';
    const formatLabel = LOBBY_INFO[state.format]?.title || 'ОДИНОЧНАЯ';

    let slotsHtml = '';
    for (let i = 0; i < 4; i++) {
      const p = state.players[i];
      if (p) {
        const av = p.gender === 'female' ? 'icons/avatars/female.png' : 'icons/avatars/male.png';
        const roleTag = i === 0 ? '★ ' : (p.ready ? '✓ ' : '');
        slotsHtml += `
          <div class="lobby-slot filled ${p.ready || i === 0 ? 'ready' : ''}">
            <div class="lobby-slot-nick">${roleTag}${esc(p.name)}</div>
            <img class="lobby-slot-avatar" src="${av}" alt="">
            <div class="lobby-slot-id">#${esc(p.id)}</div>
          </div>
        `;
      } else {
        slotsHtml += `
          <div class="lobby-slot empty">
            <div class="lobby-slot-nick">ПУСТО</div>
            <div class="lobby-slot-placeholder">?</div>
            <div class="lobby-slot-id">#------</div>
          </div>
        `;
      }
    }

    const specsHtml = state.spectators.length > 0
      ? `<div class="lobby-specs-bar">Наблюдатели (${state.spectators.length}): ${state.spectators.map(s => `${esc(s.name)}#${esc(s.id)}`).join(', ')}</div>`
      : '';

    let controlsHtml = '';
    if (isHost) {
      controlsHtml = `
        <button id="btn-room-start" class="menu-item-btn play-btn">
          <img src="icons/uiicons/accept.png" alt=""> Запуск
        </button>
        <button id="btn-room-leave" class="menu-item-btn exit-btn">
          <img src="icons/uiicons/cancel.png" alt=""> Выйти
        </button>
      `;
    } else if (isPlayer) {
      const me = state.players.find(p => p.id === self.id);
      controlsHtml = `
        <button id="btn-room-ready" class="menu-item-btn ${me?.ready ? 'active' : 'play-btn'}">
          <img src="icons/uiicons/accept.png" alt=""> ${me?.ready ? 'Не готов' : 'Готов'}
        </button>
        <button id="btn-room-leave" class="menu-item-btn exit-btn">
          <img src="icons/uiicons/cancel.png" alt=""> Выйти
        </button>
      `;
    } else {
      controlsHtml = `
        <button id="btn-room-take-slot" class="menu-item-btn play-btn" ${hasFreeSlot ? '' : 'disabled'}>
          <img src="icons/uiicons/accept.png" alt=""> Войти
        </button>
        <button id="btn-room-leave" class="menu-item-btn exit-btn">
          <img src="icons/uiicons/cancel.png" alt=""> Выйти
        </button>
      `;
    }

    return `
      <div class="menu-logo-row">
        <h1 style="font-size:18px;">${esc(formatLabel)} · ${esc(modeLabel)}</h1>
        <div class="lobby-host-badge">ID ЛОББИ: #${esc(state.hostId)}</div>
      </div>
      <div class="s16-div"></div>
      <div class="lobby-slots-grid">${slotsHtml}</div>
      ${specsHtml}
      <div class="tos-row-btns" style="margin-top:8px;">${controlsHtml}</div>
    `;
  }

  function leaveRoomChannel() {
    if (state.channel) {
      try { state.channel.unsubscribe(); } catch (e) {}
      state.channel = null;
    }
    state.players = [];
    state.spectators = [];
    state.hostId = '';
  }

  function syncPresenceState() {
    if (!state.channel) return;
    const raw = state.channel.presenceState();
    const list = [];
    Object.values(raw).forEach(arr => {
      if (Array.isArray(arr) && arr[0]) list.push(arr[0]);
    });
    list.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));

    const active = [];
    const specs = [];
    list.forEach(u => {
      if (!u.isSpectator && active.length < 4) active.push(u);
      else specs.push(u);
    });
    state.players = active;
    state.spectators = specs;
    if (active[0]) state.hostId = active[0].id;
    renderLobby();
  }

  async function joinRoomChannel(hostId, isCreator = false) {
    leaveRoomChannel();
    const self = getSelfPlayer();
    state.hostId = String(hostId).padStart(6, '0');
    self.joinedAt = isCreator ? 0 : Date.now();
    self.isSpectator = !isCreator;
    self.ready = isCreator;

    // Одиночный режим — полностью локально, без обращения к серверу
    if (state.format === 'solo') {
      state.players = [self];
      state.spectators = [];
      state.view = 'room';
      if (typeof setNetBadge === 'function') setNetBadge(false);
      renderLobby();
      return;
    }

    // Ко-оп или вход в лобби — проверяем интернет и подключаемся к серверу
    let client = null;
    try {
      client = typeof cloudEnsureOnline === 'function' ? await cloudEnsureOnline() : getSbClient?.();
    } catch (err) {
      alert(err.message || 'Ошибка подключения к сети');
      return;
    }

    const ch = client.channel('gridfall_lobby_' + state.hostId, {
      config: { presence: { key: self.id } }
    });
    state.channel = ch;

    ch.on('presence', { event: 'sync' }, () => {
      const raw = ch.presenceState();
      const count = Object.keys(raw).length;
      if (!isCreator && self.isSpectator && count <= 4) {
        self.isSpectator = false;
        ch.track(self);
      }
      syncPresenceState();
    });

    ch.on('broadcast', { event: 'start_match' }, () => {
      launchMatch();
    });

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await ch.track(self);
        state.view = 'room';
        renderLobby();
      }
    });
  }

  function launchMatch() {
    const screen = document.getElementById('lobby-screen');
    if (screen) screen.classList.add('hidden');
    window.gridfallMatchConfig = { format: state.format, mode: state.mode, hostId: state.hostId };
    if (typeof startGameWorld === 'function') startGameWorld();
  }

  function renderLobby() {
    const card = document.querySelector('#lobby-screen .lobby-card');
    if (!card) return;
    card.classList.toggle('wide', state.view === 'create' || state.view === 'room');

    if (state.view === 'main') card.innerHTML = renderMainView();
    else if (state.view === 'create') card.innerHTML = renderCreateView();
    else if (state.view === 'join') card.innerHTML = renderJoinView();
    else if (state.view === 'room') card.innerHTML = renderRoomView();

    bindLobbyEvents();
  }

  function bindLobbyEvents() {
    const card = document.querySelector('#lobby-screen .lobby-card');
    if (!card) return;

    card.querySelector('#btn-lobby-create')?.addEventListener('click', () => {
      state.tooltipKey = null;
      state.view = 'create';
      renderLobby();
    });

    card.querySelector('#btn-lobby-join')?.addEventListener('click', () => {
      state.view = 'join';
      renderLobby();
    });

    card.querySelector('#btn-lobby-arena')?.addEventListener('click', () => {
      alert('Режим «Арена» в разработке.');
    });

    card.querySelector('#btn-lobby-back')?.addEventListener('click', () => {
      document.getElementById('lobby-screen')?.classList.add('hidden');
      if (typeof openMainMenu === 'function') openMainMenu();
    });

    card.querySelectorAll('.lobby-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state[btn.dataset.group] = btn.dataset.key;
        renderLobby();
      });
    });

     card.querySelectorAll('.lobby-about-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.tooltipKey = (state.tooltipKey === btn.dataset.about) ? null : btn.dataset.about;
        renderLobby();
      });
    });

    card.addEventListener('click', (e) => {
      if (state.tooltipKey && !e.target.closest('.lobby-about-btn') && !e.target.closest('.lobby-tooltip-box')) {
        state.tooltipKey = null;
        renderLobby();
      }
    });

    card.querySelector('#btn-create-confirm')?.addEventListener('click', async () => {
      const self = getSelfPlayer();
      await joinRoomChannel(self.id, true);
    });

    card.querySelector('#btn-create-cancel')?.addEventListener('click', () => {
      state.view = 'main';
      renderLobby();
    });

    card.querySelector('#btn-join-confirm')?.addEventListener('click', async () => {
      const val = (card.querySelector('#lobby-join-id-input')?.value || '').replace(/\D/g, '');
      const st = card.querySelector('#lobby-join-status');
      if (val.length !== 6) {
        if (st) st.textContent = 'Введите корректный 6-значный ID';
        return;
      }
      state.format = 'coop';
      await joinRoomChannel(val, false);
    });
    card.querySelector('#btn-join-cancel')?.addEventListener('click', () => {
      state.view = 'main';
      renderLobby();
    });

    card.querySelector('#btn-room-start')?.addEventListener('click', () => {
      if (state.channel) state.channel.send({ type: 'broadcast', event: 'start_match', payload: {} });
      launchMatch();
    });

    card.querySelector('#btn-room-ready')?.addEventListener('click', async () => {
      const self = getSelfPlayer();
      const me = state.players.find(p => p.id === self.id);
      if (me && state.channel) {
        me.ready = !me.ready;
        me.isSpectator = false;
        await state.channel.track(me);
      }
    });

    card.querySelector('#btn-room-take-slot')?.addEventListener('click', async () => {
      if (state.players.length >= 4 || !state.channel) return;
      const self = getSelfPlayer();
      self.isSpectator = false;
      self.ready = false;
      await state.channel.track(self);
    });

    card.querySelector('#btn-room-leave')?.addEventListener('click', () => {
      leaveRoomChannel();
      if (typeof setNetBadge === 'function') setNetBadge(false);
      state.view = 'main';
      renderLobby();
    });
  }

  window.initLobbyUI = function () {
    const mount = document.getElementById('lobby-mount');
    if (!mount) return;
    mount.innerHTML = `<div id="lobby-screen" class="overlay-screen hidden"><div class="s16-card lobby-card"></div></div>`;
    state.view = 'main';
    renderLobby();
  };

  window.openLobbyScreen = function () {
    let screen = document.getElementById('lobby-screen');
    if (!screen) {
      window.initLobbyUI();
      screen = document.getElementById('lobby-screen');
    }
    state.view = 'main';
    renderLobby();
    if (screen) screen.classList.remove('hidden');
  };
})();
