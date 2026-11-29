(function () {
  "use strict";

  var THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  var PLAY_SECONDS = 2.8;
  var HOLD_SECONDS = 1.1;
  var POINT_FUDGE = 1.2;
  var FALLBACK = { bg: "#1f1811", accent: "#e8ba72", ramp: ["#af624f", "#e69b54", "#f5d47b"] };
  var uid = 0;

  var CSS = [
    ".amv{display:flex;flex-direction:column;gap:.6rem;min-width:0;color:inherit}",
    ".amv [hidden]{display:none!important}",
    ".amv-stage{position:relative;width:100%;max-width:100%;aspect-ratio:16/10;overflow:hidden;border-radius:10px}",
    ".amv-canvas{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline:none}",
    ".amv-canvas:active{cursor:grabbing}",
    ".amv-canvas:focus-visible{outline:2px solid var(--accent,currentColor);outline-offset:-2px}",
    ".amv-status{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:1rem;",
    "text-align:center;font-size:.9rem;opacity:.7;pointer-events:none}",
    ".amv-hint{position:absolute;right:.75rem;top:.6rem;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;",
    "opacity:.6;pointer-events:none;transition:opacity .4s}",
    ".amv-hint.is-off{opacity:0}",
    ".amv-bar{display:flex;align-items:center;gap:.75rem;flex-wrap:wrap;min-width:0}",
    ".amv-play{flex:0 0 auto;width:2rem;height:2rem;padding:0;display:inline-flex;align-items:center;justify-content:center;",
    "border:1px solid currentColor;border-radius:50%;background:transparent;color:inherit;cursor:pointer;opacity:.85}",
    ".amv-play:hover{opacity:1}",
    ".amv-play:focus-visible{outline:2px solid var(--accent,currentColor);outline-offset:2px}",
    ".amv-play svg{width:.8rem;height:.8rem;fill:currentColor}",
    ".amv-time{flex:1 1 7rem;min-width:5rem;margin:0;accent-color:var(--accent,currentColor)}",
    ".amv-caption{flex:2 1 14rem;min-width:0;font-size:.82rem;line-height:1.35;opacity:.78}",
    ".amv-fill{position:absolute;inset:0;display:block}",
    ".amv-fill .amv-stage{position:absolute;inset:0;aspect-ratio:auto;border-radius:0}",
    ".amv-fill .amv-bar{position:absolute;left:0;right:0;bottom:0;padding:1.4rem .75rem .6rem;",
    "background:linear-gradient(to top,var(--stage,var(--bg,transparent)),transparent)}",
    "@media (prefers-reduced-motion:reduce){.amv-hint{transition:none}}"
  ].join("");

  function injectStyle() {
    if (document.getElementById("amv-style")) return;
    var s = document.createElement("style");
    s.id = "amv-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var ICON_PAUSE = '<svg viewBox="0 0 10 10" aria-hidden="true"><rect x="1.5" y="1" width="2.6" height="8"/><rect x="5.9" y="1" width="2.6" height="8"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.2 1 L9 5 L2.2 9 Z"/></svg>';

  var threeWaiters = null;
  function ensureThree(done) {
    if (window.THREE) { done(true); return; }
    if (threeWaiters) { threeWaiters.push(done); return; }
    threeWaiters = [done];
    function flush(ok) {
      var w = threeWaiters;
      threeWaiters = null;
      for (var i = 0; i < w.length; i++) w[i](ok);
    }
    var s = document.createElement("script");
    s.src = THREE_URL;
    s.async = true;
    s.onload = function () { flush(!!window.THREE); };
    s.onerror = function () { flush(false); };
    document.head.appendChild(s);
  }

  function hexRGB(hex) {
    var v = parseInt(hex.slice(1), 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }

  var probeCtx;
  function parseColor(str, fallbackHex) {
    var out = hexRGB(fallbackHex);
    if (!str) return out;
    try {
      if (probeCtx === undefined) {
        var c = document.createElement("canvas");
        c.width = c.height = 1;
        probeCtx = c.getContext("2d") || null;
      }
      if (!probeCtx) return out;
      probeCtx.fillStyle = "#010203";
      probeCtx.fillStyle = str;
      if (probeCtx.fillStyle === "#010203" && str.replace(/\s/g, "").toLowerCase() !== "#010203") return out;
      probeCtx.clearRect(0, 0, 1, 1);
      probeCtx.fillRect(0, 0, 1, 1);
      var d = probeCtx.getImageData(0, 0, 1, 1).data;
      if (d[3] < 8) return out;
      return [d[0] / 255, d[1] / 255, d[2] / 255];
    } catch (e) {
      return out;
    }
  }

  function cssVar(el, names) {
    var cs;
    try { cs = getComputedStyle(el); } catch (e) { return ""; }
    for (var i = 0; i < names.length; i++) {
      var v = cs.getPropertyValue(names[i]);
      if (v && v.trim()) return v.trim();
    }
    return "";
  }

  var POINT_VERT = [
    "attribute vec3 aColor;",
    "#ifdef HAS_ALPHA",
    "attribute float aAlpha;",
    "#endif",
    "#ifdef USE_SIZE",
    "attribute float aSize;",
    "#endif",
    "#ifdef USE_SHADE",
    "attribute float aShade;",
    "#endif",
    "uniform float uSize;",
    "uniform float uScale;",
    "varying vec3 vColor;",
    "varying float vAlpha;",
    "void main() {",
    "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
    "  gl_Position = projectionMatrix * mv;",
    "  float s = uSize;",
    "#ifdef USE_SIZE",
    "  s *= max(aSize, 0.25);",
    "#endif",
    "  gl_PointSize = clamp(s * uScale / max(-mv.z, 0.05), 1.5, 48.0);",
    "  vColor = aColor;",
    "#ifdef USE_SHADE",
    "  vColor *= aShade * 1.275;",
    "#endif",
    "#ifdef HAS_ALPHA",
    "  vAlpha = aAlpha;",
    "#else",
    "  vAlpha = 1.0;",
    "#endif",
    "}"
  ].join("\n");

  var POINT_FRAG = [
    "uniform vec3 uBg;",
    "varying vec3 vColor;",
    "varying float vAlpha;",
    "void main() {",
    "  vec2 d = gl_PointCoord - vec2(0.5);",
    "  if (dot(d, d) > 0.25) discard;",
    "#ifdef MIX_BG",
    "  gl_FragColor = vec4(mix(uBg, vColor, clamp(vAlpha, 0.0, 1.0)), 1.0);",
    "#else",
    "  if (vAlpha < 0.5) discard;",
    "  gl_FragColor = vec4(vColor, 1.0);",
    "#endif",
    "}"
  ].join("\n");

  var TRACK_VERT = [
    "attribute vec3 aOther;",
    "attribute vec2 aSide;",
    "attribute float aT;",
    "uniform vec2 uRes;",
    "uniform float uWidth;",
    "varying float vT;",
    "void main() {",
    "  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
    "  vec4 q = projectionMatrix * modelViewMatrix * vec4(aOther, 1.0);",
    "  vec2 a = p.xy / max(p.w, 0.0001);",
    "  vec2 b = q.xy / max(q.w, 0.0001);",
    "  vec2 dir = (b - a) * uRes * aSide.y;",
    "  float len = length(dir);",
    "  dir = len > 0.00001 ? dir / len : vec2(1.0, 0.0);",
    "  vec2 nrm = vec2(-dir.y, dir.x);",
    "  p.xy += nrm * aSide.x * uWidth / uRes * p.w;",
    "  gl_Position = p;",
    "  vT = aT;",
    "}"
  ].join("\n");

  var TRACK_FRAG = [
    "uniform vec3 uRamp0;",
    "uniform vec3 uRamp1;",
    "uniform vec3 uRamp2;",
    "uniform float uTau;",
    "uniform float uLast;",
    "varying float vT;",
    "void main() {",
    "  if (vT > uTau) discard;",
    "  float x = clamp(vT / uLast, 0.0, 1.0);",
    "  vec3 c = x < 0.5 ? mix(uRamp0, uRamp1, x * 2.0) : mix(uRamp1, uRamp2, x * 2.0 - 1.0);",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"
  ].join("\n");

  var HEAD_VERT = [
    "uniform float uPx;",
    "void main() {",
    "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
    "  gl_PointSize = uPx;",
    "}"
  ].join("\n");

  var HEAD_FRAG = [
    "uniform vec3 uColor;",
    "void main() {",
    "  vec2 d = gl_PointCoord - vec2(0.5);",
    "  if (dot(d, d) > 0.25) discard;",
    "  gl_FragColor = vec4(uColor, 1.0);",
    "}"
  ].join("\n");

  function parseScene(buf) {
    var dv = new DataView(buf);
    if (buf.byteLength < 16 || dv.getUint32(0, true) !== 0x31534d41) throw new Error("not a scene file");
    var hl = dv.getUint32(4, true);
    var bytes = new Uint8Array(buf, 8, hl), text = "";
    for (var i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
    var h = JSON.parse(text);
    var base = 8 + hl;
    var lo = h.box.min, hi = h.box.max;
    var sx = (hi[0] - lo[0]) / 65535, sy = (hi[1] - lo[1]) / 65535, sz = (hi[2] - lo[2]) / 65535;
    function positions(off, count) {
      var q = new Int16Array(buf, base + off, count * 3), out = new Float32Array(count * 3);
      for (var j = 0; j < out.length; j += 3) {
        out[j] = (q[j] + 32768) * sx + lo[0];
        out[j + 1] = (q[j + 1] + 32768) * sy + lo[1];
        out[j + 2] = (q[j + 2] + 32768) * sz + lo[2];
      }
      return out;
    }
    function u8(off, count) { return new Uint8Array(buf, base + off, count); }
    var F = h.frames, b = h.bg, a = h.act, o = h.obj, t = h.trk;
    return {
      header: h, frames: F,
      bg: { n: b.n, pos: positions(b.pos, b.n), rgb: u8(b.rgb, b.n * 3), alpha: u8(b.alpha, b.n), size: u8(b.size, b.n), sizeMax: b.size_max },
      act: { n: a.n, frames: positions(a.pos, F * a.n), rgb: u8(a.rgb, a.n * 3), alpha: u8(a.alpha, F * a.n),
             shade: a.shade >= 0 ? u8(a.shade, F * a.n) : null, size: a.size },
      obj: { n: o.n, frames: positions(o.pos, F * o.n), rgb: u8(o.rgb, o.n * 3), size: o.size },
      trk: { n: t.n, frames: positions(t.pos, F * t.n) }
    };
  }

  var sceneScripts = {};
  function loadSceneScript(info) {
    if (sceneScripts[info.id]) return sceneScripts[info.id];
    sceneScripts[info.id] = new Promise(function (resolve, reject) {
      var store = window.AFTERMATH_SCENE_DATA = window.AFTERMATH_SCENE_DATA || {};
      if (store[info.id]) { resolve(store[info.id]); return; }
      var s = document.createElement("script");
      s.src = info.url;
      s.async = true;
      s.onload = function () { if (store[info.id]) resolve(store[info.id]); else reject(new Error("empty scene script")); };
      s.onerror = function () { delete sceneScripts[info.id]; reject(new Error("scene script failed")); };
      document.head.appendChild(s);
    });
    return sceneScripts[info.id];
  }

  function fromBase64(text) {
    var bin = atob(text.replace(/\s+/g, "")), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }

  function catmull(P, n3, i, f, F, out) {
    var o0 = Math.max(i - 1, 0) * n3, o1 = i * n3, o2 = (i + 1) * n3, o3 = Math.min(i + 2, F - 1) * n3;
    var f2 = f * f, f3 = f2 * f;
    for (var k = 0; k < n3; k++) {
      var a = P[o0 + k], b = P[o1 + k], c = P[o2 + k], d = P[o3 + k];
      out[k] = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (3 * b - a - 3 * c + d) * f3);
    }
  }

  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }

  function luminance(c) {
    function lin(u) { return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); }
    return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  }
  function contrast(a, b) {
    var la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function isFilling(el) {
    try {
      var cs = getComputedStyle(el);
      return (cs.position === "absolute" || cs.position === "fixed") && el.clientHeight > 40;
    } catch (e) {
      return false;
    }
  }

  function mount(element, scene, options) {
    options = options || {};
    injectStyle();
    var id = ++uid;
    var reduced = options.reducedMotion != null ? !!options.reducedMotion
      : !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var given = options.colors || {};
    var fill = options.fill != null ? !!options.fill : isFilling(element);
    var showHint = options.hint != null ? !!options.hint : !fill;

    var root = document.createElement("div");
    root.className = "amv" + (fill ? " amv-fill" : "");
    root.innerHTML =
      '<div class="amv-stage">' +
        '<canvas class="amv-canvas" tabindex="0" aria-label="3D scene. Drag to rotate, pinch or scroll to zoom."></canvas>' +
        '<div class="amv-status" role="status"></div>' +
        '<div class="amv-hint" hidden>Drag to rotate</div>' +
      "</div>" +
      '<div class="amv-bar">' +
        '<button type="button" class="amv-play" id="amv-play-' + id + '"></button>' +
        '<input type="range" class="amv-time" id="amv-time-' + id + '" min="0" max="1000" step="1" value="0" aria-label="Time in the clip">' +
        '<span class="amv-caption"></span>' +
      "</div>";
    element.appendChild(root);
    var stage = root.querySelector(".amv-stage"), canvas = root.querySelector(".amv-canvas");
    var statusEl = root.querySelector(".amv-status"), hintEl = root.querySelector(".amv-hint");
    var playBtn = root.querySelector(".amv-play"), timeEl = root.querySelector(".amv-time"), capEl = root.querySelector(".amv-caption");
    if (options.aspect && !fill) stage.style.aspectRatio = String(options.aspect);

    var S = {
      dead: false, want: scene, token: 0, data: null,
      playing: options.autoplay !== false && !reduced, page: options.autoplay !== false, userPaused: reduced, clock: 0, tau: -1,
      visible: true, raf: 0, last: 0, needs: true, active: false,
      az: 0, el: 0.66, dist: 2.2, az0: 0, target: [0, 0.19, 0], viewDist: 1.77, zoomed: false,
      sway: !reduced, swayT: 0, w: 0, h: 0, dpr: 1
    };
    var T = null;
    var cleanups = [];

    function on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      cleanups.push(function () { target.removeEventListener(type, fn, opts); });
    }
    function status(text) { statusEl.textContent = text || ""; statusEl.hidden = !text; }
    function syncPlayButton() {
      playBtn.innerHTML = S.playing ? ICON_PAUSE : ICON_PLAY;
      playBtn.setAttribute("aria-label", S.playing ? "Pause" : "Play");
      playBtn.title = S.playing ? "Pause" : "Play";
    }
    syncPlayButton();
    status("Loading scene…");

    function initThree() {
      var THREE = window.THREE, renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      } catch (e) {
        status("This browser cannot show the 3D view (WebGL is unavailable).");
        return false;
      }
      renderer.setClearColor(0x000000, 0);
      var plateGeo = new THREE.BufferGeometry();
      plateGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3));
      var plate = new THREE.LineLoop(plateGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32 }));
      plate.frustumCulled = false;
      T = {
        THREE: THREE, renderer: renderer, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(46, 1.6, 0.05, 60),
        plate: plate, objects: [], pointMats: [], trackMat: null, headMat: null,
        colors: { bg: hexRGB(FALLBACK.bg), accent: hexRGB(FALLBACK.accent), ramp: [hexRGB(FALLBACK.ramp[0]), hexRGB(FALLBACK.ramp[1]), hexRGB(FALLBACK.ramp[2])] }
      };
      T.scene.add(plate);
      readColors();
      resize();
      return true;
    }

    function readColors() {
      if (!T) return;
      var c = T.colors;
      var gr = given.ramp || [];

      c.bg = parseColor((fill ? cssVar(root, ["--stage"]) || given.ground : "") || cssVar(root, ["--bg"]) || given.ground, FALLBACK.bg);
      c.accent = parseColor(cssVar(root, ["--accent"]) || given.accent, FALLBACK.accent);
      c.ramp = [parseColor(cssVar(root, ["--ramp-0", "--ramp-a"]) || gr[0], FALLBACK.ramp[0]),
                parseColor(cssVar(root, ["--ramp-1", "--ramp-b"]) || gr[1], FALLBACK.ramp[1]),
                parseColor(cssVar(root, ["--ramp-2", "--ramp-c"]) || gr[2], FALLBACK.ramp[2])];
      if (fill) {
        var names = ["--ink", "--plate", "--bg", "--on-accent"], best = "", bestC = 0;
        for (var i = 0; i < names.length; i++) {
          var v = cssVar(root, [names[i]]);
          if (!v) continue;
          var k = contrast(parseColor(v, "#808080"), c.bg);
          if (k > bestC) { bestC = k; best = v; }
        }
        root.style.color = best;
      }
      applyColors();
    }

    function applyColors() {
      var c = T.colors, i;
      for (i = 0; i < T.pointMats.length; i++) T.pointMats[i].uniforms.uBg.value.set(c.bg[0], c.bg[1], c.bg[2]);
      if (T.trackMat) {
        T.trackMat.uniforms.uRamp0.value.set(c.ramp[0][0], c.ramp[0][1], c.ramp[0][2]);
        T.trackMat.uniforms.uRamp1.value.set(c.ramp[1][0], c.ramp[1][1], c.ramp[1][2]);
        T.trackMat.uniforms.uRamp2.value.set(c.ramp[2][0], c.ramp[2][1], c.ramp[2][2]);
      }
      T.plate.material.color.setRGB(c.accent[0], c.accent[1], c.accent[2]);
      S.tau = -1;
      invalidate();
    }

    function fovFor(aspect) {
      var v = 2 * Math.atan(Math.tan(33 * Math.PI / 180) / aspect) * 180 / Math.PI;
      return Math.min(46, v);
    }

    function defaultDistance() {
      var half = Math.atan(Math.tan(T.camera.fov * Math.PI / 360) * T.camera.aspect);
      return (S.viewDist / 1.77) * Math.max(2.1, 1.5 / Math.tan(half));
    }

    function resize() {
      if (!T) return;
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      S.w = w; S.h = h; S.dpr = dpr;
      T.renderer.setPixelRatio(dpr);
      T.renderer.setSize(w, h, false);
      T.camera.aspect = w / h;
      T.camera.fov = fovFor(w / h);
      T.camera.updateProjectionMatrix();
      if (!S.zoomed) S.dist = defaultDistance();
      applySizes();
      invalidate();
    }

    function applySizes() {
      var scale = S.h * S.dpr / (2 * Math.tan(T.camera.fov * Math.PI / 360)), i;
      for (i = 0; i < T.pointMats.length; i++) T.pointMats[i].uniforms.uScale.value = scale;
      if (T.trackMat) {
        T.trackMat.uniforms.uRes.value.set(S.w * S.dpr, S.h * S.dpr);
        T.trackMat.uniforms.uWidth.value = 2.2 * S.dpr;
      }
      if (T.headMat) T.headMat.uniforms.uPx.value = 5.5 * S.dpr;
    }

    function load(sceneInfo) {
      S.want = sceneInfo;
      if (!T || S.dead || !sceneInfo) return;
      var token = ++S.token;
      status("Loading scene…");
      var asScript = /\.js$/i.test(sceneInfo.url), asText = asScript || /\.txt$/i.test(sceneInfo.url);
      (asScript ? loadSceneScript(sceneInfo) : fetch(sceneInfo.url).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return asText ? r.text() : r.arrayBuffer();
      }))
        .then(function (data) {
          if (S.dead || token !== S.token) return;
          build(parseScene(asText ? fromBase64(data) : data));
          status("");
        })
        .catch(function () {
          if (S.dead || token !== S.token) return;
          status("This scene could not be loaded.");
        });
    }

    function clearScene() {
      for (var i = 0; i < T.objects.length; i++) {
        var o = T.objects[i];
        T.scene.remove(o);
        o.geometry.dispose();
        o.material.dispose();
      }
      T.objects = [];
      T.pointMats = [];
      T.trackMat = null;
      T.headMat = null;
      S.data = null;
    }

    function pointMaterial(size, defines) {
      var THREE = T.THREE;
      var m = new THREE.ShaderMaterial({
        uniforms: { uSize: { value: size * POINT_FUDGE }, uScale: { value: 500 }, uBg: { value: new THREE.Vector3(0, 0, 0) } },
        defines: defines, vertexShader: POINT_VERT, fragmentShader: POINT_FRAG
      });
      T.pointMats.push(m);
      return m;
    }

    function addObject(o, order) {
      o.frustumCulled = false;
      o.renderOrder = order;
      T.scene.add(o);
      T.objects.push(o);
      return o;
    }

    function build(D) {
      var THREE = T.THREE, h = D.header, F = D.frames, g, n;
      clearScene();

      if (D.bg.n) {
        g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(D.bg.pos, 3));
        g.setAttribute("aColor", new THREE.BufferAttribute(D.bg.rgb, 3, true));
        g.setAttribute("aAlpha", new THREE.BufferAttribute(D.bg.alpha, 1, true));
        g.setAttribute("aSize", new THREE.BufferAttribute(D.bg.size, 1, true));
        addObject(new THREE.Points(g, pointMaterial(D.bg.sizeMax, { HAS_ALPHA: 1, USE_SIZE: 1, MIX_BG: 1 })), 1);
      }

      n = D.act.n;
      if (n) {
        g = new THREE.BufferGeometry();
        D.act.pos = new THREE.BufferAttribute(new Float32Array(D.act.frames.subarray(0, n * 3)), 3);
        D.act.pos.setUsage(THREE.DynamicDrawUsage);
        D.act.alphaAttr = new THREE.BufferAttribute(new Uint8Array(D.act.alpha.subarray(0, n)), 1, true);
        D.act.alphaAttr.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute("position", D.act.pos);
        g.setAttribute("aColor", new THREE.BufferAttribute(D.act.rgb, 3, true));
        g.setAttribute("aAlpha", D.act.alphaAttr);
        var defs = { HAS_ALPHA: 1 };
        if (D.act.shade) {
          D.act.shadeAttr = new THREE.BufferAttribute(new Uint8Array(D.act.shade.subarray(0, n)), 1, true);
          D.act.shadeAttr.setUsage(THREE.DynamicDrawUsage);
          g.setAttribute("aShade", D.act.shadeAttr);
          defs.USE_SHADE = 1;
        }
        D.act.kf = -1;
        addObject(new THREE.Points(g, pointMaterial(D.act.size * 1.1, defs)), 2);
      }

      n = D.obj.n;
      if (n) {
        g = new THREE.BufferGeometry();
        D.obj.pos = new THREE.BufferAttribute(new Float32Array(D.obj.frames.subarray(0, n * 3)), 3);
        D.obj.pos.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute("position", D.obj.pos);
        g.setAttribute("aColor", new THREE.BufferAttribute(D.obj.rgb, 3, true));
        addObject(new THREE.Points(g, pointMaterial(D.obj.size, {})), 3);
      }

      var nt = D.trk.n;
      if (nt) {
        var segs = nt * (F - 1), TP = D.trk.frames;
        var pos = new Float32Array(segs * 12), oth = new Float32Array(segs * 12), side = new Float32Array(segs * 8), tt = new Float32Array(segs * 4);
        var idx = segs * 4 > 65535 ? new Uint32Array(segs * 6) : new Uint16Array(segs * 6);
        var v = 0, q = 0;
        for (var j = 0; j < F - 1; j++) {
          for (var t = 0; t < nt; t++) {
            var a = (j * nt + t) * 3, b = ((j + 1) * nt + t) * 3;
            for (var c = 0; c < 4; c++) {
              var atStart = c < 2, s0 = atStart ? a : b, s1 = atStart ? b : a, o = (v + c) * 3;
              pos[o] = TP[s0]; pos[o + 1] = TP[s0 + 1]; pos[o + 2] = TP[s0 + 2];
              oth[o] = TP[s1]; oth[o + 1] = TP[s1 + 1]; oth[o + 2] = TP[s1 + 2];
              side[(v + c) * 2] = (c % 2) ? 1 : -1;
              side[(v + c) * 2 + 1] = atStart ? 1 : -1;
              tt[v + c] = atStart ? j : j + 1;
            }
            idx[q++] = v; idx[q++] = v + 1; idx[q++] = v + 2;
            idx[q++] = v + 2; idx[q++] = v + 1; idx[q++] = v + 3;
            v += 4;
          }
        }
        g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("aOther", new THREE.BufferAttribute(oth, 3));
        g.setAttribute("aSide", new THREE.BufferAttribute(side, 2));
        g.setAttribute("aT", new THREE.BufferAttribute(tt, 1));
        g.setIndex(new THREE.BufferAttribute(idx, 1));
        T.trackMat = new THREE.ShaderMaterial({
          uniforms: {
            uRes: { value: new THREE.Vector2(800, 500) }, uWidth: { value: 2.2 }, uTau: { value: 0 }, uLast: { value: F - 1 },
            uRamp0: { value: new THREE.Vector3(1, 1, 1) }, uRamp1: { value: new THREE.Vector3(1, 1, 1) }, uRamp2: { value: new THREE.Vector3(1, 1, 1) }
          },
          vertexShader: TRACK_VERT, fragmentShader: TRACK_FRAG, side: THREE.DoubleSide, depthTest: false, depthWrite: false
        });
        addObject(new THREE.Mesh(g, T.trackMat), 10);

        g = new THREE.BufferGeometry();
        D.trk.head = new THREE.BufferAttribute(new Float32Array(TP.subarray(0, nt * 3)), 3);
        D.trk.head.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute("position", D.trk.head);
        T.headMat = new THREE.ShaderMaterial({
          uniforms: { uPx: { value: 5.5 }, uColor: { value: new THREE.Vector3(1, 1, 1) } },
          vertexShader: HEAD_VERT, fragmentShader: HEAD_FRAG, depthTest: false, depthWrite: false
        });
        addObject(new THREE.Points(g, T.headMat), 11);
      }

      var hx = h.tile.hx * 1.03, hz = h.tile.hz * 1.03, pp = T.plate.geometry.attributes.position;
      pp.setXYZ(0, -hx, 0, -hz); pp.setXYZ(1, hx, 0, -hz); pp.setXYZ(2, hx, 0, hz); pp.setXYZ(3, -hx, 0, hz);
      pp.needsUpdate = true;

      var vw = h.view;
      S.target = [vw.target[0], vw.target[1], vw.target[2]];
      S.az0 = vw.azimuth * Math.PI / 180;
      S.az = S.az0;
      S.el = vw.elevation * Math.PI / 180;
      S.viewDist = vw.distance;
      S.zoomed = false;
      S.dist = defaultDistance();

      S.data = D;
      S.clock = S.playing ? 0 : PLAY_SECONDS;
      S.tau = -1;
      capEl.textContent = (h.actor === "Robot" ? "Robot motion" : "Hand motion") + ": observed · Object motion: predicted by AfterMath";
      if (showHint) hintEl.hidden = false;
      applyColors();
      applySizes();
      invalidate();
    }

    function applyTau(tau) {
      var D = S.data;
      if (!D || tau === S.tau) return;
      var F = D.frames, last = F - 1;
      tau = clamp(tau, 0, last);
      S.tau = tau;
      var i = Math.min(Math.floor(tau), last - 1), f = tau - i, kf = Math.min(last, Math.round(tau));
      var n, n3, p, k, o1, o2;

      if (D.obj.n) {
        catmull(D.obj.frames, D.obj.n * 3, i, f, F, D.obj.pos.array);
        D.obj.pos.needsUpdate = true;
      }

      n = D.act.n;
      if (n) {
        n3 = n * 3;
        var P = D.act.frames, A = D.act.alpha, out = D.act.pos.array, a1 = i * n, a2 = (i + 1) * n;
        o1 = i * n3; o2 = (i + 1) * n3;
        for (p = 0, k = 0; p < n; p++, k += 3) {
          var v1 = A[a1 + p] > 127, v2 = A[a2 + p] > 127;
          if (v1 && v2) {
            out[k] = P[o1 + k] + (P[o2 + k] - P[o1 + k]) * f;
            out[k + 1] = P[o1 + k + 1] + (P[o2 + k + 1] - P[o1 + k + 1]) * f;
            out[k + 2] = P[o1 + k + 2] + (P[o2 + k + 2] - P[o1 + k + 2]) * f;
          } else {
            var o = (v2 && !v1) ? o2 : o1;
            out[k] = P[o + k]; out[k + 1] = P[o + k + 1]; out[k + 2] = P[o + k + 2];
          }
        }
        D.act.pos.needsUpdate = true;
        if (kf !== D.act.kf) {
          D.act.kf = kf;
          D.act.alphaAttr.array.set(A.subarray(kf * n, kf * n + n));
          D.act.alphaAttr.needsUpdate = true;
          if (D.act.shade) {
            D.act.shadeAttr.array.set(D.act.shade.subarray(kf * n, kf * n + n));
            D.act.shadeAttr.needsUpdate = true;
          }
        }
      }

      n = D.trk.n;
      if (n) {
        T.trackMat.uniforms.uTau.value = tau;
        n3 = n * 3;
        var TP = D.trk.frames, hd = D.trk.head.array;
        o1 = i * n3; o2 = (i + 1) * n3;
        for (k = 0; k < n3; k++) hd[k] = TP[o1 + k] + (TP[o2 + k] - TP[o1 + k]) * f;
        D.trk.head.needsUpdate = true;
        var x = tau / last, r = T.colors.ramp, c0 = x < 0.5 ? r[0] : r[1], c1 = x < 0.5 ? r[1] : r[2], m = x < 0.5 ? x * 2 : x * 2 - 1;
        T.headMat.uniforms.uColor.value.set(c0[0] + (c1[0] - c0[0]) * m, c0[1] + (c1[1] - c0[1]) * m, c0[2] + (c1[2] - c0[2]) * m);
        T.objects[T.objects.length - 1].visible = tau > 0.05;
      }
    }

    function tauFromClock() {
      return S.data ? (S.data.frames - 1) * clamp(S.clock / PLAY_SECONDS, 0, 1) : 0;
    }

    function draw() {
      if (!T || !S.w) return;
      applyTau(tauFromClock());
      var ce = Math.cos(S.el), az = S.az + (S.sway ? 0.2 * Math.sin(S.swayT * 0.55) : 0);
      T.camera.position.set(S.target[0] + S.dist * Math.sin(az) * ce, S.target[1] + S.dist * Math.sin(S.el), S.target[2] + S.dist * Math.cos(az) * ce);
      T.camera.lookAt(S.target[0], S.target[1], S.target[2]);
      T.renderer.render(T.scene, T.camera);
      var tv = String(Math.round(1000 * clamp(S.clock / PLAY_SECONDS, 0, 1)));
      if (timeEl.value !== tv) timeEl.value = tv;
    }

    function running() {
      return !S.dead && !!T && S.visible && !document.hidden && (S.needs || (!!S.data && (S.playing || S.sway)));
    }

    function frame(now) {
      S.raf = 0;
      if (S.dead) return;
      var dt = Math.min((now - S.last) / 1000, 0.1);
      S.last = now;
      if (S.data) {
        if (S.playing) {
          S.clock += dt;
          if (S.clock > PLAY_SECONDS + HOLD_SECONDS) S.clock = 0;
        }
        if (S.sway) S.swayT += dt;
      }
      draw();
      S.needs = false;
      if (running()) S.raf = requestAnimationFrame(frame);
    }

    function invalidate() {
      S.needs = true;
      if (!S.raf && running()) {
        S.last = performance.now();
        S.raf = requestAnimationFrame(frame);
      }
    }

    function play(p) {
      S.playing = !!p;
      if (S.playing && S.clock >= PLAY_SECONDS) S.clock = 0;
      syncPlayButton();
      invalidate();
    }
    function userPlay(p) {
      S.userPaused = !p;
      play(p);
    }
    function setPlaying(p) {
      S.page = !!p;
      play(S.page && !S.userPaused);
    }

    function touched() {
      S.sway = false;
      hintEl.classList.add("is-off");
    }

    var pointers = {}, pinch = null;
    function pointerList() {
      var out = [];
      for (var k in pointers) if (Object.prototype.hasOwnProperty.call(pointers, k)) out.push(pointers[k]);
      return out;
    }
    function spread(list) { return Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y); }
    function zoomTo(d) { S.dist = clamp(d, 0.8, 7); S.zoomed = true; }

    on(canvas, "pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY, type: e.pointerType };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {   }
      S.active = true;
      touched();
      var list = pointerList();
      pinch = list.length === 2 ? { spread: spread(list), dist: S.dist } : null;
      invalidate();
    });
    on(canvas, "pointermove", function (e) {
      var p = pointers[e.pointerId];
      if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      var list = pointerList();
      if (list.length === 1) {
        S.az -= dx * 0.008;
        if (p.type !== "touch") S.el = clamp(S.el + dy * 0.006, 0.1, 1.5);
      } else if (list.length === 2 && pinch && pinch.spread > 0) {
        var s = spread(list);
        if (s > 0) zoomTo(pinch.dist * pinch.spread / s);
      }
      invalidate();
    });
    function release(e) {
      delete pointers[e.pointerId];
      pinch = null;
    }
    on(canvas, "pointerup", release);
    on(canvas, "pointercancel", release);
    on(canvas, "lostpointercapture", release);
    on(canvas, "pointerleave", function (e) { if (e.pointerType === "mouse" && !pointers[e.pointerId]) S.active = false; });
    on(canvas, "wheel", function (e) {
      if (!(S.active || e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      touched();
      zoomTo(S.dist * Math.exp(clamp(e.deltaY, -120, 120) * 0.0016));
      invalidate();
    }, { passive: false });
    on(canvas, "keydown", function (e) {
      var used = true;
      if (e.key === "ArrowLeft") S.az -= 0.12;
      else if (e.key === "ArrowRight") S.az += 0.12;
      else if (e.key === "ArrowUp") S.el = clamp(S.el + 0.08, 0.1, 1.5);
      else if (e.key === "ArrowDown") S.el = clamp(S.el - 0.08, 0.1, 1.5);
      else if (e.key === "+" || e.key === "=") zoomTo(S.dist / 1.12);
      else if (e.key === "-" || e.key === "_") zoomTo(S.dist * 1.12);
      else if (e.key === " ") userPlay(!S.playing);
      else used = false;
      if (used) { e.preventDefault(); touched(); invalidate(); }
    });
    on(playBtn, "click", function () { userPlay(!S.playing); });
    on(timeEl, "input", function () {
      S.userPaused = true;
      S.playing = false;
      syncPlayButton();
      S.clock = PLAY_SECONDS * Number(timeEl.value) / 1000;
      invalidate();
    });

    var observers = [];
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { resize(); });
      ro.observe(stage);
      observers.push(ro);
    } else {
      on(window, "resize", resize);
    }
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (entries) {
        S.visible = entries[entries.length - 1].isIntersecting;
        invalidate();
      }, { rootMargin: "80px" });
      io.observe(stage);
      observers.push(io);
    }
    on(document, "visibilitychange", invalidate);
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { readColors(); });
      var watch = { attributes: true, attributeFilter: ["data-theme", "data-palette", "class", "style"] };
      mo.observe(document.documentElement, watch);
      if (document.body) mo.observe(document.body, watch);
      observers.push(mo);
    }
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onScheme = function () { readColors(); };
      if (mq.addEventListener) {
        mq.addEventListener("change", onScheme);
        cleanups.push(function () { mq.removeEventListener("change", onScheme); });
      }
    }

    ensureThree(function (ok) {
      if (S.dead) return;
      if (!ok) { status("The 3D view could not be loaded."); return; }
      if (initThree()) load(S.want);
    });

    function destroy() {
      if (S.dead) return;
      S.dead = true;
      if (S.raf) cancelAnimationFrame(S.raf);
      var i;
      for (i = 0; i < observers.length; i++) observers[i].disconnect();
      for (i = 0; i < cleanups.length; i++) cleanups[i]();
      if (T) {
        clearScene();
        T.plate.geometry.dispose();
        T.plate.material.dispose();
        T.renderer.dispose();
        try { T.renderer.forceContextLoss(); } catch (e) {   }
        T = null;
      }
      if (root.parentNode) root.parentNode.removeChild(root);
    }

    return { destroy: destroy, setPlaying: setPlaying, load: load };
  }

  window.AfterMathViewer = { mount: mount };
})();
