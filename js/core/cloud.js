// js/core/cloud.js — Авторизация, пол персонажа и облачные сохранения
const SUPABASE_URL = 'https://dwyndeejeepifrkiyxnw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR3eW5kZWVqZWVwaWZya2l5eG53Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NzkyNTIsImV4cCI6MjExNDA1NTI1Mn0.1BPqSQi5UTh0dbu07mzAg5KuRhqD8RdT1Q4LwbXTcTs';

const LOCAL_ACC_KEY = 'gridfall_local_account';
const LOCAL_SAVE_KEY = 'gridfall_local_save';
const DEVICE_OWNER_KEY = 'gridfall_device_owner';

const sbClient = (window.supabase && SUPABASE_URL.startsWith('http'))
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

let currentUser = null;
let cloudSaveData = null;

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

function setNetBadge(isOnline) {
  const icon = document.getElementById('net-badge-icon');
  const text = document.getElementById('net-badge-text');
  if (!icon || !text) return;
  icon.src = isOnline ? 'icons/uiicons/online.png' : 'icons/uiicons/offline.png';
  text.textContent = isOnline ? 'ONLINE' : 'OFFLINE';
  text.style.color = isOnline ? '#a7f070' : '#94b0c2';
}

function saveLocalAccount(userObj) {
  if (!userObj) return;
  try {
    localStorage.setItem(LOCAL_ACC_KEY, JSON.stringify({
      id: userObj.id || ('local_' + Date.now()),
      email: userObj.email || '',
      user_metadata: userObj.user_metadata || {}
    }));
  } catch (e) {}
}

function loadLocalAccount() {
  try {
    const raw = localStorage.getItem(LOCAL_ACC_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function loadLocalSave() {
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function withTimeout(promise, ms = 3500) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Таймаут сервера')), ms))
  ]);
}

async function generateUniqueHeroId() {
  for (let i = 0; i < 5; i++) {
    const candidate = String(Math.floor(1 + Math.random() * 999999)).padStart(6, '0');
    if (!sbClient) return candidate;
    try {
      const { data, error } = await withTimeout(
        sbClient.from('saves').select('user_id').eq('save_data->hero->>id', candidate).maybeSingle(),
        2500
      );
      if (error) return candidate; // Если таблица закрыта RLS/403 — не тормозим регистрацию
      if (!data) return candidate;
    } catch (e) {
      return candidate;
    }
  }
  return String(Date.now() % 1000000).padStart(6, '0');
}


async function cloudRegister(heroName, gender, email, password) {
  const boundId = getBoundOwnerId();
  if (boundId) {
    throw new Error('На этом устройстве уже создан аккаунт (мультиаккаунты запрещены)');
  }

  const cleanName = heroName.trim().toUpperCase();
  if (cleanName.length < 2 || cleanName.length > 16) {
    throw new Error('Имя героя: от 2 до 16 символов');
  }
  const heroId = await generateUniqueHeroId();
  const meta = { hero_name: cleanName, hero_id: heroId, gender: gender || 'male' };
  if (!sbClient) {
    currentUser = { id: 'local_' + Date.now(), email: email.trim(), user_metadata: meta };
    bindDeviceToUser(currentUser.id);
    saveLocalAccount(currentUser);
    setNetBadge(false);
    return { user: currentUser, session: true };
  }

  const { data, error } = await withTimeout(
    sbClient.auth.signUp({
      email: email.trim(),
      password,
      options: { data: meta }
    }),
    4000
  );
  if (error) throw error;

  currentUser = data.user;
  bindDeviceToUser(currentUser.id);
  saveLocalAccount(currentUser);
  setNetBadge(!!currentUser);
  return data;
}

async function cloudLogin(email, password) {
  if (!sbClient) throw new Error('Сервер не настроен');

  const { data, error } = await sbClient.auth.signInWithPassword({
    email: email.trim(),
    password
  });
  if (error) throw error;

  const boundId = getBoundOwnerId();
  if (boundId && boundId !== String(data.user.id)) {
    await sbClient.auth.signOut();
    throw new Error('Это устройство привязано к другому аккаунту');
  }

  bindDeviceToUser(data.user.id);
  currentUser = data.user;
  saveLocalAccount(currentUser);
  setNetBadge(true);
  await cloudLoadProgress();
  return data;
}

async function cloudTryAutoLogin() {
  if (sbClient) {
    try {
      const { data } = await sbClient.auth.getSession();
      if (data && data.session && data.session.user) {
        currentUser = data.session.user;
        bindDeviceToUser(currentUser.id);
        saveLocalAccount(currentUser);
        setNetBadge(true);
        await cloudLoadProgress();
        return true;
      }
    } catch (e) {}
  }

  const localAcc = loadLocalAccount();
  if (localAcc) {
    currentUser = localAcc;
    setNetBadge(false);
    const localSave = loadLocalSave();
    if (localSave) cloudSaveData = localSave;
    return true;
  }

  setNetBadge(false);
  return false;
}

async function cloudLoadProgress() {
  const localSave = loadLocalSave();
  if (localSave) cloudSaveData = localSave;

  if (!sbClient || !currentUser || String(currentUser.id).startsWith('local_')) {
    return cloudSaveData;
  }

  try {
    const { data, error } = await sbClient
      .from('saves')
      .select('hero_name, save_data')
      .eq('user_id', currentUser.id)
      .maybeSingle();
    if (!error && data) {
      cloudSaveData = data;
      try { localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(data)); } catch (e) {}
    }
  } catch (e) {}

  return cloudSaveData;
}

async function cloudSaveProgress() {
  if (typeof hero === 'undefined' || !hero) return;
  if (!hero.id && currentUser?.user_metadata?.hero_id) {
    hero.id = currentUser.user_metadata.hero_id;
  }

  const payload = {
    hero,
    player: { x: player.x, y: player.y, floor: player.floor, z: player.z, dir: player.dir },
    depth: typeof depth !== 'undefined' ? depth : 0
  };
  const saveRecord = {
    hero_name: hero.name || 'HERO',
    save_data: payload
  };

  cloudSaveData = saveRecord;
  try { localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(saveRecord)); } catch (e) {}

  if (!sbClient || !currentUser || String(currentUser.id).startsWith('local_')) return;
  try {
    await sbClient.from('saves').upsert({
      user_id: currentUser.id,
      hero_name: saveRecord.hero_name,
      save_data: payload,
      updated_at: new Date().toISOString()
    });
  } catch (e) {}
}