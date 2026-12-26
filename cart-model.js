// The shape of the round cart: a fairground bumper car with a fat rubber ring, a round nose and two tail fins.
// Made once and shared by all carts, so a cart is only seven things to draw. The driver looks along z. Only drawing.
(function (root) {
  'use strict';
  const DARK = 0x1a1030, SUIT = 0x3b2a66, PALE = 0xf4f0ff, STEEL = 0xa9b2d6, AROUND = 7; // AROUND: about how far it is round the cart, so that a skin is as big on every side
  const mix = (a, b, k) => a + (b - a) * k, bell = (x, w) => Math.exp(-x * x / (w * w));

  /* ---------- the outline ---------- */
  // how far the middle line of an almost round shape is at angle a (0 = front); w and l: half its width and length
  const reach = (a, w, l) => Math.pow(Math.pow(Math.abs(Math.sin(a)) / w, 2.4) + Math.pow(Math.abs(Math.cos(a)) / l, 2.4), -1 / 2.4);
  const RIM = {w: .57, l: .62, z: -.12}; // the hole that the driver sits in
  // a point on the hull: a = the angle, s = 0 at the rubber, 1 at the edge of the hole
  function hull(a, s) {
    const c = Math.cos(a), front = Math.max(0, c), back = Math.max(0, -c), out = reach(a, 1.09, 1.12), hole = reach(a, RIM.w, RIM.l);
    const shoulder = .98 + .06 * front + .16 * back * back, edge = 1.13 + .17 * front * front + .3 * back * back;
    // from the rubber straight up, round the shoulder, then over the top to the hole
    let r, y; if (s < .4) { const q = s / .4 * Math.PI / 2; r = 1 - .16 * (1 - Math.cos(q)); y = mix(.56, shoulder, Math.sin(q)); } else { const q = (s - .4) / .6; r = .84 * (1 - q); y = mix(shoulder, edge, q * q * (3 - 2 * q) * .55 + q * .45); }
    const x0 = Math.sin(a) * out, z0 = c * out, x1 = Math.sin(a) * hole, z1 = c * hole + RIM.z, x = mix(x1, x0, r), z = mix(z1, z0, r), top = Math.sin(Math.min(1, s / .4) * Math.PI / 2) * (1 - s * s);
    y += top * (z > 0 ? .1 * bell(x, .2) + .13 * bell(Math.abs(x) - .56, .2) : 0); // a ridge on the nose, and a wing over each lamp
    return [x, y, z];
  }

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
    const band = (pts, w, l, z = 0) => sheet((u, v) => { const a = Math.PI + u * 2 * Math.PI, q = v * (pts.length - 1), i = Math.min(pts.length - 2, q | 0), o = mix(pts[i][0], pts[i + 1][0], q - i), y = mix(pts[i][1], pts[i + 1][1], q - i), r = reach(a, w, l) + o; return [Math.sin(a) * r, y, Math.cos(a) * r + z]; }, 44, pts.length - 1, true);
    // a sticker on the hull, from angle a to b and from s to t, a little above the paint
    const patch = (a, b, s, t, up = .012, nu = 4, nv = 8) => { const g = sheet((u, v) => hull(mix(a, b, u), mix(s, t, v)), nu, nv), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * up, p.getY(i) + n.getY(i) * up, p.getZ(i) + n.getZ(i) * up); return g; };
    const sides = f => [1, -1].flatMap(f);

    /* ---------- the parts ---------- */
    const rubber = band([[-.1, .14], [.06, .15], [.13, .22], [.15, .33], [.1, .37], [.1, .43], [.15, .47], [.13, .57], [.05, .63], [-.1, .64]], 1.08, 1.11); // with a groove for the light
    const glowBand = band([[.105, .36], [.135, .38], [.135, .42], [.105, .44]], 1.08, 1.11);

    const fin = s => { const f = new THREE.Shape(); f.moveTo(.05, .98); f.quadraticCurveTo(.62, 1.14, 1.1, 1.66); f.quadraticCurveTo(1.17, 1.68, 1.15, 1.56); f.lineTo(1.0, .86); f.lineTo(.05, .86); return new THREE.ExtrudeGeometry(f, {depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .035, bevelSegments: 2, curveSegments: 6}).translate(0, 0, -.035).rotateY(Math.PI / 2).rotateZ(-s * .16).translate(s * .5, 0, 0); };
    // the fins get the same skin as the hull beside them
    const onHull = g => { const p = g.attributes.position, t = g.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, (Math.atan2(p.getX(i), p.getZ(i)) / (2 * Math.PI) + 1.5) % 1, p.getY(i) / AROUND); return g; };
    const shell = join([[sheet((u, v) => hull(Math.PI + u * 2 * Math.PI, v), 56, 14, true)], ...sides(s => [[onHull(fin(s))]])]);

    const lampAt = hull(.56, .27), nose = [];
    for (let i = 0; i < 4; i++) nose.push([patch(-.2, .2, .1 + i * .055, .125 + i * .055, .03, 5, 1), STEEL]);
    const cushion = (() => { const w = .36, h = .3, r = .16, f = new THREE.Shape(); f.moveTo(-w + r, -h); f.lineTo(w - r, -h); f.quadraticCurveTo(w, -h, w, -h + r); f.lineTo(w, h - r); f.quadraticCurveTo(w, h, w - r, h); f.lineTo(-w + r, h); f.quadraticCurveTo(-w, h, -w, h - r); f.lineTo(-w, -h + r); f.quadraticCurveTo(-w, -h, -w + r, -h); return new THREE.ExtrudeGeometry(f, {depth: .06, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 5}); })();
    const trim = join([
      [band([[0, 0], [-.05, -.2], [-.08, -.6]].map(([o, y]) => [o, 1.2 + y]), RIM.w, RIM.l, RIM.z), DARK], [new THREE.CircleGeometry(.62, 18).rotateX(-Math.PI / 2).translate(0, .72, RIM.z), DARK], [new THREE.CircleGeometry(1.08, 24).rotateX(Math.PI / 2).translate(0, .57, 0), DARK], // inside, and the bottom that you see when the cart jumps out of its ring
      [pipe(Array.from({length: 24}, (_, i) => hull(i / 24 * 2 * Math.PI, 1)).concat([hull(0, 1)]), .05, 40), SUIT], // soft edge of the hole
      [patch(-.24, .24, .07, .32, .018, 6, 5), DARK], ...nose, // the grille
      [cushion.rotateX(-.16).translate(0, 1.42, -.68), SUIT],
      [turn([[0, .8], [.3, .82], [.34, 1.2], [.34, 1.46], [.27, 1.6], [.12, 1.68], [0, 1.7]]).scale(1, 1, .8).translate(0, 0, -.2), SUIT], // the driver
      ...sides(s => [[pipe([[s * .29, 1.53, -.2], [s * .43, 1.36, .06], [s * .21, 1.44, .34]], .085), SUIT], [ball(.1, s * .2, 1.46, .36, 1, 1, 1, 8), PALE]]),
      [new THREE.TorusGeometry(.22, .035, 6, 18).rotateX(-.75).translate(0, 1.46, .38), DARK], [pipe([[0, 1.44, .37], [0, 1.22, .56]], .035, 2), STEEL], // the wheel
      ...sides(s => [[new THREE.TorusGeometry(.17, .035, 6, 18).rotateY(s * .3).translate(s * lampAt[0], lampAt[1], lampAt[2] + .03), STEEL]]),
      [turn([[.13, 0], [.1, .06], [.045, .12], [.035, 2.18], [0, 2.18]], 8).translate(0, 1.2, -.85), PALE] // the antenna
    ]);
    const lamps = join(sides(s => [[ball(.155, s * lampAt[0], lampAt[1], lampAt[2] + .02, 1, 1, .65)]]));
    const lights = join([[glowBand], ...sides(s => [[new THREE.CylinderGeometry(.045, .045, .34, 8).rotateX(-.2).translate(s * .625, 1.36, -1.13)], [ball(.075, s * .665, 1.62, -1.12, 1, 1, 1, 8)]])]); // round the rubber, and on the fins
    const stripes = join(sides(s => [[patch(s > 0 ? .05 : -.2, s > 0 ? .2 : -.05, .36, .97)], [patch(Math.PI + (s > 0 ? .06 : -.2), Math.PI + (s > 0 ? .2 : -.06), .12, .97)]]));

    const R = .42, HEAD = [0, 1.95, 0];
    const shield = (r, a, h, y) => new THREE.SphereGeometry(r, 14, 6, Math.PI / 2 - a, a * 2, y, h); // a piece of a ball, looking along z
    const helmet = join([[ball(R, ...HEAD, 1, 1, 1.05, 18), PALE], [shield(R + .015, 1.2, 1.0, 1.1).scale(1, 1, 1.05).translate(...HEAD), DARK], [new THREE.TorusGeometry(R * .84, .045, 6, 20).rotateX(Math.PI / 2).translate(0, 1.72, 0), STEEL], ...sides(s => [[new THREE.CylinderGeometry(.11, .11, .06, 10).rotateZ(Math.PI / 2).translate(s * .41, 1.95, 0), STEEL]])]);
    const visor = join([[shield(R + .03, 1.08, .56, 1.28).scale(1, 1, 1.05).translate(...HEAD)], [new THREE.TorusGeometry(R, .032, 5, 14, 2.1).rotateY(-Math.PI / 2).rotateX(-1.95).translate(...HEAD)]]); // the glass, and a stripe over the top
    const wheel = new THREE.TorusGeometry(.26, .06, 6, 16);
    return {rubber, shell, trim, lamps, lights, stripes, helmet, visor, wheel};
  };
  root.CartModel.hull = hull; root.CartModel.reach = reach;
  Object.assign(root.CartModel, {DARK, PALE});
})(typeof window !== 'undefined' ? window : globalThis);
