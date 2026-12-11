"use strict";
/* ================= settings, create group/channel, contacts ================= */
const PRIVACY_KEYS = [
  ['last_seen', 'Время захода', 'Кто видит время моего последнего входа'],
  ['photos', 'Фотографии профиля', 'Кто видит фото моего профиля'],
  ['bio', 'О себе', 'Кто видит раздел «О себе»'],
  ['phone', 'Номер телефона', 'Кто видит мой номер телефона'],
  ['birthday', 'День рождения', 'Кто видит мою дату рождения'],
  ['forwards', 'Пересылка сообщений', 'Кто может ссылаться на мой аккаунт при пересылке'],
  ['messages', 'Сообщения', 'Кто может писать мне'],
  ['voice', 'Голосовые сообщения', 'Кто может отправлять мне голосовые'],
  ['groups', 'Приглашения', 'Кто может добавлять меня в группы и каналы'],
];
function unPrice() { return S.profile && S.profile.premium ? 500 : 1000; }
function unLimit() { return S.profile && S.profile.premium ? 40 : 20; }
const PRIV_LABEL = { everybody: 'Все', contacts: 'Мои контакты', nobody: 'Никто' };
const ACCENTS = [null, '#e17076', '#eda86c', '#7bc862', '#6ec9cb', '#a695e7', '#ee7aae'];

function pickFile(accept) { return new Promise(r => { const i = h(`<input type="file" accept="${accept}" class="hidden">`); i.onchange = () => { r(i.files[0] || null); i.remove(); }; document.body.appendChild(i); i.click(); }); }

