// How power-ups look: the pads they lie on, the oil, and what hangs on a cart. Only drawing; the rules are in cart-power.js.
(function (root) {
  'use strict';
  const PUNCH = .45, P = root.CartPower, COL = {boost: 0x22f0ff, charge: 0xd9ff00, shield: 0x6fa8ff, heavy: 0xff7a1a, oil: 0xb06bff, ball: 0xffc93a, glove: 0xff4a5e, '?': 0xfff4c2};
  // small pictures, for the pads and for the screen; drawn on a 24 x 24 field
  const ICON = {
    boost: 'M4 5l7 7-7 7M12 5l7 7-7 7', charge: 'M13 2L5 14h6l-1 8 9-13h-6z', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
    heavy: 'M9 7a3 3 0 1 1 6 0M7 8h10l3 13H4z', oil: 'M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z', ball: 'M3 3l6 6M14 9a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
    glove: 'M7 15V8a4 4 0 0 1 4-4h3a5 5 0 0 1 5 5v2a5 5 0 0 1-3 4zM7 11H5a2 2 0 0 0 0 4h2M8 15v5h8v-5'
  };
  const css = k => '#' + COL[k].toString(16).padStart(6, '0');

  function look(THREE, scene, D, V) {
    const {mesh, glow, flat, add, paint, disc} = D, UP = -Math.PI / 2, pads = new THREE.Group(), PAD = new THREE.CircleGeometry(1.5, 28).rotateX(UP), SIGN = new THREE.PlaneGeometry(1.7, 1.7);
    scene.add(pads); let list = null, shown = [];
    const pic = {}; for (const k in ICON) pic[k] = paint(128, 128, g => { g.scale(128 / 24, 128 / 24); g.beginPath(); g.arc(12, 12, 11.4, 0, 7); g.fillStyle = '#0b0b1ee8'; g.fill(); g.lineWidth = 1.1; g.strokeStyle = css(k); g.stroke(); g.translate(5, 5); g.scale(14 / 24, 14 / 24); g.lineWidth = 3; g.lineJoin = g.lineCap = 'round'; g.stroke(new Path2D(ICON[k])); });
    // the surprise box of the race: a box from the fair with a gold frame, bulbs that run around it, and a big ?. Two pictures, so that the bulbs can take turns. The rim and the light on the road slide through the colors of all power-ups
    const SIDES = [0, 1].map(on => paint(128, 128, g => {
      const l = g.createLinearGradient(0, 0, 128, 128); l.addColorStop(0, '#4a2a9c'); l.addColorStop(1, '#1b1048'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffffff12'; for (let i = 0; i < 12; i += 2) { g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 92, i * Math.PI / 6, (i + 1) * Math.PI / 6); g.fill(); }
      g.lineWidth = 20; g.strokeStyle = '#ffb52e'; g.strokeRect(10, 10, 108, 108); g.lineWidth = 3; g.strokeStyle = '#7a3d12'; g.strokeRect(20, 20, 88, 88);
      const at = []; for (let k = 0; k < 6; k++) at.push([10 + k * 18, 10]); for (let k = 0; k < 6; k++) at.push([118, 10 + k * 18]); for (let k = 0; k < 6; k++) at.push([118 - k * 18, 118]); for (let k = 0; k < 6; k++) at.push([10, 118 - k * 18]);
      at.forEach(([x, y], k) => { g.fillStyle = k % 2 === on ? '#fffbe0' : '#a85a18'; g.beginPath(); g.arc(x, y, k % 2 === on ? 5.6 : 4.4, 0, 7); g.fill(); });
      g.font = '900 84px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#ff3d8b'; g.strokeText('?', 64, 69); g.fillStyle = '#fff'; g.fillText('?', 64, 69);
    })), CUBE = new THREE.BoxGeometry(1.75, 1.75, 1.75), RIM = new THREE.BoxGeometry(1.96, 1.96, 1.96), TINTS = Object.keys(P.KINDS).filter(k => !P.KINDS[k].rare).map(k => new THREE.Color(COL[k]));
    const tint = (c, t) => { const i = Math.floor(t) % TINTS.length; return c.copy(TINTS[i]).lerp(TINTS[(i + 1) % TINTS.length], Math.min(1, t % 1 * 2)); };
    const pillar = paint(8, 64, g => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#0000'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, 8, 64); });
    const place = S => S.map + (S.mode === 'race') + S.items.map(it => it.k).join(); // in a race the rare one lies somewhere else; a hub drop can change kind
    function lay(S) { // one pad for each power-up of this map
      for (const o of shown) { pads.remove(o.g); for (const m of o.own) m.dispose(); }
      shown = S.items.map(it => {
        const mystery = !!(it.box || S.mode === 'race'), key = mystery ? '?' : it.k, g = new THREE.Group(), rare = !mystery && P.KINDS[it.k].rare, own = []; g.position.set(it.x, root.CartHeight.rest(S.map, it.x, it.z), it.z); pads.add(g);
        const mat = m => { own.push(m); return m; }, spot = mesh(PAD, mat(glow(COL[key], {...add, opacity: .3, map: disc})), 0, .07, 0, g), up = new THREE.Group(); g.add(up);
        if (mystery) {
          const all = new THREE.Group(); up.add(all); all.rotation.x = .3; const face = mat(new THREE.MeshBasicMaterial({map: SIDES[0]})), rim = mat(glow(COL['?'], {side: THREE.BackSide})), cube = new THREE.Group(); all.add(cube); mesh(CUBE, face, 0, 0, 0, cube); mesh(RIM, rim, 0, 0, 0, cube);
          const light = new THREE.Sprite(mat(new THREE.SpriteMaterial({map: disc, ...add, opacity: .5}))); light.scale.setScalar(4.6); up.add(light);
          return {g, up, spot, own, grow: 0, box: {cube, face, rim, light}};
        }
        const sign = new THREE.Sprite(mat(new THREE.SpriteMaterial({map: pic[key], transparent: true, depthWrite: false, fog: false}))); sign.scale.setScalar(rare ? 2.3 : 1.7); up.add(sign);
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
      return {arm, fist, coil, hit: -1, hitT: 0, g, heavy, shield, wire, crown, b, big, links, px: 0, pz: 0, on: false};
    });

    // cart: number of the cart, k: how far between two steps, off: how much an online cart is shown beside its place
    function carts(S, k, off, now, dt, burst) {
      S.carts.forEach((c, i) => {
        const q = gear[i], v = V[i], live = c.alive; q.heavy.visible = c.heavyT > 0; q.shield.visible = q.wire.visible = c.shield > 0; q.crown.visible = q.b.visible = live && c.ballT > 0; q.arm.visible = live && (c.gloveT > 0 || q.hitT > 0); if (!live) q.hitT = 0; if (!live) { q.on = false; return; }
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
      for (let i = S.carts.length; i < gear.length; i++) gear[i].b.visible = gear[i].arm.visible = false;
    }
    function hide() { pads.visible = false; oil.count = sheen.count = 0; for (const q of gear) { q.b.visible = q.heavy.visible = q.shield.visible = q.wire.visible = q.crown.visible = q.arm.visible = false; q.on = false; q.hitT = 0; } }
    function punch(a, b) { if (gear[a] && gear[b]) { gear[a].hit = b; gear[a].hitT = PUNCH; } }
    function floor(S, dt, now, calm) {
      if (list !== place(S) || shown.length !== S.items.length) lay(S);
      pads.visible = true;
      S.items.forEach((it, i) => {
        const o = shown[i], on = P.up(S, it), rare = P.rare(it); o.grow += ((on ? 1 : 0) - o.grow) * Math.min(1, dt * 9); if (o.grow < .01) o.grow = 0;
        o.up.visible = o.grow > 0; o.up.scale.setScalar(Math.max(.01, o.grow)); o.up.position.y = 1.35 + (calm ? 0 : Math.sin(now * 2.4 + i) * .14); o.spot.material.opacity = rare ? o.grow * .7 : .12 + o.grow * .5; 
        if (o.box && o.grow) { // it turns and hops, and grows a bit too far when it comes back
          const b = o.box, t = now * .7 + i * .37; b.cube.rotation.y = calm ? .6 : now * 1.5 + i; o.up.position.y = 1.65 + (calm ? 0 : Math.abs(Math.sin(now * 2.2 + i)) * .3); o.up.scale.setScalar(Math.max(.01, o.grow + (on ? .5 : -.5) * Math.sin(o.grow * Math.PI)));
          b.face.map = SIDES[calm ? 0 : Math.floor(now * 3 + i) & 1]; tint(b.rim.color, t); b.light.material.color.copy(b.rim.color); o.spot.material.color.copy(b.rim.color);
        }
        o.g.visible = Math.hypot(it.x - S.mid[0], it.z - S.mid[1]) < S.zone - 1.5 || o.grow > 0;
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
