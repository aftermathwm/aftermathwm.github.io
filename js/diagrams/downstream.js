(function () {
  "use strict";

  var BASE = "assets/diagrams/downstream/";

  var TASKS = [
    { id: "laptop",   label: "Laptop closing",   seconds: 5.567,  speed: 4,  motion: [[0.2695, 0.7762]] },
    { id: "handover", label: "Bottle handover",  seconds: 10.033, speed: 16, motion: [[0.1403, 0.3545], [0.6507, 0.8757]], exchange: [0.3545, 0.6507] },
    { id: "box",      label: "Box sliding",      seconds: 6.733,  speed: 4,  motion: [[0.2228, 0.8144]] },
    { id: "cup",      label: "Cup pick & place", seconds: 8.233,  speed: 4,  motion: [[0.2733, 0.7571]] },
    { id: "cloth",    label: "Cloth wiping",     seconds: 7.333,  speed: 4,  motion: [[0.2041, 0.8305]] }
  ];

  var PANELS = [
    { key: "gesture",    dot: "second", label: "Human gesture, no object", sub: "With the fitted hand mesh." },
    { key: "prediction", dot: "accent", label: "Predicted 3D tracks",      sub: "From one image and the hand poses." },
    { key: "robot",      dot: "plain",  label: "Robot execution",          sub: "YAM arm, open loop." }
  ];

  var uid = 0;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function mount(root, ctx) {
    ctx = ctx || {};
    var reduced = !!ctx.reducedMotion;
    var id = ++uid;
    var current = 0;
    var playing = false;
    var userPaused = reduced;
    var inView = false;
    var scrubbing = false;
    var resumeAfterScrub = false;
    var raf = 0;
    var observer = null;
    var destroyed = false;
    var listeners = [];

    function on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts || false);
      listeners.push([target, type, fn, opts || false]);
    }

    root.classList.add("amd-ds");

    var tabs = el("div", "amd-ds-tasks");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Task");
    var tabButtons = TASKS.map(function (t, i) {
      var b = el("button", "amd-ds-task", t.label);
      b.type = "button";
      b.id = "amd-ds-" + id + "-tab-" + t.id;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      b.setAttribute("aria-controls", "amd-ds-" + id + "-panels");
      b.tabIndex = i === 0 ? 0 : -1;
      tabs.appendChild(b);
      return b;
    });

    var panels = el("div", "amd-ds-panels");
    panels.id = "amd-ds-" + id + "-panels";
    panels.setAttribute("role", "tabpanel");
    var videos = PANELS.map(function (p) {
      var fig = el("figure", "amd-ds-panel amd-ds-panel-" + p.key);
      var frame = el("div", "amd-ds-frame");
      var v = document.createElement("video");
      v.setAttribute("loading", "lazy");
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute("muted", "");
      v.setAttribute("loop", "");
      v.setAttribute("playsinline", "");
      v.setAttribute("preload", "none");
      v.setAttribute("tabindex", "-1");
      v.setAttribute("disablepictureinpicture", "");
      frame.appendChild(v);
      var cap = el("figcaption", "amd-ds-cap");
      var lab = el("span", "amd-ds-label");
      lab.appendChild(el("i", "amd-ds-mark amd-ds-mark-" + p.dot));
      lab.appendChild(document.createTextNode(p.label));
      cap.appendChild(lab);
      cap.appendChild(el("span", "amd-ds-sub", p.sub));
      fig.appendChild(frame);
      fig.appendChild(cap);
      panels.appendChild(fig);
      return v;
    });

    var bar = el("div", "amd-ds-bar");
    var playBtn = el("button", "amd-ds-play");
    playBtn.type = "button";
    playBtn.id = "amd-ds-" + id + "-play";
    var scrub = el("div", "amd-ds-scrub");
    var track = el("div", "amd-ds-track");
    var head = el("i", "amd-ds-head");
    var range = document.createElement("input");
    range.type = "range";
    range.className = "amd-ds-range";
    range.id = "amd-ds-" + id + "-range";
    range.min = "0";
    range.max = "1000";
    range.step = "1";
    range.value = "0";
    range.setAttribute("aria-label", "Position in the clip");
    scrub.appendChild(track);
    scrub.appendChild(head);
    scrub.appendChild(range);
    var phase = el("span", "amd-ds-phase");
    bar.appendChild(playBtn);
    bar.appendChild(scrub);
    bar.appendChild(phase);

    var key = el("ul", "amd-ds-key");
    var keyMotion = el("li", null);
    keyMotion.appendChild(el("i", "amd-ds-swatch amd-ds-swatch-motion"));
    keyMotion.appendChild(document.createTextNode("Following the prediction"));
    var keyExchange = el("li", null);
    keyExchange.appendChild(el("i", "amd-ds-swatch amd-ds-swatch-exchange"));
    keyExchange.appendChild(document.createTextNode("Arm-to-arm hand-over"));
    key.appendChild(keyMotion);
    key.appendChild(keyExchange);

    var note = el("p", "amd-ds-note");

    root.appendChild(tabs);
    root.appendChild(panels);
    root.appendChild(bar);
    root.appendChild(key);
    root.appendChild(note);

    function task() { return TASKS[current]; }

    function phaseAt(f) {
      var t = task(), i;
      for (i = 0; i < t.motion.length; i++) {
        if (f >= t.motion[i][0] && f < t.motion[i][1]) { return "Following the prediction"; }
      }
      if (t.exchange && f >= t.exchange[0] && f < t.exchange[1]) { return "Arm-to-arm hand-over"; }
      if (f < t.motion[0][0]) { return "Moving into place"; }
      return "Done";
    }

    function showProgress(f) {
      f = Math.max(0, Math.min(1, f));
      head.style.left = (f * 100).toFixed(2) + "%";
      if (!scrubbing) { range.value = String(Math.round(f * 1000)); }
      var txt = phaseAt(f);
      if (phase.textContent !== txt) { phase.textContent = txt; }
      range.setAttribute("aria-valuetext", txt + ", " + Math.round(f * 100) + "% of the clip");
    }

    function showPlayState() {
      playBtn.textContent = playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
      playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    }

    function drawTrack() {
      var t = task();
      while (track.firstChild) { track.removeChild(track.firstChild); }
      t.motion.forEach(function (m) {
        var s = el("i", "amd-ds-seg amd-ds-seg-motion");
        s.style.left = (m[0] * 100).toFixed(2) + "%";
        s.style.width = ((m[1] - m[0]) * 100).toFixed(2) + "%";
        track.appendChild(s);
      });
      if (t.exchange) {
        var x = el("i", "amd-ds-seg amd-ds-seg-exchange");
        x.style.left = (t.exchange[0] * 100).toFixed(2) + "%";
        x.style.width = ((t.exchange[1] - t.exchange[0]) * 100).toFixed(2) + "%";
        track.appendChild(x);
      }
      keyExchange.hidden = !t.exchange;
      note.textContent = "Panels aligned by progress, not clock time. Robot footage " + t.speed + "×.";
    }

    function setSources() {
      var t = task();
      videos.forEach(function (v, i) {
        var stem = BASE + t.id + "-" + PANELS[i].key;
        try { v.pause(); } catch (e) {   }
        v.setAttribute("poster", stem + ".jpg");
        v.setAttribute("aria-label", t.label + ": " + PANELS[i].label.toLowerCase());
        v.src = stem + ".mp4";
        v.setAttribute("preload", "none");
      });
    }

    function ensureLoaded() {
      videos.forEach(function (v) {
        if (v.readyState === 0 && v.networkState !== 2) {
          v.setAttribute("preload", "auto");
          try { v.load(); } catch (e) {   }
        }
      });
    }

    function seekAll(seconds) {
      videos.forEach(function (v) {
        try { v.currentTime = seconds; } catch (e) {   }
      });
    }

    function tick() {
      raf = 0;
      if (!playing || destroyed) { return; }
      var d = task().seconds;
      var t = videos[0].currentTime || 0;
      for (var i = 1; i < videos.length; i++) {
        var diff = (videos[i].currentTime || 0) - t;

        if (Math.abs(diff) > 0.09 && Math.abs(diff) < d - 0.35 && videos[i].readyState > 1 && !videos[i].seeking) {
          try { videos[i].currentTime = t; } catch (e) {   }
        }
      }
      showProgress(t / d);
      raf = window.requestAnimationFrame(tick);
    }

    function play() {
      if (destroyed) { return; }
      ensureLoaded();
      playing = true;
      videos.forEach(function (v) {
        var p;
        try { p = v.play(); } catch (e) { p = null; }
        if (p && typeof p.then === "function") { p.then(null, function () {   }); }
      });
      showPlayState();
      if (!raf) { raf = window.requestAnimationFrame(tick); }
    }

    function pause() {
      playing = false;
      videos.forEach(function (v) { try { v.pause(); } catch (e) {   } });
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      showPlayState();
    }

    function selectTask(i, focus) {
      if (i === current && videos[0].getAttribute("poster")) { return; }
      var wasPlaying = playing;
      pause();
      current = i;
      tabButtons.forEach(function (b, k) {
        b.setAttribute("aria-selected", k === i ? "true" : "false");
        b.tabIndex = k === i ? 0 : -1;
      });
      panels.setAttribute("aria-labelledby", tabButtons[i].id);
      setSources();
      drawTrack();
      showProgress(0);
      if (focus) { tabButtons[i].focus(); }
      if (wasPlaying || (inView && !userPaused)) { play(); }
    }

    tabButtons.forEach(function (b, i) {
      on(b, "click", function () { selectTask(i, false); });
      on(b, "keydown", function (e) {
        var k = e.key, n = TASKS.length, to = -1;
        if (k === "ArrowRight" || k === "ArrowDown") { to = (i + 1) % n; }
        else if (k === "ArrowLeft" || k === "ArrowUp") { to = (i + n - 1) % n; }
        else if (k === "Home") { to = 0; }
        else if (k === "End") { to = n - 1; }
        if (to >= 0) { e.preventDefault(); selectTask(to, true); }
      });
    });

    on(playBtn, "click", function () {
      if (playing) { userPaused = true; pause(); } else { userPaused = false; play(); }
    });

    on(range, "input", function () {
      if (!scrubbing) {
        scrubbing = true;
        resumeAfterScrub = playing;
        pause();
        ensureLoaded();
      }
      var f = Number(range.value) / 1000;
      seekAll(Math.min(f, 0.999) * task().seconds);
      showProgress(f);
    });
    function endScrub() {
      if (!scrubbing) { return; }
      scrubbing = false;
      if (resumeAfterScrub) { play(); }
    }
    on(range, "change", endScrub);
    on(range, "pointerup", endScrub);
    on(range, "keyup", endScrub);
    on(range, "blur", endScrub);

    on(videos[0], "seeked", function () { if (!playing) { showProgress((videos[0].currentTime || 0) / task().seconds); } });

    on(document, "visibilitychange", function () {
      if (document.hidden) { if (playing) { pause(); } }
      else if (inView && !userPaused && !playing) { play(); }
    });

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          inView = en.isIntersecting && en.intersectionRatio >= 0.2;
          if (inView) { if (!userPaused && !playing && !document.hidden) { play(); } }
          else if (playing) { pause(); }
        });
      }, { threshold: [0, 0.2, 0.6] });
      observer.observe(root);
    } else {
      inView = true;
      userPaused = true;
    }

    setSources();
    drawTrack();
    showProgress(0);
    showPlayState();
    panels.setAttribute("aria-labelledby", tabButtons[0].id);

    return {
      destroy: function () {
        destroyed = true;
        if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
        if (observer) { observer.disconnect(); observer = null; }
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
        listeners = [];
        videos.forEach(function (v) {
          try { v.pause(); } catch (e) {   }
          v.removeAttribute("src");
          try { v.load(); } catch (e) {   }
        });
        while (root.firstChild) { root.removeChild(root.firstChild); }
        root.classList.remove("amd-ds");
      }
    };
  }

  window.AfterMathDiagrams = window.AfterMathDiagrams || {};
  window.AfterMathDiagrams.downstream = { mount: mount };
})();
