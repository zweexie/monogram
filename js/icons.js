"use strict";
/* ================= MonoGram SVG icons (own set, 24x24, stroke) ================= */
const ICONS = {};
const ICON_NAMES = ["star", "phone", "gift", "idcard", "menu", "search", "close", "back", "more", "panel", "send", "clip", "smile", "reply", "edit", "copy", "pin", "unpin", "forward", "trash", "select", "check", "archive", "unarchive", "mute", "unmute", "bell", "belloff", "unread", "read", "folder", "folderplus", "broom", "user", "users", "megaphone", "bookmark", "bookmarkfill", "settings", "moon", "heart", "brush", "lock", "key", "devices", "palette", "info", "at", "cake", "calendar", "block", "logout", "plus", "chat", "addcontact", "camera", "photo", "file", "download", "link", "quote", "quotefill", "eye", "down", "right", "qr", "leave", "shield", "clockic", "sun", "hand", "bold", "italic", "underline", "strike", "mono", "spoiler", "clear", "recent", "people", "nature", "food", "activity", "travel", "objects", "symbols", "flags", "warn", "contacts"];

// в версии для сайта иконки лежат файлами в svg/ и подгружаются до запуска (см. build_site.py)
let IconsReady = Promise.all(ICON_NAMES.map(n => fetch(`svg/${n}.svg`).then(r => r.text()).then(t => { ICONS[n] = t.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim(); }).catch(() => { })));
function ic(name, cls = '') {
  return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}
const TICK_SVG = (state) => state === 'pending'
  ? `<svg class="clock" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.6"/><path class="hand" d="M7 7V3.8"/><path d="M7 7h2.4"/></svg>`
  : `<svg class="tick ${state}" viewBox="0 0 17 14"><path class="t1" d="M1.3 7.3l3.4 3.4L11.3 4.1"/><path class="t2" d="M7.4 9.4l1.3 1.3L15.3 4.1"/></svg>`;
const LOGO_SVG = `<svg viewBox="0 0 64 64"><path d="M14 46V20l18 16 18-16v26" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
