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
        floor(map, g => {
          const l = g.createRadialGradient(0, 0, 4, 0, 0, 40); l.addColorStop(0, '#b4dcf2'); l.addColorStop(.6, '#92c4e4'); l.addColorStop(1, '#75add4'); g.fillStyle = l; g.fillRect(-W, -W, W * 2, W * 2);
          for (let i = 0; i < 10; i++) { g.fillStyle = '#ffffff12'; g.fillRect(-W, -23 + i * 4.6, W * 2, 2.3); } // the lanes of the ice machine
          for (let i = 0; i < 420; i++) { const x = (Math.random() - .5) * 73, y = (Math.random() - .5) * 45, a = Math.random() * 6.3, l = 1 + Math.random() * 5; g.strokeStyle = i % 3 ? '#ffffff55' : '#3f7fae40'; g.lineWidth = .06 + Math.random() * .1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .5) * l * 2, y + Math.sin(a + .5) * l * 2); g.stroke(); }
          for (const [x] of map.boxes) { g.fillStyle = '#4aa3e8'; g.beginPath(); g.arc(x, 0, 6, 0, 7); g.fill(); g.save(); g.translate(x, 0); circle(g, 6, '#d61f3f', .25); g.restore(); }
          g.fillStyle = '#d61f3f'; g.fillRect(-.3, -W, .6, W * 2); g.fillStyle = '#ffffff99'; for (let i = -12; i < 12; i++) g.fillRect(-.12, i * 2 + .5, .24, 1); g.fillStyle = '#d61f3f'; for (const [x, , w] of map.boxes) g.fillRect(x - Math.sign(x) * w / 2 - .12, -W, .24, W * 2); g.fillStyle = '#1d55cf'; for (const s of [1, -1]) g.fillRect(s * 10 - .4, -W, .8, W * 2);
          g.fillStyle = '#1d55cf'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); circle(g, 6, '#ffffff', .3); star(g, 0, 0, 5.4, '#ffffff', 6, .5); star(g, 0, 0, 4.3, '#d61f3f', 6, .5);
          for (const x of [1, -1]) for (const y of [1, -1]) { g.save(); g.translate(x * 20.5, y * 10); circle(g, 4, '#d61f3f', .25); g.fillStyle = '#d61f3f'; g.beginPath(); g.arc(0, 0, .5, 0, 7); g.fill(); for (const a of [1, -1]) for (const b of [1, -1]) { g.fillRect(a * 1 - (a < 0 ? 1.2 : 0), b * .7 - .08, 1.2, .16); g.fillRect(a * 1 - .08, b * .7 - (b < 0 ? .8 : 0), .16, .8); } g.restore(); }
          for (const q of map.zones) if (q.on === 'dry') { const [x, y, w, d] = q.rect; g.fillStyle = '#ffc62e'; g.fillRect(x - w / 2, y - d / 2, w, d); g.fillStyle = '#20243a'; g.fillRect(x - w / 2 + .3, y - d / 2 + .3, w - .6, d - .6); g.fillStyle = '#343a58'; for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) if ((i + j) % 2) g.fillRect(x - 2.1 + i * .39, y - 2.1 + j * .39, .3, .3); }
        });
        ground(F(0x0e2444));
        // white boards with a yellow foot, ads, and glass on top
        const glass = new THREE.MeshBasicMaterial({color: 0xbfe6ff, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false}), ads = [['RAM COLA', '#e02a4c', '#fff'], ['BUMP TIRES', '#ffc62e', '#20243a'], ['SPIN CITY', '#1f6fe0', '#fff'], ['CART CARE', '#14a37a', '#fff'], ['NO BRAKES', '#20243a', '#ffc62e'], ['BIG BONK', '#7a4fd0', '#fff']].map(([t, a, b]) => glow(0xe8eef6, {map: paint(256, 64, g => lay(g, 256, 64, a, t, 44, b))}));
        walls(map, {paints: [0xf4f8ff], foot: 0xffc62e, top: BLUE, post: NAVY, more(g, long, i) {
          mesh(new THREE.PlaneGeometry(long, 2), glass, 0, 2.4, 0, g); mesh(box(.12, 2.1, .16), F(0xdfe9f6), -long / 2, 2.4, 0, g); mesh(box(long, .1, .14), F(0xdfe9f6), 0, 3.42, 0, g);
          if (long > 9) for (let k = 0, n = Math.floor(long / 5); k < n; k++) mesh(new THREE.PlaneGeometry(3.6, .8), ads[(k + i) % 6], (k + .5 - n / 2) * long / n, .78, -.52, g).rotation.y = Math.PI; else if (i % 2) mesh(new THREE.PlaneGeometry(2.8, .7), ads[i % 6], 0, .78, -.52, g).rotation.y = Math.PI;
        }});
        const posts = map.posts.map(p => post(p, 0x22d8ff, BLUE, 0xffffff)), soft = group(), snowM = flat(0xffffff, {emissive: 0x4a5a70}), pile = group(0, 0, 0, soft);
        for (const q of map.zones) if (q.on === 'snow') { const [x, z, r] = q.disc; const s = mesh(new THREE.SphereGeometry(r, 16, 8, 0, 7, 0, Math.PI / 2), snowM, x, 0, z, pile); s.scale.y = .1; for (let i = 0; i < 9; i++) { const a = i * 1.3 + x, b = mesh(new THREE.DodecahedronGeometry(.35 + i % 4 * .16), snowM, x + Math.sin(a) * r * (.4 + i % 3 * .22), .28, z + Math.cos(a) * r * (.4 + i % 3 * .22), pile); b.scale.y = .7; } }
        fuse(pile, true);
        // the goals
        const net = new THREE.MeshBasicMaterial({map: paint(64, 64, g => { g.strokeStyle = '#ffffffdd'; g.lineWidth = 3; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }), transparent: true, side: THREE.DoubleSide, depthWrite: false}); net.map.wrapS = net.map.wrapT = THREE.RepeatWrapping;
        const sheet = (w, h) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 1.2, u.getY(i) * h / 1.2); return q; }, goal = group(), pipeM = G(0xff2f48);
        for (const [x, z, w, d] of map.boxes) { const g = group(x, 0, z, goal); if (x < 0) g.rotation.y = Math.PI; for (const s of [1, -1]) { mesh(cyl(.16, .16, 2.3, 8), pipeM, -w / 2, 1.15, s * d / 2, g); mesh(cyl(.12, .12, 1.5, 6), pipeM, w / 2, .75, s * d / 2, g); mesh(sheet(w, 1.8), net, 0, .9, s * d / 2, g); } mesh(cyl(.16, .16, d + .3, 8).rotateX(Math.PI / 2), pipeM, -w / 2, 2.3, 0, g); mesh(cyl(.12, .12, d, 6).rotateX(Math.PI / 2), pipeM, w / 2, 1.5, 0, g); mesh(sheet(d, 1.5).rotateY(Math.PI / 2), net, w / 2, .75, 0, g); const top = mesh(sheet(d, Math.hypot(w, .8)).rotateX(UP).rotateY(Math.PI / 2), net, 0, 1.9, 0, g); top.rotation.z = -Math.atan2(.8, w); mesh(box(w, .12, d), F(0xeaf6ff), 0, .06, 0, g); }
        fuse(goal);
        // the stands go all the way around, with a light band that runs along the front, and seats in the colors of both teams
        const P = [], stand = group(), band = paint(1024, 64, g => { g.fillStyle = '#071028'; g.fillRect(0, 0, 1024, 64); g.font = `700 46px ${FONT}`; g.textBaseline = 'middle'; [['RAM RAM RAM', '#ffc62e', 20], ['★', '#ff2f48', 356], ['MAKE SOME NOISE', '#22d8ff', 420], ['★', '#ff2f48', 900]].forEach(([t, c, x]) => { g.fillStyle = c; g.fillText(t, x, 35); }); }); band.wrapS = THREE.RepeatWrapping; const bandM = glow(0xffffff, {map: band});
        let run = 0; map.sides.forEach((s, i) => {
          const home = s.x + s.ux * s.len / 2 < 0;
          { const {g, long} = outside(map, i, 5.4, stand), q = new THREE.PlaneGeometry(long, 1.5), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (u.getX(k) * long + run) / 24); run += long; mesh(q, bandM, 0, 1.5, 0, g).rotation.y = Math.PI; mesh(box(long, .16, .3), G(0x22d8ff), 0, 2.34, 0, g); mesh(box(long, 3, .5), F(NAVY), 0, .8, .35, g); }
          for (let r = 0; r < 6; r++) { const {g, long} = outside(map, i, 8 + r * 2.7, stand), a = g.rotation.y, y = 1.2 + r * 1.75; mesh(box(long, y + .6, 2.7), F(r % 2 ? 0x1b3d70 : NAVY), 0, y / 2 - .3, 0, g); mesh(box(long, .5, .3), F(home ? RED : BLUE), 0, y + .25, 1.1, g); const n = Math.floor(long / 1.75); for (let j = 0; j < n; j++) { if (n > 8 && j % 9 === 4) { mesh(box(1, .3, 2.7), F(0x9fb4d0), (j + .5 - n / 2) * long / n, y + .1, 0, g); continue; } if (Math.random() < .84) { const x = (j + .5 - n / 2) * long / n; P.push([g.position.x + x * Math.cos(a), y + .75, g.position.z - x * Math.sin(a), j * .7 + r + i, a, home]); } } }
        });
        fuse(stand);
        const some = (geo, n) => { const o = new THREE.InstancedMesh(geo, flat(0xffffff), n); o.frustumCulled = false; land(o); return o; }, bodies = some(box(.95, 1.2, .7), P.length), heads = some(new THREE.IcosahedronGeometry(.4, 0), P.length), O = new THREE.Object3D(), K = new THREE.Color();
        P.forEach((p, i) => { bodies.setColorAt(i, K.set((p[5] ? [0xe02a4c, 0xff5a5a, 0xffffff, 0xffc62e] : [0x1f6fe0, 0x35b6ff, 0xffffff, 0x25d0a0])[i * 7 % 4]).multiplyScalar(.92)); heads.setColorAt(i, K.set([0xf2c7a0, 0xc98d62, 0x8a5a3c, 0xffdcc0][i * 5 % 4])); });
        const cheer = now => { P.forEach((p, i) => { const wave = Math.max(0, Math.sin(now * 1.1 - Math.atan2(p[0], p[2]) * 2) - .8) * 4, up = Math.max(0, Math.sin(now * 2.4 + p[3])) * .22 + wave; O.position.set(p[0], p[1] + up, p[2]); O.rotation.y = p[4]; O.updateMatrix(); bodies.setMatrixAt(i, O.matrix); O.position.y += .95; O.updateMatrix(); heads.setMatrixAt(i, O.matrix); }); bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; }; cheer(0);
        // under the roof: steel, lamps, flags, and a cube with screens over the middle
        const roof = group(), steel = F(0x51709c); for (const z of [-27, -9, 9, 27]) { for (const y of [19, 21]) mesh(box(118, .35, .35), steel, 0, y, z, roof); for (let i = -13; i < 13; i++) { const q = mesh(box(.2, 4.6, .2), steel, i * 4.5 + 2.2, 20, z, roof); q.rotation.z = i % 2 ? .9 : -.9; } for (let i = -2; i <= 2; i++) { mesh(box(3, .7, 1.4), F(0x20304c), i * 13, 18.4, z, roof); mesh(box(2.7, .2, 1.2), G(0xffffff), i * 13, 18, z, roof); } }
        for (let i = 0; i < 12; i++) { const x = (i % 6 - 2.5) * 11, s = i < 6 ? 1 : -1; mesh(box(4, 5.5, .12), F([RED, BLUE, 0xffc62e][i % 3]), x, 15.5, s * 29.5, roof); mesh(box(3, .5, .2), F(0xffffff), x, 16.8, s * 29.5, roof); mesh(new THREE.OctahedronGeometry(1), F(0xffffff), x, 14.8, s * 29.5, roof).scale.z = .15; }
        for (const s of [1, -1]) mesh(cyl(.12, .12, 6, 5), steel, s * 2.5, 18.5, 0, roof); fuse(roof);
        const cube = group(0, 13.4, 0), face = paint(512, 288, g => { g.fillStyle = '#071028'; g.fillRect(0, 0, 512, 288); g.strokeStyle = '#22d8ff'; g.lineWidth = 8; g.strokeRect(8, 8, 496, 272); g.textAlign = 'center'; g.font = `700 74px ${FONT}`; g.fillStyle = '#ffc62e'; g.fillText('ICE RINK', 256, 92, 460); g.font = `700 34px ${FONT}`; g.fillStyle = '#ff6a7c'; g.fillText('HOME', 130, 150); g.fillStyle = '#6ab8ff'; g.fillText('AWAY', 382, 150); g.font = `700 96px ${FONT}`; g.fillStyle = '#fff'; g.fillText('3', 130, 244); g.fillText('3', 382, 244); g.fillText(':', 256, 236); });
        for (let i = 0; i < 4; i++) { const q = group(0, 0, 0, cube); q.rotation.y = i * Math.PI / 2; board(8, 4.6, face, 0, 0, 4.06, q); } mesh(box(8.1, 4.8, 8.1), F(0x20304c), 0, 0, 0, cube); for (const y of [2.7, -2.7]) mesh(cyl(6, 6, .7, 24), F(0x20304c), 0, y, 0, cube); mesh(new THREE.TorusGeometry(6, .16, 6, 32).rotateX(Math.PI / 2), G(0xff2f48), 0, -2.7, 0, cube); mesh(new THREE.TorusGeometry(6, .16, 6, 32).rotateX(Math.PI / 2), G(0x22d8ff), 0, 2.7, 0, cube); fuse(cube, true);
        // cold mist low over the ice, and flashes from the crowd
        const mist = Array.from({length: 14}, (_, i) => ({o: mesh(new THREE.PlaneGeometry(16, 9).rotateX(UP), glow(0xe8f6ff, {map: disc, transparent: true, depthWrite: false, opacity: .13}), 0, .3, 0), a: i * 1.7, z: (i * 7 % 13 - 6) * 2.9})), flash = points(P.slice(0, 1).flatMap(p => p.slice(0, 3)), {color: 0xffffff, size: 5});
        // the ice machine, and the fresh ice behind it
        const car = group(), body = group(0, 0, 0, car), blue = F(BLUE), dark = F(0x1a2236), white = F(0xffffff), m = map.machine;
        mesh(box(m.wide, 1.1, m.long), blue, 0, 1, 0, body); mesh(box(m.wide + .05, .3, m.long + .05), F(0xffc62e), 0, .62, 0, body); mesh(box(m.wide - .2, 1.2, 2.5), white, 0, 2.1, 1, body); mesh(box(m.wide - .5, .2, 2.2), F(0xd8ecfa), 0, 2.75, 1, body); mesh(box(1.4, .7, .7), dark, 0, 1.9, -1.5, body); mesh(box(.9, 1.1, .7), F(RED), 0, 2.4, -1.4, body); mesh(ball(.42), F(0xffdcc0), 0, 3.3, -1.4, body); mesh(box(.75, .25, .75), F(RED), 0, 3.65, -1.4, body); mesh(new THREE.TorusGeometry(.35, .07, 5, 12), dark, 0, 2.4, -.75, body); mesh(box(m.wide + .5, .6, .8), F(0xb8c8dc), 0, .35, -m.long / 2, body); mesh(box(m.wide + .3, .15, 1.2), dark, 0, .12, -m.long / 2 - .3, body);
        for (const x of [1, -1]) { for (const z of [1.5, -1.3]) { mesh(cyl(.6, .6, .4, 14).rotateZ(Math.PI / 2), dark, x * (m.wide / 2), .55, z, body); mesh(cyl(.28, .28, .46, 8).rotateZ(Math.PI / 2), white, x * (m.wide / 2), .55, z, body); } mesh(ball(.22), G(0xfff1b0), x * 1, 1.1, m.long / 2, body); } fuse(body, true); const lamp = mesh(ball(.3), glow(0xff8a1e), 0, 3, 1.4, car);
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
          // slabs of wet concrete, tiles in the bays
          for (let i = -10; i < 10; i++) for (let j = -10; j < 10; j++) { g.fillStyle = ['#5d748c', '#647c95', '#586e86'][Math.abs(i * 7 + j * 3) % 3]; g.fillRect(i * 4, j * 4, 4.02, 4.02); g.fillStyle = '#3f526a'; g.fillRect(i * 4, j * 4, 4, .09); g.fillRect(i * 4, j * 4, .09, 4); }
          for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt(i / 40) * 15; g.fillStyle = '#8fd0f022'; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 1 + i % 4 * .6, .6 + i % 3 * .4, a, 0, 7); g.fill(); }
          for (let k = 0; k < 4; k++) {
            g.save(); g.rotate(-k * Math.PI / 2); // the same bay as in bay(k)
            for (let i = -13; i < 13; i++) for (let j = 17; j < 34; j++) { g.fillStyle = (i + j) % 2 ? '#cfe4f0' : '#a9c8dc'; g.fillRect(i, j, 1.02, 1.02); }
            g.fillStyle = '#24344a'; g.fillRect(-13, 16.2, 26, .9); g.fillStyle = '#8aa0b4'; for (let i = 0; i < 52; i++) g.fillRect(-13 + i * .5, 16.32, .28, .66); // the drain
            for (const s of [1, -1]) { g.fillStyle = BAY[k][2]; g.fillRect(s * 10.9 - .3, 17.1, .6, 17); g.fillStyle = '#ffc928'; g.fillRect(s * 2.6 - .28, 11, .56, 23); g.fillStyle = '#7a5c10'; for (let i = 0; i < 23; i++) g.fillRect(s * 2.6 - .28, 11.4 + i, .56, .12); } // guide rails for the wheels
            g.save(); g.translate(0, 14); g.rotate(Math.PI); g.fillStyle = '#ffffff'; g.font = `700 2.1px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(BAY[k][0], 0, 0); g.restore();
            g.restore();
          }
          // a big drop of water in the middle, in soap
          g.fillStyle = '#eaf8ff'; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; g.beginPath(); g.arc(Math.cos(a) * 3.6, Math.sin(a) * 3.6, .75 + i % 3 * .18, 0, 7); g.fill(); } g.fillStyle = '#1277e0'; g.beginPath(); g.arc(0, 0, 3.6, 0, 7); g.fill();
          g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -2.7); g.bezierCurveTo(.5, -1.4, 1.8, -.4, 1.8, .9); g.arc(0, .9, 1.8, 0, Math.PI); g.bezierCurveTo(-1.8, -.4, -.5, -1.4, 0, -2.7); g.fill(); g.strokeStyle = '#20c4e8'; g.lineWidth = .35; g.beginPath(); g.arc(0, .9, 1.1, .3, 1.7); g.stroke();
        });
        // the street: asphalt with parking lines, a road and grass
        ground(new THREE.MeshLambertMaterial({map: paint(1024, 1024, g => {
          g.scale(1024 / 420, 1024 / 420); g.translate(210, 210); g.fillStyle = '#6fbf73'; g.fillRect(-210, -210, 420, 420); g.fillStyle = '#c9d3dc'; g.fillRect(-64, -64, 128, 128); g.fillStyle = '#6b7a8c'; g.fillRect(-62, -62, 124, 124);
          for (const s of [1, -1]) { g.fillStyle = '#566373'; g.fillRect(-210, s * 78 - 9, 420, 18); g.fillRect(s * 78 - 9, -210, 18, 420); g.fillStyle = '#ffffff'; for (let i = -26; i < 26; i++) { g.fillRect(i * 8, s * 78 - .4, 4, .8); g.fillRect(s * 78 - .4, i * 8, .8, 4); } }
          g.fillStyle = '#ffffffcc'; for (const s of [1, -1]) for (let i = 0; i < 5; i++) { g.fillRect(s * (26 + i * 6), -s * 44, .5, -s * 11); g.fillRect(-s * 44, s * (26 + i * 6), -s * 11, .5); }
        })}));
        walls(map, {paints: [WHITE], foot: BLUE, top: AQUA, post: BLUE, more(g, long) { mesh(box(long, .42, 1.06), F(AQUA), 0, .86, 0, g); for (let i = 1; i < long / 1.5; i++) mesh(box(.05, 1, .04), F(0xbcd2e2), i * 1.5 - long / 2, .7, -.52, g); }});

        // wet floor: soapy water with a thick edge of foam
        const soft = group(), blob = (g, x, y, r) => { g.fillStyle = '#bfe2f4'; g.beginPath(); g.arc(x + .06, y + .08, r, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r * .93, 0, 7); g.fill(); }, wet = map.zones.map(({rect: [x, z, w, d, r]}, n) => {
          const k = 40, pad = 1, t = paint((w + pad * 2) * k, (d + pad * 2) * k, g => {
            g.scale(k, k); g.translate(pad, pad); const path = () => { g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, d, r); g.arcTo(w, d, 0, d, r); g.arcTo(0, d, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath(); };
            path(); g.fillStyle = '#0f7fd4ec'; g.fill(); g.save(); g.clip(); g.strokeStyle = '#8fe4ff88'; g.lineWidth = .1;
            for (let i = 0; i < 60; i++) { const a = i * 5.3 % w, b = i * 3.7 % d; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + .8, b + (i % 2 ? .5 : -.5), a + 1.7, b); g.stroke(); } // light on the water
            for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * (w + d), l = g.createLinearGradient(a - d, 0, a - d + 1.6, 1); l.addColorStop(0, '#fff0'); l.addColorStop(.5, '#ffffff3c'); l.addColorStop(1, '#fff0'); g.fillStyle = l; g.beginPath(); g.moveTo(a - d, d); g.lineTo(a - d + 1.6, d); g.lineTo(a + 1.6, 0); g.lineTo(a, 0); g.fill(); }
            g.restore(); path(); g.strokeStyle = '#eafaff'; g.lineWidth = .3; g.stroke();
            const L = 2 * (w + d); for (let i = 0; i < 74; i++) { let s = i / 74 * L, q; q = s < w ? [s, 0] : (s -= w) < d ? [w, s] : (s -= d) < w ? [w - s, d] : [0, d - s + w]; blob(g, Math.max(.25, Math.min(w - .25, q[0])), Math.max(.25, Math.min(d - .25, q[1])), .2 + (i * 7 + n) % 5 * .09); }
            for (let i = 0; i < 9; i++) { const a = 1.6 + i * 4.7 % (w - 3), b = 1.5 + i * 2.9 % (d - 3); for (let j = 0; j < 4; j++) blob(g, a + j * .42, b + j % 2 * .3, .22 + (i + j) % 3 * .1); }
          });
          return {o: under(mesh(new THREE.PlaneGeometry(w + pad * 2, d + pad * 2).rotateX(UP), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false}), x, .02, z, soft)), w, d};
        });

        // a roller of bristles, in layers of colors. The middle of it is on 0, 0
        function roller(r, h, cols, way, p, tips = 11) {
          const g = group(0, 0, 0, p), n = Math.round(h / .42); mesh(cyl(r * .3, r * .3, h + .5, 8), F(STEEL), 0, 0, 0, g);
          for (let i = 0; i < n; i++) { const q = new THREE.Shape(), R = r * (.93 + .07 * Math.sin(i * 1.9)); for (let j = 0; j < tips; j++) { const a = j / tips * TAU, b = (j + .55) / tips * TAU; q.lineTo(Math.cos(a + way * .3) * R, Math.sin(a + way * .3) * R); q.lineTo(Math.cos(b) * R * .7, Math.sin(b) * R * .7); } const o = mesh(new THREE.ExtrudeGeometry(q, {depth: h / n * .9, bevelEnabled: false, curveSegments: 1}).rotateX(UP), F(cols[Math.floor(i / 2) % cols.length]), 0, (i / n - .5) * h, 0, g); o.rotation.y = i * .21 * way; }
          fuse(g, true); return g;
        }
        // the brushes in the yard: they throw you the way they turn
        const posts = map.posts.map(([x, z, r, way], i) => {
          const c = i % 3 ? 0xff4fae : BLUE, g = group(x, 0, z), s = group(0, 2.35, 0, g), hold = group(0, 0, 0, g); roller(r * .98, 3.5, [c, c, 0xffffff], way, s, 20);
          mesh(cyl(r * .85, r, .45, 20), F(0x33475f), 0, .22, 0, hold); mesh(new THREE.TorusGeometry(r * 1, .13, 6, 26).rotateX(Math.PI / 2), G(YELLOW), 0, .34, 0, hold); mesh(cyl(r * .6, r * .75, .5, 14), F(YELLOW), 0, 4.45, 0, hold); mesh(box(.9, .5, .9), F(0x33475f), 0, 4.9, 0, hold); mesh(ball(.22), G(way > 0 ? 0x35ff9a : 0xff8a1e), 0, 5.3, 0, hold); fuse(hold, true); return {g, s, x, z, t: 0, way, c};
        });

        // over each bay: a foam arch, and strips of cloth that swing. Behind the red wall: the tunnel
        const still = group(), spin = [], strips = [], glass = new THREE.MeshBasicMaterial({color: 0xaeeaff, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false}), tile = new THREE.MeshLambertMaterial({map: paint(256, 128, g => { g.fillStyle = '#f2faff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#c4dcea'; for (let i = 0; i <= 16; i++) g.fillRect(i * 16, 0, 1.5, 128); for (let i = 0; i <= 8; i++) g.fillRect(0, i * 16, 256, 1.5); g.fillStyle = '#20c4e8'; g.fillRect(0, 34, 256, 14); }), side: THREE.DoubleSide});
        const lights = [], wetTile = new THREE.MeshLambertMaterial({map: paint(256, 256, g => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#cfe6f2' : '#9cc3da'; g.fillRect(i * 16, j * 16, 16, 16); } for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? '#ffffffcc' : '#4fb0e688'; g.beginPath(); g.ellipse(i * 71 % 256, i * 113 % 256, 9 + i % 5 * 4, 6 + i % 4 * 3, i, 0, 7); g.fill(); } })});
        for (let k = 0; k < 4; k++) {
          const [name, col, css] = BAY[k], g = bay(k, still), live = bay(k), D0 = 35.2, D1 = 60, HX = 14.3;
          // two arches over the bay: one on thin legs outside the walls, one that hangs from the tunnel
          for (const [z, y, c] of [[18.5, 9.6, WHITE], [28.5, 8.8, col]]) { for (const s of [1, -1]) if (c === WHITE) { mesh(cyl(.16, .16, y + 1, 8), F(STEEL), s * HX, y / 2 - .3, z, g); mesh(cyl(.4, .5, .6, 8), F(BLUE), s * HX, -.1, z, g); } else mesh(box(.5, .5, 7), F(c), s * (HX - 1), y + .2, z + 3.4, g); mesh(box(HX * 2 + .7, .8, .8), F(c), 0, y + .2, z, g); mesh(box(HX * 2, .14, .86), G(0xffffff), 0, y + .2, z, g); }
          for (let i = -5; i <= 5; i++) { const n = mesh(cyl(.32, .16, .7, 8), F(YELLOW), i * 2.25, 8.2, 28.5, g); n.rotation.x = .25; }
          for (let i = 0; i < 17; i++) strips.push([(i - 8) * 1.56, 9.4, 18.5, k, i]);
          // the front of the tunnel, with its name
          mesh(box(HX * 2 + 2.4, 4, 1.4), F(col), 0, 11.6, D0 + .6, g); mesh(box(HX * 2 + 2.8, .5, 1.8), F(WHITE), 0, 13.7, D0 + .6, g); mesh(box(HX * 2 + 2.8, .4, 1.8), F(WHITE), 0, 9.5, D0 + .6, g);
          board(17, 3.6, paint(1024, 216, q => { q.font = `700 190px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 22; q.lineJoin = 'round'; q.strokeStyle = '#0d3f86'; q.strokeText(name, 512, 118); q.fillStyle = '#fff'; q.fillText(name, 512, 118); }), 0, 11.6, D0 - .14, g, {transparent: true}).rotation.y = Math.PI;
          for (const s of [1, -1]) { const no = mesh(new THREE.CircleGeometry(1.6, 24), glow(0xffffff, {map: paint(128, 128, q => { q.fillStyle = '#fff'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#0d3f86'; q.beginPath(); q.arc(64, 64, 54, 0, 7); q.fill(); q.fillStyle = '#fff'; q.font = `700 84px ${FONT}`; q.textAlign = 'center'; q.fillText(k + 1, 64, 94); })}), s * 12, 11.6, D0 - .16, g); no.rotation.y = Math.PI; }
          // legs of the front, stripes of warning on them, and the walls: tiles below, glass above
          for (const s of [1, -1]) {
            mesh(box(1.2, 10.4, 1.4), F(WHITE), s * (HX + .4), 4.6, D0 + .6, g); for (let i = 0; i < 4; i++) mesh(box(1.26, .6, 1.46), F(i % 2 ? 0x24344a : YELLOW), s * (HX + .4), .4 + i * .6, D0 + .6, g);
            mesh(new THREE.PlaneGeometry(6, 3.4), tile, s * HX, 1.1, D0 + 3, g).rotation.y = Math.PI / 2; mesh(new THREE.PlaneGeometry(6, 6.8), glass, s * HX, 6.2, D0 + 3, g).rotation.y = Math.PI / 2; mesh(box(.5, .3, 6), F(BLUE), s * HX, 2.9, D0 + 3, g); // low and glass where the camera can get
            mesh(new THREE.PlaneGeometry(D1 - D0 - 6, 10.4), tile, s * HX, 4.6, (D0 + D1) / 2 + 3, g).rotation.y = Math.PI / 2; mesh(box(.2, .9, D1 - D0 - 6), F(col), s * (HX - .12), 6.6, (D0 + D1) / 2 + 3, g);
            for (let z = D0 + 6; z <= D1; z += 6) mesh(box(.45, 10, .45), F(WHITE), s * HX, 4.6, z, g);
            for (const z of [42, 48, 54]) { mesh(box(.5, 8.6, .5), F(STEEL), s * 12.9, 3.9, z, g); mesh(box(1.8, .5, .5), F(STEEL), s * 12, 8.2, z, g); }
            for (let i = 0; i < 2; i++) { const o = group(s * (11.2 - i * .3), 4, 46 + i * 7, live); roller(2, 7.4, i ? [YELLOW, 0xffffff, AQUA] : [col, 0xffffff, col], s, o); spin.push([o, 'y', s * 3.2]); }
          }
          mesh(box(HX * 2 + 1.6, .6, D1 - D0), F(WHITE), 0, 10, (D0 + D1) / 2, g); for (const x of [-7, 0, 7]) mesh(box(.7, .2, D1 - D0 - 3), G(0xf2fcff), x, 9.6, (D0 + D1) / 2, g); mesh(box(HX * 2 + 2.6, .4, D1 - D0 + 1), F(col), 0, 10.4, (D0 + D1) / 2, g);
          mesh(new THREE.PlaneGeometry(HX * 2, D1 - D0).rotateX(UP), wetTile, 0, -.5, (D0 + D1) / 2, g); for (let i = 0; i < 17; i++) mesh(box(1.6, 6.4 + i % 3 * .4, .12), F(i % 2 ? WHITE : col), (i - 8) * 1.68, 6.7, D1 - .2, g); // a curtain at the end for (const x of [2.6, -2.6]) mesh(box(.4, .3, D1 - D0), F(YELLOW), x, -.35, (D0 + D1) / 2, g);
          // the big roller that lies across the mouth, and blowers behind it
          const over = group(0, 8, 38.6, live); over.rotation.z = Math.PI / 2; const lie = group(0, 0, 0, over); roller(1.6, 23, [col, col, 0xffffff], 1, lie); spin.push([lie, 'y', 3.6]); for (const s of [1, -1]) mesh(box(.8, 1.4, 1.4), F(0x33475f), s * 12.4, 8, 38.6, g);
          for (let i = -2; i <= 2; i++) { const q = mesh(cyl(1, 1.3, 1.8, 12), F(YELLOW), i * 4.2, 8.4, 57, g); q.rotation.x = .5; mesh(cyl(.95, .95, .2, 12), F(0x24344a), i * 4.2, 7.55, 56.55, g).rotation.x = .5; }
          // a car that is being washed, deep in the tunnel
          car(0, 51, 0, [0xff5a4a, 0xffb52e, 0x35c98f, 0x8a6bff][k], g, true);
          // a light that says when it is your turn
          mesh(box(1, 2.4, .8), F(0x24344a), HX + .4, 7.6, D0 - .4, g); for (const [y, c, on] of [[8.2, 0xff3b4e, 0], [7, 0x35ff9a, 1]]) lights.push([mesh(ball(.36), glow(c), HX + .4, y, D0 - .85, live), on, k]);
        }
        // a car: body, windows, wheels, and foam on it when it is being washed
        function car(x, z, turn, color, p, foam) {
          const g = group(x, -.5, z, p), k = F(color), dark = F(0x24344a), pane = F(0xbfeaff); g.rotation.y = turn; mesh(box(3.3, 1, 6.8), k, 0, 1.05, 0, g); mesh(box(3, .35, 6.4), k, 0, 1.7, 0, g); const top = mesh(cyl(1.5, 2.25, 1.15, 4, 1), pane, 0, 2.4, .4, g); top.rotation.y = Math.PI / 4; top.scale.z = 1; mesh(box(2.3, .22, 2.4), k, 0, 3, .4, g); mesh(box(3.5, .35, .4), F(0xe3edf5), 0, .75, -3.4, g); mesh(box(3.5, .35, .4), F(0xe3edf5), 0, .75, 3.4, g);
          for (const s of [1, -1]) { for (const w of [2.1, -2.1]) { mesh(cyl(.72, .72, .5, 12).rotateZ(Math.PI / 2), dark, s * 1.5, .7, w, g); mesh(cyl(.36, .36, .56, 8).rotateZ(Math.PI / 2), F(0xe3edf5), s * 1.5, .7, w, g); } mesh(box(.7, .35, .1), G(0xfff6c8), s * 1.1, 1.3, -3.42, g); mesh(box(.7, .3, .1), G(0xff4a4a), s * 1.1, 1.3, 3.42, g); }
          if (foam) for (let i = 0; i < 16; i++) mesh(new THREE.IcosahedronGeometry(.45 + i % 3 * .16, 0), F(0xffffff), (i * 7 % 5 - 2) * .7, i % 3 ? 1.95 : 3.1, (i * 5 % 9 - 4) * .75, g);
          else for (let i = 0; i < 5; i++) mesh(box(.5 + i % 3 * .3, .3, .1), F(0x8a6a4a), (i - 2) * .6, .95 + i % 2 * .25, -3.42, g); // mud
        }
        // the corners between the bays: a pay booth, vacuums, soap and sponges, and the queue
        const corner = (k, f) => { const c = group(0, -.6, 0, still); c.rotation.y = k * Math.PI / 2 + Math.PI / 4; f(group(0, 0, 1.5, c)); }; // here z runs out along the diagonal
        for (let k = 0; k < 4; k++) corner(k, c => {
          mesh(box(9, .5, 5), F(0xd4dde6), 0, .25, 27, c); mesh(box(8.4, .6, 4.4), F(0x4caf5e), 0, .4, 27, c); for (let i = 0; i < 9; i++) mesh(new THREE.IcosahedronGeometry(.6, 0), F([0x3d9a52, 0xff7fb0, 0x5cc46e, YELLOW][i % 4]), (i % 5 - 2) * 1.7, .95, 26 + i % 2 * 2, c);
          if (k === 0) { mesh(box(6, 6, 6), F(WHITE), 0, 3, 40, c); mesh(box(6.1, 2.2, 4.4), F(0x7fd4f5), 0, 3.8, 40, c); mesh(box(4.4, 2.2, 6.1), F(0x7fd4f5), 0, 3.8, 40, c); mesh(box(8, .8, 8), F(BLUE), 0, 6.4, 40, c); mesh(box(6.1, .7, 6.1), F(AQUA), 0, 1.2, 40, c); board(5, 1.6, paint(256, 80, q => lay(q, 256, 80, '#ffc928', 'PAY HERE', 50, '#24344a')), 0, 7.6, 36.2, c).rotation.y = Math.PI; }
          if (k === 1) for (const x of [-6, 0, 6]) { mesh(cyl(1.1, 1.1, 3.6, 12), F(BLUE), x, 1.8, 37, c); mesh(cyl(1.15, 1.15, .7, 12), F(WHITE), x, 2.4, 37, c); mesh(ball(1.1, 10), F(YELLOW), x, 3.6, 37, c); mesh(new THREE.TorusGeometry(1.5, .16, 6, 16, Math.PI), F(0x24344a), x + 1.3, 3.4, 37, c); mesh(cyl(.16, .3, 2.6, 6), F(0x24344a), x + 2.8, 2.1, 37, c); }
          if (k === 2) { mesh(cyl(2.6, 2.8, 7, 16), F(0xff4fae), 0, 3.5, 38, c); mesh(cyl(1, 2.6, 1.7, 16), F(0xff4fae), 0, 7.8, 38, c); mesh(cyl(1, 1, 1.6, 12), F(WHITE), 0, 9.3, 38, c); mesh(cyl(2.82, 2.9, 2.6, 16), F(WHITE), 0, 3.6, 38, c); mesh(box(1.8, .5, .6), F(WHITE), .6, 10.2, 38, c); const s = mesh(box(6, 2.6, 4), F(YELLOW), 7.4, 1.3, 38, c); s.rotation.y = .4; const t = mesh(box(6.05, .7, 4.05), F(0x35b46a), 7.4, 2.9, 38, c); t.rotation.y = .4; mesh(cyl(2, 1.6, 3, 14), F(AQUA), -6.5, 1.5, 38, c); for (let i = 0; i < 7; i++) mesh(new THREE.IcosahedronGeometry(.8, 1), F(0xffffff), -6.5 + Math.sin(i) * 1.2, 3.1 + i % 2 * .4, 38 + Math.cos(i) * 1.2, c); }
          if (k === 3) [[-4, 35, 0xff7f3a], [4, 38, 0x5a7dff], [-4, 45, 0xe8424e], [4, 48, 0x35c98f]].forEach(([x, z, p]) => car(x, z, 0, p, c));
          tree(-10, 42, 1.3, c); tree(11, 45, 1.6, c);
        });
        // the town around it
        const pane = [['#ffd9a8', '#c98f5c'], ['#f7b8c4', '#b86d80'], ['#bfe3c8', '#6fa582'], ['#c5d6f5', '#7088b8'], ['#fff0c4', '#c9a860']].map(([a, b]) => new THREE.MeshLambertMaterial({map: paint(128, 128, g => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = b; g.fillRect(9 + i * 30, 9 + j * 30, 20, 21); g.fillStyle = '#e8f8ff'; g.fillRect(11 + i * 30, 11 + j * 30, 16, 17); g.fillStyle = '#7fc0e8'; g.fillRect(11 + i * 30, 20 + j * 30, 16, 8); } })}));
        const town = group(); ringed(26, (a, b, at, i) => { const h = 13 + i * 7 % 5 * 4, g = group(a * 112, -.6, b * 112, town); g.rotation.y = at; mesh(box(20, h, 16), pane[i % 5], 0, h / 2, 0, g); mesh(box(21, 1, 17), F([0xc98f5c, 0xb86d80, 0x6fa582, 0x7088b8, 0xc9a860][i % 5]), 0, h, 0, g); if (i % 3 === 0) { mesh(cyl(2.4, 2.4, 4, 10), F(0xb88a66), 3, h + 3, 0, g); mesh(new THREE.ConeGeometry(3, 2, 10), F(0x8a5a4a), 3, h + 6, 0, g); } if (i % 2) tree(12, -14, 2, g); });
        for (let i = 0; i < 9; i++) { const a = i * 2.4; cloud(Math.sin(a) * 160, 44 + i % 3 * 15, Math.cos(a) * 160, 1.6 + i % 3 * .7, new THREE.MeshBasicMaterial({color: 0xffffff, fog: false}), town); }
        fuse(still); fuse(town);
        // two tall signs with a drop on top
        const sign = paint(1024, 384, g => { g.fillStyle = '#1277e0'; g.fillRect(0, 0, 1024, 384); g.strokeStyle = '#fff'; g.lineWidth = 16; g.strokeRect(18, 18, 988, 348); g.textAlign = 'center'; g.font = `700 210px ${FONT}`; g.fillStyle = '#fff'; g.fillText('CAR WASH', 512, 222, 920); g.font = `700 84px ${FONT}`; g.fillStyle = '#ffc928'; g.fillText('SHINY IN 60 SECONDS', 512, 326, 900); });
        const pole = group(); for (const s of [1, -1]) { const g = group(s * 41.5, 0, s * 41.5, pole); g.rotation.y = Math.PI / 4 + (s > 0 ? Math.PI : 0); for (const x of [8, -8]) mesh(cyl(.5, .6, 15, 8), F(STEEL), x, 7, -.7, g); board(24, 9, sign, 0, 18, 0, g); mesh(box(25, 10, .8), F(WHITE), 0, 18, -.6, g); mesh(ball(2, 14), F(AQUA), 0, 25, -.5, g); mesh(new THREE.ConeGeometry(1.75, 3, 14), F(AQUA), 0, 27.4, -.5, g); } fuse(pole);

        // strips of cloth
        const cloth = new THREE.InstancedMesh(box(1.35, 2.5, .1).translate(0, -1.25, 0), flat(0xffffff), strips.length), O = new THREE.Object3D(), K = new THREE.Color(), turn = [0, 1, 2, 3].map(k => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k * Math.PI / 2)), T = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0); cloth.frustumCulled = false; land(cloth);
        strips.forEach(([, , , k, i], n) => cloth.setColorAt(n, K.set(i % 2 ? 0xffffff : BAY[k][1])));
        const hang = now => { strips.forEach(([x, y, z, k, i], n) => { O.position.set(x, y, z).applyQuaternion(turn[k]); O.quaternion.copy(turn[k]).multiply(T.setFromAxisAngle(X, Math.sin(now * 1.7 + i * .5 + k) * .38)); O.updateMatrix(); cloth.setMatrixAt(n, O.matrix); }); cloth.instanceMatrix.needsUpdate = true; }; hang(0);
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
        const W = span(), CYAN = 0x22f0ff, PINK = 0xff2a85, LIME = 0xc6ff3d, GOLD = 0xffd23e, cubes = (n, m, w, h, d) => { const o = new THREE.InstancedMesh(box(w, h, d), m, n); o.frustumCulled = false; land(o); return o; }, O = new THREE.Object3D(), K = new THREE.Color();
        const set = (o, i, x, y, z, s = 1) => { O.position.set(x, y, z); O.scale.setScalar(s); O.updateMatrix(); o.setMatrixAt(i, O.matrix); };
        // a sky in hard bands, like a screen with few colors
        sky([['#04030f', 0], ['#0b0730', .3], ['#1c0f56', .38], ['#3a1680', .43], ['#7a1f98', .465], ['#c92a8e', .487], ['#ff5d6e', .5], ['#070616', .512]].flatMap(([c, a], i, l) => [[a, c], [l[i + 1] ? l[i + 1][1] - .0005 : 1, c]]));
        floor(map, g => {
          g.fillStyle = '#0c0b22'; g.fillRect(-W, -W, W * 2, W * 2); for (let i = 0; i < W * 2; i++) for (let j = 0; j < W * 2; j++) { const x = i - W, y = j - W, r = Math.hypot(x + .5, y + .5); if ((i + j) % 2 && r % 9 < 4.5) { g.fillStyle = r < 9 ? '#1d2a6a' : r < 18 ? '#2a1a62' : '#3a1558'; g.fillRect(x, y, 1, 1); } } // rings of loose pixels
          // the lines of a maze, with dots to eat between them
          const line = (l, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); l.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.stroke(); }, both = (l, c) => { line(l, c + '55', .7); line(l, c, .22); };
          for (const a of [1, -1]) for (const b of [1, -1]) { both([[4.6, 13.6], [13.6, 13.6], [13.6, 4.6], [8.4, 4.6], [8.4, 8.4], [4.6, 8.4]].map(([x, y]) => [x * a, y * b]), '#3d6bff'); both([[18, 6], [24, 6], [24, 10], [18, 10]].map(([x, y]) => [x * a, y * b]), '#ff2a85'); both([[6, 18], [10, 18], [10, 24], [6, 24]].map(([x, y]) => [x * a, y * b]), '#ff2a85'); }
          g.fillStyle = '#ffd9a0'; for (let i = -24; i <= 24; i += 2) for (const s of [15.8, -15.8]) { if (Math.abs(i) < 21) { g.fillRect(i - .18, s - .18, .36, .36); g.fillRect(s - .18, i - .18, .36, .36); } } for (let i = 4; i <= 28; i += 2) for (const s of [1, -1]) { g.fillRect(s * i - .18, -.18, .36, .36); g.fillRect(-.18, s * i - .18, .36, .36); }
          g.fillStyle = '#ffd23e'; for (const a of [1, -1]) for (const b of [1, -1]) { g.fillRect(a * 15.8 - .7, b * 15.8 - .4, 1.4, .8); g.fillRect(a * 15.8 - .4, b * 15.8 - .7, .8, 1.4); }
          g.fillStyle = '#ffffff50'; for (const [x, y] of map.blocks) g.fillRect(x - 1.95, y - 1.95, 3.9, 3.9); g.fillStyle = '#0c0b22'; for (const [x, y] of map.blocks) { g.fillRect(x - 1.75, y - 1.75, 3.5, 3.5); } g.fillStyle = '#ffffff28'; for (const [x, y] of map.blocks) { g.fillRect(x - .3, y - 1, .6, 2); g.fillRect(x - 1, y - .3, 2, .6); } // where a block comes back
        });
        // a ground with a grid that glows
        const grid = paint(64, 64, g => { g.fillStyle = '#090720'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#6a2bd0'; g.fillRect(0, 0, 64, 2.5); g.fillRect(0, 0, 2.5, 64); }); grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(70, 70); ground(new THREE.MeshBasicMaterial({map: grid}));
        // walls of bricks, with a crown of cubes
        walls(map, {paints: [0x2c4be0, 0x6a35d8], foot: 0x151245, top: CYAN, post: 0x3b3490, more(g, long, i) { const a = F(i % 2 ? 0x8a5bff : 0x4f7bff), n = Math.round(long / 2); for (let k = 0; k < n; k++) { const x = (k + .5 - n / 2) * long / n; mesh(box(.9, .5, .08), a, x - .45, .95, -.51, g); mesh(box(.9, .5, .08), a, x + .1, .3, -.51, g); if (k % 2 === 0) mesh(box(1, .7, .9), F(i % 2 ? 0x6a35d8 : 0x2c4be0), x, 1.75, .05, g); } }});

        // the blocks: each one is 4 x 2 x 4 cubes, that come back one by one
        const nB = map.blocks.length, block = cubes(nB * 32, flat(0xffffff, {emissive: 0x1a1040}), .94, .94, .94), grow = map.blocks.map(() => 1), drawn = map.blocks.map(() => -1);
        const cell = i => [i % 4 - 1.5, i >> 4, (i >> 2) % 4 - 1.5];
        for (let i = 0; i < nB * 32; i++) { const [x, y, z] = cell(i % 32), edge = Math.abs(x) > 1 || Math.abs(z) > 1; block.setColorAt(i, K.set(y ? edge ? BLOCK[(x + z + 9) % 2 ? 0 : 1] : GOLD : BLOCK[2])); }
        const build = (b, up) => { const [bx, bz] = map.blocks[b]; for (let i = 0; i < 32; i++) { const [x, y, z] = cell(i), f = Math.max(0, Math.min(1, up * 34 - i)); set(block, b * 32 + i, bx + x, y + .5 + (1 - f) * 5, bz + z, f || .0001); } block.instanceMatrix.needsUpdate = true; };

        // pictures of cubes. Every letter is a color
        const INK = {a: LIME, b: CYAN, c: PINK, w: 0xffffff, k: 0x120c30, y: GOLD, o: 0xff8a2e, g: 0x3fd07a, h: 0x2a9a5c, t: 0x8a5a3c, r: 0xff3b4e, p: 0xffb8e0};
        const HEART = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], COIN = ['..yyyy..', '.yyyyyy.', 'yyyooyyy', 'yyyoyyyy', 'yyyoyyyy', 'yyyooyyy', '.yyyyyy.', '..yyyy..'], TREE = ['...gg...', '..gggg..', '..ggwg..', '.gggggg.', '.hgggwg.', 'hhgggggg', '...tt...', '...tt...', '...tt...'], CLOUD = ['....wwww....', '..wwwwwwww..', '.wwwwwwwwwww', 'wwwwwwwwwwww', '.pppppppppp.'], SHIP = ['.....ww.....', '....wbbw....', '....wwww....', '.r.wwwwww.r.', 'rwwwwrrwwwwr', 'rwwwwwwwwwwr', 'r...oyyo...r'];
        const sprite = (art, s, p, deep = 1, m = G) => { art.forEach((r, j) => [...r].forEach((c, i) => { if (INK[c]) mesh(box(s, s, s * deep), m(INK[c]), (i + .5 - r.length / 2) * s, (art.length - j - .5) * s, 0, p); })); return p; };
        const single = (art, s, x, y, z, turn, m) => { const g = group(x, y, z); sprite(art, s, g, 1, m); fuse(g, true); g.rotation.y = turn; return g; };

        // the block in the middle kicks and never breaks: a box with a gem on it and a coin over it
        const mid = group(), midM = glow(GOLD); mesh(box(4, 2, 4), F(0x1aa6a0), 0, 1, 0, mid); for (const x of [1.75, -1.75]) for (const z of [1.75, -1.75]) for (const y of [.25, 1.75]) mesh(box(.6, .6, .6), F(0x0d5f6a), x, y, z, mid); fuse(mid, true); mesh(box(4.1, .28, 4.1), midM, 0, 2.05, 0, mid); for (let i = 0; i < 4; i++) { const q = group(0, 0, 0, mid); q.rotation.y = i * Math.PI / 2; ['..w..', '.www.', 'wwwww', '.www.', '..w..'].forEach((r, y) => [...r].forEach((c, x) => { if (c === 'w') mesh(box(.27, .27, .1), G(0xffffff), (x - 2) * .28, 1.55 - y * .28, 2.02, q); })); fuse(q, true); }
        const prize = single(COIN, .24, 0, 2.6, 0, 0), posts = [{g: mid, x: 0, z: 0, t: 0, c: GOLD}];

        // hills in steps around it: grass on top, earth below
        const hill = []; for (let x = -74; x <= 74; x += 4) for (let z = -74; z <= 74; z += 4) { const r = Math.hypot(x, z), d = -M.near('arcade', x, z).d; if (d < 8 || r > 74) continue; const n = Math.sin(x * .09 + 1) * Math.cos(z * .08) * 2.4 + Math.sin(x * .21 + z * .13) * 1.3; hill.push([x, z, Math.max(0, Math.round(Math.min(2.6, (d - 8) / 7) + Math.min(1, d / 30) * n))]); }
        const grown = hill.filter(h => h[2] > 0), tops = cubes(grown.length, flat(0xffffff), 4, 1, 4), earth = cubes(grown.length, flat(0xffffff), 3.98, 1, 3.98); grown.forEach(([x, z, h], i) => { const y = h * 2 - .6; O.scale.set(1, 1, 1); O.position.set(x, y - .5, z); O.updateMatrix(); tops.setMatrixAt(i, O.matrix); tops.setColorAt(i, K.set((x + z >> 2) % 2 ? 0x2fc488 : 0x26a878)); O.position.y = (y - 1) / 2 - .3; O.scale.y = y - .4; O.updateMatrix(); earth.setMatrixAt(i, O.matrix); earth.setColorAt(i, K.set((x + z >> 2) % 2 ? 0x5a2f86 : 0x4c2878)); }); O.scale.set(1, 1, 1);
        const still = group(); grown.filter((_, i) => i % 23 === 5).forEach(([x, z, h], i) => { if (Math.hypot(x, z) < 46) return; const g = group(x, h * 2 - .6, z, still); g.rotation.y = Math.atan2(-x, -z); sprite(TREE, .95, g, 1, F); });
        // a castle on both sides
        for (const s of [1, -1]) { const g = group(s * 67, 2, s * -21, still); g.rotation.y = Math.atan2(-s, s * .3); const a = F(0x8f7bd8), b = F(0x6a58b0); mesh(box(18, 10, 6), a, 0, 5, 0, g); for (const x of [-10, 10]) { mesh(box(6, 17, 6), b, x, 8, 0, g); for (const q of [-2.2, 0, 2.2]) mesh(box(1.3, 1.6, 6.2), b, x + q, 17.2, 0, g); mesh(box(1.6, 2.6, .2), G(GOLD), x, 11, 3.05, g); mesh(box(.3, 5, .3), F(0xffffff), x, 20, 0, g); mesh(box(3, 1.8, .3), G(PINK), x + 1.6, 21.6, 0, g); } for (let q = -3; q <= 3; q++) mesh(box(1.4, 1.6, 6), a, q * 2.6, 10.7, 0, g); mesh(box(4.4, 6, .3), G(0x120c30), 0, 3, 3.05, g); for (const q of [-5.5, 5.5]) mesh(box(1.6, 2.2, .2), G(GOLD), q, 6.4, 3.05, g); }
        fuse(still);
        // a low sun with stripes, twice, so that it is there whichever way you drive
        for (const s of [1, -1]) { const g = group(0, 0, s * 165); for (let i = 0; i < 26; i++) { const y = i * 2.4 - 6, w = Math.sqrt(Math.max(0, 1 - ((y - 14) / 34) ** 2)) * 34; if (i < 14 && i % 2 && i > 1) continue; mesh(box(Math.round(w / 2) * 4, 2.4, .5), G([0xff3d84, 0xff5a6e, 0xff7f57, 0xffa845, GOLD][Math.min(4, i / 5 | 0)]), 0, y, 0, g); } fuse(g, true); }
        // clouds, a ship that flies by, hearts and coins over the walls
        const sky2 = group(); for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU, g = group(Math.sin(a) * 84, 24 + i % 3 * 7, Math.cos(a) * 84, sky2); g.rotation.y = a + Math.PI; sprite(CLOUD, 1.5, g, 1.5); } fuse(sky2);
        const ship = group(); sprite(SHIP, .8, ship); fuse(ship, true);
        const toys = []; for (let k = 0; k < 4; k++) for (const s of [1, -1]) { const a = k * Math.PI / 2, x = s * 25.5, z = 26.5; toys.push(single((k + (s > 0)) % 2 ? COIN : HEART, .5, x * Math.cos(a) + z * Math.sin(a), 4, z * Math.cos(a) - x * Math.sin(a), 0)); }
        // the score on top, and stars of cubes
        const score = [0, 1].map(on => paint(1024, 160, g => { g.fillStyle = '#04030f'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#22f0ff'; for (let i = 0; i < 128; i++) for (const y of [0, 152]) if (i % 2 === on) g.fillRect(i * 8, y, 8, 8); g.textAlign = 'center'; g.font = `700 46px ${FONT}`; g.fillStyle = '#ff2a85'; g.fillText('1UP', 150, 58); g.fillText('HI-SCORE', 512, 58); g.fillText('2UP', 874, 58); g.font = `700 62px ${FONT}`; g.fillStyle = '#fff'; g.fillText('012800', 150, 124); g.fillText('999990', 512, 124); if (on) g.fillText('INSERT', 874, 92 + 30); else g.fillText('COIN', 874, 92 + 30); })), scoreM = glow(0xffffff, {map: score[0]}), rack = group();
        for (const s of [1, -1]) { const g = group(s * 41.5, 0, s * 41.5); g.rotation.y = Math.PI / 4 + (s > 0 ? Math.PI : 0); mesh(new THREE.PlaneGeometry(32, 5), scoreM, 0, 14.5, 0, g); const r = group(g.position.x, 0, g.position.z, rack); r.rotation.y = g.rotation.y; mesh(box(33.6, 6.6, 1), F(0x3b3490), 0, 14.5, -.7, r); for (const x of [12, -12]) mesh(box(1.6, 14, 1.6), F(0x3b3490), x, 6, -.8, r); } fuse(rack);
        const stars = cubes(170, glow(0xffffff), .8, .8, .8), SC = [0xffffff, CYAN, PINK, GOLD]; for (let i = 0; i < 170; i++) { const a = i * 2.4, r = 110 + i * 37 % 50; set(stars, i, Math.sin(a) * r, 26 + i * 53 % 80, Math.cos(a) * r, .6 + i % 3 * .5); stars.setColorAt(i, K.set(SC[i % 4])); }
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
        const boards = (g, x, y, w, h, tint) => { for (let i = 0; i < w / 1.3; i++) { const n = Math.abs(Math.sin((x + i) * 12.9898) * 43758.5) % 1, px = x + i * 1.3, r = tint[n * tint.length | 0]; g.fillStyle = r; g.fillRect(px, y, 1.24, h); g.strokeStyle = '#2a140c30'; g.lineWidth = .05; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(px + .2 + k * .36, y); g.lineTo(px + .25 + k * .36 + n * .1, y + h); g.stroke(); } g.fillStyle = '#ffe2b01c'; g.fillRect(px, y, .14, h); for (let q = (n * 9 | 0) + y; q < y + h; q += 7 + n * 3) { g.fillStyle = '#23120c'; g.fillRect(px, q, 1.24, .12); for (const e of [.25, .9]) for (const f of [-.25, .32]) { g.fillStyle = '#d9b48a'; g.fillRect(px + e, q + f, .1, .1); } } } };
        floor(map, g => {
          g.fillStyle = '#23120c'; g.fillRect(-W, -W, W * 2, W * 2); boards(g, -W, -W, W * 2, W * 2, ['#96653f', '#a57048', '#8a5b3a', '#ad7a50', '#9d6b49']);
          for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + i * 11 % 26; g.fillStyle = '#3a4a4a30'; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 1 + i % 3, .7 + i % 4 * .4, a, 0, 7); g.fill(); } // wet spots
          for (const s of [1, -1]) { g.save(); g.translate(s * 22, 0); g.globalAlpha = .75; circle(g, 6, '#fff0d2', .35); star(g, 0, 0, 5.4, '#1f8f94', 8, .4); star(g, 0, 0, 3.4, '#e0483c', 4, .3); g.globalAlpha = 1; g.restore(); for (let i = 0; i < 15; i++) { g.fillStyle = i % 2 ? '#fff0d2' : '#e0483c'; g.fillRect(s * 2.9 - .3, i * 2 - 15, .6, 2); } } // worn paint, and a warning along the gap
        });
        pits(map, 0x4a2c20, new THREE.MeshBasicMaterial({map: paint(512, 256, g => { g.scale(512 / 12, 256 / 6); g.fillStyle = '#1a0e0c'; g.fillRect(0, 0, 12, 6); boards(g, 0, 0, 12, 6, ['#5e4a42', '#685248', '#54423c']); })}));
        ramps(map, OLD, 0xb87a48); const posts = map.posts.map(p => post(p, 0xffc94d, RED));
        // a fence of planks with rope, life buoys and flags
        walls(map, {paints: [WOOD, 0x7d5036], foot: DARK, top: 0xffc36a, post: OLD, high: 1.15, more(g, long, i) {
          const n = Math.max(1, Math.round(long / 2.6)); for (let k = 0; k <= n; k++) { const x = (k / n - .5) * long; mesh(cyl(.24, .28, 2.9, 7), F(OLD), x, .9, .1, g); mesh(cyl(.3, .3, .2, 7), F(CREAM), x, 2.35, .1, g); if (k < n) for (let j = 0; j < 4; j++) { const a = -Math.sin(j / 4 * Math.PI) * .35, b = -Math.sin((j + 1) / 4 * Math.PI) * .35, l = long / n / 4, r = mesh(cyl(.07, .07, l * 1.06, 5), F(0xe8cf9a), x + (j + .5) * l, 2.1 + (a + b) / 2, .1, g); r.rotation.z = Math.PI / 2 + Math.atan2(b - a, l); } }
          for (let k = 0; k < long / 1.3 - 1; k++) mesh(box(.07, 1.1, .05), F(DARK), (k + 1) * 1.3 - long / 2, .5, -.51, g);
          if (long > 7) for (const x of long > 18 ? [-long / 4, long / 4] : [0]) for (let k = 0; k < 8; k++) mesh(new THREE.TorusGeometry(.55, .17, 6, 4, TAU / 8), F(k % 2 ? 0xffffff : RED), x, .85, -.62, g).rotation.z = k * TAU / 8;
        }});
        // the boxes: crates with fish and nets
        const crates = group(); for (const [x, z, w, d] of map.boxes) { mesh(box(w, 1.3, d), F(WOOD), x, .65, z, crates); const n = Math.round(d / 1.75); for (let i = 0; i <= n; i++) mesh(box(w + .12, 1.42, .16), F(OLD), x, .7, z + (i / n - .5) * (d - .16), crates); for (const y of [.2, 1.2]) mesh(box(w + .1, .18, d + .1), F(OLD), x, y, z, crates); mesh(box(w + .14, .1, d + .14), G(0xffd98a), x, 1.42, z, crates); for (let i = 0; i < 9; i++) { const f = mesh(new THREE.OctahedronGeometry(.36), F([0x9fd4e8, 0xffb08a, 0xd8e6ee][i % 3]), x + (i % 3 - 1) * .45, 1.55, z + (i - 4) * .7, crates); f.scale.set(.5, .4, 1.3); f.rotation.y = i; } } fuse(crates);
        // the legs under it, and the beams
        const piles = group(), leg = (x, z) => { mesh(cyl(.42, .5, -SEA + 1, 7), F(OLD), x, SEA / 2 - .6, z, piles); mesh(cyl(.56, .6, 1.6, 7), F(0x3f6a4a), x, SEA + .6, z, piles); };
        map.sides.forEach((_, i) => { const {g, long} = outside(map, i, .4, piles), n = Math.max(1, Math.round(long / 7)); for (let k = 0; k < n; k++) { mesh(cyl(.42, .5, -SEA + 1, 7), F(OLD), (k / n - .5) * long, SEA / 2 - .6, 0, g); mesh(cyl(.56, .6, 1.6, 7), F(0x3f6a4a), (k / n - .5) * long, SEA + .6, 0, g); } mesh(box(long, .5, .7), F(WOOD), 0, -.8, 0, g); });
        for (const s of [1, -1]) { for (let i = -2; i <= 2; i++) leg(s * 2.9, i * gapZ / 4); for (let i = -2; i < 2; i++) { const b = mesh(box(.3, .3, gapZ / 4 + 1.6), F(OLD), s * 2.9, SEA / 2 - 1, (i + .5) * gapZ / 4, piles); b.rotation.x = i % 2 ? .6 : -.6; } mesh(box(1, .5, gapZ + 2), F(WOOD), s * 2.8, -.75, 0, piles); }
        // where it broke: loose ends of planks over the gap, and planks that hang down
        for (const s of [1, -1]) for (let i = 0; i < gapZ - 1; i++) { const l = .25 + (i * 37 + s * 5) % 11 / 16; mesh(box(l, .12, .8), F([0x96653f, 0xa57048, 0x8a5b3a][i % 3]), s * (2.25 - l / 2), -.12, i + 1 - gapZ / 2, piles); }
        for (const [x, z, y, a, b] of [[1.9, -11, -1.6, .2, 1.3], [-1.9, 2, -1.7, -.1, -1.35], [1.9, 12, -1.5, .1, 1.4]]) mesh(box(3.2, .14, .8), F(0xa57048), x, y, z, piles).rotation.set(0, a, b);
        fuse(piles);

        // houses on their own legs in the water, joined by foot bridges
        const town = group(), house = (x, z, w, d, h, wall, roof, name) => {
          const g = group(x, 0, z, town); g.rotation.y = Math.atan2(-x, -z); mesh(box(w + 4, .6, d + 4), F(WOOD), 0, -.9, 0, g); for (const a of [1, 0, -1]) for (const b of [1, -1]) mesh(cyl(.5, .55, -SEA, 7), F(OLD), a * w / 2, SEA / 2 - 1, b * d / 2, g);
          mesh(box(w, h, d), F(wall), 0, h / 2 - .6, 0, g); for (let i = 0; i < h; i++) mesh(box(w + .08, .1, d + .08), F(OLD), 0, i, 0, g); mesh(box(w + .3, .5, d + .3), F(CREAM), 0, h - .6, 0, g); for (const s of [1, -1]) { const r = mesh(box(w + 2, .4, d * .64), F(roof), 0, h + d * .17, s * d * .27, g); r.rotation.x = s * .62; } mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, d * .36]].map(p => new THREE.Vector2(...p))), {depth: w - .1, bevelEnabled: false}).rotateY(Math.PI / 2), F(wall), .05 - w / 2, h - .5, 0, g);
          for (const q of [-.33, .33]) { mesh(box(w * .2, 2, .1), G(0xffdf90), q * w, 2.6, d / 2 + .06, g); mesh(box(w * .2 + .4, .25, .3), F(CREAM), q * w, 1.5, d / 2 + .1, g); } mesh(box(2, 3.4, .1), F(OLD), 0, 1.1, d / 2 + .08, g); board(w * .82, w * .15, paint(512, 96, q => lay(q, 512, 96, '#2a1712', name, 62, '#ffd98a')), 0, h - .4 - w * .02, d / 2 + .75, g); mesh(box(w * .84, w * .17, .3), F(CREAM), 0, h - .4 - w * .02, d / 2 + .55, g);
        };
        house(54, 18, 17, 9, 6, TEAL, RED, 'FISH AND CHIPS'); house(-54, -18, 17, 9, 6, 0xd8784a, 0x3f5f8a, 'BAIT SHOP'); house(-50, 30, 14, 9, 7, 0xe8c27a, TEAL, 'BOAT RIDES'); house(50, -30, 14, 9, 7, 0x9a6fa8, 0xffb35c, 'ICE CREAM');
        for (const s of [1, -1]) { const b = group(s * 41.5, 0, s * 9, town); for (let i = 0; i < 9; i++) mesh(box(.9, .16, 2.4), F(i % 2 ? WOOD : 0x96653f), i * 1.02 - 4.2, -.7 - Math.sin(i / 8 * Math.PI) * .7, i * .4 * s, b); } fuse(town);
        // a lighthouse on a rock; its light goes around
        const rock = group(-66, SEA, 58), tower = group(0, 0, 0, rock); [[0, 0, 11], [8, 4, 7], [-8, -3, 8], [3, -9, 6]].forEach(([x, z, r], i) => { mesh(new THREE.DodecahedronGeometry(r), F(i % 2 ? 0x5f6a78 : 0x6f7a88), x, -r * .35, z, tower).rotation.set(i, i * 2, 0); });
        for (let i = 0; i < 6; i++) mesh(cyl(4.6 - (i + 1) * .3, 4.6 - i * .3, 5.2, 16), F(i % 2 ? 0xffffff : RED), 0, 7 + i * 5.2, 0, tower); mesh(cyl(4, 4, .8, 16), F(DARK), 0, 36, 0, tower); mesh(cyl(2, 2, 3.6, 12), G(0xfff3c0), 0, 38, 0, tower); mesh(new THREE.ConeGeometry(3.2, 3, 16), F(RED), 0, 41.4, 0, tower); fuse(tower, true);
        const ray = group(0, 38, 0, rock); for (const s of [1, -1]) { const c = mesh(new THREE.CylinderGeometry(9, 1, 80, 14, 1, true).rotateX(Math.PI / 2), glow(0xfff0b8, {...add, opacity: .13, side: THREE.DoubleSide}), 0, 0, s * 41, ray); if (s < 0) c.rotation.y = Math.PI; }
        // boats: two to row, two that sail, and buoys
        const afloat = [[43, 0, .3, 0], [-43, 0, 3.4, 0], [30, 48, 1.2, 2], [-28, -52, 4.2, 2], [40, 24, 0, 1], [-40, -24, 0, 1], [8, 44, 0, 1]].map(([x, z, a, kind], i) => {
          const g = group(x, SEA, z), c = [RED, TEAL, 0xffc94d, 0xffffff][i % 4]; g.rotation.y = a; if (kind === 1) { mesh(cyl(.5, 1.1, 1.6, 8), F(RED), 0, .6, 0, g); mesh(cyl(.35, .5, .8, 8), F(0xffffff), 0, 1.8, 0, g); mesh(ball(.3), G(0xfff1b0), 0, 2.4, 0, g); fuse(g, true); return g; }
          const k = kind ? 2.2 : 1; mesh(box(2.2 * k, k, 5 * k), F(c), 0, .3 * k, 0, g); const p = mesh(cyl(1.1 * k, 1.1 * k, k, 3), F(c), 0, .3 * k, 2.9 * k, g); p.scale.z = 1.4; mesh(box(1.7 * k, .1, 4.4 * k), F(OLD), 0, .82 * k, 0, g); for (const q of [1, -1]) mesh(box(1.9 * k, .14, .5), F(CREAM), 0, .95 * k, q * k, g);
          if (kind) { mesh(cyl(.18, .24, 19, 6), F(OLD), 0, 10, .6, g); for (const [w, h, s, y] of [[7, 14, -1, 4], [5, 11, 1, 4.4]]) { const t = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w * s, 0), new THREE.Vector2(0, h)]); mesh(new THREE.ExtrudeGeometry(t, {depth: .12, bevelEnabled: false}).rotateY(-Math.PI / 2), F(s > 0 ? c : CREAM), 0, y, .6 + s * .4, g); } } fuse(g, true); return g;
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
          const {g, long} = outside(map, i, 2.2, masts), a = g.rotation.y, n = Math.max(2, Math.round(long / 1.9)), low = Math.min(1.8, long / 7); mesh(cyl(.14, .2, 9.4, 6), F(OLD), -long / 2, 4, 0, g); mesh(ball(.3), G(0xfff1b0), -long / 2, 8.8, 0, g);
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
        const W = span(), {line, half, deep} = map.goal, TEAM = [0x22c8ff, 0xff2a85], css = c => '#' + c.toString(16).padStart(6, '0'); // the goal at +x belongs to blue
        sky([[0, '#0a1030'], [.32, '#1c2a66'], [.47, '#6a4a9c'], [.52, '#ff9a6a'], [.56, '#1b2340']]);
        floor(map, g => {
          for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#2f9e4a' : '#37b056'; g.fillRect(-W + i * W / 10, -W, W / 10 + .05, W * 2); }
          for (let i = 0; i < 1400; i++) { g.fillStyle = i % 2 ? '#ffffff10' : '#0a3a1a1c'; g.fillRect((Math.random() - .5) * W * 2, (Math.random() - .5) * W * 2, .12, .5); }
          for (const s of [1, -1]) { g.fillStyle = css(TEAM[s > 0 ? 0 : 1]) + '66'; g.fillRect(s > 0 ? line : -line - deep, -half, deep, half * 2); }
          g.strokeStyle = '#ffffffdd'; g.lineWidth = .35; g.beginPath(); g.moveTo(0, -W); g.lineTo(0, W); g.stroke(); circle(g, 7, '#ffffffdd', .35); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, .6, 0, 7); g.fill();
          for (const s of [1, -1]) { g.strokeStyle = '#ffffffdd'; g.strokeRect(s > 0 ? line - 9 : -line, -half - 3, 9, half * 2 + 6); g.lineWidth = .6; g.strokeStyle = css(TEAM[s > 0 ? 0 : 1]); g.beginPath(); g.moveTo(s * line, -half); g.lineTo(s * line, half); g.stroke(); g.lineWidth = .35; g.strokeStyle = '#ffffffdd'; g.beginPath(); g.arc(s * (line - 9), 0, 4, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
        });
        ground(F(0x1a2a3a));
        const ads = [['BIG BONK', '#7a4fd0', '#fff'], ['RAM COLA', '#e02a4c', '#fff'], ['BUMP TIRES', '#ffc62e', '#20243a'], ['GOAL GUM', '#14a37a', '#fff']].map(([t, a, b]) => glow(0xe8eef6, {map: paint(256, 64, g => lay(g, 256, 64, a, t, 44, b))}));
        walls(map, {paints: [0xf4f8ff], foot: 0x2a3560, top: 0xfff14a, post: 0x2a3560, more(g, long, i) { if (long > 9) for (let k = 0, n = Math.floor(long / 5); k < n; k++) mesh(new THREE.PlaneGeometry(3.8, .8), ads[(k + i) % 4], (k + .5 - n / 2) * long / n, .78, -.52, g).rotation.y = Math.PI; }});
        // the goals: posts in the color of the team, and a net that you can see through
        const net = new THREE.MeshBasicMaterial({map: paint(64, 64, g => { g.strokeStyle = '#ffffffcc'; g.lineWidth = 2.5; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }), transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false}); net.map.wrapS = net.map.wrapT = THREE.RepeatWrapping;
        const sheet = (w, h) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 3, u.getY(i) * h / 3); return q; }, goals = group(), high = 5.6;
        for (const s of [1, -1]) {
          const g = group(s * line, 0, 0, goals), m = G(TEAM[s > 0 ? 0 : 1]); if (s < 0) g.rotation.y = Math.PI;
          for (const q of [1, -1]) { mesh(cyl(.32, .32, high, 10), m, 0, high / 2, q * (half + .3), g); mesh(cyl(.16, .16, 3, 6), m, deep, 1.5, q * (half + .3), g); mesh(sheet(deep, 3), net, deep / 2, 1.5, q * (half + .3), g); }
          mesh(cyl(.32, .32, half * 2 + 1.2, 10).rotateX(Math.PI / 2), m, 0, high, 0, g); mesh(cyl(.16, .16, half * 2 + .6, 6).rotateX(Math.PI / 2), m, deep, 3, 0, g);
          const top = mesh(sheet(half * 2 + .6, Math.hypot(deep, high - 3)).rotateX(UP).rotateY(Math.PI / 2), net, deep / 2, (high + 3) / 2, 0, g); top.rotation.z = -Math.atan2(high - 3, deep);
        }
        fuse(goals);
        // stands along both long sides, half blue and half pink, with people in them
        const P = [], stand = group(); for (const s of [1, -1]) for (let r = 0; r < 6; r++) {
          const z = s * (31 + r * 2.7), y = 1.2 + r * 1.7; mesh(box(78, y + .6, 2.7), F(r % 2 ? 0x2c3a6e : 0x223060), 0, y / 2 - .3, z, stand); for (const q of [1, -1]) mesh(box(38.6, .4, .3), F(TEAM[q > 0 ? 0 : 1]), q * 19.5, y + .2, z - s * 1.2, stand);
          for (let i = 0; i < 40; i++) if (i % 10 !== 5 && Math.random() < .85) { const x = (i - 19.5) * 1.92; P.push([x, y + .75, z, i * .7 + r, x > 0 ? 0 : 1]); }
        }
        // light masts in the corners, and a big board behind each goal
        for (const x of [1, -1]) for (const z of [1, -1]) { mesh(cyl(.5, .8, 24, 8), F(0x55628c), x * 47, 11, z * 30, stand); const g = group(x * 47, 24, z * 30, stand); g.rotation.y = Math.atan2(-x * 47, -z * 30); mesh(box(9, 4.4, .8), F(0x2a3560), 0, 0, 0, g); for (let i = 0; i < 8; i++) mesh(box(1.7, 1.5, .3), G(0xfffbe0), (i % 4 - 1.5) * 2.1, i < 4 ? 1 : -1, .5, g); }
        const show = paint(512, 192, g => { lay(g, 512, 192, '#0a1030', 'BUMPER BALL', 74, '#fff14a'); g.strokeStyle = '#22c8ff'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 180); });
        for (const s of [1, -1]) { const g = group(s * 54, 12, 0, stand); g.rotation.y = -s * Math.PI / 2; mesh(box(25, 9.8, 1), F(0x2a3560), 0, 0, -.6, g); board(24, 9, show, 0, 0, 0, g); for (const q of [9, -9]) mesh(box(1, 12, 1), F(0x2a3560), q, -8, -.6, g); } fuse(stand);
        const some = (geo, n) => { const o = new THREE.InstancedMesh(geo, flat(0xffffff), n); o.frustumCulled = false; land(o); return o; }, bodies = some(box(.95, 1.2, .7), P.length), heads = some(new THREE.IcosahedronGeometry(.4, 0), P.length), O = new THREE.Object3D(), K = new THREE.Color();
        P.forEach((p, i) => { bodies.setColorAt(i, K.set((p[4] ? [0xff2a85, 0xff6aa8, 0xffffff, 0xd01a68] : [0x22c8ff, 0x1f6fe0, 0xffffff, 0x7fe0ff])[i * 7 % 4])); heads.setColorAt(i, K.set([0xf2c7a0, 0xc98d62, 0x8a5a3c, 0xffdcc0][i * 5 % 4])); });
        let joy = [0, 0], was = -1; // who jumps now, after a goal of its team
        const cheer = now => { P.forEach((p, i) => { O.position.set(p[0], p[1] + Math.max(0, Math.sin(now * (2.4 + joy[p[4]] * 6) + p[3])) * (.2 + joy[p[4]] * .9), p[2]); O.updateMatrix(); bodies.setMatrixAt(i, O.matrix); O.position.y += .95; O.updateMatrix(); heads.setMatrixAt(i, O.matrix); }); bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; }; cheer(0);
        return {posts: [], fog: 0x2a3566, light: [0xfff4e4, 0x4a6a5a, 1, 0xffffff, .55], line: [0x1c5a2c, .5], tick(S, dt, now) {
          joy = joy.map(v => Math.max(0, v - dt * .4)); if (S.mode === 'ball' && S.game.n !== was) { if (S.game.n > was && was >= 0 && S.ball) joy[S.ball.x > 0 ? 1 : 0] = 1; was = S.game.n; }
          cheer(now);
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
        const W = span(), all = [0xff8ac2, 0xffc94d, 0x5fc8f4, 0xa184f2], [x0, z0] = [11, 7], UPON = 4, rnd = i => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5; return q - Math.floor(q); };
        sky([[0, '#3a6ae0'], [.3, '#7fb2ff'], [.44, '#c9d6ff'], [.5, '#ffdcee'], [.53, '#fff0e6'], [1, '#e8ecff']]);
        // the stage: a cross, see `decks` in cart-maps.js
        const cross = [[x0, -z0], [x0, z0], [z0, z0], [z0, x0], [-z0, x0], [-z0, z0], [-x0, z0], [-x0, -z0], [-z0, -z0], [-z0, -x0], [z0, -x0], [z0, -z0]], trace = g => { g.beginPath(); cross.forEach(([x, z]) => g.lineTo(x, z)); g.closePath(); };
        // glazed tiles from close, in grey: four by four, each a bit different and a bit round
        const tiles = paint(512, 512, g => { g.fillStyle = '#828282'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) {
          const x = i % 4 * 128 + 2, y = (i >> 2) * 128 + 2, v = 150 + rnd(i) * 16 | 0; g.save(); g.beginPath(); g.roundRect(x, y, 124, 124, 9); g.fillStyle = `rgb(${v},${v},${v})`; g.fill(); g.clip();
          const l = g.createLinearGradient(x, y, x + 124, y + 124); l.addColorStop(0, '#ffffff38'); l.addColorStop(.45, '#ffffff06'); l.addColorStop(1, '#00000018'); g.fillStyle = l; g.fillRect(x, y, 124, 124);
          for (let k = 0; k < 2; k++) { g.strokeStyle = k % 2 ? '#ffffff16' : '#0000000a'; g.lineWidth = 2 + rnd(i + k) * 7; g.beginPath(); const q = y + rnd(i * 9 + k) * 124; g.moveTo(x, q); g.bezierCurveTo(x + 40, q + 30 * (rnd(k + i) - .5), x + 80, q - 40 * (rnd(k * 3 + i) - .5), x + 124, q + 20); g.stroke(); }
          g.strokeStyle = '#ffffff70'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 3, y + 121); g.lineTo(x + 3, y + 3); g.lineTo(x + 121, y + 3); g.stroke(); g.strokeStyle = '#00000026'; g.beginPath(); g.moveTo(x + 121, y + 3); g.lineTo(x + 121, y + 121); g.lineTo(x + 3, y + 121); g.stroke(); g.restore();
        } });
        // one picture for the floor, the top of the stage and the ramps: what lies under the stage can not be seen, so the top is painted there
        const gold = '#d9a94a', ground0 = floor(map, g => {
          for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#f6e7cb' : '#dccdf0'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 44, i / 24 * TAU, (i + 1.03) / 24 * TAU); g.fill(); }
          for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.strokeStyle = gold; g.lineWidth = .1; g.beginPath(); g.moveTo(Math.sin(a) * 20, Math.cos(a) * 20); g.lineTo(Math.sin(a) * 29, Math.cos(a) * 29); g.stroke(); }
          circle(g, 31.5, '#b7a0ec', 4.4); circle(g, 29.2, gold, .28); circle(g, 33.8, gold, .28); for (let i = 0; i < 48; i++) { const a = (i + .5) / 48 * TAU, x = Math.sin(a) * 31.5, y = Math.cos(a) * 31.5; if (i % 2) { g.fillStyle = '#ffd9ec'; g.beginPath(); g.arc(x, y, .42, 0, 7); g.fill(); } else star(g, x, y, 1.15, '#ffe6a0', 5, .45, Math.PI - a); }
          circle(g, 20, '#f09ac6', .7); circle(g, 20.55, gold, .14); circle(g, 19.45, gold, .14);
          map.bases.forEach(([x, z], i) => { const c = i ? '#ff2a85' : '#22c8ff'; g.fillStyle = c + '30'; g.beginPath(); g.arc(x, z, 9, 0, 7); g.fill(); g.strokeStyle = c; g.lineWidth = .5; g.stroke(); g.lineWidth = .14; g.beginPath(); g.arc(x, z, 8.3, 0, 7); g.stroke(); });
          g.lineJoin = 'round'; g.strokeStyle = '#2a185016'; for (const w of [4.4, 3.2, 2.2, 1.4, .7]) { g.lineWidth = w; trace(g); g.stroke(); for (const [x, z, w2, d] of map.ramps) { g.beginPath(); g.rect(x - w2 / 2, z - d / 2, w2, d); g.stroke(); } } // soft shadow around the stage
          for (const [x, z, w, d, ux] of map.ramps) { // ramps: planks with a runner in the middle
            g.save(); g.translate(x, z); if (ux) g.rotate(Math.PI / 2); const a = (ux ? d : w) / 2, l = (ux ? w : d) / 2; for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#f3dcc2' : '#e9cdb4'; g.fillRect(-a, -l + i * l / 10, a * 2, l / 10 + .02); g.fillStyle = '#8a5a5a50'; g.fillRect(-a, -l + i * l / 10, a * 2, .06); }
            g.fillStyle = '#c6aaf0'; g.fillRect(-2.1, -l, 4.2, l * 2); g.fillStyle = gold; for (const s of [-2.1, 1.96]) g.fillRect(s, -l, .14, l * 2); g.restore();
          }
          trace(g); g.save(); g.clip(); g.fillStyle = '#ead9f4'; g.fillRect(-12, -12, 24, 24); for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#f8ead2' : '#f3bfdc'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 16, i / 32 * TAU, (i + 1) / 32 * TAU); g.fill(); }
          g.strokeStyle = '#8f74d8'; g.lineWidth = 1.5; trace(g); g.stroke(); g.restore(); g.strokeStyle = gold; g.lineWidth = .5; trace(g); g.stroke();
          circle(g, 6.2, gold, .22); g.fillStyle = '#8f74d8'; g.beginPath(); g.arc(0, 0, 5.2, 0, 7); g.fill(); circle(g, 5.2, gold, .22); star(g, 0, 0, 4.9, '#ffe6a0', 8, .5); star(g, 0, 0, 3.1, '#f3a8d0', 8, .5, Math.PI / 8);
        }, [tiles, 6.4]), uvs = geo => { const P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + W) / W / 2, (W - P.getZ(i)) / W / 2); return geo; };
        mesh(uvs(new THREE.ShapeGeometry(new THREE.Shape(cross.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(UP)), ground0.material, 0, UPON, 0);
        walls(map, {set: 'sky', paints: [0xff8cc4, 0x9f86f0]});
        // the ramps, and the sides of the stage between them, with a row of round lamps
        const stage = group(), bulb = (x, y, z, r, p) => mesh(new THREE.CircleGeometry(r, 8), L(0xffefc0), x, y, z, p);
        for (const [x, z, w, d, ux, uz, low, high] of map.ramps) { const o = put('sky', 'ramp', 0xff8cc4, x, 0, z, stage); o.rotation.y = Math.atan2(ux, uz); const geo = new THREE.PlaneGeometry(w, d).rotateX(UP).translate(x, 0, z), P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, low + (high - low) * (((P.getX(i) - x) * ux + (P.getZ(i) - z) * uz) / (ux ? w : d) + .5) + .01); mesh(uvs(geo), ground0.material); }
        const side = (x, z, long, turn) => { const g = group(x, 0, z, stage); g.rotation.y = turn; put('sky', 'panel', 0xff8cc4, 0, 0, 0, g).scale.x = long / 4; for (let i = 0; i < 8; i++) bulb((i - 3.5) * long / 8, 3.8, .125, .075, g); };
        for (const s of [1, -1]) for (const q of [1, -1]) { side(s * x0, q * 5.25, 3.5, s * Math.PI / 2); side(q * 5.25, s * x0, 3.5, s > 0 ? 0 : Math.PI); side(s * 9, q * z0, 4, q > 0 ? 0 : Math.PI); side(s * z0, q * 9, 4, s * Math.PI / 2); for (const [a, b] of [[x0, z0], [z0, x0]]) round('sky', 'column', 4, 0xffffff, s * (a - .12), 0, q * (b - .12), stage); }
        fuse(stage);
        const posts = map.posts.map(([x, z], i) => { const g = round('sky', 'post', 4, all[i], x, 0, z); mesh(new THREE.TorusGeometry(1.1, .05, 4, 24).rotateX(Math.PI / 2), L(all[i]), 0, 1.42, 0, g); mesh(new THREE.IcosahedronGeometry(.34, 1), L(0xfff1b0), 0, 2.3, 0, g); fuse(g, true); return {g, x, z, t: 0, c: all[i]}; });
        // a sea of clouds far below, clouds around the edge and in the air, and tents that stand on clouds
        const puffs = group(), puff = (x, y, z, s, turn, i) => { const o = put('sky', i % 2 ? 'cloudb' : 'cloud', 0xffffff, x, y, z, puffs); o.scale.setScalar(s); o.rotation.y = turn; return o; };
        const sea = paint(1024, 1024, g => { g.fillStyle = '#eef0ff'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 420; i++) { const r = 30 + rnd(i) * 80, x = rnd(i * 3) * 1024, y = rnd(i * 5 + 1) * 1024, c = ['#ffffff', '#d3daf8', '#ffe6f2'][i % 3]; for (const a of [-1024, 0, 1024]) for (const b of [-1024, 0, 1024]) { if (x + a < -r || x + a > 1024 + r || y + b < -r || y + b > 1024 + r) continue; const l = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, r); l.addColorStop(0, c + 'b0'); l.addColorStop(1, c + '00'); g.fillStyle = l; g.fillRect(x + a - r, y + b - r, r * 2, r * 2); } } }); sea.wrapS = sea.wrapT = THREE.RepeatWrapping; sea.repeat.set(4, 4);
        mesh(new THREE.PlaneGeometry(420, 420).rotateX(UP), new THREE.MeshBasicMaterial({map: sea}), 0, -14, 0);
        ringed(14, (x, z, a, i) => puff(x * 43, -3.6 - i % 2 * .5, z * 43, .95, a, i)); ringed(7, (x, z, a, i) => puff(x * (70 + i % 3 * 12), -9 - i % 2 * 2, z * (70 + i % 3 * 12), 1.9, a + i, i), .5); ringed(9, (x, z, a, i) => puff(x * 112, 10 + i * 5 % 4 * 10, z * 112, 2 + i % 3 * .5, a, i));
        ringed(8, (x, z, a, i) => { const r = 50.5; round('sky', 'tent', 8, all[i % 4], x * r, -.6, z * r, puffs).rotation.y = a; puff(x * (r + 1), -3.4, z * (r + 1), 1.15, a, i + 1); }, .5);
        // party balloons between the tents
        ringed(8, (x, z, a, i) => { for (let k = 0; k < 4; k++) { const q = a + k * 2.4, d = k ? 1.3 : 0, h = 5.6 + k * 1.3 % 2.4, bx = x * 46.5 + Math.sin(q) * d, bz = z * 46.5 + Math.cos(q) * d, o = put('sky', 'loon', [0xff5fa8, 0xffc23a, 0x3fb8f0, 0x9a7af0, 0xff8a5a][(k + i) % 5], bx, h, bz, puffs); o.rotation.y = q; const t = mesh(cyl(.025, .025, h, 3), F(0xffffff), (bx + x * 46.5) / 2, h / 2 - .9, (bz + z * 46.5) / 2, puffs); t.rotation.set(Math.cos(q) * d / h, 0, -Math.sin(q) * d / h); } });
        for (const s of [1, -1]) puff(-128 + s * 24.5, -11, -40 - s * 79, 2, s, 0); // where the rainbow comes down
        fuse(puffs);
        // a rainbow behind it all
        const bow = mesh(new THREE.RingGeometry(74, 92, 64, 1, 0, Math.PI), new THREE.MeshBasicMaterial({transparent: true, opacity: .5, depthWrite: false, fog: false, side: THREE.DoubleSide, map: paint(512, 512, g => { const l = g.createRadialGradient(256, 256, 256 * 74 / 92, 256, 256, 255); ['#a07cff00', '#a07cff', '#5fb4ff', '#6fe0a0', '#ffe46a', '#ffa45f', '#ff6f9a', '#ff6f9a00'].forEach((c, i) => l.addColorStop(i / 7, c)); g.fillStyle = l; g.fillRect(0, 0, 512, 512); })}), -128, -16, -40); bow.rotation.y = Math.PI / 2 - .3; bow.renderOrder = -4;
        // balloons with a basket fly around, and two of them carry a sign
        const flyer = (c, p) => { const g = group(0, 0, 0, p); round('sky', 'balloon', 8, c, 0, 0, 0, g); put('sky', 'basket', 0xffffff, 0, 0, 0, g); fuse(g, true); return g; }, fly = all.concat(0xff7a6a).map(c => flyer(c));
        const word = paint(512, 128, g => { g.font = `700 104px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#ff5fb0'; g.lineWidth = 15; g.strokeText('SKY FAIR', 256, 70, 480); g.fillStyle = '#fff6e0'; g.fillText('SKY FAIR', 256, 70, 480); });
        const signs = [1, -1].map(s => { const g = group(0, 15, s * 60), all2 = group(0, 0, 0, g); g.rotation.y = s > 0 ? Math.PI : 0; put('sky', 'sign', 0xffffff, 0, 0, 0, all2).scale.setScalar(1.35); for (const q of [1, -1]) { const b = round('sky', 'balloon', 8, q > 0 ? 0xff8ac2 : 0x5fc8f4, q * 6.6, 10.2, 0, all2); b.scale.setScalar(.78); for (const e of [.5, -.5]) mesh(cyl(.06, .06, 4.2, 4), F(0xffe6b0), q * 6.6 + e, 4.2, 0, all2); } fuse(all2, true); board(14.4, 3.6, word, 0, 0, .46, g, {transparent: true}).material.userData.glow = true; return g; });
        const turn = [1, -1].map(s => wheel(s * 30, 16, s * 74));
        function wheel(x, y, z) { // a big wheel out of 14 equal pieces, with a cabin on each
          const at = group(x, y, z), rim = group(0, 0, 0, at), n = 14, cabins = [], legs = group(); at.rotation.y = Math.atan2(-x, -z); legs.rotation.y = at.rotation.y; legs.position.set(x, y, z);
          for (let i = 0; i < n; i++) put('sky', 'wheel', 0xff8ac2, 0, 0, 0, rim).rotation.z = -i / n * TAU; put('sky', 'hub', 0xff8ac2, 0, 0, 0, rim); fuse(rim, true);
          for (let i = 0; i < n; i++) { const c = group(0, 0, 0, at); put('sky', 'cabin', all[i % 4], 0, 0, 0, c); fuse(c, true); cabins.push(c); }
          const H = y + 10, lean = .42, step = H / Math.cos(lean) / 8; for (const s of [1, -1]) for (const q of [1, -1]) { const l = group(0, 0, q * 2.9, legs); l.rotation.z = s * lean; for (let k = 0; k < 8; k++) { const o = put('sky', 'leg', 0xffffff, 0, -(k + 1) * step, 0, l); o.scale.y = step / 4; } } fuse(legs);
          return now => { const t = now * .07; rim.rotation.z = -t; cabins.forEach((c, i) => { const a = i / n * TAU + t; c.position.set(Math.sin(a) * 15, Math.cos(a) * 15, 0); c.rotation.z = Math.sin(now * .8 + i) * .05; }); };
        }
        return {posts, fog: 0xe6ecff, light: [0xffffff, 0xd8c8e8, 1, 0xfff0dc, .55], tick(S, dt, now) {
          for (const f of turn) f(now); sea.offset.set(now * .0016, now * .0009); signs.forEach((g, i) => { g.position.y = 15 + Math.sin(now * .6 + i * 2) * .5; g.rotation.z = Math.sin(now * .45 + i) * .025; });
          fly.forEach((g, i) => { const a = now * .03 + i * 1.257; g.position.set(Math.sin(a) * 68, 21 + i * 3 + Math.sin(now * .5 + i), Math.cos(a) * 68); g.rotation.y = a * 3; });
        }};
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
