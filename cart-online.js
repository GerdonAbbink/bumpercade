// The online part of the menu: host a room, join one with a code, start rounds.
(function () {
  'use strict';
  const G = window.bumper, N = window.CartNet, $ = id => document.getElementById(id); if (!G) return;
  const SIGNS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PEOPLE = 5; // no signs that look alike
  const clean = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 10);
  const q = new URLSearchParams(location.search), base = location.origin;

  document.head.insertAdjacentHTML('beforeend', `<style>
#goOn{width:100%;height:50px;margin-top:10px;border-radius:14px;border:2px solid var(--c);background:#101026d0;font-size:18px}
#net{background:var(--panel);border-radius:14px;padding:14px;margin-bottom:10px}#net p{margin:0 0 10px;font-size:15px}#net p:last-child{margin:0}
#net input{width:100%;height:48px;border-radius:12px;border:2px solid #ffffff2e;background:var(--bg);color:var(--ink);font:700 18px "Chakra Petch",system-ui,sans-serif;padding:0 14px;margin:4px 0 10px;user-select:text;-webkit-user-select:text}
#net label{font-size:14px;color:var(--mut)}#net .row input{flex:1;min-width:0;margin:0;text-transform:uppercase;letter-spacing:.2em}#net .big{width:100%;height:52px;border:0;border-radius:14px;background:var(--p);font-size:19px;margin-bottom:10px}#net button:disabled{opacity:.5}
#code{font-weight:700;font-size:44px;line-height:1;letter-spacing:.12em;color:var(--l);user-select:text;-webkit-user-select:text}#who{list-style:none;margin:10px 0;padding:0;font-size:17px}#who small{color:var(--mut)}#oops{color:#ff8ba0}
.inroom #play,.inroom #tuneB,.inroom #tune,.inroom #goOn,.netopen #play,.netopen #goOn,.netopen #tuneB,.netopen #tune{display:none}.inmatch #play{display:block}.guest #skill,.netopen #skill,.netopen #lead,.netopen #keys,.inroom #keys,.inroom:has(#res[hidden]) #lead{display:none}
@media (max-height:480px){#net input,#net .big{height:44px}#net input{margin-bottom:8px}#net .big{margin-bottom:8px}#code{font-size:34px}}</style>`);
  $('play').insertAdjacentHTML('afterend', '<button id="goOn">Play online</button>'); $('play').insertAdjacentHTML('beforebegin', '<div id="net" hidden></div>');

  let R = null, host = false, people = new Map(), state = 'off', oops = '', H = null; // state: off, form, wait, room
  const cls = (n, on) => document.body.classList.toggle(n, on), myName = () => clean(G.store.name) || 'Player';
  const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), {textContent: text, ...props});

  function draw() {
    const box = $('net'); box.hidden = state === 'off'; cls('netopen', state === 'form' || state === 'wait'); cls('inroom', state === 'room'); cls('guest', state === 'room' && !host); cls('inmatch', state === 'room' && !!G.net); box.textContent = '';
    if (state === 'off') return;
    if (oops) box.append(el('p', oops, {id: 'oops'}));
    if (state === 'wait') { box.append(el('p', 'Connecting...')); return; }
    if (state === 'form') {
      const nl = el('label', 'Your name', {htmlFor: 'myname'}), n = el('input', '', {id: 'myname', maxLength: 10, value: clean(G.store.name), autocomplete: 'off'}), c = el('input', '', {id: 'incode', maxLength: 4, value: (q.get('room') || '').slice(0, 4), placeholder: 'Code', autocomplete: 'off', autocapitalize: 'characters'}), row = el('div', '', {className: 'row'}), j = el('button', 'Join');
      c.setAttribute('aria-label', 'Room code'); c.spellcheck = n.spellcheck = false; n.oninput = () => { G.store.name = clean(n.value); G.save(); }; j.onclick = () => join(c.value); c.onkeydown = e => e.key === 'Enter' && join(c.value); row.append(c, j);
      box.append(nl, n, el('button', 'Host a room', {className: 'big', onclick: () => open(true)}), row, el('button', 'Back', {id: 'back', style: 'background:none;border:0;color:var(--c);height:44px;padding:0', onclick: () => { state = 'off'; oops = ''; draw(); }})); return;
    }
    box.append(el('label', 'Room code'), el('div', R.code, {id: 'code'}));
    const ul = el('ul', '', {id: 'who'}); for (const [id, n] of people) { const li = el('li', n); li.append(el('small', id === 0 ? ' (host)' : '')); ul.append(li); } box.append(ul);
    if (!G.net) { if (host) box.append(el('button', people.size > 1 ? 'Start' : 'Start with bots only', {id: 'start', className: 'big', onclick: start})); else box.append(el('p', 'The host starts the match.')); }
    const row = el('div', '', {className: 'row'}), sh = el('button', 'Send link', {id: 'share'});
    sh.onclick = async () => { const url = `${base}/?room=${R.code}`; try { if (navigator.share) await navigator.share({title: 'BumperCade', url}); else { await navigator.clipboard.writeText(url); sh.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') sh.textContent = R.code; } };
    row.append(sh, el('button', 'Leave', {id: 'leave', onclick: leave})); box.append(row);
    if (host) box.append(el('p', 'Keep this page open and in front. When you leave, the room closes.'));
  }

  const WHY = {'no-room': 'No room with that code.', full: 'That room is full.', taken: 'That code is in use. Try again.', 'host-left': 'The host left, so the room is closed.', lost: 'The connection was lost.', unreachable: 'The online server can not be reached.'};
  function join(code) { code = code.trim().toUpperCase(); if (/^[A-Z0-9]{4}$/.test(code)) open(false, code); else { oops = 'A code has 4 letters or digits.'; draw(); } }
  function open(asHost, code, tries = 0) {
    G.audio(); host = asHost; oops = ''; state = 'wait'; draw(); people = new Map(); H = null;
    if (host) code = Array.from({length: 4}, () => SIGNS[Math.random() * SIGNS.length | 0]).join('');
    const on = {
      open() { state = 'room'; if (host) people.set(0, myName()); draw(); },
      join(id, name) { people.set(id, clean(name) || 'Player'); tell(); if (H && G.net === H) enter(id, 0); },
      left(id) { people.delete(id); if (H) H.unseat(id); tell(); },
      data(id, m) { if (host) { if (m instanceof ArrayBuffer && H) H.input(id, m); } else if (id === 0) fromHost(m); },
      close(why) {
        if (host && why === 'taken' && tries < 3) return open(true, '', tries + 1);
        R = null; H = null; state = 'form'; oops = WHY[why] || WHY.lost; draw(); G.stopNet('Online', oops); draw();
      }
    };
    R = CartRoom.room({base, code, host, name: myName(), on});
  }
  function leave() { if (R) R.leave(); R = H = null; state = 'off'; oops = ''; G.stopNet('BumperCade', 'You left the room.'); draw(); }

  /* host */
  function tell() { for (const id of people.keys()) if (id) R.send(id, {t: 'who', who: [...people]}); draw(); }
  function names(me) { // by cart, as seen from cart `me`
    const by = [people.get(0), ...G.BOTS.slice(1)]; for (const [p, s] of H.seats) by[s.cart] = people.get(p) || 'Player';
    return by.map((n, i) => by[N.swap(i, me)]).map((n, i) => i ? n : 'You');
  }
  function enter(id, wait) { const cart = H.seats.has(id) ? H.seats.get(id).cart : H.seat(id); if (cart < 0) return; if (!wait) refresh(id); R.send(id, {t: 'start', me: cart, wait, names: names(cart), opts: H.opts}); }
  function refresh(but) { const n = names(0); n.forEach((x, i) => G.net.names[i] = x); for (const [p, s] of H.seats) if (p !== but) R.send(p, {t: 'names', names: names(s.cart)}); }
  function start() {
    H = new N.Host({n: PEOPLE, seed: Math.random() * 1e9 | 0, skill: G.skill, tune: G.tune}, (id, m) => R && R.send(id, m));
    for (const id of people.keys()) if (id) H.seat(id);
    for (const id of H.seats.keys()) enter(id, 3);
    H.names = names(0); G.startNet(H, H.names, 3); draw();
  }

  /* guest */
  let M = null;
  function fromHost(m) {
    if (m instanceof ArrayBuffer) { if (M && G.net === M) M.state(m); return; }
    if (m.t === 'who' && Array.isArray(m.who)) { people = new Map(m.who.slice(0, PEOPLE).map(([i, n]) => [+i, clean(n) || 'Player'])); draw(); }
    else if (m.t === 'ev' && M && Array.isArray(m.ev)) M.events(m);
    else if (m.t === 'names' && M && Array.isArray(m.names)) m.names.slice(0, PEOPLE).forEach((n, i) => M.names[i] = clean(n) || 'Player');
    else if (m.t === 'start' && m.me > 0 && m.me < PEOPLE && Array.isArray(m.names)) {
      const tune = {}; for (const k in CartSim.TUNE) if (Number.isFinite(m.opts.tune[k])) tune[k] = m.opts.tune[k];
      M = new N.Guest({n: PEOPLE, skill: 1, tune, map: String(m.opts.map || 'fair')}, m.me, b => R && R.send(0, b)); M.names = m.names.slice(0, PEOPLE).map(n => clean(n) || 'Player');
      G.startNet(M, M.names, m.wait ? 3 : 0); draw();
    }
  }

  $('goOn').onclick = () => { state = 'form'; oops = ''; draw(); };
  addEventListener('pagehide', () => { if (R) R.leave(); });
  // the page ends or pauses a match by itself, so look at the menu each time it opens
  new MutationObserver(() => { if (state === 'room' && !$('menu').hidden) draw(); }).observe($('menu'), {attributes: true, attributeFilter: ['hidden']});
  if (q.get('room')) { state = 'form'; draw(); }
  window.online = {get room() { return R; }, get people() { return people; }, get state() { return state; }};
})();
