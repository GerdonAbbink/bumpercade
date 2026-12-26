// What the hull of a cart is painted with, when it is not plain paint. Galaxy and lava are the ones from BeamCade. Only drawing.
(function (root) {
  'use strict';
  root.CartSkins = (THREE, paint) => {
    const N = 128, WRAP = THREE.RepeatWrapping, tile = (t, x, y) => { t.wrapS = t.wrapT = WRAP; t.repeat.set(x, y); return t; };
    const dice = sd => () => (sd = sd * 16807 % 2147483647) / 2147483647; // the same picture every time
    const wrap = (g, f) => { for (const x of [-N, 0, N]) for (const y of [-N, 0, N]) { g.save(); g.translate(x, y); f(g); g.restore(); } }; // 9 copies, so that it goes round with no seam
    const weave = tile(paint(32, 32, g => { g.fillStyle = '#23252e'; g.fillRect(0, 0, 32, 32); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#3d414e' : '#14151b'; g.fillRect(i * 8 + 1, j * 8 + 1, 7, 7); } }), 11, 11);
    // the lights of the fair, as metal sees them
    const lights = paint(256, 128, g => { const l = g.createLinearGradient(0, 0, 0, 128); [[0, '#fff'], [.3, '#b9c4e8'], [.47, '#ffd9f0'], [.5, '#ff5ea8'], [.53, '#30205c'], [1, '#6a70a8']].forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, 256, 128); ['#22f0ff', '#ffd166', '#fff', '#ff2a85', '#fff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(12 + i * 51, 18 + i % 2 * 18, 26, 7); }); });
    lights.mapping = THREE.EquirectangularReflectionMapping;
    const stars = tile(paint(N, N, g => {
      const rnd = dice(7); g.fillStyle = '#05021a'; g.fillRect(0, 0, N, N);
      for (let i = 0; i < 10; i++) { const x = rnd() * N, y = rnd() * N, r = 20 + rnd() * 34, c = ['120,40,255', '255,43,214', '34,140,255', '80,20,160'][i % 4]; wrap(g, q => { const l = q.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${c},.6)`); l.addColorStop(1, `rgba(${c},0)`); q.fillStyle = l; q.fillRect(x - r, y - r, r * 2, r * 2); }); }
      for (let i = 0; i < 90; i++) { const x = rnd() * N, y = rnd() * N, b = rnd(), s = b > .88 ? 3 : 1.5; g.fillStyle = b > .88 ? '#fff' : `rgba(220,220,255,${.4 + b * .5})`; g.fillRect(x, y, s, s); }
    }), 3, 3);
    const cracks = tile(paint(N, N, g => {
      const rnd = dice(7); g.fillStyle = '#1c0904'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round';
      for (let i = 0; i < 9; i++) {
        const pts = [[rnd() * N, rnd() * N]]; for (let k = 0; k < 7; k++) { const p = pts[k]; pts.push([p[0] + (rnd() - .5) * 40, p[1] + (rnd() - .5) * 40]); }
        const w = 2 + rnd() * 3; wrap(g, q => { for (const [lw, c] of [[w * 3, 'rgba(255,60,0,.35)'], [w, '#ff7a10'], [w * .4, '#ffe070']]) { q.strokeStyle = c; q.lineWidth = lw; q.beginPath(); pts.forEach((p, k) => k ? q.lineTo(...p) : q.moveTo(...p)); q.stroke(); } });
      }
    }), 3, 3);
    const hues = tile(paint(256, 4, g => { const l = g.createLinearGradient(0, 0, 256, 0); for (let i = 0; i <= 12; i++) l.addColorStop(i / 12, `hsl(${i * 30},100%,58%)`); g.fillStyle = l; g.fillRect(0, 0, 256, 4); }), 1, 1);
    const lit = (map, k) => new THREE.MeshPhongMaterial({map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k, shininess: 60, specular: 0x555566}), metal = (color, emissive) => new THREE.MeshPhongMaterial({color, envMap: lights, reflectivity: 1, emissive, shininess: 90});
    const mats = {carbon: new THREE.MeshPhongMaterial({map: weave, shininess: 60, specular: 0x8890a8}), chrome: metal(0xffffff, 0x20222c), gold: metal(0xffc23d, 0x4a2c00), lava: lit(cracks, .9), galaxy: lit(stars, .75), rainbow: lit(hues, .45)};
    // the loose cubes of a cart with this skin
    const BITS = {carbon: [0x343744], chrome: [0xdfe5f2], gold: [0xffc23d, 0xe09a20], lava: [0x2a0f06, 0x2a0f06, 0xff7a10, 0xffe070], galaxy: [0x1a0a50, 0x7828ff, 0xff2bd6, 0x228cff], rainbow: [0xff3b3b, 0xffa53b, 0xfff03b, 0x3bff6a, 0x3be3ff, 0x6a7bff, 0xc35bff]};
    const GLOW = .2, gloss = c => new THREE.MeshPhongMaterial({color: c, emissive: new THREE.Color(c).multiplyScalar(GLOW), envMap: lights, combine: THREE.MixOperation, reflectivity: .12, shininess: 70, specular: 0x777788}); // plain paint, polished
    return {
      mats, GLOW, gloss, tone: skin => { const l = BITS[skin]; return l ? l[Math.random() * l.length | 0] : null; },
      move(t, calm) { const k = calm ? 0 : t; stars.offset.x = k * .03 % 1; cracks.offset.y = k * .04 % 1; hues.offset.x = k * .3 % 1; mats.lava.emissiveIntensity = calm ? .9 : .85 + .25 * Math.sin(t * 2.2); }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
