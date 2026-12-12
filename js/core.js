"use strict";
/* ================= core: Supabase, store, realtime, outbox ================= */
const SB_URL = 'https://lnvhyqybbzcjctvssgim.supabase.co';
const SB_KEY = 'sb_publishable_QjfIROha0_zVmvqxSkX2pA_cFe81z-K';
let sb = null;

const S = {
  authUid: null, me: null, profile: null, settings: {}, keyHash: null,
  dialogs: new Map(),          // chatId -> dialog row from get_dialogs
  profiles: new Map(),         // id -> v_profiles row
  chats: new Map(),            // chatId -> message store
  members: new Map(),          // chatId -> [chat_members rows]
  pins: new Map(),             // chatId -> [pinned rows]
  typing: new Map(),           // chatId -> Map(userId -> expiresAt)
  online: new Set(),
  active: null, archiveView: false, search: '',
  outbox: [],
};

const ERR = {
  USERNAME_OCCUPIED: 'Это имя пользователя уже занято.', PINNED_LIMIT: 'Можно закрепить не больше 5 чатов (с MonoGram Premium — 10).',
  FOLDERS_LIMIT: 'Можно создать не больше 10 папок.', PREMIUM_REQUIRED: 'Это доступно только с MonoGram Premium.', PAID_MESSAGE_NOT_ENOUGH: 'не хватает звёзд, чтобы написать этому человеку.', KEY_LENGTH: 'Пароль должен быть от 12 до 128 символов.',
  KEY_WEAK: 'Этот пароль уже используется. Придумайте другой.', KEY_INVALID: 'Неверный пароль переноса.',
  FLOOD_WAIT: 'Слишком много попыток. Подождите час.', CHAT_WRITE_FORBIDDEN: 'Вы не можете писать в этот чат.',
  EDIT_TIME_EXPIRED: 'Сообщение можно изменить только в течение 48 часов.', MESSAGE_EMPTY: 'Сообщение не может быть пустым.',
  FORBIDDEN: 'Недостаточно прав.', TITLE_EMPTY: 'Введите название.', NO_FORWARDS: 'В этом чате запрещена пересылка.',
  MESSAGE_NOT_FOUND: 'Сообщение не найдено.', STARS_NOT_ENOUGH: 'Недостаточно звёзд.', STARS_NEW_ACCOUNT: 'Дарить звёзды можно через 3 дня после регистрации.', STARS_DAY_LIMIT: 'Лимит на сегодня: другим можно отдать до 1 000 ⭐ в день (с Premium — до 2 500 ⭐).', STARS_PEER_LIMIT: 'Этот человек уже получил сегодня максимум звёзд (3 000 ⭐). Попробуйте завтра.', FREE_SPIN_USED: 'Бесплатный спин уже был сегодня.', ROCKET_NOT_ACTIVE: 'Раунд уже закончился.', ROCKET_NOT_STARTED: 'Ракета ещё не взлетела.', NUMBER_UNAVAILABLE: 'Этот номер уже арендован.', VERIFIER_NO_STARS: 'Этот аккаунт не работает со звёздами.', VERIFY_ALREADY: 'Уже верифицирован.', VERIFY_PENDING: 'Предложение уже отправлено и ждёт ответа.', VERIFY_NOT_OWNER: 'Верифицировать группу или канал может только владелец.', VERIFY_BAD_TARGET: 'Этому аккаунту нельзя предложить верификацию.', VERIFY_OFFER_EXPIRED: 'Предложение больше не действует.', PUBLIC_CHANNELS_LIMIT: 'Публичных каналов (с @именем) можно иметь до 10, с MonoGram Premium — до 20. Частные — без ограничений.', PUBLIC_GROUPS_LIMIT: 'Публичных групп (с @именем) можно иметь до 10, с MonoGram Premium — до 20. Частные — без ограничений.',
  PEER_SERVICE: 'Этому аккаунту нельзя написать.', GIFT_USED: 'Подарок уже получен.', GIFT_NOT_FOUND: 'Подарок не найден.', CODE_INVALID: 'Неверный или устаревший код.',
  PREMIUM_REQUIRED: 'Нужен MonoGram Premium.', NUMBER_NOT_YOURS: 'Это не ваш номер.', BAD_BET: 'Неверная ставка.', BAD_AMOUNT: 'Неверная сумма.', BAD_PLAN: 'Неверный тариф.', USER_NOT_FOUND: 'Пользователь не найден.', NOT_AUTHENTICATED: 'Нет сессии.',
};
function errText(e) {
  const m = (e && (e.message || e.msg || e.error_description)) || String(e);
  for (const k in ERR) if (m.includes(k)) return ERR[k];
  if (/USERNAMES_LIMIT/.test(m)) return S.profile && S.profile.premium ? 'Можно занять не больше 40 имён.' : 'Можно занять не больше 20 имён. С MonoGram Premium — до 40.';
  if (/USERNAME_INVALID/.test(m)) return 'Имя: 5–32 символа, латиница, цифры и _, начинается с буквы.';
  if (/check constraint.*username|profiles_username_check|chats_username_check/i.test(m)) return 'Имя пользователя: 5–32 символа, латиница, цифры и _, начинается с буквы.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Нет соединения с сервером.';
  return m;
}
async function rpc(name, args) {
  const { data, error } = await sb.rpc(name, args || {});
  if (error) throw error; return data;
}

