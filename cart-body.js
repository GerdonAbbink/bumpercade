// How a cart is built: the round one, its skins, and the one made of cubes. Only drawing.
(function (root) {
  'use strict';
  const S = .2; // how big a cube of the pixel cart is
  // The cart as cubes: x, y, z of each cube you can see, and what it is part of. The driver looks along z.
  const cells = (() => {
    const inBox = (x, y, z, cx, cy, cz, w, h, d) => Math.abs(x - cx) <= w / 2 && Math.abs(y - cy) <= h / 2 && Math.abs(z - cz) <= d / 2;
    const part = (x, y, z) => {
      const r = Math.hypot(x, z);
      if (r > 1.14 && r < 1.52 && y > .25 && y < .75 && Math.abs(Math.atan2(x, z)) < .96) return 'bump';
      if (inBox(x, y, z, 0, 2, .36, .85, .25, .3)) return 'lit';
      if (Math.hypot(x, y - 1.95, z) < .47) return 'pale';
      if (y > .85 && y < 1.15 && z > .85 && z < 1.05 && Math.abs(Math.abs(x) - .4) < .15) return 'lamp';
      if (inBox(x, y, z, 0, 1.3, .5, .3, .2, 1.1)) return 'pale';
      if (r < .36 && y > 1 && y < 1.7) return 'dark';
      if (inBox(x, y, z, 0, 1.35, -.8, 1.1, 1, .3) || inBox(x, y, z, 0, .98, .55, 1.05, .5, .8) || r < 1.06 && y > .55 && y < 1.1) return 'paint';
      if (r < 1.22 && y > .1 && y < .65) return 'dark';
      if (Math.abs(x) < .1 && Math.abs(z + 1) < .1 && y > 1 && y < 3.3) return 'pale';
      return '';
    }, out = [];
    for (let i = -8; i <= 8; i++) for (let j = 1; j <= 17; j++) for (let k = -8; k <= 8; k++) {
      const x = i * S, y = j * S, z = k * S, p = part(x, y, z); if (!p) continue;
      if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(d => part(x + d[0] * S, y + d[1] * S, z + d[2] * S))) continue; // nobody sees this one
      out.push({x, y, z, p});
    }
    return out;
  })();

  root.CartBody = {cells, SIZE: S, maker(THREE, scene, {flat, glow, add, mesh, box, cyl, paint, disc}) {
    const starG = new THREE.OctahedronGeometry(.26), starM = glow(0xfff14a), DARK = 0x1a1030, PALE = 0xf4f0ff, LAMP = 0xfff1b0;
    const weave = paint(32, 32, g => { g.fillStyle = '#23252e'; g.fillRect(0, 0, 32, 32); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#3d414e' : '#14151b'; g.fillRect(i * 8 + 1, j * 8 + 1, 7, 7); } }); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(5, 2);
    // the lights of the fair, as chrome sees them
    const lights = paint(256, 128, g => { const l = g.createLinearGradient(0, 0, 0, 128); [[0, '#fff'], [.3, '#b9c4e8'], [.47, '#ffd9f0'], [.5, '#ff5ea8'], [.53, '#30205c'], [1, '#6a70a8']].forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, 256, 128); ['#22f0ff', '#ffd166', '#fff', '#ff2a85', '#fff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(12 + i * 51, 18 + i % 2 * 18, 26, 7); }); });
    lights.mapping = THREE.EquirectangularReflectionMapping;
    const carbon = new THREE.MeshPhongMaterial({map: weave, shininess: 60, specular: 0x8890a8}), chrome = new THREE.MeshPhongMaterial({color: 0xffffff, envMap: lights, reflectivity: 1, emissive: 0x20222c, shininess: 90});
    const cubeG = box(S * .94, S * .94, S * .94), M4 = new THREE.Matrix4(), K = new THREE.Color(), parts = cells.filter(c => c.p !== 'bump'), bump = cells.filter(c => c.p === 'bump');
    const heartG = (() => { const s = new THREE.Shape(); s.moveTo(0, -.34); s.bezierCurveTo(-.5, .02, -.36, .42, 0, .18); s.bezierCurveTo(.36, .42, .5, .02, 0, -.34); return new THREE.ExtrudeGeometry(s, {depth: .16, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 8}).translate(0, 0, -.08); })();
    const dieM = new THREE.MeshLambertMaterial({map: paint(32, 32, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#ff2a85'; for (const [x, y] of [[8, 8], [24, 8], [16, 16], [8, 24], [24, 24]]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } }), emissive: 0x303038});
    const arc = 53 * Math.PI / 180, arcG = new THREE.TorusGeometry(1.36, .13, 6, 30, arc * 2).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 + arc), fieldG = new THREE.CylinderGeometry(1.42, 1.36, 1, 30, 1, true, -arc, arc * 2);

    // g stands on the floor. all holds everything that an animation may throw around; body and gun lean in corners
    return c => {
      const g = new THREE.Group(), all = new THREE.Group(), body = new THREE.Group(), gun = new THREE.Group(), round = new THREE.Group(); scene.add(g); g.add(all); all.add(body, gun); body.add(round); body.rotation.order = gun.rotation.order = 'YXZ'; // so that x is always nose up or down
      const paintM = flat(c, {emissive: new THREE.Color(c).multiplyScalar(.22)}), dark = flat(DARK), pale = flat(PALE), lit = glow(c);
      const base = mesh(cyl(1.18, 1.25, .5, 14), dark, 0, .4, 0, round), hull = [mesh(cyl(.92, 1.12, .5, 14), paintM, 0, .85, 0, round), mesh(box(1, .5, .7), paintM, 0, .98, .55, round), mesh(box(1.1, .95, .28), paintM, 0, 1.35, -.72, round)]; mesh(box(.24, .06, 1.1), pale, 0, 1.25, .5, round);
      for (const s of [1, -1]) mesh(new THREE.SphereGeometry(.16, 8, 6), glow(LAMP), s * .42, .98, .95, round);
      mesh(cyl(.04, .04, 2.2, 5), pale, 0, 2.3, -.85, round); mesh(cyl(.3, .4, .65, 8), dark, 0, 1.35, -.2, round); // antenna, driver
      const trim = mesh(new THREE.TorusGeometry(1.16, .05, 5, 28).rotateX(Math.PI / 2), lit, 0, .66, 0, round); // keeps your color on a skin without paint
      mesh(new THREE.SphereGeometry(.42, 12, 10), pale, 0, 1.95, 0, gun); mesh(box(.62, .24, .3), lit, 0, 1.98, .28, gun);
      const tip = new THREE.Group(); tip.position.set(0, 3.4, -.85); body.add(tip);
      const tops = {ball: mesh(new THREE.SphereGeometry(.14, 8, 6), lit, 0, 0, 0, tip), cube: mesh(box(.42, .42, .42), lit, 0, 0, 0, tip), dice: new THREE.Group(), heart: mesh(heartG, glow(0xff4f8a), 0, .1, 0, tip)};
      tip.add(tops.dice); mesh(box(.36, .36, .36), dieM, .26, -.12, 0, tops.dice).rotation.set(.4, .3, .2); mesh(box(.36, .36, .36), dieM, -.26, -.3, 0, tops.dice).rotation.set(-.3, .7, -.2);
      // the white bumper marks the part you ram with
      const sh = new THREE.Group(); body.add(sh); const shM = glow(0xffffff), shF = glow(c, {...add, opacity: .3, side: THREE.DoubleSide}), arcO = mesh(arcG, shM, 0, .5, 0, sh); mesh(fieldG, shF, 0, 1, 0, sh);
      const stars = new THREE.Group(); g.add(stars); for (let k = 0; k < 4; k++) mesh(starG, starM, Math.sin(k * 1.57) * .95, 2.75, Math.cos(k * 1.57) * .95, stars);
      const shade = mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: disc, color: 0, transparent: true, opacity: .65, depthWrite: false}), 0, .03, 0, g);
      const halo = mesh(new THREE.PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: disc, color: c, ...add, opacity: .3}), 0, .04, 0, g);
      const guard = mesh(new THREE.SphereGeometry(1.9, 14, 10), glow(0xffffff, {...add, opacity: .14}), 0, 1, 0, g);

      let now = c, vox = null, voxB = null;
      const v = {g, all, body, gun, sh, shM, stars, guard, tip, halo, shade, base, look: root.CartLooks.clean(), px: 0, py: 0, pz: 0, ph: 0, sq: 0, thud: 0, pitch: 0, roll: 0, lean: {a: 0, v: 0}, scrape: false, slide: false};
      // the color of a part, for effects that take the cart apart
      v.tone = p => p === 'paint' ? {carbon: 0x343744, chrome: 0xdfe5f2}[v.look.skin] || now : p === 'lit' ? now : {dark: DARK, pale: PALE, lamp: LAMP, bump: 0xffffff}[p];
      const dye = () => { if (vox) { parts.forEach((q, i) => vox.setColorAt(i, K.set(v.tone(q.p)))); vox.instanceColor.needsUpdate = true; } };
      const cubes = (l, m, p) => { const o = new THREE.InstancedMesh(cubeG, m, l.length); l.forEach((q, i) => o.setMatrixAt(i, M4.makeTranslation(q.x, q.y, q.z))); o.frustumCulled = false; p.add(o); return o; };
      v.tint = n => { if (n === now) return; now = n; paintM.color.set(n); paintM.emissive.set(n).multiplyScalar(.22); for (const m of [lit, shF, halo.material]) m.color.set(n); dye(); };
      v.color = () => now;
      v.wear = l => {
        const k = v.look = root.CartLooks.clean(l), pix = k.skin === 'pixel';
        if (pix && !vox) { vox = cubes(parts, new THREE.MeshLambertMaterial({emissive: 0x16141f}), body); const m = new THREE.MeshLambertMaterial(); voxB = cubes(bump, m, sh); voxB.onBeforeRender = () => { m.color.copy(shM.color); m.emissive.copy(shM.color).multiplyScalar(.4); }; }
        if (vox) vox.visible = voxB.visible = pix; round.visible = gun.visible = arcO.visible = !pix; dye();
        const m = {carbon, chrome}[k.skin] || paintM; hull.forEach(o => o.material = m); trim.visible = m !== paintM;
        for (const t in tops) tops[t].visible = t === (pix && k.top === 'ball' ? 'cube' : k.top); tip.position.z = pix ? -1 : -.85; tip.scale.setScalar(1); tip.rotation.set(0, 0, 0);
      };
      v.wear(null); return v;
    };
  }};
})(typeof window !== 'undefined' ? window : globalThis);
