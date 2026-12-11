"use strict";
/* ================= UI kit: avatars, ripple, menus, modals, toasts, viewer ================= */
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.ibtn,.p-actions button,.mi,.row,.di,.opt,.p-item,.tbtn,.bigbtn,.pillbtn');
  if (!b || b.classList.contains('noripple')) return;
  const r = b.getBoundingClientRect(), size = Math.max(r.width, r.height);
  const s = document.createElement('span'); s.className = 'ripple';
  s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
  b.style.overflow = 'hidden'; b.appendChild(s); setTimeout(() => s.remove(), 550);
});

function avaHtml(kind, obj, size, extraCls = '') {
  // kind: 'user' | 'chat' | 'saved' | 'archive'
  const st = size ? `style="width:${size}px;height:${size}px;font-size:${Math.round(size * .4)}px"` : '';
  if (kind === 'saved') return `<div class="ava saved ${extraCls}" ${st}>${ic('bookmarkfill')}</div>`;
  if (kind === 'archive') return `<div class="ava archive ${extraCls}" ${st}>${ic('archive')}</div>`;
  if (obj && (obj.id === MONO_ID || obj.id === BOT_ID || obj.id === RENT_ID)) {
    const inner = obj.id === BOT_ID ? `<svg viewBox="0 0 24 24" style="width:56%;height:56%;display:block"><path d="M12 2.6l2.83 5.9 6.47.8-4.77 4.47 1.22 6.42L12 17.06l-5.75 3.13 1.22-6.42L2.7 9.3l6.47-.8z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>` : obj.id === RENT_ID ? `<span style="font-weight:800;font-size:${Math.round((size || 54) * .26)}px;color:#fff">+888</span>` : LOGO_SVG;
    return `<div class="ava official ${obj.id === BOT_ID ? 'bot' : obj.id === RENT_ID ? 'rent' : ''} ${extraCls}" ${st}>${inner}</div>`;
  }
  if (obj && obj.id === '00000000-0000-4000-8000-0000000000a4') return `<div class="ava official nexus ${extraCls}" ${st}><svg viewBox="0 0 32 32">${nxLogo()}</svg></div>`;
  if (kind === 'deleted' || !obj) return `<div class="ava c0 ${extraCls}" ${st} style="background:var(--text3)">${ic('user')}</div>`;
  const path = obj.avatar_path, name = kind === 'user' ? profName(obj) : obj.title;
  const c = kind === 'user' ? (obj.name_color ?? colorIndex(obj.id)) : colorIndex(obj.id);
  if (path) return `<div class="ava c${c} ${extraCls}" ${st}>${avaMediaHtml(path)}</div>`;
  return `<div class="ava c${c} ${extraCls}" ${st}>${esc(initials(name))}</div>`;
}
function dlgAva(d, size, cls) {
  if (!d) return avaHtml('deleted', null, size, cls);
  if (d.chat.type === 'saved') return avaHtml('saved', null, size, cls);
  if (d.chat.type === 'private') return avaHtml('user', S.profiles.get(d.peer_id), size, cls);
  return avaHtml('chat', d.chat, size, cls);
}

