// Emotes: a quick face over your cart, for everybody in the match to see. Only a look, the rules never read it.
// Online a guest tells the host which face, and the host tells the others, see cart-online.js.
(function (root) {
  'use strict';
  const TIME = 2.2, PAUSE = 1.2; // seconds that a face stays; seconds between two faces of one player
  // name, color, and the two notes it plays
  const FACES = [['Laugh', '#ffd84a', [4, 6]], ['Angry', '#ff5a4a', [1, 0]], ['Cool', '#ffd84a', [2, 5]], ['Sad', '#6fc3ff', [3, 1]], ['Shocked', '#ffb13d', [0, 6]], ['In love', '#ff8ac4', [3, 5]]];
  const valid = f => Number.isInteger(f) && f >= 0 && f < FACES.length;
  // may this player show a face now? One gate for everybody; `who` is any key, `now` in seconds
  function gate(pause = PAUSE) { const last = new Map(); return (who, now) => { if (now - (last.has(who) ? last.get(who) : -1e9) < pause) return false; last.set(who, now); return true; }; }

  // draws face f on a canvas of 128 by 128
  function draw(g, f) {
    const INK = '#1a1030', dot = (x, y, r, c = INK) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, line = (w, p, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p(); g.stroke(); };
    const heart = (x, y, s) => { g.fillStyle = '#e8175d'; g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.3, x, y - s * .4); g.bezierCurveTo(x + s * .8, y - s * 1.3, x + s * 1.7, y - s * .2, x, y + s); g.fill(); };
    const drop = (x, y) => { g.fillStyle = '#eaf7ff'; g.beginPath(); g.moveTo(x, y - 15); g.quadraticCurveTo(x + 13, y + 5, x, y + 11); g.quadraticCurveTo(x - 13, y + 5, x, y - 15); g.fill(); };
    const grin = () => { g.fillStyle = INK; g.beginPath(); g.moveTo(32, 70); g.lineTo(96, 70); g.bezierCurveTo(94, 116, 34, 116, 32, 70); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(38, 70, 52, 9); };
    g.clearRect(0, 0, 128, 128); g.lineCap = g.lineJoin = 'round'; dot(64, 64, 61); dot(64, 64, 54, FACES[f][1]);
    if (f === 0) { line(8, () => { g.moveTo(28, 54); g.lineTo(41, 42); g.lineTo(54, 54); g.moveTo(74, 54); g.lineTo(87, 42); g.lineTo(100, 54); }); grin(); drop(19, 70); drop(109, 70); }
    else if (f === 1) { dot(43, 62, 8); dot(85, 62, 8); line(9, () => { g.moveTo(26, 38); g.lineTo(54, 51); g.moveTo(102, 38); g.lineTo(74, 51); }); line(8, () => g.arc(64, 104, 21, Math.PI * 1.15, Math.PI * 1.85)); }
    else if (f === 2) { g.fillStyle = INK; g.fillRect(16, 40, 96, 9); for (const x of [23, 69]) { g.beginPath(); g.moveTo(x, 42); g.lineTo(x + 37, 42); g.lineTo(x + 31, 68); g.lineTo(x + 7, 68); g.fill(); } line(5, () => { g.moveTo(33, 60); g.lineTo(43, 49); g.moveTo(79, 60); g.lineTo(89, 49); }, '#ffffff'); line(8, () => { g.moveTo(46, 88); g.quadraticCurveTo(72, 98, 88, 80); }); }
    else if (f === 3) { dot(43, 56, 8); dot(85, 56, 8); line(7, () => { g.moveTo(28, 44); g.lineTo(46, 36); g.moveTo(100, 44); g.lineTo(82, 36); }); line(8, () => g.arc(64, 104, 20, Math.PI * 1.15, Math.PI * 1.85)); drop(39, 84); drop(89, 84); }
    else if (f === 4) { for (const x of [42, 86]) { dot(x, 50, 15, '#ffffff'); dot(x, 50, 7); } g.fillStyle = INK; g.beginPath(); g.ellipse(64, 91, 13, 18, 0, 0, 7); g.fill(); }
    else { heart(41, 52, 14); heart(87, 52, 14); grin(); }
  }
  const canvas = f => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d'), f); return c; };

  // how high the face hangs: above the crown, the bomb or the bounty when the cart has one
  const height = (S, id) => id === S.bounty && id ? 7.2 : ['crown', 'bomb'].includes(S.mode) && S.game.own === id || S.mode === 'flag' && S.flags.some(f => f.own === id) ? 5.4 : id ? 3.9 : 3.3;
  function look(THREE, scene) {
    const maps = FACES.map((_, f) => new THREE.CanvasTexture(canvas(f))), on = new Map(); // on: by cart, {s: the picture, age}
    const clear = () => { for (const q of on.values()) q.s.visible = false; };
    return {
      show(id, f) { // your own is drawn over your antenna
        let q = on.get(id); if (!q) { q = {s: new THREE.Sprite(new THREE.SpriteMaterial({transparent: true, depthWrite: false, depthTest: id !== 0, fog: false}))}; q.s.renderOrder = 3; on.set(id, q); scene.add(q.s); } // 3: after the oil on the floor, which is drawn late
        q.age = 0; q.s.material.map = maps[f]; q.s.material.needsUpdate = true; q.s.visible = true;
      },
      // top(id): where the name over that cart ends, the face goes above it. V: the drawn carts. eye: the camera, so that you can still read a face far away. A wrecked cart keeps its face, where it went down
      tick(S, V, dt, eye, calm, top = () => -Infinity) {
        for (const [id, q] of on) {
          if (!q.s.visible) continue; q.age += dt; if (q.age >= TIME || !S.carts[id]) { q.s.visible = false; continue; }
          const p = V[id].g.position, z = S.rad / root.CartSim.RAD, a = q.age, pop = calm ? 1 : a < .12 ? .4 + a * 6.5 : a < .22 ? 1.18 - (a - .12) * 1.8 : 1;
          q.s.position.set(p.x, Math.max(0, p.y) + height(S, id) * z + (calm ? 0 : Math.sin(a * 7) * .08), p.z); q.s.material.opacity = Math.min(1, (TIME - a) / .3);
          const size = id ? 2.3 * Math.min(2.2, Math.max(1, eye.distanceTo(q.s.position) / 16)) : 1.3; q.s.position.y = Math.max(q.s.position.y, top(id) + size / 2); q.s.scale.setScalar(size * pop);
        }
      },
      clear
    };
  }

  // The buttons. Phone: one round button above Ram that opens the six faces beside the stack. Computer: the keys 1 to 6, shown at the bottom.
  // o: can() may you show one now, pick(f)
  function panel(box, o) {
    const may = gate(), open = document.createElement('button'), list = document.createElement('div'); let timer = 0;
    const shut = () => { clearTimeout(timer); list.classList.remove('on'); open.setAttribute('aria-expanded', false); };
    const pick = f => { if (!o.can() || !may(0, performance.now() / 1000)) return; shut(); o.pick(f); };
    // like the ram button: a thumb may be down on the stick, and then a phone gives no click
    const press = (e, f) => { e.addEventListener('pointerdown', x => { x.preventDefault(); f(); }); e.addEventListener('click', x => { if (!x.detail) f(); }); };
    open.className = 'open'; open.setAttribute('aria-label', 'Faces'); open.append(canvas(0)); list.className = 'list';
    press(open, () => { if (list.classList.contains('on')) return shut(); list.classList.add('on'); open.setAttribute('aria-expanded', true); clearTimeout(timer); timer = setTimeout(shut, 5000); });
    FACES.forEach(([name], f) => { const b = document.createElement('button'), k = document.createElement('kbd'); k.textContent = f + 1; b.setAttribute('aria-label', name); b.append(k, canvas(f)); press(b, () => pick(f)); list.append(b); });
    box.append(list, open); shut();
    addEventListener('keydown', e => { const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n && !e.repeat && e.target.tagName !== 'INPUT') pick(n[1] - 1); });
    return {shut};
  }
  root.CartEmotes = {TIME, PAUSE, FACES, valid, gate, height, look, panel};
})(typeof window !== 'undefined' ? window : globalThis);
