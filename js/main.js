"use strict";
/* ================= boot & onboarding ================= */
function deviceName() {
  const ua = navigator.userAgent; let b = 'Браузер', os = '';
  if (/Edg\//.test(ua)) b = 'Edge'; else if (/OPR\//.test(ua)) b = 'Opera'; else if (/YaBrowser/.test(ua)) b = 'Яндекс Браузер'; else if (/Firefox\//.test(ua)) b = 'Firefox'; else if (/Chrome\//.test(ua)) b = 'Chrome'; else if (/Safari\//.test(ua)) b = 'Safari';
  if (/Windows/.test(ua)) os = 'Windows'; else if (/Android/.test(ua)) os = 'Android'; else if (/iPhone|iPad/.test(ua)) os = 'iOS'; else if (/Mac OS/.test(ua)) os = 'macOS'; else if (/Linux/.test(ua)) os = 'Linux';
  return { name: 'MonoGram Web · ' + b, platform: os };
}
function fatal(html) {
  document.body.innerHTML = `<div class="ob"><div class="ob-box"><div class="ob-logo">${LOGO_SVG}</div><h1>MonoGram</h1><p>${html}</p><button class="bigbtn" onclick="location.reload()">Повторить</button></div></div>`;
}
// упоминания @имя работают везде: в сообщениях, комментариях, описаниях
document.addEventListener('click', (e) => {
  const men = e.target.closest && e.target.closest('[data-mention]'); if (!men) return;
  if (UI.selecting && men.closest('#hist')) return;
  e.preventDefault(); e.stopPropagation(); openByUsername(men.dataset.mention);
}, true);
async function boot() {
  try { if (localStorage.getItem('mg-theme') === 'dark') document.documentElement.classList.add('dark'); } catch (e) { }
  if (!window.supabase) return fatal('Не удалось загрузить библиотеку Supabase. Проверьте интернет и обновите страницу.');
  sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: Accs.key(ACC_SLOT) }, realtime: { params: { eventsPerSecond: 20 } } });
  let { data: { session } } = await sb.auth.getSession();
  if (!session) {
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) {
      if (/anonymous/i.test(error.message || '') || error.code === 'anonymous_provider_disabled') return fatal('В Supabase выключен анонимный вход. Откройте Authentication → Sign In / Providers и включите <b>Allow anonymous sign-ins</b>, затем нажмите «Повторить».');
      return fatal('Нет соединения с сервером: ' + esc(errText(error)));
    }
    session = data.session;
  }
  S.authUid = session.user.id;
  let me = null;
  try { me = await rpc('me'); } catch (e) { return fatal('Ошибка сервера: ' + esc(errText(e)) + '<br><br>Проверьте, что SQL-схема MonoGram установлена.'); }
  if (!me) return onboarding();
  S.me = me;
  await startApp();
}
function onboarding(mode) {
  const ob = h(`<div class="ob"><div class="ob-box"></div></div>`);
  document.body.appendChild(ob); const box = $('.ob-box', ob);
  if (ACC_SLOT !== '0') {
    // добавление аккаунта: на любом шаге видно, как вернуться в уже вошедший аккаунт
    const prev = Accs.list().find(a => a.slot === '0') || Accs.list().find(a => a.slot !== ACC_SLOT);
    if (prev) {
      const back = h(`<button class="ob-back">${ic('back')}<span>Вернуться в аккаунт ${esc(prev.name || '')}</span></button>`);
      back.onclick = () => { Accs.forget(ACC_SLOT); Accs.switchTo(prev.slot); };
      ob.appendChild(back);
    }
  }
  const dn = deviceName();
  const welcome = () => {
    box.innerHTML = `<div class="ob-logo">${LOGO_SVG}</div><h1>MonoGram</h1><p>Быстрый и простой мессенджер.<br>Номер выдаётся автоматически, SIM-карта не нужна.</p><button class="bigbtn" id="obStart">Начать общение</button><button class="link" id="obPhone">Войти по номеру телефона</button><button class="link" id="obLogin">Войти по паролю переноса</button>`;
    if (ACC_SLOT !== '0') { const c = h('<button class="link">Отмена</button>'); c.onclick = () => { Accs.forget(ACC_SLOT); Accs.switchTo('0'); }; box.appendChild(c); }
    $('#obStart').onclick = profileStep; $('#obLogin').onclick = loginStep; $('#obPhone').onclick = phoneStep;
  };
  const profileStep = () => {
    box.innerHTML = `<div class="ob-logo" style="width:96px;height:96px;cursor:pointer" id="obAva">${ic('camera')}</div><h1 style="font-size:22px">Ваш профиль</h1><p>Введите имя и придумайте имя пользователя, по которому вас найдут.</p>`;
    $('#obAva svg').style.cssText = 'width:40px;height:40px;stroke:#fff';
    let avaBlob = null;
    $('#obAva').onclick = async (ev) => { const b = await AvatarPicker.pick(ev); if (!b) return; avaBlob = b; $('#obAva').innerHTML = `<img src="${URL.createObjectURL(avaBlob)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`; };
    const f1 = field('Имя', '', { max: 64 }), f2 = field('Фамилия (необязательно)', '', { max: 64 }), f3 = field('Имя пользователя', '', { max: 32 });
    const uh = h('<div class="hint" style="text-align:left;width:100%">Латиница, цифры и _, от 5 символов. Можно задать позже.</div>');
    const btn = h('<button class="bigbtn">Продолжить</button>');
    box.append(f1, f2, f3, uh, btn);
    let uOk = true;
    f3.input.addEventListener('input', debounce(async () => {
      const v = f3.input.value.trim().replace(/^@/, ''); uOk = true; uh.className = 'hint';
      if (!v) { uh.textContent = 'Латиница, цифры и _, от 5 символов. Можно задать позже.'; return; }
      if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v)) { uh.textContent = '5–32 символа: латиница, цифры и _, начинается с буквы.'; uh.className = 'hint bad'; uOk = false; return; }
      uOk = await usernameFree(v); if (f3.input.value.trim().replace(/^@/, '') !== v) return;
      uh.textContent = uOk ? `@${v} свободно.` : 'Это имя уже занято.'; uh.className = uOk ? 'hint ok' : 'hint bad';
    }, 350));
    f1.input.addEventListener('keydown', e => { if (e.key === 'Enter') f2.input.focus(); });
    f2.input.addEventListener('keydown', e => { if (e.key === 'Enter') f3.input.focus(); });
    f3.input.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });
    setTimeout(() => f1.input.focus(), 50);
    btn.onclick = async () => {
      const first = f1.input.value.trim(); if (!first) { f1.classList.add('err'); f1.input.focus(); return; }
      const u = f3.input.value.trim().replace(/^@/, '') || null;
      if (u && !uOk) { f3.classList.add('err'); return; }
      btn.disabled = true; btn.textContent = 'Создаём…';
      try {
        S.me = await rpc('create_profile', { p_first: first, p_last: f2.input.value.trim(), p_username: u, p_device: dn.name, p_platform: dn.platform });
        if (avaBlob) { const path = `${S.me}/${uuid()}.jpg`; const { error } = await sb.storage.from('avatars').upload(path, avaBlob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (!error) await rpc('set_avatar', { p_path: path }); }
        keyStep();
      } catch (e) { btn.disabled = false; btn.textContent = 'Продолжить'; toast(errText(e)); }
    };
  };
  const keyStep = async () => {
    const k = randomKey();
    try { await rpc('set_transfer_key', { p_key: k }); } catch (e) { return finish(); }
    box.innerHTML = `<div class="ob-logo" style="width:96px;height:96px">${ic('key')}</div><h1 style="font-size:22px">Пароль переноса</h1><p>Это ключ от вашего аккаунта. С ним вы войдёте с любого другого устройства. Сохраните его — показываем один раз.</p>
      <div class="secret-box" style="width:100%;text-align:left"><span>${esc(k)}</span><button class="ibtn" id="obCopy">${ic('copy')}</button></div>
      <div class="hint">Поменять его можно в Настройках. Никому его не отправляйте.</div><button class="bigbtn" id="obDone">Я сохранил(а)</button>`;
    $('.ob-logo svg', box).style.cssText = 'width:44px;height:44px;stroke:#fff';
    $('#obCopy').onclick = () => copyText(k).then(() => toast('Пароль скопирован.'));
    $('#obDone').onclick = finish;
  };
  const loginStep = () => {
    box.innerHTML = `<div class="ob-logo" style="width:96px;height:96px">${ic('key')}</div><h1 style="font-size:22px">Вход</h1><p>Введите пароль переноса. Его можно найти или создать на другом устройстве: Настройки → Вход с другого устройства.</p>`;
    $('.ob-logo svg', box).style.cssText = 'width:44px;height:44px;stroke:#fff';
    const f = field('Пароль переноса', '', { type: 'password' });
    const btn = h('<button class="bigbtn">Войти</button>'); const back = h('<button class="link">Назад</button>');
    box.append(f, btn, back); setTimeout(() => f.input.focus(), 50);
    f.input.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });
    back.onclick = welcome;
    btn.onclick = async () => {
      const k = f.input.value.trim(); if (!k) return;
      btn.disabled = true;
      try { S.me = await rpc('redeem_transfer_key', { p_key: k, p_device: dn.name, p_platform: dn.platform }); finish(); }
      catch (e) { btn.disabled = false; f.classList.add('err'); toast(errText(e)); }
    };
  };
  const phoneStep = () => {
    box.innerHTML = `<div class="ob-logo" style="width:96px;height:96px">${ic('phone')}</div><h1 style="font-size:22px">Вход по номеру</h1><p>Введите номер вашего аккаунта MonoGram (его видно в Настройках) или анонимный номер +888. Код придёт в чат «MonoGram» на устройстве, где вы уже вошли.</p>`;
    $('.ob-logo svg', box).style.cssText = 'width:44px;height:44px;stroke:#fff';
    const f = phoneInput({ onEnter: () => btn.click() }); const btn = h('<button class="bigbtn">Получить код</button>'); const back = h('<button class="link">Назад</button>');
    box.append(f.el, btn, back); setTimeout(() => f.focus(), 50);
    back.onclick = welcome;
    btn.onclick = async () => {
      if (!f.valid()) return f.error();
      const ph = f.value(); btn.disabled = true;
      try { await rpc('request_login_code', { p_phone: ph }); codeStep(f.pretty()); } catch (e) { btn.disabled = false; toast(errText(e)); }
    };
  };
  const codeStep = (ph) => {
    box.innerHTML = `<div class="ob-logo" style="width:96px;height:96px">${ic('chat')}</div><h1 style="font-size:22px">${esc(ph)}</h1><p>Мы отправили код в чат <b>MonoGram</b> на ваших других устройствах. Код действует 5 минут.</p>`;
    $('.ob-logo svg', box).style.cssText = 'width:44px;height:44px;stroke:#fff';
    const f = field('Код', '', { max: 5 }); f.input.inputMode = 'numeric'; f.input.style.cssText = 'letter-spacing:8px;font-size:22px;text-align:center';
    const btn = h('<button class="bigbtn">Войти</button>'); const back = h('<button class="link">Другой номер</button>');
    box.append(f, btn, back); setTimeout(() => f.input.focus(), 50);
    back.onclick = phoneStep;
    const go = async () => {
      const code = f.input.value.replace(/\D/g, ''); if (code.length !== 5) return;
      btn.disabled = true;
      try { S.me = await rpc('redeem_login_code', { p_phone: ph, p_code: code, p_device: dn.name, p_platform: dn.platform }); finish(); }
      catch (e) { btn.disabled = false; f.classList.add('err'); f.input.select(); toast(errText(e)); }
    };
    f.input.addEventListener('input', () => { f.classList.remove('err'); if (f.input.value.replace(/\D/g, '').length === 5) go(); });
    btn.onclick = go;
  };
  const finish = async () => { ob.style.transition = 'opacity .3s'; ob.style.opacity = 0; setTimeout(() => ob.remove(), 300); await startApp(); };
  mode === 'login' ? loginStep() : welcome();
}
async function startApp() {
  S.verifiers = new Map(); sb.from('verifiers').select('profile_id,name,price').then(({ data }) => (data || []).forEach(v => S.verifiers.set(v.profile_id, v)), () => { });
  $('#app').innerHTML = `
    <div class="left" id="left"><div class="frail" id="frail"></div><div class="lcol"><div class="left-header"><button class="ibtn" id="menuBtn">${ic('menu')}</button>
      <div class="search">${ic('search')}<input id="searchInput" placeholder="Поиск" autocomplete="off"><button class="ibtn clear hidden" id="searchClear">${ic('close')}</button></div></div>
      <div class="ftabs" id="ftabs"></div>
      <div class="left-body" id="leftBody"></div></div></div>
    <div class="right" id="right"><div class="empty-chat">Выберите, кому хотели бы написать</div></div>`;
  const { data: st } = await sb.from('user_settings').select('data').maybeSingle();
  S.settings = (st && st.data) || {}; applySettings();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
  await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); if (Accs.remember(S.profile)) return;
  try { if (localStorage.getItem('mg-dup')) { localStorage.removeItem('mg-dup'); setTimeout(() => toast('Этот аккаунт уже добавлен — переключил на него.'), 600); } } catch (e) { }
  const { data: tk } = await sb.from('transfer_keys').select('key_hash').maybeSingle(); S.keyHash = tk && tk.key_hash;
  await loadDialogs();
  await extrasInit();
  await Folders.init().catch(e => console.warn('folders', e));
  List.init(); List.render();
  startRealtime();
  await Outbox.init();
  Clock.calibrate();
  const m = location.hash.match(/chat=([0-9a-f-]{36})/); if (m && S.dialogs.has(m[1])) UI.openChat(m[1]);
  window.addEventListener('hashchange', () => { const mm = location.hash.match(/chat=([0-9a-f-]{36})/); if (mm && S.dialogs.has(mm[1]) && S.active !== mm[1]) UI.openChat(mm[1]); });
  window.addEventListener('beforeunload', () => Composer.saveDraft());
  UI.updateTitle();
  if (!S.keyHash) setTimeout(() => toast('Задайте пароль переноса, чтобы не потерять аккаунт.', { label: 'Задать', fn: () => Settings.key() }), 1500);
  window.__mgReady = true;
}
// сверка часов: touch_online ставит last_seen = now() на сервере, читаем его обратно
Clock.calibrate = async function () {
  try {
    const t0 = Date.now(); await rpc('touch_online'); const t1 = Date.now();
    const { data } = await sb.from('profile_private').select('last_seen').eq('id', S.me).maybeSingle();
    if (data && data.last_seen) { const was = Clock.disp; Clock.sample(data.last_seen, t0, t1); if (was !== Clock.disp) { if (S.active) UI.renderHistory(); List.schedule(); } }
  } catch (e) { }
};
IconsReady.then(boot).catch(e => { console.error(e); fatal('Ошибка запуска: ' + esc(errText(e))); });

// Браузерное ПКМ-меню убрано везде, кроме полей ввода (там нужно «Вставить» и проверка орфографии)
document.addEventListener('contextmenu', (e) => {
  const t = e.target;
  if (t && t.closest && t.closest('input, textarea, [contenteditable="true"], [contenteditable=""]')) return;
  e.preventDefault();
});

// PWA: кнопка «Установить приложение» (появляется в меню, когда браузер разрешает установку)
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__mgInstall = e; });
window.addEventListener('appinstalled', () => { window.__mgInstall = null; toast('MonoGram установлен!'); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
