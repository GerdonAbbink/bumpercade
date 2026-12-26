// How a cart leans in corners. Only a look: the rules in cart-sim.js never read it.
(function (root) {
  'use strict';
  const DEG = Math.PI / 180, SLOW = 2 * DEG, BOOST = 11 / 6, CAP = 12 * DEG;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Lean the cart wants, in radians. Positive tips it to its right, so a left turn is positive: the outside edge goes down.
  // tilt is the most it leans in a tight corner during a ram, in degrees. With a speed boost every tight corner leans, and almost twice as far.
  function want(c, tune, tilt) {
    if (c.spinT > 0) return 0;
    const v = Math.hypot(c.vx, c.vz), ram = c.ramT > 0;
    if (c.boostT > 0) return clamp(c.turn / (root.CartSim.TURN * .5), -1, 1) * clamp(v / tune.speed, 0, 1) * Math.min(tilt * BOOST * DEG, CAP);
    const hard = clamp(c.turn / (ram ? tune.ramTurn : root.CartSim.TURN), -1, 1);
    return ram ? hard * clamp(v / (tune.speed * 1.2), 0, 1) * Math.min(tilt * DEG, CAP) : hard * clamp(v / tune.speed, 0, 1) * Math.min(SLOW, tilt * DEG);
  }

  // Springs the lean towards its goal: quick in, slower out with one small wobble. s = {a: angle, v: speed}
  function step(s, goal, dt) {
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const into = Math.abs(goal) > Math.abs(s.a) || goal * s.a < 0;
      s.v += ((goal - s.a) * (into ? 900 : 200) - s.v * (into ? 50 : 14)) * h;
      s.a += s.v * h;
      if (Math.abs(s.a) > CAP) { s.a = Math.sign(s.a) * CAP; s.v = 0; }
    }
    return s.a;
  }
  // how far to lift the cart so that its low edge stays on the floor
  const lift = a => Math.sin(Math.abs(a)) * 1.2;
  // the pixel cart does not flow: it jumps between 0, 6 and 11 degrees
  const jump = a => { const d = Math.abs(a) / DEG; return Math.sign(a) * (d < 3 ? 0 : d < 8.5 ? 6 : 11) * DEG; };
  root.CartLook = {want, step, lift, jump, CAP, SLOW, DEG};
})(typeof window !== 'undefined' ? window : globalThis);
