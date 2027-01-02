// Tells our own server that somebody plays, so that activity.html can show how much. Only sums are kept there: no name, no account, nothing about you.
// "First time today" is worked out here, so the server never has to know who you are. Never on a test address.
(function (root) {
  'use strict';
  const KEY = 'bumperbeam-seen', OFF = 'bumperbeam-uncounted', BEAT = 60000;
  const today = (now = Date.now()) => new Date(now).toLocaleDateString('sv-SE', {timeZone: 'Europe/Amsterdam'});
  // seen: the day this device last counted. known: it has played before, maybe from before we counted
  const first = (seen, known, day) => seen === day ? {} : seen || known ? {day: true} : {day: true, fresh: true};

  function start({worker, known, playing, box = root.localStorage, doc = root.document, post}) {
    const id = Array.from({length: 12}, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random() * 36 | 0]).join(''); // new on every page load
    const get = k => { try { return box.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { box.setItem(k, v); } catch (e) {} };
    post = post || (b => fetch(worker + '/activity', {method: 'POST', keepalive: true, body: JSON.stringify(b)}).then(r => r.ok));
    let line = Promise.resolve(), sent = ''; // one after another, so that a day counts once. sent: also when this browser keeps nothing
    const say = (k, more) => line = line.then(async () => {
      if (get(OFF)) return; const day = today();
      try { if (await post({k, id, play: !!playing(), ...first(sent || get(KEY), known, day), ...more})) { sent = day; put(KEY, day); } } catch (e) {} // no internet: not counted, the game goes on
    });
    say('open'); setInterval(() => { if (!doc.hidden) say('beat'); }, BEAT);
    // a closing page has no time to wait for its turn, so bye goes out at once
    const bye = () => { if (!get(OFF)) try { root.navigator.sendBeacon(worker + '/activity', JSON.stringify({k: 'bye', id})); } catch (e) {} };
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) bye(); else say('back'); });
    return {left: () => say('back'), match: (S, how) => say('start', {mode: S.mode, map: S.map, how}), done: (S, how) => say('end', {mode: S.mode, map: S.map, how})};
  }
  root.CartActivity = {start, first, today, KEY, OFF};
})(typeof window === 'undefined' ? globalThis : window);
