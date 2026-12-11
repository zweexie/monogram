"use strict";
/* ================= utilities ================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many; if (b > 1 && b < 5) return few; if (b === 1) return one; return many;
}
function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
const pad = n => String(n).padStart(2, '0');
const MONTHS_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const WD = ['вс','пн','вт','ср','чт','пт','сб'];
function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
/* ---------- время: сервер — источник правды ----------
   Clock.off = (время сервера − часы устройства). Отметки с сервера показываем в «кадре» часов
   устройства, поэтому время на сообщениях всегда совпадает с часами в телефоне, даже если они сбиты. */
const Clock = {
  off: (() => { try { return +localStorage.getItem('mg-clock') || 0; } catch (e) { return 0; } })(), sure: false,
  now() { return Date.now() + this.off; },
  // показываем со сдвигом, только если часы реально сбиты (иначе дрожит на секундах)
  get disp() { return Math.abs(this.off) > 20000 ? this.off : 0; },
  // точный замер: серверное время ts, запрос ушёл в t0, ответ пришёл в t1
  sample(ts, t0, t1) {
    const sv = parseTs(ts); if (!sv || !t1) return;
    if (t1 - t0 > 4000) return; // слишком медленный ответ — замер неточный
    const o = sv - (t0 + t1) / 2;
    this.lat = Math.round(Math.min(1500, (this.lat == null ? (t1 - t0) / 2 : this.lat * .7 + (t1 - t0) / 2 * .3)));
    this.off = this.sure ? Math.round(this.off * .6 + o * .4) : Math.round(o); this.sure = true; this.save();
  },
  // нижняя граница: сообщение не может быть создано позже, чем мы его получили
  atLeast(ts) { const sv = parseTs(ts); if (!sv) return; const o = sv - Date.now(); if (o > this.off + 1500) { this.off = o; this.save(); } },
  save: (() => { let t; return function () { clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem('mg-clock', String(Clock.off)); } catch (e) { } }, 500); }; })(),
};
// разбор любых отметок Postgres: «2026-12-11 16:40:00.123456+00», без зоны = UTC
function parseTs(ts) {
  if (ts == null || ts === '') return NaN;
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'number') return ts;
  let s = String(ts).trim().replace(' ', 'T');
  s = s.replace(/(\.\d{3})\d+/, '$1');
  if (/[+-]\d\d$/.test(s)) s += ':00';
  else if (/[+-]\d{4}$/.test(s)) s = s.slice(0, -2) + ':' + s.slice(-2);
  if (/T\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(s)) s += 'Z';
  const v = Date.parse(s); return isNaN(v) ? Date.parse(ts) : v;
}
// отметка сервера → Date в часах устройства
function tDate(ts) { return ts instanceof Date ? ts : new Date(parseTs(ts) - Clock.disp); }
function hm(d) { d = tDate(d); return `${d.getHours()}:${pad(d.getMinutes())}`; }
function listTime(ts) {
  if (!ts) return ''; const d = tDate(ts), now = new Date();
  if (sameDay(d, now)) return hm(d);
  if (now - d < 6 * 864e5) return WD[d.getDay()];
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}
function dayTitle(ts) {
  const d = tDate(ts), now = new Date(), y = new Date(now - 864e5);
  if (sameDay(d, now)) return 'Сегодня';
  if (sameDay(d, y)) return 'Вчера';
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}` + (d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : '');
}
function fullDate(ts) { const d = tDate(ts); return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()} г. в ${hm(d)}`; }
// «в сети»: по присутствию, а также если человек только что написал или печатает (до 60 с)
function isOnline(id) { if (S.online.has(id)) return true; const t = S.seenAt && S.seenAt.get(id); return !!t && Clock.now() - t < 60000; }
function markSeen(id, ts) {
  if (!id || id === S.me) return; S.seenAt = S.seenAt || new Map();
  const t = Math.min(ts ? parseTs(ts) : Clock.now(), Clock.now()); if ((S.seenAt.get(id) || 0) >= t) return;
  const was = isOnline(id); S.seenAt.set(id, t);
  if (!was && isOnline(id) && typeof UI !== 'undefined') UI.onPresence(new Set([id]));
}
function lastSeenText(p) {
  if (!p) return '';
  if (p.is_bot) return 'бот';
  if (p.is_service) return 'служебные уведомления';
  if (p.is_verifier) return 'служба верификации';
  if (isOnline(p.id)) return 'в сети';
  const seen = S.seenAt && S.seenAt.get(p.id);
  if (seen && (!p.last_seen || seen > parseTs(p.last_seen))) p = { ...p, last_seen: new Date(seen).toISOString() };
  if (!p.last_seen) return { recently: 'был(а) недавно', week: 'был(а) на этой неделе', month: 'был(а) в этом месяце' }[p.last_seen_approx] || 'был(а) давно';
  const d = new Date(parseTs(p.last_seen) - Clock.off), now = new Date(), diff = Math.max(0, (now - d) / 1000);
  if (diff < 60) return 'был(а) только что';
  if (diff < 3600) { const m = Math.floor(diff / 60); return `был(а) ${m} ${plural(m, 'минуту', 'минуты', 'минут')} назад`; }
  if (sameDay(d, now)) return `был(а) сегодня в ${hm(d)}`;
  if (sameDay(d, new Date(now - 864e5))) return `был(а) вчера в ${hm(d)}`;
  return `был(а) ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`;
}
function fmtSize(b) {
  if (b < 1024) return b + ' Б'; if (b < 1048576) return (b / 1024).toFixed(1) + ' КБ';
  if (b < 1073741824) return (b / 1048576).toFixed(1) + ' МБ'; return (b / 1073741824).toFixed(2) + ' ГБ';
}
function uuid() {
  if (crypto.randomUUID) try { return crypto.randomUUID(); } catch (e) { }
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const x = [...b].map(v => v.toString(16).padStart(2, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}
async function sha256hex(s) {
  if (!crypto.subtle) return null;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function randomKey() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const r = crypto.getRandomValues(new Uint8Array(20));
  const s = [...r].map(v => abc[v % abc.length]).join('');
  return `MG-${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10, 15)}-${s.slice(15, 20)}`;
}
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function throttle(fn, ms) { let last = 0; return (...a) => { const n = Date.now(); if (n - last >= ms) { last = n; fn(...a); } }; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
function colorIndex(id) { let x = 0; for (const c of String(id)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x % 7; }
function initials(name) {
  const p = String(name || '?').replace(/[^\p{L}\p{N}\s]/gu, '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return ([...String(name || '?').trim()][0] || '?');
  const a = [...(p[0] || '?')][0] || '?', b = p[1] ? [...p[1]][0] : '';
  return (a + b).toUpperCase();
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch (e) { const ta = h('<textarea style="position:fixed;opacity:0"></textarea>'); ta.value = t; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; }
}
/* эмодзи в стиле Apple (как в Telegram Desktop). Имена файлов совпадают с кодами,
   кроме ~200 исключений (вариации с FE0F) — они в APPLE_FIX. Если картинки нет — откат на Twemoji. */
const APPLE_FIX = {"0023-20e3":"0023-fe0f-20e3","002a-20e3":"002a-fe0f-20e3","0030-20e3":"0030-fe0f-20e3","0031-20e3":"0031-fe0f-20e3","0032-20e3":"0032-fe0f-20e3","0033-20e3":"0033-fe0f-20e3","0034-20e3":"0034-fe0f-20e3","0035-20e3":"0035-fe0f-20e3","0036-20e3":"0036-fe0f-20e3","0037-20e3":"0037-fe0f-20e3","0038-20e3":"0038-fe0f-20e3","0039-20e3":"0039-fe0f-20e3","00a9":"00a9-fe0f","00ae":"00ae-fe0f","1f170":"1f170-fe0f","1f171":"1f171-fe0f","1f17e":"1f17e-fe0f","1f17f":"1f17f-fe0f","1f202":"1f202-fe0f","1f237":"1f237-fe0f","1f321":"1f321-fe0f","1f324":"1f324-fe0f","1f325":"1f325-fe0f","1f326":"1f326-fe0f","1f327":"1f327-fe0f","1f328":"1f328-fe0f","1f329":"1f329-fe0f","1f32a":"1f32a-fe0f","1f32b":"1f32b-fe0f","1f32c":"1f32c-fe0f","1f336":"1f336-fe0f","1f37d":"1f37d-fe0f","1f396":"1f396-fe0f","1f397":"1f397-fe0f","1f399":"1f399-fe0f","1f39a":"1f39a-fe0f","1f39b":"1f39b-fe0f","1f39e":"1f39e-fe0f","1f39f":"1f39f-fe0f","1f3cb":"1f3cb-fe0f","1f3cc":"1f3cc-fe0f","1f3cd":"1f3cd-fe0f","1f3ce":"1f3ce-fe0f","1f3d4":"1f3d4-fe0f","1f3d5":"1f3d5-fe0f","1f3d6":"1f3d6-fe0f","1f3d7":"1f3d7-fe0f","1f3d8":"1f3d8-fe0f","1f3d9":"1f3d9-fe0f","1f3da":"1f3da-fe0f","1f3db":"1f3db-fe0f","1f3dc":"1f3dc-fe0f","1f3dd":"1f3dd-fe0f","1f3de":"1f3de-fe0f","1f3df":"1f3df-fe0f","1f3f3":"1f3f3-fe0f","1f3f5":"1f3f5-fe0f","1f3f7":"1f3f7-fe0f","1f43f":"1f43f-fe0f","1f441":"1f441-fe0f","1f4fd":"1f4fd-fe0f","1f549":"1f549-fe0f","1f54a":"1f54a-fe0f","1f56f":"1f56f-fe0f","1f570":"1f570-fe0f","1f573":"1f573-fe0f","1f574":"1f574-fe0f","1f575":"1f575-fe0f","1f576":"1f576-fe0f","1f577":"1f577-fe0f","1f578":"1f578-fe0f","1f579":"1f579-fe0f","1f587":"1f587-fe0f","1f58a":"1f58a-fe0f","1f58b":"1f58b-fe0f","1f58c":"1f58c-fe0f","1f58d":"1f58d-fe0f","1f590":"1f590-fe0f","1f5a5":"1f5a5-fe0f","1f5a8":"1f5a8-fe0f","1f5b1":"1f5b1-fe0f","1f5b2":"1f5b2-fe0f","1f5bc":"1f5bc-fe0f","1f5c2":"1f5c2-fe0f","1f5c3":"1f5c3-fe0f","1f5c4":"1f5c4-fe0f","1f5d1":"1f5d1-fe0f","1f5d2":"1f5d2-fe0f","1f5d3":"1f5d3-fe0f","1f5dc":"1f5dc-fe0f","1f5dd":"1f5dd-fe0f","1f5de":"1f5de-fe0f","1f5e1":"1f5e1-fe0f","1f5e3":"1f5e3-fe0f","1f5e8":"1f5e8-fe0f","1f5ef":"1f5ef-fe0f","1f5f3":"1f5f3-fe0f","1f5fa":"1f5fa-fe0f","1f6cb":"1f6cb-fe0f","1f6cd":"1f6cd-fe0f","1f6ce":"1f6ce-fe0f","1f6cf":"1f6cf-fe0f","1f6e0":"1f6e0-fe0f","1f6e1":"1f6e1-fe0f","1f6e2":"1f6e2-fe0f","1f6e3":"1f6e3-fe0f","1f6e4":"1f6e4-fe0f","1f6e5":"1f6e5-fe0f","1f6e9":"1f6e9-fe0f","1f6f0":"1f6f0-fe0f","1f6f3":"1f6f3-fe0f","203c":"203c-fe0f","2049":"2049-fe0f","2122":"2122-fe0f","2139":"2139-fe0f","2194":"2194-fe0f","2195":"2195-fe0f","2196":"2196-fe0f","2197":"2197-fe0f","2198":"2198-fe0f","2199":"2199-fe0f","21a9":"21a9-fe0f","21aa":"21aa-fe0f","2328":"2328-fe0f","23cf":"23cf-fe0f","23ed":"23ed-fe0f","23ee":"23ee-fe0f","23ef":"23ef-fe0f","23f1":"23f1-fe0f","23f2":"23f2-fe0f","23f8":"23f8-fe0f","23f9":"23f9-fe0f","23fa":"23fa-fe0f","24c2":"24c2-fe0f","25aa":"25aa-fe0f","25ab":"25ab-fe0f","25b6":"25b6-fe0f","25c0":"25c0-fe0f","25fb":"25fb-fe0f","25fc":"25fc-fe0f","2600":"2600-fe0f","2601":"2601-fe0f","2602":"2602-fe0f","2603":"2603-fe0f","2604":"2604-fe0f","260e":"260e-fe0f","2611":"2611-fe0f","2618":"2618-fe0f","261d":"261d-fe0f","2620":"2620-fe0f","2622":"2622-fe0f","2623":"2623-fe0f","2626":"2626-fe0f","262a":"262a-fe0f","262e":"262e-fe0f","262f":"262f-fe0f","2638":"2638-fe0f","2639":"2639-fe0f","263a":"263a-fe0f","265f":"265f-fe0f","2660":"2660-fe0f","2663":"2663-fe0f","2665":"2665-fe0f","2666":"2666-fe0f","2668":"2668-fe0f","267b":"267b-fe0f","267e":"267e-fe0f","2692":"2692-fe0f","2694":"2694-fe0f","2696":"2696-fe0f","2697":"2697-fe0f","2699":"2699-fe0f","269b":"269b-fe0f","269c":"269c-fe0f","26a0":"26a0-fe0f","26a7":"26a7-fe0f","26b0":"26b0-fe0f","26b1":"26b1-fe0f","26c8":"26c8-fe0f","26cf":"26cf-fe0f","26d1":"26d1-fe0f","26d3":"26d3-fe0f","26e9":"26e9-fe0f","26f0":"26f0-fe0f","26f1":"26f1-fe0f","26f4":"26f4-fe0f","26f7":"26f7-fe0f","26f8":"26f8-fe0f","26f9":"26f9-fe0f","2702":"2702-fe0f","2708":"2708-fe0f","2709":"2709-fe0f","270c":"270c-fe0f","270d":"270d-fe0f","270f":"270f-fe0f","2712":"2712-fe0f","2714":"2714-fe0f","2716":"2716-fe0f","271d":"271d-fe0f","2721":"2721-fe0f","2733":"2733-fe0f","2734":"2734-fe0f","2744":"2744-fe0f","2747":"2747-fe0f","2763":"2763-fe0f","2764":"2764-fe0f","27a1":"27a1-fe0f","2934":"2934-fe0f","2935":"2935-fe0f","2b05":"2b05-fe0f","2b06":"2b06-fe0f","2b07":"2b07-fe0f","3030":"3030-fe0f","303d":"303d-fe0f","3297":"3297-fe0f","3299":"3299-fe0f"};
const EMOJI_APPLE = 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64/';
const EMOJI_TW = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/';
function emojiUrl(code) { code = code.split('-').map(x => x.padStart(4, '0')).join('-'); return EMOJI_APPLE + (APPLE_FIX[code] || code) + '.png'; }
function emojiFallback() { const im = this; if (im._tw) return; im._tw = 1; const code = im.dataset.code; if (code) im.src = EMOJI_TW + code + '.svg'; }
function emojify(el) {
  if (window.twemoji && el) try {
    twemoji.parse(el, { callback: (code) => emojiUrl(code), attributes: (raw, code) => ({ 'data-code': code, loading: 'lazy', draggable: 'false' }), onerror: emojiFallback });
  } catch (e) { }
  return el;
}

/* ---------- несколько аккаунтов (только для ID 5306942773) ---------- */
const MULTI_ACC_OWNER = 5306942773;
const ACC_SLOT = (() => { try { return localStorage.getItem('mg-acc') || '0'; } catch (e) { return '0'; } })();
const Accs = {
  key: (slot) => slot === '0' ? 'mg-auth' : 'mg-auth-' + slot,
  list() { try { return JSON.parse(localStorage.getItem('mg-accs') || '[]'); } catch (e) { return []; } },
  save(l) { try { localStorage.setItem('mg-accs', JSON.stringify(l)); } catch (e) { } },
  // Кент (5306942773) и его Nexus (777777): кнопка есть, с какого бы из них он ни вошёл первым
  // + leonid (6244643609): основной аккаунт и второй «честный»
  allowed() { return this.list().some(a => a.pid === MULTI_ACC_OWNER || a.pid === 777777 || a.pid === 6244643609); },
  remember(p) {
    if (!p) return false;
    // вошёл в аккаунт, который уже добавлен в другой вкладке-слоте → не плодим копию, переключаемся на него
    const dup = this.list().find(a => a.id === p.id && a.slot !== ACC_SLOT);
    if (dup) {
      try { localStorage.removeItem(this.key(ACC_SLOT)); localStorage.setItem('mg-dup', '1'); } catch (e) { }
      this.save(this.list().filter(a => a.slot !== ACC_SLOT)); this.switchTo(dup.slot); return true;
    }
    // старые копии одного и того же аккаунта (остались с прошлых версий) — оставляем по одной
    const seen = new Set([p.id]), keep = [];
    for (const a of this.list().filter(a => a.slot !== ACC_SLOT).sort((a, b) => a.slot.localeCompare(b.slot))) {
      if (seen.has(a.id)) { try { localStorage.removeItem(this.key(a.slot)); } catch (e) { } continue; }
      seen.add(a.id); keep.push(a);
    }
    const l = keep;
    l.push({ slot: ACC_SLOT, id: p.id, pid: p.public_id || null, name: profName(p), username: p.username || '', color: p.name_color, avatar: p.avatar_path || null });
    l.sort((a, b) => a.slot.localeCompare(b.slot)); this.save(l);
  },
  switchTo(slot) { try { localStorage.setItem('mg-acc', slot); } catch (e) { } location.hash = ''; location.reload(); },
  add() { const used = this.list().map(a => a.slot); let s = 1; while (used.includes(String(s))) s++; this.switchTo(String(s)); },
  forget(slot) { try { localStorage.removeItem(this.key(slot)); } catch (e) { } this.save(this.list().filter(a => a.slot !== slot)); },
};

/* ---------- IndexedDB (outbox + cache) ---------- */
const IDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res) => {
      let r; try { r = indexedDB.open(ACC_SLOT === '0' ? 'monogram' : 'monogram-' + ACC_SLOT, 1); } catch (e) { return res(null); }
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('outbox')) d.createObjectStore('outbox', { keyPath: 'client_id' }); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => res(null);
    });
  },
  async tx(store, mode, fn) {
    const db = await this.open(); if (!db) return null;
    return new Promise((res) => { const t = db.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => res(null); });
  },
  put(store, val, key) { return this.tx(store, 'readwrite', s => key === undefined ? s.put(val) : s.put(val, key)); },
  del(store, key) { return this.tx(store, 'readwrite', s => s.delete(key)); },
  get(store, key) { return this.tx(store, 'readonly', s => s.get(key)); },
  all(store) { return this.tx(store, 'readonly', s => s.getAll()); },
};

