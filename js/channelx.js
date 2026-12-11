"use strict";
/* ================= Каналы: звёзды на посты, комментарии, группа обсуждения ================= */
const ChanX = {
  isPost(m, d) { return d && d.chat.type === 'channel' && m.kind !== 'service' && !m.pending && !(m.media && (m.media.type === 'number' || m.media.type === 'verify_offer')); },
  starChip(m) {
    if (!m.stars_total) return '';
    return `<button class="react star-react" data-star="1">${goldStar(17)}<span>${fmtNum(m.stars_total)}</span></button>`;
  },
  commentBar(m, d) {
    if (!this.isPost(m, d) || (!m.discussion_id && !d.chat.linked_chat_id)) return '';
    if (!m.discussion_id) return '';
    const n = m.replies_count || 0;
    const word = n === 0 ? 'Прокомментировать' : `${fmtNum(n)} ${plural(n, 'комментарий', 'комментария', 'комментариев')}`;
    return `<div class="cmt-bar" data-cmt="1">${ic('chat')}<span>${word}</span>${ic('right')}</div>`;
  },

  /* ---------- звёзды ---------- */
  _pend: new Map(), // message_id -> {n, timer, m}
  tap(m) {
    if (!localStorage.getItem('mg-star-ok')) return this.sheet(m);
    const p = this._pend.get(m.id) || { n: 0, m };
    if (Wallet.cents < (p.n + 1) * 100) return toast('Недостаточно звёзд.', { label: 'Пополнить', fn: () => Stars.openBot() });
    p.n++; m.stars_total = (m.stars_total || 0) + 1; UI.onMessageUpdate(m.chat_id, m);
    const el = $(`#hist [data-id="${CSS.escape(m.id)}"] .star-react`);
    if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); const f = h(`<span class="star-float">+${p.n}</span>`); el.appendChild(f); setTimeout(() => f.remove(), 800); }
    clearTimeout(p.timer); p.timer = setTimeout(() => this.flush(m.id), 800); this._pend.set(m.id, p);
  },
  async flush(id) {
    const p = this._pend.get(id); if (!p) return; this._pend.delete(id);
    try { const r = await rpc('send_star_reaction', { p_message: id, p_stars: p.n }); Wallet.set(r.balance); p.m.stars_total = r.total; UI.onMessageUpdate(p.m.chat_id, p.m); }
    catch (e) { p.m.stars_total = Math.max(0, (p.m.stars_total || 0) - p.n); UI.onMessageUpdate(p.m.chat_id, p.m); toast(errText(e)); }
  },
  async sheet(m) {
    const d = S.dialogs.get(m.chat_id); const title = d ? d.chat.title : 'канал';
    let sel = 10;
    const presets = [1, 10, 50, 100, 500, 1000, 2500, 5000];
    const body = h(`<div class="gift-pick sr-sheet"><div class="prem-hero">${sparkles(12, true)}<div class="big">${goldStar(64)}</div></div>
      <h2>Звёзды для поста</h2><p>Поддержите канал <b>${esc(title)}</b>. Звёзды получит владелец канала.</p>
      <div class="amt-grid four">${presets.map(a => `<button class="amt" data-a="${a}">${goldStar(16)}<b>${fmtNum(a)}</b></button>`).join('')}</div>
      <div class="gf-custom"><input id="srAmt" type="text" inputmode="numeric" placeholder="Своя сумма (1 – 10 000)" maxlength="5"></div>
      <div class="sr-top" id="srTop"></div>
      <div class="bal-line">Ваш баланс: ${goldStar(14)} <span data-balance>${stars(Wallet.cents)}</span></div>
      <button class="bigbtn gold" id="srGo"></button></div>`);
    const go = $('#srGo', body), amt = $('#srAmt', body);
    const paint = () => { go.textContent = `Отправить ${fmtNum(sel)} ⭐`; go.disabled = !(sel >= 1 && sel <= 10000); body.querySelectorAll('.amt').forEach(x => x.classList.toggle('on', +x.dataset.a === sel)); };
    body.querySelectorAll('.amt').forEach(b => b.onclick = () => { sel = +b.dataset.a; amt.value = ''; paint(); });
    amt.addEventListener('input', () => { amt.value = amt.value.replace(/\D/g, ''); sel = +amt.value || 10; paint(); }); paint();
    const mdl = modal({ title: '', body });
    rpc('star_reactors', { p_message: m.id }).then(async rows => {
      if (!rows || !rows.length) return; await loadProfiles(rows.map(r => r.user_id));
      const box = $('#srTop', body); if (!box) return;
      box.innerHTML = `<div class="sr-h">Топ поддержавших</div><div class="sr-list">${rows.slice(0, 6).map(r => { const p = S.profiles.get(r.user_id); return `<div class="sr-u">${avaHtml('user', p, 44)}<div class="sr-n">${esc(profName(p) || '—')}</div><div class="sr-s">${goldStar(11)} ${fmtNum(r.stars)}</div></div>`; }).join('')}</div>`;
      emojify(box);
    }).catch(() => { });
    go.onclick = async () => {
      if (Wallet.cents < sel * 100) return toast('Недостаточно звёзд.', { label: 'Пополнить', fn: () => { mdl.close(); Stars.openBot(); } });
      go.disabled = true;
      try {
        const r = await rpc('send_star_reaction', { p_message: m.id, p_stars: sel });
        localStorage.setItem('mg-star-ok', '1'); Wallet.set(r.balance); m.stars_total = r.total; UI.onMessageUpdate(m.chat_id, m);
        mdl.close(); celebrate(); toast(`Вы отправили ${fmtNum(sel)} ⭐`);
      } catch (e) { go.disabled = false; toast(errText(e)); }
    };
  },

  /* ---------- комментарии ---------- */
  async comments(m) {
    let data; try { data = await rpc('get_comments', { p_post: m.id }); } catch (e) { return toast(errText(e)); }
    if (!data.enabled) return toast('Комментарии к этому посту выключены.');
    const d = S.dialogs.get(m.chat_id);
    const list = [...data.messages]; let last = list.length ? list[list.length - 1].seq : 0, timer, closed = false;
    const body = h(`<div class="cm-wrap"><div class="cm-post"><div class="cm-pt">${esc(d ? d.chat.title : '')}</div><div class="cm-px">${m.text ? renderText(m.text, m.entities) : esc(msgPreviewText(m))}</div></div>
      <div class="cm-list" id="cmList"></div>
      <div class="cm-input"><textarea id="cmIn" rows="1" maxlength="4096" placeholder="Комментарий…"></textarea><button class="ibtn" id="cmSend">${ic('send')}</button></div></div>`);
    const box = $('#cmList', body), inp = $('#cmIn', body);
    const item = (c) => { const p = S.profiles.get(c.sender_id); return `<div class="cm-item ${c.pending ? 'pending' : ''}" data-cid="${esc(c.id)}">${avaHtml('user', p, 34)}<div class="cm-b"><div class="cm-n nc${p ? (p.name_color ?? colorIndex(p.id)) : 0}" data-user="${c.sender_id}">${esc(profName(p) || '…')}${badges(p)}</div><div class="cm-t">${renderText(c.text, c.entities)}</div></div><span class="cm-tm">${c.pending ? '🕓' : hm(c.created_at)}</span></div>`; };
    const draw = async (scroll) => {
      await loadProfiles([...new Set(list.map(c => c.sender_id).filter(Boolean))]);
      // только разница: старые комментарии не перерисовываются и не мигают
      const html = list.length ? list.map(item).join('') : `<div class="cm-empty">Комментариев пока нет.<br>Будьте первым!</div>`;
      if (box._h !== html) { box._h = html; morphHtml(box, html); }
      if (scroll) box.scrollTop = box.scrollHeight;
    };
    const setCount = (n) => { m.replies_count = n; UI.onMessageUpdate(m.chat_id, m); mdl.setTitle && mdl.setTitle(`${fmtNum(n)} ${plural(n, 'комментарий', 'комментария', 'комментариев')}`); };
    const mdl = modal({ title: 'Комментарии', body, wide: false, onClose: () => { closed = true; clearInterval(timer); } });
    box.onclick = (e) => { const u = e.target.closest('[data-user]'); if (u) Profile.openUser(u.dataset.user); };
    await draw(true);
    const poll = async () => {
      if (closed) return;
      try {
        const r = await rpc('get_comments', { p_post: m.id, p_after: last || null });
        const fresh = (r.messages || []).filter(c => !list.some(x => x.id === c.id || (x.pending && x.client_id === c.client_id)));
        for (const c of r.messages || []) { const i = list.findIndex(x => x.pending && x.client_id === c.client_id); if (i >= 0) list[i] = c; }
        if (fresh.length) list.push(...fresh);
        if ((r.messages || []).length) { last = Math.max(last, ...r.messages.map(c => c.seq)); const atEnd = box.scrollTop + box.clientHeight > box.scrollHeight - 40; await draw(atEnd); }
        if (r.count != null && r.count !== m.replies_count) setCount(r.count);
      } catch (e) { }
    };
    timer = setInterval(poll, 3000);
    const send = async () => {
      const text = inp.value.trim(); if (!text) return; inp.value = ''; inp.style.height = '';
      const c = { id: 'p-' + uuid(), client_id: uuid(), sender_id: S.me, text, entities: [], created_at: new Date(Clock.now()).toISOString(), pending: true };
      list.push(c); await draw(true);
      for (let i = 0; i < 20 && !closed; i++) {
        try { await rpc('send_comment', { p_post: m.id, p_client_id: c.client_id, p_text: text }); break; }
        catch (e) { if (/COMMENTS_DISABLED|EMPTY/.test(errText(e))) { toast(errText(e)); list.splice(list.indexOf(c), 1); draw(); return; } await new Promise(r => setTimeout(r, 1500)); }
      }
      poll();
    };
    $('#cmSend', body).onclick = send;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.repeat) { e.preventDefault(); send(); } });
    inp.addEventListener('input', () => { inp.style.height = ''; inp.style.height = Math.min(120, inp.scrollHeight) + 'px'; });
    setTimeout(() => inp.focus({ preventScroll: true }), 360);
  },

  /* ---------- настройки канала ---------- */
  settingsRows(c, d) {
    const rows = [];
    if (c.type !== 'channel') return rows;
    if (d.my_role === 'owner' || d.my_role === 'admin') {
      const g = c.linked_chat_id && S.dialogs.get(c.linked_chat_id);
      const r = h(`<div class="opt">${ic('chat')}<div class="od">Обсуждение<small>${g ? esc(g.chat.title) : c.linked_chat_id ? 'Группа привязана' : 'Добавить группу для комментариев'}</small></div>${ic('right')}</div>`);
      r.onclick = () => this.discussion(c); rows.push(r);
    }
    if (d.my_role === 'owner') {
      const r = h(`<div class="opt">${goldStar(20)}<div class="od">Звёзды канала<small id="chStarsSub">Звёзды за посты и вывод</small></div>${ic('right')}</div>`);
      r.onclick = () => this.channelStars(c);
      rpc('channel_stars', { p_chat: c.id }).then(w => { const s = $('#chStarsSub', r); if (s) s.textContent = `На балансе ${stars(w.cents)} ⭐`; }).catch(() => { });
      rows.push(r);
    }
    return rows;
  },
  discussion(c) {
    const groups = [...S.dialogs.values()].filter(x => x.chat.type === 'group' && (x.my_role === 'owner' || x.my_role === 'admin') && (!x.chat.linked_chat_id || x.chat.linked_chat_id === c.id));
    const body = h(`<div><div class="hint" style="margin:0 0 10px">Выберите группу: новые посты будут попадать в неё, а под постами появится кнопка «Комментарии». Писать комментарии можно без вступления в группу.</div><div class="pick-list" id="dsList"></div></div>`);
    const mdl = modal({ title: 'Обсуждение', body });
    const list = $('#dsList', body);
    const pick = async (gid) => {
      try { await rpc('set_discussion', { p_channel: c.id, p_group: gid }); c.linked_chat_id = gid; mdl.close(); toast(gid ? 'Группа привязана. Комментарии включены для новых постов.' : 'Группа отвязана.'); UI.onChatUpdate && UI.onChatUpdate(c.id); }
      catch (e) { toast(errText(e)); }
    };
    for (const g of groups) {
      const el = h(`<div class="row">${avaHtml('chat', g.chat)}<div class="mid"><div class="top"><div class="name"><span>${esc(g.chat.title)}</span></div></div><div class="bot"><div class="sub">${g.chat.linked_chat_id === c.id ? 'привязана сейчас' : fmtNum(g.chat.members_count || 0) + ' участн.'}</div></div></div></div>`);
      el.onclick = () => pick(g.chat.id); list.appendChild(el);
    }
    if (!groups.length) list.appendChild(h('<div class="hint">У вас нет групп, где вы владелец или админ. Создайте группу в меню и вернитесь сюда.</div>'));
    if (c.linked_chat_id) { const un = h(`<div class="opt danger">${ic('trash')}<div class="od">Отвязать группу</div></div>`); un.onclick = () => pick(null); body.appendChild(un); }
    emojify(list);
  },
  async channelStars(c) {
    let w; try { w = await rpc('channel_stars', { p_chat: c.id }); } catch (e) { return toast(errText(e)); }
    const body = h(`<div class="gift-pick"><div class="prem-hero">${sparkles(12, true)}<div class="big">${goldStar(64)}</div></div>
      <h2>${goldStar(22)} <span id="csBal">${stars(w.cents)}</span></h2><p>Звёзды, которые подписчики поставили на посты <b>${esc(c.title)}</b>. Всего получено: ${fmtNum(Math.floor(w.total / 100))} ⭐</p>
      <button class="bigbtn gold" id="csGo">Вывести себе</button><div class="hint" style="text-align:center">Звёзды придут на ваш баланс сразу, без комиссии.</div></div>`);
    const mdl = modal({ title: 'Звёзды канала', body });
    const go = $('#csGo', body); go.disabled = w.cents < 100;
    go.onclick = async () => {
      go.disabled = true;
      try { const r = await rpc('withdraw_channel_stars', { p_chat: c.id }); Wallet.set(r.balance); $('#csBal', body).textContent = stars(r.left); celebrate(); toast('Звёзды выведены на ваш баланс.'); }
      catch (e) { go.disabled = false; toast(errText(e)); }
    };
  },
};