/* ---------- profiles ---------- */
async function loadProfiles(ids, force) {
  ids = [...new Set(ids.filter(id => id && (force || !S.profiles.has(id))))];
  if (!ids.length) return;
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await sb.from('v_profiles').select('*').in('id', ids.slice(i, i + 100));
    (data || []).forEach(p => S.profiles.set(p.id, p));
  }
}
function profName(p, short) {
  if (!p) return 'Удалённый аккаунт';
  if (p.id === S.me && short === 'me') return 'Вы';
  const cf = p.is_contact && (p.contact_first_name || p.contact_last_name);
  const f = cf ? p.contact_first_name : p.first_name, l = cf ? p.contact_last_name : p.last_name;
  return short === true ? (f || l) : [f, l].filter(Boolean).join(' ');
}
function avatarUrl(path) { return path ? `${SB_URL}/storage/v1/object/public/avatars/${String(path).split('#')[0]}` : null; }

/* ---------- dialogs ---------- */
function dlgTitle(d) {
  if (!d) return '';
  if (d.chat.type === 'saved') return 'Избранное';
  if (d.chat.type === 'private') return profName(S.profiles.get(d.peer_id));
  return d.chat.title;
}
async function loadDialogs() {
  const rows = await rpc('get_dialogs');
  const prev = S.dialogs; S.dialogs = new Map();
  for (const r of rows) S.dialogs.set(r.chat.id, Object.assign(prev.get(r.chat.id) || {}, r));
  const ids = rows.map(r => r.peer_id).concat(rows.map(r => r.last_message && r.last_message.sender_id));
  await loadProfiles(ids);
}
// несколько запросов подряд склеиваются в один get_dialogs
let _rdQueue = new Set(), _rdTimer = null, _rdWaiters = [];
function refreshDialog(chatId) {
  _rdQueue.add(chatId);
  return new Promise((res) => {
    _rdWaiters.push(res);
    if (_rdTimer) return;
    _rdTimer = setTimeout(async () => {
      const ids = _rdQueue, waiters = _rdWaiters; _rdQueue = new Set(); _rdWaiters = []; _rdTimer = null;
      try {
        const rows = await rpc('get_dialogs');
        const need = [];
        for (const id of ids) { const r = rows.find(x => x.chat.id === id); if (r) { S.dialogs.set(id, Object.assign(S.dialogs.get(id) || {}, r)); need.push(r.peer_id, r.last_message && r.last_message.sender_id); } }
        await loadProfiles(need);
      } catch (e) { }
      UI.scheduleList(); waiters.forEach(w => w());
    }, 120);
  });
}
const _prQueue = new Set(); let _prTimer = null;
function reloadProfileSoon(id) {
  _prQueue.add(id); if (_prTimer) return;
  _prTimer = setTimeout(async () => { const ids = [..._prQueue]; _prQueue.clear(); _prTimer = null; await loadProfiles(ids, true); if (ids.includes(S.me)) S.profile = S.profiles.get(S.me); UI.scheduleList(); ids.forEach(i => UI.onProfile(i)); }, 400);
}
function isMuted(d) { return d && d.prefs && d.prefs.muted_until && parseTs(d.prefs.muted_until) > Clock.now(); }

