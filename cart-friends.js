// Friends: add somebody by nickname, see who is online, invite them to your room, and join the public match a friend is in.
// The top half is only sums, so the tests can use it. bumperFriends/<you>_<friend> says who are friends, bumperHere/<you> what you
// are doing now, bumperInvites/<you>_<friend> a room invite (bumperTryFriends, bumperTryHere and bumperTryInvites on a test address).
// Only friends can read that, see server/bumper.rules.
(function (root) {
  'use strict';
  const GONE = 45000, BEAT = 12000, LOOK = 4000, MOST = 50, INV = 120000; // silent this long: offline; say again that you are here; look at friends this often; most friends you see; an invite lasts this long
  const ATS = ['off', 'home', 'bots', 'priv', 'pub'], pair = (a, b) => a < b ? `${a}_${b}` : `${b}_${a}`, inviteId = (to, from) => `${to}_${from}`;

  // Firestore time: a Timestamp, seconds, or a number. Missing or still on its way: 0
  function millis(t) {
    if (t && typeof t.toMillis === 'function') return t.toMillis();
    if (t && typeof t.seconds === 'number') return t.seconds * 1000 + (t.nanoseconds || 0) / 1e6;
    return typeof t === 'number' && Number.isFinite(t) ? t : 0;
  }
  // what your friends may know. The code of a room only goes along when the room is public
  function place({room, pub, code, match, hidden}) {
    if (room) return pub && /^[A-Z0-9]{6}$/.test(code) ? {at: 'pub', code} : {at: 'priv', code: ''};
    return {at: hidden ? 'off' : match ? 'bots' : 'home', code: ''};
  }
  // what a friend said last, or offline when that is too long ago. A missing clock still counts as here, so a timestamp that is not ready yet does not look offline
  function now(here, t) {
    if (!here || !ATS.includes(here.at)) return {at: 'off', code: ''};
    const at = millis(here.t); if (at && t - at >= GONE) return {at: 'off', code: ''};
    return {at: here.at, code: here.at === 'pub' ? String(here.code || '') : ''};
  }

  const TEXT = {ask: 'Friend request', sent: 'Has not answered yet', off: 'Offline', home: 'Online', bots: 'Playing against bots', priv: 'In private match', pub: 'In public match'}, ORDER = ['ask', 'pub', 'priv', 'bots', 'home', 'off', 'sent'];
  // docs: the friendships. heres: what each friend does, by uid. rooms: the public list, to know the map and if there is a seat
  function rows(docs, me, heres, t, rooms) {
    return docs.map(d => {
      const uid = d.who.find(u => u !== me), h = d.ok ? now(heres[uid], t) : {at: d.from === me ? 'sent' : 'ask', code: ''}, r = h.at === 'pub' && rooms.find(r => r.code === h.code);
      return {id: d.id, uid, name: String(d.names[uid] || 'Player').slice(0, 10), ...h, text: TEXT[h.at] + (r ? `, ${r.map}` : ''), full: !!r && r.players >= r.max};
    }).sort((a, b) => ORDER.indexOf(a.at) - ORDER.indexOf(b.at) || a.name.localeCompare(b.name)).slice(0, MOST);
  }
  // new friend questions and newly accepted friends, for a toast. First look (was == null): pending questions only, not old friends
  function notes(was, docs, me) {
    const old = new Map((was || []).map(d => [d.id, d])), out = [];
    for (const d of docs || []) {
      const uid = d.who.find(u => u !== me), name = String((d.names || {})[uid] || 'Player').slice(0, 10), prev = old.get(d.id);
      if (!d.ok && d.from !== me && (!prev || prev.ok)) out.push({kind: 'ask', id: d.id, uid, name});
      if (d.ok && prev && !prev.ok) out.push({kind: 'ok', id: d.id, uid, name});
    }
    return out;
  }
  // a room invite that is still good: right code, not from you, not too old
  function inviteLive(inv, t, me) {
    if (!inv || inv.to !== me || inv.from === me || !/^[A-Z0-9]{6}$/.test(inv.code)) return false;
    const at = millis(inv.t); return !at || t - at < INV;
  }
  function invites(list, t, me) { return (list || []).filter(inv => inviteLive(inv, t, me)).map(inv => ({id: inv.id, from: inv.from, name: String(inv.name || 'Player').slice(0, 10), code: inv.code})); }
  // Join on an invite goes into that room at once: one click, no second Join on the Multiplayer page
  function inviteJoin(inv, join) {
    const code = String(inv && inv.code || '').toUpperCase();
    if (typeof join !== 'function' || !/^[A-Z0-9]{6}$/.test(code)) return false;
    join(code); return true;
  }

  /* ---------- the page ---------- */
  // doing: what you do now, for place(). rooms: the public list. join(code), settings(): go there. changed(): the number of questions is new
  root.CartFriends = Object.assign(({account, doing, rooms, join, settings, audio, changed}) => {
    const K = root.CartAccount, el = (tag, text, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), {textContent: text, ...props}); e.append(...kids); return e; };
    const field = el('input', '', {maxLength: 10, placeholder: 'Nickname', autocomplete: 'off', spellcheck: false}), add = el('button', 'Add', {className: 'b'}), edit = el('button', 'Edit', {className: 'b', type: 'button'}), form = el('form', '', {id: 'addF'}, field, add, edit), said = el('p', '', {id: 'frS'}), list = el('div', '', {}), box = el('div', '', {id: 'friends'}, form, said, list);
    field.setAttribute('aria-label', 'Nickname of a friend'); field.setAttribute('autocapitalize', 'words'); said.setAttribute('role', 'status');
    const tray = el('div', '', {id: 'toasts'}); tray.setAttribute('aria-live', 'polite'); document.body.append(tray);
    let uid = '', docs = null, heres = {}, off = null, sent = '', sentAt = 0, seen = 0, loading = null, busy = false, editing = false, sure = '', asks = 0, late = 0, primed = false, held = new Set(), roomBox = null; // off: how far the clock of this device is behind the server; late: do not try before this
    const toasts = new Map(); // id: the toast that is on screen

    function check() { // another account: nothing of the last one stays
      const L = account.link, id = L.db ? L.uid : ''; if (id === uid) return L;
      uid = id; docs = null; heres = {}; off = null; sent = sure = ''; sentAt = seen = late = 0; editing = primed = false; said.textContent = ''; loading = null; held = new Set(); clearToasts(); count(); draw(); return L;
    }
    function count() { const n = (docs || []).filter(d => !d.ok && d.from !== uid).length; if (n !== asks) { asks = n; changed(n); } }
    const at = (L, name, id) => L.fs.doc(L.db, L.root + name, id), shown = () => box.isConnected && box.getClientRects().length > 0;
    const clock = () => Date.now() + (off || 0);

    function clearToasts() { for (const t of toasts.values()) t.el.remove(); toasts.clear(); tray.textContent = ''; }
    function dropToast(id) { const t = toasts.get(id); if (!t) return; clearTimeout(t.hide); t.el.remove(); toasts.delete(id); }
    // a toast does not stop the match: it sits on top, with a way to accept or join
    function toast(id, text, acts, wait) {
      dropToast(id); const row = el('div', '', {className: 'toast'}), msg = el('p', text), bar = el('span', '');
      for (const [label, fn] of acts) { const b = el('button', label, {className: 'b', type: 'button', onclick() { dropToast(id); fn(); }}); b.setAttribute('aria-label', `${label}: ${text}`); bar.append(b); }
      const x = el('button', '×', {className: 'x', type: 'button', onclick() { if (id.startsWith('inv:')) held.add(id); dropToast(id); }}); x.setAttribute('aria-label', 'Dismiss');
      row.append(msg, bar, x); tray.append(row); const hide = wait ? setTimeout(() => dropToast(id), wait) : 0; toasts.set(id, {el: row, hide});
    }

    // reads who your friends are, what they do, and room invites. Always reads presence, also when the friends list is not on screen, so a toast can still find you
    function load() {
      const L = check(); if (!L.db) return Promise.resolve(); if (loading) return loading;
      const me = L.uid, mine = (async () => {
        seen = Date.now();
        try {
          const [got, inv] = await Promise.all([
            L.fs.getDocs(L.fs.query(L.fs.collection(L.db, L.root + 'Friends'), L.fs.where('who', 'array-contains', me), L.fs.limit(MOST * 2))),
            L.fs.getDocs(L.fs.query(L.fs.collection(L.db, L.root + 'Invites'), L.fs.where('to', '==', me), L.fs.limit(20))).catch(() => ({docs: []}))
          ]);
          const all = got.docs.map(d => ({id: d.id, ...d.data()})), next = {};
          await Promise.all(all.filter(d => d.ok).map(async d => { const u = d.who.find(x => x !== me); next[u] = await look(L, u).catch(() => null); }));
          if (uid !== me) return;
          const was = docs, incoming = invites(inv.docs.map(d => ({id: d.id, ...d.data(), t: millis(d.data().t)})), clock(), me);
          if (docs === null || said.dataset.net) { said.textContent = ''; delete said.dataset.net; } docs = all; heres = next;
          hear(was, all, incoming, me);
        } catch (e) { if (uid === me) { say('Could not reach your friends. Trying again soon'); said.dataset.net = 1; } }
        if (uid === me) { count(); draw(); tell(L); }
      })().finally(() => { if (loading === mine) loading = null; });
      return loading = mine;
    }
    async function look(L, u) {
      const d = await L.fs.getDoc(at(L, 'Here', u)); if (!d.exists()) return null; const h = d.data(), t = millis(h.t);
      return {at: h.at, code: h.code, t: t || clock()};
    }
    function hear(was, all, incoming, me) {
      for (const n of notes(primed ? was : null, all, me)) {
        if (n.kind === 'ask') toast('ask:' + n.id, `${n.name} wants to be your friend`, [['No', () => drop(n.id)], ['Accept', () => accept(n.id)]]);
        else toast('ok:' + n.id, `${n.name} is now your friend`, [], 6000);
      }
      primed = true;
      const live = new Set(incoming.map(i => i.id));
      for (const id of [...held]) if (id.startsWith('inv:') && !live.has(id.slice(4))) held.delete(id);
      for (const inv of incoming) {
        const id = 'inv:' + inv.id; if (held.has(id) || toasts.has(id)) continue;
        toast(id, `${inv.name} invites you to room ${inv.code}`, [['Join', () => take(inv)]]);
      }
      for (const [id] of toasts) if (id.startsWith('inv:') && !live.has(id.slice(4))) dropToast(id);
    }
    async function take(inv) {
      held.add('inv:' + inv.id); audio(); inviteJoin(inv, join);
      const L = check(); try { if (L.db) await L.fs.deleteDoc(at(L, 'Invites', inv.id)); } catch (e) {}
    }

    // tells your friends what you do: at once when it changes, and every few seconds that you are still here
    async function tell(L) {
      const p = place({...doing(), hidden: document.hidden}), text = p.at + p.code, t = Date.now();
      if (busy || t < late || !L.db || text === sent && (p.at === 'off' || t - sentAt < BEAT)) return;
      busy = true;
      try {
        await L.fs.setDoc(at(L, 'Here', L.uid), {...p, t: L.fs.serverTimestamp()});
        if (off === null) { const h = await look(L, L.uid); if (h && h.t) off = h.t - (t + Date.now()) / 2; if (uid === L.uid) draw(); }
        if (uid === L.uid) { sent = text; sentAt = t; }
      } catch (e) { late = Date.now() + 8000; }
      busy = false;
    }
    function tick() {
      const L = check(); if (!L.db) return draw(); tell(L);
      if (!document.hidden && Date.now() - seen > (shown() || doing().room ? LOOK : LOOK * 2)) load();
    }

    const say = t => { said.textContent = t; said.hidden = !t; delete said.dataset.net; };
    // one change to a friendship, then read again how it is
    async function change(f, why) { const L = check(); if (!L.db) return; say(''); try { await f(L); } catch (e) { say(why); } sure = ''; await loading; await load(); }
    const accept = id => change(L => L.fs.updateDoc(at(L, 'Friends', id), {ok: true}), 'Did not work. Try again'), drop = id => change(L => L.fs.deleteDoc(at(L, 'Friends', id)), 'Did not work. Try again');
    const NOBODY = 'Nobody found. Your friend has to sign in with Google first'; // a nickname without sign in stays on that device
    async function ask(L, name) {
      const key = K.key(name); if (!key) return 'Use 4 to 10 letters or digits'; if (key === K.key(L.nick)) return 'That is you';
      let to = '', nick = '';
      try {
        if (L.token && L.worker) {
          const r = await fetch(L.worker + '/nick?name=' + encodeURIComponent(name), {headers: {Authorization: 'Bearer ' + await L.token()}});
          if (r.status === 404) return NOBODY;
          if (r.ok) { const row = await r.json(); to = row.uid; nick = row.name; }
        }
      } catch (e) {}
      if (!to) { const d = await L.fs.getDoc(at(L, 'Names', key)); if (!d.exists()) return NOBODY; ({uid: to, name: nick} = d.data()); }
      await loading; await load(); const old = (docs || []).find(d => d.who.includes(to));
      if (old && old.ok) return `${nick} is already your friend`; if (old && old.from === L.uid) return `You already asked ${nick}`;
      if (old) { await L.fs.updateDoc(at(L, 'Friends', old.id), {ok: true}); toast('ok:' + old.id, `${nick} is now your friend`, [], 6000); return `${nick} is now your friend`; }
      if (docs && docs.length >= MOST) return `You can have ${MOST} friends`;
      await L.fs.setDoc(at(L, 'Friends', pair(L.uid, to)), {who: [L.uid, to].sort(), names: {[L.uid]: L.nick, [to]: nick}, from: L.uid, ok: false, t: L.fs.serverTimestamp()});
      toast('sent:' + to, `You asked ${nick}`, [], 5000); return `You asked ${nick}`;
    }
    async function invite(who, name) {
      const L = check(), d = doing(); if (!L.db || !d.room || !/^[A-Z0-9]{6}$/.test(d.code || '')) return say('Open a room first');
      try {
        await L.fs.setDoc(at(L, 'Invites', inviteId(who, L.uid)), {from: L.uid, to: who, name: L.nick, code: d.code, t: L.fs.serverTimestamp()});
        toast('sentinv:' + who, `Invite sent to ${name}`, [], 4000);
      } catch (e) { toast('invfail:' + who, 'Invite did not work. Try again', [], 4000); }
    }
    form.onsubmit = async e => {
      e.preventDefault(); const L = check(); if (add.disabled || !L.db) return; add.disabled = true; let t = 'Did not work. Try again', ok = false;
      try { t = await ask(L, field.value); ok = /^You asked|now your/.test(t); } catch (e) {} add.disabled = false; if (uid !== L.uid) return; if (ok) { field.value = ''; field.blur(); await loading; await load(); } say(t);
    };
    edit.onclick = () => { editing = !editing; sure = ''; draw(); };
    // looks once more before you go: the room can be private by now
    async function go(r, b) {
      const L = check(); b.disabled = true; audio(); let h = null; try { h = now(await look(L, r.uid), clock()); } catch (e) {}
      if (h && h.at === 'pub') return join(h.code); say(h ? `${r.name} is not in a public match any more` : 'Did not work. Try again'); load();
    }

    function draw() {
      const L = account.link, ready = !!L.db, all = ready && docs ? rows(docs, uid, heres, clock(), rooms()) : [], inRoom = !!doing().room; form.hidden = !ready; edit.hidden = !all.some(r => r.at !== 'ask'); if (edit.hidden) editing = false; edit.textContent = editing ? 'Done' : 'Edit'; list.textContent = ''; said.hidden = !said.textContent;
      const note = (t, b, f) => list.append(el('p', t), ...b ? [el('button', b, {className: 'b', onclick: f})] : []);
      if (!ready) { fillRoom([]); return L.why === 'out' ? note('Sign in with Google to add friends. They can only find you after that too.', 'Sign in', settings) : L.why === 'nick' ? note('Pick a nickname first, so friends can find you.', 'Pick a nickname', account.pick) : note('Loading your friends.'); }
      if (!docs) { fillRoom([]); if (!said.dataset.net) note('Loading your friends.'); return; } if (!all.length) { fillRoom([]); return note('No friends yet. Add one by nickname.'); }
      for (const r of all) {
        const b = (t, f, label) => { const e = el('button', t, {onclick: () => f(e)}); e.setAttribute('aria-label', `${label || t} ${r.name}`); return e; }, off1 = e => { e.disabled = true; };
        const acts = r.at === 'ask' ? [b('No', e => { off1(e); drop(r.id); }, 'Say no to'), b('Accept', e => { off1(e); accept(r.id); })] : editing ? [b(sure === r.id ? 'Sure?' : 'Remove', e => { if (sure === r.id) { off1(e); drop(r.id); } else { sure = r.id; draw(); } })] : [...inRoom && r.at !== 'sent' ? [b('Invite', e => { off1(e); invite(r.uid, r.name); })] : [], ...r.at === 'pub' ? [r.full ? el('i', 'Full') : b('Join', e => go(r, e))] : []];
        list.append(el('div', '', {className: r.at}, el('b', r.name, {}, el('small', r.text)), el('span', '', {}, ...acts)));
      }
      fillRoom(all);
    }
    function fillRoom(all) {
      if (!roomBox) return; roomBox.textContent = '';
      const can = all.filter(r => r.at !== 'ask' && r.at !== 'sent');
      if (!account.link.db) return roomBox.append(el('p', 'Sign in to invite friends.', {className: 'cap'}));
      if (!docs) return roomBox.append(el('p', 'Loading your friends.', {className: 'cap'}));
      if (!can.length) return roomBox.append(el('p', 'No friends to invite yet.', {className: 'cap'}));
      roomBox.append(el('span', 'Invite a friend', {className: 'cap'}));
      for (const r of can) {
        const b = el('button', 'Invite', {className: 'b', onclick() { b.disabled = true; invite(r.uid, r.name); }}); b.setAttribute('aria-label', `Invite ${r.name}`);
        roomBox.append(el('div', '', {className: r.at}, el('b', r.name, {}, el('small', r.text)), b));
      }
    }
    function room() { roomBox = el('div', '', {id: 'invF'}); fillRoom(docs ? rows(docs, uid, heres, clock(), rooms()) : []); return roomBox; }

    setInterval(tick, 2000); document.addEventListener('visibilitychange', () => { const L = check(); if (L.db) { tell(L); if (!document.hidden) load(); } });
    addEventListener('pagehide', () => { const L = check(); if (!L.db) return; try { L.fs.setDoc(at(L, 'Here', L.uid), {at: 'off', code: '', t: L.fs.serverTimestamp()}); } catch (e) {} });
    addEventListener('online', () => { const L = check(); if (L.db) { late = 0; tell(L); load(); } });
    draw();
    return {el: box, draw, load, room, invite, accept, drop, get asks() { return asks; }};
  }, {pair, inviteId, millis, place, now, rows, notes, inviteLive, invites, inviteJoin, GONE, LOOK, BEAT, INV});
})(typeof window !== 'undefined' ? window : globalThis);
