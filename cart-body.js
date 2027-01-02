// How a cart is built: the round one, its skins, and the one made of cubes. Only drawing.
(function (root) {
  'use strict';
  const S = .2; // how big a cube of the pixel cart is
  // The cart as cubes: x, y, z of each cube you can see, and what it is part of. The driver (d) looks along z, and can make room for another one.
  const cells = (() => {
    const inBox = (x, y, z, cx, cy, cz, w, h, d) => Math.abs(x - cx) <= w / 2 && Math.abs(y - cy) <= h / 2 && Math.abs(z - cz) <= d / 2;
    const part = (x, y, z) => {
      const r = Math.hypot(x, z);
      if (r > 1.14 && r < 1.52 && y > .25 && y < .75 && Math.abs(Math.atan2(x, z)) < .96) return 'bump';
      if (y > .85 && y < 1.15 && z > .85 && z < 1.05 && Math.abs(Math.abs(x) - .4) < .15) return 'lamp';
      if (inBox(x, y, z, 0, 1.3, .5, .3, .2, 1.1)) return 'pale';
      if (inBox(x, y, z, 0, 1.35, -.8, 1.1, 1, .3) || inBox(x, y, z, 0, .98, .55, 1.05, .5, .8) || r < 1.06 && y > .55 && y < 1.1) return 'paint';
      if (r < 1.22 && y > .1 && y < .65) return 'dark';
      return '';
    }, driver = (x, y, z) => { // a small person: hair, face, jacket, hands on the wheel, legs on the seat
      const i = Math.round(x / S), j = Math.round(y / S), k = Math.round(z / S), w = Math.abs(i);
      if (j > 7 && j < 12 && w < 3 && Math.abs(k) < 3 && w + Math.abs(k) < (j === 8 ? 3 : 4)) {
        if (j === 10 && k === 2 && w === 1) return 'eye';
        return j > 10 || k < 0 && j > 8 || k === 0 && w === 2 && j > 9 ? 'hair' : 'skin';
      }
      if (j === 7 && w === 1 && k === 2) return 'skin';
      if (j === 4) return w < 3 && k > -3 && k < (w ? 2 : 1) ? 'legs' : ''; // down to the seat, which is at .72 in most carts
      return j > 4 && j < 8 && (w < 2 && k > -3 && k < 1 || j === 7 && w === 2 && (k === 0 || k === 1) || j === 6 && w === 2 && k === 0) ? 'suit' : '';
    }, out = [], AROUND = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (let i = -8; i <= 8; i++) for (let j = 1; j <= 17; j++) for (let k = -8; k <= 8; k++) {
      const x = i * S, y = j * S, z = k * S, q = part(x, y, z), p = driver(x, y, z), shut = f => AROUND.every(d => f(x + d[0] * S, y + d[1] * S, z + d[2] * S)); // shut: nobody sees this one
      if (q && !shut(part)) out.push({x, y, z, p: q, d: false});
      if (p && !shut(driver)) out.push({x, y, z, p, d: true, low: !!q}); // whole, for the round carts. low: inside the cube cart
    }
    return out;
  })();

  // Any cart as cubes: parts = [{pos, col, uv, at, tone}], shapes as lists of triangles. at: where the part sits, tone: what it is made of,
  // col: colors of its own, uv: where it is on its skin. Each cube gets what covers most of it. Gives {x, y, z, p, c, u}: p = tone, c = [r, g, b] when it has its own color, u = place on the skin
  function cubed(parts) {
    const spots = new Map(), STEP = S * .45, key = (x, y, z) => (x + 50) * 1e4 + (y + 50) * 100 + z + 50;
    for (const {pos, col, uv, at, tone, k = 1} of parts) for (let i = 0; i < pos.length; i += 9) {
      const e = [3, 4, 5, 6, 7, 8].map(n => pos[i + n] - pos[i + n % 3]), [a, b, c, d, f, g] = e, area = Math.hypot(b * g - c * f, c * d - a * g, a * f - b * d) / 2; if (!area) continue;
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(a, b, c), Math.hypot(d, f, g), Math.hypot(a - d, b - f, c - g)) / STEP)), w = area * k / (n * (n + 1) / 2);
      const own = col ? [col[i], col[i + 1], col[i + 2]] : null, name = own ? Math.round(own[0] * 40) * 1e4 + Math.round(own[1] * 40) * 100 + Math.round(own[2] * 40) : tone;
      for (let q = 0; q < n; q++) for (let r = 0; r < n - q; r++) {
        const s = (q + 1 / 3) / n, t = (r + 1 / 3) / n, x = Math.round((pos[i] + a * s + d * t + at[0]) / S), y = Math.round((pos[i + 1] + b * s + f * t + at[1]) / S), z = Math.round((pos[i + 2] + c * s + g * t + at[2]) / S), id = key(x, y, z);
        let o = spots.get(id); if (!o) spots.set(id, o = {x, y, z, has: new Map()});
        let h = o.has.get(name); if (!h) o.has.set(name, h = {p: own ? 'own' : tone, c: own, u: uv ? uv[i / 3 * 2] : 0, w: 0}); h.w += w;
      }
    }
    const out = [], full = (x, y, z) => spots.has(key(x, y, z));
    for (const {x, y, z, has} of spots.values()) {
      if (y < 0 || full(x + 1, y, z) && full(x - 1, y, z) && full(x, y + 1, z) && full(x, y - 1, z) && full(x, y, z + 1) && full(x, y, z - 1)) continue; // nobody sees this one
      const {p, c, u} = [...has.values()].reduce((a, b) => b.w > a.w ? b : a); out.push({x: x * S, y: y * S, z: z * S, p, c, u});
    }
    return out;
  }

  // What hangs on the antenna as loose cubes, small, so set by hand: cubes to the side, cubes up, what it is made of
  const TOPS = {
    ball: [], dice: [[1, -1, 'bump'], [-1, -1, 'bump']], star: [[0, 0, 'gold'], [-1, 1, 'gold'], [0, 1, 'gold'], [1, 1, 'gold'], [0, 2, 'gold']], flag: [[0, 0, 'pale'], [0, 1, 'dark'], [1, 1, 'pale'], [2, 1, 'dark'], [0, 2, 'pale'], [1, 2, 'dark'], [2, 2, 'pale']],
    heart: [[0, 0, 'heart'], [-1, 1, 'heart'], [1, 1, 'heart'], [0, 1, 'heart']], duck: [[0, 0, 'gold'], [1, 0, 'gold'], [0, 1, 'gold']], skull: [[0, 0, 'pale'], [-1, 1, 'dark'], [0, 1, 'pale'], [1, 1, 'dark'], [-1, 2, 'pale'], [0, 2, 'pale'], [1, 2, 'pale']],
    wheel: [[0, 0, 'rubber'], [0, 1, 'heart'], [-1, 2, 'gold'], [1, 2, 'lit'], [0, 2, 'pale'], [0, 3, 'heart']]
  };

  // How far under the end of the pole each thing sits: its top hangs on a short string
  const HANG = {ball: 0, dice: -.1, star: -.7, flag: -.84, heart: -.44, duck: -.7, skull: -.7, wheel: -1};
  root.CartBody = {cells, cubed, TOPS, SIZE: S, maker(THREE, scene, {flat, glow, add, mesh, box, cyl, paint, disc}) {
    const shapes = new Map(); // carts as cubes, by look
    const starG = new THREE.OctahedronGeometry(.26), starM = glow(0xfff14a), {DARK, PALE, CANE} = root.CartModel, LAMP = 0xfff1b0;
    const skins = root.CartSkins(THREE, paint), sparks = root.CartSparks(THREE);
    const bake = root.CartBake(THREE), kit = root.CartModel(THREE, bake), driver = root.CartDrivers(THREE, kit.tools, cells.filter(c => c.d), S), cubeM = new THREE.MeshLambertMaterial({vertexColors: true, emissive: 0x16141f}), rubberM = new THREE.MeshPhongMaterial({color: 0x241740, shininess: 25, specular: 0x4a3c78}), trimM = new THREE.MeshPhongMaterial({vertexColors: true, shininess: 50, specular: 0x55506a}), stripeM = flat(PALE), lampM = glow(LAMP), glassM = new THREE.MeshPhongMaterial({color: 0x9fc8ff, transparent: true, opacity: .2, shininess: 120, specular: 0xffffff, depthWrite: false}), spins = [];
    const stringG = new THREE.CylinderGeometry(.016, .016, .17, 5).translate(0, -.085, 0); // what a thing hangs on
    const cubeG = box(S * .94, S * .94, S * .94), M4 = new THREE.Matrix4(), K = new THREE.Color(), parts = cells.filter(c => c.p !== 'bump' && !c.d), bump = cells.filter(c => c.p === 'bump');
    const heartG = (() => { const s = new THREE.Shape(); s.moveTo(0, -.34); s.bezierCurveTo(-.5, .02, -.36, .42, 0, .18); s.bezierCurveTo(.36, .42, .5, .02, 0, -.34); return new THREE.ExtrudeGeometry(s, {depth: .16, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 8}).translate(0, 0, -.08); })();
    const dieM = new THREE.MeshLambertMaterial({map: paint(32, 32, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#ff2a85'; for (const [x, y] of [[8, 8], [24, 8], [16, 16], [8, 24], [24, 24]]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } }), emissive: 0x303038});
    // things for the antenna that are one piece, each made once
    const {join, ball, pipe} = kit.tools, GOLD = 0xffd23d, TOY = {
      star: () => { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? .17 : .36; f[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } return [[new THREE.ExtrudeGeometry(f, {depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1}).translate(0, .2, -.05), GOLD]]; },
      flag: () => { const l = [[pipe([[0, -.05, 0], [0, .72, 0]], .025, 2), PALE]]; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) l.push([box(.15, .15, .03).clone().rotateY(-Math.cos(i * 1.3) * .3).translate(.09 + i * .148, .28 + j * .15, Math.sin(i * 1.3) * .035), (i + j) % 2 ? 0xffffff : DARK]); return l; },
      duck: () => [[ball(.25, 0, .16, -.02, .9, .75, 1.15), GOLD], [ball(.17, 0, .42, .14), GOLD], [new THREE.ConeGeometry(.1, .2, 8).rotateX(-1).translate(0, .25, -.3), GOLD], [ball(.08, 0, .39, .31, 1.2, .5, 1, 8), 0xff8a1e], ...[1, -1].map(s => [ball(.032, s * .09, .47, .275, 1, 1, 1, 6), DARK])],
      skull: () => [[ball(.27, 0, .32, 0, 1, .95, 1.05), PALE], [box(.26, .16, .22).clone().translate(0, .08, .08), PALE], [new THREE.ConeGeometry(.04, .07, 4).translate(0, .22, .27), DARK], ...[1, -1].map(s => [ball(.08, s * .11, .33, .225, 1, 1.1, .6, 8), DARK]), ...[-.07, 0, .07].map(x => [box(.018, .1, .02).clone().translate(x, .06, .19), DARK])],
      stand: () => [1, -1].flatMap(z => [1, -1].map(s => [pipe([[s * .2, -.02, z * .1], [0, .46, z * .1]], .022, 2), 0xc9cfeb])), // the big wheel stands still, only its rim turns
      rim: () => [...[.06, -.06].map(z => [new THREE.TorusGeometry(.36, .02, 5, 24).translate(0, 0, z), PALE]), ...[0, 1, 2, 3].map(i => [box(.72, .025, .025).clone().rotateZ(i * Math.PI / 4), 0xc9cfeb]), ...Array.from({length: 8}, (_, i) => [ball(.075, Math.sin(i * Math.PI / 4) * .37, Math.cos(i * Math.PI / 4) * .37, 0, 1, 1, 1.2, 8), [0xff2a85, 0x22f0ff, GOLD, 0xc6ff3d][i % 4]])]
    }, toys = {}, toy = k => toys[k] || (toys[k] = join(TOY[k]()));
    const arc = 53 * Math.PI / 180;

    // the ram bumper of the Blender cart: a steel bar that follows the tyre, which is not round, and lies over its white line, with the light let into it. high, deep: half its size, out: how far it stands off the tyre
    const round = g => { const p = g.attributes.position, far = a => { let m = 0; for (let i = 0; i < p.count; i++) m = Math.max(m, p.getX(i) * Math.sin(a) + p.getZ(i) * Math.cos(a)); return m; }, soft = a => { let t = 0; for (let k = -6; k <= 6; k++) t += far(a + k * .05) * (7 - Math.abs(k)); return t / 49; }; return a => { const h = soft(a), d = (soft(a + .02) - soft(a - .02)) / .04; return [Math.sin(a) * h + Math.cos(a) * d, Math.cos(a) * h - Math.sin(a) * d]; }; }, edge = round(bake.shape('tyre')), old = round(kit.rubber);
    const bar = (edge, wide, high, deep, out) => {
      const N = 32, M = 10, pos = [], idx = []; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, a = u * wide, [x, z] = edge(a), thin = Math.max(.02, Math.pow(1 - Math.pow(Math.abs(u), 10), .5)); for (let k = 0; k < M; k++) { const q = (k + .5) / M * 2 * Math.PI, c = Math.cos(q), n = Math.sin(q), o = out + deep * thin * Math.sign(c) * Math.pow(Math.abs(c), .6); pos.push(x + Math.sin(a) * o, high * thin * Math.sign(n) * Math.pow(Math.abs(n), .6), z + Math.cos(a) * o); } }
      for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }, steelG = bar(edge, arc, .15, .07, .01), lightG = bar(edge, arc * .93, .075, .05, .05), steelO = bar(old, arc, .15, .07, .01), lightO = bar(old, arc * .93, .075, .05, .05), // the last two: for the carts with the old tyre
       steelM = new THREE.MeshPhongMaterial({color: 0xd2d8ea, envMap: skins.mats.chrome.envMap, combine: THREE.MixOperation, reflectivity: .45, emissive: 0x3a3e4c, shininess: 90}); const ironM = new THREE.MeshPhongMaterial({color: 0x4a5068, envMap: steelM.envMap, combine: THREE.MixOperation, reflectivity: .16, emissive: 0x12141c, specular: 0xaab0c8, shininess: 60}); // darker, so that the light stands out
    // g stands on the floor. all holds everything that an animation may throw around; body and gun lean in corners
    const TOW = 5, JUMP = 2.5, FAR = 2.1, carts = []; // TOW: how long the trailer feels, longer = slower in line. JUMP: put somewhere else, so no swing. FAR: how far it turns to a side
    const make = c => {
      const g = new THREE.Group(), all = new THREE.Group(), body = new THREE.Group(), gun = new THREE.Group(), round = new THREE.Group(); scene.add(g); g.add(all); all.add(body, gun); body.add(round); body.rotation.order = gun.rotation.order = 'YXZ'; // so that x is always nose up or down
      let now = c; const paintM = skins.gloss(c), bakedM = bake.material(c), setMs = {}, setM = k => setMs[k] || (setMs[k] = bake.material(now, k)), lit = glow(c); // bakedM: the whole Bumper cart and the racer, see cart-bake.js
      const first = kit.of('bumper'), base = mesh(first.skirt, bakedM, 0, 0, 0, round), hull = mesh(first.shell, bakedM, 0, 0, 0, round), trim = mesh(stringG, trimM, 0, 0, 0, round), lamps = mesh(stringG, lampM, 0, 0, 0, round); // v.wear puts the right shapes in
      const lights = mesh(stringG, lit, 0, 0, 0, round); let dome = null, orbit = null; // lights keep your color on a skin without paint
      const man = mesh(bake.shape('torso', 'head'), bakedM, 0, 0, 0, gun), manLit = mesh(stringG, lit, 0, 0, 0, gun), helm = mesh(bake.shape('wheel'), bakedM, 0, 0, 0, round), steer = mesh(kit.steer, trimM, 0, 0, 0, gun); // the pixel cart has no wheel of its own
      const mast = new THREE.Group(), pole = mesh(kit.pole, trimM, 0, 0, 0, mast), tip = new THREE.Group(), fire = sparks.make(), string = mesh(stringG, stripeM, 0, 0, 0, tip); body.add(mast, tip); mast.add(fire); mast.position.z = CANE.z; tip.rotation.order = 'ZYX'; /* it turns around its string, and the string swings */ fire.position.set(0, CANE.y, -CANE.r);
      const tops = {star: mesh(starG, trimM, 0, 0, 0, tip), flag: mesh(starG, trimM, 0, 0, 0, tip), duck: mesh(starG, trimM, 0, 0, 0, tip), skull: mesh(starG, trimM, 0, 0, 0, tip), wheel: mesh(starG, trimM, 0, 0, 0, tip), ball: new THREE.Group(), dice: new THREE.Group(), heart: mesh(heartG, glow(0xff4f8a), 0, .1, 0, tip)};
      const big = mesh(starG, trimM, 0, .46, 0, tops.wheel); tip.add(tops.dice, tops.ball); for (const t in tops) tops[t].position.y += HANG[t]; for (const [s, l] of [[1, .22], [-1, .4]]) { const o = mesh(stringG, stripeM, 0, .1, 0, tops.dice); o.scale.y = Math.hypot(.26, l) / .17; o.rotation.z = s * Math.atan2(.26, l); } mesh(box(.36, .36, .36), dieM, .26, -.12, 0, tops.dice).rotation.set(.4, .3, .2); mesh(box(.36, .36, .36), dieM, -.26, -.3, 0, tops.dice).rotation.set(-.3, .7, -.2);
      // the ram bumper (G's name) marks the part you ram with. Its light shows your chain
      const sh = new THREE.Group(); body.add(sh); const shM = glow(0xffffff); shM.userData.glow = lit.userData.glow = fire.userData.glow = true; /* see cart-bloom.js */ const arcO = mesh(lightG, shM, 0, .31, 0, sh), ironO = mesh(steelG, ironM, 0, .31, 0, sh);
      const stars = new THREE.Group(); g.add(stars); for (let k = 0; k < 4; k++) mesh(starG, starM, Math.sin(k * 1.57) * .95, 2.75, Math.cos(k * 1.57) * .95, stars);
      const shade = mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: disc, color: 0, transparent: true, opacity: .65, depthWrite: false}), 0, .03, 0, g);
      const halo = mesh(new THREE.PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: disc, color: c, ...add, opacity: .3}), 0, .04, 0, g);
      const guard = mesh(new THREE.SphereGeometry(1.9, 14, 10), glow(0xffffff, {...add, opacity: .14}), 0, 1, 0, g);

      let vox = null, voxB = null;
      const v = {g, all, body, gun, sh, shM, stars, guard, tip, mast, turn: 0, big, halo, shade, base, look: root.CartLooks.clean(), px: 0, py: 0, pz: 0, ph: 0, sq: 0, thud: 0, pitch: 0, roll: 0, lean: {a: 0, v: 0}, scrape: false, slide: false};
      // the color of a part, for effects that take the cart apart
      v.tone = p => p === 'paint' ? skins.tone(v.look.skin) ?? now : p === 'lit' ? now : {dark: DARK, pale: PALE, lamp: LAMP, bump: 0xffffff, gold: GOLD, rubber: 0x241740, heart: 0xff4f8a}[p];
      // The cubes for those effects, each with its color c: the cart and the driver that you see, whatever you wear. The places are worked out once for each look
      v.cubes = () => {
        const pix = v.look.skin === 'pixel', id = [v.look.skin, v.look.driver, v.look.shade, v.look.top].join();
        if (!shapes.has(id)) {
          const l = [], part = (o, tone, k = 1, at = [0, 0, 0]) => { if (!o.visible) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes; l.push({pos: a.position.array, col: tone === 'own' ? a.color.array : null, uv: a.uv && a.uv.array, tone, k, at}); }, cooked = (o, k = 1, line = false) => { const s = bake.split(o.geometry, line), at = o.position.toArray(); l.push({pos: s.paint, tone: 'paint', k, at}, {pos: s.own, col: s.col, tone: 'own', at}); };
          if (v.shape.baked && !pix) { cooked(hull, 1.5); cooked(base, 1, !!v.shape.set); if (helm.visible) cooked(helm); part(arcO, 'bump', 2, [0, .31, 0]); }
          else if (!pix) { part(hull, 'paint', 1.5); part(base, 'rubber'); part(trim, 'own'); part(lamps, 'lamp', 4); part(lights, 'lit', 1.5); part(arcO, 'bump', 2, [0, .42, 0]); }
          else part(steer, 'own');
          part(pole, 'own', 2, [0, 0, CANE.z]);
          if (man.material === bakedM) cooked(man); else { part(man, 'own', 1, man.position.toArray()); part(manLit, 'lit', 2, man.position.toArray()); }
          const extra = TOPS[v.look.top].map(([i, j, p]) => ({x: i * S, y: CANE.end + HANG[v.look.top] + j * S, z: CANE.z - CANE.r * 2, p}));
          shapes.set(id, [...pix ? cells.filter(q => !q.d) : [], ...cubed(l), ...extra]);
        }
        return shapes.get(id).map(q => ({x: q.x, y: q.y, z: q.z, p: q.p, c: q.c ? K.setRGB(...q.c).getHex() : q.p === 'paint' && v.look.skin === 'rainbow' ? K.setHSL(q.u % 1, 1, .58).getHex() : v.tone(q.p)}));
      };
      const dye = () => { if (vox) { parts.forEach((q, i) => vox.setColorAt(i, K.set(v.tone(q.p)))); vox.instanceColor.needsUpdate = true; } };
      const cubes = (l, m, p) => { const o = new THREE.InstancedMesh(cubeG, m, l.length); l.forEach((q, i) => o.setMatrixAt(i, M4.makeTranslation(q.x, q.y, q.z))); o.frustumCulled = false; p.add(o); return o; };
      v.tint = n => { if (n === now) return; now = n; bakedM.tint(n); for (const k in setMs) setMs[k].tint(n); paintM.color.set(n); paintM.emissive.set(n).multiplyScalar(skins.GLOW); for (const m of [lit, halo.material]) m.color.set(n); dye(); };
      v.color = () => now;
      v.paint = () => hull.material; v.tyreM = () => base.material; v.headM = () => man.material; v.kit = kit; v.shape = first; // for pieces that roll away
      v.wear = l => {
        const k = v.look = root.CartLooks.clean(l), pix = k.skin === 'pixel', shade = root.CartLooks.find('shade', k.shade).hex, racer = k.driver === 'racer', d = racer ? null : driver(k.driver, shade);
        v.dress = root.CartDrivers.tones(k.driver, shade); v.head = racer ? bake.shape('head') : d.head; man.geometry = racer ? bake.shape('torso', 'head') : d.all; man.material = racer ? bakedM : k.driver === 'pixel' ? cubeM : trimM; if (!racer) manLit.geometry = d.lit; manLit.visible = !racer; bakedM.dress(shade == null ? null : v.dress.coat, v.dress.suit); steer.visible = pix && k.driver !== 'pixel';
        if (pix && !vox) { vox = cubes(parts, new THREE.MeshLambertMaterial({emissive: 0x16141f}), body); const m = new THREE.MeshLambertMaterial(); voxB = cubes(bump, m, sh); voxB.userData.glow = true; voxB.onBeforeRender = () => { m.color.copy(shM.color); m.emissive.copy(shM.color).multiplyScalar(.4); }; }
        if (vox) vox.visible = voxB.visible = pix; round.visible = arcO.visible = !pix; dye();
        const q = v.shape = kit.of(k.skin); hull.material = q.set ? setM(q.set) : q.baked ? bakedM : skins.mats[k.skin] || paintM; hull.geometry = q.shell; if (!q.baked) { trim.geometry = q.trim; lamps.geometry = q.lamps; lights.geometry = q.lights; } base.geometry = q.skirt || kit.rubber;
        // the Bumper cart is one painted piece. Its wheel is a bit lower and nearer than in the other carts, so each driver moves to where the hands fit
        helm.visible = !!q.set; bakedM.line(!!q.set); trim.visible = lamps.visible = lights.visible = !q.baked; base.material = q.baked ? bakedM : rubberM; pole.material = q.baked && !pix ? steelM : trimM; ironO.visible = !pix; ironO.geometry = q.baked ? steelG : steelO; ironO.position.y = q.baked ? .31 : .42; v.low = pix ? .7 : .4; /* how high sparks come off it */ arcO.geometry = q.baked ? lightG : lightO; arcO.position.y = ironO.position.y; if (q.baked && !pix) { if (!racer) man.position.set(0, -.1, -.2); else man.position.set(0, 0, 0); } else man.position.set(0, racer ? .1 : 0, racer ? .2 : 0); manLit.position.copy(man.position);
        if (q.dome && !dome) { dome = mesh(q.dome, glassM, 0, 0, 0, round); dome.renderOrder = 1; orbit = mesh(q.orbit, trimM, 0, 1.3, 0, round); orbit.rotation.set(.16, 0, .12); spins.push(orbit); } if (dome) dome.visible = orbit.visible = !!q.dome;
        if (k.top === 'wheel') { tops.wheel.geometry = toy('stand'); big.geometry = toy('rim'); } else if (TOY[k.top]) tops[k.top].geometry = toy(k.top); // built when somebody first wears it
        for (const t in tops) tops[t].visible = t === k.top; string.visible = k.top !== 'ball' && k.top !== 'dice'; tip.rotation.set(0, 0, 0);
      };
      // The pole turns loose, like a trailer behind the cart: it keeps its own direction and comes in line while you drive straight. Never so far that it hits the driver
      let arm = null, ax = 0, az = 0;
      v.tow = () => {
        const h = body.rotation.y, x = g.position.x - Math.sin(h) * -CANE.z, z = g.position.z - Math.cos(h) * -CANE.z;
        if (arm === null || Math.hypot(x - ax, z - az) > JUMP) arm = h; else arm = Math.atan2(x - ax + Math.sin(arm) * TOW, z - az + Math.cos(arm) * TOW);
        const off = Math.atan2(Math.sin(arm - h), Math.cos(arm - h)), a = Math.max(-FAR, Math.min(FAR, off)); arm = h + a; ax = x; az = z;
        mast.rotation.y = a; tip.position.set(-Math.sin(a) * CANE.r * 2, CANE.end, CANE.z - Math.cos(a) * CANE.r * 2); tip.rotation.y = v.turn + a;
      };
      v.wear(null); v.tow(); carts.push(v); return v;
    };
    make.low = on => bake.low(!!on); // less graphics: no small bumps
    make.move = (t, calm) => { skins.move(t, calm); sparks.move(t, calm); for (const v of carts) v.tow(); for (const o of spins) o.rotation.y = calm ? 0 : t * 1.1; }; // skins that live: stars drift, planets go round, the rainbow turns
    return make;
  }};
})(typeof window !== 'undefined' ? window : globalThis);
