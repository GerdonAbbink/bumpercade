// The Multiplayer page: host a room, join one with a code, public lobbies, rounds.
(function () {
  'use strict';
  const G = window.bumper, N = window.CartNet, Y = window.CartLobby, $ = id => document.getElementById(id); if (!G) return;
  const PEOPLE = 5, NEXT = 15, KEEP = 120000; // carts; seconds between two rounds of an open room; how long you can go on without the host
  const MAPS = window.CartMaps ? Object.keys(CartMaps.MAPS) : ['fair'], mapName = m => window.CartMaps && CartMaps.MAPS[m] && CartMaps.MAPS[m].name || (m === 'fair' ? 'Fairground' : String(m));
  const clean = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 10), q = new URLSearchParams(location.search), base = location.origin;

  document.head.insertAdjacentHTML('beforeend', `<style>
#goOn{width:100%;height:50px;margin-top:10px;border-radius:14px;border:2px solid var(--c);background:#101026d0;font-size:18px}
#net{background:var(--panel);border-radius:14px;padding:14px;margin-bottom:10px}#net p{margin:0 0 10px;font-size:15px}#net p:last-child{margin:0}
#net input{height:48px;min-width:0;border-radius:12px;border:2px solid #ffffff2e;background:var(--bg);color:var(--ink);font:700 18px "Chakra Petch",system-ui,sans-serif;padding:0 14px;user-select:text;-webkit-user-select:text}
#net label,#net .cap{font-size:14px;color:var(--mut)}#net .big{border:0;border-radius:12px;background:var(--p);font-size:18px;height:48px}#net button:disabled{opacity:.5}
#acts{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}#acts button{height:48px;border-radius:12px;border:2px solid var(--c);background:#123244}#acts .big{border:0;background:var(--p)}#incode{text-transform:uppercase;letter-spacing:.2em;text-align:center}
.vis{display:flex;align-items:center;gap:8px;margin:8px 0;flex-wrap:wrap}.vis button{height:40px;padding:0 16px;border-radius:12px;border:2px solid #ffffff2e;background:#101026d0}.vis button[aria-pressed=true]{border-color:var(--c);background:#123244}.vis span{font-size:14px;color:var(--mut)}
#pub{display:flex;align-items:center;gap:8px;border-top:1px solid #ffffff1f;padding-top:8px}#pub b{flex:1}#pub b small{color:var(--mut);font-weight:500;margin-left:8px}#pub button{height:40px;padding:0 14px;border-radius:12px;border:2px solid #ffffff2e;background:#101026d0}#pub #quick{border-color:var(--l);color:var(--l)}
#list{max-height:40vh;overflow:auto}#list div{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) 44px 118px;gap:8px;align-items:center;min-height:44px;font-size:15px}#list b small{color:var(--c);margin-left:8px}#list span{color:var(--mut);font-size:14px}#list i{font-style:normal;font-weight:700;color:var(--l)}#list button{height:38px;border-radius:10px;border:2px solid #ffffff2e;background:#101026d0}#list .on button{border-color:var(--l);color:var(--l)}
#rec{display:flex;gap:18px;align-items:center;flex-wrap:wrap;border-top:1px solid #ffffff1f;margin-top:8px;padding-top:8px;font-size:14px;color:var(--mut)}#rec b{color:var(--ink);font-size:18px;margin-right:5px}#net #myname{width:130px;height:40px;font-size:16px;margin-left:8px}
#code{font-weight:700;font-size:44px;line-height:1;letter-spacing:.12em;color:var(--l);user-select:text;-webkit-user-select:text}#who{list-style:none;margin:10px 0;padding:0;font-size:17px}#who small{color:var(--mut)}#oops{color:#ff8ba0}#net #start{width:100%;margin-bottom:10px}
#mpTop{display:none;align-items:center;justify-content:space-between}#mpTop h1{font-size:clamp(30px,8vw,44px);margin:0 0 8px}#mpTop button{background:#101026cc;border:0;border-radius:12px;color:var(--c);height:40px;padding:0 16px}
.netopen #mpTop{display:flex}.netopen #card{max-width:720px}
.inroom #play,.inroom #tuneB,.inroom #tune,.inroom #goOn,.netopen #play,.netopen #goOn,.netopen #tuneB,.netopen #tune{display:none}.inmatch #play{display:block}.guest #skill,.guest #maps,.autoroom #maps,.netopen #maps,.netopen #head,.netopen #skill,.netopen #lead,.netopen #res,.netopen #keys,.inroom #keys,.inroom:has(#res[hidden]) #lead{display:none}
@media (max-height:480px){.netopen #menu{padding-top:calc(8px + var(--st));padding-bottom:calc(8px + var(--sb))}#net{padding:10px 14px;margin:0}#mpTop h1{font-size:28px;margin:0}#net input,#acts button,#net .big{height:44px}#code{font-size:34px}#list div{min-height:40px}#list button,.vis button,#pub button,#net #myname{height:36px}.vis{margin:6px 0}}</style>`);
  $('play').insertAdjacentHTML('afterend', '<button id="goOn">Multiplayer</button>'); $('play').insertAdjacentHTML('beforebegin', '<div id="net" hidden></div>'); $('head').insertAdjacentHTML('beforebegin', '<div id="mpTop"><h1>Multiplayer</h1><button id="back">Back</button></div>');

  // state: off, page, wait, room. rooms: the public list. info: what the host tells about the room
  let R = null, H = null, M = null, host = false, people = new Map(), state = 'off', oops = '', rooms = [], busy = false, info = {}, left = null, timer = 0, nextAt = 0, run = 0, pub = false;
  const cls = (n, on) => document.body.classList.toggle(n, on), myName = () => clean(G.store.name) || 'Player';
  const el = (tag, text, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), {textContent: text, ...props}); e.append(...kids); return e; };

  function visRow() {
    const pick = v => () => { pub = v; if (R && host) { info.pub = v; meta(); tell(); } draw(); }, b = (t, v) => { const e = el('button', t, {onclick: pick(v)}); e.setAttribute('aria-pressed', pub === v); return e; };
    return el('div', '', {className: 'vis'}, el('span', 'Room'), b('Private', false), b('Public', true), el('span', pub ? 'In the list, everyone can join' : 'Only with the code'));
  }
  function draw() {
    const box = $('net'), code = $('incode') && $('incode').value; box.hidden = state === 'off'; cls('netopen', state === 'page' || state === 'wait'); cls('inroom', state === 'room'); cls('guest', state === 'room' && !host); cls('autoroom', state === 'room' && info.auto); cls('inmatch', state === 'room' && !!G.net); box.textContent = '';
    if (state === 'off') return;
    if (oops) box.append(el('p', oops, {id: 'oops'}));
    if (state === 'wait') { box.append(el('p', 'Connecting...')); return; }
    if (state === 'page') {
      const c = el('input', '', {id: 'incode', maxLength: 4, value: code != null ? code : (q.get('room') || '').slice(0, 4), placeholder: 'XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false}), go = () => join(c.value);
      c.setAttribute('aria-label', 'Room code'); c.onkeydown = e => e.key === 'Enter' && go();
      const n = el('input', '', {id: 'myname', maxLength: 10, value: clean(G.store.name), placeholder: 'Player', autocomplete: 'off', spellcheck: false}); n.oninput = () => { G.store.name = clean(n.value); G.save(); };
      const r = Y.record(G.store.mp), num = (v, t) => el('span', '', {}, el('b', v), t);
      box.append(el('div', '', {id: 'acts'}, el('button', 'Host Room', {id: 'host', className: 'big', onclick: hostRoom}), c, el('button', 'Join Room', {id: 'join', onclick: go})), visRow(),
        el('div', '', {id: 'pub'}, el('b', 'Public Lobbies', {}, el('small', '', {id: 'live'})), el('button', 'Quick Play', {id: 'quick', onclick: quick}), el('button', 'Refresh', {id: 'fresh', onclick: refresh})), el('div', '', {id: 'list'}),
        el('div', '', {id: 'rec'}, num(r.wins, 'Wins'), num(r.kills, 'Wrecks'), num(Y.kd(r), 'W/D'), num(r.streak, 'Best streak'), el('label', 'Name', {}, n)));
      drawList(); return;
    }
    box.append(el('span', info.pub ? 'Public room' : 'Private room', {className: 'cap'}), el('div', R.code, {id: 'code'}));
    box.append(el('ul', '', {id: 'who'}, ...[...people].map(([id, n]) => el('li', n, {}, el('small', id === 0 ? ' (host)' : '')))));
    if (!G.net) {
      if (nextAt) box.append(el('p', '', {id: 'next'}));
      else if (host) box.append(el('button', people.size > 1 ? 'Start' : 'Start with bots', {id: 'start', className: 'big', onclick: start}));
      else box.append(el('p', info.on ? 'A match is on. You play from the next round.' : 'The host starts the match.'));
    }
    if (host && !info.auto) box.append(visRow());
    const sh = el('button', 'Send link', {id: 'share'});
    sh.onclick = async () => { const url = `${base}/?room=${R.code}`; try { if (navigator.share) await navigator.share({title: 'BumperCade', url}); else { await navigator.clipboard.writeText(url); sh.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') sh.textContent = R.code; } };
    box.append(el('div', '', {className: 'row'}, sh, el('button', 'Leave', {id: 'leave', onclick: leave})));
    if (host) box.append(el('p', 'Keep this page open and in front.' + (info.pub ? '' : ' When you leave, the room closes.')));
    clock();
  }
  function drawList() {
    const box = $('list'); if (!box) return; $('live').textContent = busy ? 'Refreshing' : rooms.length ? `${rooms.length} live` : '';
    const back = left && Date.now() - left.at < KEEP && !rooms.some(r => r.code === left.code) ? left : null; box.textContent = '';
    const row = (r, n, t, f, on) => box.append(el('div', '', {className: on ? 'on' : ''}, el('b', r.live ? r.map : mapName(r.map), {}, el('small', r.code)), el('span', 'Last standing'), el('i', n), el('button', t, {onclick: f, disabled: n === 'Full'})));
    if (back) row(back, 'Open', 'Keep playing', () => playOpen(back), true);
    for (const r of rooms) row({...r, live: true}, Y.seat(r) ? `${r.players}/${r.max}` : 'Full', 'Join', () => join(r.code));
    for (const r of Y.fill(rooms, Y.openRooms(MAPS)).filter(r => !back || r.code !== back.code)) row(r, 'Open', 'Play', () => playOpen(r));
  }
  async function refresh() {
    busy = true; drawList();
    try { const d = await (await fetch(base + '/lobbies')).json(); rooms = (Array.isArray(d.lobbies) ? d.lobbies : []).filter(r => /^[A-Z0-9]{4}$/.test(r.code)).map(r => ({code: r.code, map: String(r.map).slice(0, 16), players: r.players | 0, max: r.max | 0})); } catch (e) { rooms = []; }
    busy = false; drawList(); return rooms;
  }

  const WHY = {'no-room': 'No room with that code.', full: 'That room is full.', taken: 'That code is in use. Try again.', 'host-left': 'The host left, so the room is closed.', lost: 'The connection was lost.', unreachable: 'The online server can not be reached.'};
  const page = (why = '') => { state = 'page'; oops = why; draw(); refresh(); };
  // gives '' when you are in the room, else why not
  function connect(asHost, code, o = {}) {
    G.audio(); host = asHost; oops = ''; state = 'wait'; draw(); people = new Map(); H = M = null; info = {pub: !!o.pub, auto: !!o.auto, map: o.map || 'fair', on: false};
    return new Promise(done => {
      let up = false;
      const on = {
        open() { up = true; left = null; state = 'room'; if (host) { people.set(0, myName()); meta(); } draw(); done(''); },
        join(id, name) { people.set(id, clean(name) || 'Player'); if (H && G.net === H) enter(id, 0); tell(); },
        left(id) { people.delete(id); if (H) H.unseat(id); tell(); },
        data(id, m) { if (host) { if (m instanceof ArrayBuffer && H) H.input(id, m); } else if (id === 0) fromHost(m); },
        close(why) {
          if (!up) return done(why);
          if (why === 'host-left' && info.pub) left = {code: R.code, map: info.map, auto: info.auto, at: Date.now()};
          R = H = null; stopClock(); state = 'page'; G.stopNet('BumperCade', '', true); page(left ? 'The host left. Press Keep playing to go on with the others.' : WHY[why] || WHY.lost);
        }
      };
      R = CartRoom.room({base, code, host: asHost, name: myName(), on});
    });
  }
  async function join(code) { code = code.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(code)) { oops = 'A code has 4 letters or digits.'; return draw(); } const why = await connect(false, code); if (why) page(WHY[why]); }
  async function hostRoom() { let why = 'taken'; for (let i = 0; i < 4 && why === 'taken'; i++) why = await connect(true, Y.code(), {pub, map: G.map}); if (why) page(WHY[why]); }
  // Press an open room: be its host, or join the player who was faster. No seat there: a public room of your own
  async function playOpen(r) {
    const o = {pub: true, auto: r.auto !== false, map: r.map}; let why = await connect(true, r.code, o);
    if (why === 'taken') { why = await connect(false, r.code); if (why === 'full' || why === 'no-room') why = await connect(true, Y.code(), o); }
    if (why) return page(WHY[why]);
    if (host && info.auto) start();
  }
  async function quick() {
    state = 'wait'; oops = ''; draw(); const r = Y.best(await refresh());
    if (r && !await connect(false, r.code)) return;
    playOpen(Y.openRooms(MAPS)[0]);
  }
  function leave() { if (R) R.leave(); R = H = null; stopClock(); state = 'page'; G.stopNet('BumperCade', ''); page(); }

  /* between two rounds of an open room */
  function clock() { const e = $('next'); if (e) e.textContent = `Next round in ${Math.max(0, Math.ceil((nextAt - Date.now()) / 1000))}`; }
  function stopClock() { clearInterval(timer); timer = nextAt = 0; }
  function wait() { stopClock(); nextAt = Date.now() + NEXT * 1000; timer = setInterval(() => { clock(); if (Date.now() >= nextAt) { stopClock(); if (host && R) { info.map = MAPS[Math.random() * MAPS.length | 0]; start(); } else draw(); } }, 250); }
  function ended() { if (info.auto) wait(); info.on = false; H = M = null; if (host) { meta(); tell(); } }

  /* host */
  const meta = () => { if (R && host) R.tell({t: 'meta', pub: info.pub, map: mapName(info.map)}); };
  setInterval(meta, 20000); setInterval(() => { if (state === 'page' && !document.hidden) refresh(); }, 10000);
  function tell() { for (const id of people.keys()) if (id) R.send(id, {t: 'who', who: [...people], info}); draw(); }
  function names(me) { // by cart, as seen from cart `me`
    const by = [people.get(0), ...G.BOTS.slice(1)]; for (const [p, s] of H.seats) by[s.cart] = people.get(p) || 'Player';
    return by.map((n, i) => by[N.swap(i, me)]).map((n, i) => i ? n : 'You');
  }
  function enter(id, wait) { const cart = H.seats.has(id) ? H.seats.get(id).cart : H.seat(id); if (cart < 0) return; if (!wait) refreshNames(id); R.send(id, {t: 'start', me: cart, wait, names: names(cart), opts: H.opts}); }
  function refreshNames(but) { names(0).forEach((x, i) => H.names[i] = x); for (const [p, s] of H.seats) if (p !== but) R.send(p, {t: 'names', names: names(s.cart)}); }
  function start() {
    stopClock(); H = new N.Host({n: PEOPLE, seed: Math.random() * 1e9 | 0, skill: info.auto ? 0 : G.skill, tune: info.auto ? {...CartSim.TUNE} : G.tune, map: info.map}, (id, m) => R && R.send(id, m));
    for (const id of people.keys()) if (id) H.seat(id);
    for (const id of H.seats.keys()) enter(id, 3);
    H.names = names(0); info.on = true; run = 0; G.startNet(H, H.names, 3); meta(); tell();
  }

  /* guest */
  function fromHost(m) {
    if (m instanceof ArrayBuffer) { if (M && G.net === M) M.state(m); return; }
    if (m.t === 'who' && Array.isArray(m.who)) { people = new Map(m.who.slice(0, PEOPLE).map(([i, n]) => [+i, clean(n) || 'Player'])); const i = m.info || {}; info = {pub: i.pub === true, auto: i.auto === true, on: i.on === true, map: MAPS.includes(i.map) ? i.map : 'fair'}; draw(); }
    else if (m.t === 'ev' && M && Array.isArray(m.ev)) M.events(m);
    else if (m.t === 'names' && M && Array.isArray(m.names)) m.names.slice(0, PEOPLE).forEach((n, i) => M.names[i] = clean(n) || 'Player');
    else if (m.t === 'start' && m.me > 0 && m.me < PEOPLE && Array.isArray(m.names) && m.opts) {
      const tune = {}; for (const k in CartSim.TUNE) if (m.opts.tune && Number.isFinite(m.opts.tune[k])) tune[k] = m.opts.tune[k];
      stopClock(); M = new N.Guest({n: PEOPLE, skill: 1, tune, map: String(m.opts.map || 'fair')}, m.me, b => R && R.send(0, b)); M.names = m.names.slice(0, PEOPLE).map(n => clean(n) || 'Player');
      run = 0; G.startNet(M, M.names, m.wait ? 3 : 0); draw();
    }
  }

  $('maps').addEventListener('click', () => { if (host && R && !info.auto && !G.net && info.map !== G.map) { info.map = G.map; meta(); tell(); } }); // the host picks the map
  $('goOn').onclick = () => page(); $('back').onclick = () => { state = 'off'; oops = ''; draw(); };
  addEventListener('pagehide', () => { if (R) R.leave(); });
  // the page ends or pauses a match by itself, so look at the menu each time it opens
  new MutationObserver(() => { if (state !== 'room' || $('menu').hidden) return; if (!G.net && (H || M)) ended(); draw(); }).observe($('menu'), {attributes: true, attributeFilter: ['hidden']});
  window.online = {get room() { return R; }, get people() { return people; }, get state() { return state; }, get info() { return info; }, get next() { return nextAt; },
    saw(e) { if (state !== 'room') return; const r = Y.record(G.store.mp); const was = JSON.stringify(r); run = Y.count(r, run, e); if (JSON.stringify(r) !== was) { G.store.mp = r; G.save(); } }};
  if (q.get('room')) page();
})();
