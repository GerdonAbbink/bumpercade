// What you can wear, what it costs and what you own. Looks only: nothing in here makes a cart faster. No drawing, so the tests can use it.
(function (root) {
  'use strict';
  // Prices: a good player makes about 4,500 style in Last standing and 7,500 in Free-for-all, a bot 1,500 to 3,000.
  // So a color comes after a match, the pixel cart after about 50 good ones, and galaxy and rainbow last.
  // All colors cost the same (G)
  // each slot: id, name, price; the first one is free
  const LIST = {
    skin: [['bumper', 'Bumper', 0], ['chrome', 'Chrome', 75000], ['duck', 'Rubber duck', 100000], ['gold', 'Gold', 150000], ['teacup', 'Teacup', 200000], ['pixel', 'Pixel cart', 350000], ['galaxy', 'Galaxy', 450000], ['rainbow', 'Rainbow', 500000]],
    color: [['cyan', 'Cyan', 0, 0x22f0ff], ['lime', 'Lime', 5000, 0xc6ff3d], ['orange', 'Orange', 5000, 0xff9a2e], ['red', 'Red', 5000, 0xff3b4e], ['pink', 'Pink', 5000, 0xff2bd6], ['violet', 'Violet', 5000, 0x9b6bff]],
    driver: [['racer', 'Racer', 0], ['robot', 'Robot', 30000], ['cat', 'Cat', 50000], ['pixel', 'Pixel', 60000]],
    shade: [['own', 'Usual', 0], ['snow', 'Snow', 5000, 0xf4f0ff], ['coal', 'Coal', 5000, 0x34303f], ['ginger', 'Ginger', 5000, 0xff9a45], ['cocoa', 'Cocoa', 5000, 0x9a5f3c], ['sun', 'Sun', 5000, 0xffd23d], ['mint', 'Mint', 5000, 0x5fe8b0], ['sky', 'Sky', 5000, 0x64aaff], ['rose', 'Rose', 5000, 0xff7fb5]], // the color of the driver
    trail: [['sparks', 'Sparks', 0], ['pixel', 'Pixel blocks', 40000], ['wall', 'Light wall', 60000]],
    spawn: [['drop', 'Drop', 0], ['portal', 'Portal', 120000], ['pixel', 'Pixel build', 250000]],
    kill: [['burst', 'Burst', 0], ['confetti', 'Confetti cannon', 25000], ['pixel', 'Pixel explosion', 150000]],
    death: [['pop', 'Pop', 0], ['parts', 'Falling apart', 25000], ['over', 'Game over', 75000]],
    wreck: [['pop', 'Pop', 0], ['burst', 'Burst', 0], ['confetti', 'Confetti cannon', 25000], ['pixel', 'Pixel explosion', 150000], ['parts', 'Falling apart', 25000], ['over', 'Game over', 75000]],
    horn: [['toot', 'Toot', 0], ['bit', '8-bit horn', 15000], ['clown', 'Clown horn', 15000], ['ship', 'Ship horn', 30000], ['goat', 'Goat', 50000]],
    top: [['ball', 'Ball', 0], ['dice', 'Dice', 10000], ['star', 'Star', 10000], ['flag', 'Race flag', 15000], ['heart', 'Heart', 20000], ['duck', 'Little duck', 25000], ['skull', 'Skull', 30000], ['wheel', 'Big wheel', 60000]]
  };
  const SLOTS = Object.keys(LIST), SET = {skin: 'pixel', trail: 'pixel', spawn: 'pixel', kill: 'pixel', horn: 'bit'}; // SET: wear all five for 8-bit sounds
  const ITEMS = {}; for (const s of SLOTS) ITEMS[s] = LIST[s].map(([id, name, price, hex]) => ({slot: s, id, name, price, hex}));
  const find = (slot, id) => SLOTS.includes(slot) && ITEMS[slot].find(i => i.id === id) || null;
  const free = slot => ITEMS[slot][0];
  const seat = skin => skin === 'pixel' ? 'pixel' : 'racer'; // who sits in a cart when you did not choose anybody
  // old kill and death stay in the save, so the rules still see the same prices. wreck is the one choice you wear
  const PAY = {pop: ['death', 'pop'], burst: ['kill', 'burst'], confetti: ['kill', 'confetti'], pixel: ['kill', 'pixel'], parts: ['death', 'parts'], over: ['death', 'over']};
  const fromOld = l => { const death = l && l.death, kill = l && l.kill; return death === 'parts' || death === 'over' ? death : kill === 'confetti' || kill === 'pixel' ? kill : 'pop'; };
  const putWreck = (l, id) => { l.wreck = find('wreck', id) ? id : 'pop'; if (l.wreck === 'parts' || l.wreck === 'over' || l.wreck === 'pop') { l.death = l.wreck === 'pop' ? 'pop' : l.wreck; l.kill = 'burst'; } else { l.kill = l.wreck; l.death = 'pop'; } return l; };
  // colors that a driver can not wear (G). Who bought one keeps it for the other drivers; this driver gets its usual color
  const NOT = {cat: ['mint', 'sky', 'rose']};
  const fits = (driver, shade) => !(NOT[driver] || []).includes(shade);
  const fitShade = l => { if (!fits(l.driver, l.shade)) l.shade = free('shade').id; return l; };
  // makes a good look out of anything, also out of what another player sent, or out of one from before there were drivers
  const clean = l => { const o = {}; for (const s of SLOTS) o[s] = (l && typeof l === 'object' && find(s, l[s]) || s === 'driver' && find(s, seat(o.skin)) || free(s)).id; if (!(l && typeof l === 'object' && find('wreck', l.wreck))) o.wreck = fromOld(o); return putWreck(fitShade(o), o.wreck); };

  // store.own = {slot: [ids]}, store.look = {slot: id}, store.style = the bank
  const paid = id => PAY[id] || PAY.pop;
  const owns = (store, slot, id) => {
    if (slot === 'wreck') { const i = find('wreck', id); if (!i) return false; if (!i.price) return true; const [s, k] = paid(id); return owns(store, s, k); }
    const i = find(slot, id), l = store.own && store.own[slot]; return !!i && (!i.price || Array.isArray(l) && l.includes(id) || slot === 'driver' && id === 'pixel' && owns(store, 'skin', 'pixel'));
  }; // the pixel driver comes with the pixel cart
  const worn = store => { const l = clean(store.look); for (const s of SLOTS) if (s !== 'wreck' && s !== 'kill' && s !== 'death' && !owns(store, s, l[s])) l[s] = free(s).id; if (!owns(store, 'wreck', l.wreck)) l.wreck = 'pop'; return putWreck(l, l.wreck); };
  // what you wear with this on, bought or not. The usual driver of a cart stays with that cart, one that you chose comes along
  const tryOn = (store, slot, id, w = worn(store)) => {
    const l = {...w, [slot]: id}; if (slot === 'skin' && w.driver === seat(w.skin)) l.driver = seat(id);
    if (slot === 'wreck') putWreck(l, id); else if (slot === 'kill' || slot === 'death') putWreck(l, fromOld(l));
    return fitShade(l);
  };
  const canWear = (store, slot, id) => slot !== 'shade' || fits(worn(store).driver, id);
  function wear(store, slot, id) { if (!owns(store, slot, id) || !canWear(store, slot, id)) return false; store.look = tryOn(store, slot, id); return true; }
  // pays, and puts it on
  function buy(store, slot, id) {
    const i = find(slot, id), have = root.CartStyle.bank(store.style); if (!i || owns(store, slot, id) || have < i.price || !canWear(store, slot, id)) return false;
    store.style = have - i.price; const [s, k] = slot === 'wreck' ? paid(id) : [slot, id], old = store.own && Array.isArray(store.own[s]) ? store.own[s] : []; store.own = {...store.own, [s]: [...old, k]}; return wear(store, slot, id);
  }
  // skins that left the shop: who bought one gets the price back, once. True when something changed
  const GONE = {skin: {carbon: 25000, lava: 250000}};
  function payBack(store) {
    let back = 0; for (const s in GONE) { const l = store.own && store.own[s]; if (!Array.isArray(l)) continue; const gone = Object.keys(GONE[s]).filter(id => l.includes(id)); if (!gone.length) continue; for (const id of gone) back += GONE[s][id]; store.own = {...store.own, [s]: l.filter(id => !gone.includes(id))}; }
    if (back) store.style = root.CartStyle.bank(store.style) + back; return back > 0;
  }
  // old saves still have kill and death apart. Keep what you bought, and pick one wreck: a fancy death, else a fancy kill, else pop
  function fitWreck(store) {
    const w = worn(store), look = store.look && typeof store.look === 'object' ? store.look : {};
    if (look.wreck === w.wreck && look.kill === w.kill && look.death === w.death) return false;
    store.look = {...look, wreck: w.wreck, kill: w.kill, death: w.death}; return true;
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
  root.CartLooks = {ITEMS, SLOTS, SET, GONE, find, clean, owns, worn, fits, canWear, tryOn, wear, buy, payBack, fitWreck, fullSet, colors};
})(typeof window !== 'undefined' ? window : globalThis);