/* ---------- message formatting (entities) ---------- */
const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"']+[^\s<>"'.,;:!?)\]}»])/gi;
const MENTION_RE = /(^|[^\w@])@([A-Za-z][A-Za-z0-9_]{3,31})\b/g;
function autoEntities(text, entities) {
  const out = [...(entities || [])];
  const taken = (o, l) => out.some(e => (e.type === 'url' || e.type === 'text_link' || e.type === 'code' || e.type === 'pre') && o < e.offset + e.length && e.offset < o + l);
  let m; URL_RE.lastIndex = 0;
  while ((m = URL_RE.exec(text))) if (!taken(m.index, m[0].length)) out.push({ type: 'url', offset: m.index, length: m[0].length, auto: 1 });
  MENTION_RE.lastIndex = 0;
  while ((m = MENTION_RE.exec(text))) { const o = m.index + m[1].length, l = m[2].length + 1; if (!taken(o, l)) out.push({ type: 'mention', offset: o, length: l, auto: 1 }); }
  return out;
}
function renderInline(text, ents, base) {
  if (!text) return '';
  const pts = new Set([0, text.length]);
  for (const e of ents) { const a = Math.max(0, e.offset - base), b = Math.min(text.length, e.offset + e.length - base); if (b > 0 && a < text.length) { pts.add(a); pts.add(b); } }
  const sorted = [...pts].sort((x, y) => x - y); let html = '';
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i], b = sorted[i + 1]; if (a >= b) continue;
    const act = ents.filter(e => e.offset - base <= a && e.offset + e.length - base >= b);
    let seg = esc(text.slice(a, b));
    const has = t => act.find(e => e.type === t);
    if (has('code') || has('pre')) seg = `<code>${seg}</code>`;
    if (has('spoiler')) seg = `<span class="spoiler">${seg}</span>`;
    if (has('strike')) seg = `<s>${seg}</s>`;
    if (has('underline')) seg = `<u>${seg}</u>`;
    if (has('italic')) seg = `<i>${seg}</i>`;
    if (has('bold')) seg = `<b>${seg}</b>`;
    const link = has('text_link') || has('url'), men = has('mention');
    if (link) {
      let url = link.type === 'url' ? text.slice(link.offset - base, link.offset + link.length - base) : link.url;
      if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) url = 'https://' + url;
      if (/^(https?:|mailto:)/i.test(url)) seg = `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${seg}</a>`;
    } else if (men) {
      seg = `<span class="mention" role="link" data-mention="${esc(text.slice(men.offset - base + 1, men.offset + men.length - base))}">${seg}</span>`;
    }
    html += seg;
  }
  return html;
}
function renderText(text, entities) {
  text = text || ''; const ents = autoEntities(text, entities);
  const quotes = ents.filter(e => e.type === 'quote').sort((a, b) => a.offset - b.offset);
  let html = '', pos = 0;
  for (const q of quotes) {
    if (q.offset < pos) continue;
    html += renderInline(text.slice(pos, q.offset), ents, pos);
    let inner = text.slice(q.offset, q.offset + q.length), off = q.offset;
    html += `<blockquote>${renderInline(inner, ents, off)}</blockquote>`;
    pos = q.offset + q.length; if (text[pos] === '\n') pos++;
  }
  html += renderInline(text.slice(pos), ents, pos);
  return html;
}
function plainPreview(text) { return (text || '').replace(/\s+/g, ' ').trim(); }

