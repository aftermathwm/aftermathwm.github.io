(function () {
  "use strict";

  var C = window.AFTERMATH_CONTENT || {};
  var M = window.AFTERMATH_MEDIA || {};
  var SCENES = Array.isArray(window.AFTERMATH_SCENES) ? window.AFTERMATH_SCENES.filter(Boolean) : [];
  var root = document.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function el(tag, attrs, kids) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) { return; }
      if (k === "text") { node.textContent = v; }
      else if (k === "html") { node.innerHTML = v; }
      else { node.setAttribute(k, v === true ? "" : v); }
    });
    (kids || []).forEach(function (kid) { if (kid) { node.appendChild(kid); } });
    return node;
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function rich(s) { return esc(s).replace(/\*([^*\n]+)\*/g, "<em>$1</em>"); }

  function isText(v) { return typeof v === "string" && v.trim().length > 0; }

  function setParagraphs(node, text) {
    node.textContent = "";
    String(text).split(/\n\s*\n/).forEach(function (p) {
      if (p.trim()) { node.appendChild(el("p", { html: rich(p.trim()) })); }
    });
  }

  function pendingBox(title, text) {
    return el("div", { "class": "pending" }, [el("b", { text: title }), el("span", { text: text || "Coming soon" })]);
  }

  function cssVar(name) { return window.getComputedStyle(root).getPropertyValue(name).trim(); }

  var videoObserver = null;
  if ("IntersectionObserver" in window) {
    videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          loadVideo(v);
          if (v.dataset.autoplay === "1" && v.dataset.held !== "1" && !reduceMotion) { playQuietly(v); }
        } else if (!v.paused) {
          v.dataset.auto = "1";
          v.pause();
        }
      });
    }, { rootMargin: "240px 0px", threshold: 0.01 });
  }

  function loadVideo(v) {
    if (v.getAttribute("src") || !v.dataset.src) { return; }
    if (v.dataset.poster) { v.poster = v.dataset.poster; }
    var small = v.dataset.srcSmall;
    v.src = (small && window.innerWidth <= 720) ? small : v.dataset.src;
  }

  function playQuietly(v) {
    v.muted = true;
    var p = v.play();
    if (p && typeof p.catch === "function") { p.catch(function () {}); }
  }

  function watchVideo(v) {
    v.muted = true;
    if (reduceMotion) { v.controls = true; }
    if (videoObserver) { videoObserver.observe(v); }
    else { loadVideo(v); }
  }

  function unwatchVideo(v) {
    if (videoObserver) { videoObserver.unobserve(v); }
    v.pause();
    v.removeAttribute("src");
    v.load();
  }

  function holdable(v) {
    v.addEventListener("pause", function () {
      if (v.dataset.auto === "1") { v.dataset.auto = ""; } else { v.dataset.held = "1"; }
    });
    v.addEventListener("play", function () { v.dataset.held = ""; });
  }

  function videoFigure(label, base, tone) {
    var v = el("video", { controls: true, muted: true, loop: true, playsinline: true, preload: "none", "data-poster": base + ".jpg",
                          "data-src": base + ".mp4", "data-autoplay": "1", "aria-label": label });
    var fig = el("figure", {}, [el("figcaption", { "class": "panel-label" + (tone ? " " + tone : ""), text: label }), el("div", { "class": "frame" }, [v])]);
    v.addEventListener("error", function () { fig.hidden = true; });
    holdable(v);
    watchVideo(v);
    return fig;
  }

  function setupPlainVideos() {
    $$("video[data-plain]").forEach(function (v) {
      v.addEventListener("error", function () { var f = v.closest("figure"); if (f) { f.hidden = true; } });
      holdable(v);
      watchVideo(v);
    });
  }

  var SECTION_VIDEOS = (function () {
    var cf = "assets/diagrams/counterfactual/", ds = "assets/diagrams/downstream/", down = [];
    [["laptop", "Laptop closing"], ["handover", "Bottle handover"], ["box", "Box sliding"], ["cup", "Cup pick & place"], ["cloth", "Cloth wiping"]].forEach(function (t) {
      down.push([t[1] + " \u00b7 gesture", ds + t[0] + "-gesture", "second"]);
      down.push([t[1] + " \u00b7 predicted tracks", ds + t[0] + "-prediction", "accent"]);
      down.push([t[1] + " \u00b7 robot", ds + t[0] + "-robot", ""]);
    });
    return {
      counterfactual: [["Hand inputs", cf + "plush_inputs", "second"], ["Trajectory 1 \u00b7 predicted", cf + "plush_a0", "accent"], ["Trajectory 2 \u00b7 predicted", cf + "plush_a1", "accent"]],
      downstream: down
    };
  })();

  function fillHero() {
    var title = $("[data-title]"), subtitle = $("[data-subtitle]"), eyebrow = $("[data-eyebrow]");
    if (isText(C.title) && title) {
      var name = C.title.trim();
      if (name.indexOf("*") < 0) { name = name.replace(/^After(Math)$/, "After*$1*"); }
      title.innerHTML = rich(name);
    }
    if (isText(C.subtitle) && subtitle) { subtitle.textContent = C.subtitle.replace(/\*/g, ""); }
    if (isText(C.title) && eyebrow) { eyebrow.textContent = C.title.replace(/\*/g, ""); }
    var summary = $("[data-tldr]");
    if (summary && isText(C.tldr)) { summary.textContent = C.tldr; }
    var authors = $("[data-authors]");
    if (authors && Array.isArray(C.authors) && C.authors.length) {
      authors.textContent = "";
      C.authors.forEach(function (a) {
        if (!a || !isText(a.name)) { return; }
        var name = isText(a.href)
          ? el("a", { href: a.href, target: "_blank", rel: "noopener", text: a.name })
          : document.createTextNode(a.name);
        authors.appendChild(el("li", {}, [name, isText(a.mark) ? el("sup", { text: a.mark }) : null]));
      });
    }
    var aff = $("[data-affiliation]"), note = $("[data-equal-note]");
    if (aff && isText(C.affiliation)) { aff.textContent = C.affiliation; }
    if (note && isText(C.equal_note)) { note.textContent = C.equal_note; }

    var links = $("[data-links]");
    if (links && Array.isArray(C.links) && C.links.length) {
      links.textContent = "";
      var primaryUsed = false;
      C.links.forEach(function (l) {
        if (!l || !isText(l.label)) { return; }
        var isCite = /bibtex|cite/i.test(l.label);
        if (isText(l.href) || isCite) {
          var internal = !isText(l.href) || l.href.charAt(0) === "#";
          var a = el("a", { "class": "pill", href: isText(l.href) ? l.href : "#citation", text: l.label });
          if (!internal) {
            a.setAttribute("target", "_blank");
            a.setAttribute("rel", "noopener");
            if (!primaryUsed) { a.className = "pill primary"; primaryUsed = true; }
          }
          links.appendChild(a);
        } else {
          links.appendChild(el("span", { "class": "pill soon" }, [document.createTextNode(l.label + " "), el("small", { text: "soon" })]));
        }
      });
      if (!C.links.some(function (l) { return l && /bibtex|cite/i.test(l.label || ""); })) {
        links.appendChild(el("a", { "class": "pill", href: "#citation", text: "BibTeX" }));
      }
    }
  }

  function setupTeaser() {
    var t = M.teaser, v = $("[data-teaser-video]"), pend = $("[data-teaser-pending]");
    if (!v || !t || !isText(t.src)) { return; }
    if (isText(t.poster)) { v.poster = t.poster; }
    v.dataset.src = t.src;
    if (isText(t.small)) { v.dataset.srcSmall = t.small; }
    v.dataset.autoplay = "1";
    v.hidden = false;
    if (pend) { pend.hidden = true; }
    v.addEventListener("error", function () {
      v.hidden = true;
      if (pend) { pend.hidden = false; }
    });

    v.addEventListener("pause", function () {
      if (v.dataset.auto === "1") { v.dataset.auto = ""; } else { v.dataset.held = "1"; }
    });
    v.addEventListener("play", function () { v.dataset.held = ""; });
    watchVideo(v);
    v.controls = true;
  }

  function setupBackdrop() {
    var b = M.backdrop, v = $("[data-backdrop]");
    if (!v || !b) { return; }
    if (isText(b.poster)) { v.poster = b.poster; }
    if (!isText(b.src) || reduceMotion) { return; }
    v.dataset.src = b.src;
    v.dataset.autoplay = "1";
    v.muted = true;
    if (videoObserver) { videoObserver.observe(v); } else { loadVideo(v); playQuietly(v); }
  }

  function fillText() {
    var S = C.sections || {};
    $$("[data-heading]").forEach(function (h) {
      var s = S[h.dataset.heading];
      if (s && isText(s.heading)) { h.innerHTML = rich(s.heading); }
    });
    $$("[data-body]").forEach(function (b) {
      var s = S[b.dataset.body];
      if (s && isText(s.body)) { setParagraphs(b, s.body); b.hidden = false; }
    });

    var steps = $("[data-steps]"), method = S.method || {};
    if (steps && Array.isArray(method.steps) && method.steps.length) {
      steps.textContent = "";
      method.steps.forEach(function (st) {
        if (!st || !isText(st.title)) { return; }
        steps.appendChild(el("li", {}, [el("h3", { text: st.title }), isText(st.body) ? el("p", { html: rich(st.body) }) : null]));
      });
    }

    var limits = $("[data-limits]"), limitsPending = $("[data-limits-pending]"), lim = S.limitations || {};
    if (limits && Array.isArray(lim.items) && lim.items.length) {
      limits.textContent = "";
      lim.items.forEach(function (it) {
        if (!it || (!isText(it.title) && !isText(it.body))) { return; }
        limits.appendChild(el("li", {}, [el("h3", { text: it.title || "" }), el("p", { html: rich(it.body || "") })]));
      });
      limits.hidden = false;
      if (limitsPending) { limitsPending.hidden = true; }
    } else if (limitsPending && isText(lim.body)) {
      limitsPending.hidden = true;
    }

    var bib = $("[data-bibtex]");
    if (bib && isText(C.bibtex)) { bib.textContent = C.bibtex.replace(/^\s*\n/, "").replace(/\s+$/, ""); }
  }

  function fillFigures() {
    var F = C.figures || {};
    $$("[data-figure]").forEach(function (fig) {
      var clips = SECTION_VIDEOS[fig.dataset.figure];
      if (clips) {
        var slot = $(".pending", fig);
        var box = el("div", { "class": "plate videos" }, clips.map(function (c) { return videoFigure(c[0], c[1], c[2]); }));
        if (slot) { fig.replaceChild(box, slot); } else { fig.insertBefore(box, fig.firstChild); }
        fig.hidden = false;
        return;
      }
      var f = F[fig.dataset.figure];
      if (!f || !isText(f.src)) { return; }
      var pend = $(".pending", fig), cap = $("figcaption", fig);
      var label = pend ? pend.firstElementChild.textContent : fig.dataset.figure;
      var img = el("img", { src: f.src, alt: isText(f.alt) ? f.alt : (isText(f.caption) ? f.caption : label), loading: "lazy", decoding: "async",
                            width: f.width > 0 ? String(f.width) : null, height: f.height > 0 ? String(f.height) : null });
      var plate = el("div", { "class": "plate" }, [img]);
      img.addEventListener("error", function () {
        if (plate.parentNode) { plate.parentNode.replaceChild(pendingBox(label, "Coming soon"), plate); }
      });
      if (pend) { fig.replaceChild(plate, pend); } else { fig.insertBefore(plate, fig.firstChild); }
      if (cap && isText(f.caption)) { cap.innerHTML = rich(f.caption); cap.hidden = false; }
      fig.hidden = false;
    });
  }

  function fillNumbers() {
    var N = (C.sections || {}).numbers || {};
    var hi = $("[data-highlights]");
    if (hi && Array.isArray(N.highlights) && N.highlights.length) {
      hi.textContent = "";
      N.highlights.forEach(function (h) {
        if (!h || !isText(String(h.value === undefined ? "" : h.value))) { return; }
        hi.appendChild(el("li", {}, [el("b", { text: String(h.value) }), el("span", { text: h.label || "" })]));
      });
      hi.hidden = hi.children.length === 0;
    }
    function usable(T) { return T && Array.isArray(T.columns) && Array.isArray(T.rows) && T.rows.length; }
    function marks(list) {
      var set = {};
      (Array.isArray(list) ? list : []).forEach(function (rc) { if (Array.isArray(rc)) { set[rc[0] + ":" + rc[1]] = true; } });
      return set;
    }
    function card(T) {
      var best = marks(T.bold), second = marks(T.underline), rules = Array.isArray(T.rule_after) ? T.rule_after : [];
      var marked = Object.keys(best).length + Object.keys(second).length > 0;
      var head = el("tr", {}, T.columns.map(function (c) { return el("th", { scope: "col", text: c === null || c === undefined ? "" : String(c) }); }));
      var body = T.rows.map(function (row, r) {
        var cells = (Array.isArray(row) ? row : []).map(function (c, i) {
          var cell = el(i === 0 ? "th" : "td", { scope: i === 0 ? "row" : null, text: String(c === null || c === undefined ? "" : c) });
          if (best[r + ":" + i]) { cell.className = "best"; } else if (second[r + ":" + i]) { cell.className = "second"; }
          return cell;
        });
        var tr = el("tr", {}, cells), cls = [];
        if (cells.length && /aftermath|\bours\b/i.test(cells[0].textContent)) { cls.push("ours"); }
        if (rules.indexOf(r) >= 0) { cls.push("rule-after"); }
        if (cls.length) { tr.className = cls.join(" "); }
        return tr;
      });
      var table = el("table", { "class": marked ? "metric has-marks" : "metric" }, [el("thead", {}, [head]), el("tbody", {}, body)]);
      return el("div", { "class": "table-card" }, [
        isText(T.caption) ? el("p", { "class": "table-caption", html: rich(T.caption) }) : null,
        el("div", { "class": "table-scroll", tabindex: "0", role: "group", "aria-label": isText(T.caption) ? T.caption : "Results table" }, [table]),
        isText(T.note) ? el("p", { "class": "table-note", html: rich(T.note) }) : null
      ]);
    }

    var all = (Array.isArray(N.tables) ? N.tables : []).filter(usable);
    if (!all.length && usable(N.table)) { all = [N.table]; }
    var main = usable(N.table) ? N.table : all[0];
    $$("[data-table]").forEach(function (slot) {
      var list = slot.dataset.table === "all" ? all : (main ? [main] : []);
      if (!list.length) { return; }
      slot.textContent = "";
      list.forEach(function (T) { slot.appendChild(card(T)); });
    });
  }

  function setupGallery() {
    var tabs = $$("[data-gallery-tabs] [role=tab]"), panel = $("[data-gallery]");
    if (!tabs.length || !panel) { return; }
    var items = (Array.isArray(M.gallery) ? M.gallery : []).filter(function (it) { return it && (isText(it.src) || isText(it.dataset)); });
    var by = {};
    tabs.forEach(function (t) { by[t.dataset.group] = []; });
    items.forEach(function (it) { if (by[it.group]) { by[it.group].push(it); } });

    function render(group) {
      $$("video", panel).forEach(unwatchVideo);
      panel.textContent = "";
      var list = by[group] || [];
      if (!list.length) { panel.appendChild(pendingBox("Result clips", "Coming soon")); return; }
      list.forEach(function (it) {
        var name = isText(it.split) ? it.split : "Clip";
        var cap = isText(it.label) ? el("figcaption", { text: it.label }) : null;
        if (!isText(it.src)) {
          panel.appendChild(el("figure", { "class": "clip" }, [el("div", { "class": "frame" }, [pendingBox(name, "Clip coming soon")]), cap]));
          return;
        }
        var v = el("video", { muted: true, loop: true, playsinline: true, preload: "none", "data-src": it.src, "data-autoplay": "1",
                              "data-poster": isText(it.poster) ? it.poster : null, "aria-label": name + ": 3D point cloud with predicted tracks" });
        var frame = el("div", { "class": "frame" }, [v]);
        panel.appendChild(el("figure", { "class": "clip" }, [frame, cap]));
        watchVideo(v);
      });
    }

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      panel.setAttribute("aria-labelledby", tab.id);
      if (focus) { tab.focus(); }
      render(tab.dataset.group);
    }

    tabs.forEach(function (t, i) {
      var n = by[t.dataset.group].length;
      if (n) { t.appendChild(el("small", { text: String(n) })); }
      t.addEventListener("click", function () { select(t, false); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : (e.key === "ArrowLeft" ? -1 : 0);
        if (!d) { return; }
        e.preventDefault();
        select(tabs[(i + d + tabs.length) % tabs.length], true);
      });
    });
    var first = tabs.filter(function (t) { return by[t.dataset.group].length; })[0] || tabs[0];
    select(first, false);
  }

  function setupCompare() {
    var box = $("[data-compare]"), fallback = $("[data-compare-fallback]");
    if (!box) { return; }
    var list = (Array.isArray(M.compare) ? M.compare : []).filter(function (c) {
      return c && Array.isArray(c.panels) && c.panels.some(function (p) { return p && isText(p.src); });
    });
    if (!list.length) { return; }
    box.hidden = false;
    if (fallback) { fallback.hidden = true; }

    var panels = $("[data-compare-panels]", box), picker = $("[data-compare-picker]", box), playBtn = $("[data-compare-play]", box);
    var videos = [], playing = !reduceMotion, inView = false, loaded = false;
    var scrub = $("[data-compare-scrub]", box), scrubbing = false;
    function setScrub(frac) {
      if (!scrub) { return; }
      var v = Math.max(0, Math.min(1000, Math.round(frac * 1000)));
      scrub.value = String(v);
      scrub.style.setProperty("--p", (v / 10) + "%");
    }

    function each(fn) { videos.forEach(fn); }
    function apply() {
      each(function (v) { if (playing && inView) { playQuietly(v); } else { v.pause(); } });
      if (playBtn) { playBtn.textContent = playing ? "Pause" : "Play"; playBtn.setAttribute("aria-pressed", playing ? "true" : "false"); }
    }
    function loadAll() { loaded = true; each(loadVideo); }

    function show(i) {
      each(function (v) { v.pause(); v.removeAttribute("src"); v.load(); });
      videos = [];
      panels.textContent = "";
      list[i].panels.forEach(function (p) {
        if (!p || !isText(p.src)) { return; }
        var label = isText(p.label) ? p.label : "";
        var v = el("video", { muted: true, loop: true, playsinline: true, preload: "auto", "data-src": p.src, "aria-label": label || "Clip",
                              "data-poster": isText(p.poster) ? p.poster : null });
        v.muted = true;
        videos.push(v);
        panels.appendChild(el("figure", { "class": /aftermath|\bours\b/i.test(label) ? "ours" : "" },
          [label ? el("figcaption", { "class": "panel-label", text: label }) : null, el("div", { "class": "frame" }, [v])]));
      });

      setScrub(0);
      if (videos.length) {
        var clock = videos[0];
        clock.addEventListener("timeupdate", function () {
          if (clock !== videos[0]) { return; }
          var t = clock.currentTime, d = clock.duration || 0;
          if (d && !scrubbing) { setScrub(t / d); }
          videos.slice(1).forEach(function (v) {
            var dt = Math.abs(v.currentTime - t);
            if (dt > 0.12 && (!d || dt < d - 0.12) && v.readyState >= 2) { v.currentTime = t; }
          });
        });
      }
      if (picker) { $$("button", picker).forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); }); }
      if (loaded) { loadAll(); }
      apply();
    }

    if (picker && list.length > 1) {
      list.forEach(function (c, i) {
        var b = el("button", { "class": "chip", type: "button", id: "compare-clip-" + i, "aria-pressed": "false" },
          [document.createTextNode(isText(c.label) ? c.label : "Clip " + (i + 1)), isText(c.split) ? el("small", { text: c.split }) : null]);
        b.addEventListener("click", function () { show(i); });
        picker.appendChild(b);
      });
      picker.hidden = false;
    }
    if (playBtn) { playBtn.addEventListener("click", function () { playing = !playing; apply(); }); }
    if (scrub) {
      scrub.addEventListener("input", function () {
        scrubbing = true;
        if (!loaded) { loadAll(); }
        var frac = Number(scrub.value) / 1000;
        scrub.style.setProperty("--p", (frac * 100) + "%");
        each(function (v) { var d = v.duration || 0; if (d && v.readyState >= 1) { v.currentTime = Math.min(frac * d, Math.max(d - 0.04, 0)); } });
      });
      var release = function () { scrubbing = false; };
      scrub.addEventListener("change", release);
      scrub.addEventListener("pointerup", release);
      scrub.addEventListener("blur", release);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        if (inView && !loaded) { loadAll(); }
        apply();
      }, { rootMargin: "200px 0px", threshold: 0.01 }).observe(box);
    } else { inView = true; loaded = true; }
    show(0);
  }

  function setupViewer() {
    var stage = $("[data-viewer-stage]"), mount = $("[data-viewer]"), pend = $("[data-viewer-pending]"), pendText = $("[data-viewer-pending-text]");
    var picker = $("[data-scene-picker]"), hint = $("[data-viewer-hint]");
    var V = window.AfterMathViewer;
    if (!stage || !mount || !V || typeof V.mount !== "function" || !SCENES.length) { return; }

    var handle = null, current = 0, inView = false, started = false, ticket = 0;

    function options() {
      return {
        autoplay: inView && !reduceMotion,
        reducedMotion: reduceMotion,
        colors: { accent: cssVar("--accent"), action: cssVar("--second"), ink: cssVar("--ink"), ground: cssVar("--stage"),
                  ramp: [cssVar("--ramp-a"), cssVar("--ramp-b"), cssVar("--ramp-c")] }
      };
    }
    function drop() {
      if (handle && typeof handle.destroy === "function") { try { handle.destroy(); } catch (e) {   } }
      handle = null;
      mount.textContent = "";
    }
    function fail() {
      drop();
      if (pendText) { pendText.textContent = "This scene could not be loaded."; }
      if (pend) { pend.hidden = false; }
      if (hint) { hint.hidden = true; }
    }
    function ready(h, mine) {
      if (mine !== ticket) { if (h && typeof h.destroy === "function") { h.destroy(); } return; }
      handle = h || null;
      if (pend) { pend.hidden = true; }
      if (hint) { hint.hidden = false; }
      if (handle && typeof handle.setPlaying === "function") { handle.setPlaying(inView && !reduceMotion); }
    }
    function show(i) {
      current = i;
      started = true;
      var mine = ++ticket;
      drop();
      if (picker) { $$("button", picker).forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); }); }
      try {
        var h = V.mount(mount, SCENES[i], options());
        if (h && typeof h.then === "function") { h.then(function (hh) { ready(hh, mine); }, function () { if (mine === ticket) { fail(); } }); }
        else { ready(h, mine); }
      } catch (err) { fail(); }
    }

    if (picker && SCENES.length > 1) {
      SCENES.forEach(function (s, i) {
        var b = el("button", { "class": "chip", type: "button", id: "scene-" + i, "aria-pressed": i === 0 ? "true" : "false" },
          [document.createTextNode(isText(s.label) ? s.label : "Scene " + (i + 1)),
           isText(s.split) && !(isText(s.label) && s.label.indexOf(s.split) === 0) ? el("small", { text: s.split }) : null]);
        b.addEventListener("click", function () { show(i); });
        picker.appendChild(b);
      });
      picker.hidden = false;
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        if (inView && !started) { show(current); }
        else if (handle && typeof handle.setPlaying === "function") { handle.setPlaying(inView && !reduceMotion); }
      }, { rootMargin: "300px 0px", threshold: 0.01 }).observe(stage);
    } else { inView = true; show(0); }

  }

  function setupCopy() {
    var btn = $("[data-copy]"), pre = $("[data-bibtex]"), status = $("[data-copy-status]");
    if (!btn || !pre) { return; }
    var timer = null;
    function say(msg, label) {
      if (status) { status.textContent = msg; }
      btn.textContent = label;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { btn.textContent = "Copy"; if (status) { status.textContent = ""; } }, 4000);
    }
    function selectIt() {
      var range = document.createRange();
      range.selectNodeContents(pre);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      say("The entry is selected. Press Ctrl+C or Cmd+C to copy it.", "Selected");
    }
    btn.addEventListener("click", function () {
      var text = pre.textContent;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text).then(function () { say("Copied to the clipboard.", "Copied"); }, selectIt);
      } else { selectIt(); }
    });
  }

  function setupNav() {
    var header = $("[data-header]"), nav = $("#site-nav"), toggle = $("#menu-toggle");
    if (header) {
      var onScroll = function () { header.classList.toggle("scrolled", window.scrollY > 8); };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    if (nav && toggle) {
      var close = function () { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); };
      toggle.addEventListener("click", function () {
        var open = !nav.classList.contains("open");
        nav.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      nav.addEventListener("click", function (e) { if (e.target.closest("a")) { close(); } });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(); } });
      document.addEventListener("click", function (e) { if (!e.target.closest("#site-nav") && !e.target.closest("#menu-toggle")) { close(); } });
    }
    if (nav && "IntersectionObserver" in window) {
      var links = {};
      $$("a[href^='#']", nav).forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) { return; }
          Object.keys(links).forEach(function (id) {
            if (id === entry.target.id) { links[id].setAttribute("aria-current", "true"); } else { links[id].removeAttribute("aria-current"); }
          });
        });
      }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });
      Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) { spy.observe(s); } });
    }
  }

  function start() {
    fillHero();
    fillText();
    fillFigures();
    fillNumbers();
    setupTeaser();
    setupPlainVideos();
    setupBackdrop();
    setupGallery();
    setupCompare();
    setupViewer();
    setupCopy();
    setupNav();
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