const Settings = {
  open(page) { page === 'account' ? this.account() : this.main(); },
  main() {
    const me = S.profile;
    const body = h(`<div>
      <div class="p-hero" style="padding-top:0">${avaHtml('user', me, 96)}<div class="pn">${esc(profName(me))}${badges(me)}</div><div class="ps">${me.phone ? esc(me.phone) + ' · ' : ''}${me.username ? '@' + esc(me.username) + ((me.usernames || []).length ? ` <span class="un-plus">+${me.usernames.length}</span>` : '') : 'имя пользователя не задано'}</div></div>
      <div class="opt" data-p="account">${ic('user')}<div class="od">Мой аккаунт</div></div>
      <div class="opt" data-p="notify">${ic('bell')}<div class="od">Уведомления и звуки</div></div>
      <div class="opt" data-p="privacy">${ic('lock')}<div class="od">Конфиденциальность</div></div>
      <div class="opt" data-p="key">${ic('key')}<div class="od">Вход с другого устройства<small>Пароль переноса</small></div></div>
      <div class="opt" data-p="chats">${ic('palette')}<div class="od">Настройки чатов</div></div>
      <div class="opt" data-p="folders">${ic('folder')}<div class="od">Папки с чатами</div></div>
      <div class="opt" data-p="devices">${ic('devices')}<div class="od">Устройства</div></div>
      <div class="sec-sep"></div>
      <div class="opt" data-x="premium"><span class="opt-ic prem">${premStar(20, 'w')}</span><div class="od">MonoGram Premium${me.premium ? '<small>Подписка активна</small>' : ''}</div></div>
      <div class="opt" data-x="stars"><span class="opt-ic gold">${goldStar(20, 'w')}</span><div class="od">Мои звёзды</div><span class="val">${goldStar(14)} <span data-balance>${stars(Wallet.cents)}</span></span></div>
      <div class="opt" data-x="numbers"><span class="opt-ic num"><svg viewBox="0 0 24 24" width="19" height="19"><path fill="#fff" d="M8 2.5h6.6c.5 0 1 .2 1.4.6l3.3 3.3c.4.4.6.9.6 1.4V19.5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z"/><path fill="none" stroke="#14a38b" stroke-width="1.7" stroke-linecap="round" d="M10.4 10.5v7M13.8 10.5v7M8.9 12.6h6.6M8.6 15.6h6.6"/></svg></span><div class="od">Номера +888<small>Анонимные номера</small></div></div>
      <div class="sec-sep"></div>
      <div class="opt danger" data-p="logout">${ic('logout')}<div class="od">Выйти</div></div>
    </div>`);
    const m = modal({ title: 'Настройки', body });
    $('.p-hero .ava', body).style.cursor = 'pointer';
    $('.p-hero .ava', body).onclick = () => { m.close(); this.account(); };
    body.querySelectorAll('[data-p]').forEach(el => el.onclick = () => { const p = el.dataset.p; if (p === 'logout') return this.logout(); m.close(); this[p](); });
    body.querySelectorAll('[data-x]').forEach(el => el.onclick = () => { m.close(); ({ premium: () => Premium.page(), stars: () => Stars.open(), numbers: () => Numbers.page() })[el.dataset.x](); });
  },
  back() { this.main(); },
  folders() { Folders.settings(); },
  personalChannel() {
    const me = S.profile; const mine = [...S.dialogs.values()].filter(d => d.chat.type === 'channel' && d.my_role === 'owner');
    const body = h(`<div><div class="hint" style="margin-bottom:8px">Выберите один из ваших публичных каналов — он будет показан в вашем профиле. Закрытый канал другие не увидят, поэтому его выбрать нельзя.</div></div>`);
    const set = async (id) => { const { error } = await sb.from('profile_private').update({ personal_channel_id: id }).eq('id', S.me); if (error) return toast(errText(error)); await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); UI.onProfile(S.me); mdl.close(); this.account(); };
    const none = h(`<div class="opt"><div class="radio ${!me.personal_channel_id ? 'on' : ''}"></div><div class="od">Не показывать</div></div>`); none.onclick = () => set(null); body.appendChild(none);
    for (const d of mine) {
      const pub = !!d.chat.username;
      const el = h(`<div class="opt ${pub ? '' : 'dis'}"><div class="radio ${me.personal_channel_id === d.chat.id ? 'on' : ''}"></div>${avaHtml('chat', d.chat, 36)}<div class="od">${esc(d.chat.title)}<small>${pub ? membersText(d.chat) : 'закрытый — сделайте публичным'}</small></div></div>`);
      el.onclick = () => pub ? set(d.chat.id) : toast('Закрытый канал не видно другим. Сделайте его публичным: откройте канал → Управление → впишите «Публичная ссылка @».');
      body.appendChild(el);
    }
    if (!mine.length) body.appendChild(h('<div class="hint" style="text-align:center;padding:16px">У вас пока нет своих каналов. Создайте канал в меню слева.</div>'));
    const mdl = modal({ title: 'Личный канал', body, back: () => this.account() });
  },
  account() {
    const me = S.profile;
    const body = h(`<div><div class="p-hero" style="padding-top:0"><div id="accAva" style="position:relative;cursor:pointer">${avaHtml('user', me, 96)}<div style="position:absolute;inset:0;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;color:#fff;opacity:0;transition:opacity .2s" id="accAvaHover">${ic('camera')}</div><button class="ava-cam" id="accCam" title="Поставить фото">${ic('camera')}</button></div></div></div>`);
    const fF = field('Имя', me.first_name, { max: 64 }), fL = field('Фамилия', me.last_name, { max: 64 }), fB = field('О себе', me.bio || '', { max: 70, counter: true, area: true });
    const fU = field('Имя пользователя', me.username || '', { max: 32 });
    const uh = h('<div class="hint">Вас смогут найти по этому имени и написать без лишних шагов. Можно использовать a–z, 0–9 и подчёркивания. Минимум 5 символов.</div>');
    const fD = field('День рождения', me.birthday || '', { type: 'date' });
    fD.input.min = '1900-01-01'; fD.input.max = new Date().toISOString().slice(0, 10);
    let hideYear = !!me.birthday_hide_year;
    const hy = h(`<div class="opt"><div class="cbox ${hideYear ? 'on' : ''}">${ic('check')}</div><div class="od">Скрывать год рождения</div></div>`);
    hy.onclick = () => { hideYear = !hideYear; $('.cbox', hy).classList.toggle('on', hideYear); };
    const nU = allUsernames(me).length;
    const unBtn = h(`<div class="opt">${ic('at')}<div class="od">Все имена пользователя<small>${nU ? `занято ${nU} из ${unLimit()}` : `можно занять до ${unLimit()}`}</small></div>${ic('right')}</div>`);
    unBtn.onclick = () => { mdl.close(); Usernames.open(); };
    body.append(fF, fL, fB, h('<div class="hint">Любые подробности, например: возраст, род занятий или город.</div>'), fU, uh, unBtn, fD, hy);
    { const ch = me.personal_channel_id && S.dialogs.get(me.personal_channel_id);
      const pc = h(`<div class="opt">${ic('megaphone')}<div class="od">Личный канал<small>${ch ? esc(ch.chat.title) + (ch.chat.username ? '' : ' · закрытый, другие не видят') : 'Показывать канал в профиле'}</small></div>${ic('right')}</div>`);
      pc.onclick = () => { mdl.close(); this.personalChannel(); }; body.appendChild(pc); }
    if (me.avatar_path) { const del = h(`<div class="opt danger">${ic('trash')}<div class="od">Удалить фотографию</div></div>`); del.onclick = async () => { await rpc('set_avatar', { p_path: null }); await this.reloadMe(); mdl.close(); this.account(); }; body.appendChild(del); }
    const ava = $('#accAva', body); ava.onmouseenter = () => $('#accAvaHover', body).style.opacity = 1; ava.onmouseleave = () => $('#accAvaHover', body).style.opacity = 0;
    const upMine = async (blob) => { await uploadMyAvatar(blob); mdl.close(); this.account(); }; upMine._mine = true; ava.onclick = (e) => AvatarPicker.menu(e, upMine);
    ava._old = async () => {
      const f = await pickFile('image/*'); if (!f) return;
      try { const blob = await resizeImage(f); if (!blob) return; const path = `${S.me}/${uuid()}.jpg`; const { error } = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (error) throw error; await rpc('set_avatar', { p_path: path }); await this.reloadMe(); mdl.close(); this.account(); toast('Фото обновлено.'); } catch (e) { toast(errText(e)); }
    };
    const checkU = debounce(async () => {
      const v = fU.input.value.trim(); fU.classList.remove('err'); uh.className = 'hint';
      if (!v || v === me.username) { uh.textContent = 'Вас смогут найти по этому имени и написать без лишних шагов.'; return; }
      if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v)) { uh.textContent = 'Имя: 5–32 символа, латиница, цифры и _, начинается с буквы.'; uh.className = 'hint bad'; return; }
      const free = await usernameFree(v); uh.textContent = free ? `Имя ${v} свободно.` : 'Это имя уже занято.'; uh.className = free ? 'hint ok' : 'hint bad';
    }, 350);
    fU.input.addEventListener('input', checkU);
    const mdl = modal({ title: 'Мой аккаунт', body, back: () => this.main(), buttons: [{ label: 'Отмена' }, { label: 'Сохранить', action: async () => {
      const first = fF.input.value.trim(); if (!first) { fF.classList.add('err'); return false; }
      const bd = fD.input.value; if (bd && (!/^\d{4}-\d{2}-\d{2}$/.test(bd) || bd < '1900-01-01' || bd > new Date().toISOString().slice(0, 10))) { fD.classList.add('err'); toast('Укажите настоящую дату рождения: с 1900 года и не позже сегодняшнего дня.'); return false; }
      const u = fU.input.value.trim() || null;
      const setU = true; // смена основного имени бесплатна, старое освобождается (доп. имена платные)
      const upd = { first_name: first, last_name: fL.input.value.trim() }; if (setU) upd.username = u;
      const { error } = await sb.from('profiles').update(upd).eq('id', S.me); if (error) throw error;
      const { error: e2 } = await sb.from('profile_private').update({ bio: fB.input.value.trim(), birthday: fD.input.value || null, birthday_hide_year: hideYear }).eq('id', S.me); if (e2) throw e2;
      await this.reloadMe(); toast('Сохранено.');
    } }] });
  },
  async reloadMe() { await loadProfiles([S.me], true); S.profile = S.profiles.get(S.me); List.schedule(); },
  notify() {
    const body = h('<div></div>');
    const sw = (k, label, sub) => { const el = h(`<div class="opt"><div class="od">${label}${sub ? `<small>${sub}</small>` : ''}</div><span class="switch ${setting(k) ? 'on' : ''}"></span></div>`); el.onclick = () => { setSetting(k, !setting(k)); $('.switch', el).classList.toggle('on', setting(k)); }; return el; };
    body.append(h('<div class="sec-title">Уведомления</div>'), sw('notify', 'Уведомления о сообщениях'), sw('preview', 'Показывать текст сообщения'), sw('sound', 'Звук'));
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    const pb = h(`<div class="opt">${ic('bell')}<div class="od">Системные уведомления<small>${perm === 'granted' ? 'Разрешены' : perm === 'denied' ? 'Запрещены в браузере' : perm === 'unsupported' ? 'Не поддерживаются' : 'Нажмите, чтобы разрешить'}</small></div></div>`);
    pb.onclick = async () => { if ('Notification' in window) { await Notification.requestPermission(); $('small', pb).textContent = Notification.permission === 'granted' ? 'Разрешены' : 'Запрещены в браузере'; } };
    body.append(pb);
    modal({ title: 'Уведомления и звуки', body, back: () => this.main() });
  },
  async privacy() {
    const { data: rows } = await sb.from('privacy').select('*');
    const val = (k) => (rows || []).find(r => r.key === k)?.value || (k === 'birthday' || k === 'phone' ? 'contacts' : 'everybody');
    const pp = (await sb.from('profile_private').select('account_ttl_months,default_ttl_seconds').eq('id', S.me).single()).data || {};
    const body = h('<div><div class="sec-title">Конфиденциальность</div></div>');
    for (const [k, label] of PRIVACY_KEYS) {
      const el = h(`<div class="opt"><div class="od">${label}</div><span class="val">${PRIV_LABEL[val(k)]}</span></div>`);
      el.onclick = () => { mdl.close(); this.privacyKey(k, val(k)); }; body.appendChild(el);
    }
    body.appendChild(h('<div class="sec-sep"></div>'));
    const bl = h(`<div class="opt">${ic('hand')}<div class="od">Заблокированные пользователи</div></div>`); bl.onclick = () => { mdl.close(); this.blocked(); }; body.appendChild(bl);
    const tl = h(`<div class="opt">${ic('clockic')}<div class="od">Автоудаление сообщений<small>Для новых чатов</small></div><span class="val">${pp.default_ttl_seconds ? ttlText(pp.default_ttl_seconds) : 'Выкл.'}</span></div>`);
    tl.onclick = (e) => openMenu(e, [[0, 'Выключить'], [86400, '1 день'], [604800, '1 неделя'], [2592000, '1 месяц']].map(([v, l]) => ({ label: l, checked: (pp.default_ttl_seconds || 0) === v, action: async () => { await sb.from('profile_private').update({ default_ttl_seconds: v || null }).eq('id', S.me); pp.default_ttl_seconds = v; $('.val', tl).textContent = v ? ttlText(v) : 'Выкл.'; } })));
    body.appendChild(tl);
    const at = h(`<div class="opt">${ic('trash')}<div class="od">Если я не захожу<small>Аккаунт будет удалён автоматически</small></div><span class="val">${pp.account_ttl_months || 18} мес.</span></div>`);
    at.onclick = (e) => openMenu(e, [1, 3, 6, 12, 18, 24].map(v => ({ label: `${v} ${plural(v, 'месяц', 'месяца', 'месяцев')}`, checked: (pp.account_ttl_months || 18) === v, action: async () => { await sb.from('profile_private').update({ account_ttl_months: v }).eq('id', S.me); pp.account_ttl_months = v; $('.val', at).textContent = v + ' мес.'; } })));
    body.appendChild(at);
    const del = h(`<div class="opt danger">${ic('trash')}<div class="od">Удалить аккаунт сейчас</div></div>`);
    del.onclick = async () => { if (await confirmBox('Удалить аккаунт навсегда? Все ваши сообщения, контакты и настройки будут удалены.', 'Удалить', { danger: true, title: 'Удаление аккаунта' })) { await rpc('delete_account'); await sb.auth.signOut(); if (ACC_SLOT !== '0') { Accs.forget(ACC_SLOT); Accs.switchTo('0'); } else { localStorage.clear(); location.reload(); } } };
    body.appendChild(del);
    const mdl = modal({ title: 'Конфиденциальность', body, back: () => this.main() });
  },
  privacyKey(k, cur) {
    const meta = PRIVACY_KEYS.find(x => x[0] === k);
    const body = h(`<div><div class="sec-title">${meta[2]}</div></div>`);
    let v = cur;
    const opts = ['everybody', 'contacts', 'nobody'].map(o => { const el = h(`<div class="opt"><div class="radio ${o === v ? 'on' : ''}"></div><div class="od">${PRIV_LABEL[o]}</div></div>`); el.onclick = () => { v = o; opts.forEach(x => $('.radio', x).classList.toggle('on', x === el)); }; body.appendChild(el); return el; });
    body.appendChild(h('<div class="hint">Исключения можно добавить позже. Если вы скрываете время захода, собеседники увидят «был(а) недавно».</div>'));
    modal({ title: meta[1], body, back: () => this.privacy(), buttons: [{ label: 'Отмена', action: () => { this.privacy(); } }, { label: 'Сохранить', action: async () => { const { error } = await sb.from('privacy').upsert({ profile_id: S.me, key: k, value: v }, { onConflict: 'profile_id,key' }); if (error) throw error; this.privacy(); } }] });
  },
  async blocked() {
    const { data } = await sb.from('blocks').select('*').order('created_at', { ascending: false });
    await loadProfiles((data || []).map(b => b.blocked_id), true);
    const body = h('<div class="pick-list"></div>');
    if (!data || !data.length) body.appendChild(h('<div class="hint">Список пуст.</div>'));
    for (const b of data || []) {
      const p = S.profiles.get(b.blocked_id);
      const el = h(`<div class="row">${avaHtml('user', p)}<div class="mid"><div class="top"><div class="name"><span>${esc(profName(p))}</span></div></div><div class="bot"><div class="sub">${p && p.username ? '@' + esc(p.username) : ''}</div></div></div><button class="tbtn">Разблокировать</button></div>`);
      $('button', el).onclick = async (e) => { e.stopPropagation(); await rpc('block_user', { p_user: b.blocked_id, p_block: false }); el.remove(); loadProfiles([b.blocked_id], true); };
      body.appendChild(el);
    }
    modal({ title: 'Заблокированные', body, back: () => this.privacy() });
  },
  async key() {
    const { data } = await sb.from('transfer_keys').select('updated_at,key_hash').maybeSingle();
    const body = h(`<div>
      <p>Пароль переноса — единственный способ открыть этот аккаунт на другом устройстве. Введите его на экране входа нового устройства.</p>
      <div class="hint" style="margin-top:10px">${data ? `Пароль задан ${fullDate(data.updated_at)}.` : '<b style="color:var(--danger)">Пароль ещё не задан.</b> Без него вы потеряете аккаунт, если выйдете или очистите браузер.'}</div>
      <div id="keyOut"></div>
      <div class="opt" id="genKey">${ic('key')}<div class="od">Создать новый пароль<small>Случайный и надёжный</small></div></div>
      <div class="opt" id="ownKey">${ic('edit')}<div class="od">Задать свой пароль<small>Минимум 12 символов</small></div></div>
      <div class="hint">Никому не отправляйте этот пароль: если вы попробуете переслать его в чат, MonoGram переспросит.</div></div>`);
    const mdl = modal({ title: 'Вход с другого устройства', body, back: () => this.main() });
    const save = async (k) => { await rpc('set_transfer_key', { p_key: k }); S.keyHash = await sha256hex(k); };
    $('#genKey', body).onclick = async () => {
      if (data && !(await confirmBox('Старый пароль перестанет работать. Продолжить?', 'Создать'))) return;
      const k = randomKey(); try { await save(k); } catch (e) { return toast(errText(e)); }
      $('#keyOut', body).innerHTML = `<div class="secret-box" style="margin:10px 0"><span>${esc(k)}</span><button class="ibtn" id="cpKey" title="Скопировать">${ic('copy')}</button></div><div class="hint">Сохраните его в надёжном месте. Больше мы его не покажем.</div>`;
      $('#cpKey', body).onclick = () => copyText(k).then(() => toast('Пароль скопирован.'));
    };
    $('#ownKey', body).onclick = () => {
      const f = field('Новый пароль', '', { type: 'password' }); const f2 = field('Повторите пароль', '', { type: 'password' });
      const b = h('<div></div>'); b.append(f, f2);
      modal({ title: 'Свой пароль', body: b, buttons: [{ label: 'Отмена' }, { label: 'Сохранить', action: async () => { const k = f.input.value; if (k.length < 12) { toast('Минимум 12 символов.'); return false; } if (k !== f2.input.value) { toast('Пароли не совпадают.'); return false; } await save(k); mdl.close(); toast('Пароль переноса сохранён.'); this.key(); } }] });
    };
  },
  chats() {
    const body = h('<div></div>');
    body.appendChild(h('<div class="sec-title">Тема</div>'));
    const themes = [['auto', 'Как в системе'], ['light', 'Дневная'], ['dark', 'Ночная']];
    const tEls = themes.map(([v, l]) => { const el = h(`<div class="opt"><div class="radio ${setting('theme') === v ? 'on' : ''}"></div><div class="od">${l}</div></div>`); el.onclick = () => { setSetting('theme', v); tEls.forEach(x => $('.radio', x).classList.toggle('on', x === el)); }; body.appendChild(el); return el; });
    body.appendChild(h('<div class="sec-title">Оформление</div>'));
    const pals = [['monogram', 'MonoGram', 'linear-gradient(135deg,#8b7dff,#5b8cff)'], ['classic', 'Классическое', 'linear-gradient(135deg,#a8c78a,#3390ec)']];
    const pEls = pals.map(([v, l, g]) => { const el = h(`<div class="opt"><div class="radio ${(setting('palette') || 'monogram') === v ? 'on' : ''}"></div><span class="pal-sw" style="background:${g}"></span><div class="od">${l}</div></div>`); el.onclick = () => { setSetting('palette', v); applySettings(); pEls.forEach(x => $('.radio', x).classList.toggle('on', x === el)); }; body.appendChild(el); return el; });
    body.appendChild(h('<div class="sec-title">Цвет акцента</div>'));
    const row = h('<div style="display:flex;gap:8px;padding:8px 0 4px;flex-wrap:wrap"></div>');
    const ring = (c) => `0 0 0 3px var(--bg),0 0 0 5px ${c}`;
    const curA = setting('accent'); const isCustom = !!curA && !ACCENTS.includes(curA);
    const mark = (sel) => [...row.children].forEach(x => x.style.boxShadow = x === sel ? ring(x.dataset.c) : 'none');
    ACCENTS.forEach(a => { const b = h(`<button data-c="${a || '#3390ec'}" style="width:36px;height:36px;border-radius:50%;background:${a || '#3390ec'};display:grid;place-items:center;color:#fff;box-shadow:${curA === a ? ring(a || '#3390ec') : 'none'};transition:box-shadow .2s"></button>`); b.onclick = () => { setSetting('accent', a); applySettings(); mark(b); }; row.appendChild(b); });
    // свой цвет — MonoGram Premium: свой пикер (оттенок + тон), цвета приглушены, чтобы не резали глаз и белый текст читался
    const cb = h(`<button class="acc-custom ${isCustom ? 'set' : ''}" data-c="${isCustom ? curA : '#888'}" title="Свой цвет" style="box-shadow:${isCustom ? ring(curA) : 'none'};${isCustom ? `--cc:${curA}` : ''}">${premStar(16, 'w')}</button>`);
    row.appendChild(cb);
    body.appendChild(row);
    const hsl0 = isCustom ? hexToHsl(curA) : [210, .6, .5];
    const pk = h(`<div class="acc-pick"><div class="ap-prev"></div><div class="ap-sl"><label>Оттенок<input type="range" min="0" max="359" step="1" class="ap-h"></label><label>Тон<input type="range" min="0" max="100" step="1" class="ap-t"></label></div></div>`);
    body.appendChild(pk);
    const hIn = $('.ap-h', pk), tIn = $('.ap-t', pk), prev = $('.ap-prev', pk);
    hIn.value = Math.round(hsl0[0]); tIn.value = 50;
    let tm = 0;
    const cur = () => tunedAccent(+hIn.value, +tIn.value / 100);
    const paint = (save) => {
      const v = cur(); prev.style.background = v;
      tIn.style.setProperty('--a', tunedAccent(+hIn.value, 0)); tIn.style.setProperty('--b', tunedAccent(+hIn.value, 1));
      cb.classList.add('set'); cb.style.setProperty('--cc', v); cb.dataset.c = v; mark(cb);
      clearTimeout(tm); tm = setTimeout(() => { setSetting('accent', v); applySettings(); }, save ? 0 : 60);
    };
    hIn.oninput = () => paint(); tIn.oninput = () => paint(); hIn.onchange = tIn.onchange = () => paint(true);
    cb.onclick = () => {
      const me = S.profiles.get(S.me) || {};
      if (!me.premium) return toast('Свой цвет акцента — в MonoGram Premium.', { label: 'Подробнее', fn: () => Premium.page() });
      const open = !pk.classList.contains('open'); pk.classList.toggle('open', open);
      if (open) paint(true);
    };
    if (isCustom) { prev.style.background = curA; }
    body.appendChild(h('<div class="sec-title">Отправка сообщений</div>'));
    const sends = [[true, 'Enter — отправить, Shift+Enter — перенос'], [false, 'Ctrl+Enter — отправить, Enter — перенос']];
    const sEls = sends.map(([v, l]) => { const el = h(`<div class="opt"><div class="radio ${setting('sendByEnter') === v ? 'on' : ''}"></div><div class="od">${l}</div></div>`); el.onclick = () => { setSetting('sendByEnter', v); sEls.forEach(x => $('.radio', x).classList.toggle('on', x === el)); }; body.appendChild(el); return el; });
    body.appendChild(h('<div class="sec-title">Внешний вид</div>'));
    const wl = h(`<div class="opt"><div class="od">Адаптивная раскладка для широких экранов</div><span class="switch ${setting('wideLayout') ? 'on' : ''}"></span></div>`);
    wl.onclick = () => { setSetting('wideLayout', !setting('wideLayout')); $('.switch', wl).classList.toggle('on', setting('wideLayout')); applySettings(); }; body.appendChild(wl);
    body.appendChild(h('<div class="sec-title">Поиск</div>'));
    const fr = h(`<div class="opt"><div class="od">Показывать частые контакты</div><span class="switch ${setting('suggest_frequent') ? 'on' : ''}"></span></div>`);
    fr.onclick = () => { setSetting('suggest_frequent', !setting('suggest_frequent')); $('.switch', fr).classList.toggle('on', setting('suggest_frequent')); }; body.appendChild(fr);
    modal({ title: 'Настройки чатов', body, back: () => this.main() });
  },
  async devices() {
    const { data } = await sb.from('devices').select('*').order('last_active', { ascending: false });
    const body = h('<div></div>');
    const cur = (data || []).find(d => d.auth_uid === S.authUid);
    const devRow = (d, isCur) => h(`<div class="opt">${ic('devices')}<div class="od">${esc(d.device_name)}${d.platform ? ' · ' + esc(d.platform) : ''}<small>${isCur ? '<span style="color:var(--accent)">в сети</span>' : 'был(а) ' + listTime(d.last_active) + ' в ' + hm(d.last_active)}</small></div>${isCur ? '' : `<button class="ibtn" title="Завершить">${ic('close')}</button>`}</div>`);
    body.appendChild(h('<div class="sec-title">Это устройство</div>'));
    if (cur) body.appendChild(devRow(cur, true));
    const others = (data || []).filter(d => d !== cur);
    if (others.length) {
      const all = h(`<div class="opt danger">${ic('hand')}<div class="od">Завершить все другие сеансы</div></div>`);
      all.onclick = async () => { if (await confirmBox('Завершить все другие сеансы?', 'Завершить', { danger: true })) { await rpc('terminate_other_sessions'); mdl.close(); this.devices(); } };
      body.appendChild(all);
      body.appendChild(h('<div class="sec-title">Активные сеансы</div>'));
      for (const d of others) { const el = devRow(d, false); $('button', el).onclick = async () => { await rpc('terminate_session', { p_auth: d.auth_uid }); el.remove(); }; body.appendChild(el); }
    }
    const mdl = modal({ title: 'Устройства', body, back: () => this.main() });
  },
  async logout() {
    const { data } = await sb.from('transfer_keys').select('profile_id').maybeSingle();
    const warn = data ? 'Чтобы снова войти, понадобится пароль переноса.' : 'У вас не задан пароль переноса. После выхода вы НЕ сможете вернуться в этот аккаунт.';
    if (!(await confirmBox(`Вы точно хотите выйти? ${warn}`, 'Выйти', { danger: true, title: 'Выход' }))) return;
    await rpc('log_out').catch(() => { }); await sb.auth.signOut(); await IDB.tx('outbox', 'readwrite', s => s.clear());
    if (ACC_SLOT !== '0') { Accs.forget(ACC_SLOT); return Accs.switchTo('0'); }
    location.hash = ''; location.reload();
  },
};
async function usernameFree(v) {
  try { return !!(await rpc('username_free', { p_name: v })); }
  catch {
    const esc_ = v.replace(/[_%]/g, '\\$&');
    const [{ data: a }, { data: b }] = await Promise.all([
      sb.from('profiles').select('id').ilike('username', esc_).limit(1),
      sb.from('chats').select('id').ilike('username', esc_).limit(1),
    ]);
    return !(a && a.length && a[0].id !== S.me) && !(b && b.length);
  }
}
const Usernames = {
  open() {
    const body = h(`<div class="un-mgr"><div class="hint">Основное имя бесплатное. Каждое дополнительное — ${fmtNum(unPrice())} ⭐${S.profile && S.profile.premium ? ' (цена Premium)' : ' (с MonoGram Premium — 500 ⭐)'}, всего до ${unLimit()} имён${S.profile && S.profile.premium ? '' : ' (с Premium — до 40)'}. Уже занятые остаются бесплатно. По любому имени вас найдут в поиске и смогут упомянуть.</div>
      <div class="un-add"><div class="un-at">@</div><input id="unNew" maxlength="32" placeholder="новое_имя" autocomplete="off" spellcheck="false"><button class="tbtn" id="unAddBtn">Занять${S.profile && S.profile.username ? ` · ${fmtNum(unPrice())} ⭐` : ''}</button></div>
      <div class="hint" id="unHint"></div><div class="un-count" id="unCount"></div><div class="un-list" id="unList"></div></div>`);
    const mdl = modal({ title: 'Имена пользователя', body, back: () => Settings.account(), buttons: [{ label: 'Готово' }] });
    const inp = $('#unNew', body), hint = $('#unHint', body), btn = $('#unAddBtn', body);
    const draw = () => {
      const all = allUsernames(S.profile); const list = $('#unList', body); list.innerHTML = '';
      $('#unCount', body).textContent = `Занято ${all.length} из ${unLimit()}`;
      btn.disabled = all.length >= unLimit(); inp.disabled = all.length >= unLimit();
      all.forEach((x, i) => {
        const row = h(`<div class="un-row ${x.primary ? 'primary' : ''}" draggable="${x.primary ? 'false' : 'true'}" data-u="${esc(x.u)}">
          <div class="un-handle">${x.primary ? ic('at') : '<i></i><i></i><i></i>'}</div>
          <div class="un-mid"><div>@${esc(x.u)}</div><small>${x.primary ? 'основное · ' : ''}${x.at ? 'занято ' + esc(fullDate(x.at)) : ''}</small></div>
          <button class="ibtn">${ic('more')}</button></div>`);
        $('.ibtn', row).onclick = (e) => openMenu(e, [
          x.primary ? null : { label: 'Сделать основным', icon: 'at', action: () => act('make_primary_username', x.u) },
          { label: 'Копировать', icon: 'copy', action: () => { copyText('@' + x.u); toast('Скопировано.'); } },
          { label: 'Освободить имя', icon: 'trash', danger: true, action: async () => {
            const r = await confirmBox(`Освободить @${x.u}? Его сразу сможет занять кто угодно.`, 'Освободить', { title: 'Освободить имя', danger: true });
            if (r === true || (r && r.ok)) act('remove_username', x.u);
          } },
        ]);
        row.addEventListener('contextmenu', e => { e.preventDefault(); $('.ibtn', row).onclick(e); });
        list.appendChild(row);
      });
      // перетаскивание дополнительных имён
      let dragEl = null;
      list.querySelectorAll('.un-row[draggable=true]').forEach(r => {
        r.addEventListener('dragstart', e => { dragEl = r; r.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', r.dataset.u); });
        r.addEventListener('dragend', async () => {
          r.classList.remove('drag'); dragEl = null;
          const names = [...list.querySelectorAll('.un-row:not(.primary)')].map(x => x.dataset.u);
          const before = (S.profile.usernames || []).map(x => x.u);
          if (names.join() !== before.join()) { S.profile.usernames = names.map(n => (S.profile.usernames || []).find(x => x.u === n)); await rpc('reorder_usernames', { p_names: names }).catch(er => toast(errText(er))); await Settings.reloadMe(); draw(); }
        });
        r.addEventListener('dragover', e => {
          e.preventDefault(); if (!dragEl || dragEl === r) return;
          const rect = r.getBoundingClientRect(); const after = e.clientY > rect.top + rect.height / 2;
          const first = flipFirst(list); r.parentNode.insertBefore(dragEl, after ? r.nextSibling : r); flipPlay(list, first);
        });
      });
    };
    const act = async (fn, u) => { try { await rpc(fn, { p_name: u }); await Settings.reloadMe(); draw(); } catch (e) { toast(errText(e)); } };
    const check = debounce(async () => {
      const v = inp.value.trim().replace(/^@/, ''); hint.className = 'hint';
      if (!v) { hint.textContent = ''; return; }
      if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v) || /__|_$/.test(v)) { hint.textContent = '5–32 символа: латиница, цифры и _, начинается с буквы.'; hint.className = 'hint bad'; return; }
      if (allUsernames(S.profile).some(x => x.u.toLowerCase() === v.toLowerCase())) { hint.textContent = 'Это имя уже ваше.'; hint.className = 'hint bad'; return; }
      const ok = await usernameFree(v); if (inp.value.trim().replace(/^@/, '') !== v) return;
      hint.textContent = ok ? `@${v} свободно.` : 'Это имя уже занято.'; hint.className = ok ? 'hint ok' : 'hint bad';
    }, 300);
    inp.addEventListener('input', check);
    const add = async () => {
      const v = inp.value.trim().replace(/^@/, ''); if (!v) return;
      const paid = !!(S.profile && S.profile.username);
      if (paid && !(await confirmBox(`Занять @${v} за ${fmtNum(unPrice())} ⭐? Звёзды спишутся с баланса.`, 'Занять'))) return;
      btn.disabled = true;
      try { await rpc('add_username', { p_name: v }); if (paid && typeof Wallet !== 'undefined') Wallet.load(); inp.value = ''; hint.textContent = `@${v} теперь ваше.`; hint.className = 'hint ok'; await Settings.reloadMe(); draw(); const nr = $(`.un-row[data-u="${CSS.escape(v)}"]`, body); nr && nr.classList.add('un-new'); }
      catch (e) { hint.textContent = /STARS_NOT_ENOUGH/.test(e.message || '') ? `Не хватает звёзд: нужно ${fmtNum(unPrice())} ⭐.` : errText(e); hint.className = 'hint bad'; }
      finally { btn.disabled = allUsernames(S.profile).length >= unLimit(); }
    };
    btn.onclick = add; inp.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
    draw();
  },
};
function flipFirst(list) { const m = new Map(); list.querySelectorAll('.un-row').forEach(r => m.set(r, r.getBoundingClientRect().top)); return m; }
function flipPlay(list, first) {
  list.querySelectorAll('.un-row').forEach(r => { const t0 = first.get(r); if (t0 == null) return; const dy = t0 - r.getBoundingClientRect().top; if (!dy) return;
    r.style.transition = 'none'; r.style.transform = `translateY(${dy}px)`; requestAnimationFrame(() => { r.style.transition = 'transform .18s var(--ease)'; r.style.transform = ''; }); });
}

