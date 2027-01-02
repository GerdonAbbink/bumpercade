// How the map ideas look. Only drawing; the rules are in cart-fun.js.
(function (root) {
  'use strict';
  function look(THREE, scene, D) {
    const {mesh, flat} = D;
    const puck = new THREE.Group(); scene.add(puck); puck.visible = false; // filled when it is first needed
    const fish = mesh(new THREE.SphereGeometry(.55, 8, 6), flat(0x7fe0ff, {emissive: new THREE.Color(0x145066)}), 0, .5, 0); fish.visible = false; fish.scale.set(1.4, .6, .7);

    function tick(S, V, now, calm) {
      puck.visible = fish.visible = false;
      const F = S.fun; if (!F) return;
      if (F.kind === 'puck') { if (!puck.children.length) D.put('ice', 'puck', 0xffffff, 0, 0, 0, puck); puck.visible = true; puck.position.set(F.puck.x, .05, F.puck.z); puck.rotation.y = now * 2; }
      else if (F.kind === 'gull' && F.fish.on) { fish.visible = true; fish.position.set(F.fish.x, .55 + (calm ? 0 : Math.sin(now * 5) * .08), F.fish.z); }
    }
    const hide = () => { puck.visible = fish.visible = false; };
    return {tick, hide};
  }
  root.CartFunLook = {look};
})(typeof window !== 'undefined' ? window : globalThis);