/* ---------- context menu ---------- */
let curMenu = null;
function closeMenu() {
  if (!curMenu) return; curMenu = null;
  document.querySelectorAll('.menu:not(.out)').forEach(m => { m.classList.add('out'); m.style.pointerEvents = 'none'; removeAfterAnim(m, 600); });
}
function menuEl(items, opts = {}) {
  const m = h('<div class="menu"></div>');
  if (opts.top) m.appendChild(opts.top);
  for (const it of items) {
    if (!it) continue;
    if (it === '-') { m.appendChild(h('<div class="sep"></div>')); continue; }
    const b = h(`<button class="mi ${it.danger ? 'danger' : ''}">${it.icon ? ic(it.icon) : ''}<span>${esc(it.label)}</span>${it.shortcut ? `<span class="sc">${esc(it.shortcut)}</span>` : ''}${it.sub ? ic('right', 'arrow') : ''}${it.checked ? ic('check', 'chk') : ''}</button>`);
    if (it.sub) {
      let subEl = null, hideT;
      const show = () => { clearTimeout(hideT); if (subEl) return; m.querySelectorAll('.mi.hl').forEach(x => x.classList.remove('hl')); b.classList.add('hl'); subEl = menuEl(typeof it.sub === 'function' ? it.sub() : it.sub); document.body.appendChild(subEl); const r = b.getBoundingClientRect(); placeMenu(subEl, r.right - 4, r.top - 6, r.left + 4); subEl.addEventListener('mouseenter', () => clearTimeout(hideT)); subEl.addEventListener('mouseleave', hide); m._sub = subEl; };
      const hide = () => { hideT = setTimeout(() => { if (subEl) { subEl.remove(); subEl = null; b.classList.remove('hl'); } }, 220); };
      b.addEventListener('mouseenter', show); b.addEventListener('mouseleave', hide); b.addEventListener('click', (e) => { e.stopPropagation(); show(); });
    } else {
      b.addEventListener('mouseenter', () => { if (m._sub) { m._sub.remove(); m._sub = null; m.querySelectorAll('.mi.hl').forEach(x => x.classList.remove('hl')); } });
      b.addEventListener('click', (e) => { e.stopPropagation(); closeMenu(); it.action && it.action(); });
    }
    m.appendChild(b);
  }
  m.addEventListener('contextmenu', e => e.preventDefault());
  m.addEventListener('mousedown', e => e.stopPropagation());
  return m;
}
function placeMenu(m, x, y, altX) {
  const w = m.offsetWidth, hh = m.offsetHeight, W = innerWidth, H = innerHeight;
  let left = x, top = y, ox = 'left', oy = 'top';
  if (left + w > W - 8) { left = (altX !== undefined ? altX - w : x - w); ox = 'right'; }
  if (top + hh > H - 8) { top = Math.max(8, y - hh); oy = 'bottom'; if (altX !== undefined) top = Math.max(8, H - hh - 8); }
  m.style.left = Math.max(8, left) + 'px'; m.style.top = Math.max(8, top) + 'px'; m.style.transformOrigin = `${oy} ${ox}`;
}
function openMenu(e, items, opts) {
  closeMenu(); e && e.preventDefault && e.preventDefault();
  const m = menuEl(items, opts); document.body.appendChild(m); curMenu = m;
  let x, y;
  if (opts && opts.anchor) { const r = opts.anchor.getBoundingClientRect(); x = opts.alignRight ? r.right - m.offsetWidth : r.left; y = opts.above ? r.top - m.offsetHeight - 6 : r.bottom + 4; }
  else { x = e.clientX; y = e.clientY; }
  placeMenu(m, x, y);
  emojify(m);
  return m;
}
document.addEventListener('mousedown', (e) => { if (!e.target.closest('.menu')) closeMenu(); });
window.addEventListener('blur', closeMenu);
window.addEventListener('resize', closeMenu);

/* ---------- toast ---------- */
function toast(text, action) {
  const box = $('#toasts');
  const t = h(`<div class="toast"><span>${esc(text)}</span></div>`);
  if (action) { const b = h(`<button>${esc(action.label)}</button>`); b.onclick = () => { action.fn(); t.remove(); }; t.appendChild(b); }
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); removeAfterAnim(t); }, action ? 5000 : 3200);
}

/* ---------- modal ----------
   Окна-«страницы» (настройки и т.п.) ведут себя как в Telegram: при переходе окно НЕ исчезает,
   а содержимое плавно уезжает в сторону, новое въезжает, размер окна плавно подстраивается.
   Если следующая страница ещё грузится (медленный интернет), старая остаётся на месте
   с полоской загрузки сверху, а не пропадает в пустоту. Закрытие — плавное. */
