// Who sits in the cart: the racer, a robot, a cat, or the one made of cubes. All come from Blender (tools/blender), see cart-bake.js. Each fits in every cart, also in the pixel cart. Only looks.
(function (root) {
  'use strict';
  const SUIT = 0x3b2a66;
  // the colors a driver has by itself. coat: helmet, metal, fur or jacket
  const OWN = {racer: {coat: 0xf4f0ff, suit: SUIT}, pixel: {coat: 0x5f95dc, suit: 0x2f3a4c}, robot: {coat: 0xa9b2d6, suit: 0x4a4f7d}, cat: {coat: 0xff9a45, suit: SUIT}};
  const darker = (c, k) => [16, 8, 0].reduce((n, s) => n | Math.round((c >> s & 255) * k) << s, 0);
  // the pixel driver is a person: skin, hair, eyes and trousers stay as they are, a shade only colors the jacket, and softer than it is
  const soft = c => { const v = [16, 8, 0].map(s => c >> s & 255), g = v[0] * .3 + v[1] * .59 + v[2] * .11; return v.reduce((n, x) => n << 8 | Math.round((x * .55 + g * .45) * .8), 0); };
  // the colors with a shade (a number) over it; the suit gets a darker one of the same. wear: what the model takes
  const tones = (id, shade) => { const o = OWN[id] || OWN.racer, coat = shade == null ? o.coat : shade; return {coat, suit: shade == null ? o.suit : darker(shade, .45), wear: id === 'pixel' ? soft(coat) : coat}; };
  // the baked parts of each. head: what rolls away when the cart falls apart. suit: has the color of the suit, the rest that of the coat
  const PARTS = {
    robot: {head: ['head', 'eara', 'earb', 'mast'], body: ['neck', 'shell', 'balla', 'ballb', 'handa', 'handb', 'arma', 'armb'], suit: ['arma', 'armb']},
    cat: {head: ['head', 'hair'], body: ['bell', 'tail', 'body'], suit: ['body']},
    pixel: {head: ['head'], body: ['body'], suit: []}
  };
  const names = (id, k) => PARTS[id][k].map(n => id + '/' + n);
  root.CartDrivers = {tones, IDS: Object.keys(OWN), head: id => names(id, 'head'), all: id => [...names(id, 'body'), ...names(id, 'head')],
    who: name => { const [id, n] = name.split('/'); return n && PARTS[id] ? PARTS[id].suit.includes(n) ? 5 : 4 : 0; }}; // for the shader in cart-bake.js
})(typeof window !== 'undefined' ? window : globalThis);
