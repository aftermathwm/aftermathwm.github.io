(function () {
  "use strict";

  var BASE = "assets/diagrams/method/";
  var SVGNS = "http://www.w3.org/2000/svg";
  var REST_MS = 3400;
  var HAND_FRAMES = [1, 4, 4, 4, 4, 4, 1];

  var OVERVIEW = "One forward pass from a frame and an action to 3D tracks.";
  var STAGES = [
    { label: "Encode", ms: 2400,
      caption: "Frozen encoders for the image, the pointmap and the hand surface." },
    { label: "Tokens", ms: 3100,
      caption: "Geometry latents, track queries and hand tokens." },
    { label: "Backbone", ms: 2500,
      caption: "One forward pass, no iterative sampling." },
    { label: "Heads", ms: 2000,
      caption: "A refiner, then displacement, velocity and acceleration heads." },
    { label: "Tracks", ms: 3600,
      caption: "Displacements added to the first-frame points." }
  ];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (html != null) { n.innerHTML = html; }
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) { if (arguments[i]) { parent.appendChild(arguments[i]); } }
    return parent;
  }
  function arrow(kind, top) {
    var a = el("span", "amd-method-arrow" + (kind ? " amd-method-arrow-" + kind : ""));
    a.setAttribute("aria-hidden", "true");
    if (top) { a.style.top = top; }
    return a;
  }
  function icon(kind) {
    var s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", "0 0 16 16");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    var p = document.createElementNS(SVGNS, "path");
    if (kind === "frozen") {
      p.setAttribute("d", "M8 1.2v13.6M2.1 4.6l11.8 6.8M13.9 4.6L2.1 11.4M6.3 2.4L8 4.1l1.7-1.7M6.3 13.6L8 11.9l1.7 1.7");
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", "currentColor");
      p.setAttribute("stroke-width", "1.4");
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
    } else {
      p.setAttribute("d", "M8.3 1.2c.5 2.4-.6 3.6-1.9 5C5.2 7.5 4 8.8 4 10.6 4 13 5.8 14.8 8 14.8s4-1.8 4-4.2c0-1.7-.9-3-1.7-4.1-.3 1.1-.8 1.7-1.5 2.1.3-2.3-.1-5.2-.5-7.4z");
      p.setAttribute("fill", "currentColor");
    }
    s.appendChild(p);
    return s;
  }
  function badge(kind) {
    var b = el("span", "amd-method-badge amd-method-badge-" + (kind === "frozen" ? "frozen" : "train"));
    b.setAttribute("title", kind === "frozen" ? "Frozen" : "Trainable");
    b.appendChild(icon(kind));
    var t = el("span", null, kind === "frozen" ? "frozen" : "trainable");
    t.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";
    b.appendChild(t);
    return b;
  }

  function mount(element, ctx) {
    ctx = ctx || {};
    var reduced = !!ctx.reducedMotion;
    if (!("reducedMotion" in ctx) && window.matchMedia) {
      try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { reduced = false; }
    }

    var staged = [[], [], [], [], []];
    function st(k, node) { node.className += " amd-method-stage"; staged[k - 1].push(node); return node; }
    var videos = {};

    function tile(k, key, kind, alt, capHtml, out) {
      var fig = st(k, el("figure", "amd-method-tile"));
      var media = el("div", "amd-method-media");
      if (kind === "video") {
        var v = document.createElement("video");
        v.muted = true; v.loop = true; v.playsInline = true;
        v.setAttribute("muted", ""); v.setAttribute("loop", ""); v.setAttribute("playsinline", "");
        v.setAttribute("preload", "none");
        v.setAttribute("loading", "lazy");
        v.setAttribute("poster", BASE + key + ".jpg");
        v.setAttribute("data-src", BASE + key + ".mp4");
        v.setAttribute("aria-label", alt);
        v.tabIndex = -1;
        media.appendChild(v);
        videos[key] = v;
      } else {
        var im = document.createElement("img");
        im.src = BASE + key + ".jpg";
        im.alt = alt;
        im.loading = "lazy";
        im.decoding = "async";
        media.appendChild(im);
      }
      add(fig, media, el("figcaption", "amd-method-cap", capHtml), out ? arrow("out", "40%") : null);
      return fig;
    }

    var root = el("div", "amd-method-root" + (reduced ? " amd-method-still" : ""));
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", "AfterMath architecture");
    var scroll = el("div", "amd-method-scroll");
    var board = el("div", "amd-method-board");

    var cIn = el("div", "amd-method-col amd-method-col-in");
    add(cIn, el("div", "amd-method-slot"),
      tile(1, "initial", "image", "First frame of an OOD Human clip", "Initial image <i>I</i><sub>0</sub>", true),
      tile(1, "pointmap", "video", "Point cloud of the first frame", "Pointmap <i>P</i><sub>0</sub>", true),
      tile(1, "hand", "video", "Observed hand meshes over 22 frames", "Hand motion <i>H</i><sub>0:21</sub> <span class=\"amd-method-tag amd-method-tag-observed\">observed</span>", true),
      el("div", "amd-method-slot amd-method-slot-foot"));

    var cEnc = el("div", "amd-method-col amd-method-col-enc");
    function encoder(k, row, html, note, hand) {
      var w = st(k, el("div", "amd-method-encwrap amd-method-r" + row));
      add(w, el("div", "amd-method-trap" + (hand ? " amd-method-trap-hand" : ""), html), badge("frozen"), note ? el("span", "amd-method-note", note) : null, arrow("out"));
      return w;
    }
    var z = st(1, el("div", "amd-method-z"));
    add(z,
      add(el("div", "amd-method-lat"), el("span", "amd-method-cube"), el("span", null, "<i>z</i><sup>rgb</sup><sub>0</sub>")),
      add(el("div", "amd-method-lat"), el("span", "amd-method-cube"), el("span", null, "<i>z</i><sup>pm</sup><sub>0</sub>")),
      el("span", "amd-method-zcap", "<i>z</i><sub>0</sub> <em>concat</em>"),
      arrow("out", "27%"), arrow("out", "68%"));
    var adapter = st(2, el("div", "amd-method-adapter"));
    add(adapter,
      el("span", "amd-method-adapter-title", "Hand adapter"),
      el("span", "amd-method-note", "XYZ &middot; time &middot; hand"),
      add(el("div", "amd-method-adapter-row"),
        el("span", "amd-method-trap amd-method-trap-small amd-method-trap-hand", "<i>A</i><sub>H</sub>"),
        el("span", "amd-method-plus", "+")),
      badge("train"), arrow("out"));
    add(cEnc, el("div", "amd-method-slot"),
      encoder(1, 1, "<i>E</i><sub>rgb</sub>"), encoder(1, 2, "<i>E</i><sub>pm</sub>"), encoder(1, 3, "<i>E</i><sub>h</sub>", "TripoSG", true),
      z, adapter, el("div", "amd-method-slot amd-method-slot-foot"));

    var cTok = el("div", "amd-method-col");
    var tokens = el("div", "amd-method-tokens");
    function trow(title, subHtml, cellFn) {
      var r = st(2, el("div", "amd-method-trow"));
      var cells = el("div", "amd-method-cells");
      for (var i = 0; i < 7; i++) { cells.appendChild(cellFn(i)); }
      add(r, el("p", "amd-method-ttitle", title), el("p", "amd-method-tsub", subHtml), cells, arrow("out"));
      return r;
    }
    function delay(node, s) { node.style.setProperty("--amd-d", s.toFixed(2) + "s"); return node; }
    var axis = st(2, el("div", "amd-method-axis"));
    for (var t = 0; t < 7; t++) { axis.appendChild(el("span", null, "<i>t</i><sub>" + t + "</sub>")); }
    axis.appendChild(el("span", "amd-method-axis-label", "<em>temporal RoPE index</em>"));
    add(tokens,
      trow("Geometry latents", "<i>z</i><sub>0</sub>, then learned masks for unseen steps", function (i) {
        return delay(el("span", "amd-method-cell " + (i === 0 ? "amd-method-cell-geo" : "amd-method-cell-mask")), i === 0 ? 0.05 : 0.3 + 0.13 * i);
      }),
      trow("Track queries", "<i>z</i><sub>0</sub> repeated at every step", function (i) {
        return delay(el("span", "amd-method-cell amd-method-cell-query"), 0.75 + 0.13 * i);
      }),
      trow("Hand tokens", "256 per hand per frame", function (i) {
        var c = delay(el("span", "amd-method-cell amd-method-cell-hand"), 1.3 + 0.16 * i);
        for (var j = 0; j < HAND_FRAMES[i]; j++) {
          var s = el("span", "amd-method-slab");
          s.style.left = (j * 12.5) + "%";
          s.style.bottom = (j * 2.5) + "px";
          c.appendChild(s);
        }
        return c;
      }),
      axis);
    add(cTok, el("div", "amd-method-slot"), tokens, el("div", "amd-method-slot amd-method-slot-foot"));

    var cCore = el("div", "amd-method-col");
    var core = el("div", "amd-method-core");
    var bb = st(3, el("div", "amd-method-bb"));
    add(bb,
      add(el("div"), el("p", "amd-method-eyebrow", "Pretrained"), el("p", "amd-method-bbtitle", "Video backbone")),
      el("div", "amd-method-attn", "Joint self-attention"),
      add(el("ul", "amd-method-chips"),
        el("li", null, "<span class=\"amd-method-chip amd-method-chip-geo\"></span>Geometry"),
        el("li", null, "<span class=\"amd-method-chip amd-method-chip-hand\"></span>Hand"),
        el("li", null, "<span class=\"amd-method-chip amd-method-chip-query\"></span>Track")),
      el("p", "amd-method-once", "Single forward pass"),
      el("span", "amd-method-sweep"), badge("train"));
    var refiner = st(4, el("div", "amd-method-refiner"));
    add(refiner, el("span", "amd-method-refiner-label", "Trajectory refiner"), badge("train"));
    add(core, bb, refiner);
    add(cCore, el("div", "amd-method-slot"), core, el("div", "amd-method-slot amd-method-slot-foot"));

    var cHeads = el("div", "amd-method-col amd-method-col-heads");
    function head(sym, anchor) {
      var r = st(4, el("div", "amd-method-head"));
      var dec = el("span", "amd-method-dec");
      add(dec, el("span", "amd-method-trap amd-method-trap-dec amd-method-trap-small", "<i>D</i><sup>" + sym + "</sup>"), badge("train"));
      add(r, arrow("in"),
        add(el("span", "amd-method-h"), el("span", "amd-method-hbar"), el("span", null, "<i>h</i><sup>" + sym + "</sup>")),
        arrow(), dec,
        anchor ? add(el("span", "amd-method-anchor"), el("span", null, "<i>P</i><sub>0</sub>"), el("span", "amd-method-plus", "+")) : null,
        arrow("out"));
      return r;
    }
    var footHeads = el("div", "amd-method-slot amd-method-slot-foot");
    footHeads.textContent = "Heads";
    add(cHeads, el("div", "amd-method-slot"), head("&Delta;", true), head("v", false), head("a", false), footHeads);

    var cOut = el("div", "amd-method-col amd-method-col-out");
    add(cOut, el("div", "amd-method-slot", "Future 3D scene tracks <span class=\"amd-method-tag amd-method-tag-predicted\">predicted</span>"),
      tile(5, "tracks", "video", "Object tracks predicted by AfterMath",
        "<i>P&#770;</i><sub>j</sub> = <i>P</i><sub>0</sub> + <i>&Delta;&#770;</i><sub>j</sub>", false),
      tile(5, "velocity", "image", "Predicted velocity", "Velocity <i>v&#770;</i><sub>j</sub>", false),
      tile(5, "acceleration", "image", "Predicted acceleration", "Acceleration <i>a&#770;</i><sub>j</sub>", false),
      el("div", "amd-method-slot amd-method-slot-foot"));

    add(board, cIn, cEnc, cTok, cCore, cHeads, cOut);
    scroll.appendChild(board);

    var bar = el("div", "amd-method-bar");
    var playBtn = el("button", "amd-method-play");
    playBtn.type = "button";
    var steps = el("ol", "amd-method-steps");
    var stepBtns = [];
    STAGES.forEach(function (sg, i) {
      var li = el("li");
      var b = el("button", "amd-method-step", "<b>" + (i + 1) + "</b>" + sg.label);
      b.type = "button";
      b.addEventListener("click", function () { play(i + 1, true); });
      li.appendChild(b);
      steps.appendChild(li);
      stepBtns.push(b);
    });
    add(bar, playBtn, steps);
    var caption = el("p", "amd-method-caption");
    var legend = el("ul", "amd-method-legend");
    var kF = el("li", "amd-method-key-frozen"), kT = el("li", "amd-method-key-train");
    add(kF, icon("frozen"), el("span", null, "Frozen"));
    add(kT, icon("train"), el("span", null, "Trainable"));
    add(legend, kF, kT);
    add(root, scroll, bar, caption, legend);
    element.appendChild(root);

    var stage = 0;
    var running = false, timer = null, inView = false, userPaused = false, played = false, dead = false;
    var autoLoop = !reduced;

    function paint(k) {
      for (var s = 0; s < 5; s++) {
        for (var i = 0; i < staged[s].length; i++) {
          var c = staged[s][i].classList;
          if (k > 0 && s + 1 > k) { c.add("amd-method-is-pending"); } else { c.remove("amd-method-is-pending"); }
          if (k > 0 && s + 1 === k) { c.add("amd-method-is-active"); } else { c.remove("amd-method-is-active"); }
        }
      }
      for (var b = 0; b < stepBtns.length; b++) {
        if (k === b + 1) { stepBtns[b].setAttribute("aria-current", "step"); } else { stepBtns[b].removeAttribute("aria-current"); }
      }
      caption.textContent = k > 0 ? STAGES[k - 1].caption : OVERVIEW;
    }
    function label() {
      playBtn.textContent = running ? "Pause" : (played && stage === 0 ? "Replay" : "Play");
      playBtn.setAttribute("aria-label", running ? "Pause" : "Play");
    }
    function playVideo(v, restart) {
      if (!v) { return; }
      if (!v.getAttribute("src")) { v.setAttribute("src", v.getAttribute("data-src")); }
      if (restart) { try { v.currentTime = 0; } catch (e) {   } }
      var p = v.play();
      if (p && typeof p.catch === "function") { p.catch(function () {   }); }
    }
    function pauseVideos() {
      for (var k in videos) { if (Object.prototype.hasOwnProperty.call(videos, k)) { try { videos[k].pause(); } catch (e) {   } } }
    }
    function clear() { if (timer) { clearTimeout(timer); timer = null; } }
    function enter(k) {
      stage = k;
      paint(k);
      playVideo(videos.pointmap, false);
      playVideo(videos.hand, k === 1);
      if (k === 5) { playVideo(videos.tracks, true); }
      timer = setTimeout(advance, STAGES[k - 1].ms);
    }
    function advance() {
      timer = null;
      if (dead) { return; }
      if (stage < STAGES.length) { enter(stage + 1); return; }
      stage = 0;
      paint(0);
      if (autoLoop && !userPaused && inView) {
        timer = setTimeout(function () { timer = null; if (running && !dead) { enter(1); } }, REST_MS);
      } else {
        running = false;
        label();
      }
    }
    function play(from, byUser) {
      clear();
      running = true;
      played = true;
      if (byUser) { userPaused = false; }
      enter(from || (stage > 0 ? stage : 1));
      label();
    }
    function pause(byUser) {
      clear();
      running = false;
      if (byUser) { userPaused = true; }
      pauseVideos();
      label();
    }
    playBtn.addEventListener("click", function () {
      if (running) { pause(true); } else { play(stage > 0 ? stage : 1, true); }
    });

    paint(0);
    label();

    var io = null;
    function seen(visible) {
      inView = visible;
      if (visible) {
        if (!running && autoLoop && !userPaused) { play(stage > 0 ? stage : 1, false); }
      } else if (running) {
        pause(false);
      } else {
        pauseVideos();
      }
    }
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) { seen(entries[i].isIntersecting && entries[i].intersectionRatio >= 0.3); }
      }, { threshold: [0, 0.3, 0.6] });
      io.observe(root);
    } else {
      seen(true);
    }

    return {
      destroy: function () {
        dead = true;
        clear();
        if (io) { io.disconnect(); io = null; }
        for (var k in videos) {
          if (Object.prototype.hasOwnProperty.call(videos, k)) {
            try { videos[k].pause(); videos[k].removeAttribute("src"); videos[k].load(); } catch (e) {   }
          }
        }
        if (root.parentNode) { root.parentNode.removeChild(root); }
      }
    };
  }

  window.AfterMathDiagrams = window.AfterMathDiagrams || {};
  window.AfterMathDiagrams.method = { mount: mount };
})();