/* contenteditable → {text, entities} */
function parseEditable(root) {
  let text = ''; const ents = [];
  const open = (type, extra) => ({ type, offset: text.length, ...extra });
  function walk(node, isFirstBlock) {
    for (const n of node.childNodes) {
      if (n.nodeType === 3) { text += n.nodeValue.replace(/\u00a0/g, ' '); continue; }
      if (n.nodeType !== 1) continue;
      const tag = n.tagName, st = n.style || {};
      if (tag === 'BR') { text += '\n'; continue; }
      if (n.classList && n.classList.contains('emoji') && tag === 'IMG') { text += n.alt || ''; continue; }
      const block = tag === 'DIV' || tag === 'P' || tag === 'BLOCKQUOTE';
      if (block && text.length && !text.endsWith('\n')) text += '\n';
      const types = [];
      if (tag === 'B' || tag === 'STRONG' || st.fontWeight === 'bold' || +st.fontWeight >= 600) types.push(['bold']);
      if (tag === 'I' || tag === 'EM' || st.fontStyle === 'italic') types.push(['italic']);
      if (tag === 'U' || (st.textDecoration || '').includes('underline')) types.push(['underline']);
      if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL' || (st.textDecoration || '').includes('line-through')) types.push(['strike']);
      if (tag === 'CODE' || tag === 'PRE') types.push(['code']);
      if (n.classList && n.classList.contains('spoiler')) types.push(['spoiler']);
      if (tag === 'BLOCKQUOTE') types.push(['quote']);
      if (tag === 'A' && n.getAttribute('href')) types.push(['text_link', { url: n.getAttribute('href') }]);
      const opened = types.map(([t, x]) => open(t, x));
      walk(n, false);
      for (const e of opened) { e.length = text.length - e.offset; if (e.type === 'quote') { while (e.length && text[e.offset + e.length - 1] === '\n') e.length--; } if (e.length > 0) ents.push(e); }
      if (block && !text.endsWith('\n')) text += '\n';
    }
  }
  walk(root, true);
  // trim
  const lead = text.length - text.replace(/^\s+/, '').length;
  let t2 = text.trim();
  const fixed = [];
  for (const e of ents) {
    let o = e.offset - lead, l = e.length;
    if (o < 0) { l += o; o = 0; } if (o + l > t2.length) l = t2.length - o;
    if (l > 0) fixed.push({ ...e, offset: o, length: l });
  }
  // merge adjacent same-type
  fixed.sort((a, b) => a.type.localeCompare(b.type) || a.offset - b.offset);
  const merged = [];
  for (const e of fixed) { const p = merged[merged.length - 1]; if (p && p.type === e.type && p.type !== 'text_link' && p.offset + p.length >= e.offset) { p.length = Math.max(p.length, e.offset + e.length - p.offset); } else merged.push(e); }
  return { text: t2, entities: merged };
}
function entitiesToEditable(text, entities) { return renderText(text, (entities || []).filter(e => e.type !== 'url' && e.type !== 'mention')).replace(/\n/g, '<br>'); }

