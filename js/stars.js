"use strict";
/* ================= MonoGram extras: вериф, Premium, звёзды, бот, +888 ================= */
const MONO_ID = '00000000-0000-4000-8000-0000000000a1';
const BOT_ID = '00000000-0000-4000-8000-0000000000a2';
const RENT_ID = '00000000-0000-4000-8000-0000000000a3';
const STAR_D = 'M6.63869 12.1902L3.50621 14.1092C3.18049 14.3087 2.75468 14.2064 2.55515 13.8807C2.45769 13.7216 2.42864 13.5299 2.47457 13.3491L2.95948 11.4405C3.13452 10.7515 3.60599 10.1756 4.24682 9.86791L7.6642 8.22716C7.82352 8.15067 7.89067 7.95951 7.81418 7.80019C7.75223 7.67116 7.61214 7.59896 7.47111 7.62338L3.66713 8.28194C2.89387 8.41581 2.1009 8.20228 1.49941 7.69823L0.297703 6.69116C0.00493565 6.44581 -0.0335059 6.00958 0.211842 5.71682C0.33117 5.57442 0.502766 5.48602 0.687982 5.47153L4.35956 5.18419C4.61895 5.16389 4.845 4.99974 4.94458 4.75937L6.36101 1.3402C6.5072 0.987302 6.91179 0.819734 7.26469 0.965925C7.43413 1.03612 7.56876 1.17075 7.63896 1.3402L9.05539 4.75937C9.15496 4.99974 9.38101 5.16389 9.6404 5.18419L13.3322 5.47311C13.713 5.50291 13.9975 5.83578 13.9677 6.2166C13.9534 6.39979 13.8667 6.56975 13.7269 6.68896L10.9114 9.08928C10.7131 9.25826 10.6267 9.52425 10.6876 9.77748L11.5532 13.3733C11.6426 13.7447 11.414 14.1182 11.0427 14.2076C10.8642 14.2506 10.676 14.2208 10.5195 14.1249L7.36128 12.1902C7.13956 12.0544 6.8604 12.0544 6.63869 12.1902Z';
const ROSETTE_D = 'M5 7.2a2.2 2.2 0 0 1 2.2 -2.2h1a2.2 2.2 0 0 0 1.55 -.64l.7 -.7a2.2 2.2 0 0 1 3.12 0l.7 .7c.412 .41 .97 .64 1.55 .64h1a2.2 2.2 0 0 1 2.2 2.2v1c0 .58 .23 1.138 .64 1.55l.7 .7a2.2 2.2 0 0 1 0 3.12l-.7 .7a2.2 2.2 0 0 0 -.64 1.55v1a2.2 2.2 0 0 1 -2.2 2.2h-1a2.2 2.2 0 0 0 -1.55 .64l-.7 .7a2.2 2.2 0 0 1 -3.12 0l-.7 -.7a2.2 2.2 0 0 0 -1.55 -.64h-1a2.2 2.2 0 0 1 -2.2 -2.2v-1a2.2 2.2 0 0 0 -.64 -1.55l-.7 -.7a2.2 2.2 0 0 1 0 -3.12l.7 -.7a2.2 2.2 0 0 0 .64 -1.55v-1';

// общие градиенты один раз на документ
(function () {
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.style.position = 'absolute';
  defs.innerHTML = `<defs>
    <linearGradient id="mgPrem" x1="1.5" y1="12" x2="12" y2="2" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3E91F7"/><stop offset=".5" stop-color="#7568F8"/><stop offset="1" stop-color="#B958F3"/></linearGradient>
    <linearGradient id="mgStar" x1="7" y1="1" x2="7" y2="14" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFE047"/><stop offset=".5" stop-color="#FFB81C"/><stop offset="1" stop-color="#F58200"/></linearGradient></defs>`;
  (document.body || document.documentElement).appendChild(defs);
})();
const premStar = (size = 16, cls = '') => `<svg class="b-prem ${cls}" viewBox="0 0 14 15" width="${size}" height="${size}"><path d="${STAR_D}" fill="url(#mgPrem)"/></svg>`;
const goldStar = (size = 16, cls = '') => `<svg class="b-star ${cls}" viewBox="0 0 14 15" width="${size}" height="${size}"><path d="${STAR_D}" fill="url(#mgStar)"/></svg>`;
const verBadge = (size = 17) => `<svg class="b-ver" viewBox="0 0 24 24" width="${size}" height="${size}"><path class="ros" d="${ROSETTE_D}"/><path class="chk" d="M9 12l2 2l4 -4"/></svg>`;

function badges(p, clickable) {
  if (!p) return '';
  let s = '';
  if (p.premium) s += `<span class="nb" ${clickable ? `data-prem="${p.id}"` : ''}>${p.emoji_status ? statusBadge(p, clickable ? 22 : 19) : premStar(15)}</span>`;
  if (p.verified) s += `<span class="nb" title="Официальный аккаунт">${verBadge(17)}</span>`;
  if (p.verified_by) s += `<span class="nb" title="Верифицирован ${esc(verifierName(p.verified_by))}">${nexusBadge(17)}</span>`;
  return s ? `<span class="badges">${s}</span>` : '';
}
const verNote = (t) => `<div class="ver-note"><svg viewBox="0 0 24 24" width="18" height="18"><path class="ros" d="${ROSETTE_D}"/><path class="chk" d="M9 12l2 2l4 -4"/></svg>${t}</div>`;
function chatBadges(c) { if (!c || (!c.verified && !c.verified_by)) return ''; return `<span class="badges">${c.verified ? `<span class="nb" title="Официальный канал">${verBadge(17)}</span>` : ''}${c.verified_by ? `<span class="nb" title="Верифицирован ${esc(verifierName(c.verified_by))}">${nexusBadge(17)}</span>` : ''}</span>`; }
/* ---------- сторонняя верификация (Nexus) ---------- */
const NEXUS_ID = '00000000-0000-4000-8000-0000000000a4';
let _nxg = 0;
// логотип Nexus (от пользователя, viewBox 32): контур-восьмиугольник + два встречных завитка
const NX_OUT = 'M14 1.25h4c.88 0 1.72.35 2.34.97l9.44 9.44c.62.62.97 1.46.97 2.34v4c0 .88-.35 1.72-.97 2.34l-9.44 9.44c-.62.62-1.46.97-2.34.97h-4c-.88 0-1.72-.35-2.34-.97l-9.44-9.44A3.31 3.31 0 0 1 1.25 18v-4c0-.88.35-1.72.97-2.34l9.44-9.44c.62-.62 1.46-.97 2.34-.97Z';
const NX_IN = 'M14 3.9h4c.18 0 .35.07.47.2l9.43 9.43c.13.12.2.29.2.47v4c0 .18-.07.35-.2.47l-9.43 9.43c-.12.13-.29.2-.47.2h-4a.66.66 0 0 1-.47-.2L4.1 18.47a.66.66 0 0 1-.2-.47v-4c0-.18.07-.35.2-.47l9.43-9.43c.12-.13.29-.2.47-.2Z';
const NX_SW = 'M9.66 19.5c-2.44-2.94-2.11-7.12.69-9.8 3.21-3.07 8.19-2.69 11.51.9l-3.67 3.67q-.28.28-.68.28h-2.59q-.5 0-.85.35Z';
const nxLogo = (fill = '#fff') => `<path fill="${fill}" fill-rule="evenodd" d="${NX_OUT}${NX_IN}"/><path fill="${fill}" d="${NX_SW}"/><path fill="${fill}" transform="rotate(180 16 16)" d="${NX_SW}"/>`;
function nexusBadge(size = 17) {
  // метка = сам логотип Nexus, чёрно-белый: в светлой теме чёрный, в тёмной белый
  return `<svg class="b-nx" viewBox="0 0 32 32" width="${size}" height="${size}">${nxLogo('currentColor')}</svg>`;
}
function verifierName(id) { const v = S.verifiers && S.verifiers.get(id); return (v && v.name) || 'Nexus'; }
const nexusNote = (by, t) => `<div class="ver-note nx">${nexusBadge(18)}${t.replace('%', esc(verifierName(by)))}</div>`;
function dlgBadges(d) {
  if (!d) return '';
  if (d.chat.type === 'private') return badges(S.profiles.get(d.peer_id));
  if (d.chat.type === 'saved') return '';
  return chatBadges(d.chat);
}
function stars(cents, frac) {
  const v = (cents || 0) / 100;
  if (frac || v % 1) return v.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return fmtNum(Math.round(v));
}
function membersText(c) {
  if (c.hide_members) return c.type === 'channel' ? 'канал' : 'группа';
  const n = c.members_count || 0;
  return `${fmtNum(n)} ${c.type === 'channel' ? plural(n, 'подписчик', 'подписчика', 'подписчиков') : plural(n, 'участник', 'участника', 'участников')}`;
}

/* ---------- страны ---------- */
const COUNTRIES = { RU: 'Россия', UA: 'Украина', BY: 'Беларусь', KZ: 'Казахстан', UZ: 'Узбекистан', KG: 'Киргизия', TJ: 'Таджикистан', AM: 'Армения', GE: 'Грузия', AZ: 'Азербайджан', MD: 'Молдова', DE: 'Германия', GB: 'Великобритания', FR: 'Франция', PL: 'Польша', ES: 'Испания', IT: 'Италия', NL: 'Нидерланды', CZ: 'Чехия', LT: 'Литва', LV: 'Латвия', EE: 'Эстония', FI: 'Финляндия', TR: 'Турция', IL: 'Израиль', AE: 'ОАЭ', PK: 'Пакистан', IN: 'Индия', CN: 'Китай', JP: 'Япония', US: 'США', BR: 'Бразилия', MX: 'Мексика' };
const flag = (cc) => cc ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '';
const fmt888 = (d) => `+888 ${d.slice(0, 4)} ${d.slice(4)}`;
const numPrice = (p) => Math.ceil(p * 0.9);
const TIER = [['Обычный', '#7d8b99', '#a9b6c3'], ['Редкий', '#2e9b62', '#5fd197'], ['Эпический', '#3e7bf7', '#7aa8ff'], ['Легендарный', '#8b4cf6', '#d06cf2'], ['Мифический', '#f08a00', '#ffd23f']];

/* ---------- фоны Premium (24 оттенка) ---------- */
const PREMIUM_BGS = [['#5b8cff', '#3b4fd8'], ['#7a5cff', '#4a2fc9'], ['#b45cff', '#7120c9'], ['#ff5ca8', '#c12a73'], ['#ff6b6b', '#c23b3b'], ['#ff9a4d', '#d0601c'], ['#ffc44d', '#d68c12'], ['#9ed65a', '#4f9a22'], ['#45d08f', '#16895a'], ['#33c6c6', '#137f8e'], ['#45b3ff', '#1a6fc4'], ['#6e7dff', '#2b2f9e'],
  ['#ff7eb3', '#7a5cff'], ['#ffb86b', '#ff5c8a'], ['#5ce1e6', '#3b6cff'], ['#a1ff8b', '#2ab3a6'], ['#ffd86b', '#ff7a45'], ['#c084fc', '#6366f1'], ['#f472b6', '#7c3aed'], ['#38bdf8', '#7c3aed'], ['#34d399', '#0ea5e9'], ['#fb923c', '#db2777'], ['#94a3b8', '#334155'], ['#2d2d3a', '#0d0d14'],
  // 24 новых (2026-12-12), индексы 24..47 — нужен патч 18
  ['#ff8a80', '#8e24aa'], ['#ffd180', '#f4511e'], ['#b9f6ca', '#00897b'], ['#80d8ff', '#283593'], ['#ea80fc', '#311b92'], ['#ffe57f', '#2e7d32'],
  ['#f8bbd0', '#ad1457'], ['#ffccbc', '#5d4037'], ['#c5e1a5', '#33691e'], ['#b2ebf2', '#006064'], ['#d1c4e9', '#4527a0'], ['#ffecb3', '#e65100'],
  ['#ff6f91', '#ff9671'], ['#845ec2', '#00c9a7'], ['#f9f871', '#ff6f91'], ['#00d2fc', '#4d8076'], ['#c34a36', '#4b4453'], ['#ffc75f', '#845ec2'],
  ['#3a1c71', '#d76d77'], ['#0f2027', '#2c5364'], ['#232526', '#5b6467'], ['#41295a', '#2f0743'], ['#134e5e', '#71b280'], ['#614385', '#516395']];
