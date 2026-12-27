// The crown of the cart with the bounty: hot pink, with its price above it. Only drawing; the rules are in cart-rules.js.
(function (root) {
  'use strict';
  const COL = 0xff4fa8, css = '#ff4fa8', ICON = `<svg viewBox="0 0 24 24" width="17" height="17" role="img" aria-label="Bounty" style="fill:${css};flex:none"><path d="M3 19h18l1-12-6 4-4-7-4 7-6-4z"/></svg>`;
  function look(THREE, scene, {mesh, glow, flat, paint}) {
    const g = new THREE.Group(), top = new THREE.Group(), pink = flat(COL, {emissive: new THREE.Color(0x8a1a50), side: THREE.DoubleSide}); g.visible = false; scene.add(g); g.add(top);
    mesh(new THREE.CylinderGeometry(.56, .48, .34, 15, 1, true), pink, 0, 0, 0, top); mesh(new THREE.TorusGeometry(.49, .06, 6, 20).rotateX(Math.PI / 2), glow(0xffffff), 0, -.17, 0, top);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4, x = Math.sin(a) * .52, z = Math.cos(a) * .52; mesh(new THREE.ConeGeometry(.19, .5, 4), pink, x, .36, z, top); mesh(new THREE.SphereGeometry(.08, 8, 6), glow(0xffffff), x, .64, z, top); }
    const text = paint(256, 96, g => { g.font = '700 78px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#c2246f'; g.strokeText(`+${root.CartStyle.TRICKS.bounty[1]}`, 128, 74); g.fillStyle = '#ffffff'; g.fillText(`+${root.CartStyle.TRICKS.bounty[1]}`, 128, 74); });
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({map: text, transparent: true, depthWrite: false, fog: false})); tag.scale.set(3.7, 1.39, 1); tag.renderOrder = 3; /* after the oil */ g.add(tag);
    // V: the drawn carts, so that the crown sits where you see the cart. Your own is low, on your head, and has no price in your view
    function tick(S, V, now, calm) {
      const c = S.carts[S.bounty]; g.visible = !!c && c.alive; if (!g.visible) return;
      const p = V[c.id].g.position, mine = c.id === 0; g.position.set(p.x, p.y + (mine ? 2.65 : 3.95) * S.rad / root.CartSim.RAD + (calm || mine ? 0 : Math.sin(now * 3) * .1), p.z);
      top.rotation.y = calm ? 0 : now * 1.4; top.scale.setScalar(mine ? .8 * S.rad / root.CartSim.RAD : 1.25); tag.position.y = 1.8; tag.visible = !mine;
    }
    return {tick, hide() { g.visible = false; }};
  }
  root.CartBountyLook = {COL, css, ICON, look};
})(typeof window !== 'undefined' ? window : globalThis);
