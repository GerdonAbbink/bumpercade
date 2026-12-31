// Picking a team: in every mode with teams the match waits 10 seconds, and on that screen you choose blue or pink.
// Everybody starts on a random team, so who does not choose just stays there. When all have chosen it starts sooner.
// In a room the host decides and tells the others, see cart-online.js. Needs cart-modes.js.
(function (root) {
  'use strict';
  const WAIT = 10, SOON = 3; // seconds before the match; seconds that are left when everybody has chosen
  const M = root.CartModes, wait = mode => M.MODES[mode] && M.MODES[mode].teams ? WAIT : SOON;

  // who chose what. key: a player. half: a team is full with this many people
  function picks(half) {
    const l = new Map(), on = (t, but) => [...l].filter(([k, x]) => x === t && k !== but).length;
    return {
      can: (key, t) => (t === 0 || t === 1) && l.get(key) !== t && on(t, key) < half,
      set: (key, t) => l.set(key, t), get: key => l.get(key), drop: key => l.delete(key), clear: () => l.clear(), count: t => on(t),
      all: keys => keys.length > 0 && keys.every(k => l.has(k)), list: () => [...l],
      // from the host: never trust what another player sends
      read(a) { l.clear(); for (const x of Array.isArray(a) ? a.slice(0, half * 2) : []) if (Array.isArray(x) && Number.isInteger(x[0]) && (x[1] === 0 || x[1] === 1)) l.set(x[0], x[1]); }
    };
  }

  // The panel. o: css(t) the color of a team, live() is it on the screen, choose(t)
  function panel(box, o) {
    let was = '', num = null; const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
    const draw = v => {
      box.textContent = ''; const top = el('p', 'top', v.mine === undefined ? 'Pick your team' : `You are ${M.TEAMS[v.mine].toLowerCase()}`), row = el('div', 'two', ''); num = el('b', '', ''); top.append(num); box.append(top);
      M.TEAMS.forEach((name, t) => {
        const b = el('button', '', ''), mine = v.mine === t; b.type = 'button'; b.style.setProperty('--k', o.css(t)); b.setAttribute('aria-pressed', mine); b.disabled = !mine && v.half > 0 && v.names[t].length >= v.half;
        b.append(el('strong', '', name)); if (v.half) b.append(el('small', '', b.disabled ? 'Full' : `${v.names[t].length} of ${v.half}`), el('span', '', v.names[t].join(', ')));
        // a finger may still be on the screen, and then a phone gives no click: so listen to the finger itself
        b.addEventListener('pointerdown', x => x.preventDefault()); b.addEventListener('pointerup', x => { if (b.contains(document.elementFromPoint(x.clientX, x.clientY))) o.choose(t); }); b.addEventListener('click', x => { if (!x.detail) o.choose(t); });
        row.append(b);
      });
      box.append(row, el('p', 'why', v.mine === undefined ? 'No pick? Then you get a random team.' : v.goal));
    };
    addEventListener('keydown', e => { if (e.repeat || !o.live()) return; const t = {ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1}[e.code]; if (t !== undefined) o.choose(t); });
    return {
      hide() { if (was) { was = ''; box.hidden = true; box.textContent = ''; } },
      // v: mine (undefined: not chosen yet), names of both teams, half (0: alone against bots), goal of the mode
      show(v, left) { const now = JSON.stringify([v.mine, v.names, v.half, v.goal]); if (now !== was) { was = now; draw(v); box.hidden = false; } const n = String(Math.max(1, Math.ceil(left))); if (num.textContent !== n) num.textContent = n; }
    };
  }
  root.CartTeams = {WAIT, SOON, wait, picks, panel};
})(typeof window !== 'undefined' ? window : globalThis);
