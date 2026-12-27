// The band: one funky fairground tune, made here out of notes. No sound files. SONG, notes() and mix() are only data and small sums; band() plays them.
// Every map plays the same tune on its own instruments, and the fight decides who in the band plays along. See cart-sfx.js for the hits, which play in the key of the band.
(function (root) {
  'use strict';
  const BPM = 112, FAST = 124, UP = 2, SWING = .2, AHEAD = .18; // FAST and UP (half notes): when the ring closes. SWING: how late the off-beats are. AHEAD: seconds that are planned ahead, so a slow picture does not make the band stumble
  const PC = {C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11};
  const midi = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return PC[m[1]] + 12 * (+m[2] + 1); }, hz = m => 440 * 2 ** ((m - 69) / 12);
  // the notes of each chord, the root first
  const CHORD = {Dm: ['D', 'F', 'A', 'C'], G: ['G', 'B', 'D', 'F'], Bb: ['A#', 'D', 'F', 'A'], C: ['C', 'E', 'G', 'A#'], A: ['A', 'C#', 'E', 'G'], F: ['F', 'A', 'C'], D: ['D', 'F#', 'A', 'C'], Gm: ['G', 'A#', 'D', 'F'], Bbm: ['A#', 'C#', 'F', 'G']};
  // One bar is 16 steps. A note, '-' holds it, '.' is silence. Two chords: half a bar each.
  // A is the groove: the organ asks, and answers itself. B is the merry-go-round.
  const A = [
    ['Dm', 'D2 - . D2 . . C2 D2 - . F2 . G2 . A2 .', '. . . . D5 - F5 . . G5 . G#5 A5 - - .', 'D5 - F5 G5 . A5 . C6 - A5 . G5 F5 . D5 .'],
    ['Dm', 'D2 - . D2 . . C2 D2 - . . A2 C3 . A2 G2', '. . A5 . G5 . F5 . D5 - . . . . C5 .', '. . D5 F5 G5 G#5 A5 . C6 . D6 - - - . .'],
    ['G', 'G2 - . G2 . . F2 G2 - . B2 . C3 . C#3 .', '. . . . D5 - F5 . . G5 . F5 D5 - - .', '. D6 . B5 . D6 . F6 - . D6 . B5 . G5 .'],
    ['G', 'G2 - . G2 . . F2 G2 - D3 . B2 . G2 . F2', '. . B4 . D5 . . F5 - . D5 . B4 - . .', 'A5 B5 . D6 . B5 A5 . G5 . F5 . D5 - - .'],
    ['Dm', 'D2 - . D2 . . C2 D2 - . F2 . G2 . A2 .', '. . . . D5 - F5 . . G5 . G#5 A5 - - .', '. . A5 . C6 . D6 . . A5 . C6 . D6 - .'],
    ['Dm', 'D2 - . D2 . . C2 D2 - . . A2 C3 . A2 G2', '. . C6 . A5 . G5 . F5 - . G5 - . F5 .', 'F6 - D6 . C6 . A5 . G#5 G5 F5 . D5 . C5 .'],
    ['Bb C', 'A#1 - . A#2 . . A#1 . C2 - . C3 . . C2 .', 'D5 - . F5 . . A#5 . C6 - . A#5 . G5 . E5', 'D5 F5 A#5 . D6 . A#5 . E5 G5 C6 . E6 . C6 .'],
    ['A', 'A1 - . A2 . . G2 A2 - . C#3 . E3 . C#3 A2', 'C#5 - . E5 . . G5 . A5 - - - . . . .', 'C#6 . E6 . G6 - E6 . C#6 . A5 . G5 . E5 .']
  ];
  const B = [
    ['F', 'F2 - . . F3 . . F2 C2 - . . F3 . C2 E2', 'A5 - G#5 - A5 - C6 - - . A5 - F5 - . .'],
    ['A', 'E2 - . . E3 . . E2 A1 - . . A2 . B1 C#2', 'G5 - F#5 - G5 - A5 - - . E5 - C#5 - . .'],
    ['Dm', 'D2 - . . D3 . . D2 A1 - . . D3 . A1 D2', 'D5 - C#5 - D5 - F5 - A5 - G#5 - A5 - . .'],
    ['D', 'D2 - . . D3 . . D2 F#2 - . . D3 . F#2 A2', 'C6 - . A5 - . F#5 - D5 - . . E5 - F#5 -'],
    ['Gm', 'G2 - . . G3 . . G2 D2 - . . G3 . D2 F#2', 'G5 - F#5 - G5 - A#5 - D6 - - . A#5 - . .'],
    ['Bbm', 'A#1 - . . A#2 . . A#1 F2 - . . A#2 . G2 F2', 'C#6 - C6 - C#6 - A#5 - G5 - - . F5 - . .'],
    ['F C', 'F2 - . . F3 . . F2 C2 - . . C3 . C2 E2', 'A5 - . C6 - . F5 - G5 - . A#5 - . E5 .'],
    ['A', 'A1 - . . A2 . . A1 A2 . G2 . E2 . C#2 .', 'C#5 - E5 - G5 - A#5 - A5 - - - . . . .']
  ];
  const read = s => { const w = s.split(' '); return w.map((n, i) => { if (n === '.' || n === '-') return null; let d = 1; while (w[i + d] === '-') d++; return {n: midi(n), d}; }); };
  const SONG = [...A, ...A, ...B, ...A].map(([c, bass, tune, solo], i) => ({chords: c.split(' '), bass: read(bass), tune: read(tune), solo: solo ? read(solo) : null, part: i % 8, b: i >= 16 && i < 24}));
  const STEPS = SONG.length * 16, chordAt = s => { const b = SONG[(s >> 4) % SONG.length]; return b.chords[b.chords.length > 1 && s % 16 >= 8 ? 1 : 0]; };
  const hit = s => [...s].map(c => c === 'x' ? 1 : c === 'o' ? .35 : 0);
  const KICK = hit('x.....x...x.....'), KICK2 = hit('x..o..x...x..x..'), SNARE = hit('....x..o.o..x...'), CLAP = hit('....x.......x..x'), SNAP = hit('....x.......x...'), STAB = hit('..x..x....x..x..'), PAH = hit('....x..x....x...'), HAT = [1, .3, .6, .4], CLAV = hit('x..x.x....xx.x..');
  // chord notes from `lo` up, as notes of the keyboard
  const from = (chord, lo) => { const l = CHORD[chord].map(n => PC[n]), r = []; for (let m = lo; r.length < 12; m++) if (l.includes(m % 12)) r.push(m); return r; };
  // what every player of the band has to do on this step: k is the player, n the note, d how long in steps, v how loud
  function notes(step) {
    const s = step % STEPS, bar = SONG[s >> 4], i = s % 16, c = chordAt(s), r = [], put = (k, v, n, d = 1) => v && r.push({k, v, n, d}), fill = bar.part === 7 && i >= 12;
    const b = bar.bass[i], t = bar.tune[i], o = bar.solo && bar.solo[i];
    if (b) put('bass', i ? .85 : 1, b.n, b.d); if (t) put('tune', 1, t.n, t.d); if (o) put('solo', 1, o.n, o.d);
    if (!bar.solo && t) put('solo', .8, from(c, t.n + 3)[0], t.d); // on the merry-go-round the solo joins the tune, one chord note higher
    for (const n of from(c, 57).slice(0, 3)) put('chords', (bar.b ? PAH : STAB)[i], n, 1);
    put('second', CLAV[i], from(c, 50)[[0, 2, 1, 3, 2, 4, 1, 0][(i + bar.part) % 8]], 1);
    put('kick', (bar.part % 2 ? KICK2 : KICK)[i]); put('snare', fill ? .5 + (i - 12) * .15 : SNARE[i]); put('hat', bar.b ? i % 4 === 2 ? 1 : 0 : HAT[i % 4]); put('claps', CLAP[i]); put('snap', SNAP[i]);
    if (!i && !bar.part) put('crash', 1);
    return r;
  }
  // Who plays along, 0 to 1. scene: menu, play or pause. x: what your next wreck pays. down: you are wrecked. duel: only two carts left. final: the ring closes
  const OFF = {bass: 0, drums: 0, snap: 0, chords: 0, tune: 0, claps: 0, second: 0, solo: 0};
  function mix({scene, x = 1, down, duel}) {
    if (scene === 'menu') return {...OFF, bass: .8, snap: 1, chords: .8, tune: .4};
    if (down) return {...OFF, bass: 1, chords: .3};
    const m = {...OFF, bass: 1, drums: 1, claps: x >= 2 ? 1 : 0}; if (duel) return m;
    return {...m, chords: .8, second: x >= 2 ? 1 : 0, solo: x >= 3 ? 1 : 0, tune: x >= 3 ? .55 : .9};
  }
  // the instruments of each map
  const OUTFIT = {
    fair: {tune: 'organ', solo: 'brass', chords: 'organ', second: 'clav', kit: 'dry', echo: 0},
    ice: {tune: 'glass', solo: 'glass', chords: 'glass', second: 'glass', kit: 'sleigh', echo: .45},
    wash: {tune: 'organ', solo: 'brass', chords: 'wah', second: 'bubble', kit: 'brush', echo: .12},
    arcade: {tune: 'pulse', solo: 'pulse', chords: 'pulse', second: 'pulse', kit: 'bit', echo: 0},
    pier: {tune: 'brass', solo: 'organ', chords: 'wah', second: 'clav', kit: 'brush', echo: .3},
    toys: {tune: 'glass', solo: 'organ', chords: 'organ', second: 'bubble', kit: 'dry', echo: .1},
    canyon: {tune: 'brass', solo: 'clav', chords: 'wah', second: 'clav', kit: 'dry', echo: .35},
    frost: {tune: 'glass', solo: 'brass', chords: 'glass', second: 'bubble', kit: 'sleigh', echo: .4}
  };
  const LAYER = {kick: 'drums', snare: 'drums', hat: 'drums', crash: 'drums'}, LOUD = {bass: .46, drums: .55, snap: .5, chords: .16, tune: .36, claps: .32, second: .25, solo: .26};

  // Drums are little pieces of noise and falling sines, worked out once
  function drum(ac, name) {
    const R = ac.sampleRate, make = (d, f) => { const b = ac.createBuffer(1, R * d | 0, R), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = f(i / R) * Math.min(1, (q.length - i) / 200); return b; };
    const w = () => Math.random() * 2 - 1, e = (t, d) => Math.exp(-t / d), sin = x => Math.sin(6.2832 * x); let last = 0, hold = 0, n = 0;
    const high = () => { const x = w(), y = x - last; last = x; return y * .6; }, crush = k => { if (n++ % k === 0) hold = Math.random() < .5 ? -1 : 1; return hold; }, at = R / 44100;
    switch (name) {
      case 'kick': return make(.26, t => sin(48 * t + 5.2 * (1 - e(t, .022))) * e(t, .085) + high() * .3 * e(t, .004)); // the click is what a phone lets you hear
      case 'snare': return make(.2, t => (sin(185 * t + 1.2 * (1 - e(t, .01))) * .5 * e(t, .05) + high() * .8 * e(t, .055)));
      case 'hat': return make(.06, t => high() * .55 * e(t, .014));
      case 'clap': return make(.22, t => high() * .9 * (t < .03 ? e(t % .01, .004) : e(t - .03, .045)));
      case 'snap': return make(.1, t => (sin(1750 * t) * .5 + sin(2500 * t) * .35 + w() * .35) * e(t, .013) * (t < .003 ? t / .003 : 1));
      case 'crash': return make(1.5, t => high() * .5 * e(t, .38) + (sin(3170 * t) + sin(4310 * t) + sin(5230 * t)) * .05 * e(t, .3));
      case 'sleigh': return make(.16, t => [5210, 6170, 7430, 8390].reduce((s, f) => s + sin(f * t), 0) * .16 * (e(t, .03) + .5 * e(Math.abs(t - .035), .01)));
      case 'brush': return make(.24, t => high() * .55 * Math.min(1, t / .02) * e(t, .07));
      case 'bitkick': return make(.16, t => Math.sign(sin(50 * t + 4 * (1 - e(t, .025)))) * .5 * e(t, .06));
      case 'bitsnare': return make(.14, t => crush(4 * at | 0 || 1) * .4 * e(t, .04));
      case 'bithat': return make(.04, t => crush(1) * .22 * e(t, .012));
    }
  }
  const KIT = {dry: {}, sleigh: {hat: 'sleigh'}, brush: {snare: 'brush', hat: 'hat'}, bit: {kick: 'bitkick', snare: 'bitsnare', hat: 'bithat', claps: 'bitsnare', snap: 'bithat'}}, PLAIN = {claps: 'clap'};

  function band(ac, dest) {
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, slow = (p, v, d) => p.setTargetAtTime(v, ac.currentTime, d);
    const vol = gain(1, dest), duck = gain(1, vol), room = gain(1, duck), muff = ac.createBiquadFilter(); muff.type = 'lowpass'; muff.frequency.value = 18000; muff.Q.value = .8; muff.connect(room); const last = gain(1, room); // last: goes past the filter
    const wob = ac.createOscillator(), wobble = gain(0, muff.detune); wob.frequency.value = 2.3; wob.connect(wobble); wob.start(); // under water
    const send = gain(0), echo = ac.createDelay(1), back = gain(.38, echo); send.connect(echo); echo.delayTime.value = 45 / BPM; echo.connect(back); echo.connect(muff);
    const bus = {}; for (const k in LOUD) { bus[k] = gain(0, muff); if (['tune', 'solo', 'chords', 'second'].includes(k)) bus[k].connect(send); }
    const wave = h => ac.createPeriodicWave(new Float32Array(h.length + 1), Float32Array.from([0, ...h])), ORGAN = wave([.8, 1, .5, .7, 0, .35, 0, .3]), PULSE = wave(Array.from({length: 24}, (_, i) => Math.sin((i + 1) * Math.PI / 4) * 2 / (i + 1) / Math.PI));
    const bufs = {}, buf = n => bufs[n] || (bufs[n] = drum(ac, n));
    let on = false, step = 0, next = 0, plan = [], want = {scene: 'menu', map: 'fair'}, lv = {...OFF}, said = '', lift = 0, wait = 0, level = 1, wet = 0, bubble = 0;

    function sample(name, t, v, to, rate = 1) { const s = ac.createBufferSource(), g = gain(v, to); s.buffer = buf(name); s.playbackRate.value = rate; s.connect(g); s.start(t); }
    // one note: up in `a` seconds, falls to `sus` of its height, gone at d. cut: a filter that closes from one tone to another
    function voice(t, f, d, v, to, {type = 'sine', wave, a = .005, sus = .7, bend = 1, cut, q = 1, pass = 'lowpass', off = 0} = {}) {
      const o = ac.createOscillator(), g = gain(0, to); if (wave) o.setPeriodicWave(wave); else o.type = type; o.detune.value = off;
      o.frequency.setValueAtTime(f * bend, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f, t + Math.min(.06, d * .5));
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v * sus), t + Math.max(a + .01, d * .8)); g.gain.linearRampToValueAtTime(0, t + d + .03);
      if (cut) { const l = ac.createBiquadFilter(); l.type = pass; l.Q.value = q; l.frequency.setValueAtTime(cut[0], t); l.frequency.exponentialRampToValueAtTime(cut[1], t + d); o.connect(l); l.connect(g); } else o.connect(g);
      o.start(t); o.stop(t + d + .04);
    }
    const PLAY = {
      bass(t, f, d, v, to) { voice(t, f, d, v * .7, to, {type: 'triangle', sus: .6}); voice(t, f, d, v * .46, to, {type: 'sawtooth', sus: .4, cut: [2300, 420], q: 5}); voice(t, f * 2, Math.min(d, .16), v * .28, to, {type: 'square', sus: .1, cut: [2400, 600]}); }, // the last two are for phones, which can not play the low note
      organ(t, f, d, v, to) { voice(t, f, d, v * .8, to, {wave: ORGAN, a: .006, sus: .85}); voice(t, f * 1.004, d, v * .35, to, {wave: ORGAN, a: .012, sus: .85}); voice(t, f * 3, .035, v * .3, to, {sus: .05}); },
      brass(t, f, d, v, to) { for (const off of [-7, 7]) voice(t, f, d, v * .6, to, {type: 'sawtooth', off, a: .018, sus: .8, bend: .96, cut: [900, 3400], q: 1.5}); },
      clav(t, f, d, v, to) { voice(t, f, .11, v, to, {type: 'square', sus: .08, cut: [3200, 700], q: 4}); },
      glass(t, f, d, v, to) { const l = Math.max(.35, d * 1.6); voice(t, f, l, v * 1.05, to, {a: .003, sus: .04}); voice(t, f * 2.756, l * .4, v * .4, to, {a: .002, sus: .02}); voice(t, f * 2, l * .7, v * .2, to, {a: .003, sus: .03}); },
      wah(t, f, d, v, to) { voice(t, f, Math.max(.17, d), v * 4, to, {type: 'sawtooth', sus: .4, cut: [2300, 480], q: 3.5, pass: 'bandpass'}); },
      bubble(t, f, d, v, to) { voice(t, f * 2, .09, v, to, {bend: .5, a: .01, sus: .2}); },
      pulse(t, f, d, v, to) { voice(t, f, d * .92, v * 1.35, to, {wave: PULSE, a: .002, sus: .7}); }
    };
    const fit = () => OUTFIT[want.map] || OUTFIT.fair, len = () => 15 / (want.final && want.scene !== 'menu' ? FAST : BPM);
    function playStep(t) {
      if (!(step % 16)) lift = want.final && want.scene !== 'menu' ? UP : 0; // a new key only starts with a new bar
      plan.push({t, step, lift}); while (plan.length > 8) plan.shift(); if (!level) return;
      const o = fit(), kit = KIT[o.kit], l = len();
      for (const e of notes(step)) {
        const k = LAYER[e.k] || e.k; if (!lv[k]) continue; const v = e.v * (.94 + Math.random() * .06);
        if (e.n) PLAY[k === 'bass' ? o.kit === 'bit' ? 'pulse' : 'bass' : o[k]](t, hz(e.n + lift), l * e.d * (k === 'bass' ? .9 : k === 'chords' ? 1.1 : .95), v, bus[k]); else sample(kit[e.k] || PLAIN[e.k] || e.k, t, v * (e.k === 'crash' ? .45 : e.k === 'kick' ? .75 : 1), bus[k]);
      }
      if (want.map === 'wash' && want.scene === 'play' && Math.random() < .05) PLAY.bubble(t, 500 + Math.random() * 700, 1, .3, bus.chords);
    }
    // plans the next bit. Called by a clock, and again from set()
    function pump() {
      const now = ac.currentTime; if (!on) { if (want.scene !== 'menu' || now < wait) return; start(now + .05); }
      if (next < now - .02) { const n = Math.ceil((now - next) / len()); step += n; next += n * len(); } // the page was asleep: stay in time, do not play it all at once
      while (next < now + AHEAD) { playStep(next + (step % 2 ? SWING * len() : 0)); next += len(); step = (step + 1) % STEPS; }
    }
    function start(t) { on = true; step = 0; next = t; lift = 0; plan = []; }
    const stop = () => { on = false; plan = []; }, live = () => { const now = ac.currentTime; let p = plan[0]; for (const q of plan) if (q.t <= now + .01) p = q; return p; };
    function tone() { // how open the sound is
      const down = want.down && want.scene === 'play', paused = want.scene === 'pause'; slow(muff.frequency, wet ? 750 : down ? 420 : paused ? 600 : 18000, down || paused || wet ? .06 : .7); slow(wobble.gain, wet ? 700 : 0, .2); slow(room.gain, paused ? .5 : want.scene === 'menu' ? .75 : 1, .15);
    }
    const api = {
      // tell the band what happens now. Cheap when nothing changed, so call it every frame
      set(o) {
        const id = [o.scene, o.map, o.x, !!o.down, !!o.duel, !!o.final].join(); if (id === said) return; said = id; want = {...o}; if (wait === Infinity && o.scene === 'menu') wait = 0; lv = mix(o); const f = fit();
        for (const k in bus) slow(bus[k].gain, lv[k] * LOUD[k] * (k === 'bass' && f.kit === 'bit' ? .8 : k === 'drums' && f.kit === 'bit' ? 1.4 : 1), lv[k] ? .05 : .12); slow(send.gain, f.echo, .1); tone(); if (level) pump();
      },
      count() { stop(); wait = Infinity; }, // three, two, one: the band holds its breath
      go() { start(ac.currentTime + .03); wait = 0; pump(); },
      // the last hit of a match: up the chord and one big one, or a sad slide down
      end(win) {
        const t = ac.currentTime + .02, l = 15 / BPM, o = fit(), D3 = 50 + lift; stop(); wait = t + 2.6; if (!level) return;
        if (win) { [12, 15, 19, 24].forEach((n, i) => PLAY[o.solo](t + i * l, hz(D3 + n), l * .8, .2, last)); const e = t + 4 * l; for (const n of [12, 16, 19, 22, 24, 28]) PLAY[o.solo](e, hz(D3 + n), 1.1, .12, last); PLAY.bass(e, hz(D3 - 12), 1, .5, last); sample('kick', e, .6, last); sample('crash', e, .4, last); }
        else [15, 14, 13, 12].forEach((n, i) => { const e = t + i * l * 2.4, d = l * (i < 3 ? 2 : 6); PLAY.wah(e, hz(D3 + n), d, .16, last); PLAY.brass(e, hz(D3 + n), d, .1, last); PLAY.bass(e, hz(D3 + n - 24), d, .4, last); });
      },
      // a short lick on the next beat, for a wreck
      lick(v = 1) { const t = ac.currentTime + api.beat(), l = len(), n = api.scale(62); [0, 2, 3, 5].forEach((k, i) => PLAY[fit().solo](t + l * i, hz(n[k]), l * (i < 3 ? .8 : 2.6), v * .2, duck)); },
      duck(v = .5) { const g = duck.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .008); g.setTargetAtTime(1, t + .07, .13); }, // steps back a moment for a big hit
      rain(d) { wet++; tone(); setTimeout(() => { wet = Math.max(0, wet - 1); tone(); }, d * 1000); }, // the sprinklers: the band plays under water
      volume(v) { level = v; slow(vol.gain, v, .02); },
      chord() { const p = on && level && live(); return p ? {name: chordAt(p.step), lift: p.lift} : {name: 'Dm', lift: 0}; },
      scale(lo) { const c = api.chord(); return from(c.name, lo - c.lift).map(n => n + c.lift); }, // notes that fit now, from `lo` up
      note: (i, lo) => hz(api.scale(lo)[i % 12]), // the same, one of them, in hertz
      beat() { if (!on || !level) return 0; const now = ac.currentTime; for (const p of plan) if (!(p.step % 2) && p.t >= now) return p.t - now; let t = next + (step % 2 ? len() : 0); while (t < now) t += len() * 2; return t - now; }, // seconds to the next beat you can land on, a quarter second at most
      pump, get on() { return on; }, get step() { return step; }, voice, sample
    };
    api.set({scene: 'menu', map: 'fair'}); if (!(typeof OfflineAudioContext !== 'undefined' && ac instanceof OfflineAudioContext)) setInterval(() => { if (ac.state === 'running' && level) pump(); }, 40);
    return api;
  }
  root.CartMusic = {BPM, FAST, SONG, STEPS, CHORD, OUTFIT, PC, notes, mix, chordAt, from, hz, band};
})(typeof window !== 'undefined' ? window : globalThis);
