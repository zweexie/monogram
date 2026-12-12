"use strict";
/* ================= profile panel (mobile style) ================= */
const Profile = {
  target: null, // {type:'chat', id} | {type:'user', id}
  floating: false, cache: new Map(),
  toggle(chatId) { if ($('.profile:not(.out)') && !this.floating && this.target && this.target.id === chatId) this.close(); else this.open(chatId); },
  open(chatId) { if (this.floating) this.close(true); this.floating = false; this.target = { type: 'chat', id: chatId }; this.render(); },
  // чужой/свой профиль из упоминания, имени, участников — по центру, как окно
  async openUser(uid) {
    if (!uid) return;
    await loadProfiles([uid], !S.profiles.has(uid));
    if ($('.profile:not(.out)') && !this.floating) $('.profile:not(.out)').remove();
    this.floating = true; this.target = { type: 'user', id: uid }; this.render();
  },
  close(instant) {
    const p = $('.profile:not(.out)'), back = $('.profile-back:not(.out)');
    if (p) {
      if (instant) p.remove();
      else {
        p.classList.add('out'); p.style.pointerEvents = 'none';
        // боковая панель: чат сразу занимает всё место под ней, а панель уезжает вправо
        // (только transform — без пересчёта чата на каждом кадре, поэтому без рывков)
        if (!p.classList.contains('float') && innerWidth > 760) {
          const r = p.getBoundingClientRect(), ar = $('#app').getBoundingClientRect();
          p.style.cssText += `;position:absolute;top:${r.top - ar.top}px;right:0;height:${r.height}px;width:${r.width}px;z-index:6;animation:none`;
          p.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
        }
        removeAfterAnim(p, 900);
      }
    }
    if (back) { if (instant) back.remove(); else { back.classList.add('out'); back.style.pointerEvents = 'none'; removeAfterAnim(back); } }
    this.target = null; this.floating = false; $('#hdrPanel') && $('#hdrPanel').classList.remove('active');
  },
  caresAbout(changed) {
    const t = this.target; if (!t || !changed) return true;
    if (t.type === 'user') return changed.has(t.id);
    const d = S.dialogs.get(t.id); if (!d) return false;
    if (d.chat.type === 'private') return changed.has(d.peer_id);
    return (S.members.get(t.id) || []).some(m => changed.has(m.user_id));
  },
  fresh(key, ttl = 30000) { const c = this.cache.get(key); return c && Date.now() - c.at < ttl ? c.v : undefined; },
  refresh: debounce(function () { if ($('.profile:not(.out)')) Profile.render(true); }, 150),
  async render(keepScroll) {
    const t = this.target; if (!t) return;
    let panel = $('.profile:not(.out)'); const sc = panel ? $('.pbody', panel).scrollTop : 0;
    const fresh = !panel;
    if (!panel) {
      panel = h(`<div class="profile ${this.floating ? 'float' : ''}"></div>`);
      if (this.floating) { const back = h('<div class="profile-back"></div>'); back.onmousedown = () => this.close(); document.body.appendChild(back); document.body.appendChild(panel); }
      else {
        $('#app').appendChild(panel);
        // открытие: место под панель появляется сразу, сама панель въезжает справа (только transform)
        // открытие: панель въезжает поверх чата (только transform), и лишь в конце встаёт на своё место
        if (innerWidth > 760) {
          panel.style.cssText = 'position:absolute;top:0;right:0;height:100%;z-index:6;animation:none';
          const a = panel.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
          const dock = () => { if (panel.isConnected && !panel.classList.contains('out')) panel.style.cssText = 'animation:none'; };
          a.onfinish = dock; a.oncancel = dock;
        }
      }
    } else panel.style.animation = 'none';
    if (!this.floating) $('#hdrPanel') && $('#hdrPanel').classList.add('active');
    let d = null, p = null;
    if (t.type === 'chat') { d = S.dialogs.get(t.id); if (!d) return this.close(); if (d.chat.type === 'private') p = S.profiles.get(d.peer_id); }
    else { p = S.profiles.get(t.id); d = [...S.dialogs.values()].find(x => x.chat.type === 'private' && x.peer_id === t.id) || null; }
    const c = d && d.chat;
    const isMe = !!(p && p.id === S.me);
    if (fresh) { if (d) this.cache.delete('media:' + d.chat.id); if (p) this.cache.delete('common:' + p.id); }
    if (fresh && p) loadProfiles([p.id], true).then(() => { if (p.id === S.me) S.profile = S.profiles.get(S.me); this.refresh(); });
    let html = `<div class="ph"><h3>${isMe ? 'Мой профиль' : p ? 'Информация' : c.type === 'channel' ? 'Информация о канале' : c.type === 'saved' ? 'Избранное' : 'Информация о группе'}</h3>${isMe ? `<button class="ibtn" id="pEdit" title="Изменить">${ic('edit')}</button>` : ''}${(c && c.type !== 'private' && c.type !== 'saved' && d.my_role && d.my_role !== 'member') ? `<button class="ibtn" id="pEdit" title="Изменить">${ic('edit')}</button>` : ''}<button class="ibtn" id="pClose">${ic('close')}</button></div><div class="pbody">`;
    if (p) {
      const pbg = p.premium && p.premium_bg != null && PREMIUM_BGS[p.premium_bg];
      html += `<div class="p-top ${pbg ? 'has-bg' : ''}" style="${pbg ? premiumBgStyle(p.premium_bg) : ''}">${p.premium && p.premium_pattern ? patternHtml(p.premium_pattern) : ''}<div class="p-hero">${avaHtml('user', p, 120)}<div class="pn">${esc(profName(p))}${badges(p, true)}</div><div class="ps ${isOnline(p.id) ? 'accent' : ''}">${esc(lastSeenText(p))}</div></div>`;
      // плашка верификации — над кнопками, как в Telegram
      { const vn = p.verified ? verNote(p.is_bot ? 'Бот верифицирован MonoGram.' : 'Аккаунт верифицирован MonoGram.') : ''; const vn2 = p.verified_by ? nexusNote(p.verified_by, 'Аккаунт верифицирован %.') : '';
        if (vn || vn2) html += `<div class="ver-head">${vn}${vn2}</div>`; }
      if (!isMe && !p.is_service) html += `<div class="p-actions"><button data-a="chat">${ic('chat')}${p.is_bot ? 'Открыть' : 'Чат'}</button><button data-a="mute">${ic(d && isMuted(d) ? 'unmute' : 'mute')}${d && isMuted(d) ? 'Вкл. звук' : 'Звук'}</button><button data-a="more">${ic('more')}Ещё</button></div>`;
      html += `</div>`;
      // канал, который не открылся (удалён/скрыт), больше не показываем скелетом при каждом обновлении
      if (p.personal_channel_id && (this.cache.get('chan:' + p.personal_channel_id) || { v: 1 }).v !== null) html += `<div class="p-card" id="pChan" data-chan="${p.personal_channel_id}">${SKEL_CHAN}</div>`;
      html += `<div class="p-card">`;
      if (p.bio) html += `<div class="p-item">${ic('info')}<div class="pv"><div>${renderText(p.bio)}</div><small>О себе</small></div></div>`;
      if (p.username) html += unameItemHtml(p);
      for (const n of (p.numbers || [])) html += `<div class="p-item" data-num="${n}">${ic('phone')}<div class="pv"><div>${fmt888(n)}</div><small>Анонимный номер</small></div></div>`;
      if (p.phone) html += `<div class="p-item" data-a="copyphone">${ic('phone')}<div class="pv"><div>${esc(p.phone)}</div><small>Телефон</small></div></div>`;
      if (p.birthday) { const b = new Date(p.birthday + 'T00:00:00'); html += `<div class="p-item">${ic('cake')}<div class="pv"><div>${b.getDate()} ${MONTHS_GEN[b.getMonth()]}${p.birthday_hide_year ? '' : ' ' + b.getFullYear()}</div><small>День рождения</small></div></div>`; }
      if (p.is_contact && p.contact_note) html += `<div class="p-item">${ic('edit')}<div class="pv"><div>${esc(p.contact_note)}</div><small>Заметка</small></div></div>`;
      if (p.public_id) html += `<div class="p-item" data-a="copyid">${ic('idcard')}<div class="pv"><div>${p.public_id}</div><small>ID</small></div></div>`;
      if (d && d.chat.type === 'private') html += `<div class="p-item" data-a="calendar">${ic('calendar')}<div class="pv"><div>Перейти к дате</div><small>История чата</small></div></div>`;
      html += `</div>`;
      if (!isMe) html += `<div class="p-card">${p.is_contact ? `<div class="p-item" data-a="editcontact">${ic('edit')}<div class="pv"><div>Изменить контакт</div></div></div>` : `<div class="p-item" data-a="addcontact">${ic('addcontact')}<div class="pv"><div>Добавить в контакты</div></div></div>`}
        <div class="p-item danger" data-a="block">${ic('hand')}<div class="pv"><div>${p.blocked_by_me ? 'Разблокировать' : 'Заблокировать'}</div></div></div></div>`;
      if (isMe) html += `<div class="p-card"><div class="p-item" data-a="giftself">${ic('gift')}<div class="pv"><div>Отправить подарок себе</div></div></div></div>`;
      html += `<div id="pGifts"></div><div id="pMedia"></div><div id="pCommon"></div>`;
    } else if (c.type === 'saved') {
      html += `<div class="p-hero">${avaHtml('saved', null, 120)}<div class="pn">Избранное</div><div class="ps">Ваше личное облачное хранилище</div></div><div class="p-card"><div class="p-item" data-a="calendar">${ic('calendar')}<div class="pv"><div>Перейти к дате</div></div></div></div><div id="pMedia"></div>`;
    } else {
      const n = c.members_count || 0;
      const on = (S.members.get(c.id) || []).filter(m => isOnline(m.user_id)).length;
      html += `<div class="p-hero">${avaHtml('chat', c, 120)}<div class="pn">${esc(c.title)}${chatBadges(c)}</div><div class="ps">${membersText(c)}${on && c.type === 'group' && !c.hide_members ? `, ${on} в сети` : ''}</div></div>`;
      html += `<div class="p-actions">${d.preview ? `<button data-a="join">${ic('plus')}${c.type === 'channel' ? 'Подписаться' : 'Вступить'}</button>` : `<button data-a="mute">${ic(isMuted(d) ? 'unmute' : 'mute')}${isMuted(d) ? 'Вкл. звук' : 'Звук'}</button>`}${!d.preview ? `<button data-a="leave">${ic('leave')}Покинуть</button>` : ''}<button data-a="more">${ic('more')}Ещё</button></div>`;
      if (c.verified) html += verNote(c.type === 'channel' ? 'Канал верифицирован MonoGram.' : 'Группа верифицирована MonoGram.');
      if (c.verified_by) html += nexusNote(c.verified_by, c.type === 'channel' ? 'Канал верифицирован %.' : 'Группа верифицирована %.');
      html += `<div class="p-card">`;
      if (c.description) html += `<div class="p-item">${ic('info')}<div class="pv"><div>${renderText(c.description)}</div><small>Описание</small></div></div>`;
      if (c.username) html += `<div class="p-item" data-a="copylink">${ic('link')}<div class="pv"><div>@${esc(c.username)}</div><small>Публичная ссылка</small></div></div>`;
      html += `<div class="p-item" data-a="calendar">${ic('calendar')}<div class="pv"><div>Перейти к дате</div><small>История ${c.type === 'channel' ? 'канала' : 'группы'}</small></div></div>`;
      if (c.ttl_seconds) html += `<div class="p-item">${ic('clockic')}<div class="pv"><div>${ttlText(c.ttl_seconds)}</div><small>Автоудаление</small></div></div>`;
      html += `</div><div id="pMedia"></div>`;
      if (c.type === 'group' || (c.type === 'channel' && d.my_role && d.my_role !== 'member')) html += `<div class="p-card" id="pMembers"></div>`;
    }
    html += '</div>';
    const tmp = document.createElement('div'); tmp.innerHTML = html; emojify(tmp);
    if (fresh) { panel.innerHTML = ''; while (tmp.firstChild) panel.appendChild(tmp.firstChild); }
    else {
      // асинхронные блоки оставляем как есть, чтобы не мигали
      for (const id of ['pMedia', 'pCommon', 'pMembers', 'pChan', 'pGifts']) { const o = $('#' + id, panel), n = tmp.querySelector('#' + id); if (o && n) n.innerHTML = o.innerHTML; }
      morphChildren(panel, tmp);
    }
    if (keepScroll) $('.pbody', panel).scrollTop = sc;
    $('#pClose', panel).onclick = () => this.close();
    const pe = $('#pEdit', panel); if (pe) pe.onclick = () => isMe ? Settings.open('account') : Create.editChat(c.id);
    panel.querySelectorAll('[data-a]').forEach(el => el.onclick = (e) => { e.stopPropagation(); this.action(el.dataset.a, e, { d, p, c }); });
    panel.querySelectorAll('[data-num]').forEach(el => el.onclick = (e) => { e.stopPropagation(); Numbers.sheet(el.dataset.num); });
    panel.querySelectorAll('[data-prem]').forEach(el => el.onclick = (e) => { e.stopPropagation(); Premium.about(el.dataset.prem); });
    panel.querySelectorAll('[data-un]').forEach(el => el.onclick = (e) => { e.stopPropagation(); UsernameSheet.open(p, el.dataset.un); });
    const heroAva = $('.p-hero .ava', panel); if (heroAva) heroAva.onclick = () => { const img = $('img', heroAva); if (img) viewImage(img.src); };
    // async parts
    const chatId = d && d.chat.id;
    if (chatId && !d.preview) this.renderMedia(chatId);
    if (p) this.renderCommon(p.id);
    if (p && !p.is_service && !p.is_bot) this.renderGifts(p.id);
    if (p && p.personal_channel_id && $('#pChan', panel)) this.renderChan(p.personal_channel_id);
    if (c && $('#pMembers', panel)) this.renderMembers(c.id);
  },
  async renderMedia(chatId) {
    let counts = this.fresh('media:' + chatId);
    if (counts === undefined) { counts = await rpc('chat_media_counts', { p_chat: chatId }).catch(() => null); this.cache.set('media:' + chatId, { at: Date.now(), v: counts }); }
    const box = $('#pMedia'); if (!counts || !box) return;
    const rows = [['photo', 'photo', ['фотография', 'фотографии', 'фотографий']], ['video', 'camera', ['видео', 'видео', 'видео']], ['file', 'file', ['файл', 'файла', 'файлов']], ['link', 'link', ['ссылка', 'ссылки', 'ссылок']], ['voice', 'unmute', ['голосовое', 'голосовых', 'голосовых']], ['gif', 'photo', ['GIF', 'GIF', 'GIF']]].filter(r => counts[r[0]]);
    if (!rows.length) return;
    revealHtml(box, `<div class="p-card">${rows.map(([k, icn, f]) => `<div class="p-item" data-k="${k}">${ic(icn)}<div class="pv"><div>${fmtNum(counts[k])} ${plural(counts[k], ...f)}</div></div></div>`).join('')}</div>`);
    box.querySelectorAll('[data-k]').forEach(el => el.onclick = () => this.mediaList(chatId, el.dataset.k));
  },
  async renderChan(cid) {
    let c = this.fresh('chan:' + cid);
    if (c === undefined) { const { data } = await sb.from('chats').select('id,title,username,avatar_path,members_count,hide_members,verified,type').eq('id', cid).maybeSingle(); c = data; this.cache.set('chan:' + cid, { at: Date.now(), v: c }); }
    const box = $('#pChan'); if (!box) return;
    if (!c) { box.animate([{ height: box.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 220, easing: 'ease-out' }).onfinish = () => box.remove(); return; }
    const html = `<div class="chan-card" data-open="${c.id}">${avaHtml('chat', c, 46)}<div><div class="pc-l">Канал</div><b>${esc(c.title)}${chatBadges(c)}</b><small>${c.username ? '@' + esc(c.username) + ' · ' : ''}${membersText(c)}</small></div></div>`;
    if (box._h !== html) { box._h = html; revealHtml(box, html); }
    $('.chan-card', box).onclick = () => { const id = c.id; this.close(); S.dialogs.has(id) ? UI.openChat(id) : UI.openPublic(id); };
  },
  gcount: new Map(),
  async renderGifts(uid) {
    let n = this.gcount.get(uid);
    if (n === undefined) { n = await rpc('profile_gift_count', { p_user: uid }).catch(() => 0); this.gcount.set(uid, n); }
    const box = $('#pGifts'); if (!box || !n) { if (box && box.firstChild && !n) box.innerHTML = ''; return; }
    const html = `<div class="p-card"><div class="p-item" id="pGiftsBtn">${ic('gift')}<div class="pv"><div>${n} ${plural(n, 'подарок', 'подарка', 'подарков')}</div></div></div></div>`;
    if (box._h !== html) { box._h = html; revealHtml(box, html); }
    $('#pGiftsBtn', box).onclick = () => GiftShop.profileList(uid);
  },
  async renderCommon(uid) {
    const box = $('#pCommon'); if (!box) return;
    let data = this.fresh('common:' + uid);
    if (data === undefined) { data = (await sb.rpc('common_groups', { p_user: uid })).data || []; this.cache.set('common:' + uid, { at: Date.now(), v: data }); }
    if (!data || !data.length || !$('#pCommon')) return;
    revealHtml($('#pCommon'), `<div class="p-card"><div class="p-item" id="pCommonBtn">${ic('users')}<div class="pv"><div>${data.length} ${plural(data.length, 'общая группа', 'общие группы', 'общих групп')}</div></div></div></div>`);
    $('#pCommonBtn').onclick = () => {
      const body = h('<div class="pick-list"></div>');
      data.forEach(c => { const el = h(`<div class="row">${avaHtml('chat', c)}<div class="mid"><div class="top"><div class="name"><span>${esc(c.title)}</span></div></div><div class="bot"><div class="sub">${c.members_count} ${plural(c.members_count, 'участник', 'участника', 'участников')}</div></div></div></div>`); el.onclick = () => { m.close(); UI.openChat(c.id); }; body.appendChild(el); });
      const m = modal({ title: 'Общие группы', body });
    };
  },
  async renderMembers(chatId) {
    const mem = S.members.get(chatId) || await loadMembers(chatId); const box = $('#pMembers'); if (!box) return;
    const d = S.dialogs.get(chatId); const admin = d.my_role === 'owner' || d.my_role === 'admin';
    const sorted = [...mem].sort((a, b) => (isOnline(b.user_id) - isOnline(a.user_id)) || ({ owner: 0, admin: 1, member: 2 }[a.role] - { owner: 0, admin: 1, member: 2 }[b.role]));
    let html = `<div class="p-item" style="cursor:default">${ic('users')}<div class="pv"><div style="font-weight:600">${fmtNum(mem.length)} ${plural(mem.length, 'участник', 'участника', 'участников')}</div></div>${admin ? `<button class="ibtn" id="addMem" title="Добавить">${ic('addcontact')}</button>` : ''}</div>`;
    for (const m of sorted.slice(0, 200)) {
      const p = S.profiles.get(m.user_id); if (!p) continue;
      const rank = m.rank || (m.role === 'owner' ? 'владелец' : m.role === 'admin' ? 'админ' : '');
      html += `<div class="p-item p-member" data-uid="${m.user_id}">${avaHtml('user', p, 42)}<div class="pv"><div style="font-weight:600">${esc(profName(p))}</div><small style="${isOnline(p.id) ? 'color:var(--accent)' : ''}">${esc(lastSeenText(p))}</small></div>${rank ? `<span class="badge-rank ${m.role !== 'member' ? 'green' : ''}">${esc(rank)}</span>` : ''}</div>`;
    }
    revealHtml(box, html);
    const ab = $('#addMem', box); if (ab) ab.onclick = () => Create.pickUsers('Добавить участников', async (ids) => { const sk = await rpc('add_members', { p_chat: chatId, p_users: ids }); if (sk.length) toast('Некоторых пользователей нельзя добавить из-за их настроек приватности.'); await loadMembers(chatId); this.refresh(); });
    box.querySelectorAll('[data-uid]').forEach(el => {
      el.onclick = () => Profile.openUser(el.dataset.uid);
      el.oncontextmenu = (e) => {
        const uid = el.dataset.uid; if (uid === S.me) return; const m = mem.find(x => x.user_id === uid);
        const owner = d.my_role === 'owner';
        openMenu(e, [
          { label: 'Написать сообщение', icon: 'chat', action: async () => { const cid = await rpc('get_private_chat', { p_user: uid }); if (!S.dialogs.has(cid)) await refreshDialog(cid); UI.openChat(cid); } },
          owner ? (m.role === 'admin' ? { label: 'Изменить подпись', icon: 'edit', action: () => this.rankDialog(chatId, uid, m.rank) } : { label: 'Назначить администратором', icon: 'shield', action: () => this.rankDialog(chatId, uid, '') }) : null,
          owner && m.role === 'admin' ? { label: 'Снять администратора', icon: 'block', action: () => rpc('set_member_role', { p_chat: chatId, p_user: uid, p_role: 'member', p_rank: '' }).then(() => loadMembers(chatId)).then(() => this.refresh()).catch(er => toast(errText(er))) } : null,
          admin && m.role === 'member' || (owner && m.role === 'admin') ? { label: 'Удалить из группы', icon: 'trash', danger: true, action: () => rpc('remove_member', { p_chat: chatId, p_user: uid }).then(() => loadMembers(chatId)).then(() => this.refresh()).catch(er => toast(errText(er))) } : null,
        ], {});
      };
    });
  },
  rankDialog(chatId, uid, rank) {
    const f = field('Подпись (видна в чате)', rank || '', { max: 16, counter: true });
    const body = h('<div></div>'); body.appendChild(f); body.appendChild(h('<div class="hint">Например: Модератор, CEO. Подпись показывается справа от имени.</div>'));
    modal({ title: 'Администратор', body, buttons: [{ label: 'Отмена' }, { label: 'Сохранить', action: async () => { await rpc('set_member_role', { p_chat: chatId, p_user: uid, p_role: 'admin', p_rank: f.input.value.trim() }); await loadMembers(chatId); this.refresh(); if (S.active === chatId) UI.renderHistoryKeep($('#history').scrollHeight, $('#history').scrollTop); } }] });
  },
  async mediaList(chatId, kind) {
    const rows = await rpc('search_messages', { p_q: '', p_chat: chatId, p_filter: kind, p_limit: 100 }).catch(() => []);
    const body = h('<div></div>');
    if (kind === 'photo') {
      const g = h('<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px"></div>'); body.appendChild(g);
      for (const m of rows) {
        const cell = h('<div style="aspect-ratio:1;background:var(--bg2);cursor:pointer;overflow:hidden;display:grid;place-items:center"></div>'); g.appendChild(cell);
        cell.onclick = () => { mdl.close(); UI.openChat(chatId, false, m.seq); };
        if (m.kind === 'svg') svgBlobUrl(m).then(u => u && (cell.innerHTML = `<img src="${u}" style="max-width:90%;max-height:90%">`)).catch(() => { });
        else mediaUrl(m.media.path).then(u => cell.innerHTML = `<img src="${esc(u)}" style="width:100%;height:100%;object-fit:cover">`).catch(() => { });
      }
    } else {
      for (const m of rows) {
        const el = h(`<div class="opt">${ic(kind === 'link' ? 'link' : 'file')}<div class="od">${kind === 'link' ? renderText(m.text, m.entities) : esc((m.media && m.media.name) || 'Файл')}<small>${listTime(m.created_at)}${m.media && m.media.size ? ' · ' + fmtSize(m.media.size) : ''}</small></div></div>`);
        el.onclick = (e) => { if (e.target.closest('a')) return; mdl.close(); if (kind === 'file' || kind === 'video' || kind === 'voice' || kind === 'gif') downloadFile(m); else UI.openChat(chatId, false, m.seq); };
        body.appendChild(el);
      }
    }
    if (!rows.length) body.appendChild(h('<div class="hint">Пусто.</div>'));
    const mdl = modal({ title: { photo: 'Фото', video: 'Видео', file: 'Файлы', link: 'Ссылки', voice: 'Голосовые', gif: 'GIF' }[kind], body, wide: true });
  },
  async action(a, e, { d, p, c }) {
    if (a === 'chat' && this.floating) this.close(true);
    if (a === 'chat') { if (!d) { const cid = await rpc('get_private_chat', { p_user: p.id }); await refreshDialog(cid); UI.openChat(cid); } else UI.openChat(d.chat.id); }
    if (a === 'mute') { if (!d) return toast('Сначала откройте чат.'); await Actions.mute(d.chat.id, isMuted(d) ? null : -1); this.refresh(); }
    if (a === 'leave') Actions.leave(c.id);
    if (a === 'join') { await rpc('join_chat', { p_chat: c.id }).catch(er => toast(errText(er))); delete d.preview; await refreshDialog(c.id); UI.afterJoin(c.id); }
    if (a === 'copyuser') { copyText('@' + p.username); toast('Имя пользователя скопировано.'); }
    if (a === 'copyid') { copyText(String(p.public_id)); toast('ID скопирован.'); return; }
    if (a === 'copyphone') { copyText(p.phone); toast('Номер скопирован.'); return; }
    if (a === 'copylink') { copyText('@' + c.username); toast('Ссылка скопирована.'); }
    if (a === 'giftself') { GiftShop.open(S.me); return; }
    if (a === 'calendar') Calendar.open((d || {}).chat.id);
    if (a === 'addcontact' || a === 'editcontact') this.contactDialog(p);
    if (a === 'block') {
      if (!p.blocked_by_me && !(await confirmBox(`Заблокировать ${profName(p)}? Этот пользователь не сможет писать вам и видеть время вашего последнего визита и фото.`, 'Заблокировать', { danger: true, title: 'Заблокировать' }))) return;
      await rpc('block_user', { p_user: p.id, p_block: !p.blocked_by_me }); await loadProfiles([p.id], true); this.refresh(); Composer.renderBottom();
      toast(p.blocked_by_me ? 'Пользователь разблокирован.' : 'Пользователь заблокирован.');
    }
    if (a === 'more') {
      const items = p ? [
        d ? { label: 'Автоудаление', icon: 'clockic', sub: [[0, 'Выключить'], [86400, '1 день'], [604800, '1 неделя'], [2592000, '1 месяц']].map(([v, l]) => ({ label: l, checked: (d.chat.ttl_seconds || 0) === v, action: () => rpc('update_chat', { p_chat: d.chat.id, p_patch: { ttl_seconds: v } }).then(() => { d.chat.ttl_seconds = v || null; }).catch(er => toast(errText(er))) })) } : null,
        !p.is_service && !p.is_bot ? { label: 'Отправить подарок', icon: 'gift', action: () => GiftShop.open(p.id) } : null,
        !p.is_service && !p.is_bot ? { label: 'Подарить звёзды', icon: 'star', action: () => Stars.gift(p.id) } : null,
        S.profile && S.profile.is_verifier && !p.is_service && !p.is_bot && p.id !== S.me ? { label: 'Предложить верификацию', icon: 'shield', action: () => Verify.offer(p.id) } : null,
        S.profile && S.profile.is_verifier && p.verified_by === S.me ? { label: 'Снять верификацию', icon: 'shield', danger: true, action: () => Verify.revoke(p.id) } : null,
        p.username ? { label: 'Поделиться контактом', icon: 'forward', action: () => { copyText('@' + p.username); toast('Имя пользователя скопировано.'); } } : null,
        { label: p.is_contact ? 'Изменить контакт' : 'Добавить в контакты', icon: 'edit', action: () => this.contactDialog(p) },
        d ? { label: 'Очистить историю', icon: 'broom', action: () => Actions.clearHistory(d.chat.id) } : null,
        p.is_contact ? { label: 'Удалить контакт', icon: 'trash', danger: true, action: async () => { await sb.from('contacts').delete().eq('owner_id', S.me).eq('contact_id', p.id); await loadProfiles([p.id], true); this.refresh(); List.schedule(); } } : null,
      ] : [
        c.username ? { label: 'Скопировать ссылку', icon: 'link', action: () => { copyText('@' + c.username); toast('Ссылка скопирована.'); } } : null,
        d.my_role && d.my_role !== 'member' ? { label: 'Управление', icon: 'settings', action: () => Create.editChat(c.id) } : null,
        !d.preview && c.type === 'group' ? { label: 'Очистить историю', icon: 'broom', action: () => Actions.clearHistory(c.id) } : null,
        d.my_role === 'owner' ? { label: c.type === 'channel' ? 'Удалить канал' : 'Удалить группу', icon: 'trash', danger: true, action: async () => { if (await confirmBox(`Удалить «${c.title}» для всех? Это действие нельзя отменить.`, 'Удалить', { danger: true })) { await rpc('delete_chat', { p_chat: c.id }).catch(er => toast(errText(er))); S.dialogs.delete(c.id); UI.closeChat(); List.schedule(); } } } : null,
      ];
      openMenu(e, items, { anchor: e.currentTarget });
    }
  },
  contactDialog(p) {
    const body = h(`<div><div style="display:flex;align-items:center;gap:14px;margin:4px 0 6px">${avaHtml('user', p, 64)}<div><b style="font-size:16px">${esc(profName(p))}</b><div class="hint" style="margin:2px 0 0">${esc(lastSeenText(p))}</div></div></div></div>`);
    const f1 = field('Имя', p.contact_first_name || p.first_name, { max: 64 }), f2 = field('Фамилия', p.contact_last_name ?? p.last_name, { max: 64 }), f3 = field('Заметка', p.contact_note || '', { max: 128, counter: true });
    body.append(f1, f2, f3, h('<div class="hint">Заметку и имя контакта видите только Вы.</div>'));
    modal({ title: p.is_contact ? 'Изменить контакт' : 'Новый контакт', body, buttons: [{ label: 'Отмена' }, { label: 'Готово', action: async () => {
      const row = { owner_id: S.me, contact_id: p.id, first_name: f1.input.value.trim(), last_name: f2.input.value.trim(), note: f3.input.value.trim() };
      const { error } = await sb.from('contacts').upsert(row, { onConflict: 'owner_id,contact_id' }); if (error) throw error;
      await loadProfiles([p.id], true); this.refresh(); List.schedule(); if (S.active) UI.renderHeader();
    } }] });
  },
};

/* ---------- jump-to-date calendar ---------- */
const Calendar = {
  async open(chatId) {
    if (!chatId) return;
    const now = new Date(); let y = now.getFullYear(), mo = now.getMonth(); let selecting = false; const picked = new Set();
    const body = h('<div></div>');
    const mdl = modal({ title: '', body, buttons: [{ label: 'Выбрать дни', id: 'calSel', action: () => { if (!selecting) { selecting = true; draw(); return false; } return this.deleteDays(chatId, [...picked]).then(ok => ok); } }, { label: 'Закрыть' }] });
    const draw = async () => {
      mdl.setTitle(`${MONTHS[mo]} ${y} г.`);
      const sel = $('#calSel'); if (sel) { sel.textContent = selecting ? (picked.size ? `Удалить (${picked.size})` : 'Удалить') : 'Выбрать дни'; sel.classList.toggle('danger', selecting); }
      const first = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate(), off = (first.getDay() + 6) % 7;
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const from = `${y}-${pad(mo + 1)}-01`, to = `${y}-${pad(mo + 1)}-${pad(days)}`;
      body.innerHTML = `<div style="display:flex;justify-content:flex-end;gap:4px;margin:-6px 0 6px"><button class="ibtn" id="calPrev"><span style="display:grid;transform:rotate(90deg)">${ic('down')}</span></button><button class="ibtn" id="calNext"><span style="display:grid;transform:rotate(-90deg)">${ic('down')}</span></button></div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:13px;color:var(--text2);font-weight:600;margin-bottom:4px">${['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'].map(x => `<div>${x}</div>`).join('')}</div>
        <div id="calGrid" style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px"></div>`;
      $('#calPrev', body).onclick = () => { mo--; if (mo < 0) { mo = 11; y--; } draw(); };
      $('#calNext', body).onclick = () => { mo++; if (mo > 11) { mo = 0; y++; } draw(); };
      const grid = $('#calGrid', body);
      for (let i = 0; i < off; i++) grid.appendChild(h('<div></div>'));
      const rows = await rpc('history_calendar', { p_chat: chatId, p_from: from, p_to: to, p_tz: tz }).catch(() => []);
      const byDay = new Map(rows.map(r => [r.day, r]));
      for (let dd = 1; dd <= days; dd++) {
        const key = `${y}-${pad(mo + 1)}-${pad(dd)}`; const r = byDay.get(key);
        const cell = h(`<button style="aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font-weight:600;font-size:14px;position:relative;overflow:hidden;${r ? '' : 'color:var(--text3);cursor:default'}">${dd}</button>`);
        if (r) {
          if (r.media && r.media.path) { const m = { media: r.media, id: key }; (r.media.mime === 'image/svg+xml' ? svgBlobUrl(m) : mediaUrl(r.media.path)).then(u => { if (u) { cell.style.backgroundImage = `linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,.3)),url("${u}")`; cell.style.backgroundSize = 'cover'; cell.style.color = '#fff'; } }).catch(() => { }); }
          else cell.style.background = 'rgba(var(--accent-rgb),.12)';
          if (picked.has(key)) cell.style.boxShadow = 'inset 0 0 0 3px var(--accent)';
          cell.onclick = () => {
            if (selecting) { if (picked.has(key)) picked.delete(key); else picked.add(key); draw(); return; }
            mdl.close(); if (S.active !== chatId) UI.openChat(chatId, false, +r.first_seq); else UI.jumpToSeq(+r.first_seq);
          };
        }
        grid.appendChild(cell);
      }
    };
    draw();
  },
  async deleteDays(chatId, days) {
    if (!days.length) return false;
    const d = S.dialogs.get(chatId);
    const r = await confirmBox(`Удалить все сообщения за ${days.length} ${plural(days.length, 'день', 'дня', 'дней')}?`, 'Удалить', { danger: true, check: d.chat.type === 'private' ? 'Также удалить для собеседника' : null });
    if (!(r === true || (r && r.ok))) return false;
    await rpc('delete_days', { p_chat: chatId, p_days: days, p_for_all: !!(r && r.checked), p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }).catch(e => toast(errText(e)));
    S.chats.delete(chatId); await refreshDialog(chatId); if (S.active === chatId) UI.openChat(chatId, true);
    return true;
  },
};

/* ---------- имена пользователя (до 20) ---------- */
function allUsernames(p) {
  if (!p || !p.username) return [];
  const extra = Array.isArray(p.usernames) ? p.usernames : [];
  return [{ u: p.username, at: p.username_at ? new Date(p.username_at).getTime() : null, primary: true }].concat(extra.map(x => ({ u: x.u, at: x.at, primary: false })));
}
function unameItemHtml(p) {
  const all = allUsernames(p), extra = all.slice(1);
  const also = extra.length ? `<div class="un-also">а также ${extra.map(x => `<a class="un-link" data-un="${esc(x.u)}">@${esc(x.u)}</a>`).join(', ')}</div>` : '';
  return `<div class="p-item un-item" data-un="${esc(p.username)}">${ic('at')}<div class="pv"><div>@${esc(p.username)}</div>${also}<small>Имя пользователя</small></div><button class="ibtn un-qr" data-a="copyuser" title="Копировать">${ic('copy')}</button></div>`;
}
const UsernameSheet = {
  open(p, uname) {
    const all = allUsernames(p); const it = all.find(x => x.u.toLowerCase() === String(uname).toLowerCase()) || { u: uname };
    const mine = p.id === S.me;
    const body = h(`<div class="un-sheet">
      <div class="un-badge">${ic('at')}</div>
      <div class="un-title"><b>@${esc(it.u)}</b> — ${it.primary ? 'основное' : 'дополнительное'} имя пользователя, принадлежащее</div>
      <div class="un-owner">${avaHtml('user', p, 26)}<span>${esc(profName(p))}</span></div>
      <div class="un-when">${it.at ? `Это имя занято в MonoGram ${esc(fullDate(it.at))}.` : 'Это имя занято в MonoGram.'}</div>
      <div class="un-num">${all.length > 1 ? `${it.primary ? 'Основное' : `${all.indexOf(it) + 1}-е`} из ${all.length} имён этого профиля` : ''}</div>
      <button class="bigbtn un-main">${mine ? 'Управлять именами' : 'Написать сообщение'}</button>
      <button class="un-copy">Копировать имя</button>
    </div>`);
    const m = modal({ body, noHeader: true });
    m.el.classList.add('un-modal');
    $('.un-owner', body).onclick = () => { m.close(); Profile.openUser(p.id); };
    $('.un-copy', body).onclick = () => { copyText('@' + it.u); toast('Имя пользователя скопировано.'); m.close(); };
    $('.un-main', body).onclick = async () => {
      m.close();
      if (mine) return Usernames.open();
      try { const cid = await rpc('get_private_chat', { p_user: p.id }); await refreshDialog(cid); UI.openChat(cid); } catch (e) { toast(errText(e)); }
    };
  },
};

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && Profile.floating && !modalStack.length && !$('.menu:not(.out)')) Profile.close(); });
