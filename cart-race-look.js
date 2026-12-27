// How the race looks: the gates over the road, the finish line, and arrows on the floor. Only drawing; the rules are in cart-modes.js, the track of each map in cart-maps.js.
(function (root) {
  'use strict';
  const NEXT = 0xd9ff00, REST = 0x22f0ff, TALL = 3.4;
  function look(THREE, scene, D) {
    const {mesh, glow, flat, add, paint, box, cyl} = D, UP = -Math.PI / 2, made = {}; let on = null, was = -1, flash = 0;
    const fade = paint(8, 64, g => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#0000'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, 8, 64); });
    const flags = paint(256, 32, g => { for (let i = 0; i < 16; i++) for (let k = 0; k < 2; k++) { g.fillStyle = (i + k) % 2 ? '#f4f7ff' : '#101026'; g.fillRect(i * 16, k * 16, 16, 16); } });
    const restM = glow(REST, {...add, opacity: .3}), nextM = glow(NEXT), curtainM = glow(NEXT, {...add, opacity: .3, map: fade, side: THREE.DoubleSide}), flagM = new THREE.MeshBasicMaterial({map: flags}), poleM = flat(0x2a2d55), lampM = glow(REST);
    const sign = new THREE.Shape(); [[0, .8], [-1.1, -.3], [-1.1, -.9], [0, .2], [1.1, -.9], [1.1, -.3]].forEach(([x, y], i) => i ? sign.lineTo(x, y) : sign.moveTo(x, y)); const signG = new THREE.ShapeGeometry(sign).rotateX(UP);

    function make(map) {
      const all = new THREE.Group(), l = map.track.gates; scene.add(all);
      const gates = l.map((g, i) => {
        const o = new THREE.Group(); o.position.set(g.x, 0, g.z); o.rotation.y = Math.atan2(g.dx, g.dz); all.add(o); // x runs along the gate, z is the way you drive
        if (!i) mesh(new THREE.PlaneGeometry(g.len, 1.8).rotateX(UP), flagM, 0, .045, 0, o);
        const line = mesh(new THREE.PlaneGeometry(g.len, .3).rotateX(UP), restM, 0, .05, i ? 0 : 1.1, o), curtain = mesh(new THREE.PlaneGeometry(g.len, TALL), curtainM, 0, TALL / 2, 0, o), lamps = [];
        for (const s of [1, -1]) { mesh(cyl(.12, .16, TALL, 8), poleM, s * g.len / 2, TALL / 2, 0, o); lamps.push(mesh(box(.5, .5, .5), lampM, s * g.len / 2, TALL + .2, 0, o)); }
        const n = l[(i + 1) % l.length], way = Math.atan2(n.x - g.x, n.z - g.z), ok = (x, z) => map.boxes.every(b => Math.abs(x - b[0]) > b[2] / 2 + 1 || Math.abs(z - b[1]) > b[3] / 2 + 1) && map.posts.every(p => Math.hypot(x - p[0], z - p[1]) > p[2] + 1) && [...map.ramps || [], ...map.pits || []].every(b => Math.abs(x - b[0]) > b[2] / 2 + 1.2 || Math.abs(z - b[1]) > b[3] / 2 + 1.2);
        for (const k of [1 / 3, 2 / 3]) { const x = g.x + (n.x - g.x) * k, z = g.z + (n.z - g.z) * k; if (ok(x, z)) mesh(signG, restM, x, .04, z, all).rotation.y = way + Math.PI; }
        return {line, curtain, lamps};
      });
      return {all, gates};
    }
    function hide() { if (on) on.all.visible = false; }
    function tick(S, now, calm) {
      hide(); on = made[S.map] || (made[S.map] = make(root.CartMaps.MAPS[S.map])); on.all.visible = true;
      const at = S.carts[0].pts % on.gates.length; if (at !== was) { was = at; flash = now; }
      on.gates.forEach((g, i) => { const next = i === at; g.curtain.visible = next; g.line.material = next ? nextM : restM; for (const p of g.lamps) { p.material = next ? nextM : lampM; p.scale.setScalar(next ? 1.5 : 1); } });
      curtainM.opacity = .28 + (calm ? 0 : .08 * Math.sin(now * 5)) + .4 * Math.max(0, 1 - Math.abs(now - flash) * 3);
    }
    return {tick, hide};
  }
  const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
  root.CartRaceLook = {look, nth, NEXT};
})(typeof window !== 'undefined' ? window : globalThis);
