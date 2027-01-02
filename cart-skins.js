// Plain paint, and the lights that metal sees. The carts themselves have their own pictures, see cart-bake.js. Only drawing.
(function (root) {
  'use strict';
  root.CartSkins = (THREE, paint) => {
    // the lights of the fair, as metal sees them
    const lights = paint(256, 128, g => { const l = g.createLinearGradient(0, 0, 0, 128); [[0, '#7f93dc'], [.14, '#fff'], [.24, '#8d9be0'], [.36, '#eef1ff'], [.47, '#ffd9f0'], [.5, '#ff5ea8'], [.53, '#4a3a86'], [1, '#98a0dc']].forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, 256, 128); ['#22f0ff', '#ffd166', '#fff', '#ff2a85', '#fff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(12 + i * 51, 18 + i % 2 * 18, 26, 7); }); });
    lights.mapping = THREE.EquirectangularReflectionMapping;
    const chrome = new THREE.MeshPhongMaterial({color: 0xa2aac6, envMap: lights, reflectivity: 1, emissive: 0x2c3044, shininess: 90});
    const GLOW = .2, gloss = c => new THREE.MeshPhongMaterial({color: c, emissive: new THREE.Color(c).multiplyScalar(GLOW), envMap: lights, combine: THREE.MixOperation, reflectivity: .12, shininess: 70, specular: 0x777788}); // plain paint, polished
    return {
      mats: {chrome}, GLOW, gloss
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
