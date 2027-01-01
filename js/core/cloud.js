// js/core/cloud.js — Авторизация, пол персонажа и облачные сохранения
const SUPABASE_URL = 'https://dwyndeejeepifrkiyxnw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_WHSeKZL2QC8JkXUPrRVqvQ_J78IEsvO';

const LOCAL_ACC_KEY = 'gridfall_local_account';
const LOCAL_SAVE_KEY = 'gridfall_local_save';
const DEVICE_OWNER_KEY = 'gridfall_device_owner';

let sbClient = null;
let currentUser = null;
let cloudSaveData = null;
let isGameOnline = false;

function getSbClient() {
  if (!sbClient && window.supabase && SUPABASE_URL.startsWith('http')) {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return sbClient;
}

function getBoundOwnerId() {
  try { return localStorage.getItem(DEVICE_OWNER_KEY); } catch (e) { return null; }
}

function bindDeviceToUser(userId) {
  if (!userId) return;
  try {
    if (!localStorage.getItem(DEVICE_OWNER_KEY)) {
      localStorage.setItem(DEVICE_OWNER_KEY, String(userId));
    }
  } catch (e) {}
}

function setNetBadge(online) {
  isGameOnline = Boolean(online);
  const icon = document.getElementById('net-badge-icon');
  const text = document.getElementById('net-badge-text');
  if (!icon || !text) return;
  icon.src = isGameOnline ? 'icons/uiicons/online.png' : 'icons/uiicons/offline.png';
  text.textContent = isGameOnline ? 'ONLINE' : 'OFFLINE';
  text.style.color = isGameOnline ? '#a7f070' : '#94b0c2';
}

function saveLocalAccount(userObj) {
  if (!userObj) return;
  try {
    localStorage.setItem(LOCAL_ACC_KEY, JSON.stringify({
      id: userObj.id,
      email: userObj.email || '',
      user_metadata: userObj.user_metadata || {}
    }));
  } catch (e) {}
}

function loadLocalAccount() {
  try {
    const raw = localStorage.getItem(LOCAL_ACC_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function loadLocalSave() {
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function withTimeout(promise, ms = 4000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Нет ответа от сервера')), ms))
  ]);
}
async function generateUniqueHeroId(client) {
  for (let i = 0; i < 5; i++) {
    const candidate = String(Math.floor(1 + Math.random() * 999999)).padStart(6, '0');
    if (!client) return candidate;
    try {
      const { data, error } = await withTimeout(
        client.from('saves').select('user_id').eq('save_data->hero->>id', candidate).maybeSingle(),
        2500
      );
      if (error || !data) return candidate;
    } catch (e) {
      return candidate;
    }
  }
  return String(Date.now() % 1000000).padStart(6, '0');
}

// 1. Регистрация -> запись аккаунта и стартового сейва в Supabase -> переход в локальное состояние
async function cloudRegister(heroName, gender, email, password) {
  if (getBoundOwnerId()) {
    throw new Error('На этом устройстве уже создан аккаунт');
  }
  if (!navigator.onLine) {
    throw new Error('Нет подключения к интернету');
  }
  const cleanName = heroName.trim().toUpperCase();
  if (cleanName.length < 2 || cleanName.length > 16) {
    throw new Error('Имя героя: от 2 до 16 символов');
  }

  const client = getSbClient();
  if (!client) throw new Error('Клиент сервера не инициализирован');

  const heroId = await generateUniqueHeroId(client);
  const meta = { hero_name: cleanName, hero_id: heroId, gender: gender || 'male' };

  const { data, error } = await withTimeout(
    client.auth.signUp({ email: email.trim(), password, options: { data: meta } }),
    5000
  );
  if (error) throw error;

  currentUser = data.user;
  bindDeviceToUser(currentUser.id);
  saveLocalAccount(currentUser);

  const initialHero = typeof createHero === 'function'
    ? createHero({ name: cleanName, id: heroId, gender: meta.gender })
    : { name: cleanName, id: heroId, gender: meta.gender, level: 1, xp: 0 };

  const record = { hero_name: cleanName, save_data: { hero: initialHero } };
  cloudSaveData = record;
  try { localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(record)); } catch (e) {}

  try {
    await withTimeout(client.from('saves').upsert({
      user_id: currentUser.id,
      hero_name: cleanName,
      save_data: record.save_data,
      updated_at: new Date().toISOString()
    }), 3500);
  } catch (e) {}

  setNetBadge(false); // Переходим в локальное состояние
  return data;
}

// 2. Вход -> проверка в Supabase -> загрузка в localStorage -> переход в локальное состояние
async function cloudLogin(email, password) {
  if (!navigator.onLine) {
    throw new Error('Нет подключения к интернету');
  }
  const client = getSbClient();
  if (!client) throw new Error('Клиент сервера не инициализирован');

  const { data, error } = await withTimeout(
    client.auth.signInWithPassword({ email: email.trim(), password }),
    5000
  );
  if (error) throw error;

  const boundId = getBoundOwnerId();
  if (boundId && boundId !== String(data.user.id)) {
    await client.auth.signOut();
    throw new Error('Это устройство привязано к другому аккаунту');
  }

  bindDeviceToUser(data.user.id);
  currentUser = data.user;
  saveLocalAccount(currentUser);

  const { data: srvSave } = await withTimeout(
    client.from('saves').select('hero_name, save_data').eq('user_id', currentUser.id).maybeSingle(),
    4000
  );
  if (srvSave) {
    cloudSaveData = srvSave;
    try { localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(srvSave)); } catch (e) {}
  }

  setNetBadge(false); // Переходим в локальное состояние
  return data;
}

// 3. Запуск игры: 0 запросов на сервер, мгновенная загрузка из localStorage
async function cloudTryAutoLogin() {
  const localAcc = loadLocalAccount();
  if (localAcc) {
    currentUser = localAcc;
    const localSave = loadLocalSave();
    if (localSave) cloudSaveData = localSave;
    setNetBadge(false);
    return true;
  }
  setNetBadge(false);
  return false;
}

// 4. Обычное сохранение во время игры — строго локально (без нагрузки на сервер)
function cloudSaveProgress() {
  if (typeof hero === 'undefined' || !hero) return;
  if (!hero.id && currentUser?.user_metadata?.hero_id) {
    hero.id = currentUser.user_metadata.hero_id;
  }
  const payload = {
    hero,
    player: typeof player !== 'undefined' ? { x: player.x, y: player.y, floor: player.floor, z: player.z, dir: player.dir } : {},
    depth: typeof depth !== 'undefined' ? depth : 0
  };
  const saveRecord = { hero_name: hero.name || 'HERO', save_data: payload };
  cloudSaveData = saveRecord;
  try { localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(saveRecord)); } catch (e) {}
}

// 5. Проверка сети при входе в онлайн-режим (Ко-оп лобби, Чат, Обменник, Чемпионы)
async function cloudEnsureOnline() {
  if (!navigator.onLine) {
    throw new Error('Нет подключения к интернету');
  }
  const client = getSbClient();
  if (!client) {
    throw new Error('Сервер недоступен');
  }
  try {
    await withTimeout(client.from('saves').select('user_id').limit(1), 3500);
    setNetBadge(true);
    return client;
  } catch (e) {
    setNetBadge(false);
    throw new Error('Ошибка подключения к серверу: проверьте интернет');
  }
}