const BG_FIRST = 13; // сколько фонов видно сразу, остальные под «Показать ещё»
const premiumBgStyle = (i) => { const g = PREMIUM_BGS[i]; return g ? `--pb1:${g[0]};--pb2:${g[1]}` : ''; };

/* ---------- кошелёк ---------- */
const Wallet = {
  cents: 0,
  async load() { const { data } = await sb.from('wallets').select('cents').maybeSingle(); this.cents = (data ? +data.cents : 0) + (this.adj || 0); this.paint(); },
  held: 0, pending: null,
  adj: 0,
  set(c, force) { if (this.held && !force) { this.pending = +c; return; } this.cents = +c + (this.adj || 0); this.paint(); },
  hold() { this.held++; },
  release(c) { this.held = Math.max(0, this.held - 1); const v = c != null ? +c : this.pending; this.pending = null; if (v != null && !isNaN(v)) { this.cents = v + (this.adj || 0); this.paint(); } },
  paint() { $$('[data-balance]').forEach(el => el.textContent = stars(this.cents, el.dataset.balance === 'frac')); },
};

/* ---------- частицы-звёздочки вокруг иконки ---------- */
function sparkles(n = 14, gold) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * .4, r = 52 + Math.random() * 34;
    const x = Math.cos(a) * r, y = Math.sin(a) * r * .75, sz = 6 + Math.random() * 8, d = (Math.random() * 3).toFixed(2);
    s += `<i style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;--d:${d}s;width:${sz.toFixed(0)}px;height:${sz.toFixed(0)}px">${gold ? goldStar(sz) : premStar(sz)}</i>`;
  }
  return `<div class="sparkles">${s}</div>`;
}

