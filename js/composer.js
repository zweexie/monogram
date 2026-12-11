"use strict";
/* ================= composer ================= */
const EMOJI = {
  recent: [],
  people: '😀 😃 😄 😁 😆 😅 😂 🤣 🥲 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫣 🤭 🫢 🤫 🤥 😶 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👿 👹 👺 🤡 💩 👻 💀 👽 🤖 🎃 😺 😸 😹 😻 😼 😽 🙀 😿 😾 👋 🤚 🖐 ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 💪 🧠 👀 👁 👅 👄 💋 👶 🧒 👦 👧 🧑 👨 👩 🧓 👴 👵',
  nature: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🐢 🐍 🦎 🐙 🦑 🦐 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🐘 🦒 🐪 🐄 🐎 🐖 🐑 🐐 🦌 🐕 🐈 🐓 🦃 🦚 🦜 🕊 🐇 🌵 🎄 🌲 🌳 🌴 🌱 🌿 ☘️ 🍀 🍁 🍂 🍃 🍄 🌷 🌹 🥀 🌺 🌸 🌼 🌻 🌞 🌝 🌚 🌙 ⭐ 🌟 ✨ ⚡ 🔥 💥 ☀️ 🌤 ⛅ 🌧 ⛈ 🌩 ❄️ ☃️ ⛄ 💨 💧 💦 🌊 🌈',
  food: '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶 🌽 🥕 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🥗 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🍤 🍙 🍚 🍘 🍥 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🥜 🍯 🥛 ☕ 🍵 🧃 🥤 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🧉 🧊',
  activity: '⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🥏 🎱 🏓 🏸 🏒 🥅 ⛳ 🏹 🎣 🥊 🥋 🎽 🛹 ⛸ 🎿 🏂 🏋️ 🤸 ⛹️ 🏊 🚴 🏆 🥇 🥈 🥉 🏅 🎖 🎗 🎫 🎟 🎪 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎲 ♟ 🎯 🎳 🎮 🎰 🧩',
  travel: '🚗 🚕 🚙 🚌 🏎 🚓 🚑 🚒 🚐 🛻 🚚 🚜 🛵 🏍 🚲 🛴 🚨 🚔 🚍 🚘 🚖 🚡 🚠 🚟 🚃 🚋 🚝 🚄 🚅 🚈 🚂 🚆 🚇 ✈️ 🛫 🛬 🚀 🛸 🚁 ⛵ 🚤 🛳 ⛴ 🚢 ⚓ 🗺 🗿 🗽 🗼 🏰 🏯 🏟 🎡 🎢 🎠 ⛲ 🏖 🏝 🏜 🌋 ⛰ 🏔 🏕 🏠 🏡 🏢 🏥 🏦 🏨 🏪 🏫 ⛪ 🕌 🌅 🌄 🌠 🎇 🎆 🌇 🌆 🏙 🌃 🌌 🌉 🌁',
  objects: '⌚ 📱 💻 ⌨️ 🖥 🖨 🖱 💽 💾 💿 📀 📷 📸 📹 🎥 📞 ☎️ 📺 📻 🎙 ⏰ ⌛ 📡 🔋 🔌 💡 🔦 🕯 💸 💵 💰 💳 💎 ⚖️ 🔧 🔨 ⚒ 🛠 ⛏ 🔩 ⚙️ 🧱 🔫 💣 🔪 🗡 ⚔️ 🛡 🔮 💊 💉 🧬 🦠 🧪 🌡 🧹 🧻 🚽 🛁 🔑 🗝 🚪 🛋 🛏 🧸 🎁 🎈 🎀 🎊 🎉 ✉️ 📩 📨 📦 📜 📄 📑 📊 📈 📉 📅 📆 📇 📋 📁 📂 📰 📓 📕 📗 📘 📙 📚 📖 🔖 🔗 📎 📐 📏 📌 📍 ✂️ 🖊 🖋 ✒️ 🖌 🖍 📝 ✏️ 🔍 🔎 🔏 🔐 🔒 🔓',
  symbols: '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ☮️ ✝️ ☪️ 🕉 ☸️ ✡️ 🔯 ☯️ ☦️ 🛐 ⛎ ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ 🆔 ⚛️ ☢️ ☣️ 📴 📳 🈶 ✴️ 🆚 💮 🉐 ㊙️ ㊗️ 🅰️ 🅱️ 🆎 🆑 🅾️ 🆘 ❌ ⭕ 🛑 ⛔ 📛 🚫 💯 💢 ♨️ 🚷 🚯 🚳 🚱 🔞 📵 🚭 ❗ ❕ ❓ ❔ ‼️ ⁉️ 🔅 🔆 〽️ ⚠️ 🚸 🔱 ⚜️ 🔰 ♻️ ✅ 💹 ❇️ ✳️ ❎ 🌐 💠 Ⓜ️ 🌀 💤 🏧 🚾 ♿ 🅿️ 🔣 ℹ️ 🔤 🔡 🔠 🆖 🆗 🆙 🆒 🆕 🆓 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟 🔢 #️⃣ *️⃣ ▶️ ⏸ ⏯ ⏹ ⏺ ⏭ ⏮ ⏩ ⏪ 🔀 🔁 🔂 ◀️ 🔼 🔽 ➡️ ⬅️ ⬆️ ⬇️ ↗️ ↘️ ↙️ ↖️ ↕️ ↔️ ↪️ ↩️ ⤴️ ⤵️ 🔄 🎵 🎶 ➕ ➖ ➗ ✖️ ♾ 💲 💱 ™️ ©️ ®️ 〰️ ➰ ➿ 🔚 🔙 🔛 🔝 🔜 ✔️ ☑️ 🔘 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 🔺 🔻 🔸 🔹 🔶 🔷 🔳 🔲 ▪️ ▫️ ◾ ◽ ◼️ ◻️ 🟥 🟧 🟨 🟩 🟦 🟪 ⬛ ⬜ 🟫 🔈 🔇 🔉 🔊 🔔 🔕 📣 📢 💬 💭 🗯',
  flags: '🏁 🚩 🎌 🏴 🏳️ 🏳️‍🌈 🏴‍☠️ 🇷🇺 🇺🇦 🇧🇾 🇰🇿 🇺🇸 🇬🇧 🇩🇪 🇫🇷 🇮🇹 🇪🇸 🇵🇱 🇹🇷 🇯🇵 🇰🇷 🇨🇳 🇮🇳 🇧🇷 🇨🇦 🇦🇺 🇳🇱 🇸🇪 🇳🇴 🇫🇮 🇨🇭 🇦🇹 🇬🇪 🇦🇲 🇦🇿 🇺🇿 🇰🇬 🇹🇯 🇮🇱 🇦🇪 🇪🇬',
};
const EMOJI_CATS = [['recent', 'recent', 'Часто используемые'], ['people', 'people', 'Смайлики и люди'], ['nature', 'nature', 'Животные и природа'], ['food', 'food', 'Еда и напитки'], ['activity', 'activity', 'Активность'], ['travel', 'travel', 'Путешествия'], ['objects', 'objects', 'Предметы'], ['symbols', 'symbols', 'Символы'], ['flags', 'flags', 'Флаги']];

