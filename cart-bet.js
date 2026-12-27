// The bet: when you are out for good you may guess who wins, once per match. Right pays style, wrong costs nothing.
// While you are out you also choose which cart you watch, with the arrows left and right of the panel.
// It runs on your own screen only, so the host and the other players do not need to know about it.
(function (root) {
  'use strict';
  const PAY = 250, TIME = 10, LOOK = 1.4; // seconds to choose; seconds in which you still see your own wreck, before the camera goes to another cart
  const inside = S => S.carts.filter(c => c.lives > 0);

  // one match: what you chose, how long you still can, and which cart you watch
  function slip() {
    const b = {on: false, pick: -1, eye: -1, left: TIME, age: 0, paid: null}; // paid: null until the match is over, then what the bet gave
    return Object.assign(b, {
      open() { b.on = true; },
      can: S => b.on && b.pick < 0 && b.left > 0 && !S.over,
      choose(S, i) { if (!b.can(S) || !inside(S).some(c => c.id === i)) return false; b.pick = b.eye = i; return true; },
      tick(dt) { if (!b.on) return; b.age += dt; if (b.pick < 0) b.left = Math.max(0, b.left - dt); },
      // the cart you look at while you are out: the one you chose, or else the one you bet on, as long as it is in. 0 is your own wreck
      watch(S) { if (!b.on || b.age < LOOK) return 0; const l = inside(S), c = l.find(c => c.id === b.eye) || l.find(c => c.id === b.pick) || l[0]; return c ? c.id : 0; },
      // to the next cart (1) or the one before (-1), round and round
      step(S, d) { const l = inside(S), at = l.findIndex(c => c.id === b.watch(S)); if (S.over || at < 0 || l.length < 2) return false; b.eye = l[(at + d + l.length) % l.length].id; return true; },
      // gives the points, one time only
      settle(S) { if (!S.over || b.pick < 0 || b.paid !== null) return 0; return b.paid = S.winner === b.pick ? PAY : 0; },
      words: names => b.paid === null ? '' : b.paid ? `Your bet on ${names[b.pick]} was right.` : `Your bet on ${names[b.pick]} was wrong.`
    });
  }

  // The panel. o: names() and css(i) of a cart, live() is the match on the screen, moved() when you go to another cart, skip() goes to the result, or null when others play on
  function panel(box, o) {
    let b = slip(), S = null, was = '', bar = null;
    const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
    // a finger may still be on the screen to look around, and then a phone gives no click: so listen to the finger itself
    function button(cls, key, text, f) {
      const e = el('button', cls, ''); e.append(el('kbd', '', key), text);
      e.addEventListener('pointerdown', x => x.preventDefault()); e.addEventListener('pointerup', x => { if (e.contains(document.elementFromPoint(x.clientX, x.clientY))) f(); }); e.addEventListener('click', x => { if (!x.detail) f(); }); return e;
    }
    const choose = i => { if (b.choose(S, i)) { draw(); o.chose(); } }, skip = () => { const f = o.skip(); if (f) f(); }, step = d => { if (b.step(S, d)) { draw(); o.moved(); } };
    const pic = d => { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(v.namespaceURI, 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); v.append(p); return v; };
    const arrow = (d, on) => { const e = button('turn', '', '', () => step(d)); e.append(pic(d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7')); e.setAttribute('aria-label', d < 0 ? 'Watch the cart before' : 'Watch the next cart'); e.disabled = !on; return e; };
    function draw() {
      const all = inside(S), l = b.can(S) ? all : [], end = o.skip(), names = o.names(), at = b.watch(S), many = all.length > 1, out = b.pick >= 0 && !S.carts[b.pick].lives, t = [b.on, b.pick, at, out, !!end, S.over, l.length, ...all.map(c => c.id + names[c.id])].join('|'); if (t === was) return; was = t;
      box.textContent = ''; bar = null; box.hidden = !b.on || S.over || !many && b.pick < 0 && !end; if (box.hidden) return;
      const mid = el('div', 'mid', ''), top = el('div', 'top', ''), say = el('b', '', l.length ? 'Who will win?' : at ? 'Watching ' : 'You are out'); top.append(say); if (!l.length && at) { const n = el('em', '', names[at]); n.style.color = o.css(at); say.append(n); }
      if (l.length) top.append(el('span', '', `+${PAY} style if right`)); else if (b.pick >= 0) { const e = el('span', '', out ? `${names[b.pick]} is out. Bet lost` : `Your bet: ${names[b.pick]}`); e.style.color = o.css(b.pick); top.append(e); }
      if (end) top.append(button('skip', 'Enter', 'See result', skip)); mid.append(top); box.append(mid); if (many) { box.prepend(arrow(-1, at)); box.append(arrow(1, at)); }
      if (!l.length) return;
      const row = el('div', 'who', ''); for (const c of l) { const e = button('', c.id, names[c.id], () => choose(c.id)); e.style.color = o.css(c.id); if (c.id === at) { e.append(pic('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z')); e.setAttribute('aria-label', `${names[c.id]}, you watch this cart`); } row.append(e); }
      bar = el('i', '', ''); mid.append(row); box.append(bar);
    }
    addEventListener('keydown', e => { if (!b.on || !S || !o.live() || e.repeat) return; const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); const d = {ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1}[e.code]; if (n) choose(+n[1]); else if (d) step(d); else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); skip(); } });
    return {
      get slip() { return b; },
      reset() { b = slip(); was = ''; box.textContent = ''; box.hidden = true; },
      tick(now, dt) {
        S = now; if (!b.on && !S.over && !S.carts[0].lives) b.open(); if (!b.on) return;
        b.tick(dt); draw(); if (bar) bar.style.transform = `scaleX(${b.left / TIME})`;
      }
    };
  }
  root.CartBet = {PAY, TIME, LOOK, slip, panel};
})(typeof window !== 'undefined' ? window : globalThis);