/* ================= Premium ================= */
const PREMIUM_PLANS = [[12, 13500, 25], [6, 7500, 17], [1, 1500, 0]];
const PREMIUM_PERKS = [
  ['at', '#ff7a45', 'Имена дешевле и больше', 'Доп. имя за 500 ⭐ вместо 1000, всего до 40 имён вместо 20.'],
  ['megaphone', '#2fb5a5', 'Больше публичных чатов', 'До 20 публичных каналов и 20 групп с @именем вместо 10.'],
  ['pin', '#3e91f7', 'Больше закреплённых чатов', 'До 10 закреплённых чатов вместо 5.'],
  ['star', '#7568f8', 'Значок Premium', 'Звезда рядом с вашим именем в чатах, списках и профиле.'],
  ['palette', '#e05cc1', 'Фон и узор профиля', `${PREMIUM_BGS.length} градиентов и свой узор из символов вокруг аватарки.`],
  ['smile', '#f5a623', 'Свой статус', 'Любая картинка (PNG, SVG) вместо звезды рядом с именем.'],
  ['camera', '#34c759', 'Анимированная аватарка', 'GIF или короткое видео вместо фото профиля.'],
  ['heart', '#ff5c8a', 'До 3 реакций', 'Ставьте до трёх реакций на одно сообщение.'],
  ['lock', '#5856d6', 'Платные сообщения', 'Незнакомцы пишут вам только за выбранное число ⭐.'],
  ['phone', '#ff9500', 'Скидка 10% на +888', 'Аренда анонимных номеров дешевле.'],
  ['brush', '#00b2ff', 'Свой цвет акцента', 'Любой цвет интерфейса, а не только из набора.'],
];
const Premium = {
  perksHtml() {
    return PREMIUM_PERKS.map(([icn, col, t, d]) => `<div class="perk"><div class="pk-ic" style="background:${col}">${icn === 'star' ? premStar(20, 'w') : ic(icn)}</div><div><b>${t}</b><span>${d}</span></div></div>`).join('');
  },
  // чужая звезда: «X является обладателем Premium»
  about(uid) {
    const p = S.profiles.get(uid); if (!p) return;
    if (uid === S.me) return this.page();
    const body = h(`<div class="prem-sheet"><div class="prem-hero">${sparkles(16)}<div class="big">${premStar(78)}</div></div>
      <h2>MonoGram Premium</h2><p><b>${esc(profName(p))}</b> является обладателем подписки MonoGram Premium.</p>
      <div class="perks">${this.perksHtml()}</div>
      <button class="bigbtn prem-btn">Подключить за ${fmtNum(1500)} ⭐ в месяц</button></div>`);
    const m = modal({ title: '', body });
    $('.prem-btn', body).onclick = () => { m.close(); this.page(); };
  },
  page(giftTo) {
    const me = S.profiles.get(S.me) || {};
    const plans = giftTo ? [[12, 13500, 25], [6, 7500, 17], [3, 4000, 11]] : PREMIUM_PLANS;
    let sel = plans[0][0];
    const target = giftTo ? S.profiles.get(giftTo) : null;
    const active = !giftTo && me.premium;
    const body = h(`<div class="prem-sheet">
      <div class="prem-hero">${sparkles(18)}<div class="big">${giftTo ? avaHtml('user', target, 86) : premStar(78)}</div></div>
      <h2>${giftTo ? 'Подарить Premium' : 'MonoGram Premium'}</h2>
      <p>${giftTo ? `Подарите <b>${esc(profName(target))}</b> доступ к функциям MonoGram Premium.` : active ? `Подписка активна до <b>${fullDate(me.premium_until).replace(/ в .*/, '')}</b>. Можно продлить заранее — срок прибавится.` : 'Больше возможностей и значок у вашего имени.'}</p>
      <div class="plans">${plans.map(([mo, pr, off]) => `<div class="plan ${mo === sel ? 'on' : ''}" data-mo="${mo}"><div class="radio ${mo === sel ? 'on' : ''}"></div><div class="pl-t"><b>${mo} ${plural(mo, 'месяц', 'месяца', 'месяцев')}${off ? ` <span class="off">−${off}%</span>` : ''}</b><span>${fmtNum(Math.round(pr / mo))} ⭐ в месяц</span></div><div class="pl-p">${goldStar(15)} ${fmtNum(pr)}</div></div>`).join('')}</div>
      <div class="perks">${this.perksHtml()}</div>
      ${active ? `<div class="sec-title" style="margin-top:6px">Фон профиля</div><div class="bg-grid"><button class="bgc none ${me.premium_bg == null ? 'on' : ''}" data-bg="" title="Без фона">${ic('close')}</button>${PREMIUM_BGS.slice(0, BG_FIRST).map((g, i) => `<button class="bgc ${me.premium_bg === i ? 'on' : ''}" data-bg="${i}" style="${premiumBgStyle(i)}"></button>`).join('')}</div><div class="bg-more"><div class="bg-grid">${PREMIUM_BGS.slice(BG_FIRST).map((g, j) => { const i = j + BG_FIRST; return `<button class="bgc ${me.premium_bg === i ? 'on' : ''}" data-bg="${i}" style="${premiumBgStyle(i)}"></button>`; }).join('')}</div></div><button class="bg-more-btn" id="bgMore">Показать ещё ${PREMIUM_BGS.length - BG_FIRST} ${ic('down')}</button>` : ''}
      ${active ? `<div class="sec-title" style="margin-top:6px">Статус</div><div class="opt opt-l" id="stSet">${me.emoji_status ? statusBadge(me, 28) : premStar(24)}<div class="od">${me.emoji_status ? 'Сменить статус' : 'Загрузить статус'}<small>PNG, SVG или любое фото — можно с прозрачным фоном</small></div>${me.emoji_status ? `<button class="pillbtn" id="stDel">Убрать</button>` : ''}</div>
      <div class="sec-title">Узор профиля</div><div class="opt opt-l" id="ptSet">${me.premium_pattern ? `<img class="pt-prev" src="${esc(avatarUrl(me.premium_pattern))}" alt="">` : ic('palette')}<div class="od">${me.premium_pattern ? 'Сменить узор' : 'Загрузить узор'}<small>Символы вокруг аватарки в профиле: PNG, SVG, можно без прозрачного фона</small></div>${me.premium_pattern ? `<button class="pillbtn" id="ptDel">Убрать</button>` : ''}</div>
      <div class="sec-title">Платные сообщения</div><div class="opt opt-l" id="pmRow"><div class="od">Незнакомцы платят за сообщение<small>Контакты и те, кому вы писали, — бесплатно</small></div><input class="pm-in" id="pmIn" type="number" min="0" max="10000" step="1" placeholder="0"> ⭐</div>` : ''}
      <div class="bal-line">Ваш баланс: ${goldStar(14)} <span data-balance>${stars(Wallet.cents)}</span></div>
      <button class="bigbtn prem-btn"></button></div>`);
    const btn = $('.prem-btn', body);
    const paint = () => {
      const pr = plans.find(x => x[0] === sel)[1];
      btn.textContent = `${giftTo ? 'Подарить' : active ? 'Продлить' : 'Подключить'} за ${fmtNum(pr)} ⭐`;
      body.querySelectorAll('.plan').forEach(x => { const on = +x.dataset.mo === sel; x.classList.toggle('on', on); $('.radio', x).classList.toggle('on', on); });
    };
    body.querySelectorAll('.plan').forEach(x => x.onclick = () => { sel = +x.dataset.mo; paint(); });
    const bm = $('#bgMore', body); if (bm) {
      const more = $('.bg-more', body); if (me.premium_bg >= BG_FIRST) { more.classList.add('open'); bm.remove(); }
      else bm.onclick = () => { const hh = $('.bg-grid', more).offsetHeight; more.classList.add('open'); more.style.overflow = 'hidden'; more.animate([{ height: '0px', opacity: 0 }, { height: hh + 'px', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => { more.style.overflow = ''; }; more.querySelectorAll('.bgc').forEach((x, k) => x.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 15 * k, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' })); bm.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = () => bm.remove(); };
    }
    body.querySelectorAll('[data-bg]').forEach(b => b.onclick = async () => {
      const v = b.dataset.bg === '' ? null : +b.dataset.bg;
      try { await rpc('set_premium_bg', { p_bg: v }); body.querySelectorAll('.bgc').forEach(x => x.classList.toggle('on', x === b)); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); UI.onProfile(S.me); }
      catch (e) { toast(errText(e)); }
    });
    paint();
    const m = modal({ title: '', body });
    const stSet = $('#stSet', body);
    if (stSet) {
      stSet.onclick = (e) => { if (e.target.closest('#stDel')) return; m.close(); setMyStatus(); };
      const sd = $('#stDel', body); if (sd) sd.onclick = () => { m.close(); clearMyStatus(); };
      const pt = $('#ptSet', body); if (pt) pt.onclick = (e) => { if (e.target.closest('#ptDel')) return; m.close(); setMyPattern(); };
      const pd = $('#ptDel', body); if (pd) pd.onclick = () => { m.close(); clearMyPattern(); };
      const pin = $('#pmIn', body);
      sb.from('profile_private').select('msg_price').maybeSingle().then(({ data }) => { if (data && data.msg_price) pin.value = data.msg_price; });
      pin.onchange = async () => {
        const v = Math.max(0, Math.min(10000, Math.round(+pin.value || 0))); pin.value = v || '';
        try { await rpc('set_message_price', { p_stars: v }); toast(v ? `Незнакомцы платят ${fmtNum(v)} ⭐ за сообщение.` : 'Платные сообщения выключены.'); } catch (er) { toast(errText(er)); }
      };
    }
    btn.onclick = async () => {
      const pr = plans.find(x => x[0] === sel)[1];
      if (Wallet.cents < pr * 100) { toast(`Не хватает звёзд: нужно ${fmtNum(pr)} ⭐.`, { label: 'Заработать', fn: () => { m.close(); Stars.openBot(); } }); return; }
      if (!(await confirmBox(giftTo ? `Подарить Premium на ${sel} ${plural(sel, 'месяц', 'месяца', 'месяцев')} за ${fmtNum(pr)} ⭐?` : `Оплатить Premium на ${sel} ${plural(sel, 'месяц', 'месяца', 'месяцев')} за ${fmtNum(pr)} ⭐?`, 'Оплатить'))) return;
      btn.disabled = true;
      try {
        await rpc('buy_premium', { p_months: sel, p_to: giftTo || null });
        await Wallet.load(); await loadProfiles([giftTo || S.me], true); if (!giftTo) S.profile = S.profiles.get(S.me);
        UI.onProfile(giftTo || S.me); List.schedule();
        m.close(); celebrate(); toast(giftTo ? 'Подарок отправлен!' : 'MonoGram Premium подключён!');
      } catch (e) { btn.disabled = false; toast(errText(e)); }
    };
  },
};
function celebrate() {
  const c = h(`<div class="celebrate">${Array.from({ length: 36 }, () => `<i style="left:${Math.random() * 100}%;--d:${(Math.random() * .6).toFixed(2)}s;--r:${Math.round(Math.random() * 360)}deg">${Math.random() < .5 ? premStar(16) : goldStar(16)}</i>`).join('')}</div>`);
  document.body.appendChild(c); setTimeout(() => c.remove(), 2600);
}

/* ================= Звёзды ================= */
const Stars = {
  async openBot() { let cid = [...S.dialogs.values()].find(d => d.peer_id === BOT_ID); if (!cid) { const id = await rpc('ensure_bot_chat'); await refreshDialog(id); cid = S.dialogs.get(id); } if (cid) UI.openChat(cid.chat.id); closeAllModals(); },
  async open() {
    await Wallet.load();
    const body = h(`<div class="stars-page">
      <div class="prem-hero">${sparkles(18, true)}<div class="big">${goldStar(78)}</div></div>
      <h2>Звёзды MonoGram</h2><p>Звёзды нужны для MonoGram Premium, аренды номеров +888 и подарков друзьям.</p>
      <button class="bigbtn gray" id="stTop">${ic('plus')} Пополнить баланс</button>
      <div class="bal-line">Ваш баланс: ${goldStar(14)} <b data-balance="frac">${stars(Wallet.cents, true)}</b></div>
      <div class="opt" id="stGift">${ic('gift')}<div class="od">Подарить звёзды друзьям</div></div>
      <div class="opt" id="stEarn">${ic('activity')}<div class="od">Заработать звёзды<small>Кликер и казино в @StarsBot</small></div></div>
      <div class="tabs"><button class="on" data-f="all">Все операции</button><button data-f="in">Зачисления</button><button data-f="out">Списания</button></div>
      <div id="stTx"><div class="loader"></div></div></div>`);
    const m = modal({ title: '', body, back: () => Settings.main() });
    $('#stTop', body).onclick = $('#stEarn', body).onclick = () => { m.close(); this.openBot(); };
    $('#stGift', body).onclick = () => { m.close(); pickPeer('Кому подарить звёзды?', (uid) => this.gift(uid)); };
    const { data: tx } = await sb.from('star_tx').select('*').order('updated_at', { ascending: false }).limit(100);
    await loadProfiles((tx || []).map(t => t.peer_id));
    const draw = (f) => {
      const rows = (tx || []).filter(t => f === 'all' || (f === 'in' ? t.cents > 0 : t.cents < 0));
      $('#stTx', body).innerHTML = rows.length ? rows.map(t => {
        const p = t.peer_id && S.profiles.get(t.peer_id);
        const icon = p ? avaHtml('user', p, 42) : `<div class="tx-ic k-${t.kind}">${t.kind === 'click' ? '👆' : t.kind === 'casino' ? '🎰' : t.kind === 'premium' ? premStar(22, 'w') : t.kind === 'number' ? '📱' : t.kind === 'admin' ? verBadge(22) : (t.kind === 'verify' || t.kind === 'verify_fee') ? nexusBadge(24) : goldStar(22)}</div>`;
        return `<div class="tx">${icon}<div class="tx-m"><b>${esc(t.title)}</b><small>${fullDate(t.updated_at)}</small></div><div class="tx-v ${t.cents > 0 ? 'plus' : 'minus'}">${t.cents > 0 ? '+' : '−'}${stars(Math.abs(t.cents))} ${goldStar(13)}</div></div>`;
      }).join('') : '<div class="hint" style="text-align:center;padding:24px">Операций пока нет.</div>';
      emojify($('#stTx', body));
    };
    body.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { body.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.f); });
    draw('all');
  },
  gift(uid) {
    const p = S.profiles.get(uid); let sel = 50;
    const amounts = [50, 100, 250, 500, 1000, 2500];
    const body = h(`<div class="gift-pick"><div class="prem-hero">${sparkles(12, true)}<div class="big">${avaHtml('user', p, 80)}</div></div>
      <h2>Подарить звёзды</h2><p>Подарок для <b>${esc(profName(p))}</b>. Если не заберут за 7 дней — звёзды вернутся вам.</p>
      <div class="amt-grid">${amounts.map(a => `<button class="amt ${a === sel ? 'on' : ''}" data-a="${a}">${goldStar(18)}<b>${fmtNum(a)}</b></button>`).join('')}</div>
      <div class="gf-custom"><input id="gfAmt" type="text" inputmode="numeric" placeholder="Своя сумма (10 – 2 500)" maxlength="4"></div>
      <div class="bal-line">Ваш баланс: ${goldStar(14)} <span data-balance>${stars(Wallet.cents)}</span></div>
      <button class="bigbtn gold" id="gfGo"></button></div>`);
    const go = $('#gfGo', body);
    const amt = $('#gfAmt', body);
    const paint = () => { go.textContent = `Подарить ${fmtNum(sel)} ⭐`; go.disabled = sel < 10 || sel > 2500; body.querySelectorAll('.amt').forEach(x => x.classList.toggle('on', +x.dataset.a === sel)); };
    amt.addEventListener('input', () => { amt.value = amt.value.replace(/\D/g, ''); const v = +amt.value; if (v) sel = Math.min(v, 2500); else sel = 50; paint(); });
    body.querySelectorAll('.amt').forEach(b => b.onclick = () => { sel = +b.dataset.a; amt.value = ''; paint(); }); paint();
    const m = modal({ title: '', body });
    go.onclick = async () => {
      if (sel < 10 || sel > 2500) return toast('Можно подарить от 10 до 2 500 ⭐.');
      if (Wallet.cents < sel * 100) return toast('Недостаточно звёзд.', { label: 'Заработать', fn: () => { m.close(); this.openBot(); } });
      go.disabled = true;
      try { await rpc('gift_stars', { p_to: uid, p_stars: sel }); await Wallet.load(); m.close(); celebrate(); toast('Подарок отправлен!'); const cid = [...S.dialogs.values()].find(d => d.peer_id === uid); if (!cid) { const id = await rpc('get_private_chat', { p_user: uid }); await refreshDialog(id); } }
      catch (e) { go.disabled = false; toast(errText(e)); }
    };
  },
};
function closeAllModals() { while (modalStack.length) modalStack[modalStack.length - 1].close(true); }

// Выбор человека: из личных чатов или по @имени / ID
function pickPeer(title, done) {
  const body = h(`<div><div class="search" style="margin:0 0 8px">${ic('search')}<input placeholder="Имя, @username или ID" id="ppQ"></div><div class="pick-list" id="ppList"></div></div>`);
  const m = modal({ title, body });
  const list = $('#ppList', body);
  const base = [...S.dialogs.values()].filter(d => d.chat.type === 'private' && d.peer_id && ![BOT_ID, MONO_ID].includes(d.peer_id)).map(d => S.profiles.get(d.peer_id)).filter(Boolean);
  const draw = (arr) => {
    list.innerHTML = '';
    arr.forEach(p => { const el = h(`<div class="row">${avaHtml('user', p)}<div class="mid"><div class="top"><div class="name"><span>${esc(profName(p))}</span>${badges(p)}</div></div><div class="bot"><div class="sub">${p.username ? '@' + esc(p.username) : esc(lastSeenText(p))}</div></div></div></div>`); el.onclick = () => { m.close(); done(p.id); }; list.appendChild(el); });
    if (!arr.length) list.innerHTML = '<div class="hint" style="text-align:center;padding:20px">Никого не нашли.</div>';
    emojify(list);
  };
  draw(base);
  $('#ppQ', body).addEventListener('input', debounce(async (e) => {
    const q = e.target.value.trim(); if (!q) return draw(base);
    let ids = [];
    if (/^\d{6,10}$/.test(q)) { const id = await rpc('resolve_public_id', { p_id: +q }).catch(() => null); if (id) ids.push(id); }
    else { const r = await rpc('search_global', { p_q: q }).catch(() => []); ids = r.filter(x => x.kind === 'user').map(x => x.id); }
    ids = ids.filter(id => id !== S.me && id !== BOT_ID && id !== MONO_ID);
    await loadProfiles(ids); draw(ids.map(id => S.profiles.get(id)).filter(Boolean));
  }, 300));
}

/* ================= Мини-приложения бота ================= */
/* Кликер: очередь кликов живёт вне окна и в localStorage — если пропал интернет, закрыл окно
   или перезагрузил страницу, клики не теряются и досылаются порциями, когда связь вернётся. */
const Clicker = {
  q: null, sending: false, flying: 0, timer: null, ui: null, CHUNK: 60, lastAt: 0,
  key() { return 'mg-ck-' + S.me; },
  load() {
    if (this.q && this.q.me === S.me) return this.q;
    let d = null; try { d = JSON.parse(localStorage.getItem(this.key()) || 'null'); } catch (e) { }
    this.q = { me: S.me, iv: (d && d.iv) || [], hold: (d && d.hold) || [], local: (d && +d.local) || 0 };
    this.sync(); return this.q;
  },
  save() { const q = this.q; if (!q) return; try { if (q.iv.length || q.local) localStorage.setItem(this.key(), JSON.stringify({ iv: q.iv, hold: q.hold, local: q.local })); else localStorage.removeItem(this.key()); } catch (e) { } },
  // неотправленные/летящие клики добавляются к балансу с сервера, чтобы цифра не прыгала назад
  sync() { Wallet.adj = (this.q ? this.q.local : 0) + this.flying; },
  kick() { if (!this.timer) this.timer = setInterval(() => this.flush(), 3000); },
  async flush() {
    const q = this.load();
    if (this.sending || Date.now() - this.lastAt < 2700) return; // сервер засчитывает ~25 кликов/с с прошлой отправки
    if (!q.iv.length) { if (!this.ui) { clearInterval(this.timer); this.timer = null; } if (q.local && !this.flying) { q.local = 0; this.sync(); this.save(); } return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    this.sending = true; this.lastAt = Date.now();
    const n = Math.min(this.CHUNK, q.iv.length), batch = q.iv.slice(0, n), hb = q.hold.slice(0, n);
    const part = q.iv.length ? Math.round(q.local * n / q.iv.length) : q.local;
    q.iv = q.iv.slice(n); q.hold = q.hold.slice(n); q.local -= part; this.flying = part; this.sync(); this.save();
    try {
      const r = await rpc('bot_clicks', { p_intervals: batch, p_holds: hb }).catch(e => /p_holds|PGRST202|Could not find the function/i.test((e && (e.message || e.code)) || '') ? rpc('bot_clicks', { p_intervals: batch }) : Promise.reject(e));
      this.flying = 0; this.sync(); this.save(); Wallet.set(r.balance);
      if (this.ui) this.ui.server(r);
      if (r.auto) toast('Похоже на автокликер — эти клики не засчитаны.');
      else if (r.accepted < r.sent * (r.per || 25) && r.today >= r.cap) toast(`Дневной лимит ${stars(r.cap)} ⭐ достигнут. Возвращайся завтра!`);
    } catch (e) {
      // не дошло — вернуть в начало очереди и попробовать позже
      q.iv = batch.concat(q.iv); q.hold = hb.concat(q.hold); q.local += this.flying; this.flying = 0; this.sync(); this.save();
    }
    this.sending = false;
    if (q.iv.length >= this.CHUNK) setTimeout(() => this.flush(), 2800); // хвост после обрыва связи — следующей порцией
  },
  resume() { const q = this.load(); if (q.iv.length) { this.kick(); this.flush(); } },
  open() {
    const q = this.load();
    let downAt = 0, last = 0, today = 0, cap = 150000, per = 85;
    const body = h(`<div class="mini clicker"><div class="mini-top"><div class="mini-bal">${goldStar(22)} <b data-balance="frac">${stars(Wallet.cents, true)}</b></div><div class="mini-sub">Сегодня: <span id="ckToday">—</span> из <span id="ckCap">1500</span> ⭐</div><div class="bar"><i id="ckBar"></i></div></div>
      <button class="ck-btn noripple" id="ckBtn"><span class="ck-inner">${goldStar(84)}</span></button>
      <div class="hint" style="text-align:center"><span id="ckPer">0,85</span> ⭐ за клик. Кликай мышкой или пальцем — автокликеры не засчитываются.</div></div>`);
    const extra = () => this.q.local + this.flying;
    const paintToday = () => { $('#ckCap', body).textContent = stars(cap); $('#ckPer', body).textContent = stars(per); const t = Math.min(cap, today + extra()); $('#ckToday', body).textContent = stars(t, true); $('#ckBar', body).style.width = (t / cap * 100) + '%'; };
    this.ui = { server: (r) => { today = r.today; cap = r.cap; if (r.per) per = r.per; paintToday(); } };
    const onNet = () => this.flush();
    window.addEventListener('online', onNet);
    modal({ title: 'MonoGram Stars · Кликер', body, onClose: () => { this.ui = null; window.removeEventListener('online', onNet); this.flush(); } });
    sb.from('click_state').select('day,day_cents').maybeSingle().then(({ data }) => { const td = new Date().toISOString().slice(0, 10); today = data && data.day === td ? data.day_cents : 0; paintToday(); });
    rpc('bot_clicks', { p_intervals: [] }).then(r => { cap = r.cap; if (r.per) per = r.per; Wallet.set(r.balance); paintToday(); }).catch(() => {});
    paintToday(); this.kick(); this.flush();
    const btn = $('#ckBtn', body);
    btn.addEventListener('pointerdown', (e) => {
      if (!e.isTrusted || e.button > 0) return;
      const now = performance.now(); q.iv.push(last ? Math.min(60000, Math.round(now - last)) : 1000); last = now; downAt = now;
      if (today + extra() < cap) { const add = Math.min(per, cap - today - extra()); q.local += add; this.sync(); Wallet.cents += add; Wallet.paint(); paintToday(); }
      this.save();
      btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit');
      const f = h(`<span class="ck-float" style="left:${e.offsetX}px;top:${e.offsetY}px">+${stars(per)}</span>`); btn.appendChild(f); setTimeout(() => f.remove(), 700);
      if (q.iv.length >= this.CHUNK) this.flush();
    });
    // сколько держали кнопку: у автокликера 0–2 мс, у человека десятки мс
    const up = (e) => { if (!downAt || !e.isTrusted) return; q.hold.push(Math.min(2000, Math.round(performance.now() - downAt))); downAt = 0; this.save(); };
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', () => { downAt = 0; });
    btn.addEventListener('keydown', (e) => e.preventDefault());
  },
};
const Casino = {
  open() {
    let game = 'slot', bet = 10, busy = false, choice = 'heads', freeSpin = false, closed = false, target = null;
    let rk = null; // {t0, raf, poll, done}
    const body = h(`<div class="mini casino"><div class="mini-top"><div class="mini-bal">${goldStar(22)} <b data-balance="frac">${stars(Wallet.cents, true)}</b></div></div>
      <div class="tabs"><button class="on" data-g="slot">🎰 Слот</button><button data-g="coin">🪙 Монетка</button><button data-g="rocket">🚀 Ракета</button></div>
      <div class="cs-stage" id="csStage"></div>
      <div class="sec-title">Ставка</div><div class="bets">${[10, 50, 100, 500, 1000, 2500, 5000].map(b => `<button class="${b === bet ? 'on' : ''}" data-b="${b}">${goldStar(14)} ${b}</button>`).join('')}</div>
      <button class="bigbtn gold" id="csGo">Играть</button><button class="bigbtn free-spin" id="csFree" hidden>🎁 Бесплатный спин · ставка 50 ⭐</button><div class="hint" id="csRule" style="text-align:center"></div></div>`);
    const stage = $('#csStage', body), rule = $('#csRule', body), go = $('#csGo', body), freeBtn = $('#csFree', body);
    const paintFree = () => { freeBtn.hidden = !(freeSpin && game === 'slot'); emojify(freeBtn); };
    const fmtX = (m) => (+m).toFixed(2).replace('.', ',') + '×';
    const drawStage = () => {
      go.textContent = 'Играть'; go.classList.remove('cashout');
      if (game === 'slot') { stage.innerHTML = `<div class="reels"><div class="reel">🍒</div><div class="reel">⭐</div><div class="reel">💎</div></div><div class="cs-res" id="csRes">&nbsp;</div>`; rule.textContent = '💎💎💎 ×30 · 7️⃣7️⃣7️⃣ ×15 · ⭐⭐⭐ ×10 · любые три ×5 · пара ×1,5'; }
      else if (game === 'coin') { stage.innerHTML = `<div class="coin" id="csCoin"><div class="side h">О</div><div class="side t">Р</div></div><div class="pick2"><button data-c="heads" class="${choice === 'heads' ? 'on' : ''}">Орёл</button><button data-c="tails" class="${choice === 'tails' ? 'on' : ''}">Решка</button></div><div class="cs-res" id="csRes">&nbsp;</div>`; rule.textContent = 'Угадал сторону — ×2'; stage.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { choice = b.dataset.c; stage.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); }); }
      else {
        stage.innerHTML = `<div class="rk" id="rk"><div class="rk-trail"></div><div class="rk-ship" id="rkShip">🚀</div><div class="rk-mult" id="rkM">1,00×</div></div><div class="rk-auto"><span>Автовывод</span>${[null, 1.5, 2, 3, 5, 10].map(t => `<button data-t="${t || ''}" class="${target === t ? 'on' : ''}">${t ? String(t).replace('.', ',') + '×' : 'выкл'}</button>`).join('')}</div><div class="cs-res" id="csRes">&nbsp;</div>`;
        rule.textContent = 'Старт через 3 секунды. Множитель растёт, пока ракета летит — забери до взрыва или поставь автовывод.';
        stage.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (busy) return; target = b.dataset.t ? +b.dataset.t : null; stage.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b)); });
      }
      emojify(stage); emojify(rule); paintFree();
    };
    body.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { if (busy) return; game = b.dataset.g; body.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); drawStage(); });
    body.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { if (busy) return; bet = +b.dataset.b; body.querySelectorAll('[data-b]').forEach(x => x.classList.toggle('on', x === b)); });
    drawStage();
    rpc('casino_state').then(s => { freeSpin = !!(s && s.free_spin); paintFree(); }).catch(() => {});
    const stopRocket = () => { if (!rk) return; cancelAnimationFrame(rk.raf); clearInterval(rk.poll); rk.done = true; };
    modal({ title: 'MonoGram Stars · Казино', body, onClose: () => { closed = true; if (rk && !rk.done && !rk.cashing) { rk.cashing = true; rpc('rocket_cashout').then(r => { Wallet.set(r.balance, true); if (!r.crashed) toast(`Ракета: забрал ${fmtNum(r.win / 100)} ⭐`); }).catch(() => {}); } stopRocket(); } });

    const spinSlot = async (call) => {
      const res = $('#csRes', body); res.textContent = '\u00a0';
      const SYM = ['🍒', '🍋', '🔔', '⭐', '7️⃣', '💎'], reels = $$('.reel', stage);
      const spin = setInterval(() => reels.forEach(r => { r.textContent = SYM[Math.floor(Math.random() * 6)]; emojify(r); }), 70);
      reels.forEach(r => r.classList.add('spin'));
      try {
        const [r] = await Promise.all([call(), sleep(900)]);
        clearInterval(spin);
        for (let i = 0; i < 3; i++) { if (i) await sleep(160); reels[i].textContent = r.reels[i]; reels[i].classList.remove('spin'); emojify(reels[i]); }
        Wallet.release(r.balance);
        res.className = 'cs-res ' + (r.mult > 1 ? 'win' : 'lose');
        res.textContent = r.mult > 1 ? `Выигрыш ${fmtNum(r.win / 100)} ⭐ (×${String(r.mult).replace('.', ',')})` : 'Не повезло';
        if (r.mult >= 10) celebrate();
      } catch (e) { clearInterval(spin); reels.forEach(x => x.classList.remove('spin')); throw e; }
    };

    freeBtn.onclick = async () => {
      if (busy || !freeSpin) return;
      busy = true; Wallet.hold(); freeBtn.disabled = go.disabled = true;
      try { await spinSlot(() => rpc('casino_free_spin')); freeSpin = false; }
      catch (e) { Wallet.release(); toast(errText(e)); if (String(e && e.message).includes('FREE_SPIN_USED')) freeSpin = false; }
      busy = false; freeBtn.disabled = go.disabled = false; paintFree();
    };

    const rocketEnd = (text, cls, bal) => {
      stopRocket(); if (bal != null) Wallet.set(bal, true);
      const res = $('#csRes', body); if (res) { res.className = 'cs-res ' + cls; res.textContent = text; }
      go.textContent = 'Играть'; go.classList.remove('cashout'); go.disabled = false; busy = false; rk = null;
    };
    const rocketBoom = (crash, bal) => {
      const box = $('#rk', body), m = $('#rkM', body), ship = $('#rkShip', body);
      if (box) box.classList.add('boom'); if (m) m.textContent = fmtX(crash);
      if (ship) { ship.textContent = '💥'; emojify(ship); }
      rocketEnd(`Взрыв на ${fmtX(crash)} — ставка сгорела`, 'lose', bal);
    };
    const rocketWin = (r) => {
      const m = $('#rkM', body), box = $('#rk', body); if (m) m.textContent = fmtX(r.mult); if (box) box.classList.add('won');
      rocketEnd(`${r.auto ? 'Автовывод' : 'Забрал'} на ${fmtX(r.mult)}: +${fmtNum(r.win / 100)} ⭐`, 'win', r.balance);
      if (r.mult >= 10) celebrate();
    };
    const startRocket = async () => {
      if (Wallet.cents < bet * 100) return toast('Недостаточно звёзд для этой ставки.');
      busy = true; go.disabled = true;
      drawStage();
      try {
        const r = await rpc('rocket_start', { p_bet: bet, p_target: target });
        if (closed) return;
        Wallet.set(r.balance, true);
        const k = +r.k || 0.09, me = { t0: performance.now() + (+r.delay_ms || 0), done: false };
        rk = me;
        const box = $('#rk', body), mEl = $('#rkM', body), ship = $('#rkShip', body);
        box.classList.add('countdown');
        const frame = () => {
          if (me.done) return;
          const now = performance.now();
          if (now < me.t0) {
            const s = Math.ceil((me.t0 - now) / 1000); mEl.textContent = String(s); go.textContent = 'Старт через ' + s + '…'; go.disabled = true;
            me.raf = requestAnimationFrame(frame); return;
          }
          if (!me.flying) { me.flying = true; box.classList.remove('countdown'); box.classList.add('fly'); go.disabled = !!me.cashing; go.classList.add('cashout'); }
          const t = (now - me.t0) / 1000, m = Math.floor(Math.exp(k * t) * 100) / 100;
          mEl.textContent = fmtX(m);
          go.innerHTML = `Забрать ${(Math.floor(bet * m * 100) / 100).toFixed(2).replace('.', ',')} ${goldStar(16)}`;
          const lift = Math.min(1, Math.log(m) / Math.log(10));
          ship.style.transform = `translate(${(lift * 90).toFixed(1)}px, ${(-lift * 70).toFixed(1)}px) rotate(${(-8 + Math.sin(t * 9) * 3).toFixed(1)}deg)`;
          box.style.setProperty('--lift', lift.toFixed(3));
          me.raf = requestAnimationFrame(frame);
        };
        me.raf = requestAnimationFrame(frame);
        me.poll = setInterval(async () => {
          if (me.done || me.cashing) return;
          try {
            const s = await rpc('rocket_status'); if (me.done || me.cashing || !s) return;
            if (s.crashed) rocketBoom(s.crash, s.balance);
            else if (!s.active && s.win) rocketWin(s);
            else if (!s.active) rocketEnd('Раунд завершён', 'push');
          } catch {}
        }, 300);
      } catch (e) { busy = false; go.disabled = false; toast(errText(e)); }
    };
    const cashout = async () => {
      const me = rk; if (!me || me.done || me.cashing) return;
      me.cashing = true; go.disabled = true;
      try {
        const r = await rpc('rocket_cashout');
        if (r.crashed) rocketBoom(r.crash, r.balance);
        else rocketWin(r);
      } catch (e) { if (/ROCKET_NOT_STARTED/.test(String(e && e.message))) { me.cashing = false; go.disabled = false; return; } rocketEnd(errText(e), 'push'); }
    };

    go.onclick = async () => {
      if (game === 'rocket') return rk ? (rk.flying ? cashout() : null) : (busy ? null : startRocket());
      if (busy) return; if (Wallet.cents < bet * 100) return toast('Недостаточно звёзд для этой ставки.');
      busy = true; Wallet.hold(); go.disabled = true; freeBtn.disabled = true;
      try {
        if (game === 'slot') await spinSlot(() => rpc('casino_play', { p_game: 'slot', p_bet: bet, p_choice: null }));
        else {
          const res = $('#csRes', body); res.textContent = '\u00a0';
          const c = $('#csCoin', body); c.classList.remove('heads', 'tails'); c.classList.add('flip');
          const [r] = await Promise.all([rpc('casino_play', { p_game: 'coin', p_bet: bet, p_choice: choice }), sleep(1100)]);
          c.classList.remove('flip'); c.classList.add(r.coin);
          Wallet.release(r.balance);
          res.className = 'cs-res ' + (r.mult > 1 ? 'win' : 'lose');
          res.textContent = r.mult > 1 ? `Выигрыш ${fmtNum(r.win / 100)} ⭐ (×2)` : (r.coin === 'heads' ? 'Выпал орёл — мимо' : 'Выпала решка — мимо');
        }
      } catch (e) { Wallet.release(); const c = $('#csCoin', body); if (c) c.classList.remove('flip'); toast(errText(e)); }
      busy = false; go.disabled = false; freeBtn.disabled = false;
    };
  },
};