const Composer = {
  chatId: null, savedRange: null,
  canWrite() {
    const d = S.dialogs.get(this.chatId); if (!d || d.preview) return false;
    if (d.chat.type === 'channel' && d.my_role === 'member') return false;
    if (d.chat.type === 'private') { const p = S.profiles.get(d.peer_id); if (p && p.blocked_by_me) return false; }
    return true;
  },
  mount(chatId) { this.chatId = chatId; this.renderBottom(); Paid.check(chatId, true).then(() => { if (this.chatId === chatId) this.renderPaid(); }); },
  renderPaid() { const c = $('#compPaid'); if (c) c.innerHTML = Paid.barHtml(this.chatId); },
  renderBottom() {
    const box = $('#composer'); if (!box) return;
    const d = S.dialogs.get(this.chatId); if (!d) return;
    if (d.preview) {
      box.innerHTML = `<button class="join-btn">${d.chat.type === 'channel' ? 'Подписаться' : 'Вступить в группу'}</button>`;
      $('.join-btn', box).onclick = async () => { try { await rpc('join_chat', { p_chat: this.chatId }); delete d.preview; await refreshDialog(this.chatId); UI.afterJoin(this.chatId); } catch (e) { toast(errText(e)); } };
      return;
    }
    if (d.chat.type === 'channel' && d.my_role === 'member') {
      const muted = isMuted(d);
      box.innerHTML = `<button class="join-btn">${muted ? 'Включить звук' : 'Выключить звук'}</button>`;
      $('.join-btn', box).onclick = () => Actions.mute(this.chatId, muted ? null : -1).then(() => this.renderBottom());
      return;
    }
    if (d.chat.type === 'private') {
      const p = S.profiles.get(d.peer_id);
      if (d.peer_id === MONO_ID) { box.dataset.chat = ''; box.innerHTML = `<div class="svc-note">${verBadge(16)} Официальный аккаунт MonoGram: коды входа и уведомления. Отвечать на эти сообщения не нужно.</div>`; return; }
      if (d.peer_id === BOT_ID) {
        const st = store(this.chatId);
        const started = st.list.some(m => m.sender_id === S.me) || (d.last_message && d.last_message.sender_id === S.me) || this._botStarted;
        if (st.loaded && !started) {
          box.dataset.chat = ''; box.innerHTML = `<button class="join-btn start-btn">СТАРТ</button>`;
          $('.join-btn', box).onclick = () => { this._botStarted = true; this.renderBottom(); const inp = $('#input'); if (inp) { inp.textContent = '/start'; this.send(); } };
          return;
        }
      }
      if (p && p.blocked_by_me) { box.innerHTML = `<button class="join-btn">Разблокировать</button>`; $('.join-btn', box).onclick = async () => { await rpc('block_user', { p_user: p.id, p_block: false }); await loadProfiles([p.id], true); this.renderBottom(); }; return; }
    }
    if ($('.comp-box', box) && box.dataset.chat === this.chatId) return;
    box.dataset.chat = this.chatId;
    box.innerHTML = `<div class="comp-box"><div id="compPaid">${Paid.barHtml(this.chatId)}</div><div id="compBar"></div><div class="comp-row">
      <button class="ibtn" id="attachBtn" title="Прикрепить">${ic('clip')}</button>
      <div class="input" id="input" contenteditable="true" data-ph="Написать сообщение…" spellcheck="true"></div>
      <button class="ibtn" id="emojiBtn" title="Эмодзи">${ic('smile')}</button>
      <button class="ibtn send" id="sendBtn" title="Отправить">${ic('send')}</button></div></div>
      <input type="file" id="fileInput" multiple class="hidden">`;
    const inp = $('#input');
    // draft
    const dr = d.prefs && d.prefs.draft;
    if (dr && dr.text) { inp.innerHTML = entitiesToEditable(dr.text, dr.entities); emojify(inp); }
    inp.addEventListener('keydown', (e) => this.onKey(e));
    if (!Composer._kuBound) { Composer._kuBound = true; window.addEventListener('keyup', (e) => Composer.onKeyUp(e)); window.addEventListener('blur', () => { Composer._enterHeld = false; }); }
    inp.addEventListener('input', () => { if (inp.innerHTML === '<br>') inp.innerHTML = ''; sendTyping(this.chatId); this.draftLater(); });
    inp.addEventListener('paste', (e) => this.onPaste(e));
    inp.addEventListener('contextmenu', (e) => this.formatMenu(e));
    inp.addEventListener('blur', () => { const s = getSelection(); if (s.rangeCount && inp.contains(s.anchorNode)) this.savedRange = s.getRangeAt(0).cloneRange(); });
    $('#sendBtn').onclick = () => this.send();
    $('#attachBtn').onclick = () => $('#fileInput').click();
    $('#fileInput').onchange = (e) => { this.sendFiles([...e.target.files]); e.target.value = ''; };
    $('#emojiBtn').onclick = () => this.toggleEmoji();
    if (matchMedia('(pointer:fine)').matches) setTimeout(() => inp.focus(), 50);
    this.renderBar();
  },
  draftLater: debounce(function () { Composer.saveDraft(); }, 1500),
  saveDraft() {
    const inp = $('#input'); const chatId = Composer.chatId; if (!inp || !chatId) return;
    const d = S.dialogs.get(chatId); if (!d || !d.prefs || d.preview || Composer.editing) return;
    const { text, entities } = parseEditable(inp);
    const cur = d.prefs.draft && d.prefs.draft.text || '';
    if (cur === text) return;
    const draft = text ? { text, entities, reply_to: UI.reply && UI.reply.id } : null;
    d.prefs.draft = draft; d.prefs.draft_at = draft ? new Date().toISOString() : null;
    sb.from('chat_prefs').update({ draft, draft_at: d.prefs.draft_at }).eq('user_id', S.me).eq('chat_id', chatId).then(() => { });
    List.schedule();
  },
  onKeyUp(e) { if (e.key === 'Enter') this._enterHeld = false; },
  onKey(e) {
    const inp = e.target;
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Enter') {
      const byEnter = setting('sendByEnter');
      if ((byEnter && !e.shiftKey && !mod) || (!byEnter && mod)) {
        e.preventDefault();
        // зажатый Enter (или автоповтор при зажатой другой клавише) не спамит: одно нажатие = одна отправка
        if (e.repeat || this._enterHeld) return;
        this._enterHeld = true; this.send(); return;
      }
      if (e.shiftKey || mod) { e.preventDefault(); document.execCommand('insertLineBreak'); return; }
    }
    if (e.key === 'ArrowUp' && !inp.textContent.trim() && !this.editing) {
      const st = store(this.chatId); const last = [...st.list].reverse().find(m => m.sender_id === S.me && !m.deleted && !m.pending && m.kind !== 'service' && !m.forward);
      if (last) { e.preventDefault(); this.setEdit(last); } return;
    }
    if (e.key === 'Escape' && (this.editing || UI.reply)) { e.stopPropagation(); this.cancelBar(); return; }
    if (mod) {
      const k = e.code;
      if (k === 'KeyB' && !e.shiftKey) { e.preventDefault(); this.fmt('bold'); }
      else if (k === 'KeyI' && !e.shiftKey) { e.preventDefault(); this.fmt('italic'); }
      else if (k === 'KeyU' && !e.shiftKey) { e.preventDefault(); this.fmt('underline'); }
      else if (k === 'KeyX' && e.shiftKey) { e.preventDefault(); this.fmt('strike'); }
      else if (k === 'Period' && e.shiftKey) { e.preventDefault(); this.fmt('quote'); }
      else if (k === 'KeyM' && e.shiftKey) { e.preventDefault(); this.fmt('code'); }
      else if (k === 'KeyP' && e.shiftKey) { e.preventDefault(); this.fmt('spoiler'); }
      else if (k === 'KeyK' && !e.shiftKey) { e.preventDefault(); this.fmt('link'); }
      else if (k === 'KeyN' && e.shiftKey) { e.preventDefault(); this.fmt('clear'); }
    }
  },
  fmt(type) {
    const inp = $('#input'); inp.focus();
    const sel = getSelection(); if (!sel.rangeCount) return;
    if (this.savedRange && !inp.contains(sel.anchorNode)) { sel.removeAllRanges(); sel.addRange(this.savedRange); }
    const r = sel.getRangeAt(0);
    if (r.collapsed && type !== 'clear') return;
    document.execCommand('styleWithCSS', false, false);
    const map = { bold: 'bold', italic: 'italic', underline: 'underline', strike: 'strikeThrough' };
    if (map[type]) { document.execCommand(map[type]); }
    else if (type === 'clear') { const t = r.toString(); if (t) document.execCommand('insertText', false, t); }
    else if (type === 'link') {
      const t = r.toString(); const fr = r.cloneRange();
      const f = field('Ссылка (URL)', /^https?:\/\//.test(t) ? t : 'https://');
      modal({ title: 'Добавить ссылку', body: f, buttons: [{ label: 'Отмена' }, { label: 'Добавить', action: () => { let u = f.input.value.trim(); if (!u || u === 'https://') return false; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; inp.focus(); sel.removeAllRanges(); sel.addRange(fr); document.execCommand('createLink', false, u); } }] });
      setTimeout(() => f.input.select(), 80);
    } else {
      const wrap = type === 'quote' ? document.createElement('blockquote') : type === 'code' ? document.createElement('code') : Object.assign(document.createElement('span'), { className: 'spoiler' });
      wrap.appendChild(r.extractContents()); r.insertNode(wrap);
      sel.removeAllRanges(); const nr = document.createRange(); nr.selectNodeContents(wrap); sel.addRange(nr);
    }
    this.draftLater();
  },
  formatMenu(e) {
    const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed) return; // native menu for spelling etc.
    e.preventDefault(); this.savedRange = sel.getRangeAt(0).cloneRange();
    const it = (label, sc, type, icon) => ({ label, shortcut: sc, icon, action: () => this.fmt(type) });
    openMenu(e, [it('Жирный', 'Ctrl+B', 'bold', 'bold'), it('Курсив', 'Ctrl+I', 'italic', 'italic'), it('Подчёркнутый', 'Ctrl+U', 'underline', 'underline'), it('Зачёркнутый', 'Ctrl+Shift+X', 'strike', 'strike'), it('Цитата', 'Ctrl+Shift+.', 'quote', 'quote'), it('Моноширинный', 'Ctrl+Shift+M', 'code', 'mono'), it('Скрытый', 'Ctrl+Shift+P', 'spoiler', 'spoiler'), '-', it('Добавить ссылку', 'Ctrl+K', 'link', 'link'), '-', it('Без форматирования', 'Ctrl+Shift+N', 'clear', 'clear')]);
  },
  onPaste(e) {
    const files = [...(e.clipboardData.files || [])];
    if (files.length) { e.preventDefault(); this.sendFiles(files); return; }
    e.preventDefault();
    const t = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, t);
  },
  renderBar() {
    const bar = $('#compBar'); if (!bar) return;
    if (this.editing) {
      const m = this.editing;
      bar.innerHTML = `<div class="comp-bar">${ic('edit', 'bic')}<div class="bt"><b>Редактирование</b><span>${esc(msgPreviewText(m))}</span></div><button class="ibtn" id="barX">${ic('close')}</button></div>`;
    } else if (UI.reply) {
      const m = UI.reply.msg, q = UI.reply.quote; const p = S.profiles.get(m.sender_id);
      const d = S.dialogs.get(this.chatId);
      const name = d.chat.type === 'channel' ? d.chat.title : profName(p);
      bar.innerHTML = `<div class="comp-bar">${ic(q ? 'quote' : 'reply', 'bic')}<div class="bt"><b>${q ? 'Ответ на цитату ' : 'Ответ '}${esc(name)}</b><span>${esc(q || msgPreviewText(m))}</span></div><button class="ibtn" id="barX">${ic('close')}</button></div>`;
      $('.bt', bar).onclick = () => this.quoteDialog();
    } else { bar.innerHTML = ''; return; }
    emojify(bar);
    $('#barX').onclick = () => this.cancelBar();
  },
  quoteDialog() {
    const r = UI.reply; if (!r) return; const m = r.msg;
    const body = h(`<div><div class="bubble" style="max-width:100%;margin:6px 0 12px;background:var(--bg2);box-shadow:none"><div class="text" id="qText">${renderText(m.text, m.entities)}</div></div>
      <div class="opt" data-a="show">${ic('eye')}<div class="od">Показать в чате</div></div>
      <div class="opt danger" data-a="remove">${ic('close')}<div class="od">Убрать ответ</div></div>
      <div class="hint">Вы можете процитировать фрагмент текста — выделите его выше.</div></div>`);
    const mdl = modal({ title: 'Изменение цитаты', body, buttons: [{ label: 'Отмена' }, { label: 'Цитировать фрагмент', action: () => { const s = getSelection().toString().trim(); if (s) { UI.reply.quote = s.slice(0, 1024); this.renderBar(); } } }] });
    $('[data-a=show]', body).onclick = () => { mdl.close(); UI.jumpToSeq(m.seq); };
    $('[data-a=remove]', body).onclick = () => { mdl.close(); this.cancelBar(); };
    $('#qText', body).style.userSelect = 'text';
  },
  setReply(m, quote) {
    this.editing = null; UI.reply = { msg: m, id: m.id, quote: quote || null };
    this.renderBar(); $('#input') && $('#input').focus();
  },
  setEdit(m) {
    UI.reply = null; this.editing = m;
    const inp = $('#input'); inp.innerHTML = entitiesToEditable(m.text, m.entities); emojify(inp);
    this.renderBar(); inp.focus();
    const r = document.createRange(); r.selectNodeContents(inp); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  },
  cancelBar() {
    if (this.editing) { const inp = $('#input'); if (inp) inp.innerHTML = ''; }
    this.editing = null; UI.reply = null; this.renderBar();
  },
  async leakCheck(text) {
    if (!S.keyHash) return true;
    const toks = new Set(text.split(/\s+/).filter(t => t.length >= 12));
    toks.add(text.trim());
    for (const t of toks) {
      if ((await sha256hex(t)) === S.keyHash) {
        return confirmBox('Похоже, это ваш пароль переноса. Любой, кто его получит, сможет войти в ваш аккаунт с другого устройства. Всё равно отправить?', 'Отправить', { danger: true, title: 'Осторожно' });
      }
    }
    return true;
  },
  async send() {
    const inp = $('#input'); if (!inp) return;
    let { text, entities } = parseEditable(inp);
    if (this.editing) {
      const m = this.editing;
      if (!text && m.kind === 'text') return toast('Сообщение не может быть пустым.');
      if (!(await this.leakCheck(text))) return;
      inp.innerHTML = ''; this.editing = null; this.renderBar();
      if (text === m.text && JSON.stringify(entities) === JSON.stringify(m.entities)) return;
      const old = { text: m.text, entities: m.entities, edited_at: m.edited_at };
      Object.assign(m, { text, entities, edited_at: new Date().toISOString() }); UI.onMessageUpdate(m.chat_id, m);
      try { await rpc('edit_message', { p_id: m.id, p_text: text, p_entities: entities }); } catch (e) { Object.assign(m, old); UI.onMessageUpdate(m.chat_id, m); toast(errText(e)); }
      return;
    }
    if (!text) return;
    if (text.length > 4096) return toast('Слишком длинное сообщение (максимум 4096 символов).');
    if (!(await this.leakCheck(text))) return;
    if (!(await Paid.confirm(this.chatId))) return;
    const reply = UI.reply; UI.reply = null; this.renderBar();
    inp.innerHTML = '';
    const d = S.dialogs.get(this.chatId); if (d && d.prefs) d.prefs.draft = null;
    sendTypingStop(this.chatId);
    $('#sendBtn').classList.add('go'); setTimeout(() => $('#sendBtn') && $('#sendBtn').classList.remove('go'), 200);
    Outbox.add({ chat_id: this.chatId, kind: 'text', text, entities, reply_to_id: reply && reply.id, reply_quote: reply && reply.quote ? { text: reply.quote } : null });
  },
  async sendFiles(files) {
    if (!this.canWrite()) return;
    if (!(await Paid.confirm(this.chatId, files.length))) return;
    for (let f of files) {
      if (f.size > 50 * 1048576) { toast(`«${f.name}» больше 50 МБ.`); continue; }
      const isSvg = f.type === 'image/svg+xml' || /\.svg$/i.test(f.name);
      const media = { name: f.name, size: f.size, mime: f.type || (isSvg ? 'image/svg+xml' : 'application/octet-stream') };
      let kind = 'file', svgText = null;
      if (isSvg) { kind = 'svg'; svgText = await f.text(); media.mime = 'image/svg+xml'; }
      else if (/^image\/(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.type)) {
        kind = f.type === 'image/gif' ? 'gif' : 'photo';
        if (kind === 'photo') { const cf = await compressPhoto(f); if (cf !== f) { f = cf; media.size = f.size; media.mime = f.type; media.name = media.name.replace(/\.[^.]+$/, '') + '.jpg'; } const dim = await imgSize(f); Object.assign(media, dim); }
      } else if (/^video\//.test(f.type)) kind = 'video';
      else if (/^audio\//.test(f.type)) kind = 'file';
      const reply = UI.reply; UI.reply = null; this.renderBar();
      await Outbox.add({ chat_id: this.chatId, kind, text: '', entities: [], media, file: f, svgText, reply_to_id: reply && reply.id });
    }
  },
  toggleEmoji() {
    const ex = $('.emoji-panel'); if (ex) { ex.remove(); return; }
    let recent = []; try { recent = JSON.parse(localStorage.getItem('mg-emoji-recent') || '[]'); } catch (e) { }
    if (!recent.length) recent = ['👍', '❤️', '😂', '🔥', '😁', '🙏', '😢', '🤔', '👌'];
    const p = h(`<div class="emoji-panel"><div class="search ep-search">${ic('search')}<input placeholder="Поиск эмодзи" id="epQ"></div><div class="ep-body" id="epBody"></div><div class="ep-tabs">${EMOJI_CATS.map(([k, icn]) => `<button data-k="${k}" title="">${ic(icn)}</button>`).join('')}</div></div>`);
    const body = $('#epBody', p);
    for (const [k, , title] of EMOJI_CATS) {
      const arr = k === 'recent' ? recent : EMOJI[k].split(' ').filter(Boolean);
      body.appendChild(h(`<div class="ep-cat" id="ep-${k}">${title}</div>`));
      const g = h('<div class="ep-grid"></div>');
      for (const e of arr) { const b = h(`<button>${e}</button>`); b.dataset.e = e; g.appendChild(b); }
      body.appendChild(g);
    }
    body.addEventListener('mousedown', (e) => e.preventDefault());
    body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-e]'); if (!b) return; const em = b.dataset.e;
      const inp = $('#input'); inp.focus();
      const sel = getSelection(); if (this.savedRange && !inp.contains(sel.anchorNode)) { sel.removeAllRanges(); sel.addRange(this.savedRange); }
      document.execCommand('insertText', false, em);
      const rr = sel.getRangeAt(0); this.savedRange = rr.cloneRange();
      const rec = [em, ...recent.filter(x => x !== em)].slice(0, 27); localStorage.setItem('mg-emoji-recent', JSON.stringify(rec));
    });
    $$('.ep-tabs button', p).forEach(b => b.onclick = () => { $(`#ep-${b.dataset.k}`, p).scrollIntoView({ behavior: 'smooth' }); $$('.ep-tabs button', p).forEach(x => x.classList.toggle('on', x === b)); });
    $('#epQ', p).addEventListener('input', (e) => {
      const q = e.target.value.trim(); $$('.ep-cat,.ep-grid', p).forEach(x => x.classList.toggle('hidden', !!q));
      let res = $('#epRes', p); if (res) res.remove(); if (!q) return;
      res = h('<div class="ep-grid" id="epRes"></div>'); body.prepend(res);
      const names = EMOJI_NAMES; const hits = Object.keys(names).filter(k => names[k].some(w => w.startsWith(q.toLowerCase())));
      hits.slice(0, 63).forEach(em => { const b = h(`<button>${em}</button>`); b.dataset.e = em; res.appendChild(b); }); emojify(res);
    });
    $('#chat').appendChild(p); emojify(body);
    const close = (e) => { if (!p.contains(e.target) && e.target.closest('#emojiBtn') === null) { p.remove(); document.removeEventListener('mousedown', close); } };
    setTimeout(() => document.addEventListener('mousedown', close), 0);
  },
};
const EMOJI_NAMES = {
  '😀': ['улыбка', 'smile'], '😂': ['смех', 'слезы', 'lol', 'laugh'], '😍': ['любовь', 'love', 'глаза'], '😢': ['грусть', 'плач', 'sad'], '😭': ['плач', 'cry'], '😡': ['злость', 'angry'],
  '😎': ['круто', 'очки', 'cool'], '🤔': ['думаю', 'think', 'хм'], '😴': ['сон', 'sleep'], '🤯': ['взрыв', 'шок', 'mind'], '😱': ['ужас', 'шок', 'scream'], '🥳': ['праздник', 'party'],
  '👍': ['лайк', 'да', 'like', 'ok'], '👎': ['дизлайк', 'нет', 'dislike'], '👌': ['ок', 'ok'], '🙏': ['спасибо', 'пожалуйста', 'pray'], '👏': ['аплодисменты', 'clap'], '💪': ['сила', 'muscle'],
  '❤️': ['сердце', 'любовь', 'heart', 'love'], '🔥': ['огонь', 'fire'], '✨': ['искры', 'sparkles'], '🎉': ['праздник', 'party', 'ура'], '💯': ['сто', '100'], '✅': ['готово', 'check', 'да'],
  '❌': ['нет', 'крест', 'no'], '⚡': ['молния', 'zap'], '🐱': ['кот', 'cat'], '🐶': ['собака', 'dog'], '🍕': ['пицца', 'pizza'], '☕': ['кофе', 'coffee'], '🍺': ['пиво', 'beer'], '🎂': ['торт', 'день рождения', 'cake'],
  '🚀': ['ракета', 'rocket'], '💀': ['череп', 'skull', 'смерть'], '🤡': ['клоун', 'clown'], '👀': ['глаза', 'eyes', 'смотрю'], '🙈': ['обезьяна', 'monkey'], '💩': ['какашка', 'poop'], '🥰': ['любовь', 'сердечки'],
  '😁': ['улыбка', 'grin'], '😅': ['пот', 'неловко'], '🤣': ['ржу', 'rofl'], '😊': ['улыбка', 'blush'], '😉': ['подмигивать', 'wink'], '😘': ['поцелуй', 'kiss'], '🤗': ['обнимаю', 'hug'], '🤝': ['рукопожатие', 'handshake'],
  '👋': ['привет', 'пока', 'wave', 'hi'], '🤦': ['facepalm', 'рукалицо'], '🤷': ['пожимаю', 'shrug'], '😐': ['нейтрально'], '🙄': ['закатываю'], '😏': ['ухмылка'], '🥺': ['пожалуйста', 'please'],
};
function imgSize(f) { return new Promise(r => { const u = URL.createObjectURL(f); const i = new Image(); i.onload = () => { r({ w: i.naturalWidth, h: i.naturalHeight }); URL.revokeObjectURL(u); }; i.onerror = () => r({}); i.src = u; }); }

// Сжатие фото перед отправкой: длинная сторона ≤ 1600px, JPEG 82%. Прозрачные PNG и маленькие файлы не трогаем.
async function compressPhoto(f) {
  try {
    if (f.size < 300 * 1024) return f;
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k), hh = Math.round(bmp.height * k);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    if (/png|webp|avif/i.test(f.type)) {
      const t = document.createElement('canvas'), tw = Math.min(64, bmp.width), th = Math.min(64, bmp.height); t.width = tw; t.height = th;
      const tx = t.getContext('2d'); tx.drawImage(bmp, 0, 0, tw, th); const d = tx.getImageData(0, 0, tw, th).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { bmp.close && bmp.close(); return f; }
    }
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); x.drawImage(bmp, 0, 0, w, hh); bmp.close && bmp.close();
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .82));
    if (!blob || blob.size >= f.size) return f;
    return new File([blob], (f.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch (e) { return f; }
}
