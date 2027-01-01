// The sparks where the pole of a cart touches the roof: short, uneven bursts of thin hot streaks that fall and cool down. Only drawing.
// Everything moves on the graphics card, so it costs no work per spark here.
(function (root) {
  'use strict';
  const N = 48, FAST = 24; // sparks for each cart; a jump to another place counts as standing still
  root.CartSparks = THREE => {
    const now = {value: 0}, calm = {value: 0}, g = new THREE.BufferGeometry(), P = [], I = [], V = new THREE.Vector3();
    // z is the number of the spark; the last one is the flash at the top of the pole
    for (let i = 0; i <= N; i++) { for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) P.push(x, y, i); const k = i * 4; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.5);
    const vertexShader = `
      uniform float now, calm, seed; uniform vec3 flow; varying vec2 at; varying float heat, show, flash;
      float dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      // one of three clocks, out of step: x = which burst, y = how old it is, z = 1 when this one fires
      vec3 burst(float k) { float len = .47 + k * .13, t = now / len + seed * 7. + k * .37, n = mod(floor(t), 997.); return vec3(n, fract(t) * len, step(dice(vec2(n + seed * 91., k + 5.)), mix(.85, .4, calm))); }
      void main() {
        at = position.xy; heat = show = flash = 0.; float i = position.z, big = 1.25 * length(modelMatrix[1].xyz); vec3 top = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
        gl_Position = vec4(2., 2., 2., 1.); // out of sight
        if (i > ${N}. - .5) {
          float a = 0., n = 0.; for (int k = 0; k < 3; k++) { vec3 b = burst(float(k)); float f = b.z * exp(-b.y * 18.); if (f > a) { a = f; n = b.x; } }
          if (a < .04 || calm > .5) return;
          flash = 1.; show = a; at.y = at.y * 2. - 1.; float w = n * 2.4, r = (.4 + .3 * dice(vec2(n, 3.))) * big; vec4 p = viewMatrix * vec4(top, 1.); p.xy += mat2(cos(w), sin(w), -sin(w), cos(w)) * at * r; gl_Position = projectionMatrix * p; return;
        }
        vec3 b = burst(mod(i, 3.)); vec2 id = vec2(b.x + seed * 53., i * 1.7); float life = .22 + .38 * dice(id), age = b.y - .07 * dice(id + 9.1);
        if (b.z < .5 || age < 0. || age > life || calm > .5 && i > ${N / 2}.) return;
        float a = 6.283 * dice(id + 2.3), s = .6 + 3.8 * pow(dice(id + 4.7), 1.6); vec3 v = vec3(sin(a) * s, -.6 + 3.2 * dice(id + 6.9), cos(a) * s), fall = vec3(0., -11., 0.);
        // a spark stays behind when the cart drives on
        vec3 p = (v * age + .5 * fall * age * age) * big - flow * age, go = (v + fall * age) * big - flow;
        vec3 head = (viewMatrix * vec4(top + p, 1.)).xyz, tail = (viewMatrix * vec4(top + p - go * min(age, .1), 1.)).xyz; vec2 d = head.xy - tail.xy; d = length(d) > .0001 ? normalize(d) : vec2(0., 1.);
        vec3 q = mix(tail, head, at.y); q.xy += vec2(-d.y, d.x) * at.x * max(.05 * big, -q.z * .0032) * (.25 + .75 * at.y) * (.6 + .7 * dice(id + 1.3)); // wide enough for a glow around a thin core, thin at the back
        heat = 1. - age / life; show = min(1., heat * 4.); gl_Position = projectionMatrix * vec4(q, 1.);
      }`, fragmentShader = `
      varying vec2 at; varying float heat, show, flash;
      void main() {
        if (flash > .5) { float r = length(at), ray = .012 / (abs(at.x * at.y) + .012), a = max(ray * (1. - r), exp(-r * r * 22.)) * show; if (r > 1. || a < .01) discard; gl_FragColor = vec4(mix(vec3(.55, .8, 1.), vec3(1.), a) * a, a * .55); return; }
        float x = at.x * at.x, core = exp(-x * 14.), a = (core + .3 * (1. - x)) * show * at.y * (.4 + .6 * at.y) * smoothstep(1., .86, at.y + x * .1); vec3 c = mix(vec3(1., .3, .05), vec3(1., .78, .25), smoothstep(0., .6, heat)); c = mix(c, vec3(1., .98, .88), smoothstep(.15, .6, heat) * core);
        a = min(a, 1.); gl_FragColor = vec4(c * a, a * .55); // adds light, and still shows on ice
      }`;
    return {
      move(t, still) { now.value = t % 3600; calm.value = still ? 1 : 0; },
      make() {
        const flow = new THREE.Vector3(), was = new THREE.Vector3(), m = new THREE.Mesh(g, new THREE.ShaderMaterial({vertexShader, fragmentShader, uniforms: {now, calm, seed: {value: Math.random()}, flow: {value: flow}}, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide})); let t = -1;
        m.onBeforeRender = () => { // how fast the top of the pole goes
          m.material.uniformsNeedUpdate = true; const dt = now.value - t; if (!dt) return; V.setFromMatrixPosition(m.matrixWorld); const d = V.distanceTo(was) / dt;
          if (t < 0 || dt < 0 || dt > .2 || d > FAST * 2) flow.set(0, 0, 0); else { was.subVectors(V, was).divideScalar(dt).clampLength(0, FAST).multiplyScalar(.6); flow.lerp(was, Math.min(1, dt * 12)); }
          was.copy(V); t = now.value;
        };
        return m;
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