/* ---------- message stores ---------- */
function store(chatId) {
  let s = S.chats.get(chatId);
  if (!s) { s = { list: [], byId: new Map(), hasMore: true, loading: false, loaded: false, reactions: new Map() }; S.chats.set(chatId, s); }
  return s;
}
function upsertMsg(m) {
  const s = store(m.chat_id);
  // replace local pending copy
  const pend = s.list.findIndex(x => x.pending && x.client_id === m.client_id && m.sender_id === S.me);
  if (pend >= 0) { const old = s.list[pend]; s.list.splice(pend, 1); s.byId.delete(old.id); m._wasPending = old.id; if (old._preview) m._preview = old._preview; }
  const ex = s.byId.get(m.id);
  if (ex) { Object.assign(ex, m); return { msg: ex, isNew: false }; }
  s.byId.set(m.id, m);
  // по seq; неотправленные — по времени отправки (в часах сервера), чтобы чужое сообщение,
  // написанное позже нашего, вставало после него, а не прыгало выше
  let i = s.list.length; const mt = msgTime(m);
  while (i > 0 && (s.list[i - 1].pending ? (!m.pending && msgTime(s.list[i - 1]) > mt) : (!m.pending && s.list[i - 1].seq > m.seq))) i--;
  s.list.splice(i, 0, m);
  return { msg: m, isNew: true };
}
function msgTime(m) { return m._est || parseTs(m.created_at) || 0; }
async function loadHistory(chatId, before) {
  const s = store(chatId); if (s.loading) return []; s.loading = true;
  try {
    const rows = await rpc('get_history', { p_chat: chatId, p_before: before || null, p_limit: 60 });
    if (rows.length < 60) s.hasMore = false;
    await loadProfiles(rows.map(r => r.sender_id).concat(rows.map(r => r.forward && r.forward.from_user)));
    for (const r of rows) upsertMsg(r);
    await loadReactions(chatId, rows.map(r => r.id));
    s.loaded = true;
    return rows;
  } finally { s.loading = false; }
}
async function loadReactions(chatId, ids) {
  if (!ids.length) return; const s = store(chatId);
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    const { data } = await sb.from('reactions').select('message_id,user_id,emoji,created_at').in('message_id', part);
    part.forEach(id => s.reactions.set(id, []));
    (data || []).forEach(r => s.reactions.get(r.message_id).push(r));
    await loadProfiles((data || []).map(r => r.user_id));
  }
}
async function loadMembers(chatId) {
  const { data } = await sb.from('chat_members').select('*').eq('chat_id', chatId).order('joined_at');
  S.members.set(chatId, data || []);
  await loadProfiles((data || []).map(m => m.user_id));
  return data || [];
}
async function loadPins(chatId) {
  const { data } = await sb.from('pinned_messages').select('*').eq('chat_id', chatId).order('pinned_at', { ascending: false });
  S.pins.set(chatId, data || []);
  const s = store(chatId); const miss = (data || []).filter(p => !s.byId.has(p.message_id)).map(p => p.message_id);
  if (miss.length) { const { data: ms } = await sb.from('messages').select('*').in('id', miss); (ms || []).forEach(m => { if (!s.byId.has(m.id)) s.byId.set(m.id, m); }); }
  return data || [];
}

/* ---------- outbox: optimistic send, retried forever until delivered ---------- */
const Outbox = {
  running: false, wake: null,
  async init() {
    const items = (await IDB.all('outbox')) || [];
    items.sort((a, b) => a.created_at.localeCompare(b.created_at));
    for (const it of items) if (it.owner === S.me) { S.outbox.push(it); this.showLocal(it); }
    this.loop();
  },
  showLocal(it) {
    const m = {
      id: 'local-' + it.client_id, client_id: it.client_id, chat_id: it.chat_id, seq: Infinity, sender_id: S.me,
      kind: it.kind, text: it.text, entities: it.entities, media: it.media, reply_to_id: it.reply_to_id, reply_quote: it.reply_quote,
      created_at: it.created_at, pending: true, _est: parseTs(it.created_at),
    };
    if (it.file) { m._preview = URL.createObjectURL(it.file); }
    if (it.svgText) m._svg = it.svgText;
    upsertMsg(m);
    return m;
  },
  async add(it) {
    it.client_id = uuid(); it.created_at = new Date(Clock.now() + (Clock.lat || 120)).toISOString(); // ≈ момент, когда сообщение дойдёт до сервера it.owner = S.me; it.tries = 0;
    S.outbox.push(it); await IDB.put('outbox', it);
    touchOnline();
    const m = this.showLocal(it);
    UI.onMessage(it.chat_id, m, true, true);
    this.kick();
  },
  kick() { if (this.wake) { this.wake(); this.wake = null; } },
  async loop() {
    if (this.running) return; this.running = true;
    let delay = 1000;
    while (true) {
      const it = S.outbox[0];
      if (!it) { await new Promise(r => this.wake = r); continue; }
      try {
        await this.deliver(it);
        S.outbox.shift(); await IDB.del('outbox', it.client_id); delay = 1000;
      } catch (e) {
        if (OUTBOX_FATAL.test((e && (e.message || e.msg)) || '')) {
          S.outbox.shift(); await IDB.del('outbox', it.client_id);
          const st = store(it.chat_id), lm = st.byId.get('local-' + it.client_id);
          if (lm) { lm.deleted = true; UI.onMessageUpdate(it.chat_id, lm); st.list = st.list.filter(x => x !== lm); st.byId.delete(lm.id); }
          if (typeof Paid !== 'undefined') Paid.cost.delete(it.chat_id);
          toast('Сообщение не отправлено: ' + errText(e)); continue;
        }
        console.warn('send retry', errText(e));
        it.tries++; await IDB.put('outbox', it);
        await Promise.race([sleep(delay), new Promise(r => this.wake = r)]);
        delay = Math.min(delay * 2, 15000);
      }
    }
  },
  async deliver(it) {
    if (it.file && !it.uploaded) {
      const name = (it.media.name || 'file').replace(/[^\w.\-]+/g, '_').slice(-80) || 'file';
      const path = `${it.chat_id}/${it.client_id}/${name}`;
      const { error } = await sb.storage.from('media').upload(path, it.file, { contentType: it.media.mime || 'application/octet-stream', upsert: false, cacheControl: '31536000' });
      if (error && !/exists|Duplicate/i.test(error.message || '')) throw error;
      it.media.path = path; it.uploaded = true; await IDB.put('outbox', it);
    }
    const t0 = Date.now();
    const row = await rpc('send_message', {
      p_chat: it.chat_id, p_client_id: it.client_id, p_kind: it.kind, p_text: it.text || '', p_entities: it.entities || [],
      p_media: it.media || null, p_reply_to: it.reply_to_id || null, p_reply_quote: it.reply_quote || null,
    });
    // повтор (сообщение уже было на сервере) даёт старое время — для замера часов не годится
    if (it.tries === 0) Clock.sample(row.created_at, t0, Date.now());
    const { msg, isNew } = upsertMsg(row);
    UI.onMessage(row.chat_id, msg, isNew, false);
    onDialogMessage(row);
  },
};
window.addEventListener('online', () => Outbox.kick());
// пишет — значит в сети: обновляем «был(а)» не реже раза в минуту
const touchOnline = throttle(() => rpc('touch_online').catch(() => { }), 60000);

