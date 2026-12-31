// How power-ups look: the pads they lie on, the oil, and what hangs on a cart. Only drawing; the rules are in cart-power.js.
(function (root) {
  'use strict';
  const PUNCH = .45, P = root.CartPower, COL = {boost: 0x22f0ff, charge: 0xd9ff00, shield: 0x6fa8ff, heavy: 0xff7a1a, oil: 0xb06bff, ball: 0xffc93a, glove: 0xff4a5e, turbo: 0xff5ad0, '?': 0xfff4c2};
  // small pictures, for the pads and for the screen; drawn on a 24 x 24 field
  const ICON = {
    boost: 'M4 5l7 7-7 7M12 5l7 7-7 7', charge: 'M13 2L5 14h6l-1 8 9-13h-6z', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
    heavy: 'M9 7a3 3 0 1 1 6 0M7 8h10l3 13H4z', oil: 'M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z', ball: 'M3 3l6 6M14 9a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
    glove: 'M7 15V8a4 4 0 0 1 4-4h3a5 5 0 0 1 5 5v2a5 5 0 0 1-3 4zM7 11H5a2 2 0 0 0 0 4h2M8 15v5h8v-5',
    turbo: 'M12 2c4 3 5 7 5 11H7c0-4 1-8 5-11zM7 11l-4 5h4M17 11l4 5h-4M10 16l2 6 2-6'
  };
  const css = k => '#' + COL[k].toString(16).padStart(6, '0');

  function look(THREE, scene, D, V) {
    const {mesh, glow, flat, add, paint, disc} = D, UP = -Math.PI / 2, pads = new THREE.Group(), PAD = new THREE.CircleGeometry(1.5, 28).rotateX(UP), SIGN = new THREE.PlaneGeometry(1.7, 1.7);
    scene.add(pads); let list = null, shown = [];
    const pic = {}; for (const k in ICON) pic[k] = paint(128, 128, g => { g.scale(128 / 24, 128 / 24); g.beginPath(); g.arc(12, 12, 11.4, 0, 7); g.fillStyle = '#0b0b1ee8'; g.fill(); g.lineWidth = 1.1; g.strokeStyle = css(k); g.stroke(); g.translate(5, 5); g.scale(14 / 24, 14 / 24); g.lineWidth = 3; g.lineJoin = g.lineCap = 'round'; g.stroke(new Path2D(ICON[k])); });
    // the ? of the race: the same round sign as the others, with a rim in the colors of all that can be in it
    pic['?'] = paint(128, 128, g => {
      const l = Object.keys(P.KINDS).filter(k => !P.KINDS[k].rare), n = l.length; g.fillStyle = '#0b0b1ee8'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
      g.lineWidth = 7; l.forEach((k, i) => { g.strokeStyle = css(k); g.beginPath(); g.arc(64, 64, 57, (i + .08) / n * Math.PI * 2, (i + .92) / n * Math.PI * 2); g.stroke(); });
      g.fillStyle = '#fff'; g.font = '900 82px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 69);
    });
    const pillar = paint(8, 64, g => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#0000'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, 8, 64); });
    const place = S => S.map + (S.mode === 'race') + S.items.map(it => it.k).join(); // in a race the rare one lies somewhere else; a hub drop can change kind
    function lay(S) { // one pad for each power-up of this map
      for (const o of shown) { pads.remove(o.g); for (const m of o.own) m.dispose(); }
      shown = S.items.map(it => {
        const mystery = !!(it.box || S.mode === 'race'), key = mystery ? '?' : it.k, g = new THREE.Group(), rare = !mystery && P.KINDS[it.k].rare, own = []; g.position.set(it.x, root.CartHeight.rest(S.map, it.x, it.z), it.z); pads.add(g);
        const mat = m => { own.push(m); return m; }, spot = mesh(PAD, mat(glow(COL[key], {...add, opacity: .3, map: disc})), 0, .07, 0, g), up = new THREE.Group(); g.add(up);
        const sign = new THREE.Sprite(mat(new THREE.SpriteMaterial({map: pic[key], transparent: true, depthWrite: false, fog: false}))); sign.scale.setScalar(rare ? 2.3 : mystery ? 1.9 : 1.7); up.add(sign);
        if (rare) { const p = new THREE.CylinderGeometry(1.2, 1.5, 14, 20, 1, true); own.push(p); mesh(p, mat(glow(COL[it.k], {...add, opacity: .45, map: pillar, side: THREE.DoubleSide})), 0, 7, 0, up).position.y = 5.6; }
        return {g, up, spot, own, grow: 0};
      });
      list = place(S);
    }
    // oil: one flat round spot for each drop
    const oil = new THREE.InstancedMesh(new THREE.CircleGeometry(P.OIL.r * 1.12, 22).rotateX(UP), new THREE.MeshBasicMaterial({color: 0x0a0514, transparent: true, opacity: .86, depthWrite: false}), P.OIL.most), sheen = new THREE.InstancedMesh(new THREE.RingGeometry(P.OIL.r * .5, P.OIL.r * .8, 22, 1, .4, 2.4).rotateX(UP), glow(COL.oil, {...add, opacity: .5}), P.OIL.most), at = new THREE.Object3D();
    for (const o of [oil, sheen]) { o.frustumCulled = false; o.count = 0; scene.add(o); } oil.renderOrder = 1; sheen.renderOrder = 2;

    // what hangs on a cart. The ball is not part of the cart, because it swings by itself
    const gear = V.map((v, i) => {
      const g = new THREE.Group(); v.g.add(g);
      const heavy = new THREE.Group(); g.add(heavy); mesh(new THREE.TorusGeometry(1.4, .3, 8, 28).rotateX(Math.PI / 2), flat(0x59627a), 0, .5, 0, heavy); mesh(new THREE.TorusGeometry(1.42, .1, 6, 28).rotateX(Math.PI / 2), glow(COL.heavy), 0, .85, 0, heavy);
      const shield = mesh(new THREE.IcosahedronGeometry(2, 1), glow(COL.shield, {...add, opacity: .24}), 0, 1, 0, g), wire = mesh(new THREE.IcosahedronGeometry(2.02, 1), glow(COL.shield, {...add, opacity: .3, wireframe: true}), 0, 1, 0, g);
      const crown = mesh(new THREE.PlaneGeometry(6.5, 6.5).rotateX(UP), new THREE.MeshBasicMaterial({map: disc, color: COL.ball, ...add, opacity: .55}), 0, .05, 0, g);
      const b = new THREE.Group(); scene.add(b); const big = mesh(new THREE.SphereGeometry(P.BALL.r, 14, 12), flat(0x3a3f55, {emissive: new THREE.Color(0x2a1c00)}), 0, P.BALL.r, 0, b); mesh(new THREE.TorusGeometry(P.BALL.r * 1.01, .09, 6, 24), glow(COL.ball), 0, 0, 0, big); mesh(new THREE.TorusGeometry(P.BALL.r * 1.01, .09, 6, 24).rotateX(Math.PI / 2), glow(COL.ball), 0, 0, 0, big);
      const links = Array.from({length: 7}, () => mesh(new THREE.TorusGeometry(.17, .055, 5, 10), flat(0xc9cfe6), 0, 0, 0, b));
      // the boxing glove on its spring: z is ahead. It sits on the nose, and jumps out when it hits
      const arm = new THREE.Group(), fist = new THREE.Group(); scene.add(arm); arm.add(fist); arm.visible = false; const red = flat(COL.glove), pale = flat(0xfff4e6);
      mesh(new THREE.SphereGeometry(.62, 14, 12), red, 0, 0, .35, fist).scale.set(1, .9, 1.1); mesh(new THREE.SphereGeometry(.27, 10, 8), red, .52, .12, .2, fist).scale.z = 1.5; mesh(new THREE.CylinderGeometry(.44, .5, .36, 14).rotateX(Math.PI / 2), pale, 0, 0, -.32, fist);
      const coil = Array.from({length: 12}, () => mesh(new THREE.TorusGeometry(.3, .06, 5, 14), flat(0xc9cfe6), 0, 0, 0, arm));
      // turbo: a rocket on each side. When it is empty both fall off, tumble over the road and are gone. z is ahead
      const jets = [1, -1].map(s => {
        const j = new THREE.Group(), fire = new THREE.Group(); scene.add(j); j.visible = false; j.add(fire); const white = flat(0xf4f0ff), pink = flat(COL.turbo), dark = flat(0x3a3f55);
        mesh(new THREE.CylinderGeometry(.33, .33, 1.5, 14).rotateX(Math.PI / 2), white, 0, 0, 0, j); mesh(new THREE.CylinderGeometry(.345, .345, .28, 14).rotateX(Math.PI / 2), pink, 0, 0, .3, j); mesh(new THREE.ConeGeometry(.33, .7, 14).rotateX(Math.PI / 2), pink, 0, 0, 1.1, j); mesh(new THREE.CylinderGeometry(.2, .32, .3, 12).rotateX(Math.PI / 2), dark, 0, 0, -.88, j);
        for (const [x, y, w, h] of [[s * .42, 0, .4, .08], [0, .42, .08, .4]]) mesh(new THREE.BoxGeometry(w, h, .5), pink, x, y, -.5, j);
        mesh(new THREE.ConeGeometry(.3, 1.7, 10).rotateX(-Math.PI / 2), glow(0xff8a1e, {...add, opacity: .8}), 0, 0, -1.8, fire); mesh(new THREE.ConeGeometry(.17, 1.1, 10).rotateX(-Math.PI / 2), glow(0xfff2b0, {...add}), 0, 0, -1.5, fire);
        return {j, fire, s, t: 0, vx: 0, vy: 0, vz: 0};
      });
      return {jets, lit: false, arm, fist, coil, hit: -1, hitT: 0, g, heavy, shield, wire, crown, b, big, links, px: 0, pz: 0, on: false};
    });

    const FALLEN = 1.5; // seconds that an empty rocket lies around
    function rockets(c, q, v, live, S, now, dt, burst) {
      const on = live && c.turboT > 0, h = v.body.rotation.y, p = v.g.position, s = Math.sin(h), k = Math.cos(h);
      for (const r of q.jets) {
        const o = r.j.position;
        if (on) {
          r.t = 0; r.j.visible = r.fire.visible = true; r.j.scale.setScalar(1); o.set(p.x + k * r.s * 1.35 - s * .25, p.y + 1.05, p.z - s * r.s * 1.35 - k * .25); r.j.rotation.set(0, h, 0); r.fire.scale.set(1, 1, .8 + Math.random() * .5);
          if (Math.random() < .8) burst(o.x - s * 2, o.y, o.z - k * 2, Math.random() < .5 ? 0xff8a1e : COL.turbo, 1, 3); continue;
        }
        if (q.lit) { r.t = FALLEN; r.fire.visible = false; r.vx = c.vx * .55 + k * r.s * 4; r.vz = c.vz * .55 - s * r.s * 4; r.vy = 5; burst(o.x, o.y, o.z, 0xffd166, 8, 4); }
        if (r.t <= 0) { r.j.visible = false; continue; }
        r.t -= dt; r.vy -= 22 * dt; o.x += r.vx * dt; o.y += r.vy * dt; o.z += r.vz * dt; r.j.rotation.x += 7 * dt; r.j.rotation.z += r.s * 5 * dt;
        const low = root.CartHeight.ground(S.map, o.x, o.z, o.y) + .33; if (o.y < low && r.vy < 0) { o.y = low; r.vy *= -.45; r.vx *= .6; r.vz *= .6; } r.j.scale.setScalar(Math.max(.01, Math.min(1, r.t * 3)));
      }
      q.lit = on;
    }
    // cart: number of the cart, k: how far between two steps, off: how much an online cart is shown beside its place
    function carts(S, k, off, now, dt, burst) {
      S.carts.forEach((c, i) => {
        const q = gear[i], v = V[i], live = c.alive; rockets(c, q, v, live, S, now, dt, burst); q.heavy.visible = c.heavyT > 0; q.shield.visible = q.wire.visible = c.shield > 0; q.crown.visible = q.b.visible = live && c.ballT > 0; q.arm.visible = live && (c.gloveT > 0 || q.hitT > 0); if (!live) q.hitT = 0; if (!live) { q.on = false; return; }
        const ends = t => t > 2 || t % .3 > .12; // blinks when it is nearly over
        if (c.heavyT > 0) { q.heavy.visible = ends(c.heavyT); q.heavy.rotation.copy(v.body.rotation); }
        q.wire.rotation.y = now * .8; const h = v.body.rotation.y, p = v.g.position;
        if (c.boostT > 0 && Math.random() < .7) { const s = Math.random() < .5 ? .5 : -.5; burst(p.x - Math.sin(h) * 1.4 + Math.cos(h) * s, p.y + .5, p.z - Math.cos(h) * 1.4 - Math.sin(h) * s, COL.boost, 1, 2.5); }
        if (q.arm.visible) {
          const o = q.hitT > 0 && V[q.hit] ? V[q.hit].g.position : null, u = o ? 1 - q.hitT / PUNCH : 0, out = o ? Math.sin(Math.min(1, u * 1.6 + .15) * Math.PI) : 0, far = o ? Math.max(0, Math.min(14, Math.hypot(o.x - p.x, o.z - p.z)) - 3) : 0, reach = .35 + Math.max(0, out) * far;
          q.arm.position.set(p.x, p.y + .75, p.z); q.arm.rotation.y = o ? Math.atan2(o.x - p.x, o.z - p.z) : h; q.fist.position.z = 1.45 + reach; q.fist.rotation.z = o ? 0 : Math.sin(now * 9 + i) * .12; q.fist.visible = q.hitT > 0 || ends(c.gloveT); q.coil.forEach((r, n) => { r.position.z = 1.15 + reach * n / q.coil.length; }); q.hitT = Math.max(0, q.hitT - dt);
        }
        // the slipstream: thin wind on both sides while it fills, a hot trail while you shoot forward
        if (c.slingT > 0) for (const s of [.6, -.6]) burst(p.x - Math.sin(h) * 1.5 + Math.cos(h) * s, p.y + .5, p.z - Math.cos(h) * 1.5 - Math.sin(h) * s, Math.random() < .5 ? 0xffffff : 0x22f0ff, 1, 3);
        else if (c.draftT > .15 && Math.random() < .25 + c.draftT * .5) { const s = Math.random() < .5 ? 1.5 : -1.5; burst(p.x + Math.sin(h) * 1.6 + Math.cos(h) * s, p.y + .9, p.z + Math.cos(h) * 1.6 - Math.sin(h) * s, 0xdff6ff, 1, 1.2); }
        if (c.chargeT > 0 && Math.random() < .3) burst(p.x, p.y + 1.6, p.z, COL.charge, 1, 4);
        if (c.ballT > 0) {
          const o = off ? off[i] : {x: 0, z: 0}; if (!q.on) { q.px = c.bx; q.pz = c.bz; }
          const x = c.bx + c.bvx * root.CartSim.DT * (k - 1) + o.x, z = c.bz + c.bvz * root.CartSim.DT * (k - 1) + o.z; q.big.rotation.x += (z - q.pz) / P.BALL.r; q.big.rotation.z -= (x - q.px) / P.BALL.r; q.px = x; q.pz = z;
          const low = root.CartHeight.deep(S.map, x, z) ? p.y : Math.max(p.y, root.CartHeight.ground(S.map, x, z, p.y)); q.big.position.set(x, low + P.BALL.r, z); q.big.visible = ends(c.ballT);
          const d = Math.min(1, Math.hypot(x - p.x, z - p.z) / P.BALL.chain); q.links.forEach((l, n) => { const u = (n + 1) / (q.links.length + 1); l.position.set(p.x + (x - p.x) * u, low + (p.y - low) * (1 - u) + .75 - Math.sin(u * Math.PI) * .6 * (1 - d * .7), p.z + (z - p.z) * u); l.rotation.set(n % 2 ? Math.PI / 2 : 0, Math.atan2(x - p.x, z - p.z) + Math.PI / 2, 0); });
        }
        q.on = c.ballT > 0;
      });
      for (let i = S.carts.length; i < gear.length; i++) gear[i].b.visible = gear[i].arm.visible = gear[i].jets[0].j.visible = gear[i].jets[1].j.visible = gear[i].lit = false;
    }
    function hide() { pads.visible = false; oil.count = sheen.count = 0; for (const q of gear) { q.b.visible = q.heavy.visible = q.shield.visible = q.wire.visible = q.crown.visible = q.arm.visible = false; q.on = q.lit = false; q.hitT = 0; for (const r of q.jets) { r.t = 0; r.j.visible = false; } } }
    function punch(a, b) { if (gear[a] && gear[b]) { gear[a].hit = b; gear[a].hitT = PUNCH; } }
    function floor(S, dt, now, calm) {
      if (list !== place(S) || shown.length !== S.items.length) lay(S);
      pads.visible = true;
      S.items.forEach((it, i) => {
        const o = shown[i], on = P.up(S, it), rare = P.rare(it); o.grow += ((on ? 1 : 0) - o.grow) * Math.min(1, dt * 9); if (o.grow < .01) o.grow = 0;
        o.up.visible = o.grow > 0; o.up.scale.setScalar(Math.max(.01, o.grow)); o.up.position.y = 1.35 + (calm ? 0 : Math.sin(now * 2.4 + i) * .14); o.spot.material.opacity = rare ? o.grow * .7 : .12 + o.grow * .5; o.g.visible = Math.hypot(it.x - S.mid[0], it.z - S.mid[1]) < S.zone - 1.5 || o.grow > 0;
      });
      oil.count = sheen.count = Math.min(P.OIL.most, S.oil.length);
      for (let i = 0; i < oil.count; i++) { const q = S.oil[i], s = Math.max(.01, Math.min(1, (q.end - S.t) * 1.2, (P.OIL.stay - q.end + S.t) * 5 + .2)); at.position.set(q.x, .045 + i * .0004, q.z); at.rotation.y = q.x * 7 + q.z * 3; at.scale.set(s, 1, s); at.updateMatrix(); oil.setMatrixAt(i, at.matrix); at.position.y += .01; at.updateMatrix(); sheen.setMatrixAt(i, at.matrix); }
      oil.instanceMatrix.needsUpdate = sheen.instanceMatrix.needsUpdate = true;
    }
    return {carts, floor, hide, punch};
  }

  // what you have now, as small signs under the clock: name, and a bar that runs empty
  let was = '';
  function signs(box, c) {
    const on = c.alive ? Object.entries(P.KINDS).filter(([, K]) => c[K.key] > 0) : [], t = on.map(([k]) => k).join();
    if (t !== was) { was = t; box.innerHTML = on.map(([k, K]) => `<div style="--k:${css(k)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${K.name}<i></i></div>`).join(''); }
    on.forEach(([k, K], i) => box.children[i].lastChild.style.transform = `scaleX(${k === 'shield' ? 1 : Math.min(1, c[K.key] / K.time)})`);
  }
  root.CartPowerLook = {look, signs, COL, css};
})(typeof window !== 'undefined' ? window : globalThis);
