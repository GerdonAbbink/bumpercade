// Friends: add somebody by nickname, see who is online, and join the public match a friend is in.
// The top half is only sums, so the tests can use it. bumperFriends/<you>_<friend> says who are friends, bumperHere/<you> what you
// are doing now (bumperTryFriends and bumperTryHere on a test address). Only friends can read that, see server/bumper.rules.
(function (root) {
  'use strict';
  const GONE = 150000, BEAT = 60000, MOST = 50; // silent this long: offline; say again that you are here; most friends you see
  const ATS = ['off', 'home', 'bots', 'priv', 'pub'], pair = (a, b) => a < b ? `${a}_${b}` : `${b}_${a}`;

  // what your friends may know. The code of a room only goes along when the room is public
  function place({room, pub, code, match, hidden}) {
    if (room) return pub && /^[A-Z0-9]{4}$/.test(code) ? {at: 'pub', code} : {at: 'priv', code: ''};
    return {at: hidden ? 'off' : match ? 'bots' : 'home', code: ''};
  }
  // what a friend said last, or offline when that is too long ago
  function now(here, t) { return here && ATS.includes(here.at) && t - here.t < GONE ? {at: here.at, code: here.at === 'pub' ? String(here.code) : ''} : {at: 'off', code: ''}; }

  const TEXT = {ask: 'Friend request', sent: 'Has not answered yet', off: 'Offline', home: 'Online', bots: 'Playing against bots', priv: 'In private match', pub: 'In public match'}, ORDER = ['ask', 'pub', 'priv', 'bots', 'home', 'off', 'sent'];
  // docs: the friendships. heres: what each friend does, by uid. rooms: the public list, to know the map and if there is a seat
  function rows(docs, me, heres, t, rooms) {
    return docs.map(d => {
      const uid = d.who.find(u => u !== me), h = d.ok ? now(heres[uid], t) : {at: d.from === me ? 'sent' : 'ask', code: ''}, r = h.at === 'pub' && rooms.find(r => r.code === h.code);
      return {id: d.id, uid, name: String(d.names[uid] || 'Player').slice(0, 10), ...h, text: TEXT[h.at] + (r ? `, ${r.map}` : ''), full: !!r && r.players >= r.max};
    }).sort((a, b) => ORDER.indexOf(a.at) - ORDER.indexOf(b.at) || a.name.localeCompare(b.name)).slice(0, MOST);
  }

  /* ---------- the page ---------- */
  // doing: what you do now, for place(). rooms: the public list. join(code), settings(): go there. changed(): the number of questions is new
  root.CartFriends = Object.assign(({account, doing, rooms, join, settings, audio, changed}) => {
    const K = root.CartAccount, el = (tag, text, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), {textContent: text, ...props}); e.append(...kids); return e; };
    const field = el('input', '', {maxLength: 10, placeholder: 'Nickname', autocomplete: 'off', spellcheck: false}), add = el('button', 'Add', {className: 'b'}), edit = el('button', 'Edit', {className: 'b', type: 'button'}), form = el('form', '', {id: 'addF'}, field, add, edit), said = el('p', '', {id: 'frS'}), list = el('div', '', {}), box = el('div', '', {id: 'friends'}, form, said, list);
    field.setAttribute('aria-label', 'Nickname of a friend'); field.setAttribute('autocapitalize', 'words'); said.setAttribute('role', 'status');
    let uid = '', docs = null, heres = {}, off = null, sent = '', sentAt = 0, seen = 0, loading = null, busy = false, editing = false, sure = '', asks = 0, late = 0; // off: how far the clock of this device is behind the server; late: do not try before this

    function check() { // another account: nothing of the last one stays
      const L = account.link, id = L.db ? L.uid : ''; if (id === uid) return L;
      uid = id; docs = null; heres = {}; off = null; sent = sure = ''; sentAt = seen = late = 0; editing = false; said.textContent = ''; loading = null; count(); draw(); return L;
    }
    function count() { const n = (docs || []).filter(d => !d.ok && d.from !== uid).length; if (n !== asks) { asks = n; changed(n); } }
    const at = (L, name, id) => L.fs.doc(L.db, L.root + name, id), shown = () => box.isConnected && box.offsetParent !== null;

    // reads who your friends are, and when you look at them also what they do
    function load() {
      const L = check(); if (!L.db) return Promise.resolve(); if (loading) return loading;
      const me = L.uid, mine = (async () => {
        seen = Date.now();
        try {
          const got = await L.fs.getDocs(L.fs.query(L.fs.collection(L.db, L.root + 'Friends'), L.fs.where('who', 'array-contains', me), L.fs.limit(MOST * 2))), all = got.docs.map(d => ({id: d.id, ...d.data()})), next = {};
          if (shown()) await Promise.all(all.filter(d => d.ok).map(async d => { const u = d.who.find(x => x !== me); next[u] = await look(L, u).catch(() => null); }));
          if (uid !== me) return;
          if (docs === null || said.dataset.net) { said.textContent = ''; delete said.dataset.net; } docs = all; heres = next;
        } catch (e) { if (uid === me) { say('Could not reach your friends. Trying again soon'); said.dataset.net = 1; } }
        if (uid === me) { count(); draw(); }
      })().finally(() => { if (loading === mine) loading = null; });
      return loading = mine;
    }
    async function look(L, u) { const d = await L.fs.getDoc(at(L, 'Here', u)); if (!d.exists()) return null; const h = d.data(); return {at: h.at, code: h.code, t: h.t.toMillis()}; }

    // tells your friends what you do: at once when it changes, and every minute that you are still here. No friends: nothing is told
    async function tell(L) {
      const p = place({...doing(), hidden: document.hidden}), text = p.at + p.code, t = Date.now();
      if (busy || t < late || !(docs || []).some(d => d.ok) || text === sent && (p.at === 'off' || t - sentAt < BEAT)) return;
      busy = true;
      try {
        await L.fs.setDoc(at(L, 'Here', L.uid), {...p, t: L.fs.serverTimestamp()});
        if (off === null) { const h = await look(L, L.uid); off = h.t - (t + Date.now()) / 2; if (uid === L.uid) draw(); }
        if (uid === L.uid) { sent = text; sentAt = t; }
      } catch (e) { late = Date.now() + 20000; }
      busy = false;
    }
    function tick() {
      const L = check(); if (!L.db) return draw(); tell(L);
      if (!document.hidden && !doing().match && Date.now() - seen > (shown() ? 20000 : BEAT)) load();
    }

    const say = t => { said.textContent = t; said.hidden = !t; delete said.dataset.net; };
    // one change to a friendship, then read again how it is
    async function change(f, why) { const L = check(); if (!L.db) return; say(''); try { await f(L); } catch (e) { say(why); } sure = ''; await loading; await load(); }
    const accept = id => change(L => L.fs.updateDoc(at(L, 'Friends', id), {ok: true}), 'Did not work. Try again'), drop = id => change(L => L.fs.deleteDoc(at(L, 'Friends', id)), 'Did not work. Try again');
    async function ask(L, name) {
      const key = K.key(name); if (!key) return 'Use at least one letter or number'; if (key === K.key(L.nick)) return 'That is you';
      const d = await L.fs.getDoc(at(L, 'Names', key)); if (!d.exists()) return 'Nobody has that nickname';
      const {uid: to, name: nick} = d.data(); await loading; await load(); const old = (docs || []).find(d => d.who.includes(to));
      if (old && old.ok) return `${nick} is already your friend`; if (old && old.from === L.uid) return `You already asked ${nick}`;
      if (old) { await L.fs.updateDoc(at(L, 'Friends', old.id), {ok: true}); return `${nick} is now your friend`; }
      if (docs && docs.length >= MOST) return `You can have ${MOST} friends`;
      await L.fs.setDoc(at(L, 'Friends', pair(L.uid, to)), {who: [L.uid, to].sort(), names: {[L.uid]: L.nick, [to]: nick}, from: L.uid, ok: false, t: L.fs.serverTimestamp()}); return `You asked ${nick}`;
    }
    form.onsubmit = async e => {
      e.preventDefault(); const L = check(); if (add.disabled || !L.db) return; add.disabled = true; let t = 'Did not work. Try again', ok = false;
      try { t = await ask(L, field.value); ok = /^You asked|now your/.test(t); } catch (e) {} add.disabled = false; if (uid !== L.uid) return; if (ok) { field.value = ''; field.blur(); await loading; await load(); } say(t);
    };
    edit.onclick = () => { editing = !editing; sure = ''; draw(); };
    // looks once more before you go: the room can be private by now
    async function go(r, b) {
      const L = check(); b.disabled = true; audio(); let h = null; try { h = now(await look(L, r.uid), Date.now() + (off || 0)); } catch (e) {}
      if (h && h.at === 'pub') return join(h.code); say(h ? `${r.name} is not in a public match any more` : 'Did not work. Try again'); load();
    }

    function draw() {
      const L = account.link, ready = !!L.db, all = ready && docs ? rows(docs, uid, heres, Date.now() + (off || 0), rooms()) : []; form.hidden = !ready; edit.hidden = !all.some(r => r.at !== 'ask'); if (edit.hidden) editing = false; edit.textContent = editing ? 'Done' : 'Edit'; list.textContent = ''; said.hidden = !said.textContent;
      const note = (t, b, f) => list.append(el('p', t), ...b ? [el('button', b, {className: 'b', onclick: f})] : []);
      if (!ready) return L.why === 'out' ? note('Sign in to add friends.', 'Sign in', settings) : L.why === 'nick' ? note('Pick a nickname first, so friends can find you.', 'Pick a nickname', account.pick) : note('Loading your friends.');
      if (!docs) { if (!said.dataset.net) note('Loading your friends.'); return; } if (!all.length) return note('No friends yet. Add one by nickname.');
      for (const r of all) {
        const b = (t, f, label) => { const e = el('button', t, {onclick: () => f(e)}); e.setAttribute('aria-label', `${label || t} ${r.name}`); return e; }, off1 = e => { e.disabled = true; };
        const acts = r.at === 'ask' ? [b('No', e => { off1(e); drop(r.id); }, 'Say no to'), b('Accept', e => { off1(e); accept(r.id); })] : editing ? [b(sure === r.id ? 'Sure?' : 'Remove', e => { if (sure === r.id) { off1(e); drop(r.id); } else { sure = r.id; draw(); } })] : r.at === 'pub' ? [r.full ? el('i', 'Full') : b('Join', e => go(r, e))] : [];
        list.append(el('div', '', {className: r.at}, el('b', r.name, {}, el('small', r.text)), el('span', '', {}, ...acts)));
      }
    }
    setInterval(tick, 2500); document.addEventListener('visibilitychange', () => { const L = check(); if (L.db) tell(L); }); draw();
    return {el: box, draw, load, get asks() { return asks; }};
  }, {pair, place, now, rows, GONE});
})(typeof window !== 'undefined' ? window : globalThis);
