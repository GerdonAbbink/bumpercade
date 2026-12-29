// How prize tickets and the other map ideas look. Only drawing; the rules are in cart-fun.js.
(function (root) {
  'use strict';
  function look(THREE, scene, D) {
    const {mesh, glow, flat, add, paint, disc} = D, UP = -Math.PI / 2;
    const group = () => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; };
    const tickets = new THREE.InstancedMesh(new THREE.BoxGeometry(.7, .08, 1.05), flat(0xffe08a, {emissive: new THREE.Color(0x6a4a10)}), 20);
    tickets.frustumCulled = false; tickets.visible = false; scene.add(tickets);
    const dummy = new THREE.Object3D();
    const booth = group(); mesh(new THREE.BoxGeometry(3.2, 2.2, 2.2), flat(0xe8323c), 0, 1.1, 0, booth); mesh(new THREE.BoxGeometry(3.5, .22, 2.5), flat(0xfff0d2), 0, 2.3, 0, booth);
    mesh(new THREE.BoxGeometry(2.6, .7, .08), glow(0xffd98a), 0, 2.85, 1.15, booth);
    const puck = mesh(new THREE.CylinderGeometry(.85, .85, .28, 16), flat(0x1a1a22, {emissive: new THREE.Color(0x222244)}), 0, .2, 0); puck.visible = false;
    const fish = mesh(new THREE.SphereGeometry(.55, 8, 6), flat(0x7fe0ff, {emissive: new THREE.Color(0x145066)}), 0, .5, 0); fish.visible = false; fish.scale.set(1.4, .6, .7);
    const ball = mesh(new THREE.SphereGeometry(1, 12, 10), flat(0xf4f7ff, {emissive: new THREE.Color(0x88aacc)}), 0, 1, 0); ball.visible = false;
    const wagons = [0, 1, 2].map(i => { const g = group(); mesh(new THREE.BoxGeometry(3.2, .5, 4.2), flat(0xc58a52), 0, .7, 0, g); mesh(new THREE.BoxGeometry(2.8, 1.6, 3.4), flat(i ? 0xe8323c : 0x1f6fe0), 0, 1.7, 0, g); return g; });
    const arrow = group(), arrowM = glow(0xffe08a, {transparent: true, opacity: .9, depthWrite: false}), tri = new THREE.Shape(); tri.moveTo(0, .75); tri.lineTo(-.55, -.4); tri.lineTo(0, -.12); tri.lineTo(.55, -.4); mesh(new THREE.ShapeGeometry(tri).rotateX(Math.PI / 2), arrowM, 0, .09, 2.7, arrow); arrowM.side = THREE.DoubleSide;
    const pool = mesh(new THREE.PlaneGeometry(5.2, 5.2).rotateX(UP), new THREE.MeshBasicMaterial({map: disc, color: 0xffe08a, ...add, opacity: .45}), 0, .06, 0); pool.visible = false;

    function tick(S, V, now, calm) {
      tickets.visible = puck.visible = fish.visible = ball.visible = booth.visible = arrow.visible = pool.visible = false;
      for (const w of wagons) w.visible = false;
      const F = S.fun; if (!F) return;
      if (F.kind === 'tickets') {
        booth.visible = pool.visible = true; booth.position.set(F.booth.x, 0, F.booth.z); pool.position.set(F.booth.x, .06, F.booth.z);
        tickets.visible = true; tickets.count = Math.min(20, F.tickets.length);
        for (let i = 0; i < tickets.count; i++) { const q = F.tickets[i]; dummy.position.set(q.x, .2 + (calm ? 0 : Math.sin(now * 4 + q.x) * .06), q.z); dummy.rotation.set(0, now * 1.4 + q.z, 0); dummy.updateMatrix(); tickets.setMatrixAt(i, dummy.matrix); }
        tickets.instanceMatrix.needsUpdate = true;
        const me = S.carts[0]; if (me.alive && (me.tix | 0) >= 5 && Math.hypot(me.x - F.booth.x, me.z - F.booth.z) > 4) {
          const p = V[0].g.position; arrow.visible = true; arrow.position.set(p.x, p.y + .1, p.z); arrow.rotation.y = Math.atan2(F.booth.x - p.x, F.booth.z - p.z);
        }
      } else if (F.kind === 'puck') { puck.visible = true; puck.position.set(F.puck.x, .2, F.puck.z); puck.rotation.y = now * 2; }
      else if (F.kind === 'gull' && F.fish.on) { fish.visible = true; fish.position.set(F.fish.x, .55 + (calm ? 0 : Math.sin(now * 5) * .08), F.fish.z); }
      else if (F.kind === 'train') {
        wagons.forEach((g, i) => { const p = root.CartFun.along(F.path, F.train.u - i * .028); g.visible = true; g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(p.dx, p.dz); });
      } else if (F.kind === 'ball' && F.ball.on) { ball.visible = true; ball.scale.setScalar(F.ball.r); ball.position.set(F.ball.x, F.ball.r, F.ball.z); ball.rotation.x = now * 3; }
    }
    const hide = () => { tickets.visible = puck.visible = fish.visible = ball.visible = booth.visible = arrow.visible = pool.visible = false; for (const w of wagons) w.visible = false; };
    return {tick, hide};
  }
  root.CartFunLook = {look};
})(typeof window !== 'undefined' ? window : globalThis);
