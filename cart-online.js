// The Multiplayer page: host a room, join one with a code, public lobbies, rounds.
(function () {
  'use strict';
  const G = window.bumper, N = window.CartNet, Y = window.CartLobby, RU = window.CartRules, MD = window.CartModes, PO = window.CartPower, $ = id => document.getElementById(id); if (!G) return;
  const MOST = 10, TVMOST = 13, NEXT = 15, KEEP = 120000; // most people in a room, in any mode; the same with a TV; seconds between two rounds of an open room; how long you can go on without the host
  const MAPS = CartMaps.ids(), TRACKS = CartMaps.TRACKS, fits = (map, mode) => CartMaps.fit(map, mode), mapName = m => window.CartMaps && CartMaps.MAPS[m] && CartMaps.MAPS[m].name || (m === 'fair' ? 'Fairground' : String(m));
  const TM = window.CartTeams, carts = () => MD.seats(info.mode), phoneMax = () => carts() === 8 ? 8 : 12; // carts in a match, bots take the empty seats; phones in a TV room, see cap in server/room.js
  const openRooms = () => Y.openRooms(MAPS, KINDS, Date.now(), TRACKS).map(r => ({...r, map: fits(r.map, r.mode)})), surprise = () => { const l = CartMaps.ids(info.mode); return l[Math.random() * l.length | 0]; };
  const MODES = CartSim.MODES, KINDS = Object.keys(MODES), modeName = k => MODES[KINDS.includes(k) ? k : 'last'].name;
  const clean = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 10), q = new URLSearchParams(location.search), base = Y.workerBase(location);

  document.head.insertAdjacentHTML('beforeend', `<style>
#mp input,#room input{height:48px;min-width:0;width:100%;border-radius:4px 14px;border:2px solid #ffffff2e;background:var(--bg);color:var(--ink);font:700 18px "Chakra Petch",system-ui,sans-serif;padding:0 14px;user-select:text;-webkit-user-select:text}
#mpL{display:grid;gap:10px}#mpL .b,#mpL .row{width:100%}#quick{min-height:clamp(60px,15vh,110px);font-size:26px}#joinR{display:grid;grid-template-columns:1fr 1fr;gap:10px}#incode{text-transform:uppercase;letter-spacing:.2em;text-align:center}
.cap{font-size:14px;color:var(--mut)}.vis{display:grid;gap:6px}#rules{flex-wrap:wrap}#rules button{flex:1 0 40%}:is(#roomLaps,#roomGolds){flex-wrap:wrap}:is(#roomLaps,#roomGolds) button{flex:1;min-height:44px;height:44px}#oops{color:#ff8ba0;margin:0}#mp #wait{margin:20px 0;font-size:20px}
#pub{display:flex;align-items:center;gap:10px}#pub b{flex:1;font-size:18px}#pub b small{color:var(--mut);font-weight:500;font-size:14px;margin-left:8px}#pub button{min-height:44px;font-size:15px;padding:0 14px}
#pub .row{flex:1;min-width:0}#pub .row button{height:44px}:is(#list,#friends){max-height:44vh;overflow:auto;margin-top:6px}#friends{display:grid;gap:8px;align-content:start}#friends p{margin:0;font-size:15px;color:var(--mut)}#friends #frS{color:var(--l)}#friends p+.b{margin-top:8px;width:100%}#addF{display:flex;gap:8px}#mp #addF :is(input,.b){height:44px;min-height:44px}#addF input{flex:1}#addF .b{flex:none;min-width:44px;padding:0 14px;font-size:15px}
:is(#list,#friends>div)>div{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:14px;align-items:center;min-height:56px;border-top:1px solid #ffffff17}:is(#list,#friends) b{font-size:17px;line-height:1.2}:is(#list,#friends) small{display:block;font-size:14px;font-weight:500;color:var(--mut)}:is(#list,#friends) i{font-style:normal;color:var(--mut);font-size:15px}#friends>div>div{grid-template-columns:minmax(0,1fr) auto}#friends .off b{color:var(--mut)}#friends .pub small{color:var(--l)}:is(#list,#friends>div>div) button{height:44px;min-width:76px;padding:0 10px;border:0;background:none;color:var(--c);font-size:17px}:is(#list,#friends>div>div) button:disabled{color:var(--mut)}#list .on button{color:var(--l)}
#rec{display:flex;gap:18px;align-items:center;font-size:14px;color:var(--mut)}#rec b{color:var(--ink);font-size:18px;margin-right:5px}
#code{font-weight:700;font-size:44px;line-height:1;letter-spacing:.12em;color:var(--l);user-select:text;-webkit-user-select:text}
#tvBox{position:fixed;inset:0;z-index:6;display:grid;place-items:center;pointer-events:none;background:linear-gradient(90deg,#07071200 34%,#070712d9 56%,#070712 72%)}
#tvBox[hidden],#tvId[hidden]{display:none!important}
#tvBox .in{width:min(460px,48vw);display:grid;gap:12px;justify-items:stretch;text-align:center}
#tvBig{font-weight:700;font-size:clamp(42px,7vw,84px);letter-spacing:.16em;color:var(--l);line-height:1}
#tvSlots{font-weight:700;font-size:18px;letter-spacing:.08em;color:var(--l)}
#tvWho{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:18px;text-align:left}
#tvWho li{display:flex;align-items:center;gap:10px;min-height:36px;padding:4px 10px;border-radius:4px 12px;background:#101026cc}
#tvWho i{width:16px;height:16px;border-radius:4px;background:currentColor;flex:none}
#tvWho b{font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tvWho small{color:var(--mut);font-weight:500;font-size:13px}
#tvWho .mgr{color:#070712;background:var(--l);border-radius:4px 10px;padding:2px 8px;font-size:12px;font-weight:700;letter-spacing:.04em}
#tvWho .bot{opacity:.78}
#tvSet{display:grid;gap:4px;text-align:left;font-size:15px;color:var(--ink)}
#tvSet div{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #ffffff17;padding-top:4px}
#tvSet span{color:var(--mut)}
#tvDay{color:var(--l);font-weight:700;font-size:14px;letter-spacing:.04em}
#tvId{position:fixed;right:calc(16px + var(--sr));bottom:calc(14px + var(--sb));z-index:7;font-weight:700;font-size:18px;letter-spacing:.14em;color:var(--l);text-shadow:0 1px 4px #000;pointer-events:none}
#tvBack{position:fixed;left:calc(16px + var(--sl));top:calc(14px + var(--st));z-index:7;transition:opacity .2s}#tvBack[hidden]{display:none}
#tvBack.quiet{opacity:0;visibility:hidden}#tvBack.sure{background:var(--p);border-color:var(--p);color:#070712}
body.tv #hud,body.tv #top,body.tv #bank,body.tv #inst{display:none!important}
body.tv.tvplay #menu{display:none!important}#who{list-style:none;margin:8px 0;padding:0;font-size:17px;display:grid;grid-template-columns:1fr 1fr;gap:0 18px}#who small{color:var(--mut)}#who li{display:flex;align-items:center;gap:8px;min-height:44px}#who li button{margin-left:auto}#who button{min-height:44px;min-width:44px;padding:0 12px;border:0;background:none;color:#ff8ba0;font-size:15px}#rules button:disabled{opacity:.4}
.rm{display:grid;gap:10px}.rm p{margin:0;font-size:15px}.rm #start{min-height:60px;font-size:20px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.inroom #maps [data-m=any],:is(.guest,.autoroom) :is(#modes,#maps,#skill){display:none}
#toasts{position:fixed;left:50%;top:calc(64px + var(--st));transform:translateX(-50%);z-index:8;display:grid;gap:8px;width:min(420px,calc(100vw - 24px - var(--sl) - var(--sr)));pointer-events:none}
#toasts .toast{pointer-events:auto;display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:8px 8px 8px 14px;border:2px solid var(--c);border-radius:4px 14px;background:#101026f2;box-shadow:0 8px 28px #0008}
#toasts p{margin:0;font-size:15px;line-height:1.25}#toasts span{display:flex;gap:6px}#toasts .b{min-height:44px;min-width:44px;padding:0 12px;font-size:15px}#toasts .x{width:44px;height:44px;border:0;background:none;color:var(--mut);font-size:22px;line-height:1}
#invF{display:grid;gap:8px}#invF>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;min-height:48px;border-top:1px solid #ffffff17}#invF b{font-size:16px}#invF small{display:block;font-size:13px;font-weight:500;color:var(--mut)}#invF .b{min-height:44px;min-width:44px;padding:0 12px;font-size:15px}
#friends>div>div span{display:flex;gap:4px;justify-content:end}
@media (max-height:480px){#mpL{gap:8px}#quick{min-height:56px}#mpL .b:not(#quick),#mp input,#mpL .row button{min-height:44px;height:44px}:is(#list,#friends){max-height:calc(100dvh - 152px)}.bar .b{min-height:44px}#toasts{left:auto;right:calc(12px + var(--sr));transform:none;top:calc(64px + var(--st));width:min(280px,42vw)}}
@media (max-width:640px){#rec{flex-wrap:wrap;gap:4px 14px}#mp,#mp .two{grid-template-columns:minmax(0,1fr)}#mp .bar{gap:10px}#mp .bar h1{font-size:22px}#room .bar{gap:8px}#room .bar h1{font-size:20px}#room .bar .b{padding:0 10px;font-size:15px}}
/* a phone on its side: Multiplayer fits on the screen, and in a room the two boxes scroll by themselves, so Start and Leave stay put */
@media (max-height:400px) and (orientation:landscape){#mp,#mp .two{gap:8px}#mp .two{grid-template-columns:repeat(2,minmax(0,1fr))}#mp .bar h1{font-size:22px}#mp .box{padding:6px 12px}#rec{gap:12px;font-size:13px;flex-wrap:nowrap;white-space:nowrap}#rec b{font-size:16px}#mpL{grid-template-columns:1fr 1fr;align-content:start}#mpL>:is(#quick,#joinR,#oops){grid-column:1/-1}#mpL>#host{align-self:end}#mpL .vis{gap:0}#mpL .vis .cap{display:none}#quick{min-height:48px;font-size:22px}#mp :is(#list,#friends){max-height:calc(100dvh - 142px - var(--st) - var(--sb));margin-top:2px}#mp #list>div{min-height:48px;gap:8px}#mp #list button{min-width:64px}
#menu[data-page=room]{grid-template-rows:minmax(0,1fr);overflow:hidden}#room{height:100%;grid-template-rows:auto minmax(0,1fr)}#room .two{min-height:0;grid-template-rows:minmax(0,1fr);grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch}#room .box{min-height:0;overflow:auto;overscroll-behavior:contain}#room #start{position:sticky;bottom:0;z-index:1}#room #who{margin:4px 0}}
@media (max-width:740px) and (orientation:landscape){#room :is(#maps,#modes,#rules) button{font-size:13px;letter-spacing:0;padding:0 2px;flex-basis:40%}#pub{gap:6px}#pub .row button{font-size:13px}#pub #fresh{padding:0 8px;font-size:13px}}</style>`);
  $('menu').insertAdjacentHTML('beforeend', '<section class="page" id="mp"><div class="bar"><button class="b back" id="back">Back</button><h1>Multiplayer</h1><div id="rec"></div></div><div id="net"></div></section><section class="page" id="room"></section>');
  document.body.insertAdjacentHTML('beforeend', '<div id="tvBox" hidden><div class="in"><div id="tvBig"></div><div id="tvSlots"></div><ul id="tvWho"></ul><div id="tvDay" hidden></div><div id="tvSet"></div></div></div><div id="tvId" hidden></div><button class="b" id="tvBack" type="button" hidden>Back</button>');

  // state: off, page, wait, room. rooms: the public list. info: what the host tells about the room
  const LK = window.CartLooks, E = window.CartEmotes, calm = E.gate(E.PAUSE * .6); // calm: a bit less strict than the buttons, because messages can bunch up on the way
  let wears = new Map(); // peer: what that player wears
  const picks = TM.picks(() => carts() / 2); let waited = new Set(), mine = 0, seats = new Map(); // waited: who had no seat in the last match, and so gets one first. picks: the team each peer chose for this match. The host keeps it. seats: cart of a player: has that player chosen a team. mine: which peer you are
  let R = null, H = null, M = null, host = false, tv = false, people = new Map(), state = 'off', oops = '', rooms = [], busy = false, info = {rules: [], laps: MD.LAPS0, golds: PO.GOLDS0, skill: 1}, left = null, timer = 0, nextAt = 0, run = 0, pub = false, tab = 'pub', sure = 0; // sure: the player you want to remove, after the first tap
  const phones = () => [...people.keys()].filter(id => id), boss = () => tv ? (host ? info.mgr : mine === info.mgr) : host;
  let codeWant = Y.roomQuery(location.search), queryUsed = false; // query fills the room field once; after that the typed code stays
  const dropRoomQuery = () => { if (!q.has('room') && !new URLSearchParams(location.search).has('room')) return; q.delete('room'); queryUsed = true; const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); };
  const device = () => { if (!/^[a-z0-9]{12}$/.test(G.store.device)) { G.store.device = Y.device(); G.save(); } return G.store.device; }, rulesOn = () => RU.fits(info.rules, info.mode), lapsOn = () => MD.laps(info.laps), goldsOn = () => PO.golds(info.golds), cls = (n, on) => document.body.classList.toggle(n, on), nickOk = n => window.CartAccount && CartAccount.ok(n), myName = () => nickOk(G.store.nick) ? G.store.nick : 'Player';
  const named = () => G.account && G.account.user ? G.account.readyNick() : nickOk(G.store.nick);
  const el = (tag, text, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), {textContent: text, ...props}); e.append(...kids); return e; };

  // friends only work with an account, so not on every address
  const friends = G.account && window.CartFriends ? CartFriends({account: G.account, rooms: () => rooms, join, audio: G.audio, settings() { state = 'off'; G.go('me'); }, changed: badge,
    doing: () => ({room: state === 'room', pub: info.pub, code: R && R.code, match: G.mode !== 'menu'})}) : null;
  function badge(n) { const b = $('goOn'); b.textContent = 'Multiplayer'; if (n) { const i = el('i', n); i.setAttribute('aria-label', `${n} friend request${n > 1 ? 's' : ''}`); b.append(i); } if ($('tabF')) $('tabF').textContent = tabName(n); }
  function tabName(n) { return n ? `Friends (${n})` : 'Friends'; }
  function tabs() {
    const b = (k, t, id) => { const e = el('button', t, {id, onclick() { tab = k; draw(); if (k === 'friends') friends.load(); }}); e.setAttribute('aria-pressed', tab === k); return e; };
    return el('div', '', {className: 'row'}, b('pub', 'Public', 'tabP'), b('friends', tabName(friends.asks), 'tabF'));
  }
  function visRow() {
    const pick = v => () => { pub = v; if (R && host) { info.pub = v; meta(); tell(); } draw(); }, b = (t, v) => { const e = el('button', t, {onclick: pick(v)}); e.setAttribute('aria-pressed', pub === v); return e; };
    return el('div', '', {className: 'vis'}, el('div', '', {className: 'row'}, b('Private', false), b('Public', true)), el('span', pub ? 'Your room is in the list, everyone can join' : 'Your room only opens with the code', {className: 'cap'}));
  }
  // extra rules, only the host of a room can pick them
  function ruleRow() {
    const has = k => info.rules.includes(k), b = ([k, n]) => { const e = el('button', n, {onclick() { info.rules = RU.clean(has(k) ? info.rules.filter(r => r !== k) : [...info.rules, k]); if (host) tell(); else sendCfg(); }}); e.dataset.r = k; e.disabled = !RU.fits([k], info.mode).length; e.setAttribute('aria-pressed', has(k)); return e; }, row = el('div', '', {id: 'rules', className: 'row'}, ...Object.entries(RU.RULES).map(b));
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Extra rules'); return el('div', '', {className: 'vis'}, el('span', 'Extra rules', {className: 'cap'}), row);
  }
  // race laps, only the host of a room can pick them, and only in Race
  function lapRow() {
    const n = lapsOn(), b = k => { const e = el('button', String(k), {onclick() { info.laps = MD.laps(k); if (host) tell(); else sendCfg(); }}); e.dataset.n = k; e.setAttribute('aria-pressed', k === n); return e; }, row = el('div', '', {id: 'roomLaps', className: 'row'}, ...MD.LAPS.map(b));
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Laps'); return el('div', '', {className: 'vis'}, el('span', 'Advanced', {className: 'cap'}), el('span', 'Laps', {className: 'cap'}), row);
  }
  // how many gold power-ups a match has, only the host of a room can pick it
  function goldRow() {
    const n = goldsOn(), b = k => { const e = el('button', String(k || 'Off'), {onclick() { info.golds = PO.golds(k); if (host) tell(); else sendCfg(); }}); e.dataset.n = k; e.setAttribute('aria-pressed', k === n); return e; }, row = el('div', '', {id: 'roomGolds', className: 'row'}, ...PO.GOLDS.map(b));
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Gold power-ups per match'); return el('div', '', {className: 'vis'}, el('span', 'Gold power-ups per match', {className: 'cap'}), row);
  }
  function draw() {
    const inside = state === 'room'; cls('inroom', inside); cls('guest', inside && !boss()); cls('autoroom', inside && info.auto); cls('tv', tv && host);
    if (!inside) G.preview(); // out of the room: your own map again
    if (state === 'off') { hideTv(); return; }
    if (tv && host && (state === 'wait' || inside)) return drawTv();
    if (inside) return drawRoom();
    if (G.page !== 'mp') G.go('mp');
    const box = $('net'), typed = $('incode'); if (typed && state !== 'wait') codeWant = typed.value; box.textContent = ''; box.className = '';
    if (state === 'wait') { if (tv) { $('tvBox').hidden = false; $('tvBig').textContent = '…'; return; } box.append(el('p', 'Connecting...', {id: 'wait'})); return; }
    const c = el('input', '', {id: 'incode', maxLength: 6, value: Y.roomField({typed: typed ? typed.value : null, held: codeWant, query: location.search, used: queryUsed}), placeholder: 'XXXXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false}), go = () => join(c.value);
    c.setAttribute('aria-label', 'Room code'); queryUsed = true; c.oninput = () => { codeWant = c.value; dropRoomQuery(); }; c.onkeydown = e => { if (e.key === 'Enter') go(); };
    const r = Y.record(G.store.mp), num = (v, t) => el('span', '', {}, el('b', v), t);
    $('rec').textContent = ''; $('rec').append(num(r.wins, 'Wins'), num(r.kills, 'Wrecks'), num(Y.kd(r), 'W/D'), num(r.streak, 'Best streak'));
    box.className = 'two'; box.append(
      el('div', '', {id: 'mpL'}, ...oops ? [el('p', oops, {id: 'oops'})] : [], el('button', 'Quick Play', {id: 'quick', className: 'b go', onclick: quick}), el('div', '', {id: 'joinR'}, c, el('button', 'Join Room', {id: 'join', className: 'b', onclick: go})), el('button', 'Host Room', {id: 'host', className: 'b', onclick: hostRoom}), visRow()),
      el('div', '', {className: 'box'}, el('div', '', {id: 'pub'}, friends ? tabs() : el('b', 'Public Lobbies', {}, el('small', '', {id: 'live'})), el('button', 'Refresh', {id: 'fresh', className: 'b', onclick() { refresh(); if (friends && tab === 'friends') friends.load(); }})), friends && tab === 'friends' ? friends.el : el('div', '', {id: 'list'})));
    drawList();
  }
  function hideTv() { const b = $('tvBox'), i = $('tvId'); if (b) b.hidden = true; if (i) i.hidden = true; $('tvBack').hidden = true; calmBack(); document.body.classList.remove('tv', 'tvplay'); for (const id of ['play', 'pickB', 'now', 'links', 'bank']) if ($(id)) $(id).hidden = false; }
  // the way back from TV mode: a button and Esc. In a match it only shows when the mouse moves or a key goes down. Leaving closes the room, so with phones in it you press twice
  let backT = 0, sureT = 0;
  function calmBack() { clearTimeout(sureT); sureT = 0; const b = $('tvBack'); b.textContent = 'Back'; b.classList.remove('sure'); }
  function showBack() { const b = $('tvBack'); b.hidden = false; b.classList.toggle('quiet', !!G.net && !backT && !sureT); }
  function wakeBack() { if (!tv || !host) return; clearTimeout(backT); backT = setTimeout(() => { backT = 0; if (tv && host) showBack(); }, 3000); showBack(); }
  function tvLeave() {
    if (!tv || !host) return;
    if (!phonesIn().length || sureT) return leave();
    const b = $('tvBack'); b.textContent = 'Press again to close the room'; b.classList.add('sure'); sureT = setTimeout(() => { calmBack(); if (tv && host) showBack(); }, 4000); wakeBack();
  }
  function phonesIn() { return [...people].filter(([id]) => id); }
  const PAL = [0x22f0ff, 0xff2bd6, 0xc6ff3d, 0xff9a2e, 0x9b6bff, 0xffe14a, 0x3f74ff, 0xe8ecff, 0x35f0a0, 0xd08a5a], hex = n => '#' + n.toString(16).padStart(6, '0'), SKILL = ['Easy', 'Normal', 'Hard'];
  function tvCols() {
    const looks = phonesIn().map(([id]) => wears.get(id) || null), bots = Math.max(0, carts() - looks.length);
    return LK.colors([...looks, ...Array(bots).fill(null)], PAL);
  }
  function tvRow(name, color, {mgr, bot} = {}) {
    const li = el('li', '', {className: bot ? 'bot' : ''}); li.style.color = color;
    li.append(el('i', ''), el('b', name));
    if (mgr) li.append(el('span', 'Manager', {className: 'mgr'}));
    if (bot) li.append(el('small', 'Bot'));
    return li;
  }
  function fillTvLobby() {
    const list = phonesIn(), cols = tvCols(), names = [...G.BOTS.slice(1), 'Zap'];
    $('tvSlots').textContent = `${list.length}/${phoneMax()}`;
    $('tvWho').textContent = '';
    list.forEach(([id, n], i) => $('tvWho').append(tvRow(n, hex(cols[i] || 0x9aa0b8), {mgr: id === info.mgr})));
    const used = new Set(list.map(([, n]) => n)), bots = names.filter(n => !used.has(n));
    for (let i = 0; i < carts() - list.length; i++) $('tvWho').append(tvRow(bots[i] || `Bot ${i + 1}`, hex(cols[list.length + i]), {bot: true}));
    const rules = RU.names(rulesOn()), skill = SKILL[info.skill] || 'Normal';
    const rows = [['Mode', modeName(info.mode)], ['Map', mapName(info.map)]];
    if (info.mode === 'race') rows.push(['Laps', String(lapsOn())]);
    if (PO.hasGold(info.mode)) rows.push(['Gold power-ups', String(goldsOn() || 'Off')]);
    rows.push(['Bots', `${Math.max(0, carts() - list.length)} · ${skill}`], ['Advanced', rules.length ? rules.join(', ') : 'None']);
    $('tvSet').textContent = '';
    for (const [k, v] of rows) $('tvSet').append(el('div', '', {}, el('span', k), el('b', v)));
    const day = window.CartDay && CartDay.on(info.mode);
    $('tvDay').hidden = !day; $('tvDay').textContent = day ? 'Mode of the day' : '';
  }
  function drawTv() {
    const playing = !!G.net, list = phonesIn(), code = R && R.code || '';
    const showMenu = on => { if ($('menu').hidden === !on) return; $('menu').hidden = !on; };
    document.body.classList.add('tv'); document.body.classList.toggle('tvplay', playing || list.length > 0);
    showBack();
    if ($('tvId')) { $('tvId').textContent = code; $('tvId').hidden = !list.length && !playing; }
    if (state === 'wait') { showMenu(true); if (G.page !== 'home') G.go('home'); $('tvBox').hidden = false; $('tvBig').textContent = '…'; $('tvWho').textContent = ''; $('tvSlots').textContent = ''; $('tvSet').textContent = ''; $('tvDay').hidden = true; return; }
    if (playing) { $('tvBox').hidden = true; showMenu(false); $('hud').hidden = true; return; }
    if (!list.length) {
      showMenu(true); if (G.page !== 'home') G.go('home');
      $('tvBox').hidden = false; $('tvBig').textContent = code; fillTvLobby();
      for (const id of ['play', 'pickB', 'now', 'links', 'bank']) if ($(id)) $(id).hidden = true;
      return;
    }
    for (const id of ['play', 'pickB', 'now', 'links', 'bank']) if ($(id)) $(id).hidden = false;
    showMenu(false); $('tvBox').hidden = false; $('tvBig').textContent = '';
    fillTvLobby();
    G.preview(info.map);
  }
  function pickMgr() { info.mgr = phones()[0] || 0; }
  function applyCfg(m) {
    if (!m || typeof m !== 'object') return;
    if (KINDS.includes(m.mode)) info.mode = m.mode;
    info.map = fits(m.map, info.mode); info.rules = RU.clean(m.rules); info.laps = MD.laps(m.laps); info.golds = PO.golds(m.golds); info.skill = [0, 1, 2].includes(m.skill) ? m.skill : info.skill;
    G.preview(info.map); meta(); tell();
  }
  function sendCfg() { if (!R || host || !boss()) return; R.send(0, {t: 'cfg', map: G.map, mode: G.kind, skill: G.skill, rules: info.rules, laps: lapsOn(), golds: goldsOn()}); }
  // a room shows on its own page, and next to the match menu while you play
  function drawRoom() {
    const playing = !!G.net, menu = !$('menu').hidden; $('stopRoom').hidden = !playing; if (menu && !playing && !['room', 'end', 'set', 'garage'].includes(G.page)) G.go('room');
    if (people.size) G.preview(info.map); // a guest first has to hear which map it is
    const keep = [$('modes'), $('maps'), $('skill')], sets = el('div', '', {className: 'rm'});
    const can = boss();
    const sh = el('button', 'Send link', {id: 'share', className: 'b'});
    sh.onclick = async () => { const url = Y.shareUrl(R.code, location); try { if (navigator.share) await navigator.share({title: 'BumperCade', url}); else { await navigator.clipboard.writeText(url); sh.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') sh.textContent = R.code; } };
    const top = el('div', '', {className: 'rm'}, el('div', '', {}, el('span', info.pub ? 'Public room' : 'Private room', {className: 'cap'}), el('div', R.code, {id: 'code'}), el('ul', '', {id: 'who'}, ...[...people].filter(([id]) => !tv || id).map(person))));
    const why = nextAt ? el('p', '', {className: 'next'}) : can && !(tv && info.on) ? null : el('p', info.on ? 'A match is on. You play from the next round.' : tv ? 'The first phone starts the match.' : 'The host starts the match.');
    if (!playing) top.append(why || el('button', people.size > 1 ? 'Start' : 'Start with bots', {id: 'start', className: 'b go', onclick: () => { if (host) start(); else { sendCfg(); R.send(0, {t: 'go'}); } }}));
    top.append(el('div', '', {className: 'pair'}, sh, el('button', 'Leave', {id: 'leave', className: 'b', onclick: leave})));
    if (boss() && !info.auto) sets.append(...playing ? [] : [ruleRow(), ...info.mode === 'race' ? [lapRow()] : [], ...PO.hasGold(info.mode) ? [goldRow()] : []], tv ? [] : visRow());
    if (friends) sets.append(friends.room());
    if (!playing && can) sets.prepend(...keep);
    if (!playing && (info.auto || !can)) sets.append(el('p', nextAt ? `${modeName(info.mode)}. The next map is a surprise.` : `${modeName(info.mode)}, ${mapName(info.map)}`));
    if ((playing || !boss()) && rulesOn().length) sets.append(el('p', `Extra rules: ${RU.names(rulesOn()).join(', ')}`));
    if ((playing || !boss() || info.auto) && info.mode === 'race') sets.append(el('p', `Laps: ${lapsOn()}`));
    if ((playing || !boss()) && PO.hasGold(info.mode)) sets.append(el('p', `Gold power-ups: ${goldsOn() || 'Off'}`));
    if (host && !tv) sets.append(el('p', 'Keep this page open and in front.' + (info.pub ? '' : ' When you leave, the room closes.'), {className: 'cap'}));
    if (tv && !host && boss()) sets.append(el('p', 'You pick the match. The TV shows it.', {className: 'cap'}));
    if (tv && !host && !boss()) sets.append(el('p', 'The first phone in the room starts the match.', {className: 'cap'}));
    $('stopRoom').textContent = ''; const at = playing ? $('stopRoom') : $('room'); if (playing) $('pick').append(...keep); at.textContent = '';
    if (playing) { top.append(sets); at.append(top); } else at.append(el('div', '', {className: 'bar'}, el('h1', 'Your room'), el('button', 'Garage', {id: 'roomGar', className: 'b', onclick() { G.audio(); G.garage.open(); }}), el('button', 'Settings', {id: 'roomSet', className: 'b', onclick() { G.go('set'); }})), el('div', '', {className: 'two'}, el('div', '', {className: 'box'}, top), el('div', '', {className: 'box'}, sets)));
    if (G.page === 'end') { $('endM').textContent = 'Room'; $('again').hidden = !!why; $('endNote').hidden = !why; if (why) { $('endNote').textContent = nextAt ? '' : 'The host starts the next round.'; $('endNote').className = why.className; } }
    G.showMap(); clock();
  }
  const person = ([id, n]) => el('li', n, {}, ...id === 0 ? [el('small', tv ? '(TV)' : '(host)')] : (host || boss()) && !info.auto && id ? [kickB(id, n)] : []);
  /* teams: everybody picks one in the 10 seconds before the countdown. After that it is fixed */
  const seated = () => [...(tv ? [] : [0]), ...H.seats.keys()];
  function toTeam(id, t) { // host
    if (!H || G.net !== H || !(G.count > TM.SOON) || !MODES[info.mode].teams || !seated().includes(id) || !picks.can(id, t) || !H.pick(id, t, picks.list().filter(([, x]) => x === t).map(([k]) => k))) return;
    picks.set(id, t); G.regroup(); tellTeams();
  }
  function tellTeams() { if (picks.all(seated())) G.hurry(TM.SOON); const l = seated().map(p => [p ? H.seats.get(p).cart : 0, picks.get(p) === undefined ? 0 : 1]); seats = new Map(l.map(([c, on]) => [c, !!on])); const m = {t: 'teams', picks: picks.list(), seats: l, left: G.count, now: H.now()}; for (const p of H.seats.keys()) R.send(p, m); }
  // two taps, because a removed player can not come back in this room
  function kickB(id, name) {
    const b = el('button', sure === id ? 'Sure?' : 'Remove', {onclick() { if (sure === id) { sure = 0; R.tell({t: 'kick', id}); b.disabled = true; } else { sure = id; drawRoom(); } }}); b.setAttribute('aria-label', `Remove ${name}`); return b;
  }
  function drawList() {
    if (friends && tab === 'friends') return friends.draw(); const box = $('list'); if (!box) return; if ($('live')) $('live').textContent = busy ? 'Refreshing' : rooms.length ? `${rooms.length} live` : '';
    const back = left && Date.now() - left.at < KEEP && !rooms.some(r => r.code === left.code) ? left : null; box.textContent = '';
    const dayCode = openRooms()[0] && openRooms()[0].code;
    const row = (r, n, t, f, on) => box.append(el('div', '', {className: on ? 'on' : ''}, el('b', r.live ? r.map : mapName(r.map), {}, el('small', `${modeName(r.mode)}, ${r.code}${r.code === dayCode ? ', Today' : ''}`)), el('i', n), el('button', t, {onclick: f, disabled: n === 'Full'})));
    if (back) row(back, 'Open', 'Keep playing', () => playOpen(back), true);
    for (const r of rooms) row({...r, live: true}, Y.seat(r) ? `${r.players} of ${r.max}` : 'Full', 'Join', () => join(r.code));
    for (const r of Y.fill(rooms, openRooms()).filter(r => !back || r.code !== back.code)) row(r, r.code === dayCode ? 'Today' : 'Open', 'Play', () => playOpen(r));
  }
  async function refresh() {
    busy = true; drawList();
    try { const d = await (await fetch(base + '/lobbies')).json(); rooms = (Array.isArray(d.lobbies) ? d.lobbies : []).filter(r => /^[A-Z0-9]{6}$/.test(r.code)).map(r => ({code: r.code, map: String(r.map).slice(0, 16), mode: String(r.mode), players: r.players | 0, max: r.max | 0})); } catch (e) { rooms = []; }
    busy = false; drawList(); return rooms;
  }

  const WHY = {'no-room': 'No room with that code.', full: 'That room is full.', taken: 'That code is in use. Try again.', kicked: 'The host removed you from that room.', version: 'You and the host have different versions of the game. Both close it and open it again.', 'host-left': 'The host left, so the room is closed.', lost: 'The connection was lost.', unreachable: 'The online server can not be reached.'};
  const page = (why = '') => { if (!named()) { state = 'page'; oops = why || (G.account && G.account.user ? 'Pick a nickname to play online.' : 'Pick a guest nickname, or sign in with Google and pick a nickname.'); if (G.account) G.account.pick(); draw(); return; } state = 'page'; oops = why; draw(); refresh(); };
  // gives '' when you are in the room, else why not
  function connect(asHost, code, o = {}) {
    G.audio(); host = asHost; tv = !!o.tv; oops = ''; state = 'wait'; draw(); people = new Map(); wears = new Map(); picks.clear(); waited.clear(); mine = 0; H = M = null; sure = 0; info = {v: N.VERSION, pub: !!o.pub, auto: !!o.auto, map: fits(o.map, o.mode), mode: KINDS.includes(o.mode) ? o.mode : 'last', rules: RU.clean(o.rules), laps: MD.laps(o.laps), golds: PO.golds(o.golds), skill: [0, 1, 2].includes(o.skill) ? o.skill : G.skill, tv, mgr: 0, on: false};
    return new Promise(done => {
      let up = false;
      const on = {
        open(id) { mine = id; up = true; left = null; state = 'room'; if (host) { people.set(0, tv ? 'TV' : myName()); meta(); } else R.send(0, {t: 'look', look: G.look()}); draw(); if (friends) friends.load(); done(''); },
        join(id, name) { people.set(id, clean(name) || 'Player'); if (tv && host && !info.mgr) info.mgr = id; if (H && G.net === H) { enter(id, Math.ceil(G.count), true); if (G.count > 0 && MODES[info.mode].teams) tellTeams(); } tell(); },
        left(id) { if (sure === id) sure = 0; people.delete(id); wears.delete(id); waited.delete(id); picks.drop(id); if (H) { H.unseat(id); if (G.net === H && G.count > 0 && MODES[info.mode].teams) tellTeams(); } if (tv && host && id === info.mgr) pickMgr(); tell(); },
        data(id, m) { if (host) { if (m instanceof ArrayBuffer) { if (H) H.input(id, m); } else if (m.t === 'look') { wears.set(id, LK.clean(m.look)); if (H && G.net === H) refreshNames(); if (tv) draw(); } else if (m.t === 'face') passFace(id, m.f); else if (m.t === 'team') toTeam(id, m.team); else if (tv && id === info.mgr && m.t === 'cfg') applyCfg(m); else if (tv && id === info.mgr && m.t === 'go' && !G.net) start(); } else if (id === 0) fromHost(m); },
        close(why) {
          if (!up) return done(why);
          if (why === 'host-left' && info.pub) left = {code: R.code, map: info.map, mode: info.mode, auto: info.auto, rules: info.rules, laps: info.laps, golds: info.golds, at: Date.now()};
          R = H = null; stopClock(); const wasTv = tv; tv = false; hideTv(); state = wasTv ? 'off' : 'page'; G.stopNet(true); if (wasTv) { draw(); G.go('home'); } else page(left ? 'The host left. Press Keep playing to go on with the others.' : WHY[why] || WHY.lost);
        }
      };
      R = CartRoom.room({base, code, host: asHost, name: tv ? 'TVHost' : myName(), who: device(), uid: G.account && G.account.user && G.account.user.uid, tv: tv && asHost, on});
    });
  }
  async function join(code) {
    if (!named()) return page();
    code = String(code || '').trim().toUpperCase(); codeWant = code; queryUsed = true; dropRoomQuery(); if ($('incode')) $('incode').value = code;
    if (!/^[A-Z0-9]{6}$/.test(code)) { oops = code.length === 4 ? 'Old 4-character codes no longer work. Ask for a 6-character code.' : 'A code has 6 letters or digits.'; if (state === 'off') return page(oops); return draw(); }
    if (state === 'room' && R && R.code === code) return;
    if (state === 'room') leave(); else if (G.net) G.stopNet();
    const why = await connect(false, code); if (why) page(WHY[why]);
  }
  async function hostRoom() { if (!named()) return page(); let why = 'taken'; for (let i = 0; i < 4 && why === 'taken'; i++) why = await connect(true, Y.code(), {pub, map: fits(G.map, G.kind), mode: G.kind, laps: G.laps, golds: G.golds}); if (why) page(WHY[why]); }
  async function tvHost() {
    const Tv = window.CartTv, wide = innerWidth, high = innerHeight, coarse = matchMedia('(pointer:coarse)').matches;
    if (!Tv || !Tv.desk({w: wide, h: high, coarse, ua: navigator.userAgent, touch: navigator.maxTouchPoints | 0})) return;
    let why = 'taken'; for (let i = 0; i < 4 && why === 'taken'; i++) why = await connect(true, Y.code(), {tv: true, pub: false, map: fits(G.map, G.kind), mode: G.kind, laps: G.laps, golds: G.golds, skill: G.skill});
    if (why) { tv = false; state = 'off'; draw(); G.go('home'); const lead = document.getElementById('lead'); if (lead) { lead.textContent = WHY[why] || WHY.lost; lead.hidden = false; } }
  }
  // Press an open room: be its host, or join the player who was faster. No seat there: a public room of your own
  async function playOpen(r) {
    if (!named()) return page();
    const o = {pub: true, auto: r.auto !== false, map: r.map, mode: r.mode, rules: r.rules, laps: r.laps, golds: r.golds}; let why = await connect(true, r.code, o);
    if (why === 'taken') { why = await connect(false, r.code); if (['full', 'no-room', 'kicked'].includes(why)) why = await connect(true, Y.code(), o); }
    if (why) return page(WHY[why]);
    if (host && info.auto) start();
  }
  async function quick() {
    if (!named()) return page();
    state = 'wait'; oops = ''; draw(); const r = Y.best(await refresh());
    if (r && !await connect(false, r.code)) return;
    playOpen(openRooms()[0]);
  }
  function leave() { if (R) R.leave(); R = H = null; stopClock(); const wasTv = tv; tv = false; hideTv(); state = wasTv ? 'off' : 'page'; G.stopNet(); queryUsed = true; dropRoomQuery(); if (wasTv) { draw(); G.go('home'); } else page(); }

  /* between two rounds of an open room */
  function clock() { if (nextAt) for (const e of document.querySelectorAll('.next')) e.textContent = `Next round in ${Math.max(0, Math.ceil((nextAt - Date.now()) / 1000))}`; }
  function stopClock() { clearInterval(timer); timer = nextAt = 0; }
  function wait() { stopClock(); nextAt = Date.now() + NEXT * 1000; timer = setInterval(() => { clock(); if (Date.now() >= nextAt) { stopClock(); if (host && R) { info.map = surprise(); start(); } else draw(); } }, 250); }
  function ended() { if (info.auto) wait(); info.on = false; H = M = null; if (host) { meta(); tell(); } }

  /* host */
  const meta = () => { if (R && host) R.tell({t: 'meta', pub: info.pub, map: mapName(info.map), mode: info.mode}); };
  setInterval(meta, 20000); setInterval(() => { if (state === 'page' && !document.hidden) refresh(); }, 10000);
  function tell() { if (!R || !host) return; for (const id of people.keys()) if (id) R.send(id, {t: 'who', who: [...people], info}); draw(); }
  function cartNames() {
    const by = tv ? ['Zap', ...G.BOTS.slice(1)] : [people.get(0), ...G.BOTS.slice(1)]; for (const [p, s] of H.seats) by[s.cart] = people.get(p) || 'Player';
    return by;
  }
  function names(me) { // by cart, as seen from cart `me`
    const by = cartNames();
    return by.map((n, i) => by[N.swap(i, me)]).map((n, i) => i ? n : 'You');
  }
  function cartLooks() {
    const by = G.BOTS.map(() => null); if (!tv) by[0] = LK.clean(G.look()); for (const [p, s] of H.seats) by[s.cart] = wears.get(p) || LK.clean();
    return by;
  }
  function looks(me) { // the same, but what they wear; a bot has null
    const by = cartLooks();
    return by.map((n, i) => by[N.swap(i, me)]);
  }
  function enter(id, wait, late) { const cart = H.seats.has(id) ? H.seats.get(id).cart : H.seat(id); if (cart < 0) return void waited.add(id); if (late) refreshNames(id); R.send(id, {t: 'start', me: cart, wait, names: names(cart), looks: looks(cart), opts: H.opts, now: H.now()}); }
  function refreshNames(but) { (tv ? cartNames() : names(0)).forEach((x, i) => H.names[i] = x); for (const [p, s] of H.seats) if (p !== but) R.send(p, {t: 'names', names: names(s.cart), looks: looks(s.cart)}); G.dress(tv ? cartLooks() : looks(0)); }
  // a face over a cart: the host shows it and tells the others. peer 0 is the host, who already sees it. A player who sends too many is not heard
  function passFace(peer, f) {
    if (!H || G.net !== H || !E.valid(f)) return; const s = H.seats.get(peer), cart = peer ? s ? s.cart : -1 : 0; if (cart < 0 || !(H.S.carts[cart].lives > 0) || !calm(peer, performance.now() / 1000)) return;
    if (peer) G.face(cart, f); for (const p of H.seats.keys()) if (p !== peer) R.send(p, {t: 'face', id: cart, f});
  }
  function start() {
    stopClock(); info.map = fits(info.map, info.mode); H = new N.Host({n: carts(), seed: Math.random() * 1e9 | 0, skill: tv ? info.skill : info.auto ? 0 : G.skill, tune: {...CartSim.TUNE}, map: info.map, mode: info.mode, rules: rulesOn(), side: Math.random() * 2 | 0, laps: lapsOn(), golds: goldsOn(), tv}, (id, m) => R && R.send(id, m));
    picks.clear(); const wait = TM.wait(info.mode), l = [...people.keys()].filter(id => id); // teams: a random one for everybody until they pick, but the players spread over both
    for (let i = l.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [l[i], l[k]] = [l[k], l[i]]; }
    l.sort((a, b) => waited.has(b) - waited.has(a)); waited = new Set(l.filter(id => H.seat(id) < 0)); // more people than carts: take turns
    for (const id of H.seats.keys()) enter(id, wait);
    H.names = tv ? cartNames() : names(0); info.on = true; run = 0; G.startNet(H, H.names, wait, tv ? cartLooks() : looks(0)); if (MODES[info.mode].teams) tellTeams(); meta(); tell(); if (tv) drawTv();
  }

  /* guest */
  const seen = l => Array.isArray(l) ? l.slice(0, MOST).map(x => x ? LK.clean(x) : null) : []; // never trust what another player sends
  function fromHost(m) {
    if (m instanceof ArrayBuffer) { if (M && G.net === M) M.state(m); return; }
    if (m.t === 'who' && Array.isArray(m.who)) { const i = m.info || {}; tv = i.tv === true; const cap = tv ? TVMOST : MOST; people = new Map(m.who.slice(0, cap).map(([k, n]) => [+k, clean(n) || 'Player'])); if (i.v !== N.VERSION) { leave(); return page(WHY.version); } info = {v: i.v, pub: i.pub === true, auto: i.auto === true, on: i.on === true, map: fits(i.map, i.mode), mode: KINDS.includes(i.mode) ? i.mode : 'last', rules: RU.clean(i.rules), laps: MD.laps(i.laps), golds: PO.golds(i.golds), skill: [0, 1, 2].includes(i.skill) ? i.skill : 1, tv, mgr: i.mgr | 0}; draw(); }
    else if (m.t === 'teams' && M && G.net === M) { if (!(G.count > 0) && M.tick > 0) return; picks.read(m.picks); seats = new Map((Array.isArray(m.seats) ? m.seats : []).slice(0, MOST).filter(x => Array.isArray(x) && x[0] >= 0 && x[0] < M.S.carts.length).map(([c, on]) => [N.swap(+c, M.me), on === 1])); if (M.regroup(m.now)) G.regroup(); if (m.left > 0) G.hurry(+m.left); }
    else if (m.t === 'ev' && M && Array.isArray(m.ev)) M.events(m);
    else if (m.t === 'face' && M && G.net === M && E.valid(m.f) && Number.isInteger(m.id) && m.id >= 0 && m.id < M.S.carts.length && m.id !== M.me) G.face(N.swap(m.id, M.me), m.f);
    else if (m.t === 'names' && M && Array.isArray(m.names)) { m.names.slice(0, MOST).forEach((n, i) => M.names[i] = clean(n) || 'Player'); if (G.net === M) G.dress(seen(m.looks)); }
    else if (m.t === 'start' && m.me >= (info.tv ? 0 : 1) && m.me < MD.seats(m.opts && m.opts.mode) && Array.isArray(m.names) && m.opts) {
      stopClock(); M = new N.Guest({n: MD.seats(m.opts.mode), skill: 1, map: fits(String(m.opts.map || 'fair'), String(m.opts.mode)), mode: String(m.opts.mode), rules: m.opts.rules, side: m.opts.side === 1 ? 1 : 0, laps: m.opts.laps, golds: m.opts.golds}, m.me, b => R && R.send(0, b)); M.names = m.names.slice(0, MOST).map(n => clean(n) || 'Player'); M.first(m.now);
      run = 0; picks.clear(); seats = new Map([[0, false]]); G.startNet(M, M.names, m.wait > 0 ? Math.min(TM.ALL, +m.wait) : 0, seen(m.looks)); draw();
    }
  }

  $('maps').addEventListener('click', () => { if (!R || info.auto || G.net) return; if (host && !tv) { const next = fits(G.map, info.mode); if (info.map !== next) { info.map = next; meta(); tell(); } } else if (boss()) sendCfg(); }); // the host, or the manager phone in a TV room, picks the map
  $('modes').addEventListener('click', () => { if (!R || info.auto || G.net) return; if (host && !tv) { if (info.mode !== G.kind) { info.mode = G.kind; info.map = fits(G.map, info.mode); meta(); tell(); } } else if (boss()) sendCfg(); }); // and the mode; Race keeps a track, other modes keep an arena
  $('skill').addEventListener('click', () => { if (tv && boss() && !host) sendCfg(); });
  $('golds').addEventListener('click', () => { if (tv && boss() && !host) sendCfg(); });
  $('laps').addEventListener('click', () => { if (tv && boss() && !host) sendCfg(); });
  $('goOn').onclick = () => page(); $('back').onclick = () => { state = 'off'; oops = ''; queryUsed = true; dropRoomQuery(); draw(); G.go('home'); };
  $('tvBack').onclick = tvLeave; addEventListener('pointermove', wakeBack, {passive: true}); addEventListener('pointerdown', wakeBack, {passive: true});
  // before the page hears it: a key on the TV never pauses the match
  addEventListener('keydown', e => { if (!tv || !host) return; if (e.code === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) tvLeave(); } else wakeBack(); }, true);
  addEventListener('pagehide', () => { if (R) R.leave(); });
  // the page ends or pauses a match by itself, so look at the menu each time it opens
  new MutationObserver(() => { if (state !== 'room') return; if (tv && host) { if (!G.net && H) { ended(); draw(); } return; } if ($('menu').hidden) return; if (!G.net && (H || M)) ended(); draw(); }).observe($('menu'), {attributes: true, attributeFilter: ['hidden']});
  // for the panel at the start, see cart-teams.js
  const team = () => ({mine: picks.get(mine), half: carts() / 2, seats});
  window.online = {start, join, tvHost, get team() { return team(); }, choose(t) { if (state !== 'room' || !R) return; if (host) { if (!tv) toTeam(0, t); } else R.send(0, {t: 'team', team: t}); }, wore() { if (state === 'room' && R && !host) R.send(0, {t: 'look', look: G.look()}); }, /* you put on something else in the Garage: tell the host, who knows its own look */ face(f) { if (state !== 'room' || !R) return; if (host) passFace(0, f); else if (M && G.net === M) R.send(0, {t: 'face', f}); }, get room() { return R; }, get people() { return people; }, get state() { return state; }, get info() { return info; }, get next() { return nextAt; }, get tv() { return tv && host; }, get watch() { return tv; },
    back() { if (tv && host && !G.net && H) ended(); draw(); },
    saw(e) { if (state !== 'room' || tv && host) return; const r = Y.record(G.store.mp); const was = JSON.stringify(r); run = Y.count(r, run, e, G.S.carts[0].place === 1); if (JSON.stringify(r) !== was) { G.store.mp = r; G.save(); } }};
  if (codeWant) page(); else if (q.get('room')) dropRoomQuery();
})();
