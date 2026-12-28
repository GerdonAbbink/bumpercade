// The game as an app on your phone: an Install button on Android, and on an iPhone how to do it by hand.
// Close it once and it never comes back on this device. The part that works without internet is sw.js
(function (root) {
  'use strict';
  const KEY = 'bumpercade-install'; // not in your save: that one goes along to your other devices
  // which card to show: 'ask' has a button, 'how' tells the steps, '' is no card
  const card = o => o.app || o.framed || o.no || !o.phone ? '' : o.ios ? 'how' : o.ask ? 'ask' : '';

  function start(el) {
    const is = q => matchMedia(q).matches, ios = root.CartScreen.ios(navigator), framed = root.top !== root;
    const app = is('(display-mode:standalone),(display-mode:fullscreen)') && !document.fullscreenElement || navigator.standalone === true;
    let ask = null, no = false; try { no = !!localStorage.getItem(KEY); } catch (e) {}
    const [text, go, close] = ['p', '.go', '.x'].map(q => el.querySelector(q));
    const draw = () => {
      const k = card({app, framed, no, ios, ask, phone: ios || is('(pointer:coarse)')}); el.hidden = !k; go.hidden = k !== 'ask'; if (!k) return;
      text.innerHTML = k === 'ask' ? 'Full screen, and it works without internet.' : 'Tap Share <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg> in your browser, then <b>Add to Home Screen</b>. No Share button? Tap <b>•••</b> first.';
    };
    const never = () => { no = true; try { localStorage.setItem(KEY, 'no'); } catch (e) {} draw(); };
    close.onclick = never;
    go.onclick = async () => { const a = ask; if (!a) return; ask = null; draw(); try { await a.prompt(); if ((await a.userChoice).outcome === 'dismissed') never(); } catch (e) {} }; // the phone lets us ask only once
    addEventListener('beforeinstallprompt', e => { if (!is('(pointer:coarse)')) return; e.preventDefault(); ask = e; draw(); }); // a PC keeps the button of its own browser
    addEventListener('appinstalled', () => { ask = null; draw(); });
    draw();
    if (!framed && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  const api = {card, start};
  if (typeof module !== 'undefined') module.exports = api; else root.CartInstall = api;
})(typeof window !== 'undefined' ? window : globalThis);