const modalStack = [];
const Net = { busy: 0, started: 0, listeners: new Set() };
(() => {
  const f = window.fetch && window.fetch.bind(window); if (!f) return;
  window.fetch = function () {
    Net.busy++; Net.started++;
    const done = () => { Net.busy--; if (!Net.busy) Net.listeners.forEach(fn => fn()); };
    return f.apply(null, arguments).then(r => { done(); return r; }, e => { done(); throw e; });
  };
})();
const netIdle = () => new Promise(r => { if (!Net.busy) return r(); const fn = () => { Net.listeners.delete(fn); r(); }; Net.listeners.add(fn); });
let _inAction = null;    // окно, чья кнопка сейчас выполняет действие
let _navFrom = null;      // окно, которое закрыли программно и которое ждёт «преемника»
let _navBack = false;     // переход назад (стрелка ←)
const _navHist = [];      // заголовки страниц текущей цепочки — чтобы понять, вперёд или назад
function smoothResize(m, oldH) {
  const hNow = m.getBoundingClientRect().height, d = (hNow - oldH) / 2;
  if (Math.abs(d) < 2) return;
  const pg = m.querySelector(':scope > .m-page:not(.m-ghost)'), rad = parseFloat(getComputedStyle(m).borderTopLeftRadius) || 12;
  const ease = 'cubic-bezier(.25,.75,.25,1)', dur = 260;
  if (d > 0) m.animate([{ clipPath: `inset(${d}px 0 round ${rad}px)` }, { clipPath: `inset(0 round ${rad}px)` }], { duration: dur, easing: ease });
  if (pg) pg.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: dur, easing: ease });
}
function modalSize(m) { const r = m.getBoundingClientRect(); return { w: r.width, h: r.height }; }
function modalExit(bg, m) {
  bg.classList.add('out'); m && m.classList.add('out'); bg.style.pointerEvents = 'none';
  removeAfterAnim(bg, 900);
}
function modal({ title, body, buttons, wide, back, onClose, noHeader }) {
  const m = h(`<div class="modal ${wide ? 'wide' : ''}"><div class="m-page">${noHeader ? '' : `<div class="mh">${back ? `<button class="ibtn mback">${ic('back')}</button>` : ''}<h3>${esc(title || '')}</h3><button class="ibtn mclose">${ic('close')}</button></div>`}<div class="mb"></div>${buttons ? '<div class="mf"></div>' : ''}</div></div>`);
  const mb = $('.mb', m);
  if (typeof body === 'string') mb.innerHTML = body; else if (body) mb.appendChild(body);
  let bg = null, closed = false;
  // user=true: закрыл человек (крестик, фон, Esc) — уходим сразу.
  // Иначе закрыл код, обычно перед открытием следующей страницы — ждём её.
  const close = (user) => {
    if (closed) return; closed = true;
    const i = modalStack.indexOf(api); if (i >= 0) modalStack.splice(i, 1);
    onClose && onClose();
    if (api._replaced) return; // эту страницу уже сменила следующая
    if (user === true || !bg.isConnected) { _navHist.length = 0; modalExit(bg, m); return; }
    const me = { bg, m, net0: Net.started, at: performance.now(), taken: false };
    if (_navFrom && !_navFrom.taken) { _navFrom.taken = true; modalExit(_navFrom.bg, _navFrom.m); }
    _navFrom = me;
    m.style.pointerEvents = 'none';
    setTimeout(async () => {
      if (me.taken) return;
      // за это время начались запросы? значит следующая страница грузится — держим старую
      if (Net.started > me.net0 && Net.busy) {
        const bar = setTimeout(() => { if (!me.taken) m.classList.add('loading'); }, 180);
        // запросы могут идти цепочкой (один за другим) — ждём, пока сеть затихнет совсем
        const t0 = performance.now();
        while (!me.taken && performance.now() - t0 < 8000) {
          await Promise.race([netIdle(), sleep(8000)]);
          await sleep(80);
          if (!Net.busy) break;
        }
        clearTimeout(bar);
      }
      if (me.taken) return;
      me.taken = true; if (_navFrom === me) _navFrom = null; _navHist.length = 0; modalExit(bg, m);
    }, 0);
  };
  const api = { el: m, body: mb, close, setTitle: (t) => { const h3 = $('.mh h3', m); if (h3) h3.textContent = t; } };
  if (buttons) for (const b of buttons) {
    const el = h(`<button class="tbtn ${b.danger ? 'danger' : ''}">${esc(b.label)}</button>`);
    el.onclick = async () => {
      if (b.action) { el.disabled = true; const pa = _inAction; _inAction = api; try { const r = b.action(api); if (r && r.then) { m.classList.add('busy'); } const v = await r; _inAction = pa; if (v !== false) close(); } catch (e) { _inAction = pa; toast(errText(e)); } finally { el.disabled = false; m.classList.remove('busy'); } }
      else if (back && /^(Отмена|Назад)$/.test(b.label)) { _navBack = true; close(); back(); _navBack = false; }
      else close(true);
    };
    if (b.id) el.id = b.id;
    $('.mf', m).appendChild(el);
  }
  const cb = $('.mclose', m); if (cb) cb.onclick = () => close(true);
  const bb = $('.mback', m); if (bb) bb.onclick = () => { _navBack = true; close(); back && back(); _navBack = false; };
  let from = _navFrom && !_navFrom.taken && _navFrom.bg.isConnected ? _navFrom : null;
  // страницу открыли прямо из кнопки другой (например «Сохранить» → назад к списку)
  let goBack = _navBack;
  if (!from && back && _inAction && !_inAction._replaced && _inAction.el.parentNode && modalStack[modalStack.length - 1] === _inAction) {
    const a = _inAction; a._replaced = true; modalStack.splice(modalStack.indexOf(a), 1);
    from = { bg: a.el.parentNode, m: a.el }; goBack = goBack || _navHist[_navHist.length - 2] === title;
  }
  if (from) {
    // переход внутри одного окна
    from.taken = true; if (_navFrom === from) _navFrom = null; bg = from.bg;
    const old = from.m; if (old._navEnd) old._navEnd(); // прошлый переход ещё шёл — доводим его мгновенно
    const s0 = modalSize(old);
    const dir = (goBack || _navHist[_navHist.length - 2] === title) ? -1 : 1;
    if (dir < 0) _navHist.pop(); else _navHist.push(title);
    // как в Telegram: окно одно, страницы сдвигаются. Вперёд — новая наезжает справа поверх,
    // старая уходит чуть влево и темнеет; назад — наоборот.
    // Всё на transform/clip-path: браузер не пересчитывает раскладку на каждом кадре → без фризов.
    const ghost = old.querySelector(':scope > .m-page') || old; ghost.classList.add('m-ghost');
    old.remove();
    m.classList.add('nav'); bg.appendChild(m);
    // меряем и запускаем после того, как вызвавший код заполнит страницу (он делает это сразу после modal())
    m._navEnd = () => { };
    queueMicrotask(() => {
    if (!m.isConnected) { ghost.remove(); m._navEnd = null; return; }
    m._navEnd = null;
      const s1 = modalSize(m), rad = parseFloat(getComputedStyle(m).borderTopLeftRadius) || 12;
      const page = m.querySelector(':scope > .m-page');
      const W = Math.max(s0.w, s1.w), H = Math.max(s0.h, s1.h);
      m.style.width = W + 'px'; m.style.height = H + 'px'; m.style.maxHeight = 'none'; m.style.maxWidth = 'none';
      page.style.cssText = `position:absolute;left:${(W - s1.w) / 2}px;top:${(H - s1.h) / 2}px;width:${s1.w}px;height:${s1.h}px;z-index:2`;
      ghost.style.cssText = `position:absolute;left:${(W - s0.w) / 2}px;top:${(H - s0.h) / 2}px;width:${s0.w}px;height:${s0.h}px;z-index:${dir > 0 ? 1 : 3}`;
      m.appendChild(ghost);
      const shade = document.createElement('div'); shade.className = 'm-shade'; shade.style.zIndex = dir > 0 ? 1 : 2; m.appendChild(shade);
      if (dir > 0) shade.after(page); // вперёд: тень над старой, новая над тенью
      const ease = 'cubic-bezier(.25,.75,.25,1)', dur = 320;
      const ins = (z) => `inset(${(H - z.h) / 2}px ${(W - z.w) / 2}px round ${rad}px)`;
      const anims = [m.animate([{ clipPath: ins(s0) }, { clipPath: ins(s1) }], { duration: dur, easing: ease })];
      if (dir > 0) {
        anims.push(ghost.animate([{ transform: 'none' }, { transform: 'translateX(-28%)' }], { duration: dur, easing: ease, fill: 'forwards' }));
        anims.push(shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: ease, fill: 'forwards' }));
        anims.push(page.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: dur, easing: ease }));
        page.classList.add('m-edge');
      } else {
        anims.push(page.animate([{ transform: 'translateX(-28%)' }, { transform: 'none' }], { duration: dur, easing: ease }));
        anims.push(shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, easing: ease, fill: 'forwards' }));
        anims.push(ghost.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: dur, easing: ease, fill: 'forwards' }));
        ghost.classList.add('m-edge');
      }
      const noScroll = () => { m.scrollLeft = 0; m.scrollTop = 0; }; m.addEventListener('scroll', noScroll);
      let ended = false;
      const end = m._navEnd = () => {
        if (ended) return; ended = true; m._navEnd = null; m.removeEventListener('scroll', noScroll); noScroll();
        anims.forEach(a => { try { a.cancel(); } catch (e) { } });
        ghost.remove(); shade.remove(); page.style.cssText = ''; page.classList.remove('m-edge');
        m.style.width = m.style.height = m.style.maxHeight = m.style.maxWidth = ''; m._roReset = true;
        if (m.isConnected) smoothResize(m, s1.h); // содержимое догрузилось во время перехода — дорастаем плавно
      };
      Promise.all(anims.map(a => a.finished)).then(end, () => { });
      setTimeout(end, dur + 400);
    });
  } else {
    if (_navFrom && !_navFrom.taken) { _navFrom.taken = true; modalExit(_navFrom.bg, _navFrom.m); _navFrom = null; }
    bg = h('<div class="modal-back"></div>');
    bg.appendChild(m); document.body.appendChild(bg);
    _navHist.length = 0; _navHist.push(title);
  }
  // страница выросла/уменьшилась уже после показа (догрузились данные) — окно меняет размер плавно,
  // а не прыгает: clip-path + сдвиг содержимого, без пересчёта раскладки на кадрах
  if (window.ResizeObserver) {
    let lastH = 0;
    const ro = new ResizeObserver(() => {
      if (!m.isConnected) return ro.disconnect();
      const pg = m.querySelector(':scope > .m-page:not(.m-ghost)'); if (!pg) return;
      const hNow = m.getBoundingClientRect().height;
      if (m._navEnd || m._roReset || !lastH || Math.abs(hNow - lastH) < 3 || m.classList.contains('out')) { m._roReset = false; lastH = hNow; return; }
      const d = (hNow - lastH) / 2, rad = parseFloat(getComputedStyle(m).borderTopLeftRadius) || 12;
      const ease = 'cubic-bezier(.25,.75,.25,1)', dur = 240;
      if (d > 0) m.animate([{ clipPath: `inset(${d}px 0 round ${rad}px)` }, { clipPath: `inset(0 round ${rad}px)` }], { duration: dur, easing: ease });
      pg.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: dur, easing: ease });
      lastH = hNow;
    });
    requestAnimationFrame(() => { if (m.isConnected) { ro.observe(m); } });
  }
  bg.onmousedown = (e) => { if (e.target === bg) { const top = modalStack[modalStack.length - 1]; if (top && top.el.parentNode === bg) top.close(true); } };
  modalStack.push(api);
  emojify(m);
  // фокус только после перехода и без прокрутки: иначе браузер дёргал окно к полю посреди анимации
  const focusFirst = () => { if (m._navEnd) return setTimeout(focusFirst, 60); const f = m.querySelector(':scope > .m-page:not(.m-ghost) input:not([type=checkbox]),:scope > .m-page:not(.m-ghost) textarea') || m.querySelector('input:not([type=checkbox]),textarea'); if (f && m.isConnected) { f.focus({ preventScroll: true }); m.scrollLeft = 0; m.scrollTop = 0; } };
  setTimeout(focusFirst, 60);
  return api;
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (curMenu) { closeMenu(); return; }
  if ($('.viewer')) { $('.viewer').remove(); return; }
  if (modalStack.length) { modalStack[modalStack.length - 1].close(true); return; }
  if ($('.emoji-panel')) { $('.emoji-panel').remove(); return; }
  UI.escape();
});
function confirmBox(text, okLabel, opts = {}) {
  return new Promise((res) => {
    let val = false, checked = !!opts.checkDefault;
    const body = h(`<div><p>${esc(text)}</p>${opts.check ? `<div class="opt" style="margin-top:10px"><div class="cbox ${checked ? 'on' : ''}">${ic('check')}</div><div class="od">${esc(opts.check)}</div></div>` : ''}</div>`);
    if (opts.check) { const o = $('.opt', body); o.onclick = () => { checked = !checked; $('.cbox', o).classList.toggle('on', checked); }; }
    modal({ title: opts.title || 'MonoGram', body, buttons: [{ label: 'Отмена' }, { label: okLabel || 'OK', danger: opts.danger, action: () => { val = true; } }], onClose: () => res(val ? (opts.check ? { ok: true, checked } : true) : (opts.check ? { ok: false } : false)) });
  });
}
function field(label, value = '', opts = {}) {
  const f = h(`<div class="field"><${opts.area ? 'textarea rows="2"' : 'input'} placeholder=" " ${opts.max ? `maxlength="${opts.max}"` : ''} ${opts.type ? `type="${opts.type}"` : ''} spellcheck="false">${opts.area ? esc(value) + '</textarea>' : ''}<label>${esc(label)}</label>${opts.max && opts.counter ? '<span class="cnt"></span>' : ''}</div>`);
  const inp = f.querySelector('input,textarea'); if (!opts.area) inp.value = value;
  if (opts.max && opts.counter) { const c = $('.cnt', f); const upd = () => c.textContent = opts.max - inp.value.length; inp.addEventListener('input', upd); upd(); }
  f.input = inp; return f;
}

/* ---------- image viewer ---------- */
function viewImage(src, isSvg) {
  const v = h(`<div class="viewer"><img class="${isSvg ? '' : 'photo-v'}" src="${esc(src)}" alt=""><button class="ibtn vclose">${ic('close')}</button></div>`);
  v.onclick = () => v.remove(); document.body.appendChild(v);
}

/* картинки (аватарки, фото) проявляются после загрузки, а не рисуются построчно на медленном инете */
(() => {
  const SEL = '.ava img, img.photo, .svgbox img, .chan-card img';
  const prep = (img) => {
    if (img._fw || !img.matches(SEL)) return; img._fw = 1;
    if (img.complete && img.naturalWidth) return;
    img.classList.add('img-wait');
    const done = () => img.classList.remove('img-wait');
    img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true });
    setTimeout(done, 15000);
  };
  new MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'IMG') prep(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(prep);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
