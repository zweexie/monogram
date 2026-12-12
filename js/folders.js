"use strict";
/* ================= Папки с чатами ================= */
const FOLDER_ICONS = ['folder', 'chat', 'user', 'users', 'megaphone', 'star', 'bookmark', 'unread', 'bell', 'gift', 'cake', 'phone', 'at', 'lock', 'key', 'moon', 'sun', 'palette', 'photo', 'file', 'link', 'calendar', 'hand', 'settings'];
const FOLDER_TYPES = [
  ['include_contacts', 'Контакты', 'user'], ['include_non_contacts', 'Не контакты', 'addcontact'],
  ['include_groups', 'Группы', 'users'], ['include_channels', 'Каналы', 'megaphone'],
];
const FOLDER_EXCL = [['exclude_muted', 'Без уведомлений', 'belloff'], ['exclude_read', 'Прочитанные', 'read'], ['exclude_archived', 'Архивированные', 'archive']];
const TAG_COLORS = ['#e35b5b', '#e8933a', '#c9a227', '#3bae62', '#2fa6c4', '#3f7be8', '#8a5be8', '#d3589c'];

const Folders = {
  list: [], active: null, ch: null,
  async init() {
    await this.load();
    try { this.active = sessionStorage.getItem('mg_folder') || null; } catch { }
    if (this.active && !this.get(this.active)) this.active = null;
    this.ch = sb.channel('mg-folders').on('postgres_changes', { event: '*', schema: 'public', table: 'folders', filter: 'owner_id=eq.' + S.me }, debounce(() => this.load().then(() => List.schedule()), 150)).subscribe();
    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || !/^[1-9]$/.test(e.key) || !this.list.length) return;
      const all = [null, ...this.list.map(f => f.id)], id = all[+e.key - 1];
      if (id === undefined) return; e.preventDefault(); this.select(id);
    });
  },
  async load() {
    const { data, error } = await sb.from('folders').select('*').order('sort').order('created_at');
    if (error) return;
    this.list = data || [];
    if (this.active && !this.get(this.active)) this.select(null, true);
    this.layout();
  },
  get(id) { return this.list.find(f => f.id === id); },
  cur() { return this.active ? this.get(this.active) || null : null; },
  select(id, silent) {
    if (this.active === id && !silent) { $('#leftBody') && $('#leftBody').scrollTo({ top: 0, behavior: 'smooth' }); return; }
    this.active = id; S.archiveView = false;
    try { id ? sessionStorage.setItem('mg_folder', id) : sessionStorage.removeItem('mg_folder'); } catch { }
    const body = $('#leftBody'); if (body) { body.classList.remove('f-swap'); void body.offsetWidth; body.classList.add('f-swap'); body.scrollTop = 0; }
    List.render();
  },
  /* ---------- фильтр ---------- */
  match(f, d) {
    const id = d.chat.id, p = d.prefs || {}, t = d.chat.type;
    if (p.hidden) return false;
    if ((f.excluded || []).includes(id)) return false;
    if ((f.included || []).includes(id) || (f.pinned || []).includes(id)) return true;
    if (f.exclude_muted && isMuted(d)) return false;
    if (f.exclude_read && !((d.unread_count || 0) > 0 || p.marked_unread || d.unread_mentions)) return false;
    if (f.exclude_archived && p.archived) return false;
    if (t === 'private') { const pr = S.profiles.get(d.peer_id) || {}; return pr.is_contact ? !!f.include_contacts : !!f.include_non_contacts; }
    if (t === 'group') return !!f.include_groups;
    if (t === 'channel') return !!f.include_channels;
    return false;
  },
  chats(f) {
    const pins = f.pinned || [];
    const all = [...S.dialogs.values()].filter(d => this.match(f, d) && !dlgUnused(d));
    const time = (d) => (S.outboxTime && S.outboxTime[d.chat.id]) || d.chat.last_message_at || d.chat.created_at || '';
    return all.sort((a, b) => {
      const ia = pins.indexOf(a.chat.id), ib = pins.indexOf(b.chat.id);
      if (ia >= 0 && ib < 0) return -1; if (ib >= 0 && ia < 0) return 1; if (ia >= 0 && ib >= 0) return ia - ib;
      return time(b).localeCompare(time(a));
    });
  },
  count(f) { let n = 0; for (const d of S.dialogs.values()) if (this.match(f, d)) n++; return n; },
  unread(f) {
    let n = 0, loud = 0;
    for (const d of S.dialogs.values()) {
      if (f ? !this.match(f, d) : (d.prefs && (d.prefs.archived || d.prefs.hidden))) continue;
      if ((d.unread_count || 0) > 0 || (d.prefs && d.prefs.marked_unread)) { n++; if (!isMuted(d)) loud++; }
    }
    return { n, muted: n > 0 && loud === 0 };
  },
  isPinned(f, chatId) { return (f.pinned || []).includes(chatId); },
  tagsFor(d) {
    if (!setting('folderTags') || !(S.profile && S.profile.premium)) return '';
    const cur = this.active;
    return this.list.filter(f => f.id !== cur && this.match(f, d)).slice(0, 3)
      .map(f => `<span class="f-tag" style="--tc:${this.color(f)}">${esc(f.title)}</span>`).join('');
  },
  color(f) { let hsh = 0; for (const ch of f.id) hsh = (hsh * 31 + ch.charCodeAt(0)) | 0; return TAG_COLORS[Math.abs(hsh) % TAG_COLORS.length]; },
  iconHtml(icon, size) { return !icon || ICONS[icon] ? ic(icon || 'folder') : `<span class="f-emo" style="font-size:${size || 22}px">${esc(icon)}</span>`; },

  /* ---------- вкладки ---------- */
  layout() {
    const left = $('#left'); if (!left) return;
    const has = this.list.length > 0, pos = setting('foldersPos') || 'left';
    left.classList.toggle('has-rail', has && pos === 'left');
    left.classList.toggle('has-ftabs', has && pos === 'top');
    left.dataset.fview = setting('foldersView') || 'default';
    this.renderTabs();
  },
  tabItems() {
    return [{ id: null, title: 'Все чаты', icon: null }, ...this.list.map(f => ({ id: f.id, title: f.title, icon: f.icon, f }))];
  },
  renderTabs() {
    const left = $('#left'); if (!left) return;
    const rail = $('#frail'), top = $('#ftabs');
    const pos = setting('foldersPos') || 'left';
    const has = this.list.length > 0;
    if (!has) { rail.innerHTML = ''; top.innerHTML = ''; return; }
    const items = this.tabItems();
    const badge = (it) => { const u = this.unread(it.f || null); return u.n ? `<span class="f-badge ${u.muted ? 'muted' : ''}">${fmtNum(u.n)}</span>` : ''; };
    if (pos === 'left') {
      const html = items.map(it => `<button class="f-item ${this.active === it.id ? 'on' : ''}" data-fid="${it.id || ''}"><span class="f-ic">${it.id ? this.iconHtml(it.icon, 24) : ic('chat')}${badge(it)}</span><span class="f-t">${esc(it.title)}</span></button>`).join('')
        + `<button class="f-item f-edit" data-fedit="1"><span class="f-ic">${ic('edit')}</span><span class="f-t">Изм.</span></button>`;
      if (rail._html !== html) { morphHtml(rail, html); rail._html = html; this.bindTabs(rail); }
      top.innerHTML = ''; top._html = '';
    } else {
      const html = `<div class="ft-scroll">${items.map(it => `<button class="ft-item ${this.active === it.id ? 'on' : ''}" data-fid="${it.id || ''}">${it.id && setting('foldersView') === 'icons' ? `<span class="ft-ic">${this.iconHtml(it.icon, 16)}</span>` : ''}<span>${esc(it.title)}</span>${badge(it)}</button>`).join('')}<i class="ft-ind"></i></div>`;
      if (top._html !== html) { morphHtml(top, html); top._html = html; this.bindTabs(top); }
      rail.innerHTML = ''; rail._html = '';
      requestAnimationFrame(() => this.moveInd());
    }
  },
  moveInd() {
    const top = $('#ftabs'); if (!top) return;
    const on = $('.ft-item.on', top), ind = $('.ft-ind', top); if (!on || !ind) return;
    ind.style.width = (on.offsetWidth - 16) + 'px'; ind.style.transform = `translateX(${on.offsetLeft + 8}px)`;
    const sc = $('.ft-scroll', top); if (sc && (on.offsetLeft < sc.scrollLeft || on.offsetLeft + on.offsetWidth > sc.scrollLeft + sc.clientWidth)) sc.scrollTo({ left: on.offsetLeft - 40, behavior: 'smooth' });
  },
  bindTabs(root) {
    root.querySelectorAll('[data-fid]').forEach(b => {
      const id = b.dataset.fid || null;
      b.onclick = () => { if (List.inSearch()) List.clearSearch(); this.select(id); };
      b.oncontextmenu = (e) => this.tabMenu(e, id);
    });
    const ed = root.querySelector('[data-fedit]'); if (ed) ed.onclick = () => this.settings();
    const sc = $('.ft-scroll', root); if (sc) sc.onwheel = (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { sc.scrollLeft += e.deltaY; e.preventDefault(); } };
  },
  tabMenu(e, id) {
    const f = id ? this.get(id) : null;
    const u = this.unread(f);
    openMenu(e, [
      f ? { label: 'Изменить папку', icon: 'edit', action: () => this.edit(f) } : { label: 'Изменить папки', icon: 'folder', action: () => this.settings() },
      u.n ? { label: 'Пометить как прочитанные', icon: 'read', action: () => this.readAll(f) } : null,
      f ? '-' : null,
      f ? { label: 'Удалить папку', icon: 'trash', danger: true, action: () => this.remove(f) } : null,
    ]);
  },
  async readAll(f) {
    const ds = [...S.dialogs.values()].filter(d => (f ? this.match(f, d) : !(d.prefs && d.prefs.archived)) && ((d.unread_count || 0) > 0 || (d.prefs && d.prefs.marked_unread)));
    for (const d of ds) { if (d.prefs && d.prefs.marked_unread) Actions.prefs(d.chat.id, { marked_unread: false }).catch(() => { }); Actions.markRead(d.chat.id); }
  },

  /* ---------- CRUD ---------- */
  async save(f) {
    const row = {
      title: f.title, icon: f.icon || 'folder', include_contacts: !!f.include_contacts, include_non_contacts: !!f.include_non_contacts,
      include_groups: !!f.include_groups, include_channels: !!f.include_channels, exclude_muted: !!f.exclude_muted, exclude_read: !!f.exclude_read,
      exclude_archived: !!f.exclude_archived, included: f.included || [], excluded: f.excluded || [], pinned: f.pinned || [],
    };
    let res;
    if (f.id) res = await sb.from('folders').update(row).eq('id', f.id).select().single();
    else res = await sb.from('folders').insert({ ...row, owner_id: S.me, sort: Math.max(0, ...this.list.map(x => x.sort || 0)) + 1 }).select().single();
    if (res.error) throw res.error;
    const i = this.list.findIndex(x => x.id === res.data.id);
    if (i >= 0) this.list[i] = res.data; else this.list.push(res.data);
    this.layout(); List.schedule();
    return res.data;
  },
  async patch(f, patch) {
    const old = { ...f }; Object.assign(f, patch); this.layout(); List.schedule();
    const { error } = await sb.from('folders').update(patch).eq('id', f.id);
    if (error) { Object.assign(f, old); this.layout(); List.schedule(); toast(errText(error)); }
  },
  async remove(f, after) {
    if (!(await confirmBox(`Удалить папку «${f.title}»? Чаты из неё никуда не денутся.`, 'Удалить', { danger: true, title: 'Удалить папку' }))) return;
    const { error } = await sb.from('folders').delete().eq('id', f.id);
    if (error) return toast(errText(error));
    this.list = this.list.filter(x => x.id !== f.id);
    if (this.active === f.id) this.select(null, true);
    this.layout(); List.schedule(); after && after();
  },
  async reorder(ids) {
    ids.forEach((id, i) => { const f = this.get(id); if (f) f.sort = i + 1; });
    this.list.sort((a, b) => a.sort - b.sort); this.layout();
    for (const id of ids) { const f = this.get(id); sb.from('folders').update({ sort: f.sort }).eq('id', id).then(({ error }) => error && toast(errText(error))); }
  },
  /* чат в папке: «Добавить в папку» */
  toggleChat(f, chatId) {
    const inc = new Set(f.included || []), exc = new Set(f.excluded || []);
    if (this.match(f, S.dialogs.get(chatId))) { inc.delete(chatId); const p = (f.pinned || []).filter(x => x !== chatId); const tmp = { ...f, included: [...inc], pinned: p }; if (this.match(tmp, S.dialogs.get(chatId))) exc.add(chatId); this.patch(f, { included: [...inc], excluded: [...exc], pinned: p }); toast(`Чат удалён из папки «${f.title}».`); }
    else { exc.delete(chatId); inc.add(chatId); this.patch(f, { included: [...inc], excluded: [...exc] }); toast(`Чат добавлен в папку «${f.title}».`); }
  },
  menuItems(chatId) {
    const d = S.dialogs.get(chatId); const cur = this.cur();
    const sub = () => [
      ...this.list.map(f => ({ label: f.title, icon: 'folder', checked: this.match(f, d), action: () => this.toggleChat(f, chatId) })),
      this.list.length ? '-' : null,
      this.list.length < 10 ? { label: 'Создать новую папку', icon: 'folderplus', action: () => this.edit(null, { included: [chatId] }) } : null,
    ];
    return [
      { label: 'Добавить в папку', icon: 'folder', sub },
      cur && this.match(cur, d) ? { label: `Убрать из «${cur.title}»`, icon: 'folder', action: () => this.toggleChat(cur, chatId) } : null,
    ];
  },
  pinInFolder(f, chatId, on) {
    const p = (f.pinned || []).filter(x => x !== chatId);
    if (on) p.unshift(chatId);
    this.patch(f, { pinned: p });
  },

  /* ---------- настройки «Папки с чатами» ---------- */
  settings() {
    const body = h(`<div class="fset">
      <div class="f-hero"><div class="f-hero-ic">${folderArt()}</div><div class="hint">Вы можете создать папки с нужными чатами и переключаться между ними.</div></div>
      <div class="sec-title">Мои папки</div><div id="fsList"></div>
      <div class="opt" id="fsNew"><span class="f-plus">${ic('plus')}</span><div class="od" style="color:var(--accent);font-weight:600">Создать новую папку</div></div>
      <div id="fsRec"></div>
      <div class="sec-sep"></div>
      <div class="opt" id="fsTags"><div class="od">Теги для чатов</div><span class="switch ${setting('folderTags') ? 'on' : ''}"></span></div>
      <div class="hint">Названия папок отображаются рядом с чатами только с MonoGram Premium.</div>
      <div class="sec-title">Расположение вкладок</div><div id="fsPos"></div>
      <div class="sec-title">Отображение вкладок</div><div id="fsView"></div>
    </div>`);
    const mdl = modal({ title: 'Папки с чатами', body, back: () => Settings.main() });
    const paint = () => {
      const box = $('#fsList', body); box.innerHTML = '';
      if (!this.list.length) box.appendChild(h('<div class="hint" style="padding:2px 0 6px">Пока нет ни одной папки.</div>'));
      this.list.forEach((f) => {
        const n = this.count(f);
        const el = h(`<div class="opt f-row" data-id="${f.id}"><span class="f-grip">${ic('menu')}</span><span class="f-ic2">${this.iconHtml(f.icon, 20)}</span><div class="od">${esc(f.title)}<small>${n ? `${n} ${plural(n, 'чат', 'чата', 'чатов')}` : 'нет чатов'}</small></div><button class="ibtn" title="Удалить">${ic('trash')}</button></div>`);
        el.onclick = (e) => { if (e.target.closest('.ibtn') || e.target.closest('.f-grip')) return; mdl.close(); this.edit(f, null, () => this.settings()); };
        $('.ibtn', el).onclick = (e) => { e.stopPropagation(); this.remove(f, paint); };
        $('.f-grip', el).addEventListener('pointerdown', (e) => this.dragRow(e, el, box, paint));
        box.appendChild(el);
      });
      emojify(box);
      const rec = $('#fsRec', body); rec.innerHTML = '';
      const recs = [
        { title: 'Новые', desc: 'Чаты с новыми сообщениями.', icon: 'unread', include_contacts: true, include_non_contacts: true, include_groups: true, include_channels: true, exclude_read: true },
        { title: 'Личные', desc: 'Сообщения из личных чатов.', icon: 'user', include_contacts: true, include_non_contacts: true },
      ].filter(r => !this.list.some(f => f.title.toLowerCase() === r.title.toLowerCase()));
      if (recs.length && this.list.length < 10) {
        rec.appendChild(h('<div class="sec-title">Рекомендуемые папки</div>'));
        for (const r of recs) {
          const el = h(`<div class="opt f-rec"><div class="od">${esc(r.title)}<small>${esc(r.desc)}</small></div><button class="pill-btn">Добавить</button></div>`);
          $('button', el).onclick = async (e) => { e.stopPropagation(); const { desc, ...f } = r; try { await this.save(f); paint(); } catch (er) { toast(errText(er)); } };
          rec.appendChild(el);
        }
      }
    };
    paint();
    $('#fsNew', body).onclick = () => { if (this.list.length >= 10) return toast('Можно создать не больше 10 папок.'); mdl.close(); this.edit(null, null, () => this.settings()); };
    const tg = $('#fsTags', body);
    tg.onclick = () => {
      if (!(S.profile && S.profile.premium)) { toast('Теги для чатов доступны с MonoGram Premium.', { label: 'Подробнее', fn: () => { mdl.close(); Premium.page(); } }); return; }
      setSetting('folderTags', !setting('folderTags')); $('.switch', tg).classList.toggle('on', !!setting('folderTags')); List.schedule();
    };
    const radios = (box, key, opts, def) => {
      const els = opts.map(([v, l]) => { const el = h(`<div class="opt"><div class="radio ${(setting(key) || def) === v ? 'on' : ''}"></div><div class="od">${l}</div></div>`); el.onclick = () => { setSetting(key, v); els.forEach(x => $('.radio', x).classList.toggle('on', x === el)); this.layout(); }; $(box, body).appendChild(el); return el; });
    };
    radios('#fsPos', 'foldersPos', [['left', 'Слева от чатов'], ['top', 'Над чатами']], 'left');
    radios('#fsView', 'foldersView', [['default', 'По умолчанию'], ['titles', 'Только названия'], ['icons', 'Названия и значки']], 'default');
  },
  dragRow(e, el, box, paint) {
    e.preventDefault(); e.stopPropagation();
    const rows = [...box.querySelectorAll('.f-row')], idx = rows.indexOf(el), hgt = el.offsetHeight, y0 = e.clientY;
    let target = idx;
    el.classList.add('f-drag'); el.setPointerCapture && el.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const dy = ev.clientY - y0; el.style.transform = `translateY(${dy}px)`;
      target = Math.max(0, Math.min(rows.length - 1, idx + Math.round(dy / hgt)));
      rows.forEach((r, i) => { if (r === el) return; let s = 0; if (idx < target && i > idx && i <= target) s = -hgt; if (idx > target && i < idx && i >= target) s = hgt; r.style.transform = s ? `translateY(${s}px)` : ''; });
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      rows.forEach(r => { r.style.transform = ''; }); el.classList.remove('f-drag');
      if (target !== idx) { const ids = rows.map(r => r.dataset.id); ids.splice(target, 0, ids.splice(idx, 1)[0]); this.reorder(ids); }
      paint();
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  },

  /* ---------- редактор папки ---------- */
  edit(f, preset, after) {
    const isNew = !f;
    const st = f ? JSON.parse(JSON.stringify(f)) : { title: '', icon: 'folder', included: [], excluded: [], pinned: [], ...(preset || {}) };
    const body = h(`<div class="fedit">
      <div class="fe-name"><button class="fe-icbtn" id="feIc" title="Значок"></button><div class="field" style="flex:1;margin:0"><input id="feTitle" maxlength="12" placeholder=" " value="${esc(st.title)}"><label>Название папки</label></div></div>
      <div class="sec-title">Включённые чаты</div>
      <div class="opt" id="feAddInc"><span class="f-plus">${ic('plus')}</span><div class="od" style="color:var(--accent);font-weight:600">Добавить чаты</div></div>
      <div id="feInc"></div>
      <div class="hint">Выберите группы чатов или отдельные чаты, которые будут показаны в этой папке.</div>
      <div class="sec-title">Исключённые чаты</div>
      <div class="opt" id="feAddExc"><span class="f-plus">${ic('plus')}</span><div class="od" style="color:var(--accent);font-weight:600">Исключить чаты</div></div>
      <div id="feExc"></div>
      <div class="hint">Выберите группы чатов или отдельные чаты, которые никогда не будут показаны в этой папке.</div>
    </div>`);
    const paintIc = () => { const b = $('#feIc', body); b.innerHTML = this.iconHtml(st.icon, 22); emojify(b); };
    const chatRow = (id, onRm) => {
      const d = S.dialogs.get(id); if (!d) return null;
      const el = h(`<div class="opt fe-chat">${dlgAva(d, 36)}<div class="od">${esc(dlgTitle(d))}</div><button class="ibtn">${ic('close')}</button></div>`);
      $('button', el).onclick = onRm; return el;
    };
    const typeRow = (icn, label, onRm) => { const el = h(`<div class="opt fe-chat"><span class="fe-type">${ic(icn)}</span><div class="od">${label}</div><button class="ibtn">${ic('close')}</button></div>`); $('button', el).onclick = onRm; return el; };
    const paintLists = () => {
      const inc = $('#feInc', body), exc = $('#feExc', body); inc.innerHTML = ''; exc.innerHTML = '';
      FOLDER_TYPES.forEach(([k, l, icn]) => { if (st[k]) inc.appendChild(typeRow(icn, l, () => { st[k] = false; paintLists(); })); });
      [...new Set([...(st.pinned || []), ...(st.included || [])])].forEach(id => { const r = chatRow(id, () => { st.included = st.included.filter(x => x !== id); st.pinned = (st.pinned || []).filter(x => x !== id); paintLists(); }); r && inc.appendChild(r); });
      FOLDER_EXCL.forEach(([k, l, icn]) => { if (st[k]) exc.appendChild(typeRow(icn, l, () => { st[k] = false; paintLists(); })); });
      (st.excluded || []).forEach(id => { const r = chatRow(id, () => { st.excluded = st.excluded.filter(x => x !== id); paintLists(); }); r && exc.appendChild(r); });
      emojify(inc); emojify(exc);
    };
    paintIc(); paintLists();
    const titleInp = $('#feTitle', body);
    titleInp.oninput = () => { st.title = titleInp.value; };
    $('#feIc', body).onclick = (e) => {
      const grid = h(`<div class="fe-icons">${FOLDER_ICONS.map(i => `<button data-i="${esc(i)}" class="${st.icon === i ? 'on' : ''}">${this.iconHtml(i, 22)}</button>`).join('')}</div>`);
      grid.querySelectorAll('button').forEach(b => b.onclick = (ev) => { ev.stopPropagation(); st.icon = b.dataset.i; closeMenu(); paintIc(); });
      openMenu(null, [], { top: grid, anchor: $('#feIc', body) });
    };
    $('#feAddInc', body).onclick = () => this.pickChats('include', st, paintLists);
    $('#feAddExc', body).onclick = () => this.pickChats('exclude', st, paintLists);
    const buttons = [
      { label: 'Отмена', action: () => { after && after(); } },
      {
        label: isNew ? 'Создать' : 'Сохранить', action: async () => {
          st.title = titleInp.value.trim();
          if (!st.title) { titleInp.focus(); titleInp.closest('.field').classList.add('shake'); setTimeout(() => titleInp.closest('.field').classList.remove('shake'), 400); return false; }
          const anyInc = FOLDER_TYPES.some(([k]) => st[k]) || (st.included || []).length || (st.pinned || []).length;
          if (!anyInc) { toast('Добавьте в папку хотя бы один чат или тип чатов.'); return false; }
          const saved = await this.save(st);
          if (isNew && !after) this.select(saved.id);
          after && setTimeout(after, 0);
        }
      },
    ];
    const mdl = modal({ title: isNew ? 'Новая папка' : 'Изменить папку', body, buttons, back: after || undefined });
    if (!isNew) {
      const del = h(`<div class="opt danger" style="margin-top:6px">${ic('trash')}<div class="od">Удалить папку</div></div>`);
      del.onclick = () => this.remove(this.get(f.id) || f, () => { mdl.close(); after && after(); });
      body.appendChild(del);
    }
  },
  pickChats(mode, st, done) {
    const types = mode === 'include' ? FOLDER_TYPES : FOLDER_EXCL;
    const key = mode === 'include' ? 'included' : 'excluded';
    const flags = Object.fromEntries(types.map(([k]) => [k, !!st[k]]));
    const sel = new Set(mode === 'include' ? [...(st.included || []), ...(st.pinned || [])] : (st.excluded || []));
    const body = h(`<div class="fpick"><div class="sec-title" style="margin-top:0">Типы чатов</div><div id="fpTypes"></div><div class="sec-title">Чаты</div><div class="search" style="margin:4px 0 8px">${ic('search')}<input id="fpQ" placeholder="Поиск" autocomplete="off"></div><div class="pick-list" id="fpList"></div></div>`);
    types.forEach(([k, l, icn]) => {
      const el = h(`<div class="opt"><span class="fe-type">${ic(icn)}</span><div class="od">${l}</div><div class="cbox ${flags[k] ? 'on' : ''}">${ic('check')}</div></div>`);
      el.onclick = () => { flags[k] = !flags[k]; $('.cbox', el).classList.toggle('on', flags[k]); };
      $('#fpTypes', body).appendChild(el);
    });
    const all = List.sorted(false).concat(List.sorted(true)).filter(d => d.chat.type !== 'saved' || mode === 'include');
    const draw = () => {
      const q = $('#fpQ', body).value.trim().toLowerCase(), box = $('#fpList', body); box.innerHTML = '';
      for (const d of all) {
        const t = dlgTitle(d); if (q && !t.toLowerCase().includes(q)) continue;
        const el = h(`<div class="row">${dlgAva(d, 42)}<div class="mid"><div class="top"><div class="name"><span>${esc(t)}</span></div><div class="cbox ${sel.has(d.chat.id) ? 'on' : ''}">${ic('check')}</div></div><div class="bot"><div class="sub">${d.chat.type === 'private' ? esc(lastSeenText(S.profiles.get(d.peer_id))) : d.chat.type === 'saved' ? '' : membersText(d.chat)}</div></div></div></div>`);
        el.onclick = () => { sel.has(d.chat.id) ? sel.delete(d.chat.id) : sel.add(d.chat.id); $('.cbox', el).classList.toggle('on', sel.has(d.chat.id)); };
        box.appendChild(el);
      }
      if (!box.children.length) box.appendChild(h('<div class="hint" style="text-align:center;padding:16px">Ничего не найдено.</div>'));
      emojify(box);
    };
    $('#fpQ', body).oninput = debounce(draw, 120); draw();
    modal({
      title: mode === 'include' ? 'Добавить чаты' : 'Исключить чаты', body, buttons: [{ label: 'Отмена' }, {
        label: 'Готово', action: () => {
          Object.assign(st, flags);
          if (mode === 'include') { st.included = [...sel].filter(id => !(st.pinned || []).includes(id)); st.pinned = (st.pinned || []).filter(id => sel.has(id)); st.excluded = (st.excluded || []).filter(id => !sel.has(id)); }
          else { st.excluded = [...sel]; st.included = (st.included || []).filter(id => !sel.has(id)); st.pinned = (st.pinned || []).filter(id => !sel.has(id)); }
          done();
        }
      }]
    });
  },
};
function folderArt() {
  return `<svg viewBox="0 0 96 80" width="96" height="80"><defs><linearGradient id="fa1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd59a"/><stop offset="1" stop-color="#f0a95b"/></linearGradient><linearGradient id="fa2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7c2"/><stop offset="1" stop-color="#f6c487"/></linearGradient></defs>
    <rect x="22" y="6" width="40" height="30" rx="5" fill="#7aa8ff" transform="rotate(-8 42 21)"/><rect x="40" y="8" width="34" height="28" rx="5" fill="#ff8a8a" transform="rotate(10 57 22)"/>
    <path d="M10 22a6 6 0 0 1 6-6h20l6 6h38a6 6 0 0 1 6 6v40a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="url(#fa1)"/>
    <path d="M8 34a6 6 0 0 1 6-6h68a6 6 0 0 1 6 6l-3 34a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6z" fill="url(#fa2)"/></svg>`;
}
