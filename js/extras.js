"use strict";
/* ================= Кадрирование, статус, анимированные аватарки, платные сообщения ================= */
const isAnimFile = (f) => !!f && (/^video\/(mp4|webm)$/i.test(f.type) || f.type === 'image/gif' || /\.(gif|mp4|webm)$/i.test(f.name || ''));
const isVideoFile = (f) => !!f && (/^video\//i.test(f.type) || /\.(mp4|webm)$/i.test(f.name || ''));

// Источник для кадрирования: <img>, <video> или <canvas> (SVG растеризуем) + натуральный размер
async function loadCropSource(file) {
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name || '');
  if (isSvg) {
    const clean = sanitizeSvg(await file.text()); if (!clean) throw new Error('Не удалось прочитать SVG');
    const url = URL.createObjectURL(new Blob([clean], { type: 'image/svg+xml' }));
    const img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = url; });
    let w = img.naturalWidth || 0, hh = img.naturalHeight || 0;
    const vb = (clean.match(/viewBox\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (vb) { const p = vb.trim().split(/[\s,]+/).map(Number); if (p[2] > 0 && p[3] > 0) { w = p[2]; hh = p[3]; } }
    if (!w || !hh) { w = hh = 512; }
    const k = 1600 / Math.max(w, hh); const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hh * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    return { el: c, w: c.width, h: c.height, url: c.toDataURL('image/png'), kind: 'image' };
  }
  const url = URL.createObjectURL(file);
  if (isVideoFile(file)) {
    const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.src = url;
    await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error('Не удалось открыть видео')); });
    v.play().catch(() => { });
    return { el: v, w: v.videoWidth, h: v.videoHeight, url, kind: 'video', duration: v.duration };
  }
  const img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('Не удалось открыть картинку')); i.src = url; });
  return { el: img, w: img.naturalWidth, h: img.naturalHeight, url, kind: 'image' };
}

// Качественное уменьшение: режем область и уменьшаем вдвое за шаг (без «лесенки» на 3000×3000)
function downscaleTo(src, sx, sy, sw, sh, out, alpha) {
  let cur = document.createElement('canvas'); let cw = Math.round(sw), chh = Math.round(sh);
  while (cw / 2 >= out) { cw = Math.round(cw / 2); chh = Math.round(chh / 2); }
  cur.width = Math.max(cw, out); cur.height = Math.max(chh, out);
  let x = cur.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  if (!alpha) { x.fillStyle = '#fff'; x.fillRect(0, 0, cur.width, cur.height); }
  x.drawImage(src, sx, sy, sw, sh, 0, 0, cur.width, cur.height);
  while (cur.width > out) {
    const nw = Math.max(out, Math.round(cur.width / 2)); const n = document.createElement('canvas'); n.width = n.height = nw;
    const nx = n.getContext('2d'); nx.imageSmoothingEnabled = true; nx.imageSmoothingQuality = 'high'; nx.drawImage(cur, 0, 0, nw, nw); cur = n;
  }
  return cur;
}

