// Who sits in the cart: a racer, a robot, a cat, or the one made of cubes. Each fits in every cart, also in the pixel cart. Only drawing.
(function (root) {
  'use strict';
  const DARK = 0x1a1030, SUIT = 0x3b2a66, PALE = 0xf4f0ff, STEEL = 0xa9b2d6, PINK = 0xff8fb0;
  // the colors a driver has by itself. coat: helmet, metal or fur
  const OWN = {racer: {coat: PALE, suit: SUIT}, pixel: {coat: 0x5f95dc, suit: 0x2f3a4c}, robot: {coat: STEEL, suit: 0x4a4f7d}, cat: {coat: 0xff9a45, suit: SUIT}};
  const darker = (c, k) => [16, 8, 0].reduce((n, s) => n | Math.round((c >> s & 255) * k) << s, 0);
  // the pixel driver is a person: skin, hair, eyes and trousers stay as they are, a shade only colors the jacket, and softer than it is
  const PERSON = {skin: 0xdcb08e, hair: 0x4d3a2c, eye: 0x231c22, legs: 0x2f3a4c};
  const soft = c => { const v = [16, 8, 0].map(s => c >> s & 255), g = v[0] * .3 + v[1] * .59 + v[2] * .11; return v.reduce((n, x) => n << 8 | Math.round((x * .55 + g * .45) * .7), 0); };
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
        const R = .42, at = [0, 1.95, 0];
        return {
          body: [chest(t.suit), ...arms(t.suit, PALE)],
          head: [[ball(R, ...at, 1, 1, 1.05, 18), t.coat], [shield(R + .015, 1.2, 1.0, 1.1).scale(1, 1, 1.05).translate(...at), DARK], [new THREE.TorusGeometry(R * .84, .045, 6, 20).rotateX(Math.PI / 2).translate(0, 1.72, 0), STEEL], ...sides(s => [[across(.11, .06, s * .41, 1.95, 0), STEEL]])],
          lit: [[shield(R + .03, 1.08, .56, 1.28).scale(1, 1, 1.05).translate(...at)], [new THREE.TorusGeometry(R, .032, 5, 14, 2.1).rotateY(-Math.PI / 2).rotateX(-1.95).translate(...at)]] // the glass, and a stripe over the top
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
        const C = {...PERSON, suit: soft(t.coat)}; // low cubes are a bit smaller, so they stay hidden in the cube cart
        const of = high => cubes.filter(c => c.y > S * 7.5 === high).map(c => [box(...Array(3).fill(S * (c.low ? .9 : .94)), c.x, c.y, c.z), C[c.p]]);
        return {body: of(false), head: of(true), lit: [[box(.3, .1, .03, 0, 1.3, -.5)], [box(.1, .1, .03, .16, 1.3, .1)]]}; // a stripe on the back and a badge in the color of the cart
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
