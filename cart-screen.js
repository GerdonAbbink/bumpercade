// Full screen, phone sideways, and what an iPhone needs. Works the same way as in BeamCade.
(function (root) {
  'use strict';
  // an iPad, and an iPhone that asks for the desktop site, say they are a Mac. No Mac has a touch screen
  // landscape HUD: Ram stays in the corner; the face button sits above it, see #faces in index.html
  const ios = nav => /iPhone|iPad|iPod/.test(nav.userAgent || '') || /Macintosh/.test(nav.userAgent || '') && nav.maxTouchPoints > 1;
  // what the full screen button does here: '' means there is no button
  const offer = o => o.app ? '' : o.can ? 'full' : o.ios && !o.framed ? 'tip' : '';

  // a tenth of a second of silence, as a sound file
  function silence() {
    const n = 4410, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
    d.setUint32(24, 44100, true); d.setUint32(28, 88200, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], {type: 'audio/wav'}));
  }

  function start({playing, size}) {
    const doc = document, el = doc.documentElement, $ = id => doc.getElementById(id), is = q => matchMedia(q).matches;
    const req = el.requestFullscreen || el.webkitRequestFullscreen, exit = doc.exitFullscreen || doc.webkitExitFullscreen;
    const app = is('(display-mode:standalone),(display-mode:fullscreen)') && !isFs() || navigator.standalone === true;
    const can = !!req && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled) === true, phone = is('(pointer:coarse)') || ios(navigator);
    const kind = offer({app, can, ios: ios(navigator), framed: root.top !== root});
    let left = false, tipT = 0; // left: you closed full screen with the button, so a tap in the match does not bring it back
    function isFs() { return !!(doc.fullscreenElement || doc.webkitFullscreenElement); }
    function enter() {
      if (!can || app || isFs()) return;
      try { const p = req.call(el, {navigationUI: 'hide'}); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }
    const side = () => { if (phone) try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }; // Android only, an iPhone shows the turn-your-phone picture

    // no zoom: an iPhone ignores the viewport tag, so stop its pinch and double tap here too. The style sheet does the rest
    for (const e of ['gesturestart', 'gesturechange', 'dblclick']) doc.addEventListener(e, x => x.preventDefault(), {passive: false});

    $('fs').hidden = !kind;
    $('fs').onclick = () => {
      if (kind === 'full') { if (!isFs()) { left = false; enter(); } else { left = true; try { const p = exit.call(doc); if (p && p.catch) p.catch(() => {}); } catch (e) {} } return; }
      $('tip').textContent = 'iPhone has no full screen for web pages. Tap Share, then Add to Home Screen, and start BumperCade from there.';
      $('tip').hidden = !$('tip').hidden; clearTimeout(tipT); tipT = setTimeout(() => $('tip').hidden = true, 9000);
    };
    if (phone) { // a phone goes full screen by itself when you start or join, a PC only with the button
      addEventListener('click', e => { const b = e.target.closest && e.target.closest('#play,#pickGo,#again,#resume,#restart,#goOn,#host,#join,#quick,#start,#list button'); if (b) { left = false; $('tip').hidden = true; enter(); } }, true);
      for (const id of ['view', 'ram']) $(id).addEventListener('touchend', () => { if (playing() && !left) enter(); }, {passive: true});
      side(); addEventListener('touchend', side, {passive: true});
    }
    const changed = () => {
      const on = isFs(); $('fs').setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
      $('fs').querySelector('path').setAttribute('d', on ? 'M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5' : 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5');
      if (on) side();
      // Chrome and Edge: Esc only pauses, hold it to leave full screen
      try { const k = navigator.keyboard; if (k && k.lock) { if (on) k.lock(['Escape']).catch(() => {}); else k.unlock(); } } catch (e) {}
      later();
    };
    const later = () => { size(); requestAnimationFrame(size); setTimeout(size, 300); }; // phones report the new size a bit late
    for (const e of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(e, changed);
    addEventListener('orientationchange', later); doc.addEventListener('visibilitychange', () => { if (!doc.hidden) later(); });
    if (root.visualViewport) visualViewport.addEventListener('resize', size);
  }
  const api = {ios, offer, silence, start, desk: root.CartTv && root.CartTv.desk};
  if (typeof module !== 'undefined') module.exports = api; else root.CartScreen = api;
})(typeof window !== 'undefined' ? window : globalThis);