/* ---------- create group / channel, contacts ---------- */
const Create = {
  async pickUsers(title, done, preset = []) {
    const chosen = new Map(preset.map(id => [id, S.profiles.get(id)]));
    const body = h(`<div><div class="chips" id="pkChips"></div><div class="search" style="margin:4px 0 8px">${ic('search')}<input placeholder="Имя или @username" id="pkQ"></div><div class="pick-list" id="pkList"></div></div>`);
    const mdl = modal({ title, body, buttons: [{ label: 'Отмена' }, { label: 'Далее', action: async () => { if (!chosen.size) { toast('Выберите хотя бы одного человека.'); return false; } await done([...chosen.keys()]); } }] });
    const peers = [...S.dialogs.values()].filter(d => d.chat.type === 'private').map(d => S.profiles.get(d.peer_id)).filter(Boolean);
    const { data: cts } = await sb.from('contacts').select('contact_id'); await loadProfiles((cts || []).map(c => c.contact_id));
    const base = [...new Map([...(cts || []).map(c => S.profiles.get(c.contact_id)), ...peers].filter(Boolean).map(p => [p.id, p])).values()];
    const chips = () => { const c = $('#pkChips', body); c.innerHTML = ''; for (const [id, p] of chosen) { const ch = h(`<div class="chip">${avaHtml('user', p, 32)}<span>${esc(profName(p, true))}</span></div>`); ch.onclick = () => { chosen.delete(id); chips(); draw(); }; c.appendChild(ch); } emojify(c); };
    const draw = async () => {
      const q = $('#pkQ', body).value.trim(); const list = $('#pkList', body); let arr = base;
      if (q) { const res = await rpc('search_global', { p_q: q }).catch(() => []); const ids = res.filter(r => r.kind === 'user').map(r => r.id); await loadProfiles(ids); arr = [...new Map([...base.filter(p => profName(p).toLowerCase().includes(q.toLowerCase())), ...ids.map(i => S.profiles.get(i))].filter(Boolean).map(p => [p.id, p])).values()]; }
      list.innerHTML = '';
      for (const p of arr) {
        if (p.id === S.me) continue;
        const el = h(`<div class="row">${avaHtml('user', p)}<div class="mid"><div class="top"><div class="name"><span>${esc(profName(p))}</span></div><div class="cbox ${chosen.has(p.id) ? 'on' : ''}">${ic('check')}</div></div><div class="bot"><div class="sub">${esc(lastSeenText(p))}</div></div></div></div>`);
        el.onclick = () => { if (chosen.has(p.id)) chosen.delete(p.id); else chosen.set(p.id, p); $('.cbox', el).classList.toggle('on', chosen.has(p.id)); chips(); };
        list.appendChild(el);
      }
      if (!arr.length) list.appendChild(h('<div class="hint">Никого не найдено. Ищите по @username.</div>'));
      emojify(list);
    };
    $('#pkQ', body).addEventListener('input', debounce(draw, 250)); chips(); draw();
    return mdl;
  },
  group() {
    this.pickUsers('Добавить участников', async (ids) => {
      let avaBlob = null;
      const body = h(`<div><div style="display:flex;align-items:center;gap:16px"><div id="gAva" class="ava c5" style="width:72px;height:72px;cursor:pointer">${ic('camera')}</div><div style="flex:1"></div></div></div>`);
      const f = field('Название группы', '', { max: 128 }); $('div[style*="flex:1"]', body).appendChild(f);
      body.appendChild(h(`<div class="hint">${ids.length} ${plural(ids.length, 'участник', 'участника', 'участников')}</div>`));
      $('#gAva', body).onclick = async (ev) => { const b = await AvatarPicker.pick(ev); if (!b) return; avaBlob = b; $('#gAva', body).innerHTML = `<img src="${URL.createObjectURL(avaBlob)}">`; };
      modal({ title: 'Новая группа', body, buttons: [{ label: 'Отмена' }, { label: 'Создать', action: async () => {
        const t = f.input.value.trim(); if (!t) { f.classList.add('err'); return false; }
        const res = await rpc('create_group', { p_title: t, p_members: ids });
        if (avaBlob) { const path = `chats/${res.chat_id}/${uuid()}.jpg`; await sb.storage.from('avatars').upload(path, avaBlob, { contentType: 'image/jpeg', cacheControl: '31536000' }); await rpc('update_chat', { p_chat: res.chat_id, p_patch: { avatar_path: path } }).catch(() => { }); }
        if (res.skipped && res.skipped.length) toast('Некоторых пользователей нельзя добавить из-за их настроек приватности.');
        await refreshDialog(res.chat_id); UI.openChat(res.chat_id);
      } }] });
    });
  },
  channel() {
    let avaBlob = null;
    const body = h(`<div><div style="display:flex;align-items:center;gap:16px"><div id="cAva" class="ava c2" style="width:72px;height:72px;cursor:pointer">${ic('camera')}</div><div style="flex:1" id="cT"></div></div></div>`);
    const f = field('Название канала', '', { max: 128 }); $('#cT', body).appendChild(f);
    const fd = field('Описание (необязательно)', '', { max: 255, area: true });
    const fu = field('Публичная ссылка @ (необязательно)', '', { max: 32 });
    const uh = h('<div class="hint">Если задать ссылку, канал можно будет найти в поиске.</div>');
    body.append(fd, fu, uh);
    fu.input.addEventListener('input', debounce(async () => { const v = fu.input.value.trim(); if (!v) { uh.className = 'hint'; uh.textContent = 'Если задать ссылку, канал можно будет найти в поиске.'; return; } if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v)) { uh.className = 'hint bad'; uh.textContent = '5–32 символа: латиница, цифры, _.'; return; } const ok = await usernameFree(v); uh.className = ok ? 'hint ok' : 'hint bad'; uh.textContent = ok ? 'Ссылка свободна.' : 'Ссылка занята.'; }, 350));
    $('#cAva', body).onclick = async (ev) => { const b = await AvatarPicker.pick(ev); if (!b) return; avaBlob = b; $('#cAva', body).innerHTML = `<img src="${URL.createObjectURL(avaBlob)}">`; };
    modal({ title: 'Новый канал', body, buttons: [{ label: 'Отмена' }, { label: 'Создать', action: async () => {
      const t = f.input.value.trim(); if (!t) { f.classList.add('err'); return false; }
      const id = await rpc('create_channel', { p_title: t, p_description: fd.input.value.trim(), p_username: fu.input.value.trim() || null });
      if (avaBlob) { const path = `chats/${id}/${uuid()}.jpg`; await sb.storage.from('avatars').upload(path, avaBlob, { contentType: 'image/jpeg', cacheControl: '31536000' }); await rpc('update_chat', { p_chat: id, p_patch: { avatar_path: path } }).catch(() => { }); }
      await refreshDialog(id); UI.openChat(id);
    } }] });
  },
  editChat(chatId) {
    const d = S.dialogs.get(chatId); const c = d.chat; let avaBlob = null, removeAva = false;
    const body = h(`<div><div style="display:flex;align-items:center;gap:16px"><div id="eAva" style="cursor:pointer">${avaHtml('chat', c, 72)}</div><div style="flex:1" id="eT"></div></div></div>`);
    const f = field('Название', c.title, { max: 128 }); $('#eT', body).appendChild(f);
    const fd = field('Описание', c.description || '', { max: 255, area: true });
    const fu = field('Публичная ссылка @', c.username || '', { max: 32 });
    let nf = !!c.no_forwards;
    const nfr = h(`<div class="opt"><div class="od">Запретить копирование и пересылку</div><span class="switch ${nf ? 'on' : ''}"></span></div>`); nfr.onclick = () => { nf = !nf; $('.switch', nfr).classList.toggle('on', nf); };
    body.append(fd, fu, h('<div class="hint">Пустая ссылка — частный чат: найти его в поиске нельзя.</div>'), nfr, ...ChanX.settingsRows(c, d));
    if (c.avatar_path) { const rm = h(`<div class="opt danger">${ic('trash')}<div class="od">Удалить фото</div></div>`); rm.onclick = () => { removeAva = true; rm.remove(); $('#eAva', body).innerHTML = avaHtml('chat', { ...c, avatar_path: null }, 72); }; body.appendChild(rm); }
    $('#eAva', body).onclick = async (ev) => { const b = await AvatarPicker.pick(ev); if (!b) return; avaBlob = b; removeAva = false; $('#eAva', body).innerHTML = `<div class="ava" style="width:72px;height:72px"><img src="${URL.createObjectURL(avaBlob)}"></div>`; };
    modal({ title: c.type === 'channel' ? 'Изменить канал' : 'Изменить группу', body, buttons: [{ label: 'Отмена' }, { label: 'Сохранить', action: async () => {
      const patch = {};
      if (f.input.value.trim() !== c.title) patch.title = f.input.value.trim();
      if (fd.input.value.trim() !== (c.description || '')) patch.description = fd.input.value.trim();
      if ((fu.input.value.trim() || null) !== (c.username || null)) patch.username = fu.input.value.trim() || null;
      if (nf !== !!c.no_forwards) patch.no_forwards = nf;
      if (avaBlob) { const path = `chats/${c.id}/${uuid()}.jpg`; const { error } = await sb.storage.from('avatars').upload(path, avaBlob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (error) throw error; patch.avatar_path = path; }
      else if (removeAva) patch.avatar_path = null;
      if (Object.keys(patch).length) { await rpc('update_chat', { p_chat: c.id, p_patch: patch }); Object.assign(c, patch); UI.onChatUpdate(c.id); List.schedule(); }
    } }] });
  },
  async contacts() {
    const { data } = await sb.from('contacts').select('*'); await loadProfiles((data || []).map(c => c.contact_id), true);
    const body = h(`<div><div class="search" style="margin:0 0 8px">${ic('search')}<input placeholder="Поиск или @username" id="ctQ"></div><div class="pick-list" id="ctList"></div></div>`);
    const mdl = modal({ title: 'Контакты', body });
    const draw = async () => {
      const q = $('#ctQ', body).value.trim().toLowerCase(); const list = $('#ctList', body); list.innerHTML = '';
      let arr = (data || []).map(c => S.profiles.get(c.contact_id)).filter(Boolean).filter(p => !q || profName(p).toLowerCase().includes(q) || (p.username || '').toLowerCase().includes(q.replace('@', '')));
      arr.sort((a, b) => (isOnline(b.id) - isOnline(a.id)) || profName(a).localeCompare(profName(b)));
      if (q.length >= 2) { const res = await rpc('search_global', { p_q: q }).catch(() => []); const ids = res.filter(r => r.kind === 'user' && !arr.some(p => p.id === r.id)).map(r => r.id); await loadProfiles(ids); arr = arr.concat(ids.map(i => S.profiles.get(i)).filter(Boolean)); }
      for (const p of arr) {
        const el = h(`<div class="row">${avaHtml('user', p)}<div class="mid"><div class="top"><div class="name"><span>${esc(profName(p))}</span></div></div><div class="bot"><div class="sub" style="${isOnline(p.id) ? 'color:var(--accent)' : ''}">${esc(lastSeenText(p))}</div></div></div></div>`);
        el.onclick = async () => { mdl.close(); const cid = await rpc('get_private_chat', { p_user: p.id }); if (!S.dialogs.has(cid)) await refreshDialog(cid); UI.openChat(cid); };
        list.appendChild(el);
      }
      if (!arr.length) list.appendChild(h('<div class="hint">Контактов пока нет. Найдите человека по @username и добавьте его из профиля.</div>'));
      emojify(list);
    };
    $('#ctQ', body).addEventListener('input', debounce(draw, 250)); draw();
  },
};
