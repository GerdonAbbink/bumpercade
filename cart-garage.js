// The Garage page: your cart in a window on the left, things to buy and put on at the right.
(function (root) {
  'use strict';
  const TABS = {cart: ['Cart', ['color', 'skin']], driver: ['Driver', ['driver', 'shade']], trail: ['Trail', ['trail']], spawn: ['Spawn', ['spawn']], wreck: ['Wreck', ['wreck']], extras: ['Extras', ['horn', 'top']], badges: ['Badges', []]};
  const HEAD = {skin: 'Skin', color: 'Color', driver: 'Driver, fits in every cart', shade: 'Color of the driver', trail: 'Behind you in a ram', spawn: 'How you come in', wreck: 'Your wreck: everyone sees it when you go down', horn: 'Horn, plays when you wreck someone', top: 'On your antenna'};
  const EVERY = 2.6, LONG = 3.6, RAM = .5, HIT = .9, BOOM = 1.35; // seconds between two times that an effect plays, or the wreck for the horn. In that one: when you ram, when you hit, when the other one is wrecked

  root.CartGarage = ({menu, store, save, go, back, wore, dress, FX, V, eye, look, calm, audio, cheer, tone, wall, hit, wreck}) => {
    wall.visible = false; const LK = root.CartLooks, ST = root.CartStyle, hex = n => '#' + n.toString(16).padStart(6, '0');
    document.head.insertAdjacentHTML('beforeend', `<style>
#menu[data-page=garage]{background:linear-gradient(90deg,#07071200 46%,#070712f2 56%);padding-top:calc(14px + var(--st));padding-bottom:calc(14px + var(--sb));overflow:hidden}
#menu[data-page=garage],#garage,#garL{touch-action:pan-y}#menu[data-page=garage] #garage{display:grid}#garage{max-width:none;margin:0;height:100%;grid-template:auto minmax(0,1fr)/minmax(0,1fr) minmax(0,1fr);gap:12px 20px}
#garH{grid-column:1/-1;display:flex;gap:8px;align-items:center}#garH .b{min-height:44px;padding:0 14px;font-size:16px}#garH .b[aria-pressed=true]{background:var(--p);border-color:var(--p);color:#070712}#garH .back{margin-right:8px}
#garBank{margin-left:auto;color:var(--l);font-weight:700;font-size:20px;white-space:nowrap;text-shadow:0 1px 4px #000}
#garL{display:flex;align-items:end;min-width:0}#garBar{display:flex;gap:12px;align-items:center;width:100%;padding:8px 8px 8px 16px;border-radius:14px;background:#0d0e20e6;border:2px solid #0e6b7c}#garBar b{flex:1;font-size:19px;line-height:1.15}#garBar small{display:block;color:var(--mut);font-size:14px;font-weight:500}
#garDo{min-width:130px}#garDo.buy{background:var(--l);box-shadow:none}#garDo:disabled{opacity:1;background:#1c1d36;color:var(--mut);box-shadow:none}
#garR{overflow:auto;overscroll-behavior:contain;display:grid;align-content:start;gap:8px;padding:2px}#garR h2{margin:0;font-size:15px;font-weight:500;color:var(--mut)}#garR h2:not(:first-child){margin-top:6px}
.shelf{display:grid;grid-template-columns:repeat(auto-fit,minmax(80px,1fr));gap:8px}.shelf .b{display:grid;justify-items:center;align-content:center;gap:4px;padding:8px 4px;min-height:92px;font-size:15px;line-height:1.15;letter-spacing:0}.shelf .b.slim{min-height:64px}.shelf .b[aria-pressed=true]{border-color:var(--c);background:#123244}
.shelf i{width:32px;height:32px;border-radius:50%;background:var(--k)}.shelf small{font-size:14px;font-weight:500;color:var(--mut)}.shelf .on small{color:var(--c)}.shelf .have small{color:var(--ink)}
#menu[data-page=garage]:has(#garage.medals){background:#070712e8}#garage.medals #garL{display:none}#garage.medals #garR{grid-column:1/-1}
.medals .wall{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;width:100%;max-width:1080px;margin:auto}.wall div{display:grid;justify-items:center;align-content:start;gap:2px;padding:14px 8px 12px;border-radius:4px 20px;background:#0d0e20e6;text-align:center;line-height:1.2;color:var(--mut)}.wall svg{width:64px;height:64px;margin-bottom:6px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;opacity:.55}.wall b{font-size:17px}.wall small{font-size:14px}.wall em{font-style:normal;font-size:14px;font-variant-numeric:tabular-nums}
.wall .got{background:#123244;box-shadow:inset 0 0 0 2px var(--c)}.wall .got b{color:var(--ink)}.wall .got small{color:#c9cfeb}.wall .got svg{opacity:1;color:var(--l);filter:drop-shadow(0 0 8px #d9ff0099)}
@media (max-height:480px),(max-width:843px){.medals .wall{gap:6px}.wall div{padding:8px 4px 6px}.wall svg{width:48px;height:48px;margin-bottom:2px}.wall b{font-size:14px}.wall :is(small,em){font-size:12px}}
@media (max-width:640px) and (orientation:portrait){.medals .wall{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:843px) and (orientation:landscape){#garH{gap:4px}#garH .b{padding:0 8px;font-size:14px;letter-spacing:0}#garH .back{margin-right:0}#garBank{font-size:15px}#garBank span{display:none}}
@media (max-height:400px){#menu[data-page=garage]{padding-top:calc(8px + var(--st));padding-bottom:calc(8px + var(--sb))}#garage{gap:6px 10px}#garH .b{min-height:44px;padding:0 8px;font-size:14px}#garR{gap:4px}#garR h2{font-size:13px}#garR h2:not(:first-child){margin-top:2px}.shelf{gap:4px;grid-template-columns:repeat(auto-fit,minmax(64px,1fr))}.shelf .b{min-height:52px;padding:4px 2px;font-size:13px;gap:2px}.shelf .b.slim{min-height:44px}.shelf i{width:22px;height:22px}.shelf small{font-size:12px}#garBar{padding:6px 6px 6px 10px}#garDo{min-width:100px;min-height:44px}}
@media (max-width:640px) and (orientation:portrait){#menu[data-page=garage]{background:linear-gradient(0deg,#070712f2 48%,#07071200 58%)}#garage{grid-template:auto minmax(0,1fr) minmax(0,1.1fr)/minmax(0,1fr)}#garH{flex-wrap:wrap}#garage.medals{grid-template-rows:auto minmax(0,1fr)}}
</style>`);
    menu.insertAdjacentHTML('beforeend', `<section class="page" id="garage"><div id="garH"><button class="b back">Back</button>${Object.entries(TABS).map(([k, t]) => `<button class="b" data-tab="${k}">${t[0]}</button>`).join('')}<span id="garBank"></span></div><div id="garL"><div id="garBar"><b></b><button class="b go" id="garDo"></button></div></div><div id="garR"></div></section>`);
    const $ = s => menu.querySelector(s), page = $('#garage'), right = $('#garR'), act = $('#garDo');
    const PIC = {shade: {own: 'conic-gradient(#f4f0ff 25%,#a9b2d6 0 50%,#ff9a45 0 75%,#3b2a66 0)'}, skin: {duck: 'radial-gradient(circle at 72% 52%,#ff8a1e 0 22%,#0000 23%),radial-gradient(circle at 45% 34%,#1a1030 0 9%,#0000 10%),#ffcf14', teacup: 'radial-gradient(#b8692e 0 44%,#f4f0ff 46% 58%,var(--me) 60%)', bumper: 'var(--me)', chrome: 'linear-gradient(#fff,#b9c4e8 45%,#ff5ea8 50%,#30205c 55%,#8a90c0)', gold: 'linear-gradient(#fff6cf,#ffc23d 45%,#ff9a2e 50%,#7a4412 55%,#d99a2b)', galaxy: 'radial-gradient(circle at 35% 35%,#fff 0 1px,#b44dff 2px,#2a0a6a 55%,#05021a)', rainbow: 'conic-gradient(#ff3b3b,#ffa53b,#fff03b,#3bff6a,#3be3ff,#6a7bff,#c35bff,#ff3b3b)', pixel: 'conic-gradient(var(--p) 25%,var(--c) 0 50%,var(--p) 0 75%,#fff 0) 0/16px 16px'}};
    let tab = 'cart', on = null, t = 0, open = false, tried = {}; // on: the thing you tapped. tried: the last one you tapped in each slot of this tab, so that a color shows on the driver or cart you are looking at

    const mine = () => LK.worn(store), trying = () => Object.entries(tried).reduce((l, [s, id]) => LK.tryOn(store, s, id, l), mine());
    // shows what you tapped on your cart, without buying it
    function put() { dress(); V[0].wear(trying()); }
    function draw() {
      const w = mine(), bank = ST.bank(store.style); $('#garBank').innerHTML = `${ST.show(bank)}<span> ${store.gift ? 'test style' : 'style'}</span>`;
      for (const b of page.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab);
      page.classList.toggle('medals', tab === 'badges'); if (tab === 'badges') return medals();
      page.style.setProperty('--me', hex(LK.find('color', w.color).hex));
      right.innerHTML = TABS[tab][1].map(s => `<h2>${HEAD[s]}</h2><div class="shelf">${LK.ITEMS[s].map(i => {
        const own = LK.owns(store, s, i.id), use = w[s] === i.id, pic = i.hex != null ? hex(i.hex) : PIC[s] && PIC[s][i.id];
        return `<button class="b ${use ? 'on' : own ? 'have' : ''} ${pic ? '' : 'slim'}" data-slot="${s}" data-id="${i.id}" aria-pressed="${!!on && on.slot === s && on.id === i.id}">${pic ? `<i style="--k:${pic}${s === 'skin' && i.id === 'pixel' ? ';border-radius:0' : ''}"></i>` : ''}<span>${i.name}</span><small>${use ? 'In use' : own ? 'Yours' : ST.show(i.price)}</small></button>`;
      }).join('')}</div>`).join('');
      const own = LK.owns(store, on.slot, on.id), use = w[on.slot] === on.id, short = on.price - bank, set = LK.SET[on.slot] === on.id || on.slot === 'wreck' && on.id === LK.SET.kill, name = $('#garBar b');
      name.textContent = on.name; const m = document.createElement('small'); const not = ['driver', 'skin'].map(s => tried[s] && s !== on.slot && !LK.owns(store, s, tried[s]) && LK.find(s, tried[s]).name).find(Boolean); m.textContent = !own && short > 0 ? `You need ${ST.show(short)} more` : !own && on.slot === 'driver' && on.id === 'pixel' ? 'Comes with the pixel cart' : not ? `${not} is not yours yet` : LK.fullSet(w) && set ? 'Full pixel set: 8-bit sounds' : set ? 'Part of the pixel set' : ''; if (m.textContent) name.append(m);
      act.textContent = use ? 'In use' : own ? 'Use' : `Buy ${ST.show(on.price)}`; act.disabled = use || !own && short > 0; act.classList.toggle('buy', !own);
    }
    // what you earned glows, the rest is grey with how far you are
    function medals() {
      const B = root.CartBadges; right.innerHTML = `<div class="wall">${B.LIST.map(b => { const got = B.has(store, b.id); return `<div class="${got ? 'got' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${b.svg}</svg><b>${b.name}</b><small>${b.say}</small>${got ? '<em>Earned</em>' : b.need > 1 ? `<em>${B.at(store, b.id)} of ${b.need}</em>` : ''}</div>`; }).join('')}</div>`;
    }
    function pick(slot, id) { on = LK.find(slot, id); delete tried[slot]; tried[slot] = id; t = 0; FX.reset(V[0]); FX.reset(V[1]); put(); const at = right.scrollTop; draw(); right.scrollTop = at; }
    function show(k) { tab = k; const s = TABS[k][1][0]; first(s); right.scrollTop = 0; }
    const first = s => { on = s ? LK.find(s, mine()[s]) : null; tried = {}; t = 0; FX.reset(V[0]); FX.reset(V[1]); put(); draw(); };

    page.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; audio();
      if (b.classList.contains('back')) go(back());
      else if (b.dataset.tab) show(b.dataset.tab);
      else if (b.dataset.slot) pick(b.dataset.slot, b.dataset.id);
      else if (b === act) { const own = LK.owns(store, on.slot, on.id); if (own ? LK.wear(store, on.slot, on.id) : LK.buy(store, on.slot, on.id)) { save(); wore(); if (!own) [660, 880, 1320].forEach((f, i) => tone(f, f, .1, 'square', .12, i * .07)); put(); draw(); } }
    });

    // plays the thing you tapped, again and again. v is your cart, standing at x, z; the camera looks along a
    function demo(dt, v, x, z, a) {
      if (open && !on) { wall.visible = false; FX.trail(v, dt, false); } if (!open || !on) return; const was = t; t += dt; const at = s => was <= s && t > s, slot = on.slot, dummy = V[1]; wall.visible = slot === 'horn';
      if (t > (slot === 'horn' ? LONG : EVERY)) { t = 0; if (['wreck', 'horn'].includes(slot)) { FX.reset(v); FX.reset(dummy); } }
      let ram = false; if (['skin', 'color', 'driver', 'shade', 'top'].includes(slot)) { eye.set(x - Math.sin(a) * 6.8, 3.2, z - Math.cos(a) * 6.8); look.y = slot === 'top' ? 2.5 : 1.85; } // the antenna is high up
      if (slot === 'trail') { // rams from left to right and back
        const T = t % 1.3, side = t < 1.3 ? 1 : -1, f = Math.min(1, T / .55), e = 1 - (1 - f) * (1 - f), d = side * (-3.4 + 6.8 * e); ram = f < 1;
        v.g.position.set(x - Math.cos(a) * d, 0, z + Math.sin(a) * d); v.body.rotation.y = v.gun.rotation.y = Math.atan2(-Math.cos(a) * side, Math.sin(a) * side); eye.set(x - Math.sin(a) * 9, 4, z - Math.cos(a) * 9);
      }
      if (slot === 'spawn') { if (at(.05)) FX.spawn(v); eye.set(x - Math.sin(a) * 7.5, 3.4, z - Math.cos(a) * 7.5); }
      if (slot === 'wreck') { dummy.g.visible = false; v.g.visible = !(v.act && v.act.over); if (at(.5)) { FX.death(v, {kill: '', id: 0}); if (on.id === 'confetti' && !calm()) cheer(.6); } eye.set(x - Math.sin(a) * 7.5, 3.4, z - Math.cos(a) * 7.5); }
      if (slot === 'horn') { // you ram another cart into the red wall, and that is when your horn plays
        const right = Math.atan2(-Math.cos(a), Math.sin(a)), stand = (o, d, h) => { o.g.position.set(x - Math.cos(a) * d, 0, z + Math.sin(a) * d); o.body.rotation.y = o.gun.rotation.y = h; };
        const f = Math.max(0, Math.min(1, (t - RAM) / (HIT - RAM))), on = Math.max(0, Math.min(1, (t - HIT) / .5)), fly = Math.max(0, Math.min(1, (t - HIT) / (BOOM - HIT))); ram = f > 0 && f < 1;
        stand(v, -4.4 + 2.7 * f * f + .8 * on * (2 - on), right); if (ram) v.body.scale.set(.9, .92, 1.2);
        dummy.g.visible = !(dummy.act && dummy.act.over); dummy.stars.visible = fly > 0 && fly < 1; dummy.stars.rotation.y = t * 6; dummy.sh.visible = !fly; dummy.guard.visible = false; dummy.body.position.y = dummy.gun.position.y = 0; dummy.body.rotation.x = dummy.body.rotation.z = dummy.gun.rotation.x = dummy.gun.rotation.z = 0; dummy.body.scale.set(1, 1, 1);
        if (!dummy.act) stand(dummy, .85 + 1.75 * fly, right + 1.1 + fly * 8);
        wall.position.set(x - Math.cos(a) * 4.2, .65, z + Math.sin(a) * 4.2); wall.rotation.y = a;
        if (at(HIT)) { const p = dummy.g.position; FX.burst(p.x + Math.cos(a) * 1.2, 1, p.z - Math.sin(a) * 1.2, 0xfff14a, 22, 8); hit(); }
        if (at(BOOM)) { FX.death(dummy, {kill: 'burst', id: 1}); wreck(v.look); }
        FX.pose(dummy, dt); eye.set(x - Math.sin(a) * 9.6, 4.2, z - Math.cos(a) * 9.6);
      }
      FX.trail(v, dt, ram);
    }
    return {demo, show, pick, again() { if (open) { put(); draw(); } }, get on() { return on; }, open() { open = true; go('garage'); show('cart'); }, close() { open = wall.visible = false; on = null; tried = {}; FX.reset(V[0]); FX.reset(V[1]); dress(); }};
  };
})(typeof window !== 'undefined' ? window : globalThis);
