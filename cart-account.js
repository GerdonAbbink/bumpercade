// Your account: sign in with Google, and your style, what you bought and what you wear are the same on every device.
// The top half is only sums, so the tests can use it. It is the same Firebase project as BeamCade, but a bank of its own:
// bumper/<you> on the real address, bumperTry/<you> on a test address. bumperNames and bumperTryNames say who has which nickname. Who may read and write is in server/bumper.rules.
(function (root) {
  'use strict';
  const MOST = 1e8, KEEP = 20; // MOST: the biggest bank the rules take. KEEP: how many of the last saves the account remembers
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v), bank = v => Math.min(MOST, root.CartStyle.bank(v));
  // what goes to the account, always in the same order so that two can be compared. Also makes something good out of anything
  function tidy(s) {
    const own = {}, look = {}; s = obj(s) ? s : {};
    if (obj(s.own)) for (const k of Object.keys(s.own).sort()) if (Array.isArray(s.own[k])) own[k] = [...new Set(s.own[k].filter(i => typeof i === 'string'))].sort();
    if (obj(s.look)) for (const k of Object.keys(s.look).sort()) if (typeof s.look[k] === 'string') look[k] = s.look[k];
    const nick = typeof s.nick === 'string' && s.nick || look.nick; delete look.nick; if (ok(nick)) look.nick = nick; // your nickname goes along with how you look, always last. Invalid names are dropped
    return {style: bank(s.style), own, look};
  }
  const text = s => JSON.stringify(tidy(s)), same = (a, b) => text(a) === text(b), some = o => Object.keys(o).length > 0;

  const free = slot => { const l = root.CartLooks.ITEMS[slot]; return l && l[0].id; }; // what you wear there when you never chose

  // mine: this device. theirs: the account. base: what both had the last time they met, or nothing on the first time.
  // A nickname only comes from the account, because there it is known to be yours alone. nick: the one you pick right now
  // So the account gets what this device earned and spent since then, and nothing twice
  function merge(mine, theirs, base, nick) {
    const m = tidy(mine); delete m.look.nick; if (!theirs) return tidy({...m, nick});
    const t = tidy(theirs), b = tidy(base), own = {}, has = (s, k, id) => (s.own[k] || []).includes(id);
    for (const k of new Set([...Object.keys(m.own), ...Object.keys(t.own)])) own[k] = [...(m.own[k] || []), ...(t.own[k] || [])].filter(id => !has(b, k, id) || has(m, k, id) && has(t, k, id)); // new on one side: keep. Gone on one side: gone
    const look = {}; for (const k of new Set([...Object.keys(m.look), ...Object.keys(t.look)])) look[k] = base && m.look[k] && m.look[k] !== (b.look[k] || free(k)) ? m.look[k] : t.look[k] || m.look[k]; // you put on something else here
    return tidy({style: Math.max(0, t.style + m.style - b.style), own, look, nick: t.look.nick || nick});
  }
  /* The bank is locked: the rules only let the game spend. Style is added by the Worker (server/bank.js), so what you earned waits in
     store.sync.owe = [{id, n, guest}] until the Worker took it. guest: earned before you signed in, or while signed out.
     Always true for this device: style = base.style - what you bought since base + what still waits */
  const news = (a, b) => Object.keys(b.own).flatMap(k => b.own[k].filter(id => !(a.own[k] || []).includes(id)).map(id => [k, id])); // in b and not in a
  const price = ([k, id]) => { const i = root.CartLooks.find(k, id); return i ? i.price : 0; }, worth = ([k, id]) => (root.CartLooks.GONE[k] || {})[id] || 0, sum = (l, f) => l.reduce((n, i) => n + f(i), 0);
  const after = (a, b) => a.style - sum(news(a, b), price) + sum(news(b, a), worth); // what is left of the style of a, with the things of b
  const owed = s => sum(s && s.owe || [], i => i.n), without = (own, [k, id]) => ({...own, [k]: own[k].filter(i => i !== id)});
  const loose = store => { const s = store.sync || {}, m = tidy(store); return m.style - owed(s) - after(tidy(s.base), m); }; // style on this device that nobody told the Worker about
  // Makes the style right again. extra: loose style that stays. A thing that the account can not pay goes back, the dearest first
  function fit(store, extra = 0) {
    const base = tidy(store.sync.base), m = tidy(store), room = owed(store.sync) + Math.max(0, extra); let left;
    while ((left = after(base, m) + room) < 0) { const l = news(base, m).filter(price).sort((x, y) => price(y) - price(x)); if (!l.length) break; m.own = without(m.own, l[0]); }
    store.own = m.own; store.style = bank(left);
  }
  // the Worker took this pay, and gave so much of it
  function paid(store, id, give) {
    const s = store.sync, extra = loose(store); s.owe = (s.owe || []).filter(i => i.id !== id); if (!s.owe.length) delete s.owe;
    s.base = {...s.base, style: bank(tidy(s.base).style + give)}; fit(store, extra);
  }
  const put = (store, s) => { const n = tidy(s); if (n.look.nick) store.nick = n.look.nick; else delete store.nick; delete n.look.nick; store.style = n.style; store.own = n.own; if (some(n.look)) store.look = n.look; else delete store.look; };
  // a save arrived: what changed here in the meantime stays on top of it. held: things you have here that the account can not pay yet. took: loose style that went along
  const adopt = (store, {from, to, held, took}) => {
    const extra = loose(store) - (took || 0), n = merge(store, to, from); for (const [k, id] of held || []) if ((tidy(store).own[k] || []).includes(id)) n.own[k] = [...new Set([...n.own[k] || [], id])];
    put(store, n); store.sync.base = to; delete store.sync.sent; fit(store, extra);
  };

  // store.sync = {uid, base, sent, park}. Another account on this device never gets what belongs to the last one: that is parked until its owner is back.
  // What you earned before you ever signed in goes to the first account
  function enter(store, uid) {
    const old = store.sync || {}; if (old.uid === uid) { delete old.off; return; }
    const park = {...old.park}, back = park[uid]; delete park[uid];
    if (old.uid) { park[old.uid] = {...tidy(store), base: old.base, sent: old.sent, owe: old.owe}; put(store, back); }
    store.sync = {uid, park}; if (back) { if (back.base) store.sync.base = back.base; if (back.sent) store.sync.sent = back.sent; if (back.owe) store.sync.owe = back.owe; }
  }
  // One try to save. cloud: what the account has now. Gives what to write, or null when there is nothing to write.
  // open: a test address, where the game itself may still add style.
  // If an answer got lost on the way, the id tells next time that the save did arrive, so it never counts twice
  function step(store, cloud, id, nick, open) {
    const s = store.sync, ids = cloud && Array.isArray(cloud.ids) ? cloud.ids : [];
    if (s.sent && ids.includes(s.sent.id)) adopt(store, s.sent); delete s.sent;
    let took = loose(store);
    if (s.serverPay) { delete s.serverPay; if (took > 0) { store.style -= took; took = 0; } } // from before the lock: the Worker had already added this
    if (!open) { if (took > 0) s.owe = [...s.owe || [], {id: 'g' + id, n: took, guest: true}]; took = 0; }
    const from = tidy(store), to = merge(from, cloud, s.base, nick), there = tidy(cloud), held = [];
    if (open) to.style = bank(after(there, to) + took);
    else {
      for (const i of news(there, to)) if (!root.CartLooks.find(...i)) to.own = without(to.own, i); // the rules only know what is in the Garage
      while (after(there, to) < 0) { const l = news(there, to).filter(price).sort((x, y) => price(y) - price(x)); if (!l.length) break; held.push(l[0]); to.own = without(to.own, l[0]); }
      to.style = bank(after(there, to));
    }
    if (cloud && same(to, cloud)) { adopt(store, {from, to, held, took}); return null; }
    s.sent = {id, from, to, held, took}; return {...to, ids: [...ids, id].slice(-KEEP)};
  }

  // nicknames: 4 to 10 letters or digits. The list key is the name in small letters
  const ok = s => /^[A-Za-z0-9]{4,10}$/.test(String(s || ''));
  const name = s => String(s || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 10), key = s => ok(name(s)) ? name(s).toLowerCase() : '';
  const oldKey = s => String(s || '').toLowerCase().replace(/[ _.-]/g, ''); // how an old invalid name was stored
  const fresh = (rnd = Math.random) => 'Bumper' + String(Math.floor(rnd() * 1e4)).padStart(4, '0');

  /* ---------- the page ---------- */
  // The web config is public by design, the rules protect the data. The same project as BeamCade, so the same Google account works in both
  const CONFIG = {apiKey: 'AIzaSyBySG2SyRZuvuRH2ieZ_YbBw9pb2nK2YRg', authDomain: 'beamcade-valtrix.firebaseapp.com', projectId: 'beamcade-valtrix', storageBucket: 'beamcade-valtrix.firebasestorage.app', messagingSenderId: '861179222345', appId: '1:861179222345:web:4450e66bbba60f39f8a298'};
  const GOOGLE = '861179222345-qpe0arqs5q4c185mbh8l40sb3vi0kmsp.apps.googleusercontent.com', SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
  const WHY = {'auth/popup-closed-by-user': 'Sign in cancelled', 'auth/cancelled-popup-request': 'Sign in cancelled', 'auth/network-request-failed': 'No connection. Try again', 'auth/unauthorized-domain': 'Sign in is not switched on for this address yet', 'auth/popup-blocked': 'Pop-up blocked. Tap Sign in again', 'auth/operation-not-supported-in-this-environment': 'Pop-up blocked. Tap Sign in again'};

  // bots: names nobody can take. calm: may a dialog open now.
  // store, keep: your save, and how to write it. idle: may the account change things now, so not in a match or in the Garage. shown: draw it again
  root.CartAccount = Object.assign(({store, keep, idle, calm, shown, test, el, bots}) => {
    let F = null, loading = null, user = null, busy = false, want = false, late = 0, signing = false, note = '', gisNext = false, asked = false, payLate = 0; const ROOT = test ? 'bumperTry' : 'bumper', NOT = new Set(['player', 'you', ...bots.map(key)]), newId = () => Math.random().toString(36).slice(2, 12);
    const worker = () => { const h = location.hostname; return h === 'localhost' || h === '127.0.0.1' || h.endsWith('.workers.dev') ? location.origin : 'https://bumpercade.gerdon262.workers.dev'; };
    const app = (() => { try { return navigator.standalone === true; } catch (e) { return false; } })(); // the iPhone home screen app: there only Google's own window works
    el.innerHTML = '<small role="status"></small><b></b><button class="b" type="button">Pick a nickname</button><button class="b" type="button"></button>'; const [line, who, pick, btn] = el.children; el.hidden = false;
    // signed in you see your nickname, or a button to pick one. Words only when something is wrong
    function draw() {
      line.textContent = note || (user ? '' : 'Sign in to keep your style, and so friends can find you'); line.hidden = !line.textContent;
      who.textContent = (user && store.nick) || (!user && store.nick) || ''; who.hidden = !who.textContent; pick.hidden = user ? !ready() || ok(store.nick) : ok(store.nick);
      btn.textContent = user ? 'Sign out' : 'Sign in with Google'; btn.disabled = signing || !F && !note;
    }
    const say = t => { note = t; draw(); };

    // nothing of Google loads before you open Profile or have signed in
    const gis = () => !!(root.google && root.google.accounts && root.google.accounts.oauth2);
    function loadGis() { if (gis() || document.getElementById('gis')) return; const s = document.createElement('script'); s.id = 'gis'; s.async = true; s.src = 'https://accounts.google.com/gsi/client'; s.onerror = () => s.remove(); document.head.append(s); }
    function load() {
      if (app) loadGis();
      return loading = loading || (async () => {
        try {
          const [a, auth, fs] = await Promise.all(['app', 'auth', 'firestore-lite'].map(n => import(`${SDK}firebase-${n}.js`)));
          const fire = a.initializeApp(CONFIG), A = auth.initializeAuth(fire, {persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence], popupRedirectResolver: auth.browserPopupRedirectResolver});
          F = {auth, fs, A, D: fs.getFirestore(fire)}; note = '';
          auth.onAuthStateChanged(A, u => { user = u; asked = false; if (!u) box.close(); if (u) { note = ''; pull(); } draw(); });
        } catch (e) { loading = null; say('Sign in could not load. Tap to try again'); }
      })();
    }
    const failed = e => { signing = false; const code = e && e.code || ''; if (/blocked|not-supported/.test(code)) { gisNext = true; loadGis(); } say(WHY[code] || 'Sign in did not work. Try again'); };
    const done = () => { signing = false; draw(); };
    // both ways open a window straight from your tap, or the phone blocks it
    function signIn() {
      const {auth, A} = F; signing = true; say('');
      if ((app || gisNext) && gis()) {
        const c = root.google.accounts.oauth2.initTokenClient({client_id: GOOGLE, scope: 'openid email profile',
          callback: t => t && t.access_token ? auth.signInWithCredential(A, auth.GoogleAuthProvider.credential(null, t.access_token)).then(done, failed) : failed(),
          error_callback: e => failed({code: e && e.type === 'popup_closed' ? 'auth/popup-closed-by-user' : 'auth/popup-blocked'})});
        return c.requestAccessToken({prompt: 'select_account'});
      }
      const p = new auth.GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'}); auth.signInWithPopup(A, p).then(done, failed);
    }
    btn.onclick = () => {
      if (!F) { say(''); load(); return; }
      if (!user) return signIn();
      if (store.sync) { store.sync.off = true; keep(); } want = false; F.auth.signOut(F.A).catch(() => {}); // your style stays on this device too
    };

    const pull = () => { want = true; late = 0; run(); };
    async function run() {
      if (!want || busy || !user || !idle() || Date.now() < late) return;
      busy = true; want = false; const {fs, D} = F, uid = user.uid, ref = fs.doc(D, ROOT, uid);
      enter(store, uid); keep();
      try {
        const wrote = await fs.runTransaction(D, async t => {
          const d = await t.get(ref), cloud = d.exists() ? d.data() : null, had = cloud && cloud.look && cloud.look.nick;
          if (had && !ok(had)) store.oldNick = had;
          const out = step(store, cloud, newId(), '', test); keep(); // kept before it is sent
          if (out) t.set(ref, {...out, t: fs.serverTimestamp()}); return !!out;
        });
        if (wrote && store.sync.sent) { adopt(store, store.sync.sent); keep(); }
        await dropOld();
        note = '';
      } catch (e) { want = true; late = Date.now() + 20000; note = navigator.onLine === false ? 'No connection. Your style is safe on this device' : 'Could not reach your account. Your style is safe on this device'; }
      busy = false; draw(); shown(); ask(); flush();
    }

    /* the nickname, asked in a dialog after you sign in */
    const box = document.createElement('dialog'); box.id = 'nick';
    box.innerHTML = '<form method="dialog"><h2>Pick a nickname</h2><p></p><div><input maxlength="10" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Nickname"><button class="b go">Save</button><button class="b" type="button">Later</button></div><p role="alert"></p></form>';
    document.body.append(box); const [form] = box.children, field = box.querySelector('input'), [okBtn, later] = box.querySelectorAll('button'), oops = form.lastChild;
    box.addEventListener('keydown', e => e.stopPropagation()); later.onclick = () => box.close(); field.oninput = () => { field.value = name(field.value); oops.textContent = ''; };
    const draft = () => { if (!ok(store.nickDraft)) store.nickDraft = fresh(); return store.nickDraft; };
    const open = () => { if (box.open) return; asked = true; oops.textContent = ''; form.children[1].textContent = '4 to 10 letters or digits. Other players see this name.' + (user ? '' : ' Friends can only find you after you sign in with Google.'); field.value = name(field.value) || draft(); box.showModal(); };
    const ready = () => !!user && !!store.sync && store.sync.uid === user.uid && !!store.sync.base; // the account answered, so we know if it has a nickname
    pick.onclick = open;
    function ask() { if (ready() && !ok(store.nick) && !asked && calm()) open(); }
    // Puts the name on the list and in your account, both or neither. Gives why not, or nothing
    async function claim(nick) {
      nick = name(nick); if (!ok(nick)) return 'Use 4 to 10 letters or digits'; if (NOT.has(key(nick))) return 'That name is taken. Try another';
      for (let i = 0; busy && i < 100; i++) await new Promise(f => setTimeout(f, 100)); if (busy || !user) return 'Did not work. Try again';
      busy = true; const {fs, D} = F, uid = user.uid, mine = fs.doc(D, ROOT, uid), spot = fs.doc(D, ROOT + 'Names', key(nick)); let why = '';
      try {
        const got = await fs.runTransaction(D, async t => {
          const d = await t.get(mine), cloud = d.exists() ? d.data() : null, had = cloud && cloud.look && cloud.look.nick, has = ok(had) ? had : ''; // has: another device was first
          let mineName = false; try { const n = await t.get(spot); mineName = n.exists() && n.data().uid === uid; } catch (e) {}
          const out = step(store, cloud, newId(), nick, test); keep();
          if (!has && !mineName) t.set(spot, {uid, name: nick}); if (out) t.set(mine, {...out, t: fs.serverTimestamp()});
          if (had && !ok(had)) { const old = fs.doc(D, ROOT + 'Names', oldKey(had)); try { const o = await t.get(old); if (o.exists() && o.data().uid === uid) t.delete(old); } catch (e) {} }
          return '';
        });
        if (got) why = 'That name is taken. Try another'; else if (store.sync.sent) { adopt(store, store.sync.sent); keep(); }
      } catch (e) { why = e && e.code === 'permission-denied' ? 'Firebase did not take this name. Try another' : 'No connection. Try again'; want = true; }
      busy = false; draw(); shown(); return why;
    }
    form.onsubmit = async e => {
      e.preventDefault(); if (okBtn.disabled) return; const nick = field.value = name(field.value); okBtn.disabled = true; oops.textContent = '';
      const why = user ? await claim(nick) : guest(nick); okBtn.disabled = false; oops.textContent = why; if (!why) { field.value = ''; box.close(); if (store.nickOk) delete store.nickOk; }
    };
    function guest(nick) {
      nick = name(nick); if (!ok(nick)) return 'Use 4 to 10 letters or digits'; if (NOT.has(key(nick))) return 'That name is taken. Try another';
      store.nick = nick; store.nickGuest = true; keep(); draw(); shown(); return '';
    }
    function scrub() {
      if (store.nick && !ok(store.nick)) { store.oldNick = store.nick; delete store.nick; }
      if (store.look && store.look.nick && !ok(store.look.nick)) { store.oldNick = store.oldNick || store.look.nick; delete store.look.nick; }
      draft(); keep();
    }
    async function dropOld() {
      const had = store.oldNick; if (!had || !user || !F) return;
      const k = oldKey(had); if (!k) { delete store.oldNick; keep(); return; }
      try {
        const {fs, D} = F, spot = fs.doc(D, ROOT + 'Names', k), d = await fs.getDoc(spot);
        if (d.exists() && d.data().uid === user.uid && !ok(d.data().name)) await fs.deleteDoc(spot);
        delete store.oldNick; keep();
      } catch (e) {}
    }
    scrub();
    setInterval(() => { run(); flush(); badges(); askDay(); ask(); }, 2500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && user) { dayFor = ''; pull(); } });
    addEventListener('online', () => { payLate = 0; if (user) pull(); });
    draw(); if (store.sync && !store.sync.off) load();
    // what the friends list needs. why: out (not signed in), nick (no nickname yet) or wait
    const link = () => ready() && ok(store.nick) ? {db: F.D, fs: F.fs, root: ROOT, uid: user.uid, nick: store.nick, token: () => user.getIdToken(), worker: worker()} : {why: ready() ? 'nick' : user || store.sync && !store.sync.off && !note ? 'wait' : 'out'};
    const post = async (path, body) => (await fetch(worker() + path, {method: 'POST', headers: {Authorization: 'Bearer ' + await user.getIdToken(), 'Content-Type': 'application/json'}, body: JSON.stringify(body)})).json();
    // match style of a signed-in player: it is in store.style already, and waits here until the Worker has it. Signed out it is loose style, that goes along at the next sign in
    function award(n) {
      n = Math.floor(n) || 0; const s = store.sync; if (test || !(n > 0) || !s || !s.uid || s.off) return;
      s.owe = [...s.owe || [], {id: 'm' + newId() + Date.now().toString(36), n: Math.min(50000, n)}]; keep(); flush();
    }
    // one pay after the other. A pay keeps its id, so sent twice it still counts once. What does not work now is tried again later
    async function flush() {
      if (test || busy || !ready() || store.sync.sent || Date.now() < payLate) return;
      const uid = user.uid, next = () => user && user.uid === uid && ready() && [...store.sync.owe || []].sort((x, y) => !!y.guest - !!x.guest).find(i => !i.guest || idle()); // guest first: the day limit does not count for it
      let i, any = false;
      if (!next()) return; busy = true;
      try {
        while (i = next()) {
          const d = await post('/pay', {n: i.n, match: i.id, once: true, guest: !!i.guest}); if (!store.sync || store.sync.uid !== uid) break;
          if (d && d.ok) paid(store, i.id, d.n);
          else { payLate = Date.now() + (d && d.error === 'day limit' ? 600000 : 20000); break; }
          any = true; keep();
        }
      } catch (e) { payLate = Date.now() + 20000; }
      busy = false; if (any) { pull(); if (idle()) shown(); }
    }
    // daily style: Worker only. The game never raises style for this
    async function daily() {
      if (!user) return false;
      try { const d = await post('/daily', {}); if (d && (d.ok || d.error === 'already paid')) { pull(); return true; } } catch (e) {}
      return false;
    }
    // Did you finish today's challenge already, on another device or address? Asks after you sign in, on a new day, and when you come back to the page. Never pays
    let dayFor = '', dayBusy = false, dayLate = 0;
    async function askDay() {
      const DY = root.CartDaily; if (dayBusy || !ready() || Date.now() < dayLate || DY.done(store)) return; // finished here: the claim does the rest
      const uid = user.uid, key = uid + DY.utc(); if (dayFor === key) return; dayBusy = true;
      try {
        const d = await (await fetch(worker() + '/daily', {headers: {Authorization: 'Bearer ' + await user.getIdToken()}})).json();
        if (!(d && d.ok)) dayLate = Date.now() + 120000;
        else if (ready() && user.uid === uid) { dayFor = key; if (d.done && DY.finish(store, d.day)) { root.CartBadges.enter(store, uid); root.CartBadges.day(store, d.day); keep(); if (idle()) shown(); } }
      } catch (e) { dayLate = Date.now() + 60000; }
      dayBusy = false;
    }
    // badges: asks once after you sign in what the account has, and sends new ones. See cart-badges.js
    let badgeUid = '', badgeBusy = false, badgeLate = 0;
    async function badges() {
      if (badgeBusy || !ready() || Date.now() < badgeLate) return; const B = root.CartBadges, uid = user.uid; B.enter(store, uid);
      const add = B.unsent(store); if (badgeUid === uid && !add.length) return; badgeBusy = true;
      try {
        const d = await post('/badges', {add}); if (!(d && d.ok && Array.isArray(d.badges))) badgeLate = Date.now() + 120000;
        else if (B.state(store).uid === uid) { B.join(store, d.badges); badgeUid = uid; keep(); if (idle()) shown(); }
      } catch (e) { badgeLate = Date.now() + 60000; }
      badgeBusy = false;
    }
    const readyNick = () => ok(store.nick) && (!user || ready());
    return {get link() { return link(); }, pick: open, guest, readyNick, draft, open: () => { draw(); load(); }, award, daily, changed() { if (user && !want && !(store.sync && store.sync.base && same(store, store.sync.base))) want = true; }, get user() { return user; }};
  }, {merge, tidy, enter, step, adopt, cleanNick: name, key, paid, loose, ok, fresh, oldKey, CONFIG, SDK});
})(typeof window !== 'undefined' ? window : globalThis);
