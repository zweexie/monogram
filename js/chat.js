"use strict";
/* ================= chat view ================= */
const NAME_RGB = ['225,112,118', '237,168,108', '166,149,231', '123,200,98', '110,201,203', '101,170,221', '238,122,174'];
const REACTIONS = ['❤️', '👍', '👎', '🔥', '🥰', '👏', '😁', '🤔', '🤯', '😢', '🎉', '🙏'];

const UI = {
  el: null, selecting: false, selected: new Set(), reply: null, editing: null, atBottom: true, _readT: null,
  scheduleList() { List.schedule(); },
  isChatVisible(chatId) { return S.active === chatId && !document.hidden && this.atBottom; },
  updateTitle() {
    let n = 0; for (const d of S.dialogs.values()) if (!isMuted(d) && !(d.prefs && d.prefs.archived)) n += d.unread_count || 0;
    document.title = n ? `MonoGram (${n})` : 'MonoGram';
  },
  escape() {
    if (this.selecting) return this.stopSelect();
    if (Composer.editing || this.reply) return Composer.cancelBar();
    if ($('.profile:not(.out)')) return Profile.close();
    if (S.active) return this.closeChat();
    if (S.archiveView) { S.archiveView = false; List.render(); }
  },

  /* ---------- open / close ---------- */
  async openPublic(chatId) {
    if (S.dialogs.has(chatId)) return this.openChat(chatId);
    const { data: c } = await sb.from('chats').select('*').eq('id', chatId).single();
    if (!c) return toast('Чат не найден.');
    S.dialogs.set(chatId, { chat: c, prefs: {}, my_role: null, preview: true, unread_count: 0, others_read_seq: 0, my_read_seq: 0 });
    S.chats.delete(chatId);
    this.openChat(chatId);
  },
  async openChat(chatId, force, targetSeq) {
    const d = S.dialogs.get(chatId); if (!d) return;
    if (S.active === chatId && !force && !targetSeq) return;
    if (S.active && S.active !== chatId) Composer.saveDraft();
    this.stopSelect(true);
    S.active = chatId; this.reply = null; this.editing = null; this._firstNew = null;
    history.replaceState(null, '', '#chat=' + chatId);
    document.body.classList.add('chat-open');
    List.schedule();
    const c = d.chat;
    const right = $('#right');
    right.innerHTML = `<div class="chat ${c.type}" id="chat">
      <div class="chat-header"><button class="ibtn back">${ic('back')}</button>${dlgAva(d)}<div class="info"><div class="title"></div><div class="status"></div></div>
        <button class="ibtn" id="hdrSearch" title="Поиск">${ic('search')}</button><button class="ibtn" id="hdrPanel" title="Профиль">${ic('panel')}</button><button class="ibtn" id="hdrMore">${ic('more')}</button></div>
      <div id="pinBar"></div>
      <div class="history" id="history"><div class="history-inner" id="hist"><div class="loader"></div></div></div>
      <button class="jump off" id="jump">${ic('down')}</button><button class="jump up off" id="jumpUp" title="К первому новому">${ic('down')}</button>
      <div class="composer" id="composer"></div></div>`;
    if ($('.profile:not(.out)')) { if (Profile.floating) Profile.close(true); else Profile.open(chatId); }
    this.el = $('#chat');
    emojify($('.chat-header'));
    $('.chat-header .back').onclick = () => this.closeChat();
    $('.chat-header .ava').onclick = $('.chat-header .info').onclick = $('#hdrPanel').onclick = () => Profile.toggle(chatId);
    $('#hdrMore').onclick = (e) => this.headerMenu(e);
    $('#hdrSearch').onclick = () => { const inp = $('#searchInput'); inp.value = ''; inp.focus(); toast('Поиск по сообщениям — в поле поиска слева.'); };
    this.renderHeader();
    const hist = $('#history');
    hist.addEventListener('scroll', () => this.onScroll());
    // отличаем прокрутку человеком от нашей плавной прокрутки вниз
    const userScroll = () => { this._userT = Date.now(); }; ['wheel', 'touchmove', 'keydown', 'mousedown'].forEach(ev => hist.addEventListener(ev, userScroll, { passive: true }));
    $('#jump').onclick = () => this.scrollBottom(true);
    $('#jumpUp').onclick = () => this.toFirstNew();
    hist.addEventListener('click', (e) => this.onHistoryClick(e));
    hist.addEventListener('contextmenu', (e) => this.onHistoryMenu(e));
    hist.addEventListener('mousedown', (e) => { if (this.selecting && e.target.closest('.msg') && !e.target.closest('a')) e.preventDefault(); });
    this.setupDrop();
    Composer.mount(chatId);
    const st = store(chatId);
    if (!st.loaded || force) { S.chats.delete(chatId); const ns = store(chatId); for (const it of S.outbox) if (it.chat_id === chatId) Outbox.showLocal(it); await loadHistory(chatId); if (S.active !== chatId) return; }
    if (c.type === 'group' || c.type === 'channel') loadMembers(chatId).then(() => { if (S.active === chatId) this.renderHeader(); });
    loadPins(chatId).then(() => this.onPins(chatId));
    this.renderHistory(targetSeq);
    if (d.peer_id === BOT_ID || d.peer_id === MONO_ID) Composer.renderBottom();
    if (targetSeq) this.jumpToSeq(targetSeq);
  },
  // вступили/подписались: история та же, меняются только шапка, низ и профиль
  afterJoin(chatId) {
    List.schedule();
    if (S.active !== chatId || !$('#hist')) return this.openChat(chatId);
    const d = S.dialogs.get(chatId); if (d) delete d.preview;
    this.renderHeader(); Composer.renderBottom();
    const bottom = $('#composer'); if (bottom) bottom.animate([{ opacity: .4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
    loadMembers(chatId).then(() => { if (S.active === chatId) this.renderHeader(); if ($('.profile:not(.out)')) Profile.refresh(); });
    if ($('.profile:not(.out)')) Profile.refresh();
  },
  closeChat() {
    Composer.saveDraft(); this.stopSelect(true);
    S.active = null; this.el = null; history.replaceState(null, '', location.pathname);
    document.body.classList.remove('chat-open');
    $('#right').innerHTML = '<div class="empty-chat">Выберите, кому хотели бы написать</div>';
    Profile.close(); List.schedule();
  },

  /* ---------- header ---------- */
  renderHeader() {
    if (!this.el) return; const d = S.dialogs.get(S.active); if (!d) return;
    const c = d.chat;
    const tEl = $('.chat-header .title'), tt = dlgTitle(d);
    const th = `<span class="tt">${esc(tt)}</span>` + dlgBadges(d);
    if (tEl._t !== th) { tEl._t = th; tEl.innerHTML = th; emojify(tEl); }
    const ava = $('.chat-header .ava'); const na = h(dlgAva(d)); emojify(na); morph(ava, na); ava.onclick = () => Profile.toggle(S.active);
    const st = $('.chat-header .status');
    const typing = typingUsers(c.id);
    st.classList.remove('accent');
    if (typing.length && c.type !== 'channel') {
      const names = c.type === 'private' ? '' : typing.slice(0, 2).map(u => esc(profName(S.profiles.get(u), true))).join(', ') + ' ';
      st.innerHTML = `<span class="wave"><i></i><i></i><i></i></span>${names}${typing.length > 1 ? 'печатают' : 'печатает'}`; st.classList.add('accent');
    } else if (c.type === 'saved') st.textContent = '';
    else if (c.type === 'private') { const p = S.profiles.get(d.peer_id); st.textContent = lastSeenText(p); if (p && isOnline(p.id)) st.classList.add('accent'); }
    else {
      const n = c.members_count || 0, mem = S.members.get(c.id) || [];
      const on = mem.filter(m => isOnline(m.user_id)).length;
      st.textContent = c.hide_members ? (c.verified ? 'официальный канал' : 'канал') : c.type === 'channel' ? `${fmtNum(n)} ${plural(n, 'подписчик', 'подписчика', 'подписчиков')}` : `${fmtNum(n)} ${plural(n, 'участник', 'участника', 'участников')}${on ? `, ${on} в сети` : ''}`;
    }
  },
  headerMenu(e) {
    const d = S.dialogs.get(S.active); if (!d) return; const c = d.chat, muted = isMuted(d);
    const canTtl = c.type === 'private' || (c.type !== 'saved' && d.my_role && d.my_role !== 'member');
    const ttlItems = [[0, 'Выключить'], [86400, '1 день'], [604800, '1 неделя'], [2592000, '1 месяц']].map(([v, l]) => ({ label: l, checked: (c.ttl_seconds || 0) === v, action: () => rpc('update_chat', { p_chat: c.id, p_patch: { ttl_seconds: v } }).then(() => { c.ttl_seconds = v || null; }).catch(er => toast(errText(er))) }));
    openMenu(e, [
      d.preview ? null : (c.type !== 'saved' ? (muted ? { label: 'Включить уведомления', icon: 'unmute', action: () => Actions.mute(c.id, null) } : { label: 'Выключить уведомления', icon: 'mute', action: () => Actions.mute(c.id, -1) }) : null),
      (S.profile && S.profile.is_verifier && c.type === 'private' && d.peer_id && !d.preview) ? { label: 'Предложить верификацию', icon: 'shield', action: () => Verify.offer(d.peer_id) } : null,
      { label: 'Выбрать сообщения', icon: 'select', action: () => this.startSelect() },
      canTtl && !d.preview ? { label: 'Автоудаление', icon: 'clockic', sub: ttlItems } : null,
      { label: 'Информация', icon: 'info', action: () => Profile.open(c.id) },
      '-',
      d.preview ? null : (c.type !== 'channel' ? { label: 'Очистить историю', icon: 'broom', action: () => Actions.clearHistory(c.id) } : null),
      d.preview ? null : (c.type === 'private' || c.type === 'saved' ? { label: 'Удалить чат', icon: 'trash', danger: true, action: () => Actions.deleteChat(c.id) } : { label: c.type === 'channel' ? 'Покинуть канал' : 'Покинуть группу', icon: 'leave', danger: true, action: () => Actions.leave(c.id) }),
    ], { anchor: e.currentTarget, alignRight: true });
  },

  /* ---------- history rendering ---------- */
  msgList(chatId) { const s = store(chatId); return s.list.filter(m => !m.deleted); },
  renderHistory(targetSeq) {
    const hist = $('#hist'); if (!hist) return;
    const d = S.dialogs.get(S.active); const list = this.msgList(S.active);
    hist.innerHTML = '';
    const s = store(S.active);
    if (s.hasMore) hist.appendChild(h('<div class="loader" id="topLoader" style="visibility:hidden"></div>'));
    if (!list.length) {
      hist.appendChild(h(`<div class="empty-chat" style="margin:auto">${d.chat.type === 'saved' ? 'Здесь можно хранить сообщения, файлы и заметки. Они видны на всех ваших устройствах.' : 'Здесь пока нет сообщений...'}</div>`));
    }
    let unreadPlaced = false; const myRead = d.my_read_seq || 0;
    let prevDay = null;
    for (const m of list) {
      const day = tDate(m.created_at).toDateString();
      if (day !== prevDay) { hist.appendChild(h(`<div class="date-pill" data-day="${day}">${dayTitle(m.created_at)}</div>`)); prevDay = day; }
      if (!unreadPlaced && !targetSeq && myRead && m.seq > myRead && m.sender_id !== S.me && !m.pending && m.kind !== 'service' && (d.unread_count || 0) > 0) {
        hist.appendChild(h('<div class="unread-sep" id="unreadSep">Непрочитанные сообщения</div>')); unreadPlaced = true;
      }
      hist.appendChild(this.msgEl(m));
    }
    if (d.chat.type === 'private' && !s.hasMore && list.length && list[0].sender_id === d.peer_id) { const ac = aboutCardHtml(S.profiles.get(d.peer_id)); if (ac) hist.insertBefore(h(ac), hist.firstChild); }
    this.layout(); emojify(hist);
    const hs = $('#history');
    requestAnimationFrame(() => {
      const sep = $('#unreadSep');
      if (sep) { hs.scrollTop = sep.offsetTop - 80; } else hs.scrollTop = hs.scrollHeight;
      this.onScroll();
    });
  },
  msgEl(m) {
    const d = S.dialogs.get(m.chat_id) || { chat: {} };
    if (Gifts.isGift(m)) { const el = h(`<div class="service gift-wrap" data-id="${m.id}" data-seq="${m.seq}">${Gifts.html(m)}</div>`); el._m = m; return el; }
    if (m.kind === 'service') {
      const el = h(`<div class="service" data-id="${m.id}" data-seq="${m.seq}">${esc(serviceText(m))}<span class="st">${hm(m.created_at)}</span></div>`);
      el._m = m; return el;
    }
    const out = m.sender_id === S.me && d.chat.type !== 'channel';
    const el = h(`<div class="msg ${out ? 'out' : 'in'}" data-id="${m.id}" data-seq="${m.seq}" data-sender="${m.sender_id || ''}" data-ts="${parseTs(m.created_at)}"></div>`);
    el._m = m;
    el.innerHTML = `<div class="check">${ic('check')}</div>${d.chat.type === 'group' && !out ? avaHtml('user', S.profiles.get(m.sender_id)) : ''}${this.bubbleHtml(m, d, out)}`;
    if (this.selected.has(m.id)) el.classList.add('selected');
    this.hydrateMedia(el, m);
    return el;
  },
  bubbleHtml(m, d, out) {
    const p = S.profiles.get(m.sender_id); const grp = d.chat.type === 'group';
    let top = '';
    if (grp && !out) {
      const mem = (S.members.get(d.chat.id) || []).find(x => x.user_id === m.sender_id);
      const rank = mem ? (mem.rank || (mem.role === 'owner' ? 'владелец' : mem.role === 'admin' ? 'админ' : '')) : '';
      top += `<div class="author nc${p ? (p.name_color ?? colorIndex(p.id)) : 0}" data-user="${m.sender_id}">${esc(profName(p))}${badges(p, true)}${rank ? `<span class="rank">${esc(rank)}</span>` : ''}</div>`;
    }
    if (m.forward) {
      const f = m.forward; const fname = f.from_user ? profName(S.profiles.get(f.from_user)) || f.from_name : f.from_name;
      top += f.auto ? `<div class="fwd">Из канала <b>${esc(f.title || 'Канал')}</b></div>` : `<div class="fwd">Переслано от <b ${f.from_user ? `data-user="${f.from_user}"` : ''}>${esc(fname || 'Неизвестный')}</b></div>`;
    } else if (m.forward === null && false) { }
    if (m.reply_to_id) {
      const st = store(m.chat_id); const r = st.byId.get(m.reply_to_id);
      const rp = r ? S.profiles.get(r.sender_id) : null;
      const rgb = NAME_RGB[rp ? (rp.name_color ?? colorIndex(rp.id)) : 5];
      const name = r ? (d.chat.type === 'channel' ? d.chat.title : profName(rp)) : 'Сообщение';
      const q = m.reply_quote && m.reply_quote.text;
      const txt = q ? esc(q) : r ? (r.deleted ? 'Удалённое сообщение' : esc(msgPreviewText(r))) : 'Сообщение не загружено';
      top += `<div class="reply ${q ? 'quote' : ''}" data-reply="${m.reply_to_id}" style="--rc:${rgb}"><div class="rb"><div class="rn">${esc(name)}</div><div class="rt">${txt}</div></div>${q ? ic('quotefill', 'qm') : ''}</div>`;
    }
    let media = '';
    if (m.kind === 'photo' && m.media) {
      const w = m.media.w || 320, hh = m.media.h || 240, k = Math.min(1, 420 / w, 420 / hh), dw = Math.max(160, Math.round(w * k)), dh = Math.round(hh * Math.max(k, 160 / w));
      media = `<img class="photo" data-photo="1" style="width:${dw}px;height:${Math.min(dh, 420)}px" alt="" ${m._preview ? `src="${m._preview}"` : ''}>`;
    } else if (m.kind === 'svg') {
      media = `<div class="svgbox" data-svg="1"><span class="tag">SVG</span><div class="loader" style="border-color:rgba(0,0,0,.15);border-top-color:var(--accent)"></div></div>`;
    } else if (m.kind === 'file' || m.kind === 'video' || m.kind === 'voice' || m.kind === 'gif') {
      const f = m.media || {};
      media = `<div class="file"><div class="fic" data-file="1">${m.pending ? `<svg class="progress-ring" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" stroke-dasharray="125.6" stroke-dashoffset="90" style="animation:spin 1s linear infinite;transform-origin:center"/></svg>${ic('close')}` : ic('download')}</div><div style="min-width:0"><div class="fn">${esc(f.name || 'Файл')}</div><div class="fs">${f.size ? fmtSize(f.size) : ''}</div></div></div>`;
    }
    if (m.media && m.media.type === 'verify_offer') return `<div class="bubble num-bubble">${Verify.cardHtml(m)}<span class="meta" style="float:none;justify-content:flex-end;margin:4px 8px 4px 0"><span class="tm">${hm(m.created_at)}</span></span></div>`;
    if (m.media && m.media.type === 'number') return `<div class="bubble num-bubble">${top}${Numbers.cardHtml(m)}<span class="meta" style="float:none;justify-content:flex-end;margin:4px 8px 4px 0">${d.chat.type === 'channel' && !m.pending ? `<span class="views">${ic('eye')}${fmtNum(m.views || 0)}</span>` : ''}<span class="tm">${hm(m.created_at)}</span></span></div>`;
    const onlyMedia = (m.kind === 'photo' || m.kind === 'svg') && !m.text && !top;
    let meta = '';
    const d2 = d.chat;
    if (m.replies_count && d2.type === 'group') meta += `<span class="replies-count">${ic('reply')}${m.replies_count}</span>`;
    if (m.edited_at) meta += `<span class="edited">изменено</span>`;
    if (d2.type === 'channel' && !m.pending) meta += `<span class="views">${ic('eye')}${fmtNum(m.views || 0)}</span>`;
    meta += `<span class="tm">${hm(m.created_at)}</span>`;
    if (out && d2.type !== 'saved') meta += TICK_SVG(m.pending ? 'pending' : (m.seq <= (d.others_read_seq || 0) ? 'sent read' : 'sent'));
    const reacts = this.reactionsHtml(m, m.text ? meta : '');
    const text = m.text ? `<div class="text">${renderText(m.text, m.entities)}${reacts ? '' : `<span class="meta">${meta}</span>`}</div>` : '';
    const metaAlone = !m.text ? `<span class="meta" ${media && !onlyMedia ? 'style="float:none;justify-content:flex-end;margin:4px 0 2px;top:0"' : ''}>${meta}</span>` : '';
    const hasMedia = m.kind === 'photo' || m.kind === 'svg';
    const kb = m.media && m.media.type === 'bot' && Array.isArray(m.media.buttons) ? `<div class="kb">${m.media.buttons.map(row => `<div class="kb-row">${row.map(b => `<button class="kb-btn" data-kb="${esc(b.a)}">${esc(b.t)}</button>`).join('')}</div>`).join('')}</div>` : '';
    const bub = `<div class="bubble ${hasMedia ? 'has-media' : ''} ${onlyMedia ? 'media-only' : ''}">${top}${media}${text}${!m.text ? (onlyMedia ? metaAlone : `<div style="${hasMedia ? 'padding:0 10px 4px' : ''}">${metaAlone}</div>`) : ''}${reacts}${ChanX.commentBar(m, d)}</div>`;
    return kb ? `<div class="bwrap">${bub}${kb}</div>` : bub;
  },
  reactionsHtml(m, meta = '') {
    const st = S.chats.get(m.chat_id); const rs = (st && st.reactions.get(m.id)) || []; const sc = ChanX.starChip(m); if (!rs.length && !sc) return '';
    const g = new Map(); for (const r of rs) { if (!g.has(r.emoji)) g.set(r.emoji, []); g.get(r.emoji).push(r.user_id); }
    let html = '<div class="reactions">' + sc;
    for (const [e, us] of g) {
      const mine = us.includes(S.me);
      // в канале не видно, кто поставил реакцию — только число
      const isChan = ((S.dialogs.get(m.chat_id) || {}).chat || {}).type === 'channel';
      const avas = isChan ? `<span>${us.length}</span>` : us.length <= 3 ? us.map(u => avaHtml('user', S.profiles.get(u), 20, 'mini')).join('') : `<span>${us.length}</span>`;
      html += `<button class="react ${mine ? 'mine' : ''}" data-react="${esc(e)}"><span class="e">${e}</span>${avas}</button>`;
    }
    return html + (meta ? `<span class="meta r-meta">${meta}</span>` : '') + '</div>';
  },
  async hydrateMedia(el, m) {
    if (m.kind === 'photo' && m.media && m.media.path && !m._preview) {
      const img = $('img.photo', el); try { img.src = await mediaUrl(m.media.path); } catch (e) { }
    }
    if (m.kind === 'svg') {
      const box = $('.svgbox', el); if (!box) return;
      try {
        const url = (m.pending || !m.media || !m.media.path) && m._svg ? await svgBlobUrl({ ...m, media: { path: 'local-' + m.client_id } }) : await svgBlobUrl(m);
        box.innerHTML = url ? `<span class="tag">SVG</span><img src="${url}" alt="SVG">` : `<span class="tag">SVG</span><div style="padding:20px;color:var(--text2)">Не удалось показать файл</div>`;
        const im = $('img', box); if (im) im.onerror = () => { box.innerHTML = '<span class="tag">SVG</span><div style="padding:20px;color:var(--text2)">Не удалось показать файл</div>'; };
      } catch (e) { box.innerHTML = '<span class="tag">SVG</span><div style="padding:20px;color:var(--text2)">Не удалось загрузить</div>'; }
    }
  },
  layout() {
    const msgs = $$('#hist > .msg, #hist > .service, #hist > .date-pill, #hist > .unread-sep');
    for (let i = 0; i < msgs.length; i++) {
      const el = msgs[i]; if (!el.classList.contains('msg')) continue;
      const prev = msgs[i - 1], next = msgs[i + 1];
      const same = (a) => a && a.classList.contains('msg') && a.dataset.sender === el.dataset.sender && Math.abs(+a.dataset.ts - +el.dataset.ts) < 300000;
      el.classList.toggle('first', !same(prev)); el.classList.toggle('last', !same(next));
    }
  },
  refreshMsg(m) {
    const el = $(`#hist [data-id="${CSS.escape(m._wasPending || m.id)}"]`); if (!el) return null;
    const n = this.msgEl(m); n.className = el.className.replace('msg-enter', ''); if (m.kind !== 'service') { n.classList.remove('in', 'out'); n.classList.add(m.sender_id === S.me && S.dialogs.get(m.chat_id).chat.type !== 'channel' ? 'out' : 'in'); }
    // уже загруженную картинку/SVG переносим как есть, чтобы не мигала
    for (const sel of ['.svgbox', 'img.photo']) { const o = $(sel, el), nn = $(sel, n); if (o && nn && (sel === '.svgbox' ? $('img', o) : o.getAttribute('src'))) nn.replaceWith(o); }
    emojify(n); const keepId = el.dataset.id; const r = morph(el, n); r._m = m; if (r === el && keepId !== n.dataset.id) el.dataset.id = n.dataset.id; delete m._wasPending; return r;
  },

  /* ---------- realtime hooks ---------- */
  onMessage(chatId, m, isNew, local) {
    List.schedule();
    if (S.active !== chatId || !$('#hist')) return;
    if (!isNew || m._wasPending) {
      const wasP = !!m._wasPending;
      const n = this.refreshMsg(m);
      if (n && m.seq !== Infinity) { const tk = $('.tick', n); if (tk) { tk.classList.remove('sent'); void tk.offsetWidth; tk.classList.add('sent'); } }
      if (n && wasP) this.placeMsg(n);
      if (!n && isNew) this.appendMsg(m);
      return;
    }
    this.appendMsg(m, local);
  },
  appendMsg(m, local) {
    const hist = $('#hist'); const hs = $('#history');
    const wasBottom = this.atBottom || local;
    const empty = $('.empty-chat', hist); if (empty) empty.remove();
    const els = $$('.msg,.service', hist); const last = els[els.length - 1];
    const lastDay = last ? tDate(last._m.created_at).toDateString() : null;
    const day = tDate(m.created_at).toDateString();
    // своё неотправленное стоит там, где его написали: чужое сообщение, пришедшее позже,
    // идёт ПОСЛЕ него, а более раннее — перед ним. Тогда после доставки ничего не прыгает.
    let before = null;
    if (!m.pending) { const mt = msgTime(m); for (const e of els) { const x = e._m; if (x && (x.pending ? msgTime(x) > mt : x.seq > m.seq)) { before = e; break; } } }
    if (!before && day !== lastDay) hist.appendChild(h(`<div class="date-pill" data-day="${day}">${dayTitle(m.created_at)}</div>`));
    const el = this.msgEl(m); el.classList.add('msg-enter');
    hist.insertBefore(el, before);
    emojify(el); this.layout();
    // пришло чужое, пока я внизу: запоминаем первое из пачки — если пачка уедет за экран, появится стрелка вверх
    if (!local && !m.pending && m.sender_id !== S.me && wasBottom && !(this._firstNew && $(`#hist [data-seq="${this._firstNew}"]`))) this._firstNew = m.seq;
    if (wasBottom) this.scrollBottom(true); else this.updateJump();
    this.markVisibleRead();
    setTimeout(() => this.updateUp(), 420);
  },
  // стрелка вверх: видна, пока первое новое сообщение выше экрана
  updateUp() {
    const up = $('#jumpUp'); if (!up) return; const hs = $('#history');
    const el = this._firstNew && $(`#hist [data-seq="${this._firstNew}"]`);
    if (!el) { this._firstNew = null; up.classList.add('off'); return; }
    const top = el.getBoundingClientRect().top - hs.getBoundingClientRect().top;
    if (top >= 0 && !this.atBottom && Date.now() - (this._userT || 0) < 800) { this._firstNew = null; up.classList.add('off'); return; } // сам долистал — стрелка больше не нужна
    up.classList.toggle('off', top >= 0);
  },
  toFirstNew() {
    const hs = $('#history'), up = $('#jumpUp'); const el = this._firstNew && $(`#hist [data-seq="${this._firstNew}"]`);
    this._firstNew = null; up && up.classList.add('off'); if (!el) return;
    hs.scrollTo({ top: Math.max(0, el.offsetTop - 70), behavior: 'smooth' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1500);
  },
  // после доставки сверяем место с серверным порядком; если не совпало — плавно переезжаем
  placeMsg(el) {
    const m = el._m; if (!m || m.pending || !el.parentNode) return;
    const sib = (dir) => { let x = el[dir]; while (x && !(x._m && (x.classList.contains('msg') || x.classList.contains('service')))) x = x[dir]; return x; };
    const p = sib('previousElementSibling'), n = sib('nextElementSibling');
    const bad = (p && !p._m.pending && p._m.seq > m.seq) || (n && !n._m.pending && n._m.seq < m.seq);
    if (!bad) return;
    let target = null;
    for (const e of $$('#hist > .msg, #hist > .service')) { if (e === el || !e._m) continue; const x = e._m; if (x.pending ? msgTime(x) > msgTime(m) : x.seq > m.seq) { target = e; break; } }
    flipMove($$('#hist > .msg, #hist > .service'), () => { $('#hist').insertBefore(el, target); this.layout(); });
  },
  onMessageUpdate(chatId, m) {
    List.schedule();
    if (S.active !== chatId) return;
    const el = $(`#hist [data-id="${CSS.escape(m.id)}"]`); if (!el) return;
    if (m.deleted) { el.classList.add('msg-leave'); setTimeout(() => { el.remove(); this.layout(); }, 220); this.selected.delete(m.id); this.updateSelectBar(); return; }
    this.refreshMsg(m);
    // replies that quote this message
    $$(`#hist [data-reply="${CSS.escape(m.id)}"]`).forEach(r => { const host = r.closest('.msg'); host && this.refreshMsg(host._m); });
  },
  onReadUpdate(chatId) {
    List.schedule();
    if (S.active !== chatId) return; const d = S.dialogs.get(chatId);
    $$('#hist .msg.out').forEach(el => { const t = $('.tick', el); if (t && el._m.seq <= (d.others_read_seq || 0)) t.classList.add('read'); });
  },
  onReactions(chatId, mid) {
    if (S.active !== chatId) return; const el = $(`#hist [data-id="${CSS.escape(mid)}"]`); if (el) this.refreshMsg(el._m);
  },
  onPins(chatId) {
    if (S.active !== chatId) return; const bar = $('#pinBar'); if (!bar) return;
    const pins = S.pins.get(chatId) || []; const st = store(chatId);
    const p = pins.find(x => st.byId.get(x.message_id) && !st.byId.get(x.message_id).deleted);
    if (!p) { bar.innerHTML = ''; return; }
    const m = st.byId.get(p.message_id); const d = S.dialogs.get(chatId);
    const canUnpin = d.chat.type !== 'channel' || (d.my_role && d.my_role !== 'member');
    bar.innerHTML = `<div class="pinned-bar"><div class="line"></div><div class="pt"><b>${pins.length > 1 ? `Закреплённое сообщение #${pins.indexOf(p) + 1}` : 'Закреплённое сообщение'}</b><span>${esc(msgPreviewText(m))}</span></div>${canUnpin ? `<button class="ibtn" id="unpinBtn" title="Открепить">${ic('close')}</button>` : ''}</div>`;
    emojify(bar);
    $('.pinned-bar', bar).onclick = () => this.jumpToSeq(m.seq);
    const ub = $('#unpinBtn'); if (ub) ub.onclick = async (e) => { e.stopPropagation(); if (await confirmBox('Открепить это сообщение?', 'Открепить')) rpc('pin_message', { p_id: m.id, p_pin: false }).catch(er => toast(errText(er))); };
  },
  onTyping(chatId) { List.schedule(); if (S.active === chatId) this.renderHeader(); },
  onChatUpdate(chatId) { if (S.active === chatId) { this.renderHeader(); Composer.renderBottom(); } if ($('.profile:not(.out)')) Profile.refresh(); },
  onMembers(chatId) { if (S.active === chatId) this.renderHeader(); if ($('.profile:not(.out)')) Profile.refresh(); },
  onProfile(id) { if (S.active) this.renderHeader(); if ($('.profile:not(.out)')) Profile.refresh(); },
  onPresence(changed) { List.schedule(); if (S.active) this.renderHeader(); if ($('.profile:not(.out)') && Profile.caresAbout(changed)) Profile.refresh(); },

  /* ---------- scrolling & reading ---------- */
  onScroll() {
    const hs = $('#history'); if (!hs) return;
    this.atBottom = hs.scrollHeight - hs.scrollTop - hs.clientHeight < 80;
    this.updateJump(); this.updateUp();
    if (hs.scrollTop < 400) this.loadOlder();
    if (this.atBottom) this.markVisibleRead();
  },
  updateJump() {
    const j = $('#jump'); if (!j) return; const d = S.dialogs.get(S.active);
    j.classList.toggle('off', this.atBottom);
    const n = d && d.unread_count; let b = $('.badge', j);
    if (n && !this.atBottom) { if (!b) j.appendChild(b = h('<div class="badge"></div>')); b.textContent = n; } else if (b) b.remove();
  },
  scrollBottom(smooth) {
    const hs = $('#history'); if (!hs) return;
    if (smooth) hs.scrollTo({ top: hs.scrollHeight, behavior: 'smooth' }); else hs.scrollTop = hs.scrollHeight;
  },
  async loadOlder() {
    const s = store(S.active); if (!s.hasMore || s.loading) return;
    const first = s.list.find(m => !m.pending); if (!first) return;
    const chatId = S.active; const tl = $('#topLoader'); if (tl) tl.style.visibility = 'visible';
    const hs = $('#history'); const oldH = hs.scrollHeight, oldTop = hs.scrollTop;
    const rows = await loadHistory(chatId, first.seq);
    if (S.active !== chatId) return;
    if (!rows.length) { if (tl) tl.remove(); return; }
    this.renderHistoryKeep(oldH, oldTop);
  },
  renderHistoryKeep(oldH, oldTop) {
    const hs = $('#history');
    const sep = $('#unreadSep'); const keepSep = !!sep;
    this.renderHistory(-1);
    if (!keepSep) { const s2 = $('#unreadSep'); s2 && s2.remove(); }
    requestAnimationFrame(() => { hs.scrollTop = hs.scrollHeight - oldH + oldTop; });
  },
  async jumpToSeq(seq) {
    const chatId = S.active; const s = store(chatId);
    let guard = 0;
    while (!s.list.some(m => m.seq === seq) && s.hasMore && guard++ < 30) { const f = s.list.find(m => !m.pending); await loadHistory(chatId, f ? f.seq : null); }
    if (S.active !== chatId) return;
    this.renderHistory(seq);
    requestAnimationFrame(() => {
      const el = $(`#hist [data-seq="${seq}"]`); if (!el) return;
      const hs = $('#history'); hs.scrollTop = el.offsetTop - hs.clientHeight / 2 + el.offsetHeight / 2;
      el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1300);
    });
  },
  markVisibleRead() {
    clearTimeout(this._readT);
    this._readT = setTimeout(() => {
      const chatId = S.active; const d = S.dialogs.get(chatId); if (!d || d.preview || document.hidden || !this.atBottom) return;
      const s = store(chatId); const last = [...s.list].reverse().find(m => !m.pending && m.seq !== Infinity);
      if (!last) return;
      if ((d.my_read_seq || 0) >= last.seq && !d.unread_count && !(d.prefs && d.prefs.marked_unread)) return;
      d.my_read_seq = last.seq; d.unread_count = 0; d.unread_mentions = 0; if (d.prefs) d.prefs.marked_unread = false;
      List.schedule(); this.updateJump();
      rpc('read_chat', { p_chat: chatId, p_seq: last.seq }).catch(() => { });
      if (d.chat.type === 'channel') { const seqs = s.list.filter(m => !m.pending && !m._viewed).slice(-50).map(m => { m._viewed = 1; return m.seq; }); if (seqs.length) rpc('view_channel_posts', { p_chat: chatId, p_seqs: seqs }).catch(() => { }); }
    }, 250);
  },

  /* ---------- clicks & menus inside history ---------- */
  onHistoryClick(e) {
    const msgEl = e.target.closest('.msg');
    if (this.selecting && msgEl) { if (!e.target.closest('a')) this.toggleSelect(msgEl); return; }
    const sp = e.target.closest('.spoiler'); if (sp && !sp.classList.contains('open')) { Spoilers.reveal(sp); return; }
    const pr = e.target.closest('[data-prem]'); if (pr) { Premium.about(pr.dataset.prem); return; }
    const gv = e.target.closest('[data-giftview]'); if (gv) { GiftShop.view(gv.dataset.giftview); return; }
    const gc = e.target.closest('[data-claim]'); if (gc) { gc.disabled = true; Gifts.claim(gc.dataset.claim); return; }
    const na = e.target.closest('[data-num-act]'); if (na) { Numbers.act(na.closest('.num-card').dataset.num, na.dataset.numAct); return; }
    const vo = e.target.closest('[data-vo]'); if (vo) { Verify.act(vo.closest('.vo-card').dataset.offer, vo.dataset.vo, vo); return; }
    const kb = e.target.closest('[data-kb]'); if (kb) { botButton(kb.dataset.kb); return; }
    const ncard = e.target.closest('.num-card'); if (ncard) { Numbers.sheet(ncard.dataset.num); return; }
    
    const u = e.target.closest('[data-user]'); if (u) { Profile.openUser(u.dataset.user); return; }
    const avaEl = e.target.closest('.msg .ava'); if (avaEl && msgEl) { Profile.openUser(msgEl.dataset.sender); return; }
    const r = e.target.closest('[data-reply]'); if (r) { const st = store(S.active); const t = st.byId.get(r.dataset.reply); if (t) this.jumpToSeq(t.seq); else toast('Сообщение недоступно.'); return; }
    const sr = e.target.closest('[data-star]'); if (sr && msgEl) { ChanX.tap(msgEl._m); return; }
    const cb = e.target.closest('[data-cmt]'); if (cb && msgEl) { ChanX.comments(msgEl._m); return; }
    const rc = e.target.closest('[data-react]'); if (rc && msgEl) { this.react(msgEl._m, rc.dataset.react); return; }
    const ph = e.target.closest('img.photo'); if (ph && ph.src) { viewImage(ph.src); return; }
    const sv = e.target.closest('.svgbox img'); if (sv) { viewImage(sv.src, true); return; }
    const fl = e.target.closest('[data-file]'); if (fl && msgEl) { downloadFile(msgEl._m); return; }
  },
  onHistoryMenu(e) {
    const svc = !e.target.closest('.msg') && e.target.closest('#hist .service[data-id]');
    if (svc && !this.selecting && svc._m) return this.serviceMenu(e, svc._m);
    const msgEl = e.target.closest('.msg'); if (!msgEl || this.selecting) return;
    e.preventDefault();
    const m = msgEl._m; if (m.pending) return this.pendingMenu(e, m);
    const d = S.dialogs.get(S.active); const c = d.chat;
    const mine = m.sender_id === S.me; const canPost = !d.preview && (c.type !== 'channel' || d.my_role !== 'member');
    const sel = window.getSelection(); const selText = sel && !sel.isCollapsed && msgEl.contains(sel.anchorNode) ? sel.toString() : '';
    const pinned = (S.pins.get(c.id) || []).some(p => p.message_id === m.id);
    const canPin = !d.preview && (c.type !== 'channel' || d.my_role !== 'member');
    const canEdit = mine && m.kind !== 'service' && !m.forward && (c.type === 'saved' || Clock.now() - parseTs(m.created_at) < 48 * 3600e3);
    const starOk = ChanX.isPost(m, d);
    const top = d.preview && !starOk ? null : h(`<div class="reacts">${starOk ? `<button data-star-menu="1" class="r-star">${goldStar(22)}</button>` : ''}${d.preview ? '' : REACTIONS.slice(0, starOk ? 8 : 9).map(r => `<button data-r="${r}">${r}</button>`).join('')}</div>`);
    if (top) top.querySelectorAll('button').forEach(b => b.onclick = () => { closeMenu(); if (b.dataset.starMenu) ChanX.sheet(m); else this.react(m, b.dataset.r); });
    openMenu(e, [
      canPost ? (selText ? { label: 'Ответить с цитатой', icon: 'quote', action: () => Composer.setReply(m, selText.trim().slice(0, 1024)) } : { label: 'Ответить', icon: 'reply', action: () => Composer.setReply(m) }) : null,
      canEdit ? { label: 'Изменить', icon: 'edit', action: () => Composer.setEdit(m) } : null,
      canPin ? (pinned ? { label: 'Открепить', icon: 'unpin', action: () => rpc('pin_message', { p_id: m.id, p_pin: false }).catch(er => toast(errText(er))) } : { label: 'Закрепить сообщение', icon: 'pin', action: () => this.pinDialog(m) }) : null,
      m.text ? { label: selText ? 'Копировать выделенный текст' : 'Копировать текст', icon: 'copy', action: () => copyText(selText || m.text).then(() => toast('Текст скопирован в буфер обмена.')) } : null,
      m.media && m.media.path ? { label: 'Сохранить файл', icon: 'download', action: () => downloadFile(m) } : null,
      !c.no_forwards ? { label: 'Переслать сообщение', icon: 'forward', action: () => Forward.open([m.id]) } : null,
      d.preview ? null : { label: 'Удалить сообщение', icon: 'trash', danger: true, action: () => this.deleteDialog([m]) },
      d.preview ? null : { label: 'Выделить сообщение', icon: 'select', action: () => { this.startSelect(); this.toggleSelect(msgEl); } },
    ], { top });
  },
  // служебные сообщения («Вы изменили фото», «Канал создан», подарки): удалить, как в Telegram
  serviceMenu(e, m) {
    const d = S.dialogs.get(S.active); if (!d || d.preview) return;
    const c = d.chat; const admin = d.my_role === 'owner' || d.my_role === 'admin';
    if (c.type === 'channel' && !admin) return;
    e.preventDefault();
    openMenu(e, [{ label: 'Удалить', icon: 'trash', danger: true, action: () => this.deleteDialog([m]) }]);
  },
  pendingMenu(e, m) {
    openMenu(e, [
      m.text ? { label: 'Копировать текст', icon: 'copy', action: () => copyText(m.text) } : null,
      { label: 'Отменить отправку', icon: 'trash', danger: true, action: async () => {
        const i = S.outbox.findIndex(x => x.client_id === m.client_id);
        if (i === 0 && Outbox.running) { /* currently in flight: let it finish, then delete */ }
        if (i > 0 || (i === 0)) { S.outbox.splice(i, 1); await IDB.del('outbox', m.client_id); }
        const st = store(m.chat_id); const j = st.list.indexOf(m); if (j >= 0) st.list.splice(j, 1); st.byId.delete(m.id);
        m.deleted = true; this.onMessageUpdate(m.chat_id, m);
      } },
    ]);
  },
  async pinDialog(m) {
    const d = S.dialogs.get(S.active);
    const r = await confirmBox('Закрепить это сообщение в чате?', 'Закрепить', { title: 'Закрепить сообщение', check: d.chat.type === 'channel' ? null : 'Уведомить участников', checkDefault: true });
    if (r === true || (r && r.ok)) rpc('pin_message', { p_id: m.id, p_pin: true, p_silent: !(r && r.checked) }).catch(er => toast(errText(er)));
  },
  async react(m, emoji) {
    const st = store(m.chat_id); const rs = st.reactions.get(m.id) || [];
    const same = rs.find(r => r.user_id === S.me && r.emoji === emoji);
    if (same) { st.reactions.set(m.id, rs.filter(r => r !== same)); this.onReactions(m.chat_id, m.id); await sb.from('reactions').delete().eq('message_id', m.id).eq('user_id', S.me).eq('emoji', emoji); }
    else {
      // без Premium — 1 реакция, с Premium — до 3: самая старая уступает место (сервер делает то же)
      const lim = S.profile && S.profile.premium ? 3 : 1;
      let mineList = rs.filter(r => r.user_id === S.me).sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
      const drop = new Set(mineList.slice(0, Math.max(0, mineList.length - lim + 1)));
      if (lim === 3 && drop.size && !this._r3tip) { this._r3tip = 1; }
      if (lim === 1 && mineList.length && !localStorage.getItem('mg-r3tip')) { localStorage.setItem('mg-r3tip', '1'); toast('С MonoGram Premium можно ставить до 3 реакций.'); }
      st.reactions.set(m.id, rs.filter(r => !drop.has(r)).concat([{ message_id: m.id, user_id: S.me, emoji, created_at: new Date().toISOString() }])); this.onReactions(m.chat_id, m.id);
      const { error } = await sb.from('reactions').upsert({ message_id: m.id, user_id: S.me, chat_id: m.chat_id, emoji }, { onConflict: 'message_id,user_id,emoji', ignoreDuplicates: true });
      if (error) { toast(errText(error)); }
      await loadReactions(m.chat_id, [m.id]); this.onReactions(m.chat_id, m.id);
    }
  },
  async deleteDialog(msgs) {
    const d = S.dialogs.get(S.active); const c = d.chat;
    const allMine = msgs.every(m => m.sender_id === S.me);
    const admin = d.my_role === 'owner' || d.my_role === 'admin';
    let check = null;
    if (c.type === 'private') check = `Также удалить для ${profName(S.profiles.get(d.peer_id))}`;
    else if (c.type === 'group' && (allMine || admin)) check = 'Удалить для всех участников';
    const forced = c.type === 'channel' || c.type === 'saved';
    if (c.type === 'channel' && !admin) return toast('Удалять сообщения в канале могут только администраторы.');
    const n = msgs.length;
    const r = await confirmBox(n > 1 ? `Вы точно хотите удалить ${n} ${plural(n, 'сообщение', 'сообщения', 'сообщений')}?` : 'Вы точно хотите удалить это сообщение?', 'Удалить', { danger: true, title: n > 1 ? `Удалить ${n} ${plural(n, 'сообщение', 'сообщения', 'сообщений')}` : 'Удалить сообщение', check: forced ? null : check, checkDefault: true });
    if (!(r === true || (r && r.ok))) return;
    const forAll = forced || !!(r && r.checked);
    msgs.forEach(m => { m.deleted = true; this.onMessageUpdate(m.chat_id, m); });
    this.stopSelect();
    await rpc('delete_messages', { p_ids: msgs.map(m => m.id), p_for_all: forAll }).catch(er => toast(errText(er)));
    refreshDialog(c.id);
  },

  /* ---------- selection mode ---------- */
  startSelect() {
    if (this.selecting || !this.el) return; this.selecting = true; this.selected.clear();
    this.el.classList.add('selecting');
    const bar = h(`<div class="select-bar"><button class="pillbtn" id="selFwd">${ic('forward')}<span>Переслать</span></button><button class="pillbtn red" id="selDel">${ic('trash')}<span>Удалить</span></button><button class="cancel" id="selCancel">Отмена</button></div>`);
    $('.chat-header').appendChild(bar);
    $('#selCancel').onclick = () => this.stopSelect();
    $('#selFwd').onclick = () => Forward.open([...this.selected]);
    $('#selDel').onclick = () => { const st = store(S.active); this.deleteDialog([...this.selected].map(id => st.byId.get(id)).filter(Boolean)); };
    if (S.dialogs.get(S.active).chat.no_forwards) $('#selFwd').classList.add('hidden');
    this.updateSelectBar();
  },
  stopSelect(silent) {
    if (!this.selecting) return; this.selecting = false; this.selected.clear();
    if (this.el) { this.el.classList.remove('selecting'); $$('.msg.selected', this.el).forEach(x => x.classList.remove('selected')); const b = $('.select-bar', this.el); b && b.remove(); }
  },
  toggleSelect(el) {
    const id = el.dataset.id; if (!id || id.startsWith('local-')) return;
    if (this.selected.has(id)) this.selected.delete(id); else this.selected.add(id);
    el.classList.toggle('selected', this.selected.has(id));
    if (!this.selected.size) return this.stopSelect();
    this.updateSelectBar();
  },
  updateSelectBar() {
    const n = this.selected.size; const f = $('#selFwd span'), dl = $('#selDel span');
    if (f) f.textContent = n ? `Переслать ${n}` : 'Переслать'; if (dl) dl.textContent = n ? `Удалить ${n}` : 'Удалить';
    if ($('#selFwd')) { $('#selFwd').disabled = !n; $('#selDel').disabled = !n; }
  },

  /* ---------- drag & drop ---------- */
  setupDrop() {
    const ch = $('#chat'); let depth = 0, zone = null;
    ch.addEventListener('dragenter', (e) => { if (!e.dataTransfer.types.includes('Files') || !Composer.canWrite()) return; e.preventDefault(); depth++; if (!zone) { zone = h('<div class="drop-zone">Отпустите файлы, чтобы отправить</div>'); ch.appendChild(zone); } });
    ch.addEventListener('dragover', (e) => { if (zone) e.preventDefault(); });
    ch.addEventListener('dragleave', () => { if (--depth <= 0 && zone) { zone.remove(); zone = null; depth = 0; } });
    ch.addEventListener('drop', (e) => { if (!zone) return; e.preventDefault(); zone.remove(); zone = null; depth = 0; Composer.sendFiles([...e.dataTransfer.files]); });
  },
};

async function downloadFile(m) {
  if (!m.media || !m.media.path) return;
  // файл с другого домена браузер не «скачивает», а открывает (html — как код). Поэтому:
  // сначала качаем в память и сохраняем под своим именем; если не вышло — ссылка с пометкой «скачать».
  const name = m.media.name || 'file';
  const save = (href) => { const a = document.createElement('a'); a.href = href; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
  try {
    const { data, error } = await sb.storage.from('media').download(m.media.path); if (error) throw error;
    const url = URL.createObjectURL(data); save(url); setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    try { const { data, error } = await sb.storage.from('media').createSignedUrl(m.media.path, 3600, { download: name }); if (error) throw error; save(data.signedUrl); }
    catch (e2) { toast(errText(e2)); }
  }
}
async function openByUsername(u) {
  const res = await rpc('resolve_username', { p_name: u }).catch(() => []);
  const hit = res && res[0];
  if (!hit) { modal({ title: '', noHeader: true, body: h(`<div class="alert-t">Пользователь <b>@${esc(u)}</b> не найден.</div>`), buttons: [{ label: 'OK' }] }); return; }
  if (hit.kind === 'user') return Profile.openUser(hit.id);
  UI.openPublic(hit.id);
}

/* ---------- forward dialog ---------- */
const Forward = {
  open(ids) {
    const body = h(`<div><div class="search" style="margin:0 0 8px"> ${ic('search')}<input placeholder="Поиск" id="fwdQ"></div><div class="opt" id="fwdHide"><div class="cbox">${ic('check')}</div><div class="od">Скрыть имя отправителя</div></div><div class="pick-list" id="fwdList"></div></div>`);
    let hide = false; $('#fwdHide', body).onclick = () => { hide = !hide; $('#fwdHide .cbox', body).classList.toggle('on', hide); };
    const mdl = modal({ title: 'Переслать', body, wide: false });
    const render = () => {
      const q = $('#fwdQ', body).value.toLowerCase(); const list = $('#fwdList', body); list.innerHTML = '';
      for (const d of List.sorted(false).concat(List.sorted(true))) {
        if (q && !dlgTitle(d).toLowerCase().includes(q)) continue;
        if (d.chat.type === 'channel' && d.my_role === 'member') continue;
        const el = h(`<div class="row">${dlgAva(d)}<div class="mid"><div class="top"><div class="name"><span>${esc(dlgTitle(d))}</span></div></div></div></div>`);
        el.onclick = async () => {
          mdl.close(); UI.stopSelect();
          const n = await rpc('forward_messages', { p_ids: ids, p_to: [d.chat.id], p_hide_sender: hide }).catch(e => { toast(errText(e)); return null; });
          if (n !== null) { toast(n ? `${n > 1 ? 'Сообщения пересланы' : 'Сообщение переслано'} в «${dlgTitle(d)}».` : 'Нечего пересылать.'); if (S.active === d.chat.id) { S.chats.delete(d.chat.id); UI.openChat(d.chat.id, true); } }
        };
        list.appendChild(el);
      }
      emojify(list);
    };
    $('#fwdQ', body).addEventListener('input', render); render();
  },
};

function botButton(a) {
  if (a === 'clicker') return Clicker.open();
  if (a === 'casino') return Casino.open();
  if (a === 'stars') return Stars.open();
  if (a === 'premium') return Premium.page();
}
