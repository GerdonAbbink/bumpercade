// What you can wear, what it costs and what you own. Looks only: nothing in here makes a cart faster. No drawing, so the tests can use it.
(function (root) {
  'use strict';
  // Prices: a good player makes about 4,500 style in Last standing and 7,500 in Free-for-all, a bot 1,500 to 3,000.
  // So a color comes after a match, the pixel cart after about 50 good ones, and galaxy and rainbow last.
  // All colors cost the same (G)
  // each slot: id, name, price; the first one is free
  const LIST = {
    skin: [['bumper', 'Bumper', 0], ['chrome', 'Chrome', 75000], ['gold', 'Gold', 150000], ['pixel', 'Pixel cart', 350000], ['galaxy', 'Galaxy', 450000], ['rainbow', 'Rainbow', 500000]],
    color: [['cyan', 'Cyan', 0, 0x22f0ff], ['lime', 'Lime', 5000, 0xc6ff3d], ['orange', 'Orange', 5000, 0xff9a2e], ['red', 'Red', 5000, 0xff3b4e], ['pink', 'Pink', 5000, 0xff2bd6], ['violet', 'Violet', 5000, 0x9b6bff]],
    trail: [['sparks', 'Sparks', 0], ['pixel', 'Pixel blocks', 40000], ['wall', 'Light wall', 60000]],
    spawn: [['drop', 'Drop', 0], ['portal', 'Portal', 120000], ['pixel', 'Pixel build', 250000]],
    kill: [['burst', 'Burst', 0], ['confetti', 'Confetti cannon', 25000], ['pixel', 'Pixel explosion', 150000]],
    death: [['pop', 'Pop', 0], ['parts', 'Falling apart', 25000], ['over', 'Game over', 75000]],
    horn: [['toot', 'Toot', 0], ['bit', '8-bit horn', 15000], ['clown', 'Clown horn', 15000]],
    top: [['ball', 'Ball', 0], ['dice', 'Dice', 10000], ['heart', 'Heart', 20000]]
  };
  const SLOTS = Object.keys(LIST), SET = {skin: 'pixel', trail: 'pixel', spawn: 'pixel', kill: 'pixel', horn: 'bit'}; // SET: wear all five for 8-bit sounds
  const ITEMS = {}; for (const s of SLOTS) ITEMS[s] = LIST[s].map(([id, name, price, hex]) => ({slot: s, id, name, price, hex}));
  const find = (slot, id) => SLOTS.includes(slot) && ITEMS[slot].find(i => i.id === id) || null;
  const free = slot => ITEMS[slot][0];
  // makes a good look out of anything, also out of what another player sent
  const clean = l => { const o = {}; for (const s of SLOTS) o[s] = (l && typeof l === 'object' && find(s, l[s]) || free(s)).id; return o; };

  // store.own = {slot: [ids]}, store.look = {slot: id}, store.style = the bank
  const owns = (store, slot, id) => { const i = find(slot, id), l = store.own && store.own[slot]; return !!i && (!i.price || Array.isArray(l) && l.includes(id)); };
  const worn = store => { const l = clean(store.look); for (const s of SLOTS) if (!owns(store, s, l[s])) l[s] = free(s).id; return l; };
  function wear(store, slot, id) { if (!owns(store, slot, id)) return false; store.look = {...worn(store), [slot]: id}; return true; }
  // pays, and puts it on
  function buy(store, slot, id) {
    const i = find(slot, id), have = root.CartStyle.bank(store.style); if (!i || owns(store, slot, id) || have < i.price) return false;
    store.style = have - i.price; const old = store.own && Array.isArray(store.own[slot]) ? store.own[slot] : []; store.own = {...store.own, [slot]: [...old, id]}; return wear(store, slot, id);
  }
  // skins that left the shop: who bought one gets the price back, once. True when something changed
  const GONE = {skin: {carbon: 25000, lava: 250000}};
  function payBack(store) {
    let back = 0; for (const s in GONE) { const l = store.own && store.own[s]; if (!Array.isArray(l)) continue; const gone = Object.keys(GONE[s]).filter(id => l.includes(id)); if (!gone.length) continue; for (const id of gone) back += GONE[s][id]; store.own = {...store.own, [s]: l.filter(id => !gone.includes(id))}; }
    if (back) store.style = root.CartStyle.bank(store.style) + back; return back > 0;
  }
  const fullSet = l => !!l && Object.keys(SET).every(s => l[s] === SET[s]);

  // The color of each cart, as you see it. No two are the same: you always get your own color, then the other players
  // theirs if it is still free, and bots (no look) take what is left. usual: the color a cart has when nobody chose
  function colors(looks, usual) {
    const all = [...usual, ...ITEMS.color.map(c => c.hex)], out = usual.map(() => 0), used = new Set(), take = (i, c) => { out[i] = c; used.add(c); };
    looks.slice(0, usual.length).forEach((l, i) => { if (!l) return; const c = find('color', clean(l).color).hex; if (!used.has(c)) take(i, c); });
    usual.forEach((c, i) => { if (!out[i]) take(i, used.has(c) ? all.find(x => !used.has(x)) : c); });
    return out;
  }
  root.CartLooks = {ITEMS, SLOTS, SET, find, clean, owns, worn, wear, buy, payBack, fullSet, colors};
})(typeof window !== 'undefined' ? window : globalThis);