/* ================= Номера +888 ================= */
const Numbers = {
  cache: new Map(), queue: new Set(), timer: null,
  get(d) { const r = this.cache.get(d); if (!r && !this.queue.has(d)) { this.queue.add(d); clearTimeout(this.timer); this.timer = setTimeout(() => this.fetch(), 50); } return r; },
  async fetch() {
    const ids = [...this.queue]; this.queue.clear(); if (!ids.length) return;
    const { data } = await sb.from('numbers').select('*').in('number', ids);
    (data || []).forEach(r => this.cache.set(r.number, r));
    await loadProfiles((data || []).map(r => r.owner_id));
    this.repaint(ids);
  },
  repaint(ids) { $$('.num-card').forEach(el => { if (!ids || ids.includes(el.dataset.num)) { const host = el.closest('.msg'); if (host && host._m) UI.refreshMsg(host._m); } }); },
  cardHtml(m) {
    const md = m.media, t = TIER[md.tier] || TIER[0], r = this.get(md.number);
    let act;
    if (!r) act = `<button class="nc-btn" disabled>…</button>`;
    else if (r.status === 'rented' && r.owner_id === S.me) act = `<button class="nc-btn mine" data-num-act="mine">Ваш номер</button>`;
    else if (r.status === 'rented') act = `<button class="nc-btn sold" data-num-act="sheet">Арендован</button>`;
    else act = `<button class="nc-btn" data-num-act="rent">Арендовать на 1 год</button>`;
    const disc = S.profile && S.profile.premium && r && r.status !== 'rented';
    return `<div class="num-card" data-num="${md.number}" style="--t1:${t[1]};--t2:${t[2]}"><div class="nc-tier">${t[0]}</div><div class="nc-num">${fmt888(md.number)}</div><div class="nc-price">${goldStar(16)} ${disc ? `<s>${fmtNum(md.price)}</s> ${fmtNum(numPrice(md.price))}` : fmtNum(md.price)}</div>${act}</div>`;
  },
  async act(num, a) {
    const r = this.cache.get(num); if (!r) return;
    if (a === 'sheet' || a === 'mine') return this.sheet(num);
    const pr = S.profile && S.profile.premium ? numPrice(r.price) : r.price;
    if (Wallet.cents < pr * 100) return toast(`Не хватает звёзд: нужно ${fmtNum(pr)} ⭐.`, { label: 'Заработать', fn: () => Stars.openBot() });
    if (!(await confirmBox(`Арендовать номер ${fmt888(num)} на 1 год за ${fmtNum(pr)} ⭐${pr !== r.price ? ' (скидка Premium −10%)' : ''}? Он появится в вашем профиле.`, 'Арендовать'))) return;
    try { await rpc('rent_number', { p_number: num }); await Wallet.load(); this.cache.delete(num); this.get(num); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); celebrate(); toast('Номер ваш на 1 год!'); }
    catch (e) { toast(errText(e)); this.cache.delete(num); this.get(num); }
  },
  async sheet(num) {
    let r = this.cache.get(num);
    if (!r) { const { data } = await sb.from('numbers').select('*').eq('number', num).maybeSingle(); r = data; if (r) this.cache.set(num, r); }
    if (!r) return;
    await loadProfiles([r.owner_id]); const p = S.profiles.get(r.owner_id);
    const body = h(`<div class="num-sheet"><div class="ns-logo">${goldStar(46)}</div>
      <h3>${fmt888(num)} — коллекционный номер телефона${p ? ', принадлежащий' : ''}</h3>
      ${p ? `<button class="chip-user" data-uid="${p.id}">${avaHtml('user', p, 28)}<span>${esc(profName(p))}</span>${badges(p)}</button>` : ''}
      <p>${r.status === 'rented' ? `Этот номер арендован в @rent ${fullDate(r.rented_at)} за ${fmtNum(r.rent_price || r.price)} ⭐. Аренда до ${fullDate(r.expires_at).replace(/ в .*/, '')}.` : `Номер свободен. Аренда на 1 год — ${fmtNum(r.price)} ⭐.`}</p>
      <button class="bigbtn gray" id="nsMore">Подробнее</button><button class="link" id="nsCopy">Копировать номер</button></div>`);
    const m = modal({ title: '', body });
    const cu = $('.chip-user', body); if (cu) cu.onclick = () => { m.close(); Profile.openUser(cu.dataset.uid); };
    $('#nsMore', body).onclick = () => { m.close(); closeAllModals(); UI.openPublic(RENT_ID); };
    $('#nsCopy', body).onclick = () => copyText(fmt888(num)).then(() => toast('Номер скопирован.'));
  },
  // Настройки → Номера +888
  async page() {
    const { data: mine } = await sb.from('numbers').select('*').eq('owner_id', S.me).eq('status', 'rented');
    const body = h(`<div class="n888"><div class="prem-hero">${sparkles(10, true)}<div class="big ns-logo">${ic('phone')}</div></div>
      <h2>Номера +888</h2><p>Анонимный номер без SIM-карты. Показывается в профиле, по нему можно войти в аккаунт. Аренда на 1 год за звёзды ⭐ в официальном канале <b>@rent</b>. Чем красивее номер, тем он дороже, а новые появляются постепенно.</p>
      <button class="bigbtn" id="nRent">Открыть @rent</button>
      <div class="sec-title">Мои номера</div><div id="nMine"></div></div>`);
    const m = modal({ title: '', body, back: () => Settings.main() });
    $('#nRent', body).onclick = () => { m.close(); UI.openPublic(RENT_ID); };
    const box = $('#nMine', body);
    if (!mine || !mine.length) { box.innerHTML = '<div class="hint">У вас пока нет номеров +888.</div>'; return; }
    await loadProfiles([S.me], true); const meP = S.profiles.get(S.me) || {};
    let shown = (meP.numbers || [])[0] || null;
    if (mine.length > 1) box.appendChild(h('<div class="hint" style="margin:-2px 0 6px">В профиле виден только один номер — отметьте, какой показывать.</div>'));
    const rows = [];
    for (const r of mine) {
      const el = h(`<div class="opt">${mine.length > 1 ? `<div class="radio ${r.number === shown ? 'on' : ''}" data-r title="Показывать в профиле"></div>` : goldStar(22)}<div class="od">${fmt888(r.number)}<small>${r.number === shown && mine.length > 1 ? 'в профиле · ' : ''}до ${fullDate(r.expires_at).replace(/ в .*/, '')}</small></div><button class="pillbtn" data-t>Передать</button></div>`);
      rows.push([el, r]);
      el.onclick = async (e) => {
        if (e.target.closest('[data-t]')) return;
        if (!e.target.closest('[data-r]')) return this.sheet(r.number);
        if (r.number === shown) return;
        try {
          await rpc('set_shown_number', { p_number: r.number }); shown = r.number;
          rows.forEach(([x, rr]) => { $('[data-r]', x).classList.toggle('on', rr.number === shown); $('small', x).textContent = (rr.number === shown ? 'в профиле · ' : '') + 'до ' + fullDate(rr.expires_at).replace(/ в .*/, ''); });
          await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); UI.onProfile(S.me); toast('Теперь в профиле ' + fmt888(r.number) + '.');
        } catch (er) { toast(errText(er)); }
      };
      $('[data-t]', el).onclick = () => pickPeer('Кому передать номер?', async (uid) => {
        if (!(await confirmBox(`Передать ${fmt888(r.number)} пользователю ${profName(S.profiles.get(uid))}? Это бесплатно, но вернуть номер сможет только он.`, 'Передать'))) return;
        try { await rpc('transfer_number', { p_number: r.number, p_to: uid }); toast('Номер передан.'); m.close(); this.page(); } catch (e) { toast(errText(e)); }
      });
      box.appendChild(el);
    }
  },
};