/* ---------- realtime ---------- */
let rtChannel = null, typingChannel = null, presenceChannel = null;
function onDialogMessage(m) {
  const d = S.dialogs.get(m.chat_id);
  if (!d) { refreshDialog(m.chat_id); return; }
  if (!d.last_message || m.seq >= d.last_message.seq) { d.last_message = m; d.chat.last_message_at = m.created_at; }
  if (d.prefs) { d.prefs.hidden = false; if (m.sender_id === S.me) d.prefs.draft = null; }
  UI.scheduleList();
}
function startRealtime() {
  if (rtChannel) sb.removeChannel(rtChannel);
  rtChannel = sb.channel('db-' + S.me)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async ({ new: m }) => {
      Clock.atLeast(m.created_at);
      if (m.sender_id !== S.me && Clock.now() - parseTs(m.created_at) < 120000) markSeen(m.sender_id, m.created_at);
      await loadProfiles([m.sender_id, m.forward && m.forward.from_user]);
      const d = S.dialogs.get(m.chat_id);
      const mine = m.sender_id === S.me;
      const s = S.chats.get(m.chat_id);
      let res = { msg: m, isNew: true };
      if (s && s.loaded) res = upsertMsg(m);
      if (d && !mine && m.kind !== 'service') {
        const visible = UI.isChatVisible(m.chat_id);
        if (!visible) { d.unread_count = (d.unread_count || 0) + 1; if ((m.mentions || []).includes(S.me)) d.unread_mentions = (d.unread_mentions || 0) + 1; }
        clearTyping(m.chat_id, m.sender_id);
        if (!visible || document.hidden) Notify.message(d, m);
      }
      onDialogMessage(m);
      if (s && s.loaded) UI.onMessage(m.chat_id, res.msg, res.isNew, false);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, ({ new: m }) => {
      const s = S.chats.get(m.chat_id);
      if (s && s.byId.has(m.id)) { const ex = s.byId.get(m.id); Object.assign(ex, m); UI.onMessageUpdate(m.chat_id, ex); }
      const d = S.dialogs.get(m.chat_id);
      if (d && d.last_message && d.last_message.id === m.id) { if (m.deleted) refreshDialog(m.chat_id); else { d.last_message = m; UI.scheduleList(); } }
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, ({ old }) => {
      for (const [cid, s] of S.chats) if (s.byId.has(old.id)) { const m = s.byId.get(old.id); m.deleted = true; UI.onMessageUpdate(cid, m); }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'message_hidden' }, ({ new: n }) => {
      if (!n || !n.message_id) return;
      for (const [cid, s] of S.chats) if (s.byId.has(n.message_id)) { const m = s.byId.get(n.message_id); m.deleted = true; UI.onMessageUpdate(cid, m); refreshDialog(cid); }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_members' }, ({ eventType, new: n, old }) => {
      const row = n && n.chat_id ? n : old; if (!row) return;
      if (eventType === 'INSERT' && n.user_id === S.me && !S.dialogs.has(n.chat_id)) { refreshDialog(n.chat_id); return; }
      if (eventType === 'DELETE') {
        if (old.user_id === S.me) { S.dialogs.delete(old.chat_id); if (S.active === old.chat_id) UI.closeChat(); UI.scheduleList(); return; }
        if (S.members.has(old.chat_id)) loadMembers(old.chat_id).then(() => UI.onMembers(old.chat_id));
        return;
      }
      const d = S.dialogs.get(n.chat_id);
      if (d) {
        if (n.user_id === S.me) d.my_read_seq = n.read_seq;
        else if (n.read_seq > (d.others_read_seq || 0)) { d.others_read_seq = n.read_seq; UI.onReadUpdate(n.chat_id); }
        if (n.user_id === S.me && n.role !== d.my_role) { d.my_role = n.role; UI.onChatUpdate(n.chat_id); }
      }
      if (S.members.has(n.chat_id)) { const list = S.members.get(n.chat_id); const i = list.findIndex(x => x.user_id === n.user_id); if (i >= 0) list[i] = n; else list.push(n); loadProfiles([n.user_id]).then(() => UI.onMembers(n.chat_id)); }
      UI.scheduleList();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_prefs' }, ({ eventType, new: n }) => {
      if (eventType === 'DELETE' || !n || n.user_id !== S.me) { if (eventType === 'DELETE') loadDialogs().then(() => UI.scheduleList()); return; }
      const d = S.dialogs.get(n.chat_id);
      if (!d) { refreshDialog(n.chat_id); return; }
      const oldCleared = d.prefs && d.prefs.cleared_seq;
      d.prefs = Object.assign(d.prefs || {}, n);
      if (n.hidden) { S.dialogs.delete(n.chat_id); if (S.active === n.chat_id) UI.closeChat(); }
      if (oldCleared !== n.cleared_seq) { S.chats.delete(n.chat_id); refreshDialog(n.chat_id); if (S.active === n.chat_id) UI.openChat(n.chat_id, true); }
      UI.scheduleList(); if (S.active === n.chat_id) UI.onChatUpdate(n.chat_id);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, async ({ eventType, new: n, old }) => {
      const mid = (n && n.message_id) || (old && old.message_id);
      for (const [cid, s] of S.chats) if (s.byId.has(mid)) { await loadReactions(cid, [mid]); UI.onReactions(cid, mid); }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pinned_messages' }, ({ new: n, old }) => {
      const cid = (n && n.chat_id) || (old && old.chat_id) || S.active;
      if (cid) loadPins(cid).then(() => UI.onPins(cid));
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chats' }, ({ new: c }) => {
      const d = S.dialogs.get(c.id); if (d) { Object.assign(d.chat, c); UI.scheduleList(); UI.onChatUpdate(c.id); }
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'chats' }, ({ old }) => {
      if (old && old.id) { S.dialogs.delete(old.id); if (S.active === old.id) UI.closeChat(); UI.scheduleList(); }
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, ({ new: p }) => {
      if (S.profiles.has(p.id)) reloadProfileSoon(p.id);
    })

    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profile_private', filter: 'id=eq.' + S.me }, ({ new: n }) => {
      const me = S.profiles.get(S.me) || {};
      // touch_online раз в минуту меняет только last_seen — не перезагружаем ничего
      if (n && n.bio === me.bio && (n.birthday || null) === (me.birthday || null) && (n.avatar_path || null) === (me.avatar_path || null) && !!n.birthday_hide_year === !!me.birthday_hide_year) return;
      loadProfiles([S.me], true).then(() => { S.profile = S.profiles.get(S.me); UI.onProfile(S.me); });
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'wallets', filter: 'profile_id=eq.' + S.me }, ({ new: n }) => { if (n && n.cents != null) Wallet.set(n.cents); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'user_settings' }, ({ new: n }) => {
      if (n && n.data) { S.settings = n.data; applySettings(); }
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'devices' }, async () => {
      const me = await rpc('me').catch(() => null);
      if (!me) location.reload();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'contacts' }, ({ new: n, old }) => {
      const id = (n && n.contact_id) || (old && old.contact_id); if (id) loadProfiles([id], true).then(() => { UI.scheduleList(); UI.onProfile(id); });
    })
    .subscribe((st) => { if (st === 'SUBSCRIBED' && S._rtWasDown) { S._rtWasDown = false; resync(); } if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') S._rtWasDown = true; });

  typingChannel = sb.channel('mg-typing', { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'typing' }, ({ payload }) => {
      if (!payload || payload.user_id === S.me || !S.dialogs.has(payload.chat_id)) return;
      let t = S.typing.get(payload.chat_id); if (!t) S.typing.set(payload.chat_id, t = new Map());
      t.set(payload.user_id, Date.now() + 6000); loadProfiles([payload.user_id]); markSeen(payload.user_id);
      UI.onTyping(payload.chat_id);
      setTimeout(() => UI.onTyping(payload.chat_id), 6100);
    })
    .on('broadcast', { event: 'stop' }, ({ payload }) => { if (payload) { clearTyping(payload.chat_id, payload.user_id); } })
    .subscribe();

  presenceChannel = sb.channel('mg-online', { config: { presence: { key: S.me } } })
    .on('presence', { event: 'sync' }, () => {
      const now = new Set(Object.keys(presenceChannel.presenceState()));
      const changed = new Set([...now].filter(x => !S.online.has(x)).concat([...S.online].filter(x => !now.has(x))));
      if (!changed.size) return;
      // кто только что вышел — «был(а) только что», а не старое время с сервера
      S.seenAt = S.seenAt || new Map();
      for (const x of S.online) if (!now.has(x)) S.seenAt.set(x, Math.max(S.seenAt.get(x) || 0, Clock.now() - 60000));
      S.online = now; UI.onPresence(changed);
    })
    .subscribe(async (st) => { if (st === 'SUBSCRIBED' && !document.hidden) presenceChannel.track({ at: Date.now() }); });
  document.addEventListener('visibilitychange', () => {
    if (!presenceChannel) return;
    if (document.hidden) { presenceChannel.untrack(); rpc('touch_online').catch(() => { }); }
    else { presenceChannel.track({ at: Date.now() }); rpc('touch_online').catch(() => { }); UI.markVisibleRead(); }
  });
  setInterval(() => { if (!document.hidden) rpc('touch_online').catch(() => { }); }, 60000);
  // «был(а) N минут назад» идёт в реальном времени: раз в 20 с обновляем шапку, профиль и список
  setInterval(() => {
    if (document.hidden) return;
    const ch = new Set(); if (S.seenAt) for (const [id, t] of S.seenAt) if (!S.online.has(id) && Clock.now() - t >= 60000 && Clock.now() - t < 81000) ch.add(id);
    if (S.active) UI.renderHeader(); if ($('.profile:not(.out)')) Profile.refresh(); if (ch.size) List.schedule();
  }, 20000);
}
function clearTyping(chatId, userId) { const t = S.typing.get(chatId); if (t && t.delete(userId)) UI.onTyping(chatId); }
function typingUsers(chatId) {
  const t = S.typing.get(chatId); if (!t) return [];
  const now = Date.now(); return [...t].filter(([, exp]) => exp > now).map(([u]) => u);
}
const sendTyping = throttle((chatId) => typingChannel && typingChannel.send({ type: 'broadcast', event: 'typing', payload: { chat_id: chatId, user_id: S.me } }), 3000);
function sendTypingStop(chatId) { typingChannel && typingChannel.send({ type: 'broadcast', event: 'stop', payload: { chat_id: chatId, user_id: S.me } }); }
// после обрыва связи догружаем только разницу: новые, изменённые и удалённые сообщения.
// Экран НЕ перерисовывается целиком.
async function resync() {
  await loadDialogs(); UI.scheduleList();
  // закрытые чаты просто перечитаются при открытии
  for (const id of [...S.chats.keys()]) if (id !== S.active) S.chats.delete(id);
  if (S.active) await syncChat(S.active).catch(e => console.warn('sync', e));
}
const MSG_KEYS = ['text', 'entities', 'media', 'edited_at', 'deleted', 'views', 'replies_count', 'stars_total', 'reply_to_id', 'discussion_id'];
async function syncChat(chatId) {
  const s = store(chatId); if (!s.loaded) return;
  const rows = await rpc('get_history', { p_chat: chatId, p_before: null, p_limit: 80 });
  if (S.active !== chatId) return;
  await loadProfiles(rows.map(r => r.sender_id));
  const got = new Set(rows.map(r => r.id)); const minSeq = rows.length ? rows[0].seq : Infinity;
  const fresh = [];
  for (const r of rows) {
    const ex = s.byId.get(r.id);
    if (!ex) { const res = upsertMsg(r); fresh.push(res); continue; }
    if (MSG_KEYS.some(k => JSON.stringify(ex[k] ?? null) !== JSON.stringify(r[k] ?? null))) { Object.assign(ex, r); UI.onMessageUpdate(chatId, ex); }
  }
  // пропавшие за время обрыва (удалены, скрыты, истекли)
  for (const m of [...s.list]) if (!m.pending && m.seq >= minSeq && !got.has(m.id) && !m.deleted) { m.deleted = true; UI.onMessageUpdate(chatId, m); s.list = s.list.filter(x => x !== m); }
  fresh.sort((a, b) => a.msg.seq - b.msg.seq).forEach(r => UI.onMessage(chatId, r.msg, r.isNew, false));
  await loadReactions(chatId, rows.map(r => r.id)); rows.forEach(r => UI.onReactions(chatId, r.id));
  loadPins(chatId).then(() => UI.onPins(chatId));
}

/* ---------- settings ---------- */
// --- цвет акцента: приглушаем и гарантируем читаемость белого текста/галочек ---
function hexToHsl(hex) {
  const n = parseInt(String(hex).slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let hh = 0, ss = 0;
  if (mx !== mn) { const d = mx - mn; ss = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; }
  return [hh, ss, l];
}
function hslToHex(hh, ss, l) {
  const f = (n) => { const k = (n + hh / 30) % 12, a = ss * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}
function lumOf(hex) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
// контраст с белым ≥ 3:1 (как у кнопок TG), насыщенность не выше 0.72
function safeAccent(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return null;
  let [hh, ss, l] = hexToHsl(hex); ss = Math.min(ss, .62); l = Math.min(Math.max(l, .3), .62);
  let out = hslToHex(hh, ss, l);
  while (1.05 / (lumOf(out) + .05) < 3 && l > .2) { l -= .02; out = hslToHex(hh, ss, l); }
  return out;
}
// пикер: оттенок 0..359, тон 0..1 (от глубокого к светлому, но всегда читаемо)
function tunedAccent(hue, t) { return safeAccent(hslToHex(hue, .42 + .14 * (1 - Math.abs(t - .5) * 2), .32 + t * .28)); }
const DEFAULT_SETTINGS = { theme: 'auto', accent: null, fontSize: 15, sendByEnter: true, notify: true, sound: true, preview: true, suggest_frequent: true, wideLayout: true, palette: 'monogram' };
function setting(k) { return S.settings[k] ?? DEFAULT_SETTINGS[k]; }
function applySettings() {
  const t = setting('theme');
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  let a = setting('accent'); if (a) a = safeAccent(a);
  if (a) { const n = parseInt(a.slice(1), 16); document.documentElement.style.setProperty('--accent', a); document.documentElement.style.setProperty('--accent-rgb', `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`); document.documentElement.style.setProperty('--unread', a); }
  else { ['--accent', '--accent-rgb', '--unread'].forEach(v => document.documentElement.style.removeProperty(v)); }
  document.documentElement.style.setProperty('--msg-font', setting('fontSize') + 'px');
  document.documentElement.classList.toggle('wide-ok', !!setting('wideLayout'));
  document.documentElement.classList.toggle('pal-mg', (setting('palette') || 'monogram') === 'monogram');
  try { localStorage.setItem('mg-theme', dark ? 'dark' : 'light'); } catch (e) { }
  if ($('#left') && typeof Folders !== 'undefined' && Folders.list) Folders.layout();
}
const saveSettings = debounce(async () => {
  await sb.from('user_settings').update({ data: S.settings, updated_at: new Date().toISOString() }).eq('profile_id', S.me);
}, 400);
function setSetting(k, v) { S.settings = { ...S.settings, [k]: v }; applySettings(); saveSettings(); }

/* ---------- notifications ---------- */
const Notify = {
  audio: null,
  message(d, m) {
    if (isMuted(d) || !setting('notify')) return;
    if (setting('sound')) this.beep();
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      const p = S.profiles.get(m.sender_id);
      const body = setting('preview') ? msgPreviewText(m, d.chat.type !== 'private') : 'Новое сообщение';
      try { const n = new Notification(dlgTitle(d), { body, tag: d.chat.id, icon: (p && p.avatar_path && !/\.(mp4|webm)/i.test(p.avatar_path) ? avatarUrl(p.avatar_path) : undefined) }); n.onclick = () => { window.focus(); UI.openChat(d.chat.id); n.close(); }; } catch (e) { }
    }
    UI.updateTitle();
  },
  beep() {
    try {
      const ctx = this.ctx || (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(880, ctx.currentTime); o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.08);
      g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.26);
    } catch (e) { }
  },
};
function msgPreviewText(m, withSender) {
  if (!m) return '';
  if (m.kind === 'service') return serviceText(m);
  const kinds = { photo: 'Фотография', video: 'Видео', file: (m.media && m.media.name) || 'Файл', voice: 'Голосовое сообщение', svg: 'SVG-изображение', gif: 'GIF', sticker: 'Стикер' };
  let t = plainPreview(m.text) || kinds[m.kind] || '';
  if (m.kind !== 'text' && m.text) t = plainPreview(m.text);
  if (withSender && m.sender_id) { const p = S.profiles.get(m.sender_id); t = (m.sender_id === S.me ? 'Вы' : profName(p, true)) + ': ' + t; }
  return t;
}
function serviceText(m) {
  const s = m.service || {}, who = m.sender_id === S.me ? 'Вы' : profName(S.profiles.get(m.sender_id));
  const u = s.user_id ? profName(S.profiles.get(s.user_id)) : '';
  switch (s.action) {
    case 'group_create': return `${who} создал(а) группу «${s.title}»`;
    case 'channel_create': return 'Канал создан';
    case 'add_member': return `${who} добавил(а) ${u}`;
    case 'remove_member': return `${who} удалил(а) ${u}`;
    case 'join': return `${who} вступил(а) в группу`;
    case 'leave': return `${who} покинул(а) группу`;
    case 'title': return `${who} изменил(а) название на «${s.title}»`;
    case 'photo': return `${who} изменил(а) фото`;
    case 'photo_remove': return `${who} удалил(а) фото`;
    case 'pin': { const st = S.chats.get(m.chat_id); const pm = st && st.byId.get(s.message_id); return `${who} закрепил(а) ${pm ? '«' + plainPreview(msgPreviewText(pm)).slice(0, 40) + '»' : 'сообщение'}`; }
    case 'gift': return m.sender_id === S.me && s.to === S.me ? `Подарок себе: ${s.title}` : m.sender_id === S.me ? `Вы отправили подарок: ${s.title}` : `🎁 Подарок: ${s.title}`;
    case 'stars_gift': return m.sender_id === S.me ? `Вы подарили ${s.stars} ⭐` : `🎁 Подарок: ${s.stars} ⭐`;
    case 'gift_premium': return m.sender_id === S.me ? `Вы подарили Premium на ${s.months} мес.` : `🎁 Подарок: Premium на ${s.months} мес.`;
    case 'number_transfer': return m.sender_id === S.me ? `Вы передали номер +888 ${s.number.slice(0,4)} ${s.number.slice(4)}` : `📱 Вам передали номер +888 ${s.number.slice(0,4)} ${s.number.slice(4)}`;
    case 'ttl': return s.seconds ? `${who} включил(а) автоудаление: новые сообщения будут удаляться через ${ttlText(s.seconds)} после отправки.` : `${who} отключил(а) автоудаление.`;
    default: return 'Служебное сообщение';
  }
}
function ttlText(sec) {
  if (sec % 2592000 === 0) { const n = sec / 2592000; return `${n} ${plural(n, 'месяц', 'месяца', 'месяцев')}`; }
  if (sec % 604800 === 0) { const n = sec / 604800; return `${n} ${plural(n, 'неделю', 'недели', 'недель')}`; }
  if (sec % 86400 === 0) { const n = sec / 86400; return `${n} ${plural(n, 'день', 'дня', 'дней')}`; }
  if (sec % 3600 === 0) { const n = sec / 3600; return `${n} ${plural(n, 'час', 'часа', 'часов')}`; }
  const n = Math.round(sec / 60); return `${n} ${plural(n, 'минуту', 'минуты', 'минут')}`;
}

/* ---------- media URLs ---------- */
// Ссылки на медиа живут 7 дней и запоминаются между перезагрузками — браузер берёт файл из своего кэша, а не качает заново
const urlCache = new Map((() => { try { return Object.entries(JSON.parse(localStorage.getItem('mg_urls') || '{}')).filter(([, v]) => v.exp > Date.now() + 3600e3); } catch (e) { return []; } })());
const saveUrls = debounce(() => { try { const o = {}; for (const [k, v] of [...urlCache].slice(-800)) if (v.exp > Date.now()) o[k] = v; localStorage.setItem('mg_urls', JSON.stringify(o)); } catch (e) { } }, 1000);
async function mediaUrl(path) {
  const c = urlCache.get(path); if (c && c.exp > Date.now() + 600e3) return c.url;
  const { data, error } = await sb.storage.from('media').createSignedUrl(path, 604800);
  if (error) throw error; urlCache.set(path, { url: data.signedUrl, exp: Date.now() + 604000e3 }); saveUrls(); return data.signedUrl;
}
const svgCache = new Map();
async function svgBlobUrl(m) {
  const key = m.media && m.media.path || m.id; if (svgCache.has(key)) return svgCache.get(key);
  let txt = m._svg;
  if (!txt) { const { data, error } = await sb.storage.from('media').download(m.media.path); if (error) throw error; txt = await data.text(); }
  const clean = sanitizeSvg(txt); if (!clean) return null;
  const url = URL.createObjectURL(new Blob([clean], { type: 'image/svg+xml' }));
  svgCache.set(key, url); return url;
}
