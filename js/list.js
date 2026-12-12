"use strict";
/* ================= left column: chat list, archive, search, drawer ================= */
const List = {
  rows: new Map(), scheduled: false,
  init() {
    const mb = $('#menuBtn');
    mb.innerHTML = `<span class="mb-ic mb-menu">${ic('menu')}</span><span class="mb-ic mb-back">${ic('back')}</span>`;
    mb.onclick = () => { if (List.inSearch()) { List.clearSearch(); $('#searchInput').blur(); } else List.openDrawer(); };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && List.inSearch() && document.activeElement !== $('#searchInput') && !document.querySelector('.modal-back:not(.out), .menu:not(.out)')) List.clearSearch(); });
    const inp = $('#searchInput');
    inp.addEventListener('input', debounce(() => { S.search = inp.value.trim(); $('#searchClear').classList.toggle('hidden', !inp.value); List.render(); }, 180));
    inp.addEventListener('focus', () => { List.searchFocus = true; List.render(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Escape') { List.clearSearch(); inp.blur(); } if (e.key === 'Enter') { const f = $('#leftBody .row'); f && f.click(); } });
    $('#searchClear').onclick = () => List.clearSearch();
  },
  pinDrag(e, el, chatId) {
    const d0 = S.dialogs.get(chatId);
    if (e.button !== 0 || S.search || Folders.active || !(d0 && d0.prefs && d0.prefs.pinned_at)) return;
    const body = $('#leftBody'); const archived = !!S.archiveView;
    const rows = this.sorted(archived).filter(d => d.prefs && d.prefs.pinned_at).map(d => this.rows.get(d.chat.id)).filter(Boolean);
    if (rows.length < 2) return;
    const startY = e.clientY; let active = false, idx = rows.indexOf(el), target = idx, hgt = el.offsetHeight;
    const tops = rows.map(r => r.offsetTop);
    const move = (ev) => {
      const dy = ev.clientY - startY;
      if (!active) { if (Math.abs(dy) < 6) return; active = true; List._dragged = true; el.classList.add('dragging'); rows.forEach(r => r !== el && (r.style.transition = 'transform .2s cubic-bezier(.2,.8,.2,1)')); try { el.setPointerCapture(e.pointerId); } catch (x) { } }
      ev.preventDefault();
      const minDy = tops[0] - tops[idx], maxDy = tops[rows.length - 1] - tops[idx];
      const cdy = Math.max(minDy - 8, Math.min(maxDy + 8, dy));
      el.style.transform = `translateY(${cdy}px)`;
      target = Math.max(0, Math.min(rows.length - 1, idx + Math.round(cdy / hgt)));
      rows.forEach((r, i) => { if (r === el) return; let sh = 0; if (idx < target && i > idx && i <= target) sh = -hgt; if (idx > target && i < idx && i >= target) sh = hgt; r.style.transform = sh ? `translateY(${sh}px)` : ''; });
    };
    const up = async () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (!active) return;
      el.style.transition = 'transform .2s cubic-bezier(.2,.8,.2,1)'; el.style.transform = `translateY(${tops[target] - tops[idx]}px)`;
      await new Promise(r => setTimeout(r, 200));
      rows.forEach(r => { r.style.transition = 'none'; r.style.transform = ''; }); el.classList.remove('dragging');
      requestAnimationFrame(() => rows.forEach(r => r.style.transition = ''));
      setTimeout(() => List._dragged = false, 50);
      if (target === idx) return;
      const ids = rows.map(r => r.dataset.id); ids.splice(target, 0, ids.splice(idx, 1)[0]);
      const base = Date.now(); const patches = [];
      ids.forEach((id, i) => { const dd = S.dialogs.get(id); const t = new Date(base - i * 1000).toISOString(); dd.prefs = { ...dd.prefs, pinned_at: t }; patches.push([id, t]); });
      List.render();
      for (const [id, t] of patches) sb.from('chat_prefs').update({ pinned_at: t }).eq('user_id', S.me).eq('chat_id', id).then(({ error }) => error && toast(errText(error)));
    };
    window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  },
  inSearch() { return !!(S.search || List.searchFocus); },
  syncMenuBtn() { const mb = $('#menuBtn'); if (mb) mb.classList.toggle('is-back', List.inSearch()); },
  clearSearch() { const inp = $('#searchInput'); inp.value = ''; S.search = ''; List.searchFocus = false; $('#searchClear').classList.add('hidden'); List.render(); },
  sorted(archived) {
    return [...S.dialogs.values()].filter(d => !!(d.prefs && d.prefs.archived) === archived && !(d.prefs && d.prefs.hidden) && !dlgUnused(d))
      .sort((a, b) => {
        const pa = a.prefs && a.prefs.pinned_at, pb = b.prefs && b.prefs.pinned_at;
        if (pa && !pb) return -1; if (pb && !pa) return 1; if (pa && pb) return pb.localeCompare(pa);
        const ta = (S.outboxTime && S.outboxTime[a.chat.id]) || a.chat.last_message_at || a.chat.created_at || '';
        const tb = (S.outboxTime && S.outboxTime[b.chat.id]) || b.chat.last_message_at || b.chat.created_at || '';
        return tb.localeCompare(ta);
      });
  },
  lastMsg(d) {
    const s = S.chats.get(d.chat.id);
    if (s && s.list.length) { for (let i = s.list.length - 1; i >= 0; i--) if (!s.list[i].deleted) return s.list[i]; }
    return d.last_message;
  },
  rowHtml(d) {
    const c = d.chat, lm = this.lastMsg(d), muted = isMuted(d), p = d.prefs || {};
    const typing = typingUsers(c.id);
    let sub = '';
    if (typing.length) {
      const who = c.type === 'private' ? '' : esc(profName(S.profiles.get(typing[0]), true)) + ' ';
      sub = `<span class="typing"><span class="wave"><i></i><i></i><i></i></span>${who}печатает</span>`;
    } else if (p.draft && p.draft.text && S.active !== c.id) {
      sub = `<span class="draft">Черновик:</span> ${esc(plainPreview(p.draft.text))}`;
    } else if (lm) {
      const grp = c.type === 'group' && lm.kind !== 'service' && lm.sender_id;
      const who = grp ? `<span class="who">${esc(lm.sender_id === S.me ? 'Вы' : profName(S.profiles.get(lm.sender_id), true))}: </span>` : '';
      const body = lm.kind === 'service' ? serviceText(lm) : msgPreviewText(lm);
      sub = who + (lm.kind !== 'text' && lm.kind !== 'service' && !lm.text ? `<span class="mk">${esc(body)}</span>` : esc(body));
    } else if (c.type === 'saved') sub = 'Сохраняйте здесь сообщения';
    let tick = '';
    if (lm && lm.sender_id === S.me && lm.kind !== 'service' && c.type !== 'saved' && c.type !== 'channel' && !typing.length) {
      tick = TICK_SVG(lm.pending ? 'pending' : (lm.seq <= (d.others_read_seq || 0) ? 'sent read' : 'sent'));
    }
    const time = lm ? listTime(lm.created_at) : '';
    const unread = d.unread_count || 0;
    let right = '';
    if (d.unread_mentions) right += `<div class="badge mention">@</div>`;
    if (unread || p.marked_unread) right += `<div class="badge ${muted ? 'muted' : ''}">${unread ? fmtNum(unread) : ''}</div>`;
    else if (Folders.cur() ? Folders.isPinned(Folders.cur(), c.id) : p.pinned_at) right += ic('pin', 'pin-ic');
    const typeIc = c.type === 'group' ? ic('users') : c.type === 'channel' ? ic('megaphone') : '';
    const peer = c.type === 'private' ? S.profiles.get(d.peer_id) : null;
    return `${dlgAva(d)}${peer ? `<div class="online-dot ${isOnline(peer.id) ? 'on' : ''}"></div>` : ''}<div class="mid"><div class="top"><div class="name">${typeIc}<span>${esc(dlgTitle(d))}</span>${dlgBadges(d)}${muted ? ic('belloff') : ''}${Folders.tagsFor(d)}</div><div class="time">${tick}${time}</div></div><div class="bot"><div class="sub">${sub}</div>${right}</div></div>`;
  },
  schedule() { if (this.scheduled) return; this.scheduled = true; requestAnimationFrame(() => { this.scheduled = false; this.render(); UI.updateTitle(); }); },
  render() {
    const body = $('#leftBody');
    this.syncMenuBtn();
    if (S.search || this.searchFocus) return this.renderSearch(body);
    Folders.renderTabs();
    const fcur = Folders.cur();
    const mode = fcur ? 'f:' + fcur.id : (S.archiveView ? 'archive' : 'list');
    if (body.dataset.mode !== mode) { body.innerHTML = ''; this.rows.clear(); body.dataset.mode = mode; }
    const list = fcur ? Folders.chats(fcur) : this.sorted(S.archiveView);
    const wanted = [];
    if (S.archiveView) {
      let head = $('.archive-head', body);
      if (!head) { head = h(`<div class="archive-head"><button class="ibtn">${ic('back')}</button><span>Архив</span></div>`); $('button', head).onclick = () => { S.archiveView = false; List.render(); }; }
      wanted.push(head);
    } else if (!fcur) {
      const arch = this.sorted(true);
      if (arch.length) {
        let ar = this.rows.get('__archive');
        if (!ar) { ar = h('<div class="row" data-id="__archive"></div>'); ar.onclick = () => { S.archiveView = true; List.render(); }; ar.oncontextmenu = (e) => e.preventDefault(); this.rows.set('__archive', ar); }
        const unread = arch.reduce((a, d) => a + (d.unread_count || 0), 0);
        const html = `${avaHtml('archive')}<div class="mid"><div class="top"><div class="name"><span>Архив</span></div></div><div class="bot"><div class="sub">${esc(arch.slice(0, 6).map(dlgTitle).join(', '))}</div>${unread ? `<div class="badge muted">${unread}</div>` : ''}</div></div>`;
        if (ar._html !== html) { morphHtml(ar, html); ar._html = html; }
        wanted.push(ar);
      }
    }
    for (const d of list) {
      let el = this.rows.get(d.chat.id), isNew = false;
      if (!el) {
        el = h(`<div class="row" data-id="${d.chat.id}"></div>`); isNew = true;
        el.onclick = () => { if (List._dragged) return; UI.openChat(d.chat.id); };
        el.addEventListener('pointerdown', (e) => List.pinDrag(e, el, d.chat.id));
        el.oncontextmenu = (e) => List.chatMenu(e, d.chat.id);
        el.onauxclick = (e) => { if (e.button === 1) window.open(location.pathname + '#chat=' + d.chat.id); };
        this.rows.set(d.chat.id, el);
      }
      const html = this.rowHtml(d);
      if (el._html !== html) { morphHtml(el, html); el._html = html; }
      el.classList.toggle('active', S.active === d.chat.id);
      if (isNew && this._rendered) el.classList.add('row-enter');
      wanted.push(el);
    }
    // remove stale rows, then order
    const keep = new Set(wanted);
    for (const [k, el] of this.rows) if (!keep.has(el)) { el.remove(); this.rows.delete(k); }
    [...body.children].forEach(ch => { if (!keep.has(ch)) ch.remove(); });
    wanted.forEach((el, i) => { if (body.children[i] !== el) body.insertBefore(el, body.children[i] || null); });
    if (!list.length && !S.archiveView) {
      if (!$('.list-empty', body)) body.appendChild(h('<div class="list-empty hint" style="text-align:center;padding:40px 30px">Здесь пока пусто. Найдите человека по @username в поиске выше или создайте группу в меню.</div>'));
    } else { const le = $('.list-empty', body); le && le.remove(); }
    if (S.archiveView && !list.length) { S.archiveView = false; this.render(); }
    this._rendered = true;
  },
  async renderSearch(body) {
    body.dataset.mode = 'search'; this.rows.clear();
    const q = S.search.toLowerCase(), token = (this._tok = (this._tok || 0) + 1);
    if (!q) {
      body.innerHTML = '';
      const { data: rec } = await sb.from('recent_searches').select('*').order('searched_at', { ascending: false }).limit(20);
      if (token !== this._tok) return;
      const top = await rpc('top_peers', { p_limit: 8 }).catch(() => []);
      if (token !== this._tok) return;
      await loadProfiles((rec || []).map(r => r.peer_id).concat(top.map(t => t.peer_id)));
      if (top.length && setting('suggest_frequent')) {
        body.appendChild(h('<div class="list-title"><span>Частые контакты</span></div>'));
        const wrap = h('<div style="display:flex;gap:4px;overflow-x:auto;padding:4px 10px 8px"></div>');
        for (const t of top) {
          const p = S.profiles.get(t.peer_id); if (!p) continue;
          const b = h(`<button style="width:72px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px 0;border-radius:10px;font-size:12.5px">${avaHtml('user', p, 54)}<span style="max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(profName(p, true))}</span></button>`);
          b.onclick = () => { List.clearSearch(); UI.openChat(t.chat_id); }; wrap.appendChild(b);
        }
        body.appendChild(wrap);
      }
      if (rec && rec.length) {
        const t = h('<div class="list-title"><span>Недавние</span><button>Очистить</button></div>');
        $('button', t).onclick = async () => { await sb.from('recent_searches').delete().eq('owner_id', S.me); List.render(); };
        body.appendChild(t);
        for (const r of rec) {
          if (r.peer_id) { const p = S.profiles.get(r.peer_id); if (p) body.appendChild(this.peerRow(p)); }
          else { const d = S.dialogs.get(r.chat_id); if (d) body.appendChild(this.dlgRow(d)); }
        }
      }
      if (!body.children.length) body.appendChild(h('<div class="hint" style="text-align:center;padding:40px 24px">Ищите людей по имени или @username, а также публичные группы и каналы.</div>'));
      emojify(body); return;
    }
    const local = [...S.dialogs.values()].filter(d => dlgTitle(d).toLowerCase().includes(q) || (d.chat.username || '').toLowerCase().includes(q.replace('@', '')) || (d.chat.type === 'private' && allUsernames(S.profiles.get(d.peer_id)).some(x => x.u.toLowerCase().includes(q.replace('@', '')))));
    body.innerHTML = '';
    if (local.length) { body.appendChild(h('<div class="list-title"><span>Чаты и контакты</span></div>')); local.slice(0, 20).forEach(d => body.appendChild(this.dlgRow(d, true))); }
    const gl = await rpc('search_global', { p_q: S.search }).catch(() => []);
    if (/^\d{6,10}$/.test(S.search.trim())) { const uid = await rpc('resolve_public_id', { p_id: +S.search.trim() }).catch(() => null); if (uid && !gl.some(x => x.id === uid)) gl.unshift({ kind: 'user', id: uid }); }
    if (token !== this._tok) return;
    const known = new Set(local.map(d => d.chat.type === 'private' ? d.peer_id : d.chat.id));
    const glf = gl.filter(r => !known.has(r.id));
    if (glf.length) {
      body.appendChild(h('<div class="list-title"><span>Глобальный поиск</span></div>'));
      await loadProfiles(glf.filter(r => r.kind === 'user').map(r => r.id));
      for (const r of glf) {
        if (r.kind === 'user') body.appendChild(this.peerRow(S.profiles.get(r.id) || { id: r.id, first_name: r.title }, true));
        else {
          const el = h(`<div class="row">${avaHtml('chat', { id: r.id, title: r.title, avatar_path: r.avatar_path })}<div class="mid"><div class="top"><div class="name">${r.kind === 'channel' ? ic('megaphone') : ic('users')}<span>${esc(r.title)}</span></div></div><div class="bot"><div class="sub">@${esc(r.username || '')}, ${fmtNum(+r.subtitle || 0)} ${r.kind === 'channel' ? plural(+r.subtitle, 'подписчик', 'подписчика', 'подписчиков') : plural(+r.subtitle, 'участник', 'участника', 'участников')}</div></div></div></div>`);
          el.onclick = () => { saveRecent({ chat_id: r.id }); List.clearSearch(); UI.openPublic(r.id); };
          body.appendChild(el);
        }
      }
    }
    if (S.search.length >= 2) {
      const msgs = await rpc('search_messages', { p_q: S.search, p_limit: 30 }).catch(() => []);
      if (token !== this._tok) return;
      if (msgs.length) {
        body.appendChild(h(`<div class="list-title"><span>Сообщения</span><span>${msgs.length}</span></div>`));
        await loadProfiles(msgs.map(m => m.sender_id));
        for (const m of msgs) {
          const d = S.dialogs.get(m.chat_id); if (!d) continue;
          const el = h(`<div class="row">${dlgAva(d)}<div class="mid"><div class="top"><div class="name"><span>${esc(dlgTitle(d))}</span></div><div class="time">${listTime(m.created_at)}</div></div><div class="bot"><div class="sub">${esc(msgPreviewText(m, d.chat.type === 'group'))}</div></div></div></div>`);
          el.onclick = () => UI.openChat(m.chat_id, false, m.seq);
          body.appendChild(el);
        }
      }
    }
    if (!body.children.length) body.appendChild(h('<div class="hint" style="text-align:center;padding:40px 24px">Ничего не найдено.</div>'));
    emojify(body);
  },
  dlgRow(d, save) {
    const el = h(`<div class="row">${dlgAva(d)}<div class="mid"><div class="top"><div class="name"><span>${esc(dlgTitle(d))}</span>${dlgBadges(d)}</div></div><div class="bot"><div class="sub">${d.chat.type === 'private' ? esc(lastSeenText(S.profiles.get(d.peer_id))) : d.chat.type === 'saved' ? '' : membersText(d.chat)}</div></div></div></div>`);
    el.onclick = () => { if (save && d.chat.type !== 'saved') saveRecent(d.chat.type === 'private' ? { peer_id: d.peer_id } : { chat_id: d.chat.id }); List.clearSearch(); UI.openChat(d.chat.id); };
    return el;
  },
  peerRow(p, save) {
    const el = h(`<div class="row">${avaHtml('user', p)}<div class="mid"><div class="top"><div class="name"><span>${esc(profName(p))}</span>${badges(p)}</div></div><div class="bot"><div class="sub">${p.username ? '@' + esc(p.username) : esc(lastSeenText(p))}</div></div></div></div>`);
    el.onclick = async () => { if (save !== false) saveRecent({ peer_id: p.id }); List.clearSearch(); const cid = await rpc('get_private_chat', { p_user: p.id }); if (!S.dialogs.has(cid)) await refreshDialog(cid); UI.openChat(cid); };
    return el;
  },
  chatMenu(e, chatId) {
    const d = S.dialogs.get(chatId); if (!d) return;
    const p = d.prefs || {}, c = d.chat, muted = isMuted(d), unread = (d.unread_count || 0) > 0 || p.marked_unread;
    const items = [
      { label: 'Открыть в новой вкладке', icon: 'panel', action: () => window.open(location.pathname + '#chat=' + chatId) },
      c.type !== 'saved' ? (p.archived ? { label: 'Вернуть из архива', icon: 'unarchive', action: () => Actions.archive(chatId, false) } : { label: 'Архивировать', icon: 'archive', action: () => Actions.archive(chatId, true) }) : null,
      ...(() => { const fc = Folders.cur(); if (fc && Folders.match(fc, d)) { const pn = Folders.isPinned(fc, chatId); return [{ label: pn ? 'Открепить' : 'Закрепить', icon: pn ? 'unpin' : 'pin', action: () => Folders.pinInFolder(fc, chatId, !pn) }]; } return [p.pinned_at ? { label: 'Открепить', icon: 'unpin', action: () => Actions.pinChat(chatId, false) } : { label: 'Закрепить', icon: 'pin', action: () => Actions.pinChat(chatId, true) }]; })(),
      c.type !== 'saved' ? (muted ? { label: 'Включить уведомления', icon: 'unmute', action: () => Actions.mute(chatId, null) } : {
        label: 'Выключить уведомления', icon: 'mute', sub: [
          { label: 'Выключить на 1 час', icon: 'clockic', action: () => Actions.mute(chatId, 3600) },
          { label: 'Выключить на 8 часов', icon: 'clockic', action: () => Actions.mute(chatId, 8 * 3600) },
          { label: 'Выключить на 2 дня', icon: 'clockic', action: () => Actions.mute(chatId, 2 * 86400) },
          { label: 'Выключить уведомления', icon: 'belloff', danger: true, action: () => Actions.mute(chatId, -1) },
        ]
      }) : null,
      unread ? { label: 'Пометить как прочитанное', icon: 'read', action: () => Actions.markRead(chatId) } : { label: 'Пометить как непрочитанное', icon: 'unread', action: () => Actions.markUnread(chatId) },
      ...Folders.menuItems(chatId),
      '-',
      c.type !== 'channel' ? { label: 'Очистить историю', icon: 'broom', action: () => Actions.clearHistory(chatId) } : null,
      c.type === 'private' || c.type === 'saved' ? { label: 'Удалить чат', icon: 'trash', danger: true, action: () => Actions.deleteChat(chatId) }
        : { label: c.type === 'channel' ? 'Покинуть канал' : 'Покинуть группу', icon: 'leave', danger: true, action: () => Actions.leave(chatId) },
    ];
    openMenu(e, items);
  },
  openDrawer() {
    const me = S.profile;
    const back = h('<div class="drawer-back"></div>');
    const dark = document.documentElement.classList.contains('dark');
    const dr = h(`<div class="drawer"><div class="dh">${avaHtml('user', me, 52)}<div><b>${esc(profName(me))}</b><br><span>${me.username ? '@' + esc(me.username) : ''}</span></div></div>
      <div style="padding:6px 0;overflow-y:auto">
        ${Accs.allowed() || ACC_SLOT !== '0' ? Accs.list().filter(a => a.slot !== ACC_SLOT).map(a => `<button class="di acc" data-slot="${a.slot}">${avaHtml('user', { id: a.id, first_name: a.name, name_color: a.color, avatar_path: a.avatar }, 26)}${esc(a.name)}</button>`).join('') + (Accs.allowed() && Accs.list().length < 2 ? `<button class="di" data-a="addacc">${ic('plus')}Добавить аккаунт</button>` : '') + '<div class="dsep"></div>' : ''}
        <button class="di" data-a="profile">${ic('user')}Мой профиль</button>
        <button class="di" data-a="group">${ic('users')}Создать группу</button>
        <button class="di" data-a="channel">${ic('megaphone')}Создать канал</button>
        <button class="di" data-a="contacts">${ic('contacts')}Контакты</button>
        <button class="di" data-a="saved">${ic('bookmark')}Избранное</button>
        <button class="di" data-a="settings">${ic('settings')}Настройки</button>
        ${window.__mgInstall ? `<button class="di" data-a="install">${ic('download')}Установить приложение</button>` : ''}
        <button class="di" data-a="night">${ic('moon')}Ночной режим<span class="switch ${dark ? 'on' : ''}"></span></button>
      </div><div class="foot">MonoGram Web<br>версия 1.0</div></div>`);
    // закрытие — отдельной анимацией (старая «reverse» той же анимации не перезапускалась и обрывалась)
    let closing = false;
    const close = () => { if (closing) return; closing = true; back.classList.add('out'); dr.classList.add('out'); back.style.pointerEvents = dr.style.pointerEvents = 'none'; removeAfterAnim(back); removeAfterAnim(dr); };
    back.onclick = close;
    dr.querySelectorAll('.di').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (b.dataset.slot) return Accs.switchTo(b.dataset.slot);
      if (a === 'addacc') return Accs.add();
      if (a === 'install') { const ev = window.__mgInstall; window.__mgInstall = null; close(); if (ev) ev.prompt(); return; }
      if (a === 'night') { const on = !document.documentElement.classList.contains('dark'); setSetting('theme', on ? 'dark' : 'light'); $('.switch', b).classList.toggle('on', on); return; }
      close();
      if (a === 'profile') Profile.openUser(S.me);
      if (a === 'settings') Settings.open();
      if (a === 'group') Create.group();
      if (a === 'channel') Create.channel();
      if (a === 'contacts') Create.contacts();
      if (a === 'saved') { const sd = [...S.dialogs.values()].find(d => d.chat.type === 'saved'); sd && UI.openChat(sd.chat.id); }
    });
    document.body.append(back, dr); emojify(dr);
  },
};
async function saveRecent(row) {
  try {
    await sb.from('recent_searches').delete().eq('owner_id', S.me).eq(row.peer_id ? 'peer_id' : 'chat_id', row.peer_id || row.chat_id);
    await sb.from('recent_searches').insert({ owner_id: S.me, ...row });
  } catch (e) { }
}