const Cropper = {
  // opts: { shape: 'circle'|'square', out: 640, alpha: false, title, animated: bool }
  // результат: { blob, mime, ext } для картинки или { file, crop:[x,y,w,h] (доли), ext, mime } для анимации; null — отмена
  async open(file, opts = {}) {
    const o = Object.assign({ shape: 'circle', out: 640, alpha: false, title: 'Кадрирование', animated: false }, opts);
    let src; try { src = await loadCropSource(file); } catch (e) { toast(e.message || 'Не удалось открыть файл.'); return null; }
    if (!src.w || !src.h) { toast('Не удалось открыть файл.'); return null; }
    const anim = o.animated && isAnimFile(file);
    return new Promise((resolve) => {
      let done = false;
      const media = src.kind === 'video' ? `<video class="cr-src" src="${src.url}" autoplay muted loop playsinline></video>` : `<img class="cr-src" src="${src.url}" alt="">`;
      const body = h(`<div class="crop"><div class="cr-stage ${o.alpha ? 'alpha' : ''}">${media}<div class="cr-box ${o.shape}"><i class="g g1"></i><i class="g g2"></i><i class="g g3"></i><i class="g g4"></i>
        <b class="c tl" data-c="tl"></b><b class="c tr" data-c="tr"></b><b class="c bl" data-c="bl"></b><b class="c br" data-c="br"></b></div></div>
        <div class="cr-hint">Перетащите рамку или потяните за угол. Колёсико мыши — масштаб.</div></div>`);
      const stage = $('.cr-stage', body), box = $('.cr-box', body);
      // отображаемый размер
      const maxW = Math.min(460, window.innerWidth - 60), maxH = Math.min(420, window.innerHeight - 260);
      const k = Math.min(maxW / src.w, maxH / src.h); const W = Math.round(src.w * k), H = Math.round(src.h * k);
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      let s = Math.round(Math.min(W, H) * 0.9), x = (W - s) / 2, y = (H - s) / 2; const minS = Math.max(24, Math.min(W, H) * 0.08);
      const paint = () => { box.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px`; };
      const clamp = () => { s = Math.max(minS, Math.min(s, W, H)); x = Math.max(0, Math.min(x, W - s)); y = Math.max(0, Math.min(y, H - s)); };
      paint();
      let drag = null;
      const down = (e) => {
        if (e.button > 0) return; e.preventDefault();
        const c = e.target.dataset && e.target.dataset.c;
        drag = { c, sx: e.clientX, sy: e.clientY, x, y, s };
        box.classList.add('active'); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up, { once: true });
      };
      const move = (e) => {
        if (!drag) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (!drag.c) { x = drag.x + dx; y = drag.y + dy; }
        else {
          // угол тянется, противоположный стоит на месте
          const ax = drag.c.includes('l') ? drag.x + drag.s : drag.x, ay = drag.c.includes('t') ? drag.y + drag.s : drag.y;
          const sx2 = drag.c.includes('l') ? -dx : dx, sy2 = drag.c.includes('t') ? -dy : dy;
          let ns = drag.s + Math.max(sx2, sy2);
          const lim = Math.min(drag.c.includes('l') ? ax : W - ax, drag.c.includes('t') ? ay : H - ay);
          ns = Math.max(minS, Math.min(ns, lim)); s = ns;
          x = drag.c.includes('l') ? ax - s : ax; y = drag.c.includes('t') ? ay - s : ay;
        }
        clamp(); paint();
      };
      const up = () => { drag = null; box.classList.remove('active'); window.removeEventListener('pointermove', move); };
      box.addEventListener('pointerdown', down);
      stage.addEventListener('wheel', (e) => {
        e.preventDefault(); const cx = x + s / 2, cy = y + s / 2; s *= e.deltaY > 0 ? 0.94 : 1.06; clamp(); x = cx - s / 2; y = cy - s / 2; clamp(); paint();
        box.classList.add('active'); clearTimeout(this._wt); this._wt = setTimeout(() => box.classList.remove('active'), 450);
      }, { passive: false });
      const finish = (v) => { if (done) return; done = true; resolve(v); };
      const m = modal({
        title: o.title, body, onClose: () => { finish(null); if (src.kind === 'video') src.el.pause(); },
        buttons: [{ label: 'Отмена' }, {
          label: 'Готово', action: async () => {
            const rx = x / W, ry = y / H, rw = s / W, rh = s / H;
            if (anim) { const ext = (file.name.match(/\.(gif|mp4|webm)$/i) || [, isVideoFile(file) ? 'mp4' : 'gif'])[1].toLowerCase(); finish({ file, crop: [rx, ry, rw, rh], ext, mime: file.type || (ext === 'gif' ? 'image/gif' : 'video/' + ext) }); return; }
            const sw = rw * src.w, sh = rh * src.h; const out = Math.min(o.out, Math.round(sw));
            const cv = downscaleTo(src.el, rx * src.w, ry * src.h, sw, sh, Math.max(16, out), o.alpha);
            const mime = o.alpha ? 'image/png' : 'image/jpeg';
            const blob = await new Promise(r => cv.toBlob(r, mime, .86));
            finish({ blob, mime, ext: o.alpha ? 'png' : 'jpg' });
          },
        }],
      });
      m.el && m.el.classList && m.el.classList.add('crop-modal');
    });
  },
};

// все старые места загрузки аватарок теперь проходят через кадрирование
async function resizeImage(file) {
  const r = await Cropper.open(file, { shape: 'circle', out: 640, title: 'Кадрирование фото' });
  return r ? r.blob : null;
}

/* ---------- аватарка: путь с кадром для анимации ---------- */
function avaParts(path) {
  const [p, frag] = String(path || '').split('#');
  const c = frag && /^c=/.test(frag) ? frag.slice(2).split(',').map(Number) : null;
  return { path: p, crop: c && c.length === 4 && c.every(v => isFinite(v)) ? c : null, video: /\.(mp4|webm)$/i.test(p), anim: /\.(gif|mp4|webm)$/i.test(p) };
}
function avaMediaHtml(path) {
  const a = avaParts(path), url = esc(avatarUrl(a.path));
  const st = a.crop ? ` style="position:absolute;max-width:none;object-fit:fill;width:${100 / a.crop[2]}%;height:${100 / a.crop[3]}%;left:${-a.crop[0] / a.crop[2] * 100}%;top:${-a.crop[1] / a.crop[3] * 100}%"` : '';
  return a.video ? `<video src="${url}" autoplay muted loop playsinline${st}></video>` : `<img src="${url}" alt="" loading="lazy" onerror="this.remove()"${st}>`;
}

async function uploadMyAnimated(r) {
  try {
    if (r.file.size > 10 * 1048576) return toast('Анимированная аватарка — до 10 МБ.');
    const base = `${S.me}/${uuid()}.${r.ext}`;
    const { error } = await sb.storage.from('avatars').upload(base, r.file, { contentType: r.mime, cacheControl: '31536000' }); if (error) throw error;
    const c = r.crop.map(v => Math.round(v * 10000) / 10000).join(',');
    await rpc('set_avatar', { p_path: `${base}#c=${c}` }); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me);
    UI.onProfile(S.me); List.schedule(); toast('Анимированная аватарка установлена.');
  } catch (e) { toast(errText(e)); }
}
// «Фото» в меню аватарки: картинка → кадр; GIF/видео → анимация (Premium)
async function pickMyAvatar(upload) {
  const f = await pickFile('image/*,video/mp4,video/webm'); if (!f) return;
  if (isAnimFile(f)) {
    const me = S.profiles.get(S.me) || {};
    if (!me.premium) {
      if (isVideoFile(f)) { toast('Видео-аватарки доступны с MonoGram Premium.', { label: 'Подробнее', fn: () => Premium.page() }); return; }
      toast('Анимированные аватарки — в Premium. Поставим первый кадр.');
    } else {
      const r = await Cropper.open(f, { shape: 'circle', animated: true, title: 'Анимированная аватарка' });
      if (r) await uploadMyAnimated(r); return;
    }
  }
  const b = await resizeImage(f); if (b) upload(b);
}

/* ---------- статус ---------- */
function statusBadge(p, size = 20) {
  return `<img class="b-status" src="${esc(avatarUrl(p.emoji_status))}" width="${size}" height="${size}" alt="" draggable="false">`;
}
async function setMyStatus() {
  const me = S.profiles.get(S.me) || {};
  if (!me.premium) return Premium.page();
  const f = await pickFile('image/*,.svg'); if (!f) return;
  const r = await Cropper.open(f, { shape: 'square', out: 160, alpha: true, title: 'Статус' }); if (!r) return;
  try {
    const path = `${S.me}/status/${uuid()}.png`;
    const { error } = await sb.storage.from('avatars').upload(path, r.blob, { contentType: 'image/png', cacheControl: '31536000' }); if (error) throw error;
    await rpc('set_emoji_status', { p_path: path }); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me);
    UI.onProfile(S.me); List.schedule(); toast('Статус обновлён.');
  } catch (e) { toast(errText(e)); }
}
async function clearMyStatus() {
  try { await rpc('set_emoji_status', { p_path: null }); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); UI.onProfile(S.me); List.schedule(); toast('Статус убран.'); }
  catch (e) { toast(errText(e)); }
}

/* ---------- платные сообщения ---------- */
const Paid = {
  cost: new Map(),       // chatId -> ⭐ за сообщение (0 — бесплатно)
  okChats: new Set(),    // в этих чатах уже подтвердили оплату
  async check(chatId, force) {
    const d = S.dialogs.get(chatId); if (!d || d.chat.type !== 'private') return 0;
    const p = S.profiles.get(d.peer_id); if (!p || !p.msg_price) { this.cost.set(chatId, 0); return 0; }
    if (!force && this.cost.get(chatId) && store(chatId).list.some(m => m.sender_id === d.peer_id && m.kind !== 'service')) force = true;
    if (!force && this.cost.has(chatId)) return this.cost.get(chatId);
    let c = 0; try { c = +(await rpc('message_cost', { p_chat: chatId })) || 0; } catch (e) { }
    this.cost.set(chatId, c); return c;
  },
  barHtml(chatId) {
    const c = this.cost.get(chatId); if (!c) return '';
    const d = S.dialogs.get(chatId); const p = d && S.profiles.get(d.peer_id);
    return `<div class="paid-bar">${goldStar(15)} <span><b>${esc(p ? profName(p) : '')}</b> принимает сообщения от незнакомцев за ${fmtNum(c)} ⭐ каждое.</span></div>`;
  },
  // перед отправкой: true — можно слать
  async confirm(chatId, n = 1) {
    const c = await this.check(chatId); if (!c) return true;
    const total = c * n;
    if (Wallet.cents < total * 100) { toast(`Нужно ${fmtNum(total)} ⭐, чтобы написать.`, { label: 'Заработать', fn: () => Stars.openBot() }); return false; }
    if (this.okChats.has(chatId)) return true;
    const r = await confirmBox(`Отправить ${n > 1 ? n + ' сообщения' : 'сообщение'} за ${fmtNum(total)} ⭐? Звёзды получит собеседник.`, 'Отправить', { title: 'Платное сообщение', check: 'Больше не спрашивать в этом чате' });
    if (!(r === true || (r && r.ok))) return false;
    if (r && r.checked) this.okChats.add(chatId);
    return true;
  },
};
// ошибки, на которых повторять отправку бессмысленно
const OUTBOX_FATAL = /PAID_MESSAGE_NOT_ENOUGH|CHAT_WRITE_FORBIDDEN|MESSAGE_EMPTY/;

/* ================= Ввод номера: код страны + номер, авто-разбивка ================= */
// [код, маска номера, страна] — маски совпадают с теми, что выдаёт сервер
const PHONE_CODES = [
  ['888', 'XXXX XXXX', 'Анонимный номер'], ['7', 'XXX XXX XX XX', 'Россия / Казахстан'], ['380', 'XX XXX XX XX', 'Украина'], ['375', 'XX XXX XX XX', 'Беларусь'],
  ['998', 'XX XXX XX XX', 'Узбекистан'], ['996', 'XXX XXX XXX', 'Киргизия'], ['992', 'XX XXX XXXX', 'Таджикистан'], ['374', 'XX XXXXXX', 'Армения'],
  ['995', 'XXX XX XX XX', 'Грузия'], ['994', 'XX XXX XX XX', 'Азербайджан'], ['373', 'XX XXX XXX', 'Молдова'], ['49', 'XXX XXXXXXXX', 'Германия'],
  ['44', 'XXXX XXXXXX', 'Великобритания'], ['33', 'X XX XX XX XX', 'Франция'], ['48', 'XXX XXX XXX', 'Польша'], ['34', 'XXX XXX XXX', 'Испания'],
  ['39', 'XXX XXX XXXX', 'Италия'], ['31', 'X XXXXXXXX', 'Нидерланды'], ['420', 'XXX XXX XXX', 'Чехия'], ['370', 'XXX XXXXX', 'Литва'],
  ['371', 'XXXX XXXX', 'Латвия'], ['372', 'XXXX XXXX', 'Эстония'], ['358', 'XX XXX XXXX', 'Финляндия'], ['90', 'XXX XXX XX XX', 'Турция'],
  ['972', 'XX XXX XXXX', 'Израиль'], ['971', 'XX XXX XXXX', 'ОАЭ'], ['92', 'XXX XXXXXXX', 'Пакистан'], ['91', 'XXXXX XXXXX', 'Индия'],
  ['86', 'XXX XXXX XXXX', 'Китай'], ['81', 'XX XXXX XXXX', 'Япония'], ['1', 'XXX XXX XXXX', 'США / Канада'], ['55', 'XX XXXXX XXXX', 'Бразилия'],
  ['52', 'XX XXXX XXXX', 'Мексика'],
];
const PHONE_BY_TZ = { 'Europe/Warsaw': '48', 'Europe/Kiev': '380', 'Europe/Kyiv': '380', 'Europe/Minsk': '375', 'Europe/Berlin': '49', 'Europe/London': '44', 'Europe/Paris': '33', 'Europe/Madrid': '34', 'Europe/Rome': '39', 'Europe/Amsterdam': '31', 'Europe/Prague': '420', 'Europe/Vilnius': '370', 'Europe/Riga': '371', 'Europe/Tallinn': '372', 'Europe/Helsinki': '358', 'Europe/Istanbul': '90', 'Europe/Chisinau': '373', 'Asia/Tashkent': '998', 'Asia/Bishkek': '996', 'Asia/Dushanbe': '992', 'Asia/Yerevan': '374', 'Asia/Tbilisi': '995', 'Asia/Baku': '994', 'Asia/Jerusalem': '972', 'Asia/Dubai': '971', 'Asia/Karachi': '92', 'Asia/Kolkata': '91', 'Asia/Shanghai': '86', 'Asia/Tokyo': '81', 'America/Sao_Paulo': '55', 'America/Mexico_City': '52' };
const phoneCode = (c) => PHONE_CODES.find(x => x[0] === c);
// самый длинный известный код в начале строки цифр
function splitPhone(digits) {
  let best = null; for (const x of PHONE_CODES) if (digits.startsWith(x[0]) && (!best || x[0].length > best[0].length)) best = x;
  return best ? [best[0], digits.slice(best[0].length)] : [digits.slice(0, 4), digits.slice(4)];
}
function maskDigits(d, mask) {
  if (!mask) return d.replace(/(\d{3})(?=\d)/g, '$1 ');
  let out = '', i = 0;
  for (const ch of mask) { if (i >= d.length) break; if (ch === 'X') out += d[i++]; else out += ch; }
  return out + (i < d.length ? ' ' + d.slice(i) : '');
}
function fmtPhoneDigits(all) { const [c, n] = splitPhone(String(all).replace(/\D/g, '')); const pc = phoneCode(c); return '+' + c + (n ? ' ' + maskDigits(n, pc && pc[1]) : ''); }

const PHONE_ISO = { '888': '', '7': 'RU', '380': 'UA', '375': 'BY', '998': 'UZ', '996': 'KG', '992': 'TJ', '374': 'AM', '995': 'GE', '994': 'AZ', '373': 'MD', '49': 'DE', '44': 'GB', '33': 'FR', '48': 'PL', '34': 'ES', '39': 'IT', '31': 'NL', '420': 'CZ', '370': 'LT', '371': 'LV', '372': 'EE', '358': 'FI', '90': 'TR', '972': 'IL', '971': 'AE', '92': 'PK', '91': 'IN', '86': 'CN', '81': 'JP', '1': 'US', '55': 'BR', '52': 'MX' };
const flagOf = (code) => { const iso = PHONE_ISO[code]; if (code === '888') return `<span class="ph-anon">${ic('phone')}</span>`; if (!iso) return '<span class="ph-noflag"></span>'; return `<span class="ph-flag">${[...iso].map(c => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)).join('')}</span>`; };

function phoneInput(opts = {}) {
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || '';
  const def = opts.code != null ? opts.code : (PHONE_BY_TZ[tz] || (/^(Europe\/(Moscow|Samara|Volgograd|Kaliningrad)|Asia\/(Yekaterinburg|Novosibirsk|Omsk|Krasnoyarsk|Irkutsk|Vladivostok|Almaty|Qostanay|Aqtobe|Aqtau|Atyrau|Oral|Qyzylorda))$/.test(tz) ? '7' : ''));
  const el = h(`<div class="ph-wrap">
    <button type="button" class="ph-box ph-cty"><span class="ph-lbl">Страна</span><span class="ph-cv"></span><span class="ph-chev">${ic('right')}</span></button>
    <div class="ph-box ph-in"><span class="ph-lbl">Номер телефона</span><span class="ph-plus">+</span><input class="ph-code" inputmode="numeric" maxlength="4" spellcheck="false" autocomplete="off"><i class="ph-sep"></i><input class="ph-num" inputmode="numeric" spellcheck="false" autocomplete="off"></div>
  </div>`);
  const ci = $('.ph-code', el), ni = $('.ph-num', el), cv = $('.ph-cv', el), box = $('.ph-in', el);
  const cur = () => phoneCode(ci.value);
  const sizeCode = () => { ci.style.width = Math.max(1, ci.value.length || 1) + 'ch'; };
  const paintCountry = () => {
    const pc = cur();
    const html = pc ? `${flagOf(pc[0])}<span>${esc(pc[2])}</span>` : `<span class="ph-ph">${ci.value ? 'Неверный код страны' : 'Выберите страну'}</span>`;
    if (cv.dataset.k !== (pc ? pc[0] : ci.value ? '?' : '')) { cv.dataset.k = pc ? pc[0] : ci.value ? '?' : ''; cv.innerHTML = html; emojify(cv); cv.classList.remove('in'); void cv.offsetWidth; cv.classList.add('in'); }
    el.classList.toggle('bad', !!ci.value && !pc && !PHONE_CODES.some(x => x[0].startsWith(ci.value)));
    ni.placeholder = pc ? pc[1].replace(/X/g, '0') : '';
    sizeCode();
  };
  const setNum = (digits) => { const pc = cur(); const max = pc ? pc[1].replace(/\D/g, '').length + (pc[1].match(/X/g) || []).length : 15; ni.value = maskDigits(digits.slice(0, pc ? (pc[1].match(/X/g) || []).length : 15), pc && pc[1]); };
  const toEnd = (inp) => { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); };
  const fromAll = (raw) => { const d = String(raw).replace(/\D/g, ''); if (!d) return; const [c, n] = splitPhone(d); ci.value = c; paintCountry(); setNum(n); toEnd(ni); };
  // только цифры: всё остальное не попадает в поле вообще
  const digitsOnly = (e) => { if (e.inputType && e.inputType.startsWith('insert') && e.data && /\D/.test(e.data) && e.inputType !== 'insertFromPaste') e.preventDefault(); };
  ci.addEventListener('beforeinput', digitsOnly); ni.addEventListener('beforeinput', digitsOnly);
  ci.value = def; paintCountry();
  ci.addEventListener('input', () => {
    const d = ci.value.replace(/\D/g, '');
    if (d.length > 4) return fromAll(d + ni.value.replace(/\D/g, ''));
    ci.value = d; paintCountry();
    const exact = phoneCode(d), longer = PHONE_CODES.some(x => x[0] !== d && x[0].startsWith(d));
    if (exact && !longer) toEnd(ni);
    else if (!exact && !longer && d.length > 1) {
      const [c, n] = splitPhone(d); if (phoneCode(c)) { ci.value = c; paintCountry(); setNum(n + ni.value.replace(/\D/g, '')); toEnd(ni); }
    }
    if (ni.value) setNum(ni.value.replace(/\D/g, ''));
  });
  ci.addEventListener('keydown', e => { if (e.key === 'Enter' || (e.key === 'ArrowRight' && ci.selectionStart === ci.value.length)) { e.preventDefault(); toEnd(ni); } });
  const onPaste = (e) => { const t = (e.clipboardData || window.clipboardData).getData('text'); e.preventDefault(); const d = t.replace(/\D/g, ''); if (/^\s*\+/.test(t) || e.target === ci || d.length > 10) fromAll(d); else setNum(ni.value.replace(/\D/g, '') + d); };
  ni.addEventListener('paste', onPaste); ci.addEventListener('paste', onPaste);
  ni.addEventListener('input', () => {
    const pos = ni.selectionStart, before = ni.value.slice(0, pos).replace(/\D/g, '').length;
    setNum(ni.value.replace(/\D/g, ''));
    let i = 0, k = 0; while (i < ni.value.length && k < before) { if (/\d/.test(ni.value[i])) k++; i++; }
    ni.setSelectionRange(i, i);
  });
  ni.addEventListener('keydown', e => {
    if (e.key === 'Backspace' && ni.selectionStart === 0 && ni.selectionEnd === 0) { e.preventDefault(); toEnd(ci); }
    if (e.key === 'Enter' && opts.onEnter) opts.onEnter();
  });
  [ci, ni].forEach(x => { x.addEventListener('focus', () => box.classList.add('focus')); x.addEventListener('blur', () => box.classList.remove('focus')); });
  box.addEventListener('mousedown', e => { if (e.target === box || e.target.classList.contains('ph-lbl') || e.target.classList.contains('ph-plus')) { e.preventDefault(); (cur() ? ni : ci).focus(); } });
  // список стран с поиском
  $('.ph-cty', el).onclick = () => {
    const body = h(`<div class="ph-list"><div class="field" style="margin:0 0 6px"><input placeholder=" " spellcheck="false"><label>Поиск</label></div><div class="ph-items"></div></div>`);
    const items = $('.ph-items', body), q = $('input', body);
    const list = [...PHONE_CODES].sort((a, b) => a[0] === '888' ? -1 : b[0] === '888' ? 1 : a[2].localeCompare(b[2], 'ru'));
    const paint = () => {
      const t = q.value.trim().toLowerCase().replace(/^\+/, '');
      items.innerHTML = ''; 
      for (const x of list) {
        if (t && !x[2].toLowerCase().includes(t) && !x[0].startsWith(t)) continue;
        const it = h(`<div class="opt ph-it">${flagOf(x[0])}<div class="od">${esc(x[2])}</div><span class="ph-cc">+${x[0]}</span></div>`);
        it.onclick = () => { m.close(); ci.value = x[0]; paintCountry(); setNum(ni.value.replace(/\D/g, '')); setTimeout(() => toEnd(ni), 60); };
        items.appendChild(it);
      }
      emojify(items);
    };
    const m = modal({ title: 'Страна', body }); paint(); q.oninput = paint; setTimeout(() => q.focus({ preventScroll: true }), 360);
  };
  return {
    el,
    value: () => '+' + ci.value + ni.value.replace(/\D/g, ''),
    pretty: () => fmtPhoneDigits(ci.value + ni.value.replace(/\D/g, '')),
    valid: () => !!cur() && ni.value.replace(/\D/g, '').length >= 5,
    focus: () => (ci.value && cur() ? ni : ci).focus(),
    error: () => { el.classList.remove('err'); void el.offsetWidth; el.classList.add('err'); },
  };
}
