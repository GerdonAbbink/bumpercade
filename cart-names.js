// The names over the carts, of players and of bots. Only a look, the rules never read it.
(function (root) {
  'use strict';
  const HIGH = 1, WIDE = 5; // how big the name is on 16 meters, and how many times wider than high its picture is
  // which carts carry a name: all that drive, but not the one the camera sits behind (skip, -1 is nobody)
  const shown = (S, id, skip) => id !== skip && !!S.carts[id] && S.carts[id].alive;
  // bigger when it is far away, so that you can still read it, and smaller right in front of you
  const size = far => HIGH * Math.min(2.6, Math.max(.65, far / 16));
  // how high it starts: above the crown, the bomb or the bounty when the cart has one, where a face would start
  const height = (S, id) => root.CartEmotes.height(S, id || -1) - .95;

  function look(THREE, scene) {
    const K = new THREE.Color(), pale = css => K.set(css).lerp(new THREE.Color(0xffffff), .3).getStyle(); // a bit lighter than the cart, so that purple and blue read well too
    const on = new Map(); // by cart: {s: the picture, key: what is written on it, top: where it ends}
    function write(q, name, css) {
      const key = css + name; if (q.key === key) return; q.key = key;
      const g = q.c.getContext('2d'), w = q.c.width, h = q.c.height; g.clearRect(0, 0, w, h); g.font = '700 66px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.lineWidth = 14; g.strokeStyle = '#140a28'; g.strokeText(name, w / 2, h / 2, w - 24); g.fillStyle = pale(css); g.fillText(name, w / 2, h / 2, w - 24); q.s.material.map.needsUpdate = true;
    }
    function make(id) {
      const c = document.createElement('canvas'); c.height = 96; c.width = 96 * WIDE;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false})); s.center.set(.5, 0); s.renderOrder = 3; // after the oil on the floor, which is drawn late
      const q = {s, c, key: '', top: 0}; on.set(id, q); scene.add(s); return q;
    }
    const clear = () => { for (const q of on.values()) q.s.visible = false; };
    return {
      // V: the drawn carts. eye: the camera. names and css(i): by cart
      tick(S, V, eye, names, css, skip) {
        clear(); const z = S.rad / root.CartSim.RAD;
        for (const {id} of S.carts) {
          if (!shown(S, id, skip) || !names[id]) continue; const q = on.get(id) || make(id), p = V[id].g.position; write(q, names[id], css(id));
          q.s.position.set(p.x, p.y + height(S, id) * z, p.z); const h = size(eye.distanceTo(q.s.position)); q.s.scale.set(h * WIDE, h, 1); q.top = q.s.position.y + h; q.s.visible = true;
        }
      },
      top: id => on.has(id) && on.get(id).s.visible ? on.get(id).top : -Infinity, // a face goes on top of the name
      clear
    };
  }
  root.CartNames = {shown, size, height, look};
})(typeof window !== 'undefined' ? window : globalThis);