/* ---------- SVG sanitizing (renders through <img>, so no scripts / no network anyway) ---------- */
const SVG_NS = 'http://www.w3.org/2000/svg', XLINK_NS = 'http://www.w3.org/1999/xlink';
const SVG_BAD_TAGS = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'audio', 'video', 'handler', 'listener', 'set', 'animate', 'animatemotion', 'animatetransform', 'discard', 'a']);
function sanitizeSvg(src) {
  if (!src || typeof src !== 'string') return null;
  src = src.replace(/^\uFEFF/, '').replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\])?>/gi, '').replace(/<\?xml[\s\S]*?\?>/g, '').replace(/<!ENTITY[\s\S]*?>/gi, '');
  let svg = null;
  try {
    const d = new DOMParser().parseFromString(src, 'image/svg+xml');
    if (!d.querySelector('parsererror') && d.documentElement.localName === 'svg') svg = d.documentElement;
  } catch (e) { }
  if (!svg) { // repair broken markup with the lenient HTML parser and rebuild in the SVG namespace
    const hd = new DOMParser().parseFromString(src.includes('<svg') ? src : `<svg>${src}</svg>`, 'text/html');
    const el = hd.querySelector('svg'); if (!el) return null;
    const doc = document.implementation.createDocument(SVG_NS, 'svg', null);
    const copy = (from, to) => {
      for (const a of from.attributes || []) { try { to.setAttribute(a.name, a.value); } catch (e) { } }
      for (const c of from.childNodes) {
        if (c.nodeType === 3) to.appendChild(doc.createTextNode(c.nodeValue));
        else if (c.nodeType === 1) { const n = doc.createElementNS(SVG_NS, c.localName); copy(c, n); to.appendChild(n); }
      }
    };
    copy(el, doc.documentElement); svg = doc.documentElement;
  }
  const clean = (node) => {
    for (const c of [...node.children]) {
      if (SVG_BAD_TAGS.has(c.localName.toLowerCase())) {
        if (c.localName.toLowerCase() === 'a') { while (c.firstChild) node.insertBefore(c.firstChild, c); }
        c.remove(); continue;
      }
      clean(c);
    }
    for (const a of [...node.attributes]) {
      const n = a.name.toLowerCase(), v = a.value.trim();
      if (n.startsWith('on')) { node.removeAttribute(a.name); continue; }
      if (n === 'href' || n === 'xlink:href' || n.endsWith(':href') || n === 'src') {
        if (!v.startsWith('#') && !/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(v)) node.removeAttribute(a.name);
        continue;
      }
      if (n.startsWith('xmlns')) { if (!/^https?:\/\/www\.w3\.org\//.test(v)) node.removeAttribute(a.name); continue; }
      if (/url\s*\(/i.test(v) && /url\s*\(\s*['"]?\s*(?!#)/i.test(v)) node.setAttribute(a.name, v.replace(/url\s*\(\s*['"]?\s*(?!#)[^)]*\)/gi, 'none'));
      if (/javascript:|expression\s*\(/i.test(v)) node.removeAttribute(a.name);
    }
    if (node.localName === 'style') node.textContent = node.textContent.replace(/@import[^;]*;?/gi, '').replace(/url\s*\(\s*['"]?\s*(?!#)[^)]*\)/gi, 'none');
  };
  clean(svg);
  svg.setAttribute('xmlns', SVG_NS);
  if (!svg.getAttribute('viewBox') && !svg.getAttribute('width')) {
    try { // guess a box so broken files still show up
      const tmp = document.createElementNS(SVG_NS, 'svg'); tmp.style.cssText = 'position:fixed;left:-9999px;top:-9999px';
      tmp.innerHTML = svg.innerHTML; document.body.appendChild(tmp); const bb = tmp.getBBox(); tmp.remove();
      if (bb.width && bb.height) svg.setAttribute('viewBox', `${bb.x} ${bb.y} ${bb.width} ${bb.height}`);
    } catch (e) { }
  }
  if (!svg.getAttribute('width') && svg.getAttribute('viewBox')) {
    const vb = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
    if (vb[2] > 0 && vb[3] > 0) { const k = Math.min(1, 320 / Math.max(vb[2], vb[3])) || 1; svg.setAttribute('width', Math.max(vb[2] * k, 64)); svg.setAttribute('height', Math.max(vb[3] * k, 64)); }
  }
  const out = new XMLSerializer().serializeToString(svg);
  return out.length > 3 ? out : null;
}

/* ---------- точечное обновление DOM без мерцания ---------- */
function morph(from, to) {
  if (from.nodeType !== to.nodeType || from.nodeName !== to.nodeName) { from.replaceWith(to); return to; }
  if (from.nodeType === 3 || from.nodeType === 8) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return from; }
  // атрибуты (анимации и состояние, которые добавил JS на элемент, не трогаем у классов-исключений)
  for (const a of [...from.attributes]) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
  for (const a of [...to.attributes]) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
  if (from.tagName === 'INPUT' || from.tagName === 'TEXTAREA') return from;
  morphChildren(from, to); return from;
}
function morphChildren(from, to) {
  const keyOf = (n) => n.nodeType === 1 ? (n.getAttribute('data-id') || n.getAttribute('data-uid') || n.id || null) : null;
  const oldKeyed = new Map(); for (const c of from.childNodes) { const k = keyOf(c); if (k) oldKeyed.set(k, c); }
  const newKids = [...to.childNodes];
  let i = 0;
  for (const nk of newKids) {
    const k = keyOf(nk); let cur = from.childNodes[i];
    if (k && oldKeyed.has(k)) { const o = oldKeyed.get(k); if (o !== cur) from.insertBefore(o, cur || null); cur = o; }
    if (!cur) { from.appendChild(nk); i++; continue; }
    if (k && keyOf(cur) !== k) { from.insertBefore(nk, cur); i++; continue; }
    if (!k && keyOf(cur)) { from.insertBefore(nk, cur); i++; continue; }
    morph(cur, nk); i++;
  }
  while (from.childNodes.length > newKids.length) from.removeChild(from.lastChild);
}
function morphHtml(el, html) { const t = document.createElement(el.tagName); t.innerHTML = html; emojify(t); morphChildren(el, t); return el; }

/* ---------- FLIP: элементы плавно переезжают на новые места ---------- */
function flipMove(els, mutate, ms = 260) {
  const first = new Map(); els.forEach(e => first.set(e, e.getBoundingClientRect().top));
  mutate();
  first.forEach((top, e) => {
    if (!e.isConnected) return; const dy = top - e.getBoundingClientRect().top; if (Math.abs(dy) < 1) return;
    e.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}

/* ---------- плавная подмена асинхронного содержимого ----------
   Блок, который догружается из сети (медленно или быстро — не важно), не «выпрыгивает»:
   высота плавно растёт/меняется, новое содержимое проявляется. */
// убрать элемент, когда его анимация ухода реально доиграла (а не по таймеру —
// при подлагивании таймер обрывал анимацию на середине)
function removeAfterAnim(el, fallback = 1200) {
  let done = false; const fin = () => { if (done) return; done = true; el.remove(); };
  requestAnimationFrame(() => {
    const an = el.getAnimations ? el.getAnimations() : [];
    if (!an.length) return fin();
    Promise.all(an.map(a => a.finished.catch(() => { }))).then(fin);
  });
  setTimeout(fin, fallback);
}
function revealHtml(box, html, ms = 280) {
  if (!box) return box;
  const wasEmpty = !box.firstElementChild || box.firstElementChild.classList.contains('skel');
  morphHtml(box, html);
  // только прозрачность (без анимации высоты — она дёргала всё окно)
  if (wasEmpty && box.isConnected) for (const c of box.children) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
  return box;
}
const SKEL_CHAN = '<div class="chan-card skel"><span class="sk sk-ava"></span><div class="sk-lines"><span class="sk" style="width:34%"></span><span class="sk" style="width:62%"></span><span class="sk" style="width:46%"></span></div></div>';
