// The shapes of the carts, all but the one of cubes. They share the rubber ring, the wheel and the size, the rest is their own:
// bumper: a solid low-poly car with a wedge hood, thick fenders and a seat cowl. chrome: a hot rod with an open motor. gold: a fair coach with a shell for a seat.
// galaxy: a flying saucer under glass. rainbow: a cloud with an arch. duck: a rubber duck for the bath. teacup: a cup of tea on its saucer.
// Each shape is made once and shared by all carts that wear it, so a cart is only seven to ten things to draw. The driver looks along z. Only drawing.
(function (root) {
  'use strict';
  const DARK = 0x1a1030, SUIT = 0x3b2a66, PALE = 0xf4f0ff, STEEL = 0xa9b2d6, AROUND = 7; // AROUND: about how far it is round the cart, so that a skin is as big on every side
  const mix = (a, b, k) => a + (b - a) * k, bell = (x, w) => Math.exp(-x * x / (w * w));

  /* ---------- the outline ---------- */
  // how far the middle line of an almost round shape is at angle a (0 = front); w and l: half its width and length
  const reach = (a, w, l) => Math.pow(Math.pow(Math.abs(Math.sin(a)) / w, 2.4) + Math.pow(Math.abs(Math.cos(a)) / l, 2.4), -1 / 2.4);
  const RIM = {w: .57, l: .62, z: -.12}; // the hole that the driver sits in
  // the body of each cart. side: how high it stands at the outside, edge: at the hole (f, b: how much this is the front or the back),
  // more: extra height at x, z, wave: folds in the side, round: how far the side bends in before it goes over the top (below 0 it leans out), foot: how wide it stands on the rubber
  const BODY = {
    bumper: {side: (f, b) => .98 + .06 * f + .16 * b * b, edge: (f, b) => 1.13 + .17 * f * f + .3 * b * b, more: (x, z) => z > 0 ? .1 * bell(x, .2) + .13 * bell(Math.abs(x) - .56, .2) : 0, round: .16}, // a ridge on the nose, and a wing over each lamp
    chrome: {side: (f, b) => .86 + .02 * f + .2 * b * b, edge: (f, b) => 1.1 + .02 * f + .2 * b * b, round: .1},
    gold: {side: (f, b) => 1 + .1 * f * f + .1 * b * b, edge: (f, b) => 1.14 + .1 * f * f + .1 * b * b, wave: .035, round: .1},
    galaxy: {side: () => .8, edge: () => 1.2, round: .04},
    duck: {side: (f, b) => 1 + .04 * f + .12 * b * b, edge: (f, b) => 1.14 + .14 * f * f + .22 * b * b, round: .22},
    teacup: {side: () => 1.34, edge: () => 1.2, round: -.2, foot: .86}, // the top is lower inside: that is the tea
    rainbow: {side: (f, b) => 1 + .08 * f + .08 * b, edge: (f, b) => 1.16 + .12 * f * f + .12 * b * b, more: (x, z) => z > 0 ? .06 * bell(x, .3) : 0, round: .2}
  };
  // a point on the hull: a = the angle, s = 0 at the rubber, 1 at the edge of the hole
  function hull(a, s, k = 'bumper') {
    const o = BODY[k], c = Math.cos(a), front = Math.max(0, c), back = Math.max(0, -c), out = reach(a, 1.09, 1.12) * (o.foot || 1) * (1 + (o.wave ? o.wave * (Math.cos(a * 16) - 1) : 0)), hole = reach(a, RIM.w, RIM.l);
    const shoulder = o.side(front, back), edge = o.edge(front, back);
    // from the rubber straight up, round the shoulder, then over the top to the hole
    let r, y; if (s < .4) { const q = s / .4 * Math.PI / 2; r = 1 - o.round * (1 - Math.cos(q)); y = mix(.56, shoulder, Math.sin(q)); } else { const q = (s - .4) / .6; r = (1 - o.round) * (1 - q); y = mix(shoulder, edge, q * q * (3 - 2 * q) * .55 + q * .45); }
    const x0 = Math.sin(a) * out, z0 = c * out, x1 = Math.sin(a) * hole, z1 = c * hole + RIM.z, x = mix(x1, x0, r), z = mix(z1, z0, r), top = Math.sin(Math.min(1, s / .4) * Math.PI / 2) * (1 - s * s);
    if (o.more) y += top * o.more(x, z);
    return [x, y, z];
  }

  const CANE = {y: 3.4, r: .34, z: -.85, end: 2.96}; // the pole: its highest point, how wide the arc is, where it stands, where the arc ends
  root.CartModel = THREE => {
    const K = new THREE.Color(), v3 = (...p) => new THREE.Vector3(...p);
    // a skin from points: f(u, v) gives a point. closed: u goes all the way round
    function sheet(f, nu, nv, closed) {
      const pos = [], uv = [], idx = [], W = nu + 1;
      for (let j = 0; j <= nv; j++) { let far = 0; for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(...p); if (j) { const n = (j - 1) * W + i; far += Math.hypot(p[0] - pos[n * 3], p[1] - pos[n * 3 + 1], p[2] - pos[n * 3 + 2]) / W; } } const v = (j ? uv[(j - 1) * W * 2 + 1] : 0) + far / AROUND; for (let i = 0; i <= nu; i++) uv.push(i / nu, v); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, d, a, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      if (closed) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu, m = v3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, m.x, m.y, m.z); n.setXYZ(b, m.x, m.y, m.z); } } // no seam at the back
      return g;
    }
    // [shape, color] pairs become one shape
    function join(list) {
      const out = {position: [], normal: [], uv: [], color: []};
      for (const [g0, c] of list) { const g = g0.index ? g0.toNonIndexed() : g0; for (const k of ['position', 'normal', 'uv']) for (const x of g.attributes[k].array) out[k].push(x); K.set(c == null ? 0xffffff : c); for (let i = 0; i < g.attributes.position.count; i++) out.color.push(K.r, K.g, K.b); }
      const g = new THREE.BufferGeometry(); for (const k in out) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], k === 'uv' ? 2 : 3)); return g;
    }
    const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * .7)).scale(sx, sy, sz).translate(x, y, z);
    const pipe = (pts, r, n = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => v3(...p))), n, r, 6);
    const turn = (pts, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
    // a band round the cart: pts = [out from the middle line, height]
    const band = (pts, w, l, z = 0, nu = 44) => sheet((u, v) => { const a = Math.PI + u * 2 * Math.PI, q = v * (pts.length - 1), i = Math.min(pts.length - 2, q | 0), o = mix(pts[i][0], pts[i + 1][0], q - i), y = mix(pts[i][1], pts[i + 1][1], q - i), r = reach(a, w, l) + o; return [Math.sin(a) * r, y, Math.cos(a) * r + z]; }, nu, pts.length - 1, true);
    // a faceted skin from points and faces (3 or 4 corners). uv follows the angle and the height, so a skin sits the same as on the round hulls
    function solid(pts, faces) {
      const pos = [], uv = [], idx = [];
      for (const p of pts) { pos.push(p[0], p[1], p[2]); uv.push((Math.atan2(p[0], p[2]) / (2 * Math.PI) + 1.5) % 1, p[1] / AROUND); }
      for (const f of faces) { if (f.length === 3) idx.push(f[0], f[1], f[2]); else idx.push(f[0], f[1], f[2], f[0], f[2], f[3]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    function harden(g) { const o = g.index ? g.toNonIndexed() : g; o.computeVertexNormals(); return o; } // each face keeps its own normal, so the facets stay sharp
    function volume(g) {
      const p = g.index ? g.toNonIndexed().attributes.position : g.attributes.position; let v = 0;
      for (let i = 0; i < p.count; i += 3) { const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i), bx = p.getX(i + 1), by = p.getY(i + 1), bz = p.getZ(i + 1), cx = p.getX(i + 2), cy = p.getY(i + 2), cz = p.getZ(i + 2); v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx); }
      return v / 6;
    }
    // faces wound the same way all round; flip the lot if the solid came out inside
    function solidOut(pts, faces) { const g = solid(pts, faces); return harden(volume(g) < 0 ? solid(pts, faces.map(f => f.slice().reverse())) : g); }
    // closed band: profile is a loop of [out from the middle line, height]. n flat sides
    function hoop(profile, n, w, l, z = 0) {
      const nv = profile.length, pts = [], faces = [];
      for (let i = 0; i < n; i++) { const a = Math.PI + i / n * 2 * Math.PI, rad = reach(a, w, l); for (let j = 0; j < nv; j++) pts.push([Math.sin(a) * (rad + profile[j][0]), profile[j][1], Math.cos(a) * (rad + profile[j][0]) + z]); }
      for (let i = 0; i < n; i++) { const i2 = (i + 1) % n; for (let j = 0; j < nv; j++) { const j2 = (j + 1) % nv; faces.push([i * nv + j, i2 * nv + j, i2 * nv + j2, i * nv + j2]); } }
      return solidOut(pts, faces);
    }
    const quad = (a, b, c, d) => [a, b, c, d];
    function named(map, faces, center = [0, 1, 0]) {
      const names = Object.keys(map), pts = names.map(k => map[k]), ix = Object.fromEntries(names.map((k, i) => [k, i]));
      const out = faces.map(f => {
        const a = map[f[0]], b = map[f[1]], c = map[f[2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (a[0] + b[0] + c[0]) / 3 - center[0], my = (a[1] + b[1] + c[1]) / 3 - center[1], mz = (a[2] + b[2] + c[2]) / 3 - center[2];
        return (nx * mx + ny * my + nz * mz < 0 ? f.slice().reverse() : f).map(k => ix[k]);
      });
      return solid(pts, out);
    }
    // a sticker on the hull, from angle a to b and from s to t, a little above the paint
    const patch = (a, b, s, t, up = .012, nu = 4, nv = 8, k) => { const g = sheet((u, v) => hull(mix(a, b, u), mix(s, t, v), k), nu, nv), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * up, p.getY(i) + n.getY(i) * up, p.getZ(i) + n.getZ(i) * up); return g; };
    const sides = f => [1, -1].flatMap(f);

    /* ---------- parts that every cart has ---------- */
    const rubber = band([[-.1, .14], [.06, .15], [.13, .22], [.15, .33], [.1, .37], [.1, .43], [.15, .47], [.13, .57], [.05, .63], [-.1, .64]], 1.08, 1.11); // with a groove for the light
    const glowBand = band([[.105, .36], [.135, .38], [.135, .42], [.105, .44]], 1.08, 1.11);

    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (r, h, x, y, z, tilt = 0) => new THREE.CylinderGeometry(r, r, h, 10).rotateX(tilt).translate(x, y, z);
    const tub = k => sheet((u, v) => hull(Math.PI + u * 2 * Math.PI, v, k), k === 'gold' ? 128 : 56, 14, true);
    // parts that stand on the hull get the same skin as the hull beside them
    const onHull = g => { const p = g.attributes.position, t = g.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, (Math.atan2(p.getX(i), p.getZ(i)) / (2 * Math.PI) + 1.5) % 1, p.getY(i) / AROUND); return g; };
    const cushion = (() => { const w = .36, h = .3, r = .16, f = new THREE.Shape(); f.moveTo(-w + r, -h); f.lineTo(w - r, -h); f.quadraticCurveTo(w, -h, w, -h + r); f.lineTo(w, h - r); f.quadraticCurveTo(w, h, w - r, h); f.lineTo(-w + r, h); f.quadraticCurveTo(-w, h, -w, h - r); f.lineTo(-w, -h + r); f.quadraticCurveTo(-w, -h, -w + r, -h); return new THREE.ExtrudeGeometry(f, {depth: .06, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 5}).rotateX(-.16).translate(0, 1.42, -.68); })();
    const steer = [[new THREE.TorusGeometry(.22, .038, 5, 10).rotateX(.75).translate(0, 1.46, .38), DARK], [pipe([[0, 1.44, .37], [0, 1.22, .56]], .035, 2), STEEL]]; // the wheel, its face up and back to the driver
    // the pole, bent like a sugar cane: up, over to the right side of the cart, and a bit down again
    const pole = [[turn([[.13, 0], [.1, .06], [.045, .12], [.045, .14]], 8).translate(0, 1.2, -.85), PALE], [pipe([[0, 1.25, CANE.z], [0, 2, CANE.z], [0, CANE.y - CANE.r, CANE.z], ...Array.from({length: 9}, (_, i) => { const a = (i + 1) / 10 * Math.PI; return [-CANE.r + Math.cos(a) * CANE.r, CANE.y - CANE.r + Math.sin(a) * CANE.r, CANE.z]; }), [-CANE.r * 2, CANE.y - CANE.r, CANE.z], [-CANE.r * 2, CANE.end, CANE.z]], .042, 44), PALE], [ball(.055, -CANE.r * 2, CANE.end, CANE.z, 1, 1, 1, 8), PALE]];
    const fixed = [...steer, ...pole];
    const inside = k => [
      [band([[0, 0], [-.05, -.2], [-.08, -.6]].map(([o, y]) => [o, 1.14 + y]), RIM.w, RIM.l, RIM.z), DARK], [new THREE.CircleGeometry(.62, 18).rotateX(-Math.PI / 2).translate(0, .72, RIM.z), DARK], [new THREE.CircleGeometry(1.08, 24).rotateX(Math.PI / 2).translate(0, .57, 0), DARK], // and the bottom that you see when the cart jumps out of its ring
      [pipe(Array.from({length: 25}, (_, i) => hull(i / 24 * 2 * Math.PI, 1, k)), .05, 40), SUIT], [cushion, SUIT] // soft edge of the hole, seat
    ];
    const rings = (at, r) => sides(s => [[new THREE.TorusGeometry(r, .035, 6, 18).rotateY(s * .3).translate(s * at[0], at[1], at[2] + .03), STEEL]]), bulbs = (at, r) => join(sides(s => [[ball(r, s * at[0], at[1], at[2] + .02, 1, 1, .65)]]));

    /* ---------- the carts ---------- */
    const MAKE = {
      bumper() {
        // closed low-poly body: wedge hood, thick fenders, seat cowl. The dark pit is a second solid in the hole. Driver looks along z
        const N = 20, pit = [0, 1.02, -.08];
        const arch = a => { const aa = Math.atan2(Math.sin(a), Math.cos(a)); return Math.exp(-((Math.abs(aa) - .62) ** 2) / .28); };
        const lipY = a => .70 + .36 * Math.abs(Math.sin(a)) + .30 * arch(a) + .82 * Math.max(0, -Math.cos(a)) ** 1.4; // low nose, thick sides, fenders, tall cowl
        const ring = (y, rx, rz, z0 = 0) => Array.from({length: N}, (_, i) => { const a = i / N * 2 * Math.PI; return [Math.sin(a) * rx(a), y(a), Math.cos(a) * rz + z0]; });
        const foot = ring(() => .50, () => .86, .94), belt = ring(() => .66, a => .98 + .05 * arch(a), 1.06);
        const lip = ring(lipY, a => .96 + .08 * arch(a), 1.04);
        const mouth = ring(a => 1.08 + .10 * Math.max(0, -Math.cos(a)), () => .56, .50, -.08);
        const floor = ring(() => .74, () => .56, .50, -.08);
        const rings = [foot, belt, lip, mouth, floor], pts = rings.flat(), faces = [];
        const bandOf = (ia, ib, flip) => { for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, q = [ia * N + i, ia * N + i2, ib * N + i2, ib * N + i]; faces.push(flip ? q.reverse() : q); } };
        bandOf(0, 1); bandOf(1, 2); bandOf(2, 3); bandOf(3, 4); // same turn all the way, including the pit wall
        const fan = (ringI, at, flip) => { const c = pts.length; pts.push(at); for (let i = 0; i < N; i++) { const q = [c, ringI * N + i, ringI * N + (i + 1) % N]; faces.push(flip ? q.reverse() : q); } };
        fan(0, [0, .50, 0], true); fan(4, [0, .74, -.08]); // bottom looks down, floor of the pit looks up
        const shell = solidOut(pts, faces);
        // dark pit: a thick bowl, a little inside the paint, so the hole is closed and the rim does not fight the paint
        const pull = (p, k) => { const dx = pit[0] - p[0], dz = pit[2] - p[2], h = Math.hypot(dx, dz) || 1; return [p[0] + dx / h * k, p[1], p[2] + dz / h * k]; };
        const mOut = mouth.map(p => { const q = pull(p, .012); q[1] -= .012; return q; }), mIn = mouth.map(p => { const q = pull(p, .04); q[1] -= .022; return q; });
        const fOut = floor.map(p => { const q = pull(p, .012); q[1] += .02; return q; }), fIn = floor.map(p => { const q = pull(p, .04); q[1] += .045; return q; });
        const lp = [...mOut, ...fOut, ...fIn, ...mIn], lf = []; // outer lip, outer floor, inner floor, inner lip
        const lband = (ia, ib) => { for (let i = 0; i < N; i++) { const i2 = (i + 1) % N; lf.push([ia * N + i, ia * N + i2, ib * N + i2, ib * N + i]); } };
        lband(0, 1); lband(1, 2); lband(2, 3); lband(3, 0);
        const lfan = (ringI, at, flip) => { const c = lp.length; lp.push(at); for (let i = 0; i < N; i++) { const q = [c, ringI * N + i, ringI * N + (i + 1) % N]; lf.push(flip ? q.reverse() : q); } };
        lfan(1, [0, .76, -.08], true); lfan(2, [0, .785, -.08]);
        const liner = solidOut(lp, lf);
        const lamp = s => { const g = new THREE.BoxGeometry(.30, .12, .045); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setX(i, p.getX(i) * .7); g.computeVertexNormals(); return g.rotateX(-.18).translate(s * .40, .84, .99); };
        const mark = s => box(.11, .07, .13, s * .94, 1.06, -.56);
        const skirt = hoop([[.02, .18], [.12, .24], [.15, .36], [.15, .48], [.10, .58], [.02, .66], [-.08, .62], [-.1, .42], [-.06, .24]], 14, 1.08, 1.11);
        const stripe = hoop([[.148, .37], [.172, .39], [.172, .47], [.148, .49]], 14, 1.08, 1.11);
        return {
          shell: join([[shell]]),
          skirt,
          trim: join([[liner, DARK], [box(.52, .12, .40, 0, .86, -.16), SUIT], ...fixed, ...sides(s => [[mark(s), 0xffb020]])]),
          lamps: join(sides(s => [[lamp(s)]])),
          lights: join([[stripe]])
        };
      },
      chrome() {
        const at = [.76, 1.16, .74], wing = new THREE.Shape(); wing.moveTo(-.2, -.02); wing.quadraticCurveTo(-.05, .07, .2, .1); wing.quadraticCurveTo(0, .02, -.2, -.02);
        return {
          shell: join([[tub('chrome')],
            ...sides(s => [...[0, 1, 2].map(i => [pipe([[s * .24, 1.2, .9 - i * .17], [s * .5, 1.24, .86 - i * .18], [s * .74, 1.06, .62 - i * .2], [s * .93, .98, .3 - i * .2]], .06, 10)]), [pipe([[s * .9, .98, .34], [s * .98, 1, 0], [s * .94, 1.02, -.4], [s * .8, 1.06, -.86]], .085, 12)], // three pipes into one
              [new THREE.CylinderGeometry(.09, .1, .5, 10).rotateX(Math.PI / 2).rotateZ(s * .5).scale(1, .8, 1).translate(s * .2, 1.32, .76)], // tops of the motor
              [rod(.035, .5, s * .5, 1.4, -1.0, .1)], [ball(.17, s * at[0], at[1], at[2] - .04, 1, 1, 1.25)]]),
            [new THREE.ExtrudeGeometry(wing, {depth: 1.6, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 1, curveSegments: 5}).translate(0, 0, -.8).rotateY(Math.PI / 2).translate(0, 1.64, -1.02)], // the wing at the back
            [new THREE.CylinderGeometry(.2, .15, .16, 14).scale(1, 1, 1.15).translate(0, 1.5, .74)]]),
          trim: join([...inside('chrome'), ...fixed, [box(.44, .34, .56, 0, 1.12, .74), DARK], [box(.2, .16, .44, 0, 1.38, .74), SUIT], [new THREE.CylinderGeometry(.16, .16, .02, 14).translate(0, 1.58, .74), DARK], ...sides(s => [[rod(.03, .3, s * .7, 1.02, .68), STEEL], [new THREE.CylinderGeometry(.065, .065, .02, 10).rotateX(Math.PI / 2).translate(s * .785, 1.065, -.9), DARK]])]),
          lamps: bulbs([at[0], at[1], at[2] + .13], .14),
          lights: join([[glowBand], [new THREE.TorusGeometry(.18, .022, 6, 18).rotateX(Math.PI / 2).translate(0, 1.58, .74)], ...sides(s => [[new THREE.CylinderGeometry(.11, .11, .05, 14).rotateX(Math.PI / 2).translate(s * .36, .86, -1.09)], [box(.03, .16, .4, s * .84, 1.68, -1.02)]])]) // on the motor, at the back, and the ends of the wing
        };
      },
      gold() {
        // the seat: a big shell, with folds from the middle to the edge
        const fan = back => sheet((u, v) => { const a = (back ? .5 - u : u - .5) * 3.3, f = Math.cos(a * 17), r = .12 + v * (.92 + .045 * f), z = -.04 * v * f - .3 * v * v - (back ? .05 : 0) * Math.sin(Math.min(1, (1 - v) * 9) * 1.57); return [Math.sin(a) * r * .95, 1.12 + Math.cos(a) * r, -.72 + z]; }, 80, 8);
        const curl = s => { const l = []; for (let i = 0; i <= 26; i++) { const k = i / 26, a = -2.2 + k * 7.6, r = .27 - .2 * k; l.push([s * (.5 + .1 * k), 1.24 + Math.sin(a) * r, .86 + Math.cos(a) * r]); } return pipe(l, .05, 44); }, at = [.62, 1.24, .87];
        const gem = (r, x, y, z) => new THREE.OctahedronGeometry(r).scale(1, 1.25, .7).rotateY(Math.atan2(x, z)).translate(x, y, z);
        return {
          shell: join([[tub('gold')], [fan(false)], [fan(true)], ...sides(s => [[curl(s)]]), [pipe(Array.from({length: 41}, (_, i) => { const p = hull(i / 40 * 2 * Math.PI, .4, 'gold'); return [p[0], p[1] + .02, p[2]]; }), .045, 60)], [ball(.15, 0, 1.16, -.86, 1, 1, .7)]]),
          trim: join([...inside('gold'), ...fixed]), lamps: join(sides(s => [[ball(.12, s * at[0], at[1], at[2], .8, 1, 1)]])),
          lights: join([[glowBand], [gem(.15, 0, 1.24, 1.0)], ...[.8, 1.57, 2.35, -.8, -1.57, -2.35, Math.PI].map(a => { const p = hull(a, .2, 'gold'); return [gem(.095, p[0] * 1.02, p[1] - .06, p[2] * 1.02)]; }), ...[-1.1, -.55, 0, .55, 1.1].map(a => [ball(.055, Math.sin(a) * .98, 1.12 + Math.cos(a) * 1.05, -1.04, 1, 1, 1, 8)])]) // gems, and pearls on the shell
        };
      },
      galaxy() {
        const spot = (a, s, r) => { const p = hull(a, s, 'galaxy'); return ball(r, p[0], p[1], p[2], 1, .55, 1, 8); }, at = hull(.5, .3, 'galaxy'), up = [0, 1.42, -.06], G = .98;
        const world = (a, r, c) => [ball(r, Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3, 1, 1, 1, 10), c];
        return {
          shell: join([[tub('galaxy')], [band([[-.08, .7], [.06, .74], [.1, .79], [.06, .84], [-.1, .88]], 1.09, 1.12)]]), trim: join([...inside('galaxy'), ...fixed, [new THREE.TorusGeometry(.93, .035, 6, 40).rotateX(Math.PI / 2).translate(0, 1.11, -.06), STEEL], ...rings(at, .13)]), lamps: bulbs(at, .12),
          lights: join([[glowBand], ...Array.from({length: 9}, (_, i) => [spot(1.05 + i * (2 * Math.PI - 2.1) / 8, .42, .075)])]),
          dome: new THREE.SphereGeometry(G, 28, 12, 0, Math.PI * 2, 0, 1.9).scale(1, 1.04, 1).translate(...up),
          orbit: join([world(0, .13, 0xffb04a), world(2.3, .09, 0x6fe0ff), world(4.1, .11, 0xff6fb5), [new THREE.TorusGeometry(.2, .018, 4, 18).rotateX(1.2).translate(0, 0, 1.3), 0xffe6b0], [new THREE.TorusGeometry(1.3, .012, 4, 56).rotateX(Math.PI / 2), 0x8f7ae0]])
        };
      },
      duck() {
        const BEAK = 0xff8a1e, wing = s => [ball(.42, s * .96, 1.0, -.12, .32, .62, 1.1), ball(.24, s * 1.03, 1.14, -.55, .4, .6, 1.2)];
        return {
          shell: join([[tub('duck')], [onHull(ball(.34, 0, 1.24, .82, 1, 1, .95, 16))], [onHull(ball(.38, 0, 1.68, .84, 1, .96, 1, 18))], [onHull(new THREE.ConeGeometry(.3, .62, 12).scale(1, 1, .7).rotateX(-.95).translate(0, 1.34, -1.0))], ...sides(s => wing(s).map(g => [onHull(g)])), [onHull(pipe([[0, 2.0, .84], [0, 2.14, .8], [0, 2.18, .7]], .045, 6))]]),
          trim: join([...inside('duck'), ...fixed, [ball(.2, 0, 1.63, 1.2, 1.15, .36, 1.1), BEAK], [ball(.17, 0, 1.56, 1.16, 1, .3, 1), 0xe06a10], ...sides(s => [[ball(.052, s * .19, 1.8, 1.2, 1, 1.2, .6, 8), DARK]])]), // pupils
          lamps: join(sides(s => [[ball(.1, s * .175, 1.79, 1.12, 1, 1.15, .8)]])), // its eyes
          lights: join([[glowBand], [ball(.055, 0, 1.34, 1.17, 1, 1, .8, 8)], ...sides(s => [[new THREE.ConeGeometry(.11, .2, 8).scale(1, 1, .6).rotateZ(s * Math.PI / 2).translate(s * .12, 1.34, 1.15)], [ball(.075, s * .45, .92, -1.0, 1, 1, .7, 8)]])]) // a bow tie, and lamps at the back
        };
      },
      teacup() {
        const at = hull(.5, .24, 'teacup'), flower = a => { const [x, y, z] = hull(a, .22, 'teacup'), put = g => g.rotateX(.2).rotateY(Math.atan2(x, z)).translate(x, y, z); return [...Array.from({length: 5}, (_, i) => [put(ball(.062, Math.sin(i * 1.257) * .085, Math.cos(i * 1.257) * .085, 0, 1, 1, .5, 8)), PALE]), [put(ball(.05, 0, 0, .02, 1, 1, .6, 8)), 0xffd23d]]; };
        return {
          shell: join([[tub('teacup')], [onHull(new THREE.TorusGeometry(.27, .075, 8, 16, Math.PI).rotateZ(-Math.PI / 2).translate(1.05, .98, -.1))]]),
          trim: join([...inside('teacup'), ...fixed, ...rings(at, .16), ...[0, 1.15, 2, 2.6, -1.15, -2, -2.6].flatMap(flower),
            [band([[-.25, .6], [.1, .64], [.13, .68], [.09, .7], [-.25, .65]], 1.08, 1.11), PALE], [pipe(Array.from({length: 41}, (_, i) => hull(i / 40 * 2 * Math.PI, .4, 'teacup')), .05, 60), PALE], [patch(-Math.PI, Math.PI, .44, .98, .015, 44, 8, 'teacup'), 0xb8692e], // saucer, rim, tea
            [pipe([[-.55, 1.2, .5], [-.8, 1.62, .72], [-.94, 1.92, .85]], .04, 8), STEEL], [ball(.1, -.96, 1.97, .87, .9, 1.3, .5, 10), STEEL], [new THREE.BoxGeometry(.2, .2, .2).rotateX(.4).rotateZ(.3).translate(.66, 1.32, .5), PALE]]), // spoon and a lump of sugar
          lamps: bulbs(at, .145), lights: join([[glowBand], ...sides(s => [[ball(.085, s * .42, .98, -1.02, 1, 1, .7, 8)]])])
        };
      },
      rainbow() {
        const hue = (g, u) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, u, 0); return g; }, star = (r, x, y, z) => { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? r * .5 : r; f[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } return new THREE.ExtrudeGeometry(f, {depth: .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 1}).rotateY(Math.atan2(x, z) * .6).translate(x, y, z); };
        const puff = (r, x, y, z) => [ball(r, x, y, z, 1, .85, 1, 10), 0xffffff], round = [], at = hull(.52, .3, 'rainbow');
        for (let i = 0; i < 16; i++) { const a = .22 + (i + .5) / 16 * (2 * Math.PI - .44), p = reach(a, 1.0, 1.02), r = [.23, .17, .26, .19][i % 4]; round.push(puff(r, Math.sin(a) * p, .7 + r * .3, Math.cos(a) * p)); }
        return {
          shell: join([[tub('rainbow')], ...Array.from({length: 6}, (_, i) => [hue(new THREE.TorusGeometry(.5 + i * .078, .045, 6, 26, Math.PI).translate(0, 1.3, -.78), .86 - i * .145)])]), // the arch
          trim: join([...inside('rainbow'), ...fixed, ...round, ...sides(s => [puff(.24, s * .7, 1.22, -.78), puff(.17, s * .92, 1.14, -.66), puff(.17, s * .5, 1.18, -.9)])]),
          lamps: join(sides(s => [[star(.2, s * at[0], at[1] + .06, at[2] + .05)]])), lights: join([[glowBand], [star(.13, 0, 1.0, 1.08)], ...sides(s => [[star(.11, s * .36, .98, -1.1).rotateY(0)]])])
        };
      }
    };

    const wheel = new THREE.TorusGeometry(.26, .06, 6, 16);
    const made = {}; // a shape is only built when somebody wears it
    return {rubber, wheel, steer: join(steer), pole: join(pole), tools: {join, ball, pipe, turn, sides}, of: k => { if (!MAKE[k]) k = 'bumper'; return made[k] || (made[k] = MAKE[k]()); }};
  };
  Object.assign(root.CartModel, {hull, reach, BODY, DARK, PALE, CANE});
})(typeof window !== 'undefined' ? window : globalThis);