/* ================= Подарки в чате ================= */
const Gifts = {
  cache: new Map(),
  isGift(m) { return m.kind === 'service' && m.service && ['stars_gift', 'gift_premium', 'number_transfer', 'gift'].includes(m.service.action); },
  html(m) {
    const s = m.service, mine = m.sender_id === S.me;
    const from = S.profiles.get(m.sender_id), to = S.profiles.get(s.to);
    if (s.action === 'gift') {
      const cv = Math.round((s.price || 0) * 0.85), pr = `${fmtNum(s.price || 0)} ${plural(s.price || 0, 'звезда', 'звезды', 'звёзд')}`;
      const line = mine ? `Вы отправили подарок стоимостью <b>${pr}</b>` : `<b>${esc(profName(from))}</b> отправил(а) Вам подарок стоимостью <b>${pr}</b>`;
      const txt = s.text ? esc(s.text) : mine ? `${esc(profName(to))} может добавить его в свой профиль или обменять на ${fmtNum(cv)} ${plural(cv, 'звезду', 'звезды', 'звёзд')}.` : `Добавьте его в свой профиль или обменяйте на ${fmtNum(cv)} ${plural(cv, 'звезду', 'звезды', 'звёзд')}.`;
      return `<div class="gf-line">${line}</div><div class="gift-card tg"><div class="tgs" data-tgs="${esc(s.gift_id)}"></div><b>Подарок</b><span class="gf-txt">${txt}</span><button class="gf-btn" data-giftview="${esc(s.ug)}">Посмотреть</button></div>`;
    }
    if (s.action === 'stars_gift') {
      const g = this.cache.get(s.gift_id); if (g === undefined) this.load(s.gift_id);
      let btn = '';
      if (g && g.claimed_at) btn = `<div class="gf-st">${mine ? 'Получено' : 'Вы получили подарок'}</div>`;
      else if (g && g.returned_at) btn = `<div class="gf-st">Возвращено отправителю</div>`;
      else if (!mine && g) btn = `<button class="gf-btn" data-claim="${s.gift_id}">Получить</button>`;
      else if (mine) btn = `<div class="gf-st">Ожидает получения</div>`;
      else btn = `<div class="gf-st sk" style="width:120px;height:30px;border-radius:15px;margin-top:6px"></div>`;
      const pr = `${fmtNum(s.stars)} ${plural(s.stars, 'звезда', 'звезды', 'звёзд')}`;
      const line = mine ? `Вы отправили подарок стоимостью <b>${pr}</b>` : `<b>${esc(profName(from))}</b> отправил(а) Вам подарок стоимостью <b>${pr}</b>`;
      return `<div class="gf-line">${line}</div><div class="gift-card stars">${giftBoxSvg(boxForStars(s.stars))}<b>${fmtNum(s.stars)} ${plural(s.stars, 'звезда', 'звезды', 'звёзд')}</b><span class="gf-from">${mine ? `Вы подарили ${esc(profName(to))}` : `Подарок от ${esc(profName(from))}`}</span><span class="gf-txt">Используйте звёзды, чтобы открывать контент и получать услуги в MonoGram.</span>${btn}</div>`;
    }
    if (s.action === 'gift_premium') return `<div class="gf-line">${mine ? `Вы подарили Premium на <b>${s.months} ${plural(s.months, 'месяц', 'месяца', 'месяцев')}</b>` : `<b>${esc(profName(from))}</b> подарил(а) Вам Premium на <b>${s.months} ${plural(s.months, 'месяц', 'месяца', 'месяцев')}</b>`}</div><div class="gift-card prem">${giftBoxSvg(boxForMonths(s.months))}<b>Premium на ${s.months} ${plural(s.months, 'месяц', 'месяца', 'месяцев')}</b><span class="gf-from">${mine ? `Вы подарили ${esc(profName(to))}` : `Подарок от ${esc(profName(from))}`}</span><span class="gf-txt">Значок, фон профиля, статус и другие возможности MonoGram Premium.</span><div class="gf-st">Уже активирован</div></div>`;
    return `<div class="gift-card num"><div class="gf-ic">${goldStar(52)}</div><b>${fmt888(s.number)}</b><span>${mine ? `Вы передали номер ${esc(profName(to))}` : `${esc(profName(from))} передал(а) вам номер`}</span></div>`;
  },
  async load(id) {
    this.cache.set(id, null);
    const { data } = await sb.from('star_gifts').select('*').eq('id', id).maybeSingle();
    this.cache.set(id, data || null);
    $$(`#hist .service`).forEach(el => { if (el._m && el._m.service && el._m.service.gift_id === id) UI.refreshMsg(el._m); });
  },
  async claim(id) {
    try { const bal = await rpc('claim_stars_gift', { p_id: id }); Wallet.set(bal); celebrate(); toast('Звёзды зачислены!'); }
    catch (e) { toast(errText(e)); }
    this.load(id);
  },
};

