(function () {
  "use strict";

  var SCENES = [
    {"id": "plush", "name": "Plush toy", "width": 640, "height": 608, "duration": 4.8, "phases": ["Pre-grasp", "Grasp", "Mid-motion", "End"], "marks": [0.24, 0.38, 0.69, 1.0], "first": "assets/diagrams/counterfactual/plush_first.jpg", "inputs": {"video": "assets/diagrams/counterfactual/plush_inputs.mp4", "poster": "assets/diagrams/counterfactual/plush_inputs.jpg"}, "actions": [{"title": "Trajectory 1", "action": "Press and rotate", "own": true, "color": "#6bb2e0", "video": "assets/diagrams/counterfactual/plush_a0.mp4", "poster": "assets/diagrams/counterfactual/plush_a0.jpg"}, {"title": "Trajectory 2", "action": "Grab and drag", "own": false, "color": "#ad80eb", "video": "assets/diagrams/counterfactual/plush_a1.mp4", "poster": "assets/diagrams/counterfactual/plush_a1.jpg"}]},
    {"id": "figurine", "name": "Toy figurine", "width": 640, "height": 608, "duration": 4.8, "phases": ["Pre-grasp", "Grasp", "Mid-motion", "End"], "marks": [0.24, 0.38, 0.69, 1.0], "first": "assets/diagrams/counterfactual/figurine_first.jpg", "inputs": {"video": "assets/diagrams/counterfactual/figurine_inputs.mp4", "poster": "assets/diagrams/counterfactual/figurine_inputs.jpg"}, "actions": [{"title": "Trajectory 1", "action": "Push away", "own": true, "color": "#6bb2e0", "video": "assets/diagrams/counterfactual/figurine_a0.mp4", "poster": "assets/diagrams/counterfactual/figurine_a0.jpg"}, {"title": "Trajectory 2", "action": "Pull toward the camera", "own": false, "color": "#ad80eb", "video": "assets/diagrams/counterfactual/figurine_a1.mp4", "poster": "assets/diagrams/counterfactual/figurine_a1.jpg"}]}
  ];

  var HOLD_MS = 1500;
  var DRIFT = 0.09;
  var NARROW = "(max-width: 759px)";
  var serial = 0;

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined && text !== null) { e.textContent = text; }
    return e;
  }

  function button(cls, text) {
    var b = make("button", cls, text);
    b.type = "button";
    return b;
  }

  function swatch(color) {
    var s = make("span", "amd-cf-swatch");
    s.style.setProperty("--amd-cf-hand", color);
    s.setAttribute("aria-hidden", "true");
    return s;
  }

  function mount(root, ctx) {
    if (!root || !SCENES.length) { return { destroy: function () {} }; }
    ctx = ctx || {};
    var reduced = !!ctx.reducedMotion;
    if (ctx.reducedMotion === undefined && window.matchMedia) {
      try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { reduced = false; }
    }
    var uid = ++serial;

    var st = {
      scene: 0, view: "all",
      want: !reduced,
      onScreen: false, playing: false, scrubbing: false, dead: false,
      started: false,
      t: 0, hold: 0, raf: 0,
      videos: [], panels: [], inputPanel: null, viewChips: [], sceneChips: []
    };
    var dur = 1, marks = [];

    var box = make("div", "amd-cf");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Counterfactual hand actions");

    var top = make("div", "amd-cf-top");
    var firstBtn = button("amd-cf-first");
    var firstImg = make("img");
    firstImg.alt = "";
    firstImg.loading = "lazy";
    firstImg.decoding = "async";
    var firstText = make("span");
    var firstLine = make("b", null, "Same first frame");
    firstLine.style.fontWeight = "600";
    var firstSmall = make("small");
    firstText.appendChild(firstLine);
    firstText.appendChild(firstSmall);
    firstBtn.appendChild(firstImg);
    firstBtn.appendChild(firstText);
    firstBtn.title = "Back to the first frame";
    top.appendChild(firstBtn);

    var sceneGroup = make("div", "amd-cf-group");
    sceneGroup.setAttribute("role", "group");
    sceneGroup.setAttribute("aria-label", "Scene");
    sceneGroup.appendChild(make("span", "amd-cf-kicker", "Scene"));
    top.appendChild(sceneGroup);

    var viewGroup = make("div", "amd-cf-group");
    viewGroup.setAttribute("role", "group");
    viewGroup.setAttribute("aria-label", "Panels shown");
    top.appendChild(viewGroup);

    var stage = make("div", "amd-cf-stage");

    var controls = make("div", "amd-cf-controls");
    var playBtn = button("amd-cf-play", "Pause");
    playBtn.id = "amd-cf-play-" + uid;
    var timeline = make("div", "amd-cf-timeline");
    var range = make("input", "amd-cf-range");
    range.type = "range";
    range.id = "amd-cf-range-" + uid;
    range.min = "0";
    range.max = "1000";
    range.step = "1";
    range.value = "0";
    range.setAttribute("aria-label", "Timeline");
    var ticks = make("div", "amd-cf-ticks");
    ticks.setAttribute("aria-hidden", "true");
    timeline.appendChild(range);
    timeline.appendChild(ticks);
    var steps = make("ol", "amd-cf-steps");
    steps.setAttribute("aria-label", "Action phases");
    controls.appendChild(playBtn);
    controls.appendChild(timeline);
    controls.appendChild(steps);

    var note = make("p", "amd-cf-note",
      "Drawn on the first frame. No ground truth for a transplanted hand. Both actions shown at the same pace.");

    box.appendChild(top);
    box.appendChild(stage);
    box.appendChild(controls);
    box.appendChild(note);
    root.appendChild(box);

    var tickEls = [], stepEls = [];

    function clampT(t) { return Math.max(0, Math.min(t, dur - 0.03)); }

    function setTime(v, t) {
      if (v.readyState >= 1) {
        try { v.currentTime = t; } catch (e) {   }
        return;
      }
      v._amdSeek = t;
      if (!v._amdWait) {
        v._amdWait = true;
        v.addEventListener("loadedmetadata", function onMeta() {
          v.removeEventListener("loadedmetadata", onMeta);
          v._amdWait = false;
          if (v._amdSeek !== null && v._amdSeek !== undefined) {
            try { v.currentTime = v._amdSeek; } catch (e) {   }
            v._amdSeek = null;
          }
        });
      }
      if (v.networkState !== 2) {
        v.preload = "auto";
        try { v.load(); } catch (e) {   }
      }
    }

    function shown() {
      var out = [], i;
      for (i = 0; i < st.videos.length; i++) { if (!st.panels[i].hidden) { out.push(st.videos[i]); } }
      return out;
    }

    function leader() { var s = shown(); return s.length ? s[0] : null; }

    function now() {
      var m = leader();
      if (m && m.readyState >= 1 && !m._amdWait) { return m.currentTime || 0; }
      return st.t;
    }

    function seekAll(t) {
      var i;
      st.started = true;
      st.t = clampT(t);
      for (i = 0; i < st.videos.length; i++) { setTime(st.videos[i], st.t); }
      showTime(st.t);
    }

    function clearHold() { if (st.hold) { window.clearTimeout(st.hold); st.hold = 0; } }

    function stopVideos() {
      var i;
      for (i = 0; i < st.videos.length; i++) { try { st.videos[i].pause(); } catch (e) {   } }
      st.playing = false;
      if (st.raf) { window.cancelAnimationFrame(st.raf); st.raf = 0; }
    }

    function startVideos() {
      var s, i, p;
      if (st.dead) { return; }
      clearHold();
      st.started = true;
      if (now() >= dur - 0.05) { seekAll(0); }
      s = shown();
      for (i = 0; i < s.length; i++) {
        s[i].muted = true;
        try {
          p = s[i].play();
          if (p && typeof p.then === "function") { p.then(null, function () {   }); }
        } catch (e) {   }
      }
      st.playing = true;
      if (!st.raf) { st.raf = window.requestAnimationFrame(frame); }
    }

    function endHold() {
      stopVideos();
      st.t = clampT(dur);
      showTime(st.t);
      clearHold();
      st.hold = window.setTimeout(function () {
        st.hold = 0;
        if (st.dead) { return; }
        if (st.want && st.onScreen && !document.hidden) { seekAll(0); startVideos(); }
      }, HOLD_MS);
    }

    function frame() {
      var m, t, s, i;
      st.raf = 0;
      if (st.dead || !st.playing) { return; }
      m = leader();
      if (m) {
        t = m.currentTime || 0;
        st.t = t;
        s = shown();
        for (i = 0; i < s.length; i++) {
          if (s[i] !== m && s[i].readyState >= 2 && Math.abs((s[i].currentTime || 0) - t) > DRIFT) {
            try { s[i].currentTime = t; } catch (e) {   }
          }
        }
        if (!st.scrubbing) { showTime(t); }
        if (m.ended || t >= dur - 0.04) { endHold(); return; }
      }
      st.raf = window.requestAnimationFrame(frame);
    }

    function run() {
      if (st.dead) { return; }
      if (st.want && st.onScreen && !document.hidden) {
        if (!st.playing && !st.hold) { startVideos(); }
      } else {
        clearHold();
        if (st.playing) { st.t = now(); }
        stopVideos();
      }
      playBtn.textContent = st.want ? "Pause" : "Play";
      playBtn.setAttribute("aria-label", st.want ? "Pause" : "Play");
    }

    function showTime(t) {
      var k = 0, j, text;
      for (j = 0; j < marks.length; j++) { if (t >= marks[j] * dur - 0.06) { k = j + 1; } }
      if (!st.scrubbing) { range.value = String(Math.round(Math.max(0, Math.min(1, t / dur)) * 1000)); }
      for (j = 0; j < tickEls.length; j++) {
        tickEls[j].className = "amd-cf-tick" + (j < k ? " amd-cf-done" : "");
      }
      for (j = 0; j < stepEls.length; j++) {
        stepEls[j].className = "amd-cf-step" + (j < k ? " amd-cf-done" : "");
        if (j === k - 1) { stepEls[j].setAttribute("aria-current", "step"); } else { stepEls[j].removeAttribute("aria-current"); }
      }
      text = k ? SCENES[st.scene].phases[k - 1] : "First frame";
      range.setAttribute("aria-valuetext", text);
    }

    function makeVideo(src, poster, label, sc) {
      var v = document.createElement("video");
      v.setAttribute("loading", "lazy");
      v.muted = true;
      v.defaultMuted = true;
      v.setAttribute("muted", "");
      v.playsInline = true;
      v.setAttribute("playsinline", "");
      v.setAttribute("webkit-playsinline", "");
      v.setAttribute("disablepictureinpicture", "");
      v.preload = "none";
      v.setAttribute("preload", "none");
      v.setAttribute("width", String(sc.width));
      v.setAttribute("height", String(sc.height));
      v.setAttribute("aria-label", label);
      v.tabIndex = -1;
      v.poster = poster;
      v.src = src;
      return v;
    }

    function dropVideos() {
      var i, v;
      stopVideos();
      clearHold();
      for (i = 0; i < st.videos.length; i++) {
        v = st.videos[i];
        try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {   }
      }
      st.videos = [];
      st.panels = [];
      st.inputPanel = null;
    }

    function applyView() {
      var t = now(), narrow = false, i, n = 0, wasHidden, a;
      if (window.matchMedia) { try { narrow = window.matchMedia(NARROW).matches; } catch (e) { narrow = false; } }
      for (i = 0; i < st.panels.length; i++) {
        wasHidden = st.panels[i].hidden;
        a = st.panels[i]._amdAction;
        st.panels[i].hidden = a < 0 ? (narrow && st.view !== "all") : (st.view !== "all" && st.view !== a);
        if (!st.panels[i].hidden) {
          n++;
          if (wasHidden && st.started) { setTime(st.videos[i], clampT(t)); }
        } else {
          try { st.videos[i].pause(); } catch (e) {   }
        }
      }
      box.style.setProperty("--amd-cf-cols", String(Math.max(1, n)));
      stage.setAttribute("data-cols", String(Math.max(1, n)));
      for (i = 0; i < st.viewChips.length; i++) {
        st.viewChips[i].setAttribute("aria-pressed", String(st.viewChips[i]._amdView === st.view));
      }
      st.t = clampT(t);
      if (st.playing) { startVideos(); }
    }

    function panel(cls, titleNodes, sub, video, tag) {
      var fig = make("figure", "amd-cf-panel" + (cls ? " " + cls : ""));
      var head = make("div", "amd-cf-head");
      var title = make("div", "amd-cf-title");
      var i, fr, tg;
      for (i = 0; i < titleNodes.length; i++) { title.appendChild(titleNodes[i]); }
      head.appendChild(title);
      if (sub) { head.appendChild(sub); }
      fr = make("div", "amd-cf-frame");
      fr.appendChild(video);
      if (tag) {
        tg = make("span", "amd-cf-tag");
        tg.appendChild(make("span", "amd-cf-ramp"));
        tg.appendChild(document.createTextNode(tag));
        fr.appendChild(tg);
      }
      fig.appendChild(head);
      fig.appendChild(fr);
      return fig;
    }

    function buildScene(index) {
      var sc = SCENES[index], i, a, v, p, keys, k, sub, chipEl, li, tk, btn;
      dropVideos();
      st.scene = index;
      st.view = "all";
      st.t = 0;
      st.started = false;
      dur = sc.duration;
      marks = sc.marks.slice();
      box.style.setProperty("--amd-cf-ar", sc.width + " / " + sc.height);

      firstImg.src = sc.first;
      firstImg.width = 38;
      firstImg.height = 36;
      firstSmall.textContent = sc.name;

      while (stage.firstChild) { stage.removeChild(stage.firstChild); }

      keys = make("div", "amd-cf-keys");
      for (i = 0; i < sc.actions.length; i++) {
        k = make("span");
        k.appendChild(swatch(sc.actions[i].color));
        k.appendChild(document.createTextNode(sc.actions[i].title));
        keys.appendChild(k);
      }
      v = makeVideo(sc.inputs.video, sc.inputs.poster,
        sc.name + ": hand inputs", sc);
      p = panel("amd-cf-inputs", [document.createTextNode("Hand inputs")], keys, v, null);
      p._amdAction = -1;
      stage.appendChild(p);
      st.videos.push(v);
      st.panels.push(p);
      st.inputPanel = p;

      for (i = 0; i < sc.actions.length; i++) {
        a = sc.actions[i];
        sub = make("div", "amd-cf-sub", a.action + " · " +
          (a.own ? "own hand motion" : "transplanted hand"));
        v = makeVideo(a.video, a.poster,
          a.title + ", " + a.action.toLowerCase() + ": predicted tracks", sc);
        p = panel("amd-cf-pred", [swatch(a.color), document.createTextNode(a.title)], sub, v, "Predicted tracks");
        p._amdAction = i;
        stage.appendChild(p);
        st.videos.push(v);
        st.panels.push(p);
      }

      while (viewGroup.firstChild) { viewGroup.removeChild(viewGroup.firstChild); }
      st.viewChips = [];
      viewGroup.appendChild(make("span", "amd-cf-kicker", "Show"));
      chipEl = button("amd-cf-chip", "Side by side");
      chipEl._amdView = "all";
      viewGroup.appendChild(chipEl);
      st.viewChips.push(chipEl);
      for (i = 0; i < sc.actions.length; i++) {
        chipEl = button("amd-cf-chip");
        chipEl.appendChild(swatch(sc.actions[i].color));
        chipEl.appendChild(document.createTextNode(sc.actions[i].title));
        chipEl._amdView = i;
        viewGroup.appendChild(chipEl);
        st.viewChips.push(chipEl);
      }
      for (i = 0; i < st.viewChips.length; i++) {
        st.viewChips[i].addEventListener("click", onViewChip);
      }
      for (i = 0; i < st.sceneChips.length; i++) {
        st.sceneChips[i].setAttribute("aria-pressed", String(i === index));
      }

      while (ticks.firstChild) { ticks.removeChild(ticks.firstChild); }
      while (steps.firstChild) { steps.removeChild(steps.firstChild); }
      tickEls = [];
      stepEls = [];
      for (i = 0; i < marks.length; i++) {
        tk = make("span", "amd-cf-tick");
        tk.style.left = (marks[i] * 100) + "%";
        ticks.appendChild(tk);
        tickEls.push(tk);
        li = make("li");
        btn = button("amd-cf-step", sc.phases[i]);
        btn._amdMark = i;
        btn.addEventListener("click", onStep);
        li.appendChild(btn);
        steps.appendChild(li);
        stepEls.push(btn);
      }

      applyView();
      showTime(0);
      run();
    }

    function takeOver() {
      st.want = false;
      clearHold();
      stopVideos();
    }

    function onViewChip(ev) {
      var b = ev.currentTarget;
      st.view = b._amdView;
      applyView();
    }

    function onStep(ev) {
      var i = ev.currentTarget._amdMark;
      takeOver();
      seekAll(marks[i] * dur);
      run();
    }

    function onSceneChip(ev) {
      var i = ev.currentTarget._amdScene;
      if (i !== st.scene) { buildScene(i); }
    }

    function onPlay() {
      st.want = !st.want;
      if (st.want) { st.onScreen = true; }
      run();
    }

    function onFirst() {
      takeOver();
      seekAll(0);
      run();
    }

    function onScrub() {
      st.scrubbing = true;
      takeOver();
      seekAll(Number(range.value) / 1000 * dur);
      run();
    }

    function onScrubEnd() { st.scrubbing = false; showTime(st.t); }

    function onVisibility() { run(); }

    function onMedia() { applyView(); }

    playBtn.addEventListener("click", onPlay);
    firstBtn.addEventListener("click", onFirst);
    range.addEventListener("input", onScrub);
    range.addEventListener("change", onScrubEnd);
    document.addEventListener("visibilitychange", onVisibility);

    var mql = null;
    if (window.matchMedia) {
      try {
        mql = window.matchMedia(NARROW);
        if (mql.addEventListener) { mql.addEventListener("change", onMedia); } else if (mql.addListener) { mql.addListener(onMedia); }
      } catch (e) { mql = null; }
    }

    var io = null;
    if ("IntersectionObserver" in window) {
      io = new window.IntersectionObserver(function (entries) {
        var i;
        for (i = 0; i < entries.length; i++) { st.onScreen = entries[i].isIntersecting; }
        run();
      }, { rootMargin: "-12% 0px -12% 0px", threshold: 0 });
      io.observe(box);
    } else {
      st.onScreen = true;
    }

    (function () {
      var i, c;
      if (SCENES.length < 2) { sceneGroup.hidden = true; return; }
      for (i = 0; i < SCENES.length; i++) {
        c = button("amd-cf-chip", SCENES[i].name);
        c._amdScene = i;
        c.setAttribute("aria-pressed", String(i === 0));
        c.addEventListener("click", onSceneChip);
        sceneGroup.appendChild(c);
        st.sceneChips.push(c);
      }
    })();

    buildScene(0);

    return {
      destroy: function () {
        if (st.dead) { return; }
        st.dead = true;
        dropVideos();
        if (io) { io.disconnect(); }
        document.removeEventListener("visibilitychange", onVisibility);
        if (mql) {
          if (mql.removeEventListener) { mql.removeEventListener("change", onMedia); } else if (mql.removeListener) { mql.removeListener(onMedia); }
        }
        if (box.parentNode) { box.parentNode.removeChild(box); }
      }
    };
  }

  window.AfterMathDiagrams = window.AfterMathDiagrams || {};
  window.AfterMathDiagrams.counterfactual = { mount: mount };
})();
