// Who sits in the cart: a racer, a robot, a cat, or the one made of cubes. Each fits in every cart, also in the pixel cart. Only drawing.
(function (root) {
  'use strict';
  const DARK = 0x1a1030, SUIT = 0x3b2a66, PALE = 0xf4f0ff, STEEL = 0xa9b2d6, PINK = 0xff8fb0;
  // the colors a driver has by itself. coat: helmet, metal or fur
  const OWN = {racer: {coat: PALE, suit: SUIT}, pixel: {coat: PALE, suit: DARK}, robot: {coat: STEEL, suit: 0x4a4f7d}, cat: {coat: 0xff9a45, suit: SUIT}};
  const darker = (c, k) => [16, 8, 0].reduce((n, s) => n | Math.round((c >> s & 255) * k) << s, 0);
  // the colors with a shade (a number) over it; the suit gets a darker one of the same
  const tones = (id, shade) => { const o = OWN[id] || OWN.racer, coat = shade == null ? o.coat : shade; return {coat, suit: shade == null ? o.suit : darker(shade, .45), dim: darker(coat, .66)}; };

  // tools: see cart-model.js. cubes: the cubes of the pixel driver, S: how big they are
  root.CartDrivers = (THREE, {join, ball, pipe, turn, sides}, cubes, S) => {
    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (r, h, x, y, z) => new THREE.CylinderGeometry(r, r, h, 10).translate(x, y, z), across = (r, h, x, y, z) => new THREE.CylinderGeometry(r, r, h, 12).rotateZ(Math.PI / 2).translate(x, y, z);
    const shield = (r, a, h, y) => new THREE.SphereGeometry(r, 14, 6, Math.PI / 2 - a, a * 2, y, h); // a piece of a ball, looking along z
    const chest = c => [turn([[0, .8], [.3, .82], [.34, 1.2], [.34, 1.46], [.27, 1.6], [.12, 1.68], [0, 1.7]]).scale(1, 1, .8).translate(0, 0, -.2), c];
    const arms = (sleeve, hand) => sides(s => [[pipe([[s * .29, 1.53, -.2], [s * .43, 1.36, .06], [s * .21, 1.44, .34]], .085), sleeve], [ball(.1, s * .2, 1.46, .36, 1, 1, 1, 8), hand]]);

    // body and head: [shape, color] pairs. lit: the part in the color of the cart
    const MAKE = {
      racer(t) {
        const helm = new THREE.IcosahedronGeometry(.43, 0).scale(1.02, .94, 1.08).translate(0, 1.95, 0);
        const visor = new THREE.BoxGeometry(.50, .20, .16).translate(0, 1.93, .34);
        const chin = new THREE.BoxGeometry(.34, .12, .20).translate(0, 1.74, .22);
        const torso = new THREE.BoxGeometry(.50, .58, .36).translate(0, 1.28, -.18);
        const hip = new THREE.BoxGeometry(.42, .16, .30).translate(0, .96, -.16);
        const arm = s => new THREE.BoxGeometry(.14, .14, .46).rotateX(.55).rotateZ(-s * .35).translate(s * .30, 1.40, .08);
        const hand = s => new THREE.BoxGeometry(.12, .10, .12).translate(s * .20, 1.46, .36);
        return {
          body: [[torso, t.suit], [hip, t.suit], ...sides(s => [[arm(s), t.suit], [hand(s), PALE], [new THREE.BoxGeometry(.16, .16, .16).translate(s * .30, 1.52, -.16), t.suit]])],
          head: [[helm, t.coat], [visor, DARK], [chin, t.coat], [new THREE.BoxGeometry(.46, .08, .40).translate(0, 1.70, -.02), STEEL], ...sides(s => [[new THREE.BoxGeometry(.08, .12, .10).translate(s * .42, 1.94, 0), STEEL]])],
          lit: [[new THREE.BoxGeometry(.42, .06, .04).translate(0, 1.93, .43)], [new THREE.BoxGeometry(.10, .08, .36).translate(0, 2.28, -.02)], [new THREE.BoxGeometry(.28, .08, .04).translate(0, 1.40, .02)]] // visor glow, helmet stripe, chest plate
        };
      },
      robot(t) {
        const f = new THREE.Shape(), w = .33, h = .23, r = .1; f.moveTo(-w + r, -h); f.lineTo(w - r, -h); f.quadraticCurveTo(w, -h, w, -h + r); f.lineTo(w, h - r); f.quadraticCurveTo(w, h, w - r, h); f.lineTo(-w + r, h); f.quadraticCurveTo(-w, h, -w, h - r); f.lineTo(-w, -h + r); f.quadraticCurveTo(-w, -h, -w + r, -h);
        const skull = new THREE.ExtrudeGeometry(f, {depth: .46, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 4}).translate(0, 1.95, -.25);
        return {
          body: [[box(.6, .66, .42, 0, 1.24, -.2), t.coat], [box(.42, .3, .04, 0, 1.36, .02), t.suit], [box(.42, .34, .04, 0, 1.34, -.42), t.suit], [rod(.1, .2, 0, 1.63, -.1), DARK], ...arms(t.suit, t.coat), ...sides(s => [[ball(.13, s * .32, 1.5, -.2, 1, 1, 1, 10), t.coat]])],
          head: [[skull, t.coat], [box(.54, .3, .03, 0, 1.96, .24), DARK], [rod(.02, .14, 0, 2.26, -.02), DARK], [box(.4, .04, .02, 0, 2.05, -.29), t.dim], [box(.4, .04, .02, 0, 1.95, -.29), t.dim], [box(.4, .04, .02, 0, 1.85, -.29), t.dim], ...sides(s => [[across(.12, .08, s * .39, 1.95, -.02), t.suit]])],
          lit: [[ball(.065, 0, 2.35, -.02, 1, 1, 1, 8)], ...sides(s => [[box(.14, .12, .02, s * .13, 1.99, .262)], [across(.06, .02, s * .435, 1.95, -.02)]]), [box(.26, .025, .02, 0, 1.87, .262)], [box(.22, .06, .02, 0, 1.4, .045)]] // eyes, mouth, lamps
        };
      },
      cat(t) {
        const R = .38, at = [0, 1.93, 0], ear = (s, r, h, z) => new THREE.ConeGeometry(r, h, 10).scale(1, 1, .55).rotateZ(-s * .32).translate(s * .235, 2.255, z);
        const band = (x, k) => new THREE.TorusGeometry(R * k, .024, 5, 12, 1.5).rotateY(Math.PI / 2).rotateX(.2).translate(x, at[1], 0); // over the head, to the back
        return {
          body: [chest(t.suit), ...arms(t.coat, PALE), [pipe([[.2, 1.0, -.4], [.42, 1.25, -.52], [.47, 1.6, -.56], [.62, 1.86, -.52]], .065, 12), t.coat], [ball(.085, .63, 1.88, -.52, 1, 1.2, 1, 8), PALE]], // the tail lies beside the seat
          head: [[ball(R, ...at, 1.06, .95, 1, 18), t.coat], ...sides(s => [[ear(s, .15, .28, -.02), t.coat], [ear(s, .085, .17, .05), PINK], [ball(.11, s * .075, 1.83, .32, 1, .8, .8, 10), PALE], [ball(.034, s * .15, 1.99, .385, .5, 1.5, .5, 8), DARK], ...[-.05, .05].map(y => [new THREE.CylinderGeometry(.008, .008, .3, 4).rotateZ(Math.PI / 2 + s * y * 3).rotateY(s * .35).translate(s * .3, 1.84 + y * .6, .32), PALE])]), [ball(.042, 0, 1.9, .4, 1.2, .8, .8, 8), PINK], [band(0, 1.0), t.dim], ...sides(s => [[band(s * .13, .95), t.dim]])],
          lit: [...sides(s => [[ball(.09, s * .15, 1.99, .315, .95, 1.1, .8, 12)]]), [new THREE.TorusGeometry(.24, .045, 6, 20).rotateX(Math.PI / 2).translate(0, 1.63, -.08)]] // eyes and collar
        };
      },
      pixel(t) {
        const of = p => cubes.filter(c => c.p === p).map(c => [box(S * .94, S * .94, S * .94, c.x, c.y, c.z), {head: t.coat, suit: t.suit}[p]]);
        return {body: of('suit'), head: of('head'), lit: of('lit')};
      }
    };
    const made = {}; // built when somebody first wears it, shared by all carts
    // all: the whole driver, head: only that, for when the cart falls apart
    return (id, shade) => {
      if (!OWN[id]) id = 'racer'; const k = id + ':' + shade; if (made[k]) return made[k];
      const m = MAKE[id](tones(id, shade)); return made[k] = {all: join([...m.body, ...m.head]), head: join(m.head), lit: join(m.lit)};
    };
  };
  Object.assign(root.CartDrivers, {tones, IDS: Object.keys(OWN)});
})(typeof window !== 'undefined' ? window : globalThis);