/* ---------- коробка-подарок: анимированные стикеры как в Telegram ----------
   зелёная — до 250 ⭐ и Premium 3 мес, синяя — 250–999 ⭐ и 6 мес, красная — от 1000 ⭐ и 12 мес */
function boxForStars(n) { return n >= 1000 ? 'red' : n >= 250 ? 'blue' : 'green'; }
function boxForMonths(m) { return m >= 12 ? 'red' : m >= 6 ? 'blue' : 'green'; }
function giftBoxSvg(kind) { return `<div class="gbox tgs" data-tgs="box_${['green', 'blue', 'red'].includes(kind) ? kind : 'green'}"></div>`; }

/* ================= Карточка «о собеседнике» ================= */
function aboutCardHtml(p) {
  if (!p || p.is_bot || p.is_service || p.is_contact) return '';
  const d = tDate(p.created_at);
  return `<div class="about-card"><div class="ac-ava">${avaHtml('user', p, 64)}</div><b>${esc(profName(p))}${badges(p)}</b><div class="ac-sub">Не в контактах</div>
    <div class="ac-rows">${p.phone_country ? `<div><span>Страна телефона</span><b>${flag(p.phone_country)} ${esc(COUNTRIES[p.phone_country] || p.phone_country)}</b></div>` : ''}<div><span>Регистрация</span><b>${MONTHS[d.getMonth()].toLowerCase()} ${d.getFullYear()} г.</b></div></div>
    <div class="ac-off ${p.verified ? 'ok' : ''}">${p.verified ? verBadge(16) + ' Официальный аккаунт' : `${ic('info')} Не официальный аккаунт`}</div></div>`;
}

/* ================= Аватар: меню и аватар из эмодзи ================= */
const AVA_BGS = [['#4fc3f7', '#2a7de1'], ['#4dd0e1', '#1ea896'], ['#9be15d', '#2fb344'], ['#ffb74d', '#f57c00'], ['#ff8a65', '#e53935'], ['#f06292', '#d81b60'], ['#b388ff', '#7c4dff'], ['#90a4ae', '#455a64']];
const AVA_EMOJI = ['😀', '😎', '🥳', '🤖', '👾', '🐱', '🐶', '🦊', '🐼', '🐸', '🦄', '🐙', '🌸', '🌈', '🔥', '⭐', '🍕', '🍩', '🎂', '🎮', '🎧', '🚀', '⚽', '💎', '👑', '🧠', '💜', '🍀', '🌙', '☕', '🎨', '📚'];
const AvatarPicker = {
  // upload(blob) — функция сохранения
  menu(e, upload) {
    openMenu(e, [
      { label: 'Загрузить файл', icon: 'photo', action: () => (upload === uploadMyAvatar || upload._mine) ? pickMyAvatar(upload) : pickFile('image/*').then(async f => { const b = f && await resizeImage(f); if (b) upload(b); }) },
      { label: 'Камера', icon: 'camera', action: () => this.camera(upload) },
      { label: 'Из буфера обмена', icon: 'copy', action: () => this.clipboard(upload) },
      { label: 'Выбрать эмодзи', icon: 'smile', action: () => this.emoji(upload) },
    ]);
  },
  // последняя скопированная картинка из буфера → готовый квадрат; null, если картинки нет
  async clipBlob() {
    try {
      const items = await navigator.clipboard.read();
      for (const it of items) { const t = it.types.find(x => x.startsWith('image/')); if (t) { const b = await it.getType(t); return await resizeImage(new File([b], 'clip.png', { type: t })); } }
      toast('В буфере обмена нет картинки. Скопируйте изображение и попробуйте ещё раз.');
    } catch (e) { toast('Браузер не дал доступ к буферу обмена. Скопируйте картинку и попробуйте ещё раз.'); }
    return null;
  },
  async clipboard(upload) { const b = await this.clipBlob(); if (b) upload(b); },
  // для групп, каналов и регистрации: меню «Загрузить файл / Из буфера обмена / Эмодзи» → blob
  pick(e) {
    return new Promise((res) => openMenu(e, [
      { label: 'Загрузить файл', icon: 'photo', action: async () => { const f = await pickFile('image/*'); res(f ? await resizeImage(f) : null); } },
      { label: 'Из буфера обмена', icon: 'copy', action: async () => res(await this.clipBlob()) },
    ]));
  },
  async camera(upload) {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } }); } catch (e) { return toast('Нет доступа к камере.'); }
    const body = h('<div class="cam"><video autoplay playsinline muted></video><button class="bigbtn" id="camShot">Сделать снимок</button></div>');
    const v = $('video', body); v.srcObject = stream;
    const m = modal({ title: 'Камера', body, onClose: () => stream.getTracks().forEach(t => t.stop()) });
    $('#camShot', body).onclick = () => {
      const s = Math.min(v.videoWidth, v.videoHeight); const c = document.createElement('canvas'); c.width = c.height = 640;
      c.getContext('2d').drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, 640, 640);
      c.toBlob(b => { m.close(); upload(b); }, 'image/jpeg', .9);
    };
  },
  emoji(upload) {
    let bg = 2, em = '🎂';
    const body = h(`<div class="emo-ava"><div class="ea-prev" id="eaPrev"></div><div class="sec-title">Выберите фон</div><div class="ea-bgs">${AVA_BGS.map((g, i) => `<button data-bg="${i}" style="background:linear-gradient(135deg,${g[0]},${g[1]})"></button>`).join('')}</div>
      <div class="sec-title">Выберите эмодзи</div><div class="ea-emo">${AVA_EMOJI.map(x => `<button data-e="${x}">${x}</button>`).join('')}</div></div>`);
    const paint = () => { const g = AVA_BGS[bg]; $('#eaPrev', body).style.background = `linear-gradient(135deg,${g[0]},${g[1]})`; $('#eaPrev', body).innerHTML = em; emojify($('#eaPrev', body)); body.querySelectorAll('[data-bg]').forEach(b => b.classList.toggle('on', +b.dataset.bg === bg)); body.querySelectorAll('[data-e]').forEach(b => b.classList.toggle('on', b.dataset.e === em)); };
    body.querySelectorAll('[data-bg]').forEach(b => b.onclick = () => { bg = +b.dataset.bg; paint(); });
    body.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { em = b.dataset.e; paint(); });
    paint();
    modal({ title: 'Аватар из эмодзи', body, buttons: [{ label: 'Отмена' }, { label: 'Сохранить', action: async () => { upload(await this.render(bg, em)); } }] });
  },
  async render(bg, em) {
    const c = document.createElement('canvas'); c.width = c.height = 640; const x = c.getContext('2d'); const g = AVA_BGS[bg];
    const gr = x.createLinearGradient(0, 0, 640, 640); gr.addColorStop(0, g[0]); gr.addColorStop(1, g[1]); x.fillStyle = gr; x.fillRect(0, 0, 640, 640);
    // эмодзи рисуем картинкой Twemoji (одинаково на всех устройствах)
    const code = window.twemoji ? twemoji.convert.toCodePoint(em.indexOf('\u200d') < 0 ? em.replace(/\ufe0f/g, '') : em) : null;
    const draw = () => new Promise((res) => {
      if (!code) { x.font = '360px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(em, 320, 340); return res(); }
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => { x.drawImage(im, 140, 140, 360, 360); res(); };
      im.onerror = () => { x.font = '360px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(em, 320, 340); res(); };
      im.src = `https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${code}.svg`;
    });
    await draw();
    return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
  },
};
async function uploadMyAvatar(blob) {
  try {
    const path = `${S.me}/${uuid()}.jpg`;
    const { error } = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (error) throw error;
    await rpc('set_avatar', { p_path: path }); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me);
    UI.onProfile(S.me); List.schedule(); toast('Фото обновлено.');
  } catch (e) { toast(errText(e)); }
}

