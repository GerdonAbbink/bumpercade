// Effects: sparks, loose cubes, and how a cart arrives, goes down, is finished off, and what it leaves behind in a ram. Only drawing.
// Each effect is only a name (see cart-looks.js), so other players online see the same one.
(function (root) {
  'use strict';
  const HIT = .35, ALONE = .9, ROLL = 1.3, LIFE = {drop: .5, portal: .5, pixel: .5}, SHOW = .38; // seconds: when the kill effect takes over, how long going down takes, how long the pieces of Falling apart roll, how long arriving takes, the same as HOLD in cart-sim.js, when the real cart shows between the cubes that built it
  const PARTY = [0xff2a85, 0x22f0ff, 0xffd166, 0xc6ff3d, 0x9b6bff, 0xffffff];
  // o.calm(): less motion. o.low(): simple graphics. o.floor(x, z, y): how high the floor is there
  root.CartFx = (THREE, scene, {glow, add, mesh, box, flat, disc}, o) => {
    const M = new THREE.Object3D(), K = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), {SIZE} = root.CartBody, rnd = (a = 1) => (Math.random() - .5) * 2 * a;

    const under = (x, z, y) => o.floor ? o.floor(x, z, y) : 0;
    /* ---------- sparks ---------- */
    const N = 260, bits = new THREE.InstancedMesh(box(.24, .24, .24), glow(0xffffff), N), bit = Array.from({length: N}, () => ({t: 0})); let bi = 0; bits.frustumCulled = false; bits.userData.glow = true; scene.add(bits); for (let i = 0; i < N; i++) bits.setColorAt(i, K.set(0xffffff));
    function burst(x, y, z, col, n, v) { for (let i = 0; i < n; i++) { const k = bi = (bi + 1) % N, a = Math.random() * 6.28, s = v * (.3 + Math.random()); Object.assign(bit[k], {t: .4 + Math.random() * .5, x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: Math.random() * v * .9, s: .5 + Math.random(), poke: 0}); bits.setColorAt(k, K.set(Math.random() < .3 ? 0xffffff : col)); } bits.instanceColor.needsUpdate = true; }
    // soft cart touch: small sparks at the antenna top, never the bumper. Pool stays 260; at most 40 poke sparks alive
    function poke(x, y, z) {
      let live = 0; for (let i = 0; i < N; i++) if (bit[i].poke && bit[i].t > 0) live++;
      if (live >= 40) return 0;
      let n = o.low() ? 1 + (Math.random() < .5 ? 1 : 0) : 2 + (Math.random() < .5 ? 1 : 0); if (o.calm()) n = Math.max(1, n / 2 | 0);
      n = Math.min(n, 3, 40 - live); const cols = [0xffffff, 0xfff4c2, 0xffe08a];
      for (let i = 0; i < n; i++) { const k = bi = (bi + 1) % N, a = Math.random() * 6.28, s = .6 + Math.random() * 1.1; Object.assign(bit[k], {t: .28 + Math.random() * .22, x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: -.4 - Math.random() * 1.2, s: .35 + Math.random() * .25, poke: 1}); bits.setColorAt(k, K.set(cols[i % 3])); }
      bits.instanceColor.needsUpdate = true; return n;
    }
    // dust that runs out over the floor
    function dust(x, z, col, n, v, y = 0) { for (let i = 0; i < n; i++) { burst(x, y + .15, z, col, 1, 1); const b = bit[bi], a = i / n * 6.28; b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.vy = 1; b.t = .35; } }
    function ring(x, z, col, n, v, y = 0) { dust(x, z, col, n, v, y); burst(x, y + .6, z, 0xffffff, Math.max(8, n / 2 | 0), v * .7); } // spark shockwave
    function sparks(dt) { for (let i = 0; i < N; i++) { const p = bit[i]; if (p.t > 0) { p.t -= dt; p.vy -= 20 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; const f = p.y < 1.4 ? under(p.x, p.z, p.y) + .1 : 0; if (p.y < f) { p.y = f; p.vy *= -.4; } M.position.set(p.x, p.y, p.z); M.rotation.set(p.t * 9, p.t * 7, 0); M.scale.setScalar(Math.min(1, p.t * 3) * p.s); } else M.scale.setScalar(0); M.updateMatrix(); bits.setMatrixAt(i, M.matrix); } bits.instanceMatrix.needsUpdate = true; }

    /* ---------- fire: small soft flames that rise, shrink and go from yellow to red. Only the orange ram bumper and hits make them ---------- */
    const H = 160, hot = Array.from({length: H}, () => ({t: 0})), hotG = new THREE.InstancedBufferGeometry(), spot = new THREE.InstancedBufferAttribute(new Float32Array(H * 4), 4), tip = new THREE.InstancedBufferAttribute(new Float32Array(H * 4), 4); let hi = 0;
    hotG.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); hotG.setIndex([0, 1, 2, 2, 1, 3]); hotG.setAttribute('spot', spot.setUsage(THREE.DynamicDrawUsage)); hotG.setAttribute('tip', tip.setUsage(THREE.DynamicDrawUsage)); hotG.instanceCount = 0;
    // spot: where, and how fresh (1 to 0). tip: which way the flame points, its length (1 to 2) makes each flame another shape; and how big, below 0 it is the flash of a hit
    const hotM = new THREE.ShaderMaterial({transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `
      attribute vec4 spot, tip; varying vec2 at; varying float fresh, flash, seed;
      void main() {
        at = position.xy; fresh = spot.w; flash = step(tip.w, 0.); seed = length(tip.xyz) * 37.; vec4 p = viewMatrix * vec4(spot.xyz, 1.);
        vec2 d = (viewMatrix * vec4(tip.xyz, 0.)).xy; d = length(d) > .001 ? normalize(d) : vec2(0., 1.);
        p.xy += (d * at.y * 1.35 + vec2(d.y, -d.x) * at.x) * abs(tip.w); gl_Position = projectionMatrix * p;
      }`, fragmentShader: `
      varying vec2 at; varying float fresh, flash, seed;
      float dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float wave(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y); }
      void main() {
        if (flash > .5) { float r = length(at), a = exp(-r * r * 5.) * (1. - r) * fresh; if (r > 1.) discard; gl_FragColor = vec4(vec3(1., .62, .2) * a, a * .3); return; }
        float up = at.y * .5 + .5, n = wave(vec2(at.x * 2.2 + seed, at.y * 1.8 + fresh * 5. + seed)), x = at.x + (n - .5) * 1.1 * up; // the tip licks to the sides
        float r = length(vec2(x * (1. + 1.3 * up * up), at.y * .92 + .12)), body = smoothstep(.95, .25, r + (n - .4) * .5 + (1. - fresh) * .3); if (body < .01) discard;
        float k = body * (.35 + .65 * fresh) - up * .18; vec3 c = mix(vec3(.85, .1, .02), vec3(1., .42, .04), smoothstep(.1, .45, k)); c = mix(c, vec3(1., .86, .36), smoothstep(.45, .85, k));
        float a = body * min(1., fresh * 3.) * .85; gl_FragColor = vec4(c * a, a * .85);
      }`}), hots = new THREE.Mesh(hotG, hotM); hots.frustumCulled = false; hots.visible = false; hots.userData.glow = true; scene.add(hots);
    const fling = q => Object.assign(hot[hi = (hi + 1) % H], {life: q.t, flash: 0, lx: 0, lz: 0, seed: Math.random()}, q);
    // a hit: flames puff out to all sides, slow down and rise, with one short soft flash. n: how many, v: how hard, flash: how big. flat: all equally fast, low over the floor, like a ring
    function hit(x, y, z, n, v, flash = 0, flat) {
      if (o.low() || o.calm()) n = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.28, s = v * (flat ? 1 : .2 + Math.random() * .8), dx = Math.sin(a), dz = Math.cos(a); fling({t: .25 + Math.random() * (flat ? .12 : .28), x: x + dx * .2, y, z: z + dz * .2, vx: dx * s, vz: dz * s, vy: flat ? .3 : 1 + Math.random() * 2, lx: dx * .8, lz: dz * .8, s: (flat ? .2 : .22) + Math.random() * .2}); }
      if (flash && !o.calm()) fling({t: .16, x, y, z, vx: 0, vy: 0, vz: 0, s: flash, flash: 1});
    }
    // the ram bumper at x3: small flames lick up from its edge and blow back when it drives. (vx, vz): how the cart moves, h: where it looks
    function ember(v, x, y, z, h, vx, vz, dt) {
      v.ember = (v.ember || 0) + dt * (o.calm() ? 16 : o.low() ? 22 : 44);
      for (let n = 0; v.ember >= 1 && n < 4; n++) { v.ember--; const a = h + rnd(.92); fling({t: .2 + Math.random() * .24, x: x + Math.sin(a) * 1.5, y: y + .05 + rnd(.05), z: z + Math.cos(a) * 1.5, vx: vx * .72, vz: vz * .72, vy: 1.1 + Math.random() * 1.1, lx: -vx * .09, lz: -vz * .09, s: .2 + Math.random() * .16}); }
    }
    function heat(dt) {
      let n = 0; const slow = Math.exp(-dt * 5); for (const p of hot) {
        if (p.t <= 0) continue; p.t -= dt; if (p.t <= 0) continue; const f = p.t / p.life;
        if (!p.flash) { p.vx *= slow; p.vz *= slow; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 1.4) p.y = Math.max(p.y, under(p.x, p.z, p.y) + p.s * .6); }
        const k = (1 + p.seed) / Math.hypot(p.lx, 1, p.lz); spot.setXYZW(n, p.x, p.y, p.z, f); tip.setXYZW(n, p.lx * k, k, p.lz * k, p.flash ? -p.s : p.s * (.55 + .6 * f)); n++;
      }
      hotG.instanceCount = n; hots.visible = n > 0; if (n) spot.needsUpdate = tip.needsUpdate = true;
    }

    /* ---------- loose cubes, one pool for everything ---------- */
    const MOST = 2200, loose = new THREE.InstancedMesh(box(SIZE * .94, SIZE * .94, SIZE * .94), new THREE.MeshLambertMaterial({emissive: 0x16141f}), MOST); let cube = []; loose.frustumCulled = false; loose.setColorAt(0, K.set(0)); loose.count = 0; scene.add(loose); // the colors get their room before count goes to 0
    const cap = () => o.low() ? 750 : MOST;
    // k: fly (falls, bounces, blinks out), paper (floats down), step (stays, shrinks in three steps), home (flies to its place on cart v), hold (sits on cart v, then falls)
    function put(q) { if (cube.length >= cap()) cube.shift(); q.t = 0; q.rx = q.ry = 0; cube.push(q); }
    const onCart = (v, q, s = 1) => P.set(q.x, q.y, q.z).multiplyScalar(s * v.g.scale.x).applyAxisAngle(UP, v.body.rotation.y).add(v.g.position);
    function cubes(dt) {
      let n = 0; const keep = [];
      for (const q of cube) {
        q.t += dt; let s = 1, sy = 1, col = q.c;
        if (q.k === 'home') { // fly in and snap
          const f = (q.t - q.wait) / q.len; if (q.v.act !== q.act) continue; if (f < 0) { keep.push(q); continue; }
          onCart(q.v, q.at); const e = Math.min(1, f), left = 1 - e * e * (3 - 2 * e); q.x = P.x + q.dx * left; q.y = P.y + q.dy * left; q.z = P.z + q.dz * left; q.rx = left * q.dx; q.ry = left * q.dz + q.v.body.rotation.y; if (f >= 1 && f < 1.2) col = 0xffffff; s = sy = Math.max(.001, Math.min(1, (q.act.len - q.t) / (q.act.len - SHOW))); // melts into the real cart
        } else if (q.k === 'hold' && q.t < q.wait) { if (q.v.act !== q.act) continue; if (q.t < q.turn) col = q.from; /* cube by cube the color goes out */ onCart(q.v, q.at); q.x = P.x; q.y = P.y; q.z = P.z; q.ry = q.v.body.rotation.y; }
        else if (q.k === 'step') { if (q.t > q.len) continue; s = [1, .66, .33][Math.min(2, q.t / q.len * 3 | 0)]; q.x += q.vx * dt; q.z += q.vz * dt; }
        else {
          if (q.t > q.len) continue; const air = q.k === 'paper';
          q.vy -= (air ? 9 : 24) * dt; if (air) { const d = Math.exp(-dt * 3); q.vx *= d; q.vz *= d; q.vy *= d; sy = .12; }
          q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.sx * dt; q.ry += q.sy * dt;
          const f = q.y < 1.4 ? under(q.x, q.z, q.y) + SIZE / 2 : 0; if (q.y < f) { q.y = f; if (air || (q.hops = (q.hops || 0) + 1) > 2) q.vx = q.vz = q.vy = q.sx = q.sy = 0; else { q.vy = Math.abs(q.vy) * .45; q.vx *= .6; q.vz *= .6; } q.rx = 0; }
          if (q.len - q.t < .28 && (q.t * 18 | 0) % 2) { keep.push(q); continue; } // blinks out
        }
        keep.push(q); M.position.set(q.x, q.y, q.z); M.rotation.set(q.rx, q.ry, 0); M.scale.set(s, s * sy, s); M.updateMatrix(); loose.setMatrixAt(n, M.matrix); loose.setColorAt(n++, K.set(col));
      }
      cube = keep; loose.count = n; loose.instanceMatrix.needsUpdate = loose.instanceColor.needsUpdate = true;
    }
    // the cubes of the cart that you see, with their colors
    const some = v => { const l = v.cubes(); return o.low() ? l.filter((_, i) => i % 3 === 0) : l; };

    // a cart fell into the sea at height y: water shoots up over the edge
    function splash(x, z, y) { const n = o.calm() ? 24 : o.low() ? 50 : 130, c = [0xffffff, 0x9fe6ff, 0x5a8ae0]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random(); put({k: 'fly', x: x + Math.sin(a) * r, y: y + .2, z: z + Math.cos(a) * r, c: c[i % 3], vx: Math.sin(a) * r * 2.4, vz: Math.cos(a) * r * 2.4, vy: Math.sqrt(48 * -y) * (.55 + Math.random() * .62), sx: rnd(8), sy: rnd(8), len: 1 + Math.random() * .7}); } }

    // a block of w wide that falls apart, all cubes from the same pool
    function crumble(x, z, w, cols, vx = 0, vz = 0) {
      const n = o.calm() ? 16 : o.low() ? 30 : 90;
      for (let i = 0; i < n; i++) { const a = rnd(w / 2), b = rnd(w / 2); put({k: 'fly', x: x + a, y: Math.random() * 2, z: z + b, c: cols[i % cols.length], vx: a * 2 + vx * .4 + rnd(2), vz: b * 2 + vz * .4 + rnd(2), vy: 2 + Math.random() * 7, sx: rnd(9), sy: rnd(9), len: .7 + Math.random() * .6}); }
    }

    /* ---------- pieces of a cart that roll away ---------- */
    const arcG = new THREE.TorusGeometry(1.36, .13, 6, 20, 1.85).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 + .925), darkM = flat(0x241740, {side: THREE.DoubleSide}), insideM = flat(0x1a1030, {side: THREE.BackSide}), trimM = flat(0xffffff, {vertexColors: true}), whiteM = glow(0xffffff);
    const START = [[0, .4, 0], [0, .5, 0], [0, .95, 0], [0, 1.95, 0], [0, 1.45, .35]], hulls = new Map(), heads = new Map(); let set = null, ringG = null; // ring, white bumper, hull, head of the driver, wheel: each around its own middle
    function pieces(v) {
      const at = (g, i) => g.clone().translate(...START[i].map(n => -n)), k = v.kit; if (!set) set = [[at(k.rubber, 0), darkM], [arcG, whiteM], null, [null, trimM], [k.wheel, darkM]];
      let h = hulls.get(v.shape); if (!h) hulls.set(v.shape, h = at(v.shape.piece || v.shape.shell, 2)); // every skin has its own hull, and every driver its own head
      let head = heads.get(v.head); if (!head) heads.set(v.head, head = at(v.head, 3));
      if (!v.bits) { const p = new THREE.Group(); v.g.add(p); v.bits = p; set.forEach(q => q ? mesh(q[0] || head, q[1], 0, 0, 0, p) : mesh(h, insideM, 0, 0, 0, mesh(h, v.paint(), 0, 0, 0, p))); }
      const b = v.bits.children[2]; b.geometry = b.children[0].geometry = h; b.material = v.paint(); v.bits.children[3].geometry = head; v.bits.children[3].material = v.head.attributes.who ? v.headM() : trimM; const r = v.bits.children[0], own = v.shape.baked; if (own && !ringG) ringG = at(v.shape.skirt, 0); r.geometry = own ? ringG : set[0][0]; r.material = own ? v.tyreM() : darkM; v.bits.visible = true; v.bits.rotation.y = v.body.rotation.y;
      v.bits.children.forEach((b, i) => { b.visible = true; b.scale.setScalar(1); b.position.set(...START[i]); b.rotation.set(0, 0, 0); b.userData = {x: Math.sin(i * 1.26 + .3) * 5, z: Math.cos(i * 1.26 + .3) * 5, y: i ? 4 + i % 3 * 1.6 : 0}; });
    }

    /* ---------- arriving and going down ---------- */
    // Less motion never takes these away: you chose and paid for them. It only means fewer loose bits
    // puts a cart back to normal, whatever was going on
    function reset(v) { v.act = null; v.all.visible = v.halo.visible = v.shade.visible = v.base.visible = true; v.all.position.set(0, 0, 0); v.all.rotation.set(0, 0, 0); v.all.scale.set(1, 1, 1); if (v.bits) v.bits.visible = false; if (v.hole) v.hole.visible = false; }
    function spawn(v) {
      reset(v); const name = v.look.spawn, act = v.act = {k: 'spawn', name, t: 0, len: LIFE[name]};
      if (name === 'pixel') {
        v.all.visible = false; const l = some(v), top = 3.4;
        for (const at of l) { const a = Math.random() * 6.28, r = 3 + Math.random() * 3; put({k: 'home', v, act, at, c: at.c, wait: at.p === 'bump' ? Math.random() * .05 : .04 + at.y / top * .15 + Math.random() * .04, len: .15, dx: Math.sin(a) * r, dz: Math.cos(a) * r, dy: 1 + Math.random() * 3}); }
      } else if (name === 'portal') {
        if (!v.hole) { v.hole = new THREE.Group(); v.g.add(v.hole); v.holeM = glow(0xffffff); mesh(new THREE.CircleGeometry(1.9, 32).rotateX(-Math.PI / 2), glow(0x05030f), 0, .05, 0, v.hole); mesh(new THREE.RingGeometry(1.75, 2, 32).rotateX(-Math.PI / 2), v.holeM, 0, .07, 0, v.hole); mesh(new THREE.RingGeometry(1.2, 1.3, 5).rotateX(-Math.PI / 2), v.holeM, 0, .06, 0, v.hole); }
        v.holeM.color.set(v.color()); v.hole.visible = true; v.halo.visible = v.shade.visible = false;
      }
      pose(v, 0);
    }
    // e = {kill: kept so old calls still work, sunk: it fell into the sea, so there is nothing left to see of the cart, id: cart that went down}
    // Every cart plays its own wreck. The killer's effect does not matter. A bot with no look gets burst. Only burst hops and bursts. Confetti and pixel go off at once, and nothing bursts with them or after Falling apart and Game over (G)
    function death(v, e) {
      reset(v); const pick = v.look.wreck || 'burst', down = pick === 'parts' || pick === 'over', long = pick === 'parts' && !e.sunk ? ROLL : ALONE, name = e.sunk ? 'sunk' : down ? pick : pick === 'burst' ? 'pop' : 'bang', kill = down ? '' : pick, act = v.act = {k: 'death', name, t: 0, kill, at: name === 'bang' ? 0 : kill ? HIT : long, len: long, done: false};
      v.halo.visible = v.stars.visible = v.guard.visible = false;
      if (name === 'sunk') { act.at = .15; v.all.visible = v.shade.visible = false; }
      else if (name === 'parts') { pieces(v); v.all.visible = false; }
      else if (name === 'pop') { pieces(v); v.bits.children.forEach((b, i) => b.visible = !i); v.base.visible = false; }
      else if (name === 'over') { v.all.visible = false; for (const at of some(v)) { const g = K.set(at.c), m = (g.r * .3 + g.g * .6 + g.b * .1) * .75 + .08; put({k: 'hold', v, act, at, from: at.c, turn: Math.random() * .22, c: K.setRGB(m, m, m).getHex(), wait: act.at * (.3 + .7 * Math.random()), len: act.at + .5, vx: rnd(.6), vz: rnd(.6), vy: 0, sx: 0, sy: 0}); } }
    }
    function finish(v, name) {
      const {x, y, z} = v.g.position, col = v.color(), few = o.calm();
      if (name === 'pixel') for (const at of some(v)) { onCart(v, at); const out = 2 + Math.random() * 6, a = Math.atan2(P.x - x, P.z - z) + rnd(.5); put({k: 'fly', x: P.x, y: P.y, z: P.z, c: at.c, vx: Math.sin(a) * out, vz: Math.cos(a) * out, vy: 2 + Math.random() * 8, sx: rnd(9), sy: rnd(9), len: .9 + Math.random() * .5}); }
      else if (name === 'confetti') { for (let i = 0; i < (few || o.low() ? 60 : 150); i++) { const a = Math.random() * 6.28, s = 3 + Math.random() * 12; put({k: 'paper', x, y: y + 1, z, c: PARTY[i % 6], vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: 5 + Math.random() * 10, sx: rnd(14), sy: rnd(14), len: .9 + Math.random() * .5}); } }
      else burst(x, y + 1.2, z, col, few ? 20 : 46, few ? 9 : 13);
    }
    function pose(v, dt) {
      const a = v.act; if (!a) return; const was = a.t, t = a.t += dt, A = v.all, passed = s => was < s && t >= s, {x, z} = v.g.position;
      if (a.k === 'spawn') {
        if (a.name === 'drop') { const f = t / .3; A.position.y = f < 1 ? 7 * (1 - f * f) : Math.max(0, Math.sin((t - .3) / .2 * Math.PI) * .45); const q = f > 1 ? Math.max(0, 1 - (t - .3) / .15) : 0; A.scale.set(1 + q * .15, 1 - q * .22, 1 + q * .15); if (passed(.3)) dust(x, z, 0xb9aee6, 16, 6); }
        else if (a.name === 'portal') { const f = Math.max(0, Math.min(1, (t - .08) / .36)), e = 1 - (1 - f) * (1 - f); A.position.y = -4.2 * (1 - e); A.rotation.y = (1 - e) * 9; v.hole.scale.setScalar(Math.max(.001, Math.min(1, t / .08, (a.len - t) / .12))); v.hole.children[2].rotation.y = t * 7; }
        else if (a.name === 'pixel' && passed(SHOW)) A.visible = true;
        if (t >= a.len) { reset(v); }
        return;
      }
      if (a.name === 'pop') { const f = Math.max(0, t - .1); if (t < .1) A.scale.set(1.2, 1 - t * 5, 1.2); else { A.scale.set(1, 1, 1); A.position.y = .3 + 8 * f - 13 * f * f; A.rotation.x = f * 5; if (A.position.y < 0) A.position.y = 0; } }
      if (a.name === 'parts') for (const b of v.bits.children) { const u = b.userData; u.y -= 22 * dt; b.position.x += u.x * dt; b.position.z += u.z * dt; b.position.y += u.y * dt; if (b.position.y < .3) { b.position.y = .3; u.y = Math.abs(u.y) * .4; u.x *= .8; u.z *= .8; } b.rotation.x += u.z * 1.6 * dt; b.rotation.z -= u.x * 1.6 * dt; }
      if (!a.done && t >= a.at) { a.done = true; v.all.visible = v.shade.visible = false; if (a.name === 'pop') v.bits.visible = false; if (a.kill && !(a.name === 'sunk' && a.kill === 'burst')) finish(v, a.kill); } // in the sea the splash is enough
      if (a.name === 'parts' && t > a.len - .2) for (const b of v.bits.children) b.scale.setScalar(Math.max(.001, (a.len - t) / .2)); // each piece melts where it lies
      if (t >= a.len) { if (v.bits) v.bits.visible = false; a.over = true; }
    }

    /* ---------- the trail of a ram ---------- */
    const SEG = 48, FADE = .75;
    function wall(v, dt, on) {
      let w = v.wall; if (!w) { if (!on) return; const g = new THREE.BufferGeometry(); for (const n of ['position', 'color']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(SEG * 18), 3).setUsage(THREE.DynamicDrawUsage)); w = v.wall = {l: [], on: false, m: new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, fog: false, side: THREE.DoubleSide, ...add}))}; w.m.frustumCulled = false; scene.add(w.m); }
      for (const p of w.l) p.t += dt; w.l = w.l.filter(p => p.t < FADE);
      if (on) { const h = v.body.rotation.y, x = v.g.position.x - Math.sin(h) * 1.1, z = v.g.position.z - Math.cos(h) * 1.1, e = w.l[w.l.length - 1]; if (!w.on || !e || Math.hypot(e.x - x, e.z - z) > .3) w.l.push({x, y: v.g.position.y, z, t: 0, cut: !w.on}); if (w.l.length > SEG) w.l.shift(); }
      w.on = on; const pos = w.m.geometry.attributes.position, col = w.m.geometry.attributes.color; let n = 0; K.set(v.color());
      for (let i = 1; i < w.l.length; i++) { const a = w.l[i - 1], b = w.l[i]; if (b.cut) continue; for (const [p, y] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { const f = (1 - p.t / FADE) * (y ? 1 : .35); pos.setXYZ(n, p.x, p.y + .05 + y * 1.15, p.z); col.setXYZ(n++, K.r * f, K.g * f, K.b * f); } }
      w.m.geometry.setDrawRange(0, n); w.m.visible = n > 0; pos.needsUpdate = col.needsUpdate = true;
    }
    // called every frame for every cart that is there; on: it rams now
    function trail(v, dt, on) {
      const k = v.look.trail, h = v.body.rotation.y, {x, y, z} = v.g.position; wall(v, dt, on && k === 'wall');
      if (!on) return; const bx = x - Math.sin(h) * 1.3, bz = z - Math.cos(h) * 1.3;
      if (k === 'pixel') { v.owe = (v.owe || 0) + dt * (o.low() ? 45 : 90); while (v.owe > 1) { v.owe--; put({k: 'step', x: bx + rnd(.7), y: y + .15 + Math.random() * .7, z: bz + rnd(.7), c: Math.random() < .25 ? 0xffffff : v.color(), vx: rnd(1.5), vz: rnd(1.5), len: .45 + Math.random() * .3}); } }
      else if (k === 'sparks' && Math.random() < .7) burst(bx, y + .4, bz, v.color(), 1, 3);
    }
    // works out the cubes that this match may need, so that nothing stutters later
    const warm = l => { const all = l.some(v => v.look.wreck === 'pixel' || v.look.kill === 'pixel'); for (const v of l) if (all || v.look.spawn === 'pixel' || v.look.wreck === 'over' || v.look.death === 'over') v.cubes(); };
    return {warm, burst, hit, ember, poke, dust, ring, splash, crumble, reset, spawn, death, pose, trail, tick(dt) { cubes(dt); sparks(dt); heat(dt); }};
  };
  root.CartFx.LIFE = LIFE;
})(typeof window !== 'undefined' ? window : globalThis);
