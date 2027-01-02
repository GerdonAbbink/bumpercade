// The glow around real lights: ram bumpers, sparks, red walls. The game is drawn as always; then only the lights are drawn once more, small, on black,
// made soft, and laid over the picture. So white ice or a bright sky never glows. Everything solid goes along in black, because a wall has to hide a light behind it. Only drawing.
(function (root) {
  'use strict';
  const HIDE = 1, SHINE = 2, SMALL = 3, POWER = 1.15; // HIDE, SHINE: layers. SMALL: how much smaller the glow is drawn than the screen
  // what an object is for the glow: a light (marked on the object or its material), something solid in front of it, or nothing
  const kind = o => { if (!o.isMesh) return ''; const m = Array.isArray(o.material) ? o.material[0] : o.material; return o.userData.glow || m.userData.glow ? 'light' : m.transparent || m.depthWrite === false ? '' : 'solid'; };
  root.CartBloom = (THREE, R, scene, cam) => {
    const buffer = () => new THREE.WebGLRenderTarget(4, 4, {minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: false, depthBuffer: false});
    const first = new THREE.WebGLRenderTarget(4, 4, {minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: false}), near = [buffer(), buffer()], wide = [buffer(), buffer()], black = new THREE.MeshBasicMaterial({color: 0, fog: false, side: THREE.DoubleSide});
    const flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); sheet.frustumCulled = false; flat.add(sheet);
    const vertexShader = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }', quick = {vertexShader, depthTest: false, depthWrite: false};
    const blurM = new THREE.ShaderMaterial({...quick, uniforms: {pic: {value: null}, hop: {value: new THREE.Vector2()}}, fragmentShader: 'uniform sampler2D pic; uniform vec2 hop; varying vec2 at; void main() { vec3 c = texture2D(pic, at).rgb * .227; c += (texture2D(pic, at + hop * 1.385).rgb + texture2D(pic, at - hop * 1.385).rgb) * .316; c += (texture2D(pic, at + hop * 3.231).rgb + texture2D(pic, at - hop * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }'});
    const overM = new THREE.ShaderMaterial({...quick, uniforms: {a: {value: near[0].texture}, b: {value: wide[0].texture}}, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, fragmentShader: `uniform sampler2D a, b; varying vec2 at; void main() { vec3 c = (texture2D(a, at).rgb * 1.1 + texture2D(b, at).rgb * 2.4) * ${POWER.toFixed(2)}; c *= 1. - .6 * min(c.r, min(c.g, c.b)) / max(.001, max(c.r, max(c.g, c.b))); /* white glows less than a color, it is bright enough */ gl_FragColor = vec4(min(vec3(1.), c), 1.); }`}); // like light on light: never brighter than white
    const see = new THREE.Vector2(); let w = 0, h = 0;
    const draw = (m, to) => { sheet.material = m; R.setRenderTarget(to); R.render(flat, eye); };
    const soften = (from, [a, b]) => { blurM.uniforms.pic.value = from.texture; blurM.uniforms.hop.value.set(1 / a.width, 0); draw(blurM, b); blurM.uniforms.pic.value = b.texture; blurM.uniforms.hop.value.set(0, 1 / a.height); draw(blurM, a); };
    // instead of R.render(scene, cam). on: with the glow
    return on => {
      R.render(scene, cam); if (!on) return;
      R.getDrawingBufferSize(see); if (see.x !== w || see.y !== h) { [w, h] = [see.x, see.y]; const fit = (t, k) => t.setSize(Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))); fit(first, SMALL); near.forEach(t => fit(t, SMALL * 2)); wide.forEach(t => fit(t, SMALL * 5)); }
      let any = false; scene.traverseVisible(o => { if (o.isLight) { o.layers.enable(HIDE); o.layers.enable(SHINE); return; } /* the same lamps in every round, else three.js builds its shaders again each frame */ const k = kind(o); o.layers.disable(HIDE); o.layers.disable(SHINE); if (k === 'light') { o.layers.enable(SHINE); any = true; } else if (k) o.layers.enable(HIDE); }); if (!any) return;
      const keep = cam.layers.mask, auto = R.autoClear; R.autoClear = false; R.setRenderTarget(first); R.clear();
      try {
        scene.overrideMaterial = black; cam.layers.set(HIDE); R.render(scene, cam); scene.overrideMaterial = null; cam.layers.set(SHINE); R.render(scene, cam);
        soften(first, near); soften(near[0], wide); draw(overM, null);
      } finally { scene.overrideMaterial = null; cam.layers.mask = keep; R.setRenderTarget(null); R.autoClear = auto; }
    };
  };
  root.CartBloom.kind = kind;
})(typeof window !== 'undefined' ? window : globalThis);