/* ---------- chat actions ---------- */
const Actions = {
  async prefs(chatId, patch) {
    const d = S.dialogs.get(chatId); if (!d) return;
    const old = { ...d.prefs }; d.prefs = { ...d.prefs, ...patch }; List.schedule();
    const { error } = await sb.from('chat_prefs').update(patch).eq('user_id', S.me).eq('chat_id', chatId);
    if (error) { d.prefs = old; List.schedule(); toast(errText(error)); throw error; }
  },
  async archive(chatId, on) {
    await this.prefs(chatId, on ? { archived: true, pinned_at: null } : { archived: false });
    toast(on ? 'Чат перенесён в архив. Чаты с выключенными уведомлениями остаются в архиве, когда приходят новые сообщения.' : 'Чат возвращён из архива.',
      on ? { label: 'Отменить', fn: () => this.archive(chatId, false) } : null);
  },
  pinChat(chatId, on) { return this.prefs(chatId, { pinned_at: on ? new Date().toISOString() : null }).catch(() => { }); },
  mute(chatId, secs) {
    const until = secs === null ? null : secs === -1 ? '2100-01-01T00:00:00Z' : new Date(Clock.now() + secs * 1000).toISOString();
    return this.prefs(chatId, { muted_until: until }).then(() => { UI.onChatUpdate(chatId); }).catch(() => { });
  },
  async markRead(chatId) {
    const d = S.dialogs.get(chatId); if (!d) return;
    d.unread_count = 0; d.unread_mentions = 0; if (d.prefs) d.prefs.marked_unread = false; List.schedule();
    await rpc('read_chat', { p_chat: chatId, p_seq: d.chat.last_seq || (d.last_message && d.last_message.seq) || 0 }).catch(() => { });
  },
  markUnread(chatId) { return this.prefs(chatId, { marked_unread: true }).catch(() => { }); },
  async clearHistory(chatId) {
    const d = S.dialogs.get(chatId); const c = d.chat;
    const canAll = c.type === 'private' || (c.type === 'group' && d.my_role !== 'member');
    const peer = c.type === 'private' ? profName(S.profiles.get(d.peer_id)) : '';
    const r = await confirmBox(`Вы точно хотите очистить историю ${c.type === 'saved' ? 'Избранного' : 'чата «' + dlgTitle(d) + '»'}? Это действие нельзя отменить.`, 'Очистить', { danger: true, title: 'Очистить историю', check: canAll ? (c.type === 'private' ? `Также очистить для ${peer}` : 'Очистить для всех участников') : null });
    if (!(r === true || (r && r.ok))) return;
    await rpc('clear_history', { p_chat: chatId, p_for_all: !!(r && r.checked) || c.type === 'saved' }).catch(e => toast(errText(e)));
    S.chats.delete(chatId); await refreshDialog(chatId); if (S.active === chatId) UI.openChat(chatId, true);
  },
  async deleteChat(chatId) {
    const d = S.dialogs.get(chatId); const c = d.chat;
    if (c.type === 'saved') return this.clearHistory(chatId);
    const peer = profName(S.profiles.get(d.peer_id));
    const r = await confirmBox(`Вы точно хотите удалить чат с ${peer}?`, 'Удалить', { danger: true, title: 'Удалить чат', check: `Также удалить для ${peer}` });
    if (!r.ok) return;
    await rpc('delete_dialog', { p_chat: chatId, p_for_all: !!r.checked }).catch(e => toast(errText(e)));
    S.dialogs.delete(chatId); S.chats.delete(chatId); if (S.active === chatId) UI.closeChat(); List.schedule();
  },
  async leave(chatId) {
    const d = S.dialogs.get(chatId); const ch = d.chat.type === 'channel';
    if (!(await confirmBox(`Вы точно хотите покинуть ${ch ? 'канал' : 'группу'} «${d.chat.title}»?`, 'Покинуть', { danger: true, title: ch ? 'Покинуть канал' : 'Покинуть группу' }))) return;
    await rpc('leave_chat', { p_chat: chatId }).catch(e => toast(errText(e)));
    S.dialogs.delete(chatId); S.chats.delete(chatId); if (S.active === chatId) UI.closeChat(); List.schedule();
  },
};

// личный чат, который просто открыли и ничего не написали, в списке не показываем (ни у себя, ни у собеседника);
// он остаётся в «Недавних» поиска и виден, пока открыт
function dlgUnused(d) {
  if (!d || !d.chat || d.chat.type !== 'private' || S.active === d.chat.id) return false;
  if (d.prefs && (d.prefs.pinned_at || (d.prefs.draft && d.prefs.draft.text))) return false;
  if (d.chat.last_seq > 0 || d.chat.last_message_at || d.last_message) return false;
  if (S.outboxTime && S.outboxTime[d.chat.id]) return false;
  const s = S.chats.get(d.chat.id); if (s && s.list && s.list.length) return false;
  return true;
}
