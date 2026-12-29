// The hits. Everything with a note in it plays in the chord the band plays right now, so a good fight makes its own tune. All sounds are made here, no files.
// The hit itself sounds at once. Only the musical answer waits for the beat, a quarter of a second at most.
(function (root) {
  'use strict';
  // each cart has its own instrument, so you hear who hit whom: kind of wave, lowest note, how long, how loud
  const OWN = [['sawtooth', 50, .34, .2], ['square', 57, .2, .13], ['triangle', 62, .32, .3], ['square', 69, .13, .1], ['sawtooth', 45, .4, .2], ['triangle', 74, .3, .24], ['square', 50, .26, .13], ['sawtooth', 66, .18, .16]];
  // M: the band from cart-music.js, or null before the first tap. tone and noise: the simple sounds in index.html. v is how loud, from 0 to 1: softer when it is far away
  root.CartSfx = ({band, out, tone, noise, deaf}) => {
    const go = (v, f) => { const M = band(); if (!M || !(v > 0) || deaf()) return; f(M, out().context.currentTime, out()); };
    const own = i => OWN[i % OWN.length] || OWN[0];
    // rubber: the note is pulled down, jumps past itself and wobbles until it is still
    function boing(ac, to, t, f, d, v, type, deep = .3) {
      const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), w = ac.createGain(), c = ac.createBiquadFilter(); o.type = type; c.type = 'lowpass'; c.frequency.setValueAtTime(700, t); c.frequency.linearRampToValueAtTime(2600, t + .07); c.frequency.exponentialRampToValueAtTime(400, t + d); c.Q.value = 3;
      o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f * .62, t + .06); o.frequency.exponentialRampToValueAtTime(f, t + .1);
      l.frequency.setValueAtTime(19, t); l.frequency.linearRampToValueAtTime(11, t + d); w.gain.setValueAtTime(0, t); w.gain.linearRampToValueAtTime(f * deep, t + .09); w.gain.exponentialRampToValueAtTime(.5, t + d); l.connect(w); w.connect(o.frequency);
      g.gain.setValueAtTime(v * .4, t); g.gain.linearRampToValueAtTime(v, t + .08); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(c); c.connect(g); g.connect(to); for (const x of [o, l]) { x.start(t); x.stop(t + d + .02); }
    }
    const S = {
      own: OWN,
      // you or someone else rams: rubber stretch, then bwong
      ram: (i, v) => go(v, (M, t, to) => { boing(to.context, to, t, M.note(i % 3, 50 + i % 2 * 5), .42, .26 * v, 'sawtooth'); noise(.1, 700, .22 * v); }),
      perfect: v => go(v, (M, t, to) => { boing(to.context, to, t, M.note(0, 62), .28, .32 * v, 'sawtooth'); M.voice(t, M.note(4, 74), .18, .22 * v, to, {type: 'square', sus: .08, cut: [4200, 900]}); noise(.08, 2400, .28 * v); }),
      // a ram that lands: a fat slap, a bass note, and the instrument of the one who did it
      hit: (i, v) => go(v, (M, t, to) => { const [type, lo, d, l] = own(i), f = M.note(0, 38); noise(.09, 2600, .75 * v); M.voice(t, f, .3, .5 * v, to, {type: 'triangle', bend: 2.6, sus: .15}); M.voice(t, f * 2, .16, .2 * v, to, {type: 'square', bend: 2, sus: .1, cut: [2200, 300]}); for (const [n, w] of [[0, 0], [2, .07]]) M.voice(t + w, M.note(n, lo), d, l * v, to, {type, sus: .12, cut: [3800, 700], q: 2}); }),
      // head-on: two notes that bend against each other, with a spring in it
      clash: v => go(v, (M, t, to) => { const a = M.note(1, 62), b = M.note(2, 62); M.voice(t, a, .32, .2 * v, to, {type: 'square', bend: b / a, sus: .1, cut: [4200, 900]}); M.voice(t, b, .32, .2 * v, to, {type: 'square', bend: a / b, sus: .1, cut: [4200, 900]}); boing(to.context, to, t, M.note(0, 69), .45, .12 * v, 'triangle', .12); M.sample('crash', t, .3 * v, to, 1.35); }),
      // a bumper post: a pinball bell, each post its own note
      bell: (n, v) => go(v, (M, t, to) => { const f = M.note(n, 74); for (const [k, l, d] of [[1, .26, .5], [2.76, .1, .22], [5.4, .05, .09]]) M.voice(t, f * k, d, l * v, to, {a: .002, sus: .03}); M.voice(t + .07, f, .3, .1 * v, to, {a: .002, sus: .03}); }),
      // a red wall: a buzz with a cowbell
      zap: v => go(v, (M, t, to) => { M.voice(t, M.note(0, 38), .24, .24 * v, to, {type: 'sawtooth', sus: .3, cut: [2600, 500], q: 4}); for (const f of [562, 845]) M.voice(t, f, .2, .13 * v, to, {type: 'square', a: .001, sus: .06, cut: [1500, 1100], q: 2, pass: 'bandpass'}); }),
      // a wreck: crash, a slide whistle that falls, and the crowd says ohh
      wreck: v => go(v, (M, t, to) => {
        noise(.4, 1300, .7 * v); M.sample('crash', t, .35 * v, to, .8); const top = M.note(3, 81);
        const ac = to.context, o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), w = ac.createGain(); o.frequency.setValueAtTime(top, t + .05); o.frequency.exponentialRampToValueAtTime(top * .22, t + .65); l.frequency.value = 9; w.gain.value = 22; l.connect(w); w.connect(o.frequency); g.gain.setValueAtTime(0, t + .05); g.gain.linearRampToValueAtTime(.15 * v, t + .08); g.gain.linearRampToValueAtTime(.1 * v, t + .5); g.gain.linearRampToValueAtTime(0, t + .68); o.connect(g); g.connect(to); for (const x of [o, l]) { x.start(t + .05); x.stop(t + .7); }
        [147, 185, 196, 233, 262].forEach((f, i) => { for (const [c, q, a] of [[520, 6, .12], [900, 8, .06]]) M.voice(t + .16 + i * .012, f * .86, .75, a * v, to, {type: 'sawtooth', bend: 1.16, a: .12, sus: .5, cut: [c * 1.1, c * .85], q, pass: 'bandpass'}); });
      }),
      ready: () => go(1, (M, t, to) => M.sample('snap', t, .3, to, 1.12)), // your ram is full again
      // a coin in the slot, then the ride starts up
      spawn: v => go(v, (M, t, to) => { for (const [w, n] of [[0, 4], [.05, 6], [.13, 5]]) M.voice(t + w, M.note(n, 74) * 1.5, .12, .08 * v, to, {a: .001, sus: .05}); M.voice(t + .22, M.note(0, 50), .5, .12 * v, to, {type: 'sawtooth', bend: .5, a: .2, sus: .3, cut: [400, 1500], q: 3}); }),
      // a tight corner: rubber that sings a note of the chord
      squeal: v => go(v, (M, t, to) => { M.voice(t, M.note(2, 79), .22, .06 * v, to, {type: 'triangle', bend: 1.12, a: .03, sus: .5}); noise(.18, 3200, .1 * v); }),
      count: n => go(1, (M, t, to) => { const f = M.note(3 - n, 62); M.voice(t, f, .16, .2, to, {type: 'square', sus: .2, cut: [3000, 900]}); M.sample('snap', t, .5, to); }),
      // some notes of the chord after each other: which ones, from which note up, seconds between them, how long each
      run: (l, lo, gap, d, type, v, late = 0) => { const M = band(); if (!M || deaf()) return; l.forEach((n, i) => { const f = M.note(n, lo); tone(f, f, d, type, v, late + i * gap); }); },
      // a rubber duck that gets hit: it squeaks in, and out again
      squeak: v => { tone(700, 1500, .09, 'triangle', .3 * v); tone(1300, 620, .14, 'triangle', .22 * v, .1); },
      // a soft cart touch: short quiet tick
      poke: v => { tone(1800, 900, .04, 'square', .07 * v); },
      // to the next beat, in seconds
      beat: () => { const M = band(); return M ? M.beat() : 0; }
    };
    // the horns, by their name in cart-looks.js. They play on a wreck and for the winner, on the beat and in the chord of the music
    S.horns = {
      toot: v => { const M = band(); if (M) M.lick(v); }, // the band blows it for you
      bit: v => S.run([0, 1, 2, 3, 2, 3], 72, .07, .07, 'square', .14 * v, S.beat()),
      // a rubber ball with a brass horn on it: honk when you squeeze it, a lower honk when you let go, and that twice. Two reeds that do not quite agree, through the narrow bell
      clown: v => go(v, (M, t, to) => {
        t += S.beat(); const ac = to.context, f = M.note(0, 69);
        for (const [at, d, k, l] of [[0, .13, 1.12, 1], [.15, .1, .84, .6], [.32, .2, 1.12, 1], [.54, .13, .8, .6]]) {
          const e = t + at, g = ac.createGain(), bell = ac.createBiquadFilter(), body = ac.createBiquadFilter(), deep = ac.createGain();
          bell.type = 'bandpass'; bell.frequency.value = 1900; bell.Q.value = 2.2; body.type = 'lowpass'; body.frequency.value = 1350; deep.gain.value = .3;
          for (const [type, off] of [['sawtooth', 0], ['square', 22]]) { const o = ac.createOscillator(); o.type = type; o.detune.value = off; o.frequency.setValueAtTime(f * k * .8, e); o.frequency.exponentialRampToValueAtTime(f * k, e + .03); o.frequency.setValueAtTime(f * k, e + d * .6); o.frequency.exponentialRampToValueAtTime(f * k * .86, e + d); o.connect(bell); o.connect(body); o.start(e); o.stop(e + d + .02); }
          bell.connect(g); body.connect(deep); deep.connect(g); g.connect(to);
          g.gain.setValueAtTime(0, e); g.gain.linearRampToValueAtTime(.42 * l * v, e + .012); g.gain.setValueAtTime(.42 * l * v, e + d * .7); g.gain.linearRampToValueAtTime(0, e + d);
        }
      }),
      // a big ship that leaves: one long low blast. The high part is for phones, which can not play the low one
      ship: v => go(v, (M, t, to) => { t += S.beat(); for (const [n, lo, l, off] of [[0, 45, .2, -6], [0, 45, .2, 6], [2, 45, .14, 0], [0, 57, .1, 4]]) M.voice(t, M.note(n, lo), 1.15, l * v, to, {type: 'sawtooth', off, a: .07, sus: .85, bend: .97, cut: [700, 1100], q: 1.5}); }),
      // meh-eh-eh: a voice that shakes, through the shape of a mouth
      goat: v => go(v, (M, t, to) => {
        t += S.beat(); const ac = to.context, d = .85, o = ac.createOscillator(), l = ac.createOscillator(), up = ac.createGain(), shake = ac.createGain(), deep = ac.createGain(), g = ac.createGain(), f = M.note(0, 62);
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .8, t); o.frequency.exponentialRampToValueAtTime(f * 1.1, t + .08); o.frequency.exponentialRampToValueAtTime(f * .85, t + d);
        l.frequency.setValueAtTime(8, t); l.frequency.linearRampToValueAtTime(11, t + d); up.gain.value = f * .05; l.connect(up); up.connect(o.frequency); shake.gain.value = .6; deep.gain.setValueAtTime(0, t); deep.gain.linearRampToValueAtTime(.4, t + .2); l.connect(deep); deep.connect(shake.gain);
        for (const [c, q, k] of [[720, 4, 1], [1750, 6, .8], [2700, 7, .4]]) { const b = ac.createBiquadFilter(), m = ac.createGain(); b.type = 'bandpass'; b.frequency.value = c; b.Q.value = q; m.gain.value = k; o.connect(b); b.connect(m); m.connect(shake); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1 * v, t + .05); g.gain.setValueAtTime(1.1 * v, t + d - .25); g.gain.linearRampToValueAtTime(0, t + d); shake.connect(g); g.connect(to); for (const x of [o, l]) { x.start(t); x.stop(t + d + .02); }
      })
    };
    return S;
  };
})(typeof window !== 'undefined' ? window : globalThis);