/* ================= Скрытый текст: живые частицы ================= */
const Spoilers = {
  raf: 0, els: new Set(),
  scan(root) {
    (root || document).querySelectorAll('.spoiler:not(.open):not([data-sp])').forEach(sp => {
      if (sp.closest('.input')) return;
      sp.dataset.sp = '1';
      const cv = document.createElement('canvas'); cv.className = 'sp-canvas'; sp.appendChild(cv);
      this.els.add(sp);
    });
    if (this.els.size && !this.raf) this.loop();
  },
  loop() {
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      for (const sp of this.els) {
        if (!sp.isConnected || sp.classList.contains('open')) { this.els.delete(sp); continue; }
        const cv = sp.lastElementChild; if (!cv || cv.tagName !== 'CANVAS') continue;
        const w = sp.offsetWidth, hh = sp.offsetHeight; if (!w) continue;
        if (cv.width !== w * 2) { cv.width = w * 2; cv.height = hh * 2; sp._pts = Array.from({ length: Math.ceil(w * hh / 9) }, () => [Math.random() * w * 2, Math.random() * hh * 2, (Math.random() - .5) * .6, (Math.random() - .5) * .6, Math.random()]); }
        const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
        const col = getComputedStyle(sp).getPropertyValue('--sp-col') || '#888'; x.fillStyle = col.trim() || '#888';
        for (const p of sp._pts) {
          p[0] += p[2]; p[1] += p[3]; p[4] += .02;
          if (p[0] < 0 || p[0] > cv.width) p[2] *= -1; if (p[1] < 0 || p[1] > cv.height) p[3] *= -1;
          x.globalAlpha = .35 + .65 * Math.abs(Math.sin(p[4])); x.fillRect(p[0], p[1], 2.2, 2.2);
        }
      }
      if (this.els.size && !document.hidden) this.loop(); else if (this.els.size) setTimeout(() => this.loop(), 500);
    });
  },
  reveal(sp) {
    sp.classList.add('open');
    const cv = sp.querySelector('.sp-canvas'); if (cv) { cv.style.transition = 'opacity .45s'; cv.style.opacity = 0; setTimeout(() => cv.remove(), 460); }
    this.els.delete(sp);
  },
};
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.classList.contains('spoiler') || n.querySelector('.spoiler'))) { Spoilers.scan(n.parentNode || n); return; } }).observe(document.documentElement, { childList: true, subtree: true });

/* ================= Старт: номер телефона, бот, кошелёк ================= */
// часовой пояс для номера: у русскоязычных с «чужим» поясом (например, Карачи = тот же UTC+5, что Екатеринбург) — номер РФ
function phoneTz() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const lang = ((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
  const CIS = /^(Europe\/(Kiev|Kyiv|Uzhgorod|Zaporozhye|Minsk|Chisinau|Moscow|Samara|Kaliningrad|Volgograd|Saratov|Ulyanovsk|Astrakhan|Kirov|Simferopol)|Asia\/(Almaty|Qostanay|Aqtobe|Aqtau|Atyrau|Oral|Qyzylorda|Tashkent|Samarkand|Bishkek|Dushanbe|Yerevan|Tbilisi|Baku|Ashgabat|Yekaterinburg|Omsk|Novosibirsk|Barnaul|Tomsk|Novokuznetsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Khandyga|Vladivostok|Ust-Nera|Magadan|Sakhalin|Srednekolymsk|Kamchatka|Anadyr))$/;
  return ['ru', 'uk', 'be', 'kk', 'uz', 'ky', 'tg'].includes(lang) && !CIS.test(tz) ? 'Europe/Moscow' : tz;
}
async function extrasInit() {
  try { Clicker.load(); } catch (e) { }
  await Wallet.load().catch(() => { });
  try { Clicker.resume(); window.addEventListener('online', () => Clicker.flush()); } catch (e) { }
  const me = S.profiles.get(S.me);
  if (me && !me.phone && 'public_id' in me) {
    try { await rpc('assign_phone', { p_tz: phoneTz() }); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); } catch (e) { }
  }
  if (me && 'public_id' in me && ![...S.dialogs.values()].some(d => d.peer_id === BOT_ID)) {
    try { const id = await rpc('ensure_bot_chat'); if (id) await refreshDialog(id); } catch (e) { }
  }
}

/* ================= Верификация от партнёра (Nexus) ================= */
const Verify = {
  async offer(peerId) {
    const p = S.profiles.get(peerId); const me = S.profile || {};
    const v = (S.verifiers && S.verifiers.get(S.me)) || { name: 'Nexus', price: 70000 };
    let targets = [];
    try { targets = await rpc('verify_targets', { p_peer: peerId }) || []; } catch (e) { }
    let sel = p && !p.verified_by ? '' : (targets.find(t => !t.verified_by) || {}).id ?? null;
    const row = (id, ava, title, sub, done) => `<div class="opt opt-l vo-t ${done ? 'dis' : ''}" data-t="${id}"><div class="radio"></div>${ava}<div class="od">${esc(title)}<small>${sub}</small></div></div>`;
    const body = h(`<div class="vo-sheet"><div class="prem-hero"><div class="big">${nexusBadge(72)}</div></div>
      <h2>Предложить верификацию</h2><p>${esc(profName(p))} получит предложение за <b>${fmtNum(v.price)} ⭐</b>. Оно действует 48 часов.</p>
      <div class="sec-title">Что верифицировать</div>
      ${row('', avaHtml('user', p, 40), profName(p), p.verified_by ? 'уже верифицирован' : 'аккаунт', !!p.verified_by)}
      ${targets.map(t => row(t.id, `<div class="ava sm-ic">${ic(t.type === 'channel' ? 'megaphone' : 'users')}</div>`, t.title, t.verified_by ? 'уже верифицирован' : (t.type === 'channel' ? 'канал' : 'группа') + (t.username ? ' · @' + esc(t.username) : ''), !!t.verified_by)).join('')}
      <button class="bigbtn vo-go">Отправить за ${fmtNum(v.price)} ⭐</button></div>`);
    const paint = () => { body.querySelectorAll('.vo-t').forEach(x => { const on = x.dataset.t === sel; x.classList.toggle('on', on); $('.radio', x).classList.toggle('on', on); }); $('.vo-go', body).disabled = sel == null; };
    body.querySelectorAll('.vo-t:not(.dis)').forEach(x => x.onclick = () => { sel = x.dataset.t; paint(); }); paint();
    const m = modal({ title: '', body });
    $('.vo-go', body).onclick = async (e) => {
      e.currentTarget.disabled = true;
      try { await rpc('verify_offer', { p_peer: peerId, p_target_chat: sel || null }); m.close(); toast('Предложение отправлено.'); }
      catch (er) { e.currentTarget.disabled = false; toast(errText(er)); }
    };
  },
  cardHtml(m) {
    const md = m.media || {}, mine = m.sender_id === S.me;
    const expired = md.status === 'pending' && new Date(md.expires_at) <= new Date();
    const st = expired ? 'expired' : md.status;
    const what = md.target_kind === 'channel' ? 'канала' : md.target_kind === 'group' ? 'группы' : 'аккаунта';
    let act = '';
    if (st === 'pending') act = mine ? `<button class="nc-btn sold" data-vo="cancel">Отменить предложение</button>`
      : `<div class="vo-btns"><button class="nc-btn" data-vo="accept">Принять</button><button class="nc-btn sold" data-vo="decline">Отклонить</button></div>`;
    else act = `<div class="vo-st ${st}">${{ accepted: 'Верификация подтверждена', declined: 'Предложение отклонено', cancelled: 'Предложение отменено', expired: 'Срок предложения истёк' }[st] || ''}</div>`;
    return `<div class="vo-card" data-offer="${esc(md.offer_id)}"><div class="vo-ic">${nexusBadge(44)}</div><div class="vo-t1">Верификация ${esc(md.verifier_name || 'Nexus')}</div><div class="vo-t2">для ${what} <b>${esc(md.target_title || '')}</b></div><div class="nc-price">${goldStar(16)} ${fmtNum(md.price || 0)}</div>${act}</div>`;
  },
  async act(offer, a, btn) {
    const card = btn.closest('.vo-card'); const price = card ? card.querySelector('.nc-price').textContent.trim() : '';
    if (a === 'accept') {
      if (!(await confirmBox(`Оплатить верификацию за ${price} ⭐? Значок появится сразу.`, 'Оплатить'))) return;
      btn.disabled = true;
      try { await rpc('accept_verify_offer', { p_offer: offer }); if (typeof Wallet !== 'undefined') Wallet.load(); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); UI.onProfile(S.me); List.schedule(); celebrate(); toast('Готово, вы верифицированы!'); }
      catch (e) { btn.disabled = false; toast(/STARS_NOT_ENOUGH/.test(e.message || '') ? 'Недостаточно звёзд.' : errText(e)); }
    } else {
      btn.disabled = true;
      try { await rpc('decline_verify_offer', { p_offer: offer }); } catch (e) { btn.disabled = false; toast(errText(e)); }
    }
  },
  async revoke(peerId, chatId) {
    if (!(await confirmBox('Снять верификацию? Звёзды не возвращаются.', 'Снять'))) return;
    try { await rpc('revoke_verification', { p_profile: peerId || null, p_chat: chatId || null }); if (peerId) await loadProfiles([peerId], true); toast('Верификация снята.'); }
    catch (e) { toast(errText(e)); }
  },
};

/* ================= Свой узор профиля (Premium) ================= */
// узор вокруг аватарки: кольца символов, центр — ровно центр аватарки (r = 60px).
// Символы никогда не залезают на аватарку, имя и шапку; ближние ярче, дальние бледнее.
const PATTERN_SPOTS = (() => {
  const out = [], AV = 60;
  [[86, 10, 16, .26, 18], [110, 14, 14, .21, 0], [136, 18, 13, .16, 10], [162, 22, 12, .12, 0], [190, 26, 11, .08, 7]].forEach(([r, n, sz, op, off]) => {
    for (let i = 0; i < n; i++) {
      const a = (off + i * 360 / n) * Math.PI / 180, x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (Math.hypot(x, y) < AV + sz / 2 + 10) continue;      // аватарка
      if (y > 52 && Math.abs(x) < 110) continue;               // имя и статус под аватаркой
      if (y < -70 && Math.abs(x) < 70) continue;               // шапка над аватаркой
      if (y < -98 || y > 118 || Math.abs(x) > 178) continue;   // края панели
      out.push([x, y, sz, op]);
    }
  });
  return out;
})();
function patternHtml(path) {
  const url = esc(avatarUrl(path));
  return `<div class="p-pattern" aria-hidden="true">${PATTERN_SPOTS.map(([x, y, sz, op]) => `<img src="${url}" alt="" draggable="false" style="width:${sz}px;height:${sz}px;opacity:${op};transform:translate(${(x - sz / 2).toFixed(1)}px,${(y - sz / 2).toFixed(1)}px)">`).join('')}</div>`;
}
async function setMyPattern() {
  const me = S.profiles.get(S.me) || {};
  if (!me.premium) return Premium.page();
  const f = await pickFile('image/*,.svg'); if (!f) return;
  const r = await Cropper.open(f, { shape: 'square', out: 128, alpha: true, title: 'Узор профиля' }); if (!r) return;
  try {
    const path = `${S.me}/pattern/${uuid()}.png`;
    const { error } = await sb.storage.from('avatars').upload(path, r.blob, { contentType: 'image/png', cacheControl: '31536000' }); if (error) throw error;
    await rpc('set_premium_pattern', { p_path: path }); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me);
    UI.onProfile(S.me); toast('Узор обновлён.');
  } catch (e) { toast(errText(e)); }
}
async function clearMyPattern() {
  try { await rpc('set_premium_pattern', { p_path: null }); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); UI.onProfile(S.me); toast('Узор убран.'); }
  catch (e) { toast(errText(e)); }
}


