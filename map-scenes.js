// What stands on and around each map: a circus tent, an ice hockey arena, a car wash, the inside of an arcade game, and a pier by the sea. Only drawing: where everything solid stands comes from cart-maps.js.
// The camera looks from 5.6 high and up to 7.6 behind the cart, so also from outside the wall: keep the first 8 units around a map low or see-through, and hang things over a map above 7.
(function (root) {
  'use strict';
  root.MapScenes = (THREE, kit) => {
    const {M, UP, BLOCK, flat, glow, add, mesh, under, box, cyl, ball, paint, disc, group, points, F, G, L, put, round, fuse, outside, slab, floor, circle, walls, ramps, pits, decks, sky, span, land} = kit, TAU = Math.PI * 2, FONT = '"Chakra Petch",sans-serif';

    /* ---------- parts that more maps use ---------- */
    const ground = m => mesh(new THREE.PlaneGeometry(420, 420).rotateX(UP), m, 0, -.6, 0);
    const ringed = (n, f, turn = 0) => { for (let i = 0; i < n; i++) { const a = (i + turn) / n * TAU; f(Math.sin(a), Math.cos(a), a, i); } };
    const lay = (g, w, h, color, text, size, ink) => { g.fillStyle = color; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * .54, w * .9); };
    // a flat picture that looks toward z
    const board = (w, h, pic, x, y, z, p, o = {}) => mesh(new THREE.PlaneGeometry(w, h), glow(0xffffff, {map: pic, ...o}), x, y, z, p);
    // colored stripes, for awnings and tents: goes around things too
    const striped = (list, n) => { const t = paint(256, 8, g => { const k = 256 / list.length; list.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * k, 0, k + 1, 8); }); }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(n, 1); return t; };
    // the same as striped, but as real cloth: every stripe hangs a bit round, and it gets darker to the top
    const canvasOf = (list, n) => { const t = paint(256, 128, g => { const k = 256 / list.length; list.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * k, 0, k + 1, 128); const l = g.createLinearGradient(i * k, 0, (i + 1) * k, 0); for (const [a, q] of [[0, '#5a103a66'], [.16, '#5a103a10'], [.45, '#ffffff48'], [.8, '#5a103a10'], [1, '#5a103a66']]) l.addColorStop(a, q); g.fillStyle = l; g.fillRect(i * k, 0, k, 128); }); const l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, '#4a0c3a66'); l.addColorStop(.6, '#2a083a00'); g.fillStyle = l; g.fillRect(0, 0, 256, 128); }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(n, 1); return t; };
    // wooden boards that repeat, in grey: the floor of the map is painted on them. For floor() in map-look.js
    const boards = () => paint(512, 512, g => {
      const rnd = i => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5; return q - Math.floor(q); };
      for (let i = 0; i < 8; i++) {
        const y = i * 64, cut = 40 + rnd(i) * 430, v = 138 + rnd(i * 2) * 30 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 512, 64); // rows, each cut in one place
        for (let j = 0; j < 26; j++) { const q = y + 3 + rnd(i * 31 + j) * 58; g.strokeStyle = j % 3 ? '#00000014' : '#ffffff18'; g.lineWidth = .8 + rnd(j) * 1.6; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(170, q + (rnd(j + i) - .5) * 14, 340, q + (rnd(j * 3 + i) - .5) * 14, 512, q); g.stroke(); }
        g.fillStyle = '#0000006a'; g.fillRect(0, y, 512, 2.5); g.fillRect(cut - 1.5, y, 3, 64); g.fillStyle = '#ffffff26'; g.fillRect(0, y + 2.5, 512, 2); g.fillStyle = '#00000070'; for (const x of [cut - 12, cut + 12]) for (const q of [14, 50]) { g.beginPath(); g.arc(x, y + q, 2.6, 0, 7); g.fill(); }
      }
    });
    // a bubble of foam on a flat picture: a soft shade under it, and a light spot
    const suds = (g, x, y, r) => { g.fillStyle = '#7fb6d880'; g.beginPath(); g.arc(x + r * .1, y + r * .16, r, 0, 7); g.fill(); const l = g.createRadialGradient(x - r * .3, y - r * .35, r * .05, x, y, r); l.addColorStop(0, '#ffffff'); l.addColorStop(.62, '#f7fcff'); l.addColorStop(1, '#c4e2f2'); g.fillStyle = l; g.beginPath(); g.arc(x, y, r * .95, 0, 7); g.fill(); };
    // light on shallow water, a net of soft lines that repeats: white where the two nearest of a few loose points are equally far
    const waterNet = () => { const c = document.createElement('canvas'), N = 192, n = 5, q = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); }; c.width = c.height = N; const g = c.getContext('2d'), o = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / N * n + .22 * Math.sin(y / N * TAU * 3), b = y / N * n + .22 * Math.sin(x / N * TAU * 2), i = Math.floor(a), j = Math.floor(b); let p = 9, r = 9; for (let k = -1; k < 2; k++) for (let l = -1; l < 2; l++) { const m = (i + k + n) % n + (j + l + n) % n * n, d = Math.hypot(i + k + q(m) - a, j + l + q(m + 50) - b); if (d < p) { r = p; p = d; } else if (d < r) r = d; } const e = Math.max(0, 1 - (r - p) * 3.4), at = (y * N + x) * 4; o.data[at] = 205; o.data[at + 1] = 244; o.data[at + 2] = o.data[at + 3] = 255; o.data[at + 3] = 235 * e * e * e + 34 * p; } g.putImageData(o, 0, 0); return c; };
    // glazed tiles of 1 by 1 that repeat, in grey: 4 by 4 of them. For floor() in map-look.js
    const washTiles = () => paint(512, 512, g => { g.fillStyle = '#70757c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 4, y = j * 128 + 4, v = 150 + (i * 7 + j * 5) % 4 * 7, l = g.createLinearGradient(x, y, x + 120, y + 120); l.addColorStop(0, `rgb(${v + 22},${v + 24},${v + 26})`); l.addColorStop(.5, `rgb(${v},${v + 1},${v + 2})`); l.addColorStop(1, `rgb(${v - 10},${v - 9},${v - 7})`); g.fillStyle = l; g.fillRect(x, y, 120, 120); g.fillStyle = '#ffffff66'; g.fillRect(x, y, 120, 4); g.fillRect(x, y, 4, 120); g.fillStyle = '#00000040'; g.fillRect(x, y + 116, 120, 4); g.fillRect(x + 116, y, 4, 120); } });
    const star = (g, x, y, r, c, n = 5, deep = .45, turn = 0) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + turn, q = i % 2 ? r * deep : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.fill(); };
    const cloud = (x, y, z, s, c, p) => { for (const [a, b, d, r] of [[0, 0, 0, 5], [5, -.8, 1, 3.8], [-5.4, -1, 0, 3.6], [1.5, 2.4, -1, 3.6], [9, -1.8, 0, 2.4], [-9, -2, .5, 2.2]]) { const o = mesh(new THREE.IcosahedronGeometry(r * s, 1), c, x + a * s, y + b * s, z + d * s, p); o.scale.y = .62; } };
    const tree = (x, z, s, p, a = 0x2f9e58, b = 0x46bd6c) => { mesh(cyl(.35 * s, .5 * s, 3 * s, 6), F(0x7a5236), x, 1.2 * s, z, p); mesh(new THREE.IcosahedronGeometry(2.2 * s, 0), F(a), x, 4 * s, z, p); mesh(new THREE.IcosahedronGeometry(1.5 * s, 0), F(b), x + .9 * s, 5.4 * s, z + .4 * s, p); };
    // a bumper post: it kicks carts away, and pops when it is hit
    const post = ([x, z, r], c, cap, body = 0xfff6e8) => {
      const g = group(x, 0, z); mesh(cyl(r * .95, r * 1.02, .3, 20), F(0x2a2140), 0, .15, 0, g); mesh(cyl(r * .78, r * .88, 1.5, 20), F(body), 0, .85, 0, g); mesh(new THREE.TorusGeometry(r * .9, .25, 8, 24).rotateX(Math.PI / 2), G(c), 0, .8, 0, g);
      mesh(cyl(r * .5, r * .95, .5, 20), F(cap), 0, 1.8, 0, g); mesh(cyl(r * .97, r * .97, .1, 20), F(0xffffff), 0, 1.55, 0, g); mesh(ball(r * .28, 10), G(0xfff1b0), 0, 2.12, 0, g); fuse(g, true); return {g, x, z, t: 0, c};
    };
    // a big wheel; hang holds the cabins, which stay upright
    function bigWheel(x, y, z, r, paints, rim, pole) {
      const at = group(x, y, z), wheel = group(0, 0, 0, at), legs = group(), n = 14;
      for (const s of [1, -1]) { mesh(new THREE.TorusGeometry(r, .35, 5, 48), G(rim), 0, 0, s * 1.6, wheel); mesh(new THREE.TorusGeometry(r * .6, .2, 5, 36), G(0xffd166), 0, 0, s * 1.6, wheel); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = mesh(box(.28, r, .28), F(0xf4e6ff), Math.sin(a) * r / 2, Math.cos(a) * r / 2, s * 1.6, wheel); q.rotation.z = -a; } }
      mesh(cyl(1.6, 1.6, 4.4, 12).rotateX(Math.PI / 2), G(0xfff1b0), 0, 0, 0, wheel); fuse(wheel, true);
      const cabins = Array.from({length: n}, (_, i) => { const c = group(0, 0, 0, at), k = F(paints[i % paints.length]); mesh(box(3, 1.5, 2.6), k, 0, -2.4, 0, c); mesh(box(3.3, .4, 2.9), k, 0, -.2, 0, c); for (const q of [1.3, -1.3]) mesh(box(.15, 2, .15), F(0xffffff), q, -1.2, 0, c); fuse(c, true); return c; });
      for (const s of [1, -1]) for (const q of [1, -1]) { const l = mesh(box(1, y + 3, 1), F(pole), x + s * y * .26, y / 2 - 1, z + q * 3, legs); l.rotation.z = s * .5; } fuse(legs);
      return now => { const t = now * .07; wheel.rotation.z = -t; cabins.forEach((c, i) => { const a = i / n * TAU + t; c.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); }); };
    }

    // the road of a race track: two kinds of asphalt, a line in the middle, stones along the sides, and arrows on the strips that speed you up
    function asphalt(g, map, base, spots, line) {
      const W = span(), loops = [map.edge, ...map.islands], run = l => { g.beginPath(); l.forEach(([x, z]) => g.lineTo(x, z)); g.closePath(); }; g.fillStyle = base; g.fillRect(-W, -W, W * 2, W * 2);
      g.fillStyle = spots; for (let i = 0; i < 700; i++) g.fillRect((i * .618 % 1 - .5) * 2 * W, (i * .381 % 1 - .5) * 2 * W, .5 + i % 3 * .5, .4);
      for (const l of loops) { for (const [c, w, dash] of [['#ffffff', 2.2, []], ['#e8403c', 2.2, [1.8, 1.8]]]) { run(l); g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } } g.setLineDash([]);
      const [a, b] = loops, mid = a.map(([x, z], i) => [(x + b[i][0]) / 2, (z + b[i][1]) / 2]); run(mid); g.setLineDash([2.4, 2.4]); g.lineWidth = .3; g.strokeStyle = line; g.stroke(); g.setLineDash([]);
      for (const {on, rect: r, way} of map.zones) if (on === 'fast') { const long = way[0] ? r[2] : r[3], wide = way[0] ? r[3] : r[2], n = Math.round(long / 2.2); g.save(); g.transform(way[0], way[1], -way[1], way[0], r[0], r[1]); g.fillStyle = '#20264a'; g.fillRect(-long / 2, -wide / 2, long, wide); g.lineWidth = .7; g.lineJoin = 'miter'; for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * long; g.strokeStyle = i % 2 ? '#ffd23a' : '#ff8a2a'; g.beginPath(); g.moveTo(x - .7, -wide / 2 + .4); g.lineTo(x + .7, 0); g.lineTo(x - .7, wide / 2 - .4); g.stroke(); } g.restore(); }
    }
    // spots beside the road, not too near to each other: n tries, between a and b away from the road, and no further than reach. f gets x, z, a number, and how far it is from the road
    function scatter(map, n, a, b, gap, reach, f) { const id = Object.keys(M.MAPS).find(k => M.MAPS[k] === map), l = []; for (let i = 0; i < n * 4; i++) { const r = Math.sqrt((i + .5) / n / 4) * reach, t = i * 2.39996, x = Math.sin(t) * r, z = Math.cos(t) * r, d = -M.near(id, x, z).d; if (d < a || d > b || l.some(q => Math.hypot(q[0] - x, q[1] - z) < gap)) continue; l.push([x, z]); f(x, z, l.length, d); } }

    return {
      /* ---------- FAIRGROUND: a ring of sawdust under the edge of a circus tent, with the fair around it ---------- */
      fair(map) {
        const W = span(), GOLD = 0xffc94d, CREAM = 0xfff0d2, TEAL = 0x14a3a8;
        sky([[0, '#0f0d3a'], [.3, '#2c1a6e'], [.42, '#5f2a96'], [.47, '#a53a98'], [.495, '#f0688a'], [.508, '#ffb08a'], [.53, '#2b1a3a']]);
        floor(map, g => {
          for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#b77a45' : '#9a5f37'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 40, i / 24 * TAU, (i + 1.03) / 24 * TAU); g.fill(); }
          for (let i = 0; i < 1500; i++) { const a = i * 2.39996, r = Math.sqrt(i / 1500) * W; g.fillStyle = i % 3 ? '#ffdf9a26' : '#4a251a2e'; g.fillRect(Math.cos(a) * r, Math.sin(a) * r, .2 + i % 4 * .1, .12); } // sawdust
          for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; star(g, Math.cos(a) * 23.6, Math.sin(a) * 23.6, .8, i % 2 ? '#fff0d2' : '#14a3a8', 5, .45, a + Math.PI / 2); }
          for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, x = Math.cos(a) * 27, y = Math.sin(a) * 27, l = g.createRadialGradient(x, y, 0, x, y, 7); l.addColorStop(0, '#ffd98a3c'); l.addColorStop(1, '#ffd98a00'); g.fillStyle = l; g.fillRect(x - 7, y - 7, 14, 14); } // light of the lamps above
          circle(g, 22, '#14a3a8', .5); circle(g, 25.2, '#14a3a8', .5); circle(g, 21.5, '#fff0d2aa', .16); circle(g, 25.7, '#fff0d2aa', .16);
          g.fillStyle = '#14a3a8'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); circle(g, 9, '#fff0d2', .35); star(g, 0, 0, 8.6, '#ffc94d', 12, .62); star(g, 0, 0, 6.6, '#e8842f', 12, .62);
        }, [boards(), 5]);
        // around the ring: trodden grass with sandy paths
        ground(new THREE.MeshLambertMaterial({map: paint(1024, 1024, g => { g.scale(1024 / 420, 1024 / 420); g.translate(210, 210); g.fillStyle = '#3f5a48'; g.fillRect(-210, -210, 420, 420); for (let i = 0; i < 900; i++) { const a = i * 2.4, r = Math.sqrt(i / 900) * 200; g.fillStyle = ['#4a6a50', '#37503f', '#557a55'][i % 3]; g.fillRect(Math.cos(a) * r, Math.sin(a) * r, 3 + i % 5, 2 + i % 3); } circle(g, 44.5, '#85614f', 12); g.strokeStyle = '#85614f'; g.lineWidth = 9; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; g.beginPath(); g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); g.lineTo(Math.cos(a) * 160, Math.sin(a) * 160); g.stroke(); } })}));
        const bulbs = [[], []];
        // a round lamp, flat in the side of a thing. turn: where it looks
        const bulb = (x, y, z, r, turn, p) => { mesh(new THREE.CircleGeometry(r, 10), L(0xffefc0), x, y, z, p).rotation.y = turn; }, big = (r, y, p) => mesh(new THREE.IcosahedronGeometry(r, 1), L(0xfff1b0), 0, y, 0, p), neon = (r, y, c, p) => mesh(new THREE.TorusGeometry(r, .05, 4, 24).rotateX(Math.PI / 2), L(c), 0, y, 0, p);
        walls(map, {set: 'fair', paints: [0xf04a3e, TEAL], more(g, long) { const n = Math.round(long / 2) * 2; for (let k = 0; k < n; k++) bulb((k + .5 - n / 2) * long / n, 1.34, -.588, .06, Math.PI, g); }});
        // the boxes: circus stages, two equal halves each
        const stage = group(); for (const [x, z, w, d] of map.boxes) { const g = group(x, 0, z, stage); if (d > w) g.rotation.y = Math.PI / 2; for (const s of [1, -1]) { put('fair', 'stage', 0xffffff, 0, 0, 0, g).rotation.y = s > 0 ? 0 : Math.PI; for (let i = 0; i < 16; i++) bulb((i - 7.5) * .5, 1.33, s * .918, .06, s > 0 ? 0 : Math.PI, g); } }
        fuse(stage); ramps(map, 0, 0, 'fair');
        const posts = map.posts.map((p, i) => { if (!i) return merry(p); const [x, z] = p, c = i % 2 ? 0x2ee6d6 : 0xffc94d, g = round('fair', 'post', 4, i % 2 ? 0x19b9b4 : 0xf08a24, x, 0, z); neon(1.1, 1.42, c, g); big(.34, 2.3, g); fuse(g, true); return {g, x, z, t: 0, c}; });
        function merry([x, z, r]) { // the merry-go-round in the middle: kicks like a post
          const g = group(x, 0, z), base = round('fair', 'carousel', 8, 0xffffff, 0, 0, 0, g), turn = round('fair', 'roof', 8, 0xffffff, 0, 0, 0, g); neon(r + .07, .5, 0x2ee6d6, base); fuse(base, true);
          ringed(16, (a, b, at) => bulb(a * 3.045, 3.4, b * 3.045, .078, at, turn), .5); big(.25, 5.06, turn); fuse(turn, true);
          const coat = [0xfff6ee, 0x8fdcff, 0xffa9cf], horses = [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3, h = group(Math.sin(a) * r * .72, 1.5, Math.cos(a) * r * .72, turn); h.rotation.y = a; mesh(cyl(.045, .045, 2.6, 6), F(GOLD), 0, .4, 0, h); put('fair', 'horse', coat[i % 3], 0, 0, 0, h); fuse(h, true); return h; });
          return {g, x, z, t: 0, c: 0x2ee6d6, turn, horses};
        }
        // the edge of the big top: poles, a striped canvas that runs up from it, and a scalloped border with lights
        const R = W + 9, tent = group(), cloth = canvasOf(['#fff0d2', '#d8323f'], 24);
        ringed(12, (a, b, _, i) => { for (let k = 0; k < 6; k++) round('fair', 'pole', 3, 0xffffff, a * R, -.6 + k * 2.1, b * R, tent).scale.y = 1.05; mesh(ball(.55), L(0xfff1b0), a * R, 12.3, b * R, tent); mesh(new THREE.ConeGeometry(.6, 2.2, 3), F([GOLD, TEAL, 0xe8842f][i % 3]), a * R, 13.8, b * R, tent); });
        mesh(new THREE.TorusGeometry(R, .13, 5, 48).rotateX(Math.PI / 2), F(GOLD), 0, 10.75, 0, tent);
        fuse(tent);
        const canvas = new THREE.MeshBasicMaterial({map: cloth, side: THREE.DoubleSide, color: 0xffe6d0});
        mesh(new THREE.CylinderGeometry(R - 8, R, 4.6, 48, 1, true), canvas, 0, 14.2, 0);
        const hem = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = (i + 1) / 48 * TAU, p = (q, y) => hem.push(Math.sin(q) * R, y, Math.cos(q) * R), m = (a + b) / 2; p(a, 11.9); p(a, 10.7); p(b, 11.9); p(b, 11.9); p(a, 10.7); p(b, 10.7); p(a, 10.7); p(m, 9.7); p(b, 10.7); }
        const hemG = new THREE.BufferGeometry(), hc = []; hemG.setAttribute('position', new THREE.Float32BufferAttribute(hem, 3)); for (let i = 0; i < 48; i++) { const c = new THREE.Color(i % 2 ? 0xd8323f : 0xffe9cf); for (let k = 0; k < 9; k++) hc.push(c.r, c.g, c.b); } hemG.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); mesh(hemG, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide}));
        ringed(12, (a, b, at) => { for (let k = 0; k < 10; k++) { const t = k / 10, q = at + t * TAU / 12, f = Math.cos(Math.PI / 12) / Math.cos((t - .5) * TAU / 12) * R; bulbs[k % 2].push(Math.sin(q) * f, 9.4 - Math.sin(t * Math.PI) * 1.9, Math.cos(q) * f); } });
        const lamps = bulbs.map(l => points(l, {color: 0xffd98a, size: 1.7}));
        // the stalls around it, each with its own sign
        const row = group(), LIT = ['#ff5a66', '#3fe8dc', '#ffae4a', '#c08cff'];
        ['POPCORN', 'DUCKS', 'WAFFLES', 'DONUTS', 'DARTS', 'CANDY', 'LEMONADE', 'PRIZES', 'HOT DOGS', 'RING TOSS'].forEach((t, i) => {
          const a = (i + .5) / 10 * TAU, g = group(Math.sin(a) * 53.5, -.6, Math.cos(a) * 53.5, row), c = [0xe8323c, TEAL, 0xe8842f, 0x7a4fd0][i % 4]; g.rotation.y = a + Math.PI; // the front looks at the ring
          for (const k of ['stall', 'prizes', 'awning', 'sign']) put('fair', k, c, 0, 0, 0, g);
          // neon letters
          board(7.2, 1.8, paint(512, 128, q => { q.font = `700 88px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.strokeStyle = LIT[i % 4]; q.lineWidth = 13; q.strokeText(t, 256, 69, 470); q.fillStyle = '#fff6e0'; q.fillText(t, 256, 69, 470); }), 0, 8.1, 2.52, g, {transparent: true}).material.userData.glow = true;
        }); fuse(row);
        const far = group(); [[-78, 40, 0xe8323c, 1.4], [-82, -30, 0x14a3a8, 1.1], [80, -36, 0xe8842f, 1.3], [40, -84, 0x7a4fd0, 1.2], [-34, -86, 0xe8323c, 1]].forEach(([x, z, c, s]) => { const g = group(x, -.6, z, far); g.scale.setScalar(s); mesh(cyl(11, 11, 6, 12), F(CREAM), 0, 3, 0, g); mesh(cyl(11.3, 11.3, 1, 12), F(c), 0, 6, 0, g); for (let k = 0; k < 6; k++) { for (const [j, m] of [[0, CREAM], [.5, c]]) mesh(new THREE.CylinderGeometry(.4, 12.4, 9, 2, 1, true, (k + j) * TAU / 6, TAU / 12), F(m), 0, 10.9, 0, g); } mesh(ball(.9), G(0xfff1b0), 0, 15.8, 0, g); });
        for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 100 + i * 13 % 34; tree(Math.sin(a) * r, Math.cos(a) * r, 1.6 + i % 3 * .5, far, 0x2a4a52, 0x355c5a); } fuse(far);
        const roll = bigWheel(34, 30, 100, 25, [0xe8323c, GOLD, TEAL, 0xff7fb0], 0xff6fae, 0x8d6bb0);
        // a wooden coaster with a train
        const track = new THREE.CatmullRomCurve3([[-96, 8, 10], [-88, 30, 44], [-62, 9, 74], [-30, 22, 92], [-14, 7, 112], [-60, 18, 120], [-112, 32, 84], [-122, 12, 34]].map(p => new THREE.Vector3(...p)), true), wood = group(); for (const s of [.9, -.9]) { const t = mesh(new THREE.TubeGeometry(track, 150, .28, 4, true), F(0xff7fb0), 0, s > 0 ? 0 : -1, 0, wood); t.position.x = s; }
        for (let i = 0; i < 46; i++) { const p = track.getPointAt(i / 46); mesh(cyl(.3, .4, p.y + .6, 5), F(CREAM), p.x, p.y / 2 - .5, p.z, wood); } fuse(wood);
        const train = [0, 1, 2, 3].map(i => { const g = group(); mesh(box(2.4, 1.4, 3), F(i ? GOLD : 0xe8323c), 0, 1.1, 0, g); mesh(ball(.55, 6), F(0xffffff), .5, 2.3, 0, g); mesh(ball(.55, 6), F(0x7fe0ff), -.5, 2.3, 0, g); fuse(g, true); return g; }), at = new THREE.Vector3();
        // bunches of balloons that sway
        const bunch = [[46.5, 9], [-46.5, -11], [9, -47.5], [-13, 47.5]].map(([x, z], n) => { const g = group(x, 0, z); [[0, 7, 0], [1.1, 6.2, .4], [-1, 6.3, .5], [.3, 6, -1], [-.5, 7.6, -.6], [.8, 7.7, .4]].forEach(([a, b, c], i) => { mesh(ball(.85, 8), F([0xe8323c, GOLD, 0x2ee6d6, 0xff7fb0, 0x7a4fd0, 0xffffff][(i + n) % 6]), a, b, c, g).scale.y = 1.2; const s = mesh(cyl(.03, .03, b, 3), F(CREAM), a / 2, b / 2, c / 2, g); s.rotation.set(c / b, 0, -a / b); }); fuse(g, true); return g; });
        return {posts, fog: 0x6d357c, light: [0xffd9c0, 0x7a4a5a, .95, 0xffcf9a, .55], tick(S, dt, now) {
          roll(now); const m = posts[0]; m.turn.rotation.y = now * .7; m.horses.forEach((h, i) => h.position.y = 1.5 + Math.sin(now * 2.2 + i * 2.1) * .22);
          lamps.forEach((l, i) => l.material.opacity = now * 1.6 % 1 < .5 === !i ? 1 : .35); bunch.forEach((g, i) => { g.rotation.z = Math.sin(now * .9 + i) * .06; g.rotation.x = Math.cos(now * .7 + i * 2) * .05; });
          train.forEach((g, i) => { const t = (now * .035 - i * .0085 + 9) % 1; track.getPointAt(t, g.position); track.getPointAt((t + .004) % 1, at); g.lookAt(at); });
        }};
      },

      /* ---------- ICE RINK: a full arena on match night ---------- */
      ice(map) {
        const W = span(), NAVY = 0x14305c, BLUE = 0x1f6fe0, RED = 0xe02a4c;
        sky([[0, '#050a18'], [.3, '#0c1a36'], [.5, '#1b3a66'], [.53, '#0a1a30']]);
        const deck = floor(map, g => {
          const l = g.createRadialGradient(0, 0, 4, 0, 0, 40); l.addColorStop(0, '#9ccbe6'); l.addColorStop(.6, '#7db4d8'); l.addColorStop(1, '#659fc8'); g.fillStyle = l; g.fillRect(-W, -W, W * 2, W * 2);
          for (let i = 0; i < 10; i++) { g.fillStyle = '#ffffff12'; g.fillRect(-W, -23 + i * 4.6, W * 2, 2.3); } // the lanes of the ice machine
          for (let i = 0; i < 420; i++) { const x = (Math.random() - .5) * 73, y = (Math.random() - .5) * 45, a = Math.random() * 6.3, l = 1 + Math.random() * 5; g.strokeStyle = i % 3 ? '#ffffff55' : '#3f7fae40'; g.lineWidth = .06 + Math.random() * .1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .5) * l * 2, y + Math.sin(a + .5) * l * 2); g.stroke(); }
          for (const [x] of map.boxes) { g.fillStyle = '#4aa3e8'; g.beginPath(); g.arc(x, 0, 6, 0, 7); g.fill(); g.save(); g.translate(x, 0); circle(g, 6, '#d61f3f', .25); g.restore(); }
          g.fillStyle = '#d61f3f'; g.fillRect(-.3, -W, .6, W * 2); g.fillStyle = '#ffffff99'; for (let i = -12; i < 12; i++) g.fillRect(-.12, i * 2 + .5, .24, 1); g.fillStyle = '#d61f3f'; for (const [x, , w] of map.boxes) g.fillRect(x - Math.sign(x) * w / 2 - .12, -W, .24, W * 2); g.fillStyle = '#1d55cf'; for (const s of [1, -1]) g.fillRect(s * 10 - .4, -W, .8, W * 2);
          g.fillStyle = '#1d55cf'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); circle(g, 6, '#ffffff', .3); star(g, 0, 0, 5.4, '#ffffff', 6, .5); star(g, 0, 0, 4.3, '#d61f3f', 6, .5);
          for (const x of [1, -1]) for (const y of [1, -1]) { g.save(); g.translate(x * 20.5, y * 10); circle(g, 4, '#d61f3f', .25); g.fillStyle = '#d61f3f'; g.beginPath(); g.arc(0, 0, .5, 0, 7); g.fill(); for (const a of [1, -1]) for (const b of [1, -1]) { g.fillRect(a * 1 - (a < 0 ? 1.2 : 0), b * .7 - .08, 1.2, .16); g.fillRect(a * 1 - .08, b * .7 - (b < 0 ? .8 : 0), .16, .8); } g.restore(); }
          for (const q of map.zones) if (q.on === 'dry') { const [x, y, w, d] = q.rect; g.fillStyle = '#ffc62e'; g.fillRect(x - w / 2, y - d / 2, w, d); g.fillStyle = '#20243a'; g.fillRect(x - w / 2 + .3, y - d / 2 + .3, w - .6, d - .6); g.fillStyle = '#343a58'; for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) if ((i + j) % 2) g.fillRect(x - 2.1 + i * .39, y - 2.1 + j * .39, .3, .3); }
        }, [paint(1024, 1024, g => { // ice from close: clouds, and thin lines of skates. It repeats, so what leaves one side comes back on the other
          g.fillStyle = '#9f9f9f'; g.fillRect(0, 0, 1024, 1024); const all = f => { for (const x of [-1024, 0, 1024]) for (const y of [-1024, 0, 1024]) { g.save(); g.translate(x, y); f(); g.restore(); } };
          for (let i = 0; i < 26; i++) { const x = i * 397 % 1024, y = i * 631 % 1024, q = 90 + i * 53 % 130, c = i % 2 ? '#ffffff' : '#6a7480'; all(() => { const l = g.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, c + '1c'); l.addColorStop(1, c + '00'); g.fillStyle = l; g.fillRect(x - q, y - q, q * 2, q * 2); }); }
          for (let i = 0; i < 150; i++) { const x = i * 619 % 1024, y = i * 283 % 1024, a = i * 2.4, l = 40 + i * 37 % 190, b = a + (i % 5 - 2) * .22; all(() => { for (const [c, o] of [['#4a5a6a', 1.3], ['#ffffff', 0]]) { g.strokeStyle = c + (i % 3 ? '3c' : '70'); g.lineWidth = 1 + i % 3 * .5; g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(x + Math.cos(a) * l * .5, y + o + Math.sin(a) * l * .5, x + Math.cos(a) * l * .5 + Math.cos(b) * l * .5, y + o + Math.sin(a) * l * .5 + Math.sin(b) * l * .5); g.stroke(); } }); }
        }), 9]), dull = deck.material.onBeforeCompile;
        // the ice shines: the round lamps of the roof in it (the same spots as in LAMPS), and lighter far away
        deck.material.onBeforeCompile = s => { dull(s); s.fragmentShader = s.fragmentShader.replace('uniform sampler2D tile;', 'uniform sampler2D tile; uniform float tileWide;').replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 at = vec3(vTile.x * tileWide, 0., vTile.y * tileWide), e = normalize(at - cameraPosition), r = vec3(e.x, -e.y, e.z); float k = pow(1. - clamp(r.y, 0., 1.), 3.), rough = texture2D(tile, vTile).g - .62, ice = smoothstep(.0, .25, diffuseColor.b - diffuseColor.r + .12);
            vec2 p = at.xz + r.xz / max(r.y, .04) * 17.8 + rough * 9., q = vec2(p.x - 13. * clamp(floor(p.x / 13. + .5), -2., 2.), abs(abs(p.y) - 18.) - 9.); float d = length(q);
            diffuseColor.rgb += (vec3(.85, .95, 1.) * (smoothstep(1.9, 1., d) * .42 + exp(-d * d * .07) * .15) * (.5 + .5 * k) + vec3(.05, .09, .14) * k) * ice; }`); };
        ground(F(0x0e2444));
        // white boards with a yellow foot, framed ads, and glass on top with a streak of light in it
        const glass = new THREE.MeshBasicMaterial({color: 0xd6efff, transparent: true, side: THREE.DoubleSide, depthWrite: false, map: paint(256, 128, g => { g.fillStyle = '#ffffff1c'; g.fillRect(0, 0, 256, 128); for (const [x, w, c] of [[40, 46, '30'], [104, 12, '40'], [180, 26, '28']]) { g.fillStyle = '#ffffff' + c; g.beginPath(); g.moveTo(x + 50, 0); g.lineTo(x + 50 + w, 0); g.lineTo(x + w, 128); g.lineTo(x, 128); g.fill(); } g.fillStyle = '#ffffff70'; g.fillRect(0, 0, 256, 5); })}); glass.map.wrapS = THREE.RepeatWrapping;
        const pane = (w, h) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u.getX(i) * w / 4); return q; }, ads = [['RAM COLA', '#e02a4c', '#fff'], ['BUMP TIRES', '#ffc62e', '#20243a'], ['SPIN CITY', '#1f6fe0', '#fff'], ['CART CARE', '#14a37a', '#fff'], ['NO BRAKES', '#20243a', '#ffc62e'], ['BIG BONK', '#7a4fd0', '#fff']].map(([t, a, b]) => glow(0xe2e8f2, {map: paint(512, 110, g => { lay(g, 512, 110, a, t, 78, b); const l = g.createLinearGradient(0, 0, 0, 110); l.addColorStop(0, '#ffffff38'); l.addColorStop(.5, '#ffffff00'); l.addColorStop(1, '#00000030'); g.fillStyle = l; g.fillRect(0, 0, 512, 110); })}));
        walls(map, {set: 'ice', paints: [0xf4f8ff], more(g, long, i) {
          mesh(pane(long, 1.9), glass, 0, 2.46, 0, g); mesh(box(long, .09, .13), F(0xc4d2e6), 0, 3.44, 0, g); for (let k = 0, n = Math.max(1, Math.round(long / 4.5)); k < n; k++) put('ice', 'stake', 0xffffff, (k / n - .5) * long, 0, 0, g);
          const ad = (x, k) => { const q = group(x, 0, 0, g); q.rotation.y = Math.PI; put('ice', 'ad', 0xffffff, 0, 0, 0, q); mesh(new THREE.PlaneGeometry(3.74, .78), ads[k % 6], 0, .76, .612, q); };
          if (long > 9) for (let k = 0, n = Math.floor(long / 5); k < n; k++) ad((k + .5 - n / 2) * long / n, k + i); else if (i % 2 && long > 4.1) ad(0, i);
        }});
        const posts = map.posts.map(([x, z]) => { const g = round('ice', 'post', 4, 0x1fb4e8, x, 0, z), lit = (r, y, c) => mesh(new THREE.TorusGeometry(r, .05, 4, 24).rotateX(Math.PI / 2), L(c), 0, y, 0, g); lit(1.1, 1.42, 0x22d8ff); mesh(new THREE.IcosahedronGeometry(.34, 1), L(0xfff1b0), 0, 2.3, 0, g); fuse(g, true); return {g, x, z, t: 0, c: 0x22d8ff}; }), soft = group(), pile = group(0, 0, 0, soft);
        // snow in the corners, and the dry mats: both go away under the rule "All ice"
        map.zones.forEach((q, i) => { if (q.on === 'snow') put('ice', 'snow', 0xffffff, q.disc[0], 0, q.disc[1], pile).rotation.y = i * 1.9; else put('ice', 'mat', 0xffffff, q.rect[0], .004, q.rect[1], pile); });
        fuse(pile, true);
        // the goals
        const net = new THREE.MeshBasicMaterial({map: paint(64, 64, g => { g.strokeStyle = '#ffffffdd'; g.lineWidth = 3; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }), transparent: true, side: THREE.DoubleSide, depthWrite: false}); net.map.wrapS = net.map.wrapT = THREE.RepeatWrapping;
        const sheet = (w, h) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 1.2, u.getY(i) * h / 1.2); return q; }, goal = group();
        for (const [x, z, w, d] of map.boxes) { const g = group(x, 0, z, goal); g.rotation.y = -Math.sign(x) * Math.PI / 2; put('ice', 'goal', 0xffffff, 0, 0, 0, g); // it opens to the middle of the rink
          const side = new THREE.BufferGeometry(), k = 1 / 1.2; side.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, -1, 0, 1.5, -1, 0, 0, 1, 0, 1.5, -1, 0, 2.3, 1], 3)); side.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w * k, 0, w * k, 1.5 * k, 0, 0, w * k, 1.5 * k, 0, 2.3 * k], 2)); side.computeVertexNormals();
          for (const s of [1, -1]) mesh(side, net, s * d / 2, 0, 0, g); mesh(sheet(d, 1.5), net, 0, .75, -w / 2, g); const top = mesh(sheet(d, Math.hypot(w, .8)).rotateX(UP), net, 0, 1.9, 0, g); top.rotation.x = -Math.atan2(.8, w); }
        fuse(goal);
        // the stands go all the way around, with a light band that runs along the front, and seats in the colors of both teams
        const P = [], stand = group(), band = paint(1024, 64, g => { g.fillStyle = '#071028'; g.fillRect(0, 0, 1024, 64); g.font = `700 46px ${FONT}`; g.textBaseline = 'middle'; [['RAM RAM RAM', '#ffc62e', 20], ['★', '#ff2f48', 356], ['MAKE SOME NOISE', '#22d8ff', 420], ['★', '#ff2f48', 900]].forEach(([t, c, x]) => { g.fillStyle = c; g.fillText(t, x, 35); }); }); band.wrapS = THREE.RepeatWrapping; const bandM = glow(0xffffff, {map: band});
        let run = 0; map.sides.forEach((s, i) => {
          const home = s.x + s.ux * s.len / 2 < 0;
          { const {g, long} = outside(map, i, 5.4, stand), q = new THREE.PlaneGeometry(long, 1.5), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (u.getX(k) * long + run) / 24); run += long; mesh(q, bandM, 0, 1.5, 0, g).rotation.y = Math.PI; const m = Math.max(1, Math.round(long / 4)); for (let k = 0; k < m; k++) { const o = put('ice', 'ledge', 0xffffff, (k + .5 - m / 2) * long / m, 0, .29, g); o.rotation.y = Math.PI; o.scale.x = long / m / 4; } mesh(box(long, .07, .07), L(0x22d8ff), 0, 2.34, -.04, g); }
          for (let r = 0; r < 6; r++) { const {g, long} = outside(map, i, 8 + r * 2.7, stand), a = g.rotation.y, y = 1.2 + r * 1.75, n = Math.max(1, Math.round(long / 3.5)), wide = long / n; for (let j = 0; j < n; j++) { // pieces of two seats
            const x = (j + .5 - n / 2) * wide, way = n > 4 && j % 5 === 2, o = put('ice', way ? 'stairs' : 'seats', home ? 0x8e1a36 : 0x1a4596, x, y, 0, g); o.rotation.y = Math.PI; o.scale.x = wide / 3.5; if (way) continue;
            for (const q of [-.25, .25]) if (Math.random() < .84) { const u = x + q * wide; P.push([g.position.x + u * Math.cos(a), y + .4, g.position.z - u * Math.sin(a), j * 1.4 + q * 2.8 + r + i, a + Math.PI, home]); }
          } }
        });
        fuse(stand);
        // the people: three out of four sit, the others hold up a scarf
        const K = new THREE.Color(), O = new THREE.Object3D(), crowd = [[], []]; P.forEach((p, i) => crowd[i * 7 % 4 ? 0 : 1].push(p));
        const fans = crowd.map((l, k) => { const q = put('ice', k ? 'fanb' : 'fan'), o = new THREE.InstancedMesh(q.geometry, q.material, l.length); o.frustumCulled = false; q.parent.remove(q); land(o); l.forEach((p, i) => o.setColorAt(i, K.set((p[5] ? [0xc41f3e, 0xe0563a, 0x7a1836, 0xe0a020] : [0x1c5fc8, 0x2a9ad8, 0x24337e, 0x1ea58a])[i * 7 % 4]).convertSRGBToLinear())); return o; });
        const cheer = now => crowd.forEach((l, k) => { l.forEach((p, i) => { const wave = Math.max(0, Math.sin(now * 1.1 - Math.atan2(p[0], p[2]) * 2) - .8) * 4, up = Math.max(0, Math.sin(now * 2.4 + p[3])) * .22 + wave; O.position.set(p[0], p[1] + up, p[2]); O.rotation.y = p[4]; O.updateMatrix(); fans[k].setMatrixAt(i, O.matrix); }); fans[k].instanceMatrix.needsUpdate = true; }); cheer(0);
        // under the roof: steel, round lamps, cloth flags, and a cube with screens over the middle
        const roof = group(), steel = F(0x51709c); for (const z of [-27, -9, 9, 27]) { for (const y of [19, 21]) mesh(cyl(.2, .2, 118, 6).rotateZ(Math.PI / 2), steel, 0, y, z, roof); for (let i = -13; i < 13; i++) { const q = mesh(new THREE.CylinderGeometry(.11, .11, 4.6, 4, 1, true), steel, i * 4.5 + 2.2, 20, z, roof); q.rotation.z = i % 2 ? .9 : -.9; } for (let i = -2; i <= 2; i++) { round('ice', 'lamp', 4, 0xffffff, i * 13, 17.8, z, roof); mesh(new THREE.CircleGeometry(.98, 14).rotateX(Math.PI / 2), L(0xffffff), i * 13, 17.84, z, roof); } }
        for (const s of [1, -1]) mesh(cyl(.12, .12, 6, 5), steel, s * 2.5, 18.5, 0, roof);
        const flags = [['#e02a4c', '#fff4ea'], ['#1f6fe0', '#f0f8ff'], ['#ffc62e', '#20243a']].map(([a, b], k) => new THREE.MeshBasicMaterial({side: THREE.DoubleSide, transparent: true, alphaTest: .5, map: paint(256, 352, g => { // a round end, a border, a star, and folds
          g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 270); g.lineTo(128, 350); g.lineTo(0, 270); g.clip(); g.fillStyle = a; g.fillRect(0, 0, 256, 352); g.strokeStyle = b; g.lineWidth = 9; g.beginPath(); g.moveTo(16, 24); g.lineTo(240, 24); g.lineTo(240, 260); g.lineTo(128, 330); g.lineTo(16, 260); g.closePath(); g.stroke(); g.fillStyle = b; g.font = `700 50px ${FONT}`; g.textAlign = 'center'; g.fillText(['HOME', 'AWAY', 'CUP'][k], 128, 88, 200); star(g, 128, 190, 74, b, k > 1 ? 6 : 5, .46); star(g, 128, 190, 40, a, k > 1 ? 6 : 5, .46);
          for (let i = 0; i < 5; i++) { const x = i * 51, l = g.createLinearGradient(x, 0, x + 51, 0); l.addColorStop(0, '#00002a4a'); l.addColorStop(.45, '#ffffff2c'); l.addColorStop(1, '#00002a4a'); g.fillStyle = l; g.fillRect(x, 0, 51, 352); } const l = g.createLinearGradient(0, 0, 0, 352); l.addColorStop(0, '#00002a00'); l.addColorStop(1, '#00002a50'); g.fillStyle = l; g.fillRect(0, 0, 256, 352); })}));
        for (let i = 0; i < 12; i++) { const x = (i % 6 - 2.5) * 11, s = i < 6 ? 1 : -1; mesh(new THREE.PlaneGeometry(4, 5.5), flags[i % 3], x, 15.5, s * 29.5, roof).rotation.y = s > 0 ? Math.PI : 0; mesh(cyl(.1, .1, 4.5, 6).rotateZ(Math.PI / 2), F(0xd6e2f2), x, 18.25, s * 29.5, roof); } fuse(roof);
        const cube = round('ice', 'cube', 4, 0xffffff, 0, 13.4, 0), face = paint(1024, 576, g => { g.scale(2, 2); const l = g.createLinearGradient(0, 0, 0, 288); l.addColorStop(0, '#0d2150'); l.addColorStop(1, '#050b20'); g.fillStyle = l; g.fillRect(0, 0, 512, 288); g.fillStyle = '#e02a4c'; g.fillRect(24, 122, 212, 142); g.fillStyle = '#1f6fe0'; g.fillRect(276, 122, 212, 142); g.textAlign = 'center'; g.font = `700 78px ${FONT}`; g.fillStyle = '#ffc62e'; g.fillText('ICE RINK', 256, 92, 460); g.font = `700 30px ${FONT}`; g.fillStyle = '#ffffff'; g.fillText('HOME', 130, 154); g.fillText('AWAY', 382, 154); g.font = `700 104px ${FONT}`; g.fillText('3', 130, 248); g.fillText('3', 382, 248); g.fillStyle = '#ffc62e'; g.fillRect(250, 168, 13, 13); g.fillRect(250, 212, 13, 13); g.fillStyle = '#00000030'; for (let y = 0; y < 288; y += 4) g.fillRect(0, y, 512, 1.2); });
        for (let i = 0; i < 4; i++) { const q = group(0, 0, 0, cube); q.rotation.y = i * Math.PI / 2; board(7.9, 4.5, face, 0, 0, 4.255, q); } mesh(new THREE.TorusGeometry(6.1, .09, 5, 40).rotateX(Math.PI / 2), L(0xff2f48), 0, -2.5, 0, cube); mesh(new THREE.TorusGeometry(6.1, .09, 5, 40).rotateX(Math.PI / 2), L(0x22d8ff), 0, 2.5, 0, cube); fuse(cube, true);
        // cold mist low over the ice, and flashes from the crowd
        const mist = Array.from({length: 14}, (_, i) => ({o: mesh(new THREE.PlaneGeometry(16, 9).rotateX(UP), glow(0xe8f6ff, {map: disc, transparent: true, depthWrite: false, opacity: .13}), 0, .3, 0), a: i * 1.7, z: (i * 7 % 13 - 6) * 2.9})), flash = points(P.slice(0, 1).flatMap(p => p.slice(0, 3)), {color: 0xffffff, size: 5});
        // the ice machine, and the fresh ice behind it
        const car = group(), body = group(0, 0, 0, car), m = map.machine; for (const k of ['machine', 'driver']) put('ice', k, 0xffffff, 0, k === 'driver' ? 1.66 : 0, k === 'driver' ? -1.5 : 0, body);
        for (const x of [1, -1]) { for (const z of [1.5, -1.3]) { const o = put('ice', 'wheel', 0xffffff, x * 1.46, .6, z, body); o.rotation.y = x > 0 ? 0 : Math.PI; } mesh(new THREE.CircleGeometry(.17, 12), L(0xfff1b0), x * 1.08, 1.16, m.long / 2 + .035, body); } fuse(body, true); const lamp = mesh(ball(.2, 10), Object.assign(glow(0xff8a1e), {userData: {glow: true}}), 0, 2.94, 1.4, car);
        const trail = []; for (let i = 0; i < 10; i++) trail.push(under(mesh(new THREE.PlaneGeometry(m.wide, m.speed * m.fresh / 10 + .05).rotateX(UP), glow(0xffffff, {transparent: true, depthWrite: false, opacity: .5 * (1 - i / 10)}), 0, .025, 0)));
        return {posts, soft, fog: 0x14305c, light: [0xf0f8ff, 0x5f86b4, 1, 0xffffff, .5], line: [0xffffff, .7], tick(S, dt, now) {
          const p = M.machine('ice', S.t); car.position.set(p.x, 0, p.z); car.rotation.y = Math.atan2(p.dx, p.dz); lamp.visible = now * 2 % 1 < .5;
          trail.forEach((q, i) => { const b = (i + .5) * m.fresh / 10, o = M.machine('ice', S.t - b); q.visible = S.t > b; q.position.x = o.x; q.position.z = o.z; q.rotation.y = Math.atan2(o.dx, o.dz); });
          cheer(now); band.offset.x = now * .06 % 1; cube.rotation.y = now * .12;
          mist.forEach(q => { const t = (now * .012 + q.a) % 1; q.o.position.x = (t - .5) * 71; q.o.position.z = q.z + Math.sin(now * .2 + q.a) * 2; q.o.material.opacity = .15 * Math.sin(t * Math.PI); });
          const f = now * 1.5 | 0, w = P[f * 7919 % P.length]; flash.position.set(w[0] - P[0][0], w[1] - P[0][1], w[2] - P[0][2]); flash.visible = now * 1.5 % 1 < .15;
        }};
      },

      /* ---------- CAR WASH: four wash tunnels around a yard, on a bright day ---------- */
      wash(map) {
        const W = span(), WHITE = 0xf6fbff, BLUE = 0x1277e0, AQUA = 0x20c4e8, STEEL = 0xa9bccd, YELLOW = 0xffc928, BAY = [['SOAP', 0xff5fb4, '#ff5fb4'], ['RINSE', 0x2aa8ff, '#2aa8ff'], ['WAX', 0xffc928, '#ffc928'], ['DRY', 0x35d07f, '#35d07f']];
        const bay = (k, p) => { const g = group(0, 0, 0, p); g.rotation.y = k * Math.PI / 2; return g; }; // z runs out of the bay, x across
        sky([[0, '#0f62c4'], [.3, '#3d9ce8'], [.46, '#a5dbf7'], [.5, '#e4f6ff'], [.53, '#6f8aa0']]);
        floor(map, g => {
          // glazed tiles, dark in the middle and light in the bays. The joints are in washTiles()
          for (let i = -34; i < 34; i++) for (let j = -34; j < 34; j++) { g.fillStyle = ['#566f8b', '#5f7996', '#506883', '#5a7490'][Math.abs(i * 7 + j * 3 + (i * j % 5)) % 4]; g.fillRect(i, j, 1.02, 1.02); }
          for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 5 + Math.sqrt(i / 26) * 11, x = Math.cos(a) * r, y = Math.sin(a) * r, l = g.createRadialGradient(x, y, 0, x, y, 2.2); l.addColorStop(0, '#d4f1ff55'); l.addColorStop(.6, '#a8dcf52e'); l.addColorStop(1, '#a8dcf500'); g.fillStyle = l; g.beginPath(); g.ellipse(x, y, 1.1 + i % 4 * .4, .7 + i % 3 * .3, a, 0, 7); g.fill(); } // puddles
          for (let k = 0; k < 4; k++) {
            g.save(); g.rotate(-k * Math.PI / 2); // the same bay as in bay(k)
            for (let i = -13; i < 13; i++) for (let j = 17; j < 34; j++) { g.fillStyle = (i + j) % 2 ? '#dcecf6' : '#b4d1e3'; g.fillRect(i, j, 1.02, 1.02); }
            const l = g.createLinearGradient(0, 34, 0, 17); l.addColorStop(0, BAY[k][2] + 'a0'); l.addColorStop(.55, BAY[k][2] + '40'); l.addColorStop(1, BAY[k][2] + '00'); g.fillStyle = l; g.fillRect(-13, 17, 26, 17); // the color of the bay shines in the wet tiles
            g.fillStyle = '#16233a'; g.fillRect(-13, 16.1, 26, .95); for (let i = 0; i < 52; i++) { const q = g.createLinearGradient(-13 + i * .5, 0, -12.7 + i * .5, 0); q.addColorStop(0, '#8fa3b8'); q.addColorStop(.35, '#f4fafe'); q.addColorStop(1, '#7488a0'); g.fillStyle = q; g.fillRect(-12.93 + i * .5, 16.24, .3, .67); } g.fillStyle = '#dfeaf4'; g.fillRect(-13, 16.08, 26, .08); g.fillRect(-13, 16.98, 26, .08); // the drain
            for (const s of [1, -1]) { g.fillStyle = BAY[k][2]; g.fillRect(s * 11 - .5, 17.1, 1, 17); g.fillStyle = '#ffffffb0'; g.fillRect(s * 11 - .62, 17.1, .12, 17); g.fillRect(s * 11 + .5, 17.1, .12, 17); g.fillStyle = '#c98f10'; g.fillRect(s * 2.6 - .34, 11, .68, 23); g.fillStyle = '#ffc928'; g.fillRect(s * 2.6 - .28, 11, .5, 23); g.fillStyle = '#fff0b0'; g.fillRect(s * 2.6 - .16, 11, .1, 23); } // guide rails for the wheels
            g.save(); g.translate(0, 14); g.rotate(Math.PI); g.font = `700 2.1px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a2b4560'; g.fillText(BAY[k][0], .08, .1); g.fillStyle = '#ffffff'; g.fillText(BAY[k][0], 0, 0); g.restore();
            g.restore();
          }
          // a big drop of water in the middle, in soap
          for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; suds(g, Math.cos(a) * 3.6, Math.sin(a) * 3.6, .75 + i % 3 * .18); } g.fillStyle = '#1277e0'; g.beginPath(); g.arc(0, 0, 3.6, 0, 7); g.fill(); circle(g, 3.25, '#5cc4ff', .14);
          const l = g.createLinearGradient(0, -2.7, 0, 2.7); l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#a9e4ff'); g.fillStyle = l; g.beginPath(); g.moveTo(0, -2.7); g.bezierCurveTo(.5, -1.4, 1.8, -.4, 1.8, .9); g.arc(0, .9, 1.8, 0, Math.PI); g.bezierCurveTo(-1.8, -.4, -.5, -1.4, 0, -2.7); g.fill(); g.strokeStyle = '#20c4e8'; g.lineWidth = .35; g.beginPath(); g.arc(0, .9, 1.1, .3, 1.7); g.stroke();
        }, [washTiles(), 4]);
        // the street: asphalt with parking lines, a road and grass
        ground(new THREE.MeshLambertMaterial({map: paint(1024, 1024, g => {
          g.scale(1024 / 420, 1024 / 420); g.translate(210, 210); g.fillStyle = '#6fbf73'; g.fillRect(-210, -210, 420, 420); g.fillStyle = '#c9d3dc'; g.fillRect(-64, -64, 128, 128); g.fillStyle = '#6b7a8c'; g.fillRect(-62, -62, 124, 124);
          for (const s of [1, -1]) { g.fillStyle = '#566373'; g.fillRect(-210, s * 78 - 9, 420, 18); g.fillRect(s * 78 - 9, -210, 18, 420); g.fillStyle = '#ffffff'; for (let i = -26; i < 26; i++) { g.fillRect(i * 8, s * 78 - .4, 4, .8); g.fillRect(s * 78 - .4, i * 8, .8, 4); } }
          g.fillStyle = '#ffffffcc'; for (const s of [1, -1]) for (let i = 0; i < 5; i++) { g.fillRect(s * (26 + i * 6), -s * 44, .5, -s * 11); g.fillRect(-s * 44, s * (26 + i * 6), -s * 11, .5); }
          // a soft shadow under everything that stands between the bays: [corner, x, z, wide, deep]
          for (const [k, x, z, w, d] of [...[0, 1, 2, 3].flatMap(k => [[k, 0, 27, 9, 5], [k, -10, 42, 4, 4], [k, 11, 45, 5, 5]]), [0, 0, 40, 6.6, 6.6], [1, -6, 37, 2.6, 2.6], [1, 0, 37, 2.6, 2.6], [1, 6, 37, 2.6, 2.6], [2, 0, 38, 5.6, 5.6], [2, 7.4, 38, 6, 4], [2, -6.5, 38, 3.4, 3.4], [3, -4, 35, 3.2, 6.6], [3, 4, 38, 3.2, 6.6], [3, -4, 45, 3.2, 6.6], [3, 4, 48, 3.2, 6.6]]) { g.save(); g.rotate(-k * Math.PI / 2 - Math.PI / 4); g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = '#1420342c'; for (const q of [2.4, 1.5, .7]) { g.lineWidth = q; g.beginPath(); if (w === d && w < 6) g.arc(x, z + 1.5, w / 2, 0, 7); else g.rect(x - w / 2, z + 1.5 - d / 2, w, d); g.fill(); g.stroke(); } g.restore(); }
        })}));
        // the walls: each bay has its own color, the corners are blue
        const set = (name, c, x, y, z, p) => put('wash', name, c, x, y, z, p), none = 0xffffff, lit = c => Object.assign(glow(c), {userData: {glow: true}});
        walls(map, {set: 'wash', paints: map.sides.map(s => { const x = s.x + s.ux * s.len / 2, z = s.z + s.uz * s.len / 2; return Math.abs(Math.abs(x) - Math.abs(z)) < 4 ? AQUA : BAY[Math.abs(x) > Math.abs(z) ? x > 0 ? 1 : 3 : z > 0 ? 0 : 2][1]; })});

        // wet floor: soapy water with a thick edge of foam
        const net = waterNet(), soft = group(), wet = map.zones.map(({rect: [x, z, w, d, r]}, n) => {
          const k = 48, pad = 1, t = paint((w + pad * 2) * k, (d + pad * 2) * k, g => {
            g.scale(k, k); g.translate(pad, pad); const path = () => { g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, d, r); g.arcTo(w, d, 0, d, r); g.arcTo(0, d, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath(); };
            path(); const deep = g.createRadialGradient(w / 2, d / 2, 1, w / 2, d / 2, w * .62); deep.addColorStop(0, '#0a63c4f0'); deep.addColorStop(.6, '#1186dcec'); deep.addColorStop(1, '#3fbdf0e0'); g.fillStyle = deep; g.fill(); g.save(); g.clip(); g.lineJoin = 'round';
            // light on the water: a net of soft cells
            for (let x = 0; x < w; x += 6) for (let y = 0; y < d; y += 6) { g.globalAlpha = .34; g.drawImage(net, x + .12, y + .14, 6, 6); g.globalAlpha = .85; g.drawImage(net, x, y, 6, 6); } g.globalAlpha = 1;
            for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * (w + d), l = g.createLinearGradient(a - d, 0, a - d + 1.6, 1); l.addColorStop(0, '#fff0'); l.addColorStop(.5, '#ffffff46'); l.addColorStop(1, '#fff0'); g.fillStyle = l; g.beginPath(); g.moveTo(a - d, d); g.lineTo(a - d + 1.6, d); g.lineTo(a + 1.6, 0); g.lineTo(a, 0); g.fill(); }
            g.restore(); path(); g.strokeStyle = '#eafaff'; g.lineWidth = .3; g.stroke();
            const L = 2 * (w + d); for (let i = 0; i < 88; i++) { let s = i / 88 * L, q; q = s < w ? [s, 0] : (s -= w) < d ? [w, s] : (s -= d) < w ? [w - s, d] : [0, d - s + w]; suds(g, Math.max(.25, Math.min(w - .25, q[0])), Math.max(.25, Math.min(d - .25, q[1])), .24 + (i * 7 + n) % 5 * .1); }
            for (let i = 0; i < 9; i++) { const a = 1.6 + i * 4.7 % (w - 3), b = 1.5 + i * 2.9 % (d - 3); for (let j = 0; j < 5; j++) suds(g, a + j * .36, b + j % 2 * .34, .2 + (i + j) % 3 * .11); }
          });
          return {o: under(mesh(new THREE.PlaneGeometry(w + pad * 2, d + pad * 2).rotateX(UP), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false}), x, .02, z, soft)), w, d};
        });

        // the brushes in the yard: they throw you the way they turn
        const posts = map.posts.map(([x, z, r, way], i) => {
          const c = i % 3 ? 0xff4fae : 0x1f86ff, g = group(x, 0, z), s = round('wash', 'brush', 4, c, 0, .5, 0, g), hold = group(0, 0, 0, g); fuse(s, true);
          round('wash', 'foot', 4, none, 0, 0, 0, hold); round('wash', 'motor', 4, none, 0, 0, 0, hold); mesh(new THREE.IcosahedronGeometry(.3, 1), L(way > 0 ? 0x35ff9a : 0xff8a1e), 0, 5.32, 0, hold); fuse(hold, true); return {g, s, x, z, t: 0, way, c};
        });
        // a roller in a tunnel: n pieces of 3.7 on top of each other, the middle on 0, 0
        const roller = (n, cols, wide, long, p) => { const g = group(0, 0, 0, p); for (let i = 0; i < n; i++) round('wash', 'roller', 4, cols[i % cols.length], 0, (i - n / 2) * long, 0, g).scale.set(wide / 2, long / 3.7, wide / 2); fuse(g, true); return g; };
        // a row of beams along x
        const beam = (c, wide, x, y, z, p) => { const n = Math.max(1, Math.round(wide / 4.8)), g = group(x, y, z, p); for (let i = 0; i < n; i++) set('beam', c, (i + .5 - n / 2) * wide / n, 0, 0, g).scale.x = wide / n / 4.8; return g; };
        const leg = (x, z, p, sy = 1, s = 1, y = 0) => { const g = round('wash', 'leg', 3, none, x, y, z, p); g.scale.set(s, sy, s); return g; };
        const neon = (wide, x, y, z, c, p) => mesh(cyl(.07, .07, wide, 6).rotateZ(Math.PI / 2), L(c), x, y, z, p);

        // over each bay: a foam arch, and strips of cloth that swing. Behind the red wall: the tunnel
        const still = group(), spin = [], strips = [], glass = new THREE.MeshBasicMaterial({color: 0xaeeaff, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false});
        const lights = [], wetTile = new THREE.MeshLambertMaterial({map: paint(512, 512, g => {
          g.scale(2, 2); g.fillStyle = '#7897aa'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 28; i++) for (let j = 0; j < 24; j++) { g.fillStyle = (i + j) % 2 ? '#b4cfdd' : '#8db3c8'; g.fillRect(i * 256 / 28, j * 256 / 24, 256 / 28 - .5, 256 / 24 - .5); }
          for (let i = 0; i < 20; i++) { const x = i * 71 % 256, y = i * 113 % 256, r = 12 + i % 5 * 5, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, '#f2fbff70'); l.addColorStop(.7, '#e2f5ff34'); l.addColorStop(1, '#e2f5ff00'); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); }
          g.fillStyle = g.strokeStyle = '#14203430'; g.lineJoin = 'round'; for (const q of [16, 10, 5]) { g.lineWidth = q; g.beginPath(); g.rect(114, 129, 28, 68); g.fill(); g.stroke(); for (const t of [1, -1]) for (const [x, y] of [[100, 111], [97, 184]]) { g.beginPath(); g.arc(128 + t * x, y, 11, 0, 7); g.fill(); g.stroke(); } } // shadows of the car and the rollers
        })});
        for (let k = 0; k < 4; k++) {
          const [name, col, css] = BAY[k], g = bay(k, still), live = bay(k), D0 = 35.2, D1 = 60, HX = 14.3;
          // two arches over the bay: one on legs outside the walls, one that hangs from the tunnel
          for (const s of [1, -1]) { leg(s * HX, 18.5, g); set('joint', none, s * HX, 9.8, 18.5, g); set('joint', none, s * (HX - 1), 9, 28.5, g); beam(col, 6.2, s * (HX - 1), 9, 32.1, g).rotation.y = Math.PI / 2; }
          beam(0x1f86ff, HX * 2 - 1, 0, 9.8, 18.5, g); beam(col, HX * 2 - 3, 0, 9, 28.5, g); neon(HX * 2 - 1.2, 0, 10.24, 18.5, col, g); neon(HX * 2 - 3.2, 0, 9.44, 28.5, 0xffffff, g);
          for (let i = -4; i <= 4; i++) set('nozzle', none, i * 2.7, 8.36, 28.5, g).rotation.x = .25;
          for (let i = 0; i < 17; i++) strips.push([(i - 8) * 1.56, 9.42, 18.5, k, i]);
          // the front of the tunnel, with its name
          for (const a of [0, Math.PI]) for (const b of [0, Math.PI]) set('gate', col, 0, 11.6, D0 + .6, g).rotation.set(0, a, b, 'YXZ');
          board(17, 3, paint(1024, 180, q => { q.font = `700 158px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 16; q.lineJoin = 'round'; q.strokeStyle = css; q.strokeText(name, 512, 98); q.fillStyle = '#fff'; q.fillText(name, 512, 98); }), 0, 11.6, D0 - .24, g, {transparent: true}).rotation.y = Math.PI; g.children[g.children.length - 1].material.userData.glow = true;
          for (const s of [1, -1]) { const no = mesh(new THREE.CircleGeometry(1.2, 24), glow(0xffffff, {map: paint(128, 128, q => { q.fillStyle = '#0d3f86'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#fff'; q.font = `700 92px ${FONT}`; q.textAlign = 'center'; q.fillText(k + 1, 64, 97); })}), s * 12.4, 11.6, D0 - .22, g); no.rotation.y = Math.PI; }
          // legs of the front, and the sides: tiles below and glass above where the camera can get, behind that tiles all the way
          for (const s of [1, -1]) {
            set('jamb', col, s * (HX + .4), 0, D0 + .6, g);
            for (const t of [1, -1]) { set('half', col, s * (HX - t * .06), -.6, D0 + 3, g).rotation.y = -s * t * Math.PI / 2; for (let i = 0; i < 3; i++) { const q = set('tall', col, s * (HX - t * .06), -.6, D0 + 9.13 + i * 6.26, g); q.rotation.y = -s * t * Math.PI / 2; q.scale.x = 1.044; } }
            mesh(new THREE.PlaneGeometry(6, 6.8), glass, s * HX, 6.2, D0 + 3, g).rotation.y = Math.PI / 2;
            for (let i = 0; i < 2; i++) { const o = group(s * (11.2 - i * .3), 4, 46 + i * 7, live), q = roller(2, [i ? [0xffc928, AQUA][k === 2 ? 1 : 0] : col], 2, 3.7, o); spin.push([q, 'y', s * 3.2]); mesh(cyl(.4, .4, 10.2, 8), F(0x24344a), s * (11.2 - i * .3), 4.5, 46 + i * 7, g); }
          }
          mesh(box(HX * 2 + 1.6, .6, D1 - D0), F(WHITE), 0, 10.1, (D0 + D1) / 2, g); for (const x of [-7, 0, 7]) mesh(box(.5, .16, D1 - D0 - 3), L(0xf2fcff), x, 9.76, (D0 + D1) / 2, g); mesh(box(HX * 2 + 2.6, .4, D1 - D0 + 1), F(col), 0, 10.5, (D0 + D1) / 2 + .8, g);
          mesh(new THREE.PlaneGeometry(HX * 2, D1 - D0).rotateX(UP), wetTile, 0, -.5, (D0 + D1) / 2, g);
          for (let i = 0; i < 17; i++) { const q = set('strip', i % 2 ? none : col, (i - 8) * 1.68, 9.9, D1 - .2, g); q.rotation.y = Math.PI; q.scale.set(1.24, 3.1 + i % 3 * .12, 1); } // a curtain at the end
          // the big roller that lies across the mouth, and blowers behind it
          const over = group(0, 8, 38.6, live); over.rotation.z = Math.PI / 2; spin.push([roller(6, [col], 1.6, 3.85, over), 'y', 3.6]); for (const s of [1, -1]) set('joint', none, s * 12.4, 8, 38.6, g).scale.set(1.4, 1.4, 1.4);
          for (let i = -1; i <= 1; i++) { const q = set('blower', none, i * 6, 7.6, 56, g); q.rotation.x = .5; q.scale.setScalar(1.25); }
          // a car that is being washed, deep in the tunnel, under foam
          car(0, 51, 0, [0xff4a3e, 0xffab1e, 0x22b98a, 0x7d5cf5][k], g, k);
          // a light that says when it is your turn
          set('signal', none, HX + .4, 7.6, D0 - .42, g).rotation.y = Math.PI; for (const [y, c, on] of [[8.2, 0xff3b4e, 0], [7, 0x35ff9a, 1]]) { const o = mesh(new THREE.CircleGeometry(.38, 14), lit(c), HX + .4, y, D0 - .9, live); o.rotation.y = Math.PI; lights.push([o, on, k]); }
        }
        // a car, and the foam on it while it is being washed
        function car(x, z, turn, color, p, foam = -1) {
          const g = group(x, -.55, z, p); g.rotation.y = turn; set('car', color, 0, 0, 0, g);
          if (foam >= 0) for (const [a, b, c, s] of [[.2, 2.72, .5, 1.15], [-.5, 1.52, -2.1, 1.05], [.6, 1.55, 2.75, .95], [1.25, 1.5, -1.9, .7]]) { const o = set('suds', none, a * (foam % 2 ? -1 : 1), b, c, g); o.scale.setScalar(s); o.rotation.y = foam * 2 + a; }
        }
        const plant = (x, z, s, p, c) => { set('trunk', none, x, 0, z, p).scale.setScalar(s); const o = set('tree', c, x, 0, z, p); o.scale.setScalar(s); o.rotation.y = x * 7 + z; };
        // the corners between the bays: a pay booth, vacuums, soap and sponges, and the queue
        const corner = (k, f) => { const c = group(0, -.6, 0, still); c.rotation.y = k * Math.PI / 2 + Math.PI / 4; f(group(0, 0, 1.5, c)); }; // here z runs out along the diagonal
        for (let k = 0; k < 4; k++) corner(k, c => {
          set('bed', none, 0, 0, 27, c).rotation.y = k * Math.PI;
          if (k === 0) { round('wash', 'booth', 4, 0x1f86ff, 0, 0, 40, c); mesh(box(5.4, 1.5, .3), F(0x1b2a44), 0, 7, 36.5, c); mesh(box(5.6, .14, .4), L(0xffc928), 0, 7.8, 36.5, c); const q = board(5.2, 1.3, paint(512, 128, q => { q.font = `700 84px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 12; q.strokeStyle = '#ffb400'; q.strokeText('PAY HERE', 256, 69, 480); q.fillStyle = '#fffbe8'; q.fillText('PAY HERE', 256, 69, 480); }), 0, 7, 36.33, c, {transparent: true}); q.rotation.y = Math.PI; q.material.userData.glow = true; }
          if (k === 1) for (const x of [-6, 0, 6]) set('vac', [0x1f86ff, 0xff4fae, 0x20c4e8][x / 6 + 1], x, 0, 37, c).rotation.y = Math.PI;
          if (k === 2) { set('bottle', 0xff4fae, 0, 0, 38, c).rotation.y = Math.PI; set('sponge', none, 7.4, 0, 38, c).rotation.y = .4; set('bucket', 0x20b4f0, -6.5, 0, 38, c); for (const [a, b, s] of [[0, 0, 1.5], [.8, .5, 1], [-.9, -.4, 1.1]]) set('suds', none, -6.5 + a, 2.75, 38 + b, c).scale.setScalar(s); }
          if (k === 3) [[-4, 35, 0xff7f3a], [4, 38, 0x3f74ff], [-4, 45, 0xe8323e], [4, 48, 0x22b98a]].forEach(([x, z, p]) => car(x, z, 0, p, c));
          plant(-10, 42, 1.3, c, 0x49b35a); plant(11, 45, 1.6, c, 0x62c05a);
        });
        // the town around it
        const town = group(), HOUSE = [0xffc98a, 0xf79ab0, 0x9fd8b0, 0xa4bdf2, 0xffe08a]; ringed(26, (a, b, at, i) => {
          const g = group(a * 112, -.6, b * 112, town), n = 2 + i * 7 % 5; g.rotation.y = at + Math.PI; for (let k = 0; k <= n; k++) for (const t of [0, 1, -1]) { const q = set(k ? 'storey' : 'shop', HOUSE[i % 5], t * 2, k * 4.25, 0, g); q.rotation.y = t * Math.PI / 2; if (t) q.scale.x = .8; } set('top', HOUSE[i % 5], 0, (n + 1) * 4.25, 0, g);
          if (i % 3 === 0) { mesh(cyl(2.4, 2.4, 4, 10), F(0xb88a66), 3, n * 4.25 + 8, 0, g); mesh(new THREE.ConeGeometry(3, 2, 10), F(0x8a5a4a), 3, n * 4.25 + 11, 0, g); } if (i % 2) plant(12, 14, 2, g, i % 4 > 1 ? 0x49b35a : 0x62c05a);
        });
        for (let i = 0; i < 9; i++) { const a = i * 2.4; cloud(Math.sin(a) * 160, 44 + i % 3 * 15, Math.cos(a) * 160, 1.6 + i % 3 * .7, new THREE.MeshBasicMaterial({color: 0xffffff, fog: false}), town); }
        fuse(still); fuse(town);
        // two tall signs with a drop on top
        const sign = paint(1024, 360, g => { g.textAlign = 'center'; g.lineJoin = 'round'; for (const [t, size, y, c] of [['CAR WASH', 190, 190, '#20c4ff'], ['SHINY IN 60 SECONDS', 78, 310, '#ffb400']]) { g.font = `700 ${size}px ${FONT}`; g.strokeStyle = c; g.lineWidth = size / 9; g.strokeText(t, 512, y, 930); g.fillStyle = '#ffffff'; g.fillText(t, 512, y, 930); } });
        const pole = group(); for (const s of [1, -1]) { const g = group(s * 41.5, 0, s * 41.5, pole); g.rotation.y = Math.PI / 4 + (s > 0 ? Math.PI : 0); for (const x of [8, -8]) leg(x, -.7, g, 1.45, 2); for (const t of [0, Math.PI]) set('sign', none, 0, 18, 0, g).rotation.z = t; board(23, 8.1, sign, 0, 18, .62, g, {transparent: true}).material.userData.glow = true; mesh(box(25, 9.8, .3), F(WHITE), 0, 18, -.55, g); round('wash', 'joint', 1, none, 0, 23.4, -.1, g); set('drop', none, 0, 23.7, -.1, g); } fuse(pole);

        // strips of cloth
        const felt = set('strip', none), O = new THREE.Object3D(), K = new THREE.Color(); felt.parent.remove(felt);
        const rows = [0, 1, 2, 3].map(k => { const l = strips.filter(s => s[3] === k), o = new THREE.InstancedMesh(felt.geometry, felt.material, l.length), g = bay(k); o.frustumCulled = false; g.add(o); l.forEach((s, n) => o.setColorAt(n, K.set(s[4] % 2 ? 0xffffff : BAY[k][1]).convertSRGBToLinear())); return {l, o}; });
        const hang = now => { for (const {l, o} of rows) { l.forEach(([x, y, z, k, i], n) => { O.position.set(x, y, z); O.rotation.x = Math.sin(now * 1.7 + i * .5 + k) * .38; O.updateMatrix(); o.setMatrixAt(n, O.matrix); }); o.instanceMatrix.needsUpdate = true; } }; hang(0);
        // foam that drips from the arches, soap bubbles, foam on the wet edges, and the sprinkler rain
        const drip = Array.from({length: 96}, (_, i) => ({k: i % 4, x: ((i / 4 | 0) % 11 - 5) * 2.25 + (Math.random() - .5) * .5, s: Math.random(), v: .5 + Math.random() * .3})), foamP = [0, 1, 2, 3].map(k => points(drip.filter(d => d.k === k).flatMap(d => [0, 0, 0]), {color: [0xffb8de, 0xc9efff, 0xffecae, 0xc4ffdc][k], size: 1, blending: THREE.NormalBlending, opacity: .95}));
        const drops4 = [0, 1, 2, 3].map(k => drip.filter(d => d.k === k)), way4 = [0, 1, 2, 3].map(k => [Math.sin(k * Math.PI / 2), Math.cos(k * Math.PI / 2)]);
        const bub = Array.from({length: 46}, () => ({x: (Math.random() - .5) * 70, z: (Math.random() - .5) * 70, s: Math.random() * 14, v: .5 + Math.random()})), ringT = paint(64, 64, g => { g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.fillStyle = '#c8f0ff40'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#ff9ad8'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 21, .3, 1.5); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(23, 22, 5, 0, 7); g.fill(); }), bubbles = points(bub.flatMap(b => [b.x, b.s, b.z]), {map: ringT, blending: THREE.NormalBlending, size: .8, opacity: .85});
        const foamM = new THREE.MeshBasicMaterial({map: disc, color: 0xffffff, transparent: true, opacity: .6, depthWrite: false}), foam = wet.flatMap((q, n) => [0, 1, 2].map(i => ({o: under(mesh(new THREE.PlaneGeometry(2.4 + i * .7, 1.8 + i * .5).rotateX(UP), foamM, 0, .04, 0, soft)), q, a: n * 1.7 + i * 2.1})));
        const drops = [], RN = 260; for (let i = 0; i < RN; i++) { const [x, z, w, d] = map.zones[i % 4].rect, px = x + (Math.random() - .5) * (w + 2), pz = z + (Math.random() - .5) * (d + 2), y = Math.random() * 9; drops.push(px, y, pz, px, y + .9, pz); }
        const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.Float32BufferAttribute(drops, 3)); const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({color: 0xffffff, transparent: true, depthWrite: false, opacity: .75})); rain.frustumCulled = false; soft.add(rain);
        return {posts, soft, fog: 0xbfe2f5, light: [0xffffff, 0xc4d4e4, .82, 0xfff4dc, .5], line: [0x7fd0ff, .5], tick(S, dt, now) {
          const g = M.wetGrow('wash', S.t); wet.forEach(q => q.o.scale.set(1 + 2 * g / q.w, 1, 1 + 2 * g / q.d));
          posts.forEach(p => { p.s.rotation.y += p.way * dt * 5; }); spin.forEach(([o, a, v]) => { o.rotation[a] += v * dt; }); hang(now);
          lights.forEach(([o, on, k]) => { o.visible = (now * .2 + k * .25) % 1 < .5 === !!on; });
          foamP.forEach((q, k) => { const P = q.geometry.attributes.position; drops4[k].forEach((d, i) => { const t = (d.s + now * d.v) % 1, z = 28.2 - t * 1.6; P.setXYZ(i, d.x * way4[k][1] + z * way4[k][0], 8 * (1 - t * t), z * way4[k][1] - d.x * way4[k][0]); }); P.needsUpdate = true; });
          foam.forEach(f => { const a = f.a + now * .05, e = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); f.o.position.x = f.q.o.position.x + Math.cos(a) * e * (f.q.w / 2 + g); f.o.position.z = f.q.o.position.z + Math.sin(a) * e * (f.q.d / 2 + g); });
          const b = bubbles.geometry.attributes.position; bub.forEach((q, i) => { b.setXYZ(i, q.x + Math.sin(now * q.v + i), (q.s + now * q.v) % 14, q.z); }); b.needsUpdate = true;
          const on = S.t > map.rain.every && S.t % map.rain.every < map.rain.last; rain.visible = on; if (on) { const r = rain.geometry.attributes.position; for (let i = 0; i < RN; i++) { const y = (r.getY(i * 2) - dt * 16 + 9) % 9; r.setY(i * 2, y); r.setY(i * 2 + 1, y + .9); } r.needsUpdate = true; }
        }};
      },

      /* ---------- PIXEL ARCADE: inside an old game, with hills, trees, castles and clouds of cubes ---------- */
      arcade(map) {
        const W = span(), CYAN = 0x22f0ff, PINK = 0xff2a85, GOLD = 0xffd23e, O = new THREE.Object3D(), K = new THREE.Color(), kit1 = (name, x, y, z, p, tint) => put('arcade', name, tint, x, y, z, p);
        // many of the same thing. like: a thing made in Blender, which wants its colors a bit different
        const lots = (n, g, m) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; land(o); return o; }, like = (name, n) => { const q = kit1(name, 0, 0, 0, new THREE.Group()); return lots(n, q.geometry, q.material); }, dye = (o, i, c) => o.setColorAt(i, K.set(c).convertSRGBToLinear());
        const set = (o, i, x, y, z, s = 1) => { O.position.set(x, y, z); O.scale.setScalar(s); O.updateMatrix(); o.setMatrixAt(i, O.matrix); };
        // a sky in hard bands, like a screen with few colors
        sky([['#04030f', 0], ['#0b0730', .3], ['#1c0f56', .38], ['#3a1680', .43], ['#7a1f98', .465], ['#c92a8e', .487], ['#ff5d6e', .5], ['#070616', .512]].flatMap(([c, a], i, l) => [[a, c], [l[i + 1] ? l[i + 1][1] - .0005 : 1, c]]));
        floor(map, g => {
          g.fillStyle = '#1b1742'; g.fillRect(-W, -W, W * 2, W * 2); for (let i = 0; i < W * 2; i++) for (let j = 0; j < W * 2; j++) { const x = i - W, y = j - W, r = Math.hypot(x + .5, y + .5); if ((i + j) % 2 && r % 9 < 4.5) { g.fillStyle = r < 9 ? '#2b3d92' : r < 18 ? '#3b2788' : '#522078'; g.fillRect(x, y, 1, 1); } } // rings of loose pixels
          const pool = (x, y, r, c) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c + '58'); l.addColorStop(.5, c + '1c'); l.addColorStop(1, c + '00'); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); }; // light of the lamps on the shiny floor
          pool(0, 0, 8, '#ffc838'); for (const a of [1, -1]) for (const b of [1, -1]) { pool(a * 9.5, b * 9.5, 9, '#5a6bff'); pool(a * 21, b * 8, 6, '#ff2a85'); pool(a * 8, b * 21, 6, '#ff2a85'); pool(a * 25, b * 19, 7, '#22d8f0'); pool(a * 19, b * 25, 7, '#22d8f0'); }
          // the lines of a maze: two neon tubes with a soft light around them, and dots to eat between them
          const line = (l, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); l.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.stroke(); }, both = (l, c, hot) => { for (const [w, a] of [[1.9, '12'], [1.3, '22'], [.9, '44']]) line(l, c + a, w); line(l, c, .5); line(l, '#120e30', .26); line(l, hot, .1); };
          for (const a of [1, -1]) for (const b of [1, -1]) { both([[4.6, 13.6], [13.6, 13.6], [13.6, 4.6], [8.4, 4.6], [8.4, 8.4], [4.6, 8.4]].map(([x, y]) => [x * a, y * b]), '#4d7bff', '#c8d8ff'); both([[18, 6], [24, 6], [24, 10], [18, 10]].map(([x, y]) => [x * a, y * b]), '#ff3a90', '#ffd0e4'); both([[6, 18], [10, 18], [10, 24], [6, 24]].map(([x, y]) => [x * a, y * b]), '#ff3a90', '#ffd0e4'); }
          const dot = (x, y, r) => { for (const [k, c] of [[2.3, '#ffd28a1c'], [1.6, '#ffd28a38'], [1, '#ffcf8a'], [.5, '#fff6e0']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); } };
          for (let i = -20; i <= 20; i += 2) for (const s of [15.8, -15.8]) { dot(i, s, .2); dot(s, i, .2); } for (let i = 4; i <= 28; i += 2) for (const s of [1, -1]) { dot(s * i, 0, .2); dot(0, s * i, .2); } for (const a of [1, -1]) for (const b of [1, -1]) dot(a * 15.8, b * 15.8, .62);
          for (const [x, y] of map.blocks) { g.fillStyle = '#8a7cff70'; g.fillRect(x - 1.95, y - 1.95, 3.9, 3.9); g.fillStyle = '#151138'; g.fillRect(x - 1.8, y - 1.8, 3.6, 3.6); g.fillStyle = '#8a7cff50'; for (const [q, r] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillRect(x + q * .5 - .2, y + r * .5 - .2, .4, .4); } // where a block comes back
        }, [paint(512, 512, g => { // glossy tiles of 1 wide
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128, y = j * 128, v = 156 + (i * 7 + j * 5) % 4 * 5, l = g.createLinearGradient(x, y, x + 128, y + 128); g.fillStyle = '#4a4a4a'; g.fillRect(x, y, 128, 128); l.addColorStop(0, `rgb(${v + 34},${v + 34},${v + 34})`); l.addColorStop(.5, `rgb(${v},${v},${v})`); l.addColorStop(1, `rgb(${v - 26},${v - 26},${v - 26})`); g.fillStyle = l; g.fillRect(x + 3, y + 3, 122, 122); g.fillStyle = '#ffffff50'; g.fillRect(x + 3, y + 3, 122, 5); g.fillRect(x + 3, y + 3, 5, 122); g.fillStyle = '#00000048'; g.fillRect(x + 3, y + 120, 122, 5); g.fillRect(x + 120, y + 3, 5, 122); }
        }), 4]);
        // a ground with a grid that glows
        const grid = paint(64, 64, g => { g.fillStyle = '#0c0926'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#6a2bd038'; g.fillRect(0, 0, 64, 7); g.fillRect(0, 0, 7, 64); g.fillStyle = '#8a48ff'; g.fillRect(0, 2, 64, 2.5); g.fillRect(2, 0, 2.5, 64); }); grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(70, 70); ground(new THREE.MeshBasicMaterial({map: grid}));
        // walls of glossy bricks, with a neon tube on top that runs through a crown of cubes
        const SIDES = [0x3f5cff, 0x8a4bf0]; walls(map, {set: 'arcade', paints: SIDES, more(g, long, i) { const n = Math.round(long / 2); mesh(cyl(.085, .085, long, 6).rotateZ(Math.PI / 2), L(CYAN), 0, 1.43, 0, g); for (let k = 0; k < n; k += 2) kit1('crown', (k + .5 - n / 2) * long / n, 1.33, 0, g, SIDES[(i + 1) % 2]); }});

        // the blocks: each one is 4 x 2 x 4 cubes, that come back one by one. Four of them on top are gold
        const nB = map.blocks.length, cell = i => [i % 4 - 1.5, i >> 4, (i >> 2) % 4 - 1.5], isGold = ([x, y, z]) => y && Math.abs(x) < 1 && Math.abs(z) < 1, block = like('cube', nB * 32), bonus = like('bonus', nB * 32), grow = map.blocks.map(() => 1), drawn = map.blocks.map(() => -1); let extra = 0;
        const spots = Array.from({length: 32}, (_, i) => cell(i)), plain = spots.filter(c => !isGold(c)).length; block.count = nB * plain; bonus.count = nB * (32 - plain);
        for (let b = 0; b < nB; b++) { let n = 0; for (const c of spots) { const [x, y, z] = c; if (isGold(c)) dye(bonus, extra++, 0xffffff); else dye(block, b * plain + n++, y ? BLOCK[(x + z + 9) % 2 ? 0 : 1] : BLOCK[2]); } }
        const build = (b, up) => { const [bx, bz] = map.blocks[b]; let n = 0, m = 0; for (let i = 0; i < 32; i++) { const [x, y, z] = spots[i], f = Math.max(0, Math.min(1, up * 34 - i)), o = isGold(spots[i]) ? bonus : block; set(o, o === bonus ? b * (32 - plain) + m++ : b * plain + n++, bx + x, y + .5 + (1 - f) * 5, bz + z, f || .0001); } block.instanceMatrix.needsUpdate = bonus.instanceMatrix.needsUpdate = true; };

        // the block in the middle kicks and never breaks: a box with a gem on it and a coin over it
        const mid = round('arcade', 'mid', 4, 0xffffff, 0, 0, 0), midM = Object.assign(glow(GOLD), {userData: {glow: true}}); fuse(mid, true); for (let i = 0; i < 4; i++) { const q = group(0, 0, 0, mid); q.rotation.y = i * Math.PI / 2; mesh(cyl(.05, .05, 3.9, 6).rotateZ(Math.PI / 2), midM, 0, .40, 1.96, q); }
        const single = (name, s, x, y, z) => { const g = group(x, y, z); kit1(name, 0, 0, 0, g).scale.setScalar(s); return g; }, prize = single('coin', .96, 0, 2.6, 0), posts = [{g: mid, x: 0, z: 0, t: 0, c: GOLD}];

        // hills in steps around it: grass on top, earth below. Only the cubes that you can see
        const high = new Map(), at = (x, z) => high.get(x + ',' + z); for (let x = -74; x <= 74; x += 4) for (let z = -74; z <= 74; z += 4) { const r = Math.hypot(x, z), d = -M.near('arcade', x, z).d; if (r > 74) continue; const n = Math.sin(x * .09 + 1) * Math.cos(z * .08) * 2.4 + Math.sin(x * .21 + z * .13) * 1.3; high.set(x + ',' + z, d < 8 ? 0 : Math.max(0, Math.round(Math.min(2.6, (d - 8) / 7) + Math.min(1, d / 30) * n))); }
        const grown = [...high].filter(([, h]) => h > 0).map(([k, h]) => [...k.split(',').map(Number), h]), below = []; for (const [x, z, h] of grown) { const low = Math.min(...[[4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, b]) => at(x + a, z + b) ?? h)); for (let k = h - 1; k > low; k--) below.push([x, k * 2 - 1.6, z]); }
        const turf = like('turf', grown.length), soil = like('soil', below.length); grown.forEach(([x, z, h], i) => { set(turf, i, x, h * 2 - 1.6, z); dye(turf, i, (x + z >> 2) % 2 ? 0x35d68f : 0x29b87c); }); below.forEach((p, i) => { set(soil, i, ...p); dye(soil, i, 0xffffff); });
        const still = group(); grown.filter((_, i) => i % 23 === 5).forEach(([x, z, h]) => { if (Math.hypot(x, z) < 46 || x * z > 0 && Math.abs(x - z) < 30 && Math.hypot(x, z) < 62) return; /* not in front of the score */ kit1('tree', x, h * 2 - .6, z, still).rotation.y = Math.round(Math.atan2(-x, -z) / Math.PI * 2) * Math.PI / 2; });
        for (const s of [1, -1]) kit1('castle', s * 67, 2, s * -21, still).rotation.y = Math.atan2(-s, s * .3); // on both sides
        for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; kit1('cloud', Math.sin(a) * 84, 24 + i % 3 * 7, Math.cos(a) * 84, still).rotation.y = a + Math.PI; }
        // a low sun with stripes, twice, so that it is there whichever way you drive
        for (const s of [1, -1]) { const g = group(0, 0, s * 165); for (let i = 0; i < 26; i++) { const y = i * 2.4 - 6, w = Math.sqrt(Math.max(0, 1 - ((y - 14) / 34) ** 2)) * 34; if (i < 14 && i % 2 && i > 1) continue; mesh(box(Math.round(w / 2) * 4, 2.4, .5), G([0xff3d84, 0xff5a6e, 0xff7f57, 0xffa845, GOLD][Math.min(4, i / 5 | 0)]), 0, y, 0, g); } fuse(g, true); }
        // a ship that flies by, hearts and coins over the walls
        const ship = single('ship', 3.2, 0, 0, 0), toys = []; for (let k = 0; k < 4; k++) for (const s of [1, -1]) { const a = k * Math.PI / 2, x = s * 19.5, z = 26.5; toys.push(single((k + (s > 0)) % 2 ? 'coin' : 'heart', 2, x * Math.cos(a) + z * Math.sin(a), 4, z * Math.cos(a) - x * Math.sin(a))); }
        // the score on top, and stars of cubes
        const score = [0, 1].map(on => paint(1024, 160, g => { const say = (t, x, y, c) => { g.shadowColor = c; g.shadowBlur = 14; g.fillStyle = c; g.fillText(t, x, y); g.shadowBlur = 0; g.fillStyle = '#ffffff90'; g.fillText(t, x, y); }; g.fillStyle = '#080620'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#22f0ff'; for (let i = 0; i < 128; i++) for (const y of [0, 152]) if (i % 2 === on) g.fillRect(i * 8, y, 8, 8); g.textAlign = 'center'; g.font = `700 46px ${FONT}`; say('1UP', 150, 58, '#ff2a85'); say('HI-SCORE', 512, 58, '#ff2a85'); say('2UP', 874, 58, '#ff2a85'); g.font = `700 62px ${FONT}`; say('012800', 150, 124, '#9fe8ff'); say('999990', 512, 124, '#ffd23e'); say(on ? 'INSERT' : 'COIN', 874, 122, '#9fe8ff'); g.fillStyle = '#00000030'; for (let y = 0; y < 160; y += 4) g.fillRect(0, y, 1024, 1.5); })), scoreM = glow(0xffffff, {map: score[0]});
        for (const s of [1, -1]) { const g = group(s * 41.5, 14.5, s * 41.5), r = group(s * 41.5, 14.5, s * 41.5, still); r.rotation.y = g.rotation.y = Math.PI / 4 + (s > 0 ? Math.PI : 0); mesh(new THREE.PlaneGeometry(32, 5), scoreM, 0, 0, .1, g); kit1('rack', 0, 0, 0, r); }
        fuse(still);
        const stars = lots(170, box(.8, .8, .8), glow(0xffffff)), SC = [0xffffff, CYAN, PINK, GOLD]; for (let i = 0; i < 170; i++) { const a = i * 2.4, r = 110 + i * 37 % 50; set(stars, i, Math.sin(a) * r, 26 + i * 53 % 80, Math.cos(a) * r, .6 + i % 3 * .5); stars.setColorAt(i, K.set(SC[i % 4])); }
        return {posts, fog: 0x1c0f56, light: [0xe0dcff, 0x3a2a80, 1, 0xffffff, .5], tick(S, dt, now) {
          for (let b = 0; b < nB; b++) { if (S.blocks[b]) grow[b] = 0; else grow[b] = S.t < 1 ? 1 : Math.min(1, grow[b] + dt * 1.4); if (drawn[b] !== grow[b]) build(b, drawn[b] = grow[b]); }
          const beat = Math.floor(now * 1.6);
          midM.color.set(now * 1.5 % 1 < .5 ? GOLD : 0xfff1b0); scoreM.map = score[beat >> 1 & 1]; const turn = Math.floor(now * 8) / 8 * 2; prize.rotation.y = turn; prize.position.y = 2.6 + (beat % 2) * .15; toys.forEach((g, i) => { g.rotation.y = turn + i; g.position.y = 4 + ((beat + i) % 2) * .5; });
          const f = Math.floor(now * 12) / 12 * 14 % 260 - 130; ship.position.set(f, 32, -60); ship.rotation.z = -.1;
        }};
      },

      /* ---------- BROKEN PIER: old wood high above a green sea, at the last light ---------- */
      pier(map) {
        const W = span(), SEA = -map.pits[0][4], gapZ = map.pits[0][3], WOOD = 0x8a5a3c, OLD = 0x5a3826, DARK = 0x3f281e, CREAM = 0xfff0d2, RED = 0xe0483c, TEAL = 0x1f8f94;
        sky([[0, '#23407c'], [.22, '#4f6aa8'], [.36, '#c78aa0'], [.44, '#ff9a5e'], [.49, '#ffcf72'], [.512, '#fff0b8'], [.53, '#2d6f78']]);
        const long = paint(512, 512, g => { g.translate(512, 0); g.rotate(Math.PI / 2); g.drawImage(boards().image, 0, 0); }), rnd = i => { const q = Math.sin(i * 12.9898) * 43758.5; return q - Math.floor(q); }; // the boards run away from you, each 1 wide
        floor(map, g => {
          for (let x = -Math.ceil(W); x < W; x++) for (let y = -W - rnd(x) * 9, k = 0; y < W; k++) { const h = 5 + rnd(x * 7 + k) * 8; g.fillStyle = ['#a06a41', '#b27a4c', '#93603b', '#bb8757', '#a87349', '#8a6a52'][rnd(x * 3 + k * 5) * 6 | 0]; g.fillRect(x, y, 1.02, h + .02); g.fillStyle = '#2a140c70'; g.fillRect(x, y, 1, .1); y += h; }
          for (let i = 0; i < 20; i++) { // wet spots
            const t = i * 2.4, q = 7 + i * 11 % 25, x = Math.cos(t) * q, y = Math.sin(t) * q, R = 1.2 + i % 3 * .6; g.save(); g.translate(x, y); g.scale(1, .5 + i % 4 * .12); const l = g.createRadialGradient(0, 0, R * .5, 0, 0, R * 1.5); l.addColorStop(0, '#4a2c2460'); l.addColorStop(1, '#4a2c2400'); g.fillStyle = l; g.fillRect(-R * 2, -R * 2, R * 4, R * 4);
g.restore();
          }
          for (const s of [1, -1]) { g.save(); g.translate(s * 22, 0); g.globalAlpha = .8; circle(g, 6.1, '#fff0d2', .3); circle(g, 5.5, '#1f8f94', .22); star(g, 0, 0, 5.2, '#1f8f94', 8, .36); star(g, 0, 0, 4.6, '#fff0d2', 4, .2); star(g, 0, 0, 2.6, '#e0483c', 4, .3, Math.PI / 4); g.globalAlpha = 1; g.restore(); for (let i = 0; i < 15; i++) { g.fillStyle = i % 2 ? '#fff0d2e0' : '#e0483ce0'; g.fillRect(s * 2.9 - .3, i * 2 - 15, .6, 2); } } // worn paint, and a warning along the gap
          for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? '#2a140c2a' : '#ffe2b024'; g.fillRect((rnd(i) - .5) * 2 * W, (rnd(i + 900) - .5) * 2 * W, .07, .5 + rnd(i * 3) * 2.5); } // wear
        }, [long, 8]);
        pits(map, DARK, new THREE.MeshBasicMaterial({map: paint(1024, 512, g => { g.fillStyle = '#82614f'; g.fillRect(0, 0, 1024, 512); g.globalCompositeOperation = 'multiply'; for (const x of [0, 512]) g.drawImage(long.image, x, 0); g.globalCompositeOperation = 'source-over'; })}));
        // the sides of the pits: beams along the gap, boards down to a low deck. And the loose ends of boards where it broke
        const sides = group(); for (const [x, z, w, d, deep] of map.pits) for (const [nx, nz, len, at] of [[1, 0, d, w / 2], [-1, 0, d, w / 2], [0, 1, w, d / 2], [0, -1, w, d / 2]]) { const g = group(x + nx * at, 0, z + nz * at, sides), n = Math.round(len / 2); g.rotation.y = Math.atan2(-nx, -nz); for (let k = 0; k < n; k++) { const o = put('pier', deep > 6 ? 'lost' : 'drop', 0xffffff, (k + .5 - n / 2) * len / n, 0, 0, g); o.scale.x = len / n / 2; } }
        for (const s of [1, -1]) for (let i = 0; i < 24; i++) { const o = put('pier', 'stub', 0xffffff, s * 2.25, -.03 - rnd(i + s) * .03, (i + .5) * gapZ / 24 - gapZ / 2, sides); o.rotation.y = -s * Math.PI / 2 + (rnd(i * 5 + s) - .5) * .12; o.scale.z = .35 + rnd(i * 3 + s * 7) * .6; }
        fuse(sides);
        ramps(map, 0, 0, 'pier');
        const posts = map.posts.map(([x, z]) => { const g = round('pier', 'post', 4, 0xffc02e, x, 0, z); mesh(new THREE.IcosahedronGeometry(.33, 1), L(0xffedb0), 0, 2.32, 0, g); fuse(g, true); return {g, x, z, t: 0, c: 0xffc94d}; });
        // a fence of painted boards, with rope between small piles, and life buoys
        walls(map, {set: 'pier', paints: [0x1f9a9c, 0xf6e3bd], more(g, long, i) {
          const n = Math.max(1, Math.round(long / 2.6)); for (let k = 0; k < n; k++) { const x = (k / n - .5) * long; if (k) put('pier', 'bollard', 0xffffff, x, 0, 0, g).rotation.y = k; for (let j = 0; j < 3; j++) { const a = -Math.sin(j / 3 * Math.PI) * .32, b = -Math.sin((j + 1) / 3 * Math.PI) * .32, l = long / n / 3, o = put('pier', 'rope', 0xffffff, x + (j + .5) * l, 2.12 + (a + b) / 2, 0, g); o.rotation.z = Math.atan2(b - a, l); o.scale.x = Math.hypot(l, b - a) * 1.02; } }
          if (long > 7) for (const x of long > 18 ? [-long / 4, long / 4] : [0]) put('pier', 'ring', 0xffffff, x, .80, -.56, g).rotation.y = Math.PI;
        }});
        // the boxes: crates with fish on ice, two equal halves each
        const crates = group(); for (const [x, z] of map.boxes) for (const s of [1, -1]) put('pier', 'crate', 0xffffff, x, 0, z, crates).rotation.y = s * Math.PI / 2; fuse(crates);
        // the legs under it, and the beams
        const piles = group(), leg = (x, z, p = piles) => { put('pier', 'pile', 0xffffff, x, 0, z, p).rotation.y = x + z; };
        map.sides.forEach((_, i) => { const {g, long} = outside(map, i, .8, piles), n = Math.max(1, Math.round(long / 7)); for (let k = 0; k < n; k++) leg((k / n - .5) * long, 0, g); mesh(box(long, .5, .7), F(WOOD), 0, -.8, 0, g); });
        for (const s of [1, -1]) { for (let i = -2; i <= 2; i++) leg(s * 2.9, i * gapZ / 4); for (let i = -2; i < 2; i++) { const b = mesh(box(.3, .3, gapZ / 4 + 1.6), F(OLD), s * 2.9, SEA / 2 - 1, (i + .5) * gapZ / 4, piles); b.rotation.x = i % 2 ? .6 : -.6; } mesh(box(1, .5, gapZ + 2), F(WOOD), s * 2.8, -.75, 0, piles); }
        for (const [x, z, y, a, b] of [[1.9, -11, -1.6, .2, 1.3], [-1.9, 2, -1.7, -.1, -1.35], [1.9, 12, -1.5, .1, 1.4]]) { const o = put('pier', 'stub', 0xffffff, x, y + 1.3, z, piles); o.scale.z = 2.6; o.rotation.set(Math.PI / 2 - .25, a, b / 9); } // boards that hang down
        fuse(piles);

        // houses on their own legs in the water, joined by foot bridges
        const deckM = new THREE.MeshBasicMaterial({map: long, color: 0xd8a070}), decking = new THREE.PlaneGeometry(19, 13).rotateX(UP); for (let i = 0, u = decking.attributes.uv; i < 4; i++) u.setXY(i, u.getX(i) * 2.4, u.getY(i) * 1.6);
        const town = group(), house = (x, z, s, wall, roof, name, neon) => {
          const g = group(x, 0, z, town); g.rotation.y = Math.atan2(-x, -z); g.scale.set(s, 1, s); mesh(box(19, .6, 13), F(WOOD), 0, -.92, 0, g); mesh(decking, deckM, 0, -.61, 0, g); for (const a of [1, 0, -1]) for (const b of [1, -1]) leg(a * 8, b * 5, g);
          const h = group(0, -.6, 0, g); h.scale.y = s; put('pier', 'house', wall, 0, 0, 0, h); put('pier', 'roof', roof, 0, 0, 0, h); put('pier', 'sign', 0xffffff, 0, 7, 6.35, h);
          board(12.6, 2.1, paint(768, 128, q => { q.font = `700 96px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.strokeStyle = neon; q.lineWidth = 13; q.strokeText(name, 384, 69, 720); q.fillStyle = '#fff6e0'; q.fillText(name, 384, 69, 720); }), 0, 7, 6.7, h, {transparent: true}).material.userData.glow = true;
        };
        house(54, 18, 1, TEAL, 0xd8452f, 'FISH AND CHIPS', '#ff7a4a'); house(-54, -18, 1, 0xe08a4a, 0x35588a, 'BAIT SHOP', '#3fd8ff'); house(-50, 30, .86, 0xf0cf86, TEAL, 'BOAT RIDES', '#3fe8dc'); house(50, -30, .86, 0xe79ab4, 0x7a4f9a, 'ICE CREAM', '#ff7fc0');
        for (const s of [1, -1]) { const b = group(s * 41.5, 0, s * 9, town); for (let i = 0; i < 9; i++) mesh(box(.9, .16, 2.4), F(i % 2 ? WOOD : 0x96653f), i * 1.02 - 4.2, -.7 - Math.sin(i / 8 * Math.PI) * .7, i * .4 * s, b); } fuse(town);
        // a lighthouse on a rock; its light goes around
        const rock = group(-66, SEA, 58), tower = group(0, 0, 0, rock); [[0, 0, 11], [8, 4, 7], [-8, -3, 8], [3, -9, 6]].forEach(([x, z, r], i) => { mesh(new THREE.DodecahedronGeometry(r), F(i % 2 ? 0x5f6a78 : 0x6f7a88), x, -r * .35, z, tower).rotation.set(i, i * 2, 0); });
        round('pier', 'tower', 4, 0xffffff, 0, 0, 0, tower); fuse(tower, true);
        const ray = group(0, 38, 0, rock); for (const s of [1, -1]) { const c = mesh(new THREE.CylinderGeometry(9, 1, 80, 14, 1, true).rotateX(Math.PI / 2), glow(0xfff0b8, {...add, opacity: .13, side: THREE.DoubleSide}), 0, 0, s * 41, ray); if (s < 0) c.rotation.y = Math.PI; }
        // boats: two to row, two that sail, and buoys
        const afloat = [[43, 0, .3, 0], [-43, 0, 3.4, 0], [30, 48, 1.2, 2], [-28, -52, 4.2, 2], [40, 24, 0, 1], [-40, -24, 0, 1], [8, 44, 0, 1]].map(([x, z, a, kind], i) => {
          const g = group(x, SEA, z), c = [RED, TEAL, 0xffc94d, 0xffffff][i % 4]; g.rotation.y = a; if (kind === 1) { mesh(cyl(.5, 1.1, 1.6, 8), F(RED), 0, .6, 0, g); mesh(cyl(.35, .5, .8, 8), F(0xffffff), 0, 1.8, 0, g); mesh(ball(.3), G(0xfff1b0), 0, 2.4, 0, g); fuse(g, true); return g; }
          const k = kind ? 2.2 : 1; put('pier', 'boat', c, 0, 0, 0, g).scale.setScalar(k * 1.1);
          if (kind) { mesh(cyl(.18, .24, 19, 6), F(OLD), 0, 10, .6, g); for (const [w, h, s, y] of [[7, 14, -1, 4], [5, 11, 1, 4.4]]) { const t = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w * s, 0), new THREE.Vector2(0, h)]); mesh(new THREE.ExtrudeGeometry(t, {depth: .12, bevelEnabled: false}).rotateY(-Math.PI / 2), G(s > 0 ? [0xd8553c, 0x2b9a9c][i % 2] : 0xf3d3a2), 0, y, .6 + s * .4, g); } } fuse(g, true); return g;
        });
        // the sea, with the sun in it, and foam around the legs
        const waves = paint(512, 512, g => { g.fillStyle = '#1b7f8c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 210; i++) { const x = i * 197 % 512, y = i * 121 % 512, l = 18 + i * 7 % 60; g.strokeStyle = ['#ffd08a66', '#39a9ae', '#8fe0d44d', '#13626f'][i % 4]; g.lineWidth = 2 + i % 3 * 1.5; for (const q of [0, -512]) { g.beginPath(); g.moveTo(x + q, y); g.quadraticCurveTo(x + q + l / 2, y - 7, x + q + l, y); g.stroke(); } } }); waves.wrapS = waves.wrapT = THREE.RepeatWrapping; waves.repeat.set(15, 15);
        mesh(new THREE.PlaneGeometry(420, 420).rotateX(UP), new THREE.MeshBasicMaterial({map: waves}), 0, SEA, 0); const glint = mesh(new THREE.PlaneGeometry(26, 170).rotateX(UP), glow(0xffc070, {...add, opacity: .6, map: disc}), 0, SEA + .1, 110); mesh(new THREE.CircleGeometry(17, 40).rotateY(Math.PI), glow(0xfff4c8), 0, 6, 160); mesh(new THREE.PlaneGeometry(110, 110).rotateY(Math.PI), glow(0xffb060, {...add, map: disc, opacity: .6}), 0, 8, 158);
        const foamM = glow(0xe8fff8, {transparent: true, opacity: .4, depthWrite: false}), feet = group(); map.sides.forEach(s => { const n = Math.max(1, Math.round(s.len / 7)); for (let k = 0; k < n; k++) mesh(new THREE.RingGeometry(.75, 1.4, 12).rotateX(UP), foamM, s.x + s.ux * s.len * k / n, SEA + .06, s.z + s.uz * s.len * k / n, feet); }); fuse(feet);
        // the fair on the shore, far behind, with hills and clouds
        const shore = group(); for (const [x, z, r, c] of [[-60, 165, 60, 0x4a6a72], [40, 178, 46, 0x567680], [-130, 130, 50, 0x43616c], [120, 150, 40, 0x4a6a72]]) { const h = mesh(new THREE.IcosahedronGeometry(r, 1), F(c), x, SEA - r * .12, z, shore); h.scale.y = .34; } for (const [x, c] of [[-96, RED], [-24, TEAL], [-8, 0xffb35c]]) { mesh(cyl(6, 6, 6, 10), F(CREAM), x, -1.5, 122, shore); mesh(cyl(.2, 8, 7, 10), F(c), x, 5, 122, shore); } mesh(box(110, 6, 22), F(0xc9a070), -60, SEA + 1, 124, shore); fuse(shore);
        const roll = bigWheel(-56, 21, 122, 22, [RED, 0xffc94d, TEAL, 0xff9ab8], 0xff8a6a, 0x6a5a78), haze = new THREE.MeshBasicMaterial({color: 0xffc9a0, fog: false}), high = group(); for (let i = 0; i < 8; i++) { const a = i * 2.4 + 1; cloud(Math.sin(a) * 165, 34 + i % 3 * 14, Math.cos(a) * 165, 1.5 + i % 3 * .6, haze, high); } fuse(high);
        // lamps on strings, and gulls
        const lamps = [], masts = group(); map.sides.forEach((s, i) => { // from corner to corner, all the way around
          const {g, long} = outside(map, i, 2.2, masts), a = g.rotation.y, n = Math.max(2, Math.round(long / 1.9)), low = Math.min(1.8, long / 7); put('pier', 'mast', 0xffffff, -long / 2, 0, 0, g); mesh(new THREE.IcosahedronGeometry(.3, 1), L(0xfff1b0), -long / 2, 8.85, 0, g);
          for (let k = 0; k < n; k++) { const x = (k / n - .5) * long; lamps.push(g.position.x + x * Math.cos(a), 8.6 - Math.sin(k / n * Math.PI) * low, g.position.z - x * Math.sin(a)); }
        }); fuse(masts); points(lamps, {color: 0xffd98a, size: 1.7});
        const wing = new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.DoubleSide}), wingG = new THREE.PlaneGeometry(1.5, .5).rotateX(UP).translate(.75, 0, 0), gulls = [0, 1, 2, 3, 4, 5, 6].map(i => { const g = group(), l = mesh(wingG, wing, 0, 0, 0, g), r = mesh(wingG, wing, 0, 0, 0, g); r.rotation.y = Math.PI; mesh(box(.3, .28, 1), F(0xffffff), 0, 0, 0, g); return {g, l, r, i}; });
        // where the ring will close
        const goal = under(mesh(new THREE.RingGeometry(8.5, 9, 56).rotateX(UP), glow(0xff2244, {transparent: true, depthWrite: false, opacity: .6}), 0, .03, 0));
        return {posts, fog: 0xe0a080, light: [0xffe6cc, 0x7a5a54, .92, 0xffc27a, .6], tick(S, dt, now) {
          roll(now); waves.offset.set(now * .008, Math.sin(now * .5) * .015); glint.material.opacity = .5 + .1 * Math.sin(now * 2); ray.rotation.y = now * .5; foamM.opacity = .4 + .15 * Math.sin(now * 1.6);
          gulls.forEach(({g, l, r, i}) => { const a = now * (.16 + i * .02) + i * 1.9, R = 42 + i * 6; g.position.set(Math.sin(a) * R, 11 + i * 1.6 + Math.sin(now + i), Math.cos(a) * R); g.rotation.y = a + Math.PI / 2; l.rotation.z = .25 + Math.sin(now * 7 + i) * .4; r.rotation.z = -l.rotation.z; });
          afloat.forEach((g, i) => { g.position.y = SEA + Math.sin(now * 1.3 + i * 2) * .18; g.rotation.z = Math.sin(now * 1.1 + i) * .07; });
          goal.position.x = S.mid[0]; goal.position.z = S.mid[1]; goal.material.opacity = S.t > S.ring ? .6 + .3 * Math.sin(now * 5) : .4;
        }};
      },

      /* ---------- TOY TOWN: a race track of toy bricks on the carpet of a play room ---------- */
      stadium(map) {
        const W = span(), {line, half, deep} = map.goal, TEAM = [0x22c8ff, 0xff2a85], css = c => '#' + c.toString(16).padStart(6, '0'), of = x => TEAM[x > 0 ? 0 : 1]; // the goal at +x belongs to blue
        sky([[0, '#0a1030'], [.32, '#1c2a66'], [.47, '#6a4a9c'], [.52, '#ff9a6a'], [.56, '#1b2340']]);
        floor(map, g => {
          for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#2b9444' : '#3bb558'; g.fillRect(-W + i * W / 10, -W, W / 10 + .05, W * 2); }
          for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#ffffff0b' : '#062a140e'; g.fillRect(-W, -W + i * W / 7, W * 2, W / 7); } // mown the other way too
          for (const x of [1, -1]) for (const y of [1, -1]) { const l = g.createRadialGradient(x * 17, y * 9, 0, x * 17, y * 9, 19); l.addColorStop(0, '#f4ffd02e'); l.addColorStop(1, '#f4ffd000'); g.fillStyle = l; g.fillRect(-W, -W, W * 2, W * 2); } // the four masts
          for (const s of [1, -1]) { const l = g.createLinearGradient(s * line, 0, s * (line + deep), 0); l.addColorStop(0, css(of(s)) + '50'); l.addColorStop(1, css(of(s)) + 'a8'); g.fillStyle = l; g.fillRect(s > 0 ? line : -line - deep, -half, deep, half * 2); for (let i = 0; i < 24; i++) { g.fillStyle = '#b89a5618'; g.beginPath(); g.ellipse(s * (line - 1.2 - i * 7 % 5 * .5), (i * 5 % 13 - 6) * .9, 1.5, .8, i, 0, 7); g.fill(); } } // worn grass in front of the goals
          // chalk: a soft edge below a clean line
          for (const [c, k] of [['#ffffff40', .28], ['#ffffffee', 0]]) {
            g.strokeStyle = g.fillStyle = c; g.lineWidth = .35 + k; const spot = (x, y, r) => { g.beginPath(); g.arc(x, y, r + k / 2, 0, 7); g.fill(); };
            g.beginPath(); g.moveTo(0, -W); g.lineTo(0, W); g.stroke(); circle(g, 7, c, .35 + k); spot(0, 0, .6);
            for (const s of [1, -1]) { g.strokeRect(s > 0 ? line - 9 : -line, -half - 3, 9, half * 2 + 6); g.strokeRect(s > 0 ? line - 4 : -line, -half + 3, 4, half * 2 - 6); spot(s * (line - 6.5), 0, .35); g.beginPath(); g.arc(s * (line - 9), 0, 4, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
          }
          for (const s of [1, -1]) { g.lineWidth = .7; g.strokeStyle = css(of(s)); g.beginPath(); g.moveTo(s * line, -half); g.lineTo(s * line, half); g.stroke(); g.lineWidth = .16; g.strokeStyle = '#ffffffcc'; g.stroke(); }
        }, [paint(1024, 1024, g => { // blades of grass from close. It repeats: what leaves one side comes back on the other
          g.fillStyle = '#929292'; g.fillRect(0, 0, 1024, 1024); g.lineCap = 'round'; const rnd = i => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5; return q - Math.floor(q); };
          for (let i = 0; i < 9000; i++) { const x = rnd(i) * 1024, y = rnd(i + .37) * 1024, a = -1.57 + (rnd(i + .71) - .5) * 1.5, l = 10 + rnd(i + .13) * 20, c = ['#ffffff3a', '#00000038', '#ffffff20', '#0000002a'][i % 4]; g.strokeStyle = c; g.lineWidth = 1.5 + i % 3 * .7; for (const dx of x < 40 ? [0, 1024] : x > 984 ? [0, -1024] : [0]) for (const dy of y < 40 ? [0, 1024] : [0]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } }
        }), 5]);
        // around the field: a running track, and dark stone below the stands
        ground(F(0x18203c)); mesh(new THREE.PlaneGeometry(128, 96).rotateX(UP), new THREE.MeshBasicMaterial({map: paint(1536, 1152, g => {
          g.scale(12, 12); g.translate(64, 48); g.fillStyle = '#232d52'; g.fillRect(-64, -48, 128, 96); g.lineJoin = 'round'; const way = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); map.edge.forEach(([x, z]) => g.lineTo(x, z)); g.closePath(); g.stroke(); };
          way(18, '#1a2342'); for (const w of [14.6, 11.4, 8.2, 5]) { way(w, '#f2e6ea'); way(w - .32, w % 2 > 1 ? '#a8404c' : '#b24a54'); } way(2, '#0a06203a');
        })}), 0, -.32, 0);
        const ads = [['BIG BONK', '#7a4fd0', '#fff'], ['RAM COLA', '#e02a4c', '#fff'], ['BUMP TIRES', '#ffc62e', '#20243a'], ['GOAL GUM', '#14a37a', '#fff']].map(([t, a, b]) => glow(0xe2e8f2, {map: paint(512, 90, g => { lay(g, 512, 90, a, t, 68, b); const l = g.createLinearGradient(0, 0, 0, 90); l.addColorStop(0, '#ffffff38'); l.addColorStop(.5, '#ffffff00'); l.addColorStop(1, '#00000030'); g.fillStyle = l; g.fillRect(0, 0, 512, 90); })}));
        walls(map, {set: 'field', paints: map.sides.map(s => of(s.x + s.ux * s.len / 2)), more(g, long, i) { // each half of the field has a line in the color of its team
          if (long > 9) for (let k = 0, n = Math.floor(long / 5); k < n; k++) { const q = group((k + .5 - n / 2) * long / n, .12, 0, g); q.rotation.y = Math.PI; q.scale.set(1, .72, 1); put('field', 'ad', 0xffffff, 0, 0, 0, q); mesh(new THREE.PlaneGeometry(3.74, .79), ads[(k + i) % 4], 0, .74, .652, q); }
        }});
        // the goals: posts in the color of the team, and a net that you can see through
        const net = new THREE.MeshBasicMaterial({map: paint(128, 128, g => { g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = 4; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); for (let j = 0; j <= 128; j += 32) { g.beginPath(); g.arc(i, j, 4.5, 0, 7); g.fill(); } } }), transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false}); net.map.wrapS = net.map.wrapT = THREE.RepeatWrapping;
        const sheet = (w, h) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 2.4, u.getY(i) * h / 2.4); return q; }, goals = group(), high = 5.6, wide = half * 2 + .6;
        for (const s of [1, -1]) {
          const g = group(s * line, 0, 0, goals), c = of(s), tilt = Math.atan2(high - 3, deep), slope = Math.hypot(deep, high - 3); if (s < 0) g.rotation.y = Math.PI;
          for (const q of [1, -1]) {
            put('field', 'gpost', c, 0, 0, q * (half + .3), g); put('field', 'gpipe', c, deep, 1.5, q * (half + .3), g).rotation.z = Math.PI / 2; mesh(sheet(deep, 3), net, deep / 2, 1.5, q * (half + .3), g);
            for (const k of [.25, .75]) { const o = put('field', 'gpipe', c, deep * k, high - (high - 3) * k, q * (half + .3), g); o.rotation.z = -tilt; o.scale.x = slope / 6; }
          }
          for (let k = 0; k < 4; k++) { const o = put('field', 'gbar', c, 0, high, (k - 1.5) * wide / 4, g); o.rotation.y = Math.PI / 2; o.scale.x = wide / 4 / 5.3; }
          for (let k = 0; k < 7; k++) { const o = put('field', 'gpipe', c, deep, 3, (k - 3) * wide / 7, g); o.rotation.y = Math.PI / 2; o.scale.x = wide / 7 / 3; }
          mesh(sheet(wide, slope).rotateX(UP).rotateY(Math.PI / 2), net, deep / 2, (high + 3) / 2, 0, g).rotation.z = -tilt;
        }
        fuse(goals);
        // stands on all four sides: two long ones with a roof, and a low one behind each goal. x runs along the stand, z to the field
        const P = [], stand = group(), band = paint(1024, 64, g => { g.fillStyle = '#071028'; g.fillRect(0, 0, 1024, 64); g.font = `700 46px ${FONT}`; g.textBaseline = 'middle'; [['GOAL GOAL GOAL', '#fff14a', 24], ['★', '#22c8ff', 420], ['HIT THAT BALL', '#ffffff', 490], ['★', '#ff2a85', 880]].forEach(([t, c, x]) => { g.fillStyle = c; g.fillText(t, x, 35); }); }); band.wrapS = THREE.RepeatWrapping; const bandM = glow(0xffffff, {map: band});
        const tier = (x, z, turn, rows, long, tint) => {
          const g = group(x, 0, z, stand); g.rotation.y = turn; const n = Math.round(long / 3.5), w = long / n, m = Math.round(long / 4), at = (u, v) => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)];
          for (let k = 0; k < m; k++) { const u = (k + .5 - m / 2) * long / m; put('field', 'ledge', tint(u), u, 0, 1.68, g).scale.x = long / m / 4; }
          const q = new THREE.PlaneGeometry(long, 1.5), uv = q.attributes.uv; for (let k = 0; k < 4; k++) uv.setX(k, uv.getX(k) * long / 24); mesh(q, bandM, 0, 1.5, 1.72, g);
          for (let r = 0; r < rows; r++) {
            const y = 1.2 + r * 1.75, v = -r * 2.7; for (const s of [1, -1]) put('field', 'flank', tint(s), s * long / 2, y + 1.2, v, g).rotation.y = s > 0 ? 0 : Math.PI;
            for (let j = 0; j < n; j++) {
              const u = (j + .5 - n / 2) * w, way = n > 9 && Math.min(j, n - 1 - j) === 5; put('field', way ? 'stairs' : 'seats', tint(u), u, y, v, g).scale.x = w / 3.5; if (way) continue;
              for (const e of [-.25, .25]) if (Math.random() < .84) { const [a, b] = at(u + e * w, v); P.push([a, y + .4, b, j * 1.4 + e * 2.8 + r, tint(u) === TEAM[0] ? 0 : 1, turn]); }
            }
          }
          mesh(box(long, rows * 1.75 + 1.4, .3), F(0x26325f), 0, rows * .875, -rows * 2.7 + 1.2, g); return g;
        };
        for (const s of [1, -1]) {
          const g = tier(0, s * 31, s > 0 ? Math.PI : 0, 6, 78, u => of(-s * u)); // the blue half of a stand is at +x
          for (let k = 0; k < 12; k++) put('field', 'roof', of(-s * (k - 5.5)), (k - 5.5) * 6.5, 0, -15.6, g); for (let k = 0; k < 13; k++) put('field', 'column', of(-s * (k - 5.9)), (k - 6) * 6.44, -.3, -15.4, g);
          tier(s * 46.5, 0, -s * Math.PI / 2, 3, 28, () => of(s));
          for (const x of [1, -1]) put('field', 'bench', of(x), x * 19, -.3, s * 25.6, stand).rotation.y = s > 0 ? Math.PI : 0;
        }
        // light masts in the corners, and a big screen behind each goal
        const halo = glow(0xfff4cf, {map: disc, ...add, opacity: .5}); for (const x of [1, -1]) for (const z of [1, -1]) { const g = group(x * 47, 0, z * 30, stand); g.rotation.y = Math.atan2(-x * 47, -z * 30); for (let k = 0; k < 4; k++) put('field', 'mast', 0xffffff, 0, k * 6 - .6, -.9, g); const h = group(0, 25, 0, g); h.rotation.x = .3; put('field', 'head', 0xffffff, 0, 0, 0, h); mesh(new THREE.PlaneGeometry(26, 20), halo, 0, 0, .9, h); }
        const show = paint(1024, 384, g => {
          const l = g.createLinearGradient(0, 0, 0, 384); l.addColorStop(0, '#16246a'); l.addColorStop(1, '#070b22'); g.fillStyle = l; g.fillRect(0, 0, 1024, 384);
          for (const [x, c] of [[0, '#22c8ff'], [1024, '#ff2a85']]) { const q = g.createRadialGradient(x, 384, 0, x, 384, 520); q.addColorStop(0, c + 'b0'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 1024, 384); }
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 176px ${FONT}`; g.fillStyle = '#05081c'; g.fillText('BUMPER BALL', 520, 178, 940); g.fillStyle = '#fff14a'; g.fillText('BUMPER BALL', 512, 168, 940); g.font = `700 56px ${FONT}`; g.fillStyle = '#ffffff'; g.fillText('FIRST TO 3 GOALS', 512, 306);
          g.fillStyle = '#00000026'; for (let y = 0; y < 384; y += 6) g.fillRect(0, y, 1024, 2);
        });
        for (const s of [1, -1]) { const g = group(s * 54.5, 12.2, 0, stand); g.rotation.y = -s * Math.PI / 2; put('field', 'screen', of(s), -6.25, 0, 0, g); put('field', 'screen', of(s), 6.25, 0, 0, g).rotation.z = Math.PI; board(23.9, 8.8, show, 0, 0, .25, g); for (const q of [9, -9]) put('field', 'column', of(s), q, -19.8, -.6, g); }
        fuse(stand);
        // the city behind it, with lights in the windows
        const town = paint(2048, 128, g => { for (const [n, c, low, tall] of [[70, '#2b2a5c', 40, 62], [90, '#141a3c', 18, 52]]) for (let i = 0; i < n; i++) { const w = 2048 / n * 1.15, x = i * 2048 / n, h = low + (i * 37 % 17) / 16 * tall; g.fillStyle = c; g.fillRect(x, 128 - h, w, h); if (i % 5 === 2) g.fillRect(x + w / 2 - 1, 118 - h, 2, 10); for (let a = 3; a < w - 5; a += 5) for (let b = 5; b < h - 6; b += 7) if ((i * 31 + a * 7 + b * 13) % 11 < 3) { g.fillStyle = (a + b + i) % 4 ? '#ffd98a' : '#8fd0ff'; g.fillRect(x + a, 128 - h + b, 2, 3); } } }); town.wrapS = THREE.RepeatWrapping; town.repeat.x = 2;
        mesh(new THREE.CylinderGeometry(160, 160, 30, 32, 1, true), glow(0xffffff, {map: town, transparent: true, side: THREE.BackSide, depthWrite: false}), 0, 12, 0);
        // the people, in the shirts of their team: three out of four sit, the others have their arms up
        const O = new THREE.Object3D(), K = new THREE.Color(), crowd = [[], []]; P.forEach((p, i) => crowd[i * 7 % 4 ? 0 : 1].push(p));
        const fans = crowd.map((l, k) => { const q = put('field', k ? 'fanb' : 'fan'), o = new THREE.InstancedMesh(q.geometry, q.material, l.length); o.frustumCulled = false; q.parent.remove(q); land(o); l.forEach((p, i) => o.setColorAt(i, K.set((p[4] ? [0xff2a85, 0xff6aa8, 0xc41a62, 0xff4f9a] : [0x22c8ff, 0x1f6fe0, 0x2a9ad8, 0x6fdcff])[i * 7 % 4]).convertSRGBToLinear())); return o; });
        let joy = [0, 0], was = -1; // who jumps now, after a goal of its team
        const cheer = now => crowd.forEach((l, k) => { l.forEach((p, i) => { const j = joy[p[4]]; O.position.set(p[0], p[1] + Math.max(0, Math.sin(now * (2.4 + j * 6) + p[3])) * (.16 + j * .9), p[2]); O.rotation.y = p[5]; O.updateMatrix(); fans[k].setMatrixAt(i, O.matrix); }); fans[k].instanceMatrix.needsUpdate = true; }); cheer(0);
        return {posts: [], fog: 0x2a3566, light: [0xfff4e4, 0x5a7a72, 1, 0xffffff, .55], line: [0x1c5a2c, .5], tick(S, dt, now) {
          joy = joy.map(v => Math.max(0, v - dt * .4)); if (S.mode === 'ball' && S.game.n !== was) { if (S.game.n > was && was >= 0 && S.ball) joy[S.ball.x > 0 ? 1 : 0] = 1; was = S.game.n; }
          cheer(now); band.offset.x = now * .06 % 1;
        }};
      },
      /* ---------- PAINT YARD: the yard of a paint factory, pale concrete between giant paint cans ---------- */
      yard(map) {
        const W = span(), BLUE = 0x22c8ff, PINK = 0xff2a85, all = [0xffcf3a, 0x8a5cf0, 0x3fbf68, 0xff8a2a];
        sky([[0, '#2f7fd6'], [.35, '#6fb4ee'], [.5, '#dff2ff'], [.56, '#b9c4d4']]);
        floor(map, g => { // big slabs, and a colored patch where each team starts
          for (let x = -W; x < W; x += 6) for (let z = -W; z < W; z += 6) { g.fillStyle = ['#c9ced8', '#c2c8d3', '#cfd3dc'][Math.abs(x * 7 + z * 3) / 6 % 3 | 0]; g.fillRect(x, z, 6, 6); g.strokeStyle = '#9aa3b4'; g.lineWidth = .1; g.strokeRect(x, z, 6, 6); }
          for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#ffffff30' : '#5a647826'; g.fillRect((i * .618 % 1 - .5) * 2 * W, (i * .381 % 1 - .5) * 2 * W, .3, .2); }
          map.bases.forEach(([x, z], i) => { g.strokeStyle = i ? '#ff2a85' : '#22c8ff'; g.lineWidth = .5; g.beginPath(); g.arc(x, z, 9, 0, 7); g.stroke(); }); circle(g, 5, '#ffffffcc', .3);
        });
        ground(F(0x8b95a8)); walls(map, {paints: [0xf2f4f8, 0xe2e6ee], foot: 0x4a5670, top: 0xffcf3a, post: 0x4a5670});
        ramps(map, 0x5a6a8c, 0x868e9e); const high = decks(map, 0x5a6a8c, 0x868e9e, 0xffcf3a), posts = map.posts.map((p, i) => post(p, all[i % 4], all[(i + 1) % 4])), stuff = group();
        for (const [x, z, w, d] of map.boxes) { mesh(box(w, 1.3, d), F(0x5a6a8c), x, .65, z, stuff); mesh(box(w + .12, .16, d + .12), G(0xffcf3a), x, 1.36, z, stuff); for (const q of [-.3, 0, .3]) { const c = all[Math.round(q * 3 + 1 + (z > 0 ? 1 : 0))]; mesh(cyl(.7, .7, 1, 14), F(0xe8ecf4), x + q * w, 1.9, z, stuff); mesh(cyl(.72, .72, .5, 14), F(c), x + q * w, 1.9, z, stuff); } }
        // a giant can: a tin with a colored band, paint up to the rim and drips down the side
        const can = (x, z, s, c) => { const g = group(x, -.6, z, stuff); mesh(cyl(5 * s, 5 * s, 11 * s, 24), F(0xd8dee8), 0, 5.5 * s, 0, g); mesh(cyl(5.08 * s, 5.08 * s, 5 * s, 24), F(c), 0, 5 * s, 0, g); mesh(new THREE.TorusGeometry(5 * s, .3 * s, 6, 28).rotateX(UP), F(0xffffff), 0, 11 * s, 0, g); mesh(cyl(4.7 * s, 4.7 * s, .2, 24), G(c), 0, 11.1 * s, 0, g); for (let i = 0; i < 7; i++) { const a = i * .9, l = (1.5 + i * 37 % 5 * .5) * s; mesh(cyl(.5 * s, .5 * s, l, 8), G(c), Math.sin(a) * 5 * s, 11 * s - l / 2, Math.cos(a) * 5 * s, g); } };
        for (const s of [1, -1]) { const c = s > 0 ? BLUE : PINK; can(s * 55, 0, 1.5, c); can(s * 52, 21, .9, c); can(s * 52, -21, .9, c); can(s * 30, -46, 1, all[s + 1]); can(s * 11, -50, 1.3, all[s + 2]); can(s * 30, 48, .8, all[2 - s]); can(s * 46, 42, 1, all[1 - s]); }
        // the factory behind it, with a saw-tooth roof
        for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 20; mesh(box(20, 16, 14), F(i % 2 ? 0xc4604a : 0xb5533f), x, 7, s * 78, stuff); const roof = mesh(box(19.6, 1, 15), F(0x4a5670), x, 18, s * 78, stuff); roof.rotation.z = .3; mesh(box(12, 4, .3), G(0xcfefff), x, 8, s * 70.8, stuff); } fuse(stuff);
        const sign = paint(512, 128, g => { lay(g, 512, 128, '#20243a', 'PAINT YARD', 84, '#ffcf3a'); g.fillStyle = '#22c8ff'; g.fillRect(0, 0, 256, 10); g.fillStyle = '#ff2a85'; g.fillRect(256, 0, 256, 10); });
        for (const s of [1, -1]) { const g = group(0, 20, s * 66); g.rotation.y = s > 0 ? Math.PI : 0; board(36, 9, sign, 0, 0, 0, g); }
        return {posts, fog: 0xbcd6ee, light: [0xffffff, 0xa4b0c4, 1, 0xfff4dc, .6], tick(S, dt) { high(S, dt); }};
      },
      /* ---------- SKY FAIR: a round fair on top of the clouds, with a big stage in the middle ---------- */
      sky(map) {
        const W = span(), all = [0xff8ac2, 0xffd166, 0x7fd8ff, 0xb79cff];
        sky([[0, '#3f6fe0'], [.35, '#86b8ff'], [.5, '#ffe3f2'], [.56, '#fff6fb'], [1, '#dfeaff']]);
        floor(map, g => { // sun rays in soft colors
          for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#f3ead8' : '#e6dcf0'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 44, i / 24 * TAU, (i + 1.03) / 24 * TAU); g.fill(); }
          circle(g, 29, '#ffffffcc', .4); circle(g, 20, '#c9b8e6', .3); for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; star(g, Math.sin(a) * 31.5, Math.cos(a) * 31.5, .8, '#d8b45a'); }
          map.bases.forEach(([x, z], i) => { g.strokeStyle = i ? '#ff2a85' : '#22c8ff'; g.lineWidth = .5; g.beginPath(); g.arc(x, z, 9, 0, 7); g.stroke(); });
        });
        walls(map, {paints: [0xfff4fa, 0xe8dcff], foot: 0x8f7cc8, top: 0xffd166, post: 0x8f7cc8}); ramps(map, 0x8f7cc8, 0x9c90a0); const high = decks(map, 0x9d8ad6, 0x9c90a0, 0xff8ac2), posts = map.posts.map((p, i) => post(p, all[i], all[(i + 1) % 4]));
        // clouds all around and below, balloons, tents on their own clouds, and two big wheels
        const puffs = group(), white = F(0xffffff), pale = F(0xe6eefc); ringed(18, (x, z, a, i) => cloud(x * (52 + i % 3 * 9), -6 - i % 2 * 3, z * (52 + i % 3 * 9), 1.3 + i % 3 * .3, i % 2 ? white : pale, puffs)); ringed(12, (x, z, a, i) => cloud(x * 110, 8 + i % 4 * 9, z * 110, 2.2, white, puffs)); mesh(new THREE.PlaneGeometry(420, 420).rotateX(UP), pale, 0, -14, 0, puffs);
        ringed(8, (x, z, a, i) => { const r = 50, g = group(x * r, 0, z * r, puffs); mesh(cyl(4.4, 4.4, 4, 12), F(i % 2 ? 0xffffff : 0xfff0d8), 0, 0, 0, g); mesh(new THREE.ConeGeometry(5.4, 4.4, 12), F(all[i % 4]), 0, 4.2, 0, g); mesh(ball(.5, 8), G(0xffd166), 0, 6.7, 0, g); }, .5); fuse(puffs);
        const fly = Array.from({length: 5}, (_, i) => { const g = group(); mesh(new THREE.SphereGeometry(4, 14, 12), F(all[i % 4]), 0, 0, 0, g).scale.y = 1.15; mesh(cyl(.9, .7, 1.2, 8), F(0x9a6a3c), 0, -7, 0, g); for (const s of [1, -1]) mesh(box(.1, 3.4, .1), F(0xffffff), s * .7, -5, 0, g); fuse(g, true); return g; });
        const turn = [1, -1].map(s => bigWheel(s * 30, 16, s * 74, 15, all, 0xff8ac2, 0x8f7cc8));
        return {posts, fog: 0xe6ecff, light: [0xffffff, 0xd8c8e8, 1, 0xfff0dc, .55], tick(S, dt, now) { high(S, dt); for (const f of turn) f(now); fly.forEach((g, i) => { const a = now * .03 + i * 1.257; g.position.set(Math.sin(a) * 66, 20 + i * 3 + Math.sin(now * .5 + i), Math.cos(a) * 66); }); }};
      },
      /* ---------- CANAL WORKS: an empty canal between two high banks, with old brick works around it ---------- */
      canal(map) {
        const W = span(), BRICK = 0xb5604a, STONE = 0x8a8070;
        sky([[0, '#2a7fb8'], [.35, '#7cc0e0'], [.5, '#fdeccb'], [.56, '#c9b08c']]);
        floor(map, g => { // the bed of the canal: wet stones, with a line where the water was
          for (let z = -W; z < W; z += 2) for (let x = -W; x < W; x += 4) { const o = z / 2 % 2 ? 2 : 0; g.fillStyle = ['#a9b4b0', '#a0aca9', '#b2bbb5'][Math.abs(x * 3 + z * 5) % 3]; g.fillRect(x + o, z, 3.9, 1.9); }
          g.fillStyle = '#6aa7a040'; g.fillRect(-9, -W, 18, W * 2); for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? '#ffffff22' : '#4a6a5a30'; g.fillRect((i * .618 % 1 - .5) * 32, (i * .381 % 1 - .5) * 60, .8, .2); }
        });
        ground(F(0x7fa05a)); walls(map, {paints: [0xe8dcc4, 0xdccdb0], foot: 0x8a5a48, top: 0x3fb8a8, post: 0x5a4a44}); ramps(map, 0x8a5a48, STONE); const high = decks(map, BRICK, STONE, 0x3fe0cc), posts = map.posts.map((p, i) => post(p, i ? 0xffb03a : 0x3fe0cc, i ? 0xc4503c : 0x2a8a80));
        // brick works with chimneys behind both banks, trees, and water where the canal goes on
        const town = group(); for (const s of [1, -1]) {
          for (let i = 0; i < 5; i++) { const z = (i - 2) * 17, h = 9 + i * 7 % 5; mesh(box(13, h, 14), F(i % 2 ? 0xa8543f : BRICK), s * 56, h / 2 - .6, z, town); const r = mesh(new THREE.ConeGeometry(10.4, 5, 4), F(0x5a4a5a), s * 56, h + 1.9, z, town); r.rotation.y = Math.PI / 4; for (const q of [-4, 0, 4]) mesh(box(.3, 2.4, 2), G(0xffe9a8), s * 49.4, h * .62, z + q, town); }
          for (const z of [-26, 9]) { mesh(cyl(1.5, 2.3, 30, 10), F(0x9a4a3a), s * 68, 14, z, town); mesh(cyl(1.8, 1.8, 1.4, 10), F(0xf2e6d2), s * 68, 28, z, town); }
          mesh(box(32, .2, 90), F(0x3f9fb4), 0, -.3, s * 78, town); for (const q of [1, -1]) { mesh(box(3, 4, 90), F(BRICK), q * 17.5, 1, s * 78, town); for (let i = 0; i < 4; i++) tree(q * (25 + i % 2 * 5), s * (42 + i * 11), 1.3, town); }
          const boat = group(s * 5, 0, s * 52, town); mesh(box(5, 1.8, 13), F(s > 0 ? 0x2a6ab0 : 0xb03a5a), 0, .6, 0, boat); mesh(box(3.6, 2, 5), F(0xfff3dc), 0, 2.4, s * 2, boat); mesh(box(4.2, .3, 5.6), F(0x3a3040), 0, 3.5, s * 2, boat);
        } fuse(town);
        // the lock gates: a striped door that comes up out of the floor, between two posts with a lamp: green is open, red is shut
        const H = root.CartHeight, stripes = paint(256, 64, g => { g.fillStyle = '#ffcf3a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#20243a'; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 16, 64); g.lineTo(i * 32 + 48, 0); g.lineTo(i * 32 + 32, 0); g.fill(); } }), doorM = new THREE.MeshLambertMaterial({map: stripes});
        const locks = map.locks.sets.flat().map(i => {
          const r = map.ramps[i], [x, z] = H.gateOf(r), g = group(x, 0, z), lamp = glow(0x4dff9a), wide = r[4] ? r[3] : r[2]; g.rotation.y = Math.atan2(r[4], r[5]);
          for (const s of [1, -1]) { mesh(box(.5, 2.7, .7), flat(0x5a4a44), s * (wide / 2 + .1), 1.35, 0, g); mesh(ball(.36, 10), lamp, s * (wide / 2 + .1), 2.95, 0, g); }
          return {i, lamp, up: 0, door: mesh(box(wide - .3, 2.4, .5), doorM, 0, 1.2, 0, g)};
        });
        locks.forEach(g => g.door.geometry.translate(0, 1.2, 0));
        return {posts, fog: 0xdccfb4, light: [0xfff4e0, 0x8a8a74, 1, 0xffe0b0, .65], tick(S, dt) {
          high(S, dt); const L = map.locks, no = H.shut('canal', S.t), soon = L.every - S.t % L.every < L.bell && S.t * 4 % 1 < .5; // all lamps blink while the bell rings
          for (const g of locks) { const on = no.includes(g.i); g.up += ((on ? 1 : 0) - g.up) * Math.min(1, dt * 9); g.door.position.y = g.up * 2.35 - 2.4; g.door.visible = g.up > .02; g.lamp.color.setHex(soon ? 0xffcf3a : on ? 0xff3355 : 0x4dff9a); }
        }};
      },
      toys(map) {
        const RED = 0xf0483e, BLUE = 0x3f8cf0, YELLOW = 0xffcf3a, GREEN = 0x3fbf68, CREAM = 0xfff3dc, all = [RED, YELLOW, BLUE, GREEN];
        sky([[0, '#6fb8ea'], [.34, '#a5d8f5'], [.47, '#dff3fb'], [.5, '#fff3d6'], [.53, '#f3d9a8']]);
        floor(map, g => { asphalt(g, map, '#6a6f8c', '#747a99', '#fff3dc'); for (const {on, disc: q} of map.zones) if (on === 'wet') { g.fillStyle = '#5ec6ee'; g.beginPath(); g.arc(q[0], q[1], q[2], 0, 7); g.fill(); g.lineWidth = .3; g.strokeStyle = '#e4f8ff'; g.stroke(); g.fillStyle = '#ffffff90'; for (const [a, b, r] of [[-1.4, -1, .8], [1.3, .9, .5], [.4, -2.2, .4]]) { g.beginPath(); g.arc(q[0] + a, q[1] + b, r, 0, 7); g.fill(); } } });
        // the carpet: soft green, with a pattern of dots and stars
        const rug = paint(512, 512, g => { g.fillStyle = '#7ccf8a'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 64; i++) { const x = (i % 8 + .5 + (i >> 3) % 2 * .5) * 64, y = ((i >> 3) + .5) * 64; if (i % 3) { g.fillStyle = i % 2 ? '#93dc9c' : '#6bc07b'; g.beginPath(); g.arc(x % 512, y, 15, 0, 7); g.fill(); } else star(g, x % 512, y, 20, '#ffe38a'); } }); rug.wrapS = rug.wrapT = THREE.RepeatWrapping; rug.repeat.set(7, 7); ground(new THREE.MeshBasicMaterial({map: rug}));
        ramps(map, BLUE, YELLOW); const posts = map.posts.map((p, i) => post(p, all[i % 4], all[(i + 1) % 4]));
        walls(map, {paints: all, foot: 0x5a4a78, top: CREAM, post: 0x5a4a78, high: 1.1, more(g, long, i) { const n = Math.max(1, Math.floor(long / 1.5)); for (let k = 0; k < n; k++) mesh(cyl(.3, .3, .26, 8), F(all[i % 4]), ((k + .5) / n - .5) * long, 1.3, 0, g); }});
        const low = group(), high = group(), brick = (x, y, z, w, d, h, c, p, turn = 0) => { const g = group(x, y, z, p); g.rotation.y = turn; mesh(box(w, h, d), F(c), 0, h / 2, 0, g); for (let a = 0; a < Math.round(w / 2); a++) for (let b = 0; b < Math.round(d / 2); b++) mesh(cyl(.55, .55, .4, 8), F(c), a * 2 + 1 - w / 2, h + .2, b * 2 + 1 - d / 2, g); };
        scatter(map, 210, 3, 7.5, 7, 46, (x, z, i) => i % 3 ? mesh(ball(.55 + i % 4 * .12, 8), F(all[i % 4]), x, -.05, z, low) : brick(x, -.6, z, 4, 2, 1.1, all[i % 4], low, i));
        // towers of blocks with letters, crayons, and a big ball
        const letters = 'RACETOYSBUMP'.split('').map((t, i) => glow(0xffffff, {map: paint(64, 64, g => { g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 64, 64); g.lineWidth = 9; g.strokeStyle = '#' + all[i % 4].toString(16).padStart(6, '0'); g.strokeRect(4, 4, 56, 56); g.fillStyle = g.strokeStyle; g.font = `700 42px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 32, 35); })}));
        scatter(map, 150, 15, 90, 15, 105, (x, z, i) => {
          if (Math.abs(Math.hypot(x / 72, z / 62) - 1) < .17) return; // the train drives here
          const g = group(x, -.6, z, high); g.rotation.y = Math.atan2(-x, -z) + (i % 5 - 2) * .15;
          if (i % 4 === 0) for (let k = 0; k < 1 + i % 3; k++) mesh(box(8, 8, 8), letters[(i + k * 5) % 12], (k % 2) * 1.4, 4 + k * 8, 0, g).rotation.y = k * .3;
          else if (i % 4 === 1) for (let k = 0; k < 3; k++) { const c = all[(i + k) % 4], h = 13 + (i + k * 7) % 9; mesh(cyl(1.5, 1.5, h, 8), F(c), k * 3.6 - 3.6, h / 2, k % 2 * 2, g); mesh(new THREE.ConeGeometry(1.3, 3, 8), F(c), k * 3.6 - 3.6, h + 1.5, k % 2 * 2, g); mesh(cyl(1.55, 1.55, h * .5, 8), F(CREAM), k * 3.6 - 3.6, h * .45, k % 2 * 2, g); }
          else if (i % 4 === 2) for (let k = 0; k < 4; k++) brick(k % 2 * 1.5 - .7, k * 3, 0, 10 - k % 2 * 2, 4, 3, all[(i + k) % 4], g);
          else { mesh(ball(5, 16), F(all[i % 4]), 0, 5, 0, g); mesh(new THREE.TorusGeometry(5, .7, 6, 24), F(CREAM), 0, 5, 0, g); mesh(ball(1.3), F(YELLOW), 0, 9.4, 0, g); }
        }); fuse(low); fuse(high);
        // a wooden train that drives around everything
        const wagons = [0, 1, 2, 3, 4].map(i => { const g = group(), c = F(all[i % 4]); mesh(box(4, .7, 6.4), F(0xc58a52), 0, 1.3, 0, g); for (const a of [1, -1]) for (const b of [2, -2]) mesh(cyl(1, 1, .6, 12).rotateZ(Math.PI / 2), F(0x5a4a78), a * 2, 1, b, g); if (i) { mesh(box(3.6, 2.6, 5.4), c, 0, 2.9, 0, g); for (const [a, k] of [[1, 1], [-1, 2], [0, 3]]) mesh(ball(1.1), F(all[(i + k) % 4]), a, 4.5, a * 1.4, g); } else { mesh(cyl(1.6, 1.6, 4.2, 14).rotateX(Math.PI / 2), c, 0, 3.2, 1, g); mesh(box(3.8, 4.8, 2.4), F(BLUE), 0, 4, -2, g); mesh(box(4.4, .5, 3), F(YELLOW), 0, 6.6, -2, g); mesh(cyl(.9, .5, 2.2, 10), F(YELLOW), 0, 5.6, 2, g); } fuse(g, true); return g; });
        const rail = mesh(new THREE.RingGeometry(70.6, 73.4, 96).rotateX(UP), flat(0xc58a52), 0, -.5, 0); rail.scale.set(1, 1, .86);
        const soft = new THREE.MeshBasicMaterial({color: 0xffffff, fog: false}), clouds = group(); for (let i = 0; i < 9; i++) { const a = i * 2.4; cloud(Math.sin(a) * 140, 48 + i % 3 * 14, Math.cos(a) * 140, 1.6 + i % 3 * .5, soft, clouds); } fuse(clouds);
        return {posts, fog: 0xcdeaf5, light: [0xffffff, 0xb8c49a, 1.05, 0xfff0cc, .7], tick(S, dt, now) { wagons.forEach((g, i) => { const a = now * .1 - i * .105; g.position.set(Math.sin(a) * 72, -.6, Math.cos(a) * 62); g.rotation.y = Math.atan2(Math.cos(a) * 72, -Math.sin(a) * 62); }); }};
      },

      /* ---------- CANYON JUMP: a road high on the rocks, with three gaps to jump, at the end of a hot day ---------- */
      canyon(map) {
        const DEEP = 16, ROCK = [0xc8643a, 0xb5532f, 0xda7a48], SAND = 0xe8a868, DARK = 0x7a3524, GREEN = 0x4f8f55;
        sky([[0, '#3a4fa0'], [.28, '#8a78c0'], [.42, '#f09a7a'], [.485, '#ffcf86'], [.505, '#ffe6b0'], [.53, '#b5603c']]);
        floor(map, g => { asphalt(g, map, '#8a5a48', '#96654f', '#ffe0a8'); for (const [x, z, w, d] of map.pits) { g.fillStyle = '#ffd23a'; g.fillRect(x - w / 2 - (w > d ? 0 : 1), z - d / 2 - (w > d ? 1 : 0), w + (w > d ? 0 : 2), d + (w > d ? 2 : 0)); } });
        mesh(new THREE.PlaneGeometry(420, 420).rotateX(UP), new THREE.MeshBasicMaterial({map: paint(1024, 1024, g => { g.fillStyle = '#c97a48'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 500; i++) { g.fillStyle = ['#d98a54', '#b96a3e', '#e09a62'][i % 3]; g.beginPath(); g.ellipse(i * 197 % 1024, i * 331 % 1024, 14 + i % 30, 6 + i % 12, i, 0, 7); g.fill(); } g.lineCap = 'round'; for (const [c, w] of [['#e8c080', 58], ['#3fb0c0', 38], ['#7fd8dc', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-20, 420); g.bezierCurveTo(300, 380, 420, 640, 560, 540); g.bezierCurveTo(700, 440, 800, 620, 1050, 560); g.stroke(); } })}), 0, -DEEP, 0);
        pits(map, 0xb5532f, null); ramps(map, DARK, 0xffb84a); const posts = map.posts.map(p => post(p, 0xffb03a, 0xe0483c));
        walls(map, {paints: [0xe0d0b8, 0xd8c0a0], foot: DARK, top: 0xffb03a, post: DARK, high: 1.1, more(g, long) { const n = Math.max(1, Math.round(long / 3)); for (let k = 0; k < n; k++) mesh(box(.35, 1.9, .5), F(DARK), ((k + .5) / n - .5) * long, .7, .35, g); }});
        // the rock under the road, in layers
        const rock = group(); map.sides.forEach((_, i) => { const {g, long} = outside(map, i, .6, rock); for (let k = 0; k < 4; k++) mesh(box(long + .5, DEEP / 4 + .05, 1 + k * .5), F(ROCK[(k + (i >> 2)) % 3]), 0, -.5 - (k + .5) * DEEP / 4, k * .25, g); });
        for (const [x, z, w, d] of map.pits) for (const s of [1, -1]) mesh(w < d ? box(.5, DEEP, d) : box(w, DEEP, .5), F(DARK), x + (w < d ? s * (w / 2 + .3) : 0), -DEEP / 2 - .1, z + (w < d ? 0 : s * (d / 2 + .3)), rock);
        // tables of rock with cacti: low ones near the road, high ones far away
        const mesa = (x, z, r, top, i) => { const g = group(x, -DEEP, z, rock), h = top + DEEP; for (let k = 0; k < 4; k++) { const m = mesh(cyl(r * (1 - k * .06), r * (1.05 - k * .06), h / 4 + .05, 9), F(ROCK[(i + k) % 3]), 0, (k + .5) * h / 4, 0, g); m.rotation.y = i + k * .3; } mesh(cyl(r * .8, r * .83, .3, 9), F(SAND), 0, h + .1, 0, g).rotation.y = i; };
        const cactus = (x, y, z, s) => { const c = F(GREEN); mesh(cyl(.4 * s, .45 * s, 4 * s, 7), c, x, y + 2 * s, z, rock); for (const q of [1, -1]) { mesh(box(1.1 * s, .45 * s, .45 * s), c, x + q * .7 * s, y + (1.6 + q * .4) * s, z, rock); mesh(cyl(.28 * s, .28 * s, 1.5 * s, 6), c, x + q * 1.2 * s, y + (2.2 + q * .4) * s, z, rock); } };
        scatter(map, 90, 6, 14, 10, 60, (x, z, i, far) => { mesa(x, z, Math.min(5, far - 2.5), -2 - i % 3, i); if (i % 2) cactus(x, -2 - i % 3, z, .55); });
        scatter(map, 130, 22, 100, 20, 120, (x, z, i, far) => { const r = 6 + i % 4 * 2.5, top = 4 + i * 7 % 13 + far * .12; mesa(x, z, r, top, i); if (i % 3 === 0) cactus(x, top, z, 1.6); });
        // arches of rock over the road, high enough to drive under, one at each jump
        for (const [x, z, w, d] of map.pits) { const g = group(x, 0, z, rock), a = Math.max(w, d) / 2 + 3; if (w < d) g.rotation.y = Math.PI / 2; for (const s of [1, -1]) mesh(cyl(1.6, 2.4, DEEP + 11, 7), F(ROCK[1]), s * a, (11 - DEEP) / 2, 0, g); mesh(box(a * 2 + 4, 2.6, 3.4), F(ROCK[0]), 0, 11.2, 0, g); mesh(box(a * 2 - 1, .8, 2.6), F(ROCK[2]), 0, 12.8, 0, g); for (const s of [1, -1]) board(10, 2, paint(320, 64, q => lay(q, 320, 64, '#3a1a14', 'JUMP', 52, '#ffd23a')), 0, 11.2, s * 1.75, g).rotation.y = s < 0 ? Math.PI : 0; }
        fuse(rock);
        mesh(new THREE.CircleGeometry(15, 40).rotateY(Math.PI), glow(0xfff0c0), 0, 14, 170); mesh(new THREE.PlaneGeometry(100, 100).rotateY(Math.PI), glow(0xffa050, {...add, map: disc, opacity: .55}), 0, 14, 168);
        const birds = [0, 1, 2, 3].map(i => { const g = group(), m = new THREE.MeshBasicMaterial({color: 0x3a1a20, side: THREE.DoubleSide}); for (const s of [1, -1]) mesh(new THREE.PlaneGeometry(2.4, .7).rotateX(UP), m, s * 1.1, .2, 0, g).rotation.z = s * .3; return g; });
        return {posts, fog: 0xe8a070, light: [0xffe2c4, 0x9a5a48, .95, 0xffc890, .75], tick(S, dt, now) { birds.forEach((g, i) => { const a = now * .12 + i * 1.6, r = 26 + i * 9; g.position.set(Math.sin(a) * r, 24 + i * 3, Math.cos(a) * r); g.rotation.y = a + Math.PI / 2; }); }};
      },

      /* ---------- FROST PASS: a mountain road at night, with frozen bends under northern lights ---------- */
      frost(map) {
        const SNOW = 0xe6f2ff, BLUE = 0x9cc8ee, STONE = 0x5a6c94, LAMP = 0xffd98a;
        sky([[0, '#050a26'], [.3, '#0d2352'], [.44, '#1f5078'], [.5, '#5fa0b0'], [.53, '#c8e4f0']]);
        floor(map, g => { asphalt(g, map, '#4a5878', '#54638a', '#dceeff'); }); ground(new THREE.MeshLambertMaterial({color: 0xcfe4f7}));
        // ice and snow lie on top, so that the rule All ice can take them away
        const soft = group(), [geo, pic] = slab(map, g => {
          for (const {on, rect: r, disc: q} of map.zones) {
            if (on === 'ice') { const [x, z, w, d, c] = r; g.save(); g.beginPath(); g.roundRect(x - w / 2, z - d / 2, w, d, c); g.fillStyle = '#a8dcf6'; g.fill(); g.lineWidth = .5; g.strokeStyle = '#f0fbff'; g.stroke(); g.clip(); for (let i = 0; i < 34; i++) { const a = x + (i * .618 % 1 - .5) * w, b = z + (i * .381 % 1 - .5) * d; g.strokeStyle = i % 3 ? '#ffffffb0' : '#6fb4dc'; g.lineWidth = .12; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 2 + i % 3, b + i % 5 - 2); g.stroke(); } g.restore(); }
            if (on === 'snow') for (const [k, c] of [[1, '#b8d4ee'], [.86, '#f4faff']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.arc(q[0] + Math.cos(a) * q[2] * .8 * k, q[1] + Math.sin(a) * q[2] * .8 * k, q[2] * .22 * k, 0, 7); g.arc(q[0], q[1], q[2] * .85 * k, 0, 7); } g.fill(); }
          }
        }); under(mesh(geo, new THREE.MeshBasicMaterial({map: pic, transparent: true, depthWrite: false}), 0, .015, 0, soft));
        const posts = map.posts.map(p => post(p, 0x5fd8ff, 0x3f6fd0, SNOW));
        walls(map, {paints: [SNOW, 0xcfe2f6], foot: STONE, top: 0x8fe8ff, post: STONE, high: 1.1, more(g, long, i) { const n = Math.max(1, Math.round(long / 2.4)); for (let k = 0; k < n; k++) mesh(ball(.5 + (i + k) % 3 * .1, 6), F(0xffffff), ((k + .5) / n - .5) * long, 1.15, .1, g).scale.set(1.7, .6, 1); }});
        const wood = group(), pine = (x, z, s) => { mesh(cyl(.4 * s, .5 * s, 2 * s, 6), F(0x5a4034), x, .5 * s, z, wood); for (let k = 0; k < 3; k++) { mesh(new THREE.ConeGeometry((2.5 - k * .6) * s, 2.8 * s, 7), F(0x2a6a6a), x, (2.4 + k * 1.6) * s, z, wood); mesh(new THREE.ConeGeometry((1.7 - k * .45) * s, 1.5 * s, 7), F(SNOW), x, (3.1 + k * 1.6) * s, z, wood); } };
        const man = (x, z, i) => { const g = group(x, -.5, z, wood); g.rotation.y = i; mesh(ball(.9, 10), F(0xffffff), 0, .6, 0, g); mesh(ball(.6, 10), F(0xffffff), 0, 1.7, 0, g); mesh(new THREE.ConeGeometry(.12, .6, 5).rotateX(Math.PI / 2), F(0xff8a3a), 0, 1.7, .8, g); mesh(cyl(.4, .4, .5, 8), F(0x2a3050), 0, 2.4, 0, g); mesh(cyl(.62, .62, .1, 8), F(0x2a3050), 0, 2.2, 0, g); };
        scatter(map, 190, 2.8, 7.5, 7, 48, (x, z, i) => { if (i % 7 === 0) return man(x, z, i); const m = mesh(new THREE.IcosahedronGeometry(1 + i % 3 * .3, 0), F(i % 2 ? 0xffffff : BLUE), x, -.4, z, wood); m.scale.y = .7; m.rotation.y = i; });
        scatter(map, 420, 10, 60, 7, 80, (x, z, i, far) => pine(x, z, (i % 3 * .25 + .9) * (far > 18 ? 1.7 : 1)));
        for (let i = 0; i < 16; i++) { const a = (i + .3) / 16 * TAU, r = 118 + i % 3 * 16, h = 40 + i * 13 % 34, x = Math.sin(a) * r, z = Math.cos(a) * r; mesh(new THREE.ConeGeometry(30, h, 6), F(STONE), x, h / 2 - 2, z, wood).rotation.y = i; mesh(new THREE.ConeGeometry(30 * .46, h * .46, 6), F(0xffffff), x, h * .77 - 1.8, z, wood).rotation.y = i; }
        // a village of huts with warm windows, and lamps along the road
        scatter(map, 60, 14, 40, 26, 78, (x, z, i) => { const g = group(x, -.6, z, wood); g.rotation.y = Math.atan2(-x, -z); mesh(box(8, 4.6, 6.4), F(0x7a4a3a), 0, 2.3, 0, g); for (const s of [1, -1]) mesh(box(9.4, .7, 5), F(0xffffff), 0, 5.7, s * 1.9, g).rotation.x = s * .7; for (const q of [-2.2, 2.2]) mesh(box(1.7, 1.7, .1), G(LAMP), q, 2.6, 3.25, g); mesh(box(1.5, 2.8, .1), F(0x4a2a24), 0, 1.4, 3.25, g); mesh(box(1.1, 3, 1.1), F(STONE), 2.4, 6.6, -1, g); });
        const lamps = []; map.sides.forEach((_, i) => { if (i % 4) return; const {g} = outside(map, i, 1.6, wood); mesh(cyl(.1, .15, 4, 6), F(0x2a3050), 0, 1.6, 0, g); mesh(box(.6, .7, .6), G(LAMP), 0, 3.8, 0, g); lamps.push(g.position.x, 3.8, g.position.z); }); fuse(wood); points(lamps, {color: LAMP, size: 5});
        // northern lights, stars, and snow that falls
        const veil = paint(256, 64, g => { for (let i = 0; i < 128; i++) { const l = g.createLinearGradient(0, 0, 0, 64), a = .35 + .3 * Math.sin(i * .49) + .25 * Math.sin(i * 1.23); l.addColorStop(0, '#7a5cff00'); l.addColorStop(.6, `rgba(70,255,190,${Math.max(0, a * .6)})`); l.addColorStop(1, '#46ffbe00'); g.fillStyle = l; g.fillRect(i * 2, 0, 2, 64); } }); veil.wrapS = THREE.RepeatWrapping; veil.repeat.x = 3;
        const lightsM = glow(0xffffff, {...add, map: veil, side: THREE.DoubleSide}); for (const [r, y, h] of [[160, 82, 60], [140, 98, 44]]) mesh(new THREE.CylinderGeometry(r * .8, r, h, 48, 1, true), lightsM, 0, y, 0);
        const stars = []; for (let i = 0; i < 220; i++) { const a = i * 2.4, r = 60 + i * 37 % 100; stars.push(Math.sin(a) * r, 176 - r * .75, Math.cos(a) * r); } points(stars, {color: 0xffffff, size: 1.6});
        const flakes = []; for (let i = 0; i < 700; i++) flakes.push((i * .618 % 1 - .5) * 130, i * .381 % 1 * 30, (i * .7548 % 1 - .5) * 110); const snow = points(flakes, {color: 0xffffff, size: .45}), P = snow.geometry.attributes.position;
        return {posts, soft, line: [0xffffff, .5], fog: 0x3a6a90, light: [0xc4dcff, 0x6a84b0, 1, 0xa8c8ff, .6], tick(S, dt, now) { for (let i = 0; i < P.count; i++) { let y = P.getY(i) - dt * (2 + i % 5 * .5); if (y < 0) y += 30; P.setY(i, y); } P.needsUpdate = true; veil.offset.x = now * .006; lightsM.opacity = .7 + .25 * Math.sin(now * .5); }};
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
