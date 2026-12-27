// The bet: when you are out for good you may guess who wins, once per match. Right pays style, wrong costs nothing.
// It runs on your own screen only, so the host and the other players do not need to know about it.
(function (root) {
  'use strict';
  const PAY = 250, TIME = 10, LOOK = 1.4; // seconds to choose; seconds in which you still see your own wreck, before the camera goes to another cart
  const inside = S => S.carts.filter(c => c.lives > 0);

  // one match: what you chose, and how long you still can
  function slip() {
    const b = {on: false, pick: -1, left: TIME, age: 0, paid: null}; // paid: null until the match is over, then what the bet gave
    return Object.assign(b, {
      open() { b.on = true; },
      can: S => b.on && b.pick < 0 && b.left > 0 && !S.over,
      choose(S, i) { if (!b.can(S) || !inside(S).some(c => c.id === i)) return false; b.pick = i; return true; },
      tick(dt) { if (!b.on) return; b.age += dt; if (b.pick < 0) b.left = Math.max(0, b.left - dt); },
      // the cart you look at while you are out: the one you bet on, as long as it is in
      watch(S) { if (!b.on || b.age < LOOK) return 0; const l = inside(S), c = l.find(c => c.id === b.pick) || l[0]; return c ? c.id : 0; },
      // gives the points, one time only
      settle(S) { if (!S.over || b.pick < 0 || b.paid !== null) return 0; return b.paid = S.winner === b.pick ? PAY : 0; },
      words: names => b.paid === null ? '' : b.paid ? `Your bet on ${names[b.pick]} was right.` : `Your bet on ${names[b.pick]} was wrong.`
    });
  }

  // The panel. o: names() and css(i) of a cart, live() is the match on the screen, skip() goes to the result, or null when others play on
  function panel(box, o) {
    let b = slip(), S = null, was = '', bar = null;
    const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
    // a finger may still be on the screen to look around, and then a phone gives no click: so listen to the finger itself
    function button(cls, key, text, f) {
      const e = el('button', cls, ''); e.append(el('kbd', '', key), text);
      e.addEventListener('pointerdown', x => x.preventDefault()); e.addEventListener('pointerup', x => { if (e.contains(document.elementFromPoint(x.clientX, x.clientY))) f(); }); e.addEventListener('click', x => { if (!x.detail) f(); }); return e;
    }
    const choose = i => { if (b.choose(S, i)) { draw(); o.chose(); } }, skip = () => { const f = o.skip(); if (f) f(); };
    function draw() {
      const l = b.can(S) ? inside(S) : [], end = o.skip(), names = o.names(), out = b.pick >= 0 && !S.carts[b.pick].lives, t = [b.on, b.pick, out, !!end, S.over, ...l.map(c => c.id + names[c.id])].join('|'); if (t === was) return; was = t;
      box.textContent = ''; bar = null; box.hidden = !b.on || S.over || !l.length && b.pick < 0 && !end; if (box.hidden) return;
      const top = el('div', 'top', ''), say = el('b', '', l.length ? 'Who will win?' : b.pick < 0 ? 'You are out' : out ? `${names[b.pick]} is out. Bet lost` : `Your bet: ${names[b.pick]}`); top.append(say); if (b.pick >= 0) say.style.color = o.css(b.pick);
      if (l.length) top.append(el('span', '', `+${PAY} style if right`)); if (end) top.append(button('skip', 'Enter', 'See result', skip)); box.append(top);
      if (!l.length) return;
      const row = el('div', 'who', ''); for (const c of l) { const e = button('', c.id, names[c.id], () => choose(c.id)); e.style.color = o.css(c.id); row.append(e); }
      bar = el('i', '', ''); box.append(row, bar);
    }
    addEventListener('keydown', e => { if (!b.on || !S || !o.live() || e.repeat) return; const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n) choose(+n[1]); else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); skip(); } });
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