/* ================= Подарки за звёзды (анимации Telegram .tgs) ================= */
const GIFT_EMOJI = { box_green: '🎁', box_blue: '🎁', box_red: '🎁', '5170145012310081615': '💝', '5170233102089322756': '🧸', '5170250947678437525': '🎁', '5168103777563050263': '🌹', '5170144170496491616': '🎂', '5170314324215857265': '💐', '5170564780938756245': '🚀', '6028601630662853006': '🍾', '5168043875654172773': '🏆', '5170690322832818290': '💍', '5170521118301225164': '💎' };
const TGS = {
  json: new Map(), lib: null,
  loadLib() {
    if (window.lottie) return Promise.resolve(window.lottie);
    return this.lib || (this.lib = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie_svg.min.js'; sc.onload = () => ok(window.lottie); sc.onerror = no; document.head.appendChild(sc); }));
  },
  data(id) {
    if (!this.json.has(id)) this.json.set(id, fetch(`assets/gifts/${id}.tgs`).then(r => { if (!r.ok) throw new Error('tgs'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text(); }));
    return this.json.get(id);
  },
  // el.tgs[data-tgs] → живая анимация; без сети/при file:// — эмодзи
  async mount(el) {
    if (el._tgs) return; el._tgs = true; const id = el.dataset.tgs; const once = el.dataset.once === '1';
    el.innerHTML = `<span class="tgs-emo">${GIFT_EMOJI[id] || '🎁'}</span>`; emojify(el);
    try {
      const [lib, txt] = await Promise.all([this.loadLib(), this.data(id)]);
      if (!el.isConnected) return;
      el.innerHTML = '';
      const a = lib.loadAnimation({ container: el, renderer: 'svg', loop: !once, autoplay: true, animationData: JSON.parse(txt), rendererSettings: { preserveAspectRatio: 'xMidYMid meet' } });
      el._anim = a; el.classList.add('live');
      if (once) el.addEventListener('mouseenter', () => { if (a.isPaused || a.currentFrame >= a.totalFrames - 1) a.goToAndPlay(0, true); });
      // за экраном — пауза, чтобы не грузить процессор
      if (!once && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? a.play() : a.pause())); io.observe(el); }
    } catch (e) { }
  },
};
new MutationObserver(() => { document.querySelectorAll('.tgs[data-tgs]').forEach(el => { if (!el._tgs) TGS.mount(el); }); }).observe(document.documentElement, { childList: true, subtree: true });

const GiftShop = {
  list: null,
  async catalog() { if (!this.list) { const { data, error } = await sb.from('gift_catalog').select('*').eq('active', true).order('sort'); if (error) throw error; this.list = data || []; } return this.list; },
  async open(uid) {
    const p = S.profiles.get(uid); let list;
    try { list = await this.catalog(); } catch (e) { return toast(errText(e)); }
    const plans = [[3, 4000, 0, 'green'], [6, 7500, 17, 'blue'], [12, 13500, 25, 'red']];
    const nm = esc(profName(p)), self = uid === S.me;
    const body = h(`<div class="gshop"><div class="prem-hero">${sparkles(16, true)}<div class="big">${avaHtml('user', p, 80)}</div></div>
${self ? '' : `      <h2>Подарить Premium</h2><p class="gs-sub">Подарите <b>${nm}</b> доступ к функциям MonoGram Premium. <a class="gs-more" data-more="prem">Подробнее о Premium ›</a></p>
      <div class="gs-plans">${plans.map(([mo, pr, off, col]) => `<button class="gs-plan" data-mo="${mo}">${off ? `<i class="gs-off">−${off}%</i>` : ''}${giftBoxSvg(col)}<b>${mo} ${plural(mo, 'месяц', 'месяца', 'месяцев')}</b><span>Premium</span><span class="gs-price">${goldStar(12)} ${fmtNum(pr)}</span></button>`).join('')}</div>`}
      <h2>${self ? 'Подарок себе' : 'Отправить подарок'}</h2><p class="gs-sub">${self ? 'Купите подарок для своего профиля — его можно хранить там или обменять на звёзды.' : `Дарите <b>${nm}</b> подарки, которые можно хранить в профиле или обменять на звёзды.`} <a class="gs-more" data-more="stars">Подробнее о звёздах ›</a></p>
      <div class="gs-grid">${list.map(g => `<button class="gs-item" data-g="${esc(g.id)}"><div class="tgs" data-tgs="${esc(g.id)}" data-once="1"></div><span class="gs-price">${goldStar(12)} ${fmtNum(g.price)}</span></button>`).join('')}</div>
      <div class="bal-line">Ваш баланс: ${goldStar(14)} <span data-balance>${stars(Wallet.cents)}</span></div></div>`);
    const m = modal({ title: '', body });
    body.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { m.close(); this.confirm(uid, list.find(g => g.id === b.dataset.g)); });
    body.querySelectorAll('[data-mo]').forEach(b => b.onclick = async () => {
      const mo = +b.dataset.mo, pr = plans.find(x => x[0] === mo)[1];
      if (Wallet.cents < pr * 100) return toast(`Не хватает звёзд: нужно ${fmtNum(pr)} ⭐.`, { label: 'Заработать', fn: () => { m.close(true); Stars.openBot(); } });
      if (!(await confirmBox(`Подарить ${profName(p)} Premium на ${mo} ${plural(mo, 'месяц', 'месяца', 'месяцев')} за ${fmtNum(pr)} ⭐?`, 'Подарить'))) return;
      try { await rpc('buy_premium', { p_months: mo, p_to: uid }); await Wallet.load(); await loadProfiles([uid], true); UI.onProfile(uid); List.schedule(); m.close(true); celebrate(); toast('Подарок отправлен!'); }
      catch (e) { toast(errText(e)); }
    });
    body.querySelectorAll('[data-more]').forEach(a => a.onclick = () => { m.close(); a.dataset.more === 'prem' ? Premium.page() : Stars.open(); });
  },
  confirm(uid, g) {
    const p = S.profiles.get(uid); let anon = false;
    const body = h(`<div class="gshop"><div class="gs-big"><div class="tgs" data-tgs="${esc(g.id)}"></div></div><h2>${esc(g.title)}</h2>
      <p class="hint" style="text-align:center">${uid === S.me ? 'Подарок себе' : 'Для ' + esc(profName(p))}</p></div>`);
    const f = field('Подпись (необязательно)', '', { max: 255 }); body.appendChild(f);
    const an = h(`<div class="opt"><div class="od">Скрыть моё имя<small>Получатель увидит, кто отправил, но другие в профиле — нет</small></div><span class="switch"></span></div>`);
    an.onclick = () => { anon = !anon; $('.switch', an).classList.toggle('on', anon); }; if (uid !== S.me) body.appendChild(an);
    const btn = h(`<button class="bigbtn gold">Отправить за ${fmtNum(g.price)} ⭐</button>`); body.appendChild(btn);
    const m = modal({ title: '', body, back: () => this.open(uid) });
    btn.onclick = async () => {
      if (Wallet.cents < g.price * 100) return toast('Недостаточно звёзд.', { label: 'Пополнить', fn: () => { m.close(); Stars.openBot(); } });
      btn.disabled = true;
      try { const r = await rpc('send_gift', { p_to: uid, p_gift: g.id, p_text: f.input.value.trim(), p_anon: anon }); Wallet.set(r.balance); m.close(true); celebrate(); toast('Подарок отправлен!'); Profile.gcount && Profile.gcount.delete(uid); }
      catch (e) { btn.disabled = false; toast(errText(e)); }
    };
  },
  async view(id) {
    let g; try { g = await rpc('gift_info', { p_id: id }); } catch (e) { return toast(errText(e)); }
    if (!g) return toast('Подарок не найден.');
    if (g.from_id) await loadProfiles([g.from_id, g.to_id]); else await loadProfiles([g.to_id]);
    const mineTo = g.to_id === S.me, from = g.from_id && S.profiles.get(g.from_id);
    const body = h(`<div class="gshop"><div class="gs-big"><div class="tgs" data-tgs="${esc(g.gift_id)}"></div></div><h2>${esc(g.title)}</h2>
      ${g.text ? `<p class="gs-text">${esc(g.text)}</p>` : ''}
      <div class="gs-table">
        <div><span>От</span><b>${from ? `<a data-user="${from.id}">${esc(profName(from))}</a>` : 'Скрыто'}${g.anonymous && from ? ' <small>(скрыто для других)</small>' : ''}</b></div>
        <div><span>Кому</span><b>${esc(profName(S.profiles.get(g.to_id)))}</b></div>
        <div><span>Дата</span><b>${fullDate(g.created_at)}</b></div>
        <div><span>Цена</span><b>${goldStar(13)} ${fmtNum(g.price)}</b></div>
      </div>
      ${g.converted ? '<p class="hint" style="text-align:center">Подарок превращён в звёзды.</p>' : ''}</div>`);
    emojify(body);
    const m = modal({ title: '', body });
    body.querySelectorAll('[data-user]').forEach(a => a.onclick = () => { m.close(true); Profile.openUser(a.dataset.user); });
    if (mineTo && !g.converted) {
      const sv = h(`<button class="bigbtn">${g.saved ? 'Скрыть из профиля' : 'Показать в профиле'}</button>`);
      const cv = h(`<button class="bigbtn gold">Превратить в ${fmtNum(g.convert_stars)} ⭐</button>`);
      body.append(sv, cv);
      sv.onclick = async () => { try { await rpc('gift_set_saved', { p_id: id, p_saved: !g.saved }); toast(g.saved ? 'Подарок скрыт из профиля.' : 'Подарок снова в профиле.'); m.close(true); Profile.gcount && Profile.gcount.delete(S.me); if ($('.profile:not(.out)')) Profile.refresh(); } catch (e) { toast(errText(e)); } };
      cv.onclick = async () => {
        if (!(await confirmBox(`Превратить подарок в ${g.convert_stars} ⭐? Он исчезнет из профиля, это нельзя отменить.`, 'Превратить'))) return;
        try { const bal = await rpc('gift_convert', { p_id: id }); Wallet.set(bal); celebrate(); toast(`+${g.convert_stars} ⭐`); m.close(true); Profile.gcount && Profile.gcount.delete(S.me); if ($('.profile:not(.out)')) Profile.refresh(); } catch (e) { toast(errText(e)); }
      };
    }
  },
  async profileList(uid) {
    let rows; try { rows = await rpc('profile_gifts', { p_user: uid }); } catch (e) { return toast(errText(e)); }
    await loadProfiles([...new Set((rows || []).map(r => r.from_id).filter(Boolean))]);
    const body = h(`<div class="gs-grid prof">${(rows || []).map(r => { const f = r.from_id && S.profiles.get(r.from_id); return `<button class="gs-item ${r.saved ? '' : 'hid'}" data-v="${r.id}"><div class="tgs" data-tgs="${esc(r.gift_id)}" data-once="1"></div><span class="gs-from">${f ? avaHtml('user', f, 18, 'mini') : ''}${f ? esc(profName(f)) : 'Аноним'}</span>${r.saved ? '' : `<i class="gs-hid">${ic('eye')}скрыт</i>`}</button>`; }).join('') || '<div class="hint" style="text-align:center;padding:24px">Подарков пока нет.</div>'}</div>`);
    emojify(body);
    const m = modal({ title: `Подарки · ${(rows || []).length}`, body, wide: true });
    body.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { m.close(); this.view(b.dataset.v); });
  },
};
