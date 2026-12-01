(function () {
  "use strict";

  var NS = window.AfterMathDiagrams = window.AfterMathDiagrams || {};

  var GROUPS = [
    { id: "human", title: "Human", noun: "human", items: [
      { key: "SSv2", name: "SSv2", clips: 10293, emb: "", media: "SSv2", c: 1 },
      { key: "GigaHands", name: "GigaHands", clips: 3381, emb: "", media: "GigaHands", c: 2 },
      { key: "Action100M", name: "Action100M", clips: 3063, emb: "", media: null, c: 3 },
      { key: "OakInk1", name: "OakInk", clips: 1343, emb: "", media: "OakInk", c: 4 }
    ] },
    { id: "robot", title: "Robot", noun: "robot", items: [
      { key: "RoboMIND", name: "RoboMIND", clips: 18626, emb: "UR5e", media: "RoboMIND", c: 5 },
      { key: "Bridge", name: "BridgeData V2", clips: 6781, emb: "WidowX 250s", media: "BridgeData V2", c: 6 },
      { key: "DROID", name: "DROID", clips: 6727, emb: "Franka Panda", media: "DROID", c: 7 },
      { key: "ABC", name: "ABC", clips: 2706, emb: "Bimanual YAM", media: "ABC", c: 8 },
      { key: "T-Rex", name: "T-Rex", clips: 1452, emb: "Bimanual Vega-1", media: "T-Rex", c: 9 }
    ] }
  ];
  var POOL_TOTAL = 54372;

  var EFF = {
    window: 5,
    series: [
      { id: "ours", name: "AfterMath (Human-only)", legend: "AfterMath (Human-only)",
        dqs: [0.195369, 0.399184, 0.403422, 0.45329, 0.447471, 0.460948, 0.401465, 0.539065, 0.511584, 0.48491, 0.483648, 0.488364, 0.480771,
              0.504154, 0.486126, 0.504722, 0.472197, 0.482354, 0.479972, 0.512637, 0.500111, 0.495214, 0.491146, 0.470756, 0.472317],
        ade: [0.104175, 0.098194, 0.090407, 0.100667, 0.102172, 0.091628, 0.095539, 0.08758, 0.091922, 0.086327, 0.085873, 0.088699, 0.085266,
              0.090004, 0.086802, 0.085925, 0.087073, 0.087823, 0.086045, 0.079807, 0.081229, 0.081971, 0.079841, 0.082751, 0.081067] },
      { id: "pw", name: "PointWorld", legend: "PointWorld",
        dqs: [0, 0.003741, 0.113641, 0.111308, 0.201063, 0.263265, 0.234087, 0.298803, 0.303193, 0.294126, 0.332785, 0.327333, 0.301853,
              0.357059, 0.382869, 0.346007, 0.341512, 0.303288, 0.307709, 0.381841, 0.398101, 0.362998, 0.374065, 0.271979, 0.334055],
        ade: [0.09811, 0.098735, 0.102375, 0.098367, 0.094958, 0.095004, 0.094385, 0.093664, 0.093016, 0.093265, 0.090032, 0.088212, 0.088624,
              0.086771, 0.08415, 0.087703, 0.087556, 0.087406, 0.086357, 0.08474, 0.08637, 0.085057, 0.083365, 0.086784, 0.086184] },
      { id: "uni", name: "UniTAS", legend: "UniTAS",
        dqs: [0.32787, 0.299579, 0.278517, 0.255564, 0.247562, 0.238232, 0.238274, 0.242921, 0.225603, 0.232177, 0.24328, 0.217421, 0.224507,
              0.191763, 0.214057, 0.179463, 0.167883, 0.134157, 0.208348, 0.208221, 0.187843, 0.123205, 0.149305, 0.171181, 0.199828],
        ade: [0.135371, 0.116602, 0.109064, 0.108213, 0.107225, 0.106862, 0.105227, 0.103984, 0.106312, 0.100446, 0.098123, 0.10969, 0.097629,
              0.103928, 0.098409, 0.103393, 0.100348, 0.098486, 0.098822, 0.100299, 0.098319, 0.100292, 0.099872, 0.099322, 0.100231] }
    ],

    stationaryAde: 0.094832
  };
  var PANELS = [
    { key: "dqs", title: "Dynamics (DQS)", better: "higher is better", y0: 0, y1: 0.6, ticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6], digits: 3, tickDigits: 1 },
    { key: "ade", title: "Object ADE", better: "lower is better", y0: 0.076, y1: 0.14, ticks: [0.08, 0.09, 0.1, 0.11, 0.12, 0.13, 0.14], digits: 4, tickDigits: 2 }
  ];
  var X_TICKS = [1, 5, 10, 15, 20, 25];
  var N_EPOCH = 25;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function f2(v) { return (Math.round(v * 100) / 100).toString(); }
  function fmtInt(n) {
    var s = String(Math.round(n)), out = "";
    while (s.length > 3) { out = "," + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  }
  function pct(part, whole) { return (Math.round(part / whole * 1000) / 10).toFixed(1) + "%"; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  var uidN = 0;
  function uid(prefix) { uidN += 1; return prefix + "-" + uidN; }
  function each(list, fn) { for (var i = 0; i < list.length; i++) { fn(list[i], i); } }
  function all(el, sel) { return Array.prototype.slice.call(el.querySelectorAll(sel)); }
  function on(el, type, fn, store) { el.addEventListener(type, fn); store.push([el, type, fn]); }
  function raf(fn) { return (window.requestAnimationFrame || function (f) { return window.setTimeout(function () { f(Date.now()); }, 16); })(fn); }
  function caf(id) { (window.cancelAnimationFrame || window.clearTimeout)(id); }

  function makeRunner(duration, draw, done) {
    var t = 0, last = 0, id = 0, state = "idle";
    function frame(now) {
      if (state !== "running") { return; }
      if (!last) { last = now; }
      t += Math.min(now - last, 100);
      last = now;
      var p = Math.min(1, t / duration);
      draw(p);
      if (p < 1) { id = raf(frame); } else { state = "idle"; if (done) { done(); } }
    }
    return {
      start: function () { caf(id); t = 0; last = 0; state = "running"; draw(0); id = raf(frame); },
      pause: function () { if (state === "running") { caf(id); state = "paused"; } },
      resume: function () { if (state === "paused") { last = 0; state = "running"; id = raf(frame); } },
      finish: function () { caf(id); state = "idle"; t = duration; draw(1); },
      stop: function () { caf(id); state = "idle"; },
      busy: function () { return state !== "idle"; }
    };
  }

  function watchView(el, enter, leave) {
    if (!("IntersectionObserver" in window)) { enter(); return { disconnect: function () {} }; }
    var io = new window.IntersectionObserver(function (entries) {
      each(entries, function (e) {
        var tall = e.intersectionRect && window.innerHeight ? e.intersectionRect.height >= 0.4 * window.innerHeight : false;
        if (e.isIntersecting && (e.intersectionRatio >= 0.3 || tall)) { enter(); } else if (!e.isIntersecting) { leave(); }
      });
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.5] });
    io.observe(el);
    return io;
  }

  function trailing(y, w) {
    var out = [];
    for (var i = 0; i < y.length; i++) {
      var a = Math.max(0, i - w + 1), s = 0;
      for (var j = a; j <= i; j++) { s += y[j]; }
      out.push(s / (i - a + 1));
    }
    return out;
  }
  function trailingSd(y, w) {
    var out = [];
    for (var i = 0; i < y.length; i++) {
      var a = Math.max(0, i - w + 1), n = i - a + 1, m = 0, v = 0, j;
      for (j = a; j <= i; j++) { m += y[j]; }
      m /= n;
      for (j = a; j <= i; j++) { v += (y[j] - m) * (y[j] - m); }
      out.push(Math.sqrt(v / n));
    }
    return out;
  }

  function pchip(x, y) {
    var n = x.length, h = [], d = [], m = [], i;
    for (i = 0; i < n - 1; i++) { h.push(x[i + 1] - x[i]); d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i])); }
    for (i = 0; i < n; i++) { m.push(0); }
    for (i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] > 0) {
        var w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    return function (xf) {
      var k = 0;
      while (k < n - 2 && xf > x[k + 1]) { k += 1; }
      var t = (xf - x[k]) / h[k], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y[k] + (t3 - 2 * t2 + t) * h[k] * m[k] + (-2 * t3 + 3 * t2) * y[k + 1] + (t3 - t2) * h[k] * m[k + 1];
    };
  }
  var effCache = null;

  function efficiencySeries() {
    if (effCache) { return effCache; }
    var epochs = [], i;
    for (i = 1; i <= N_EPOCH; i++) { epochs.push(i); }
    var series = [];
    each(EFF.series, function (s) {
      series.push({ id: s.id, name: s.name, legend: s.legend,
                    dqs: { mean: trailing(s.dqs, EFF.window), sd: trailingSd(s.dqs, EFF.window) },
                    ade: { mean: trailing(s.ade, EFF.window), sd: trailingSd(s.ade, EFF.window) } });
    });

    var ours = series[0].dqs.mean, pw = series[1].dqs.mean, peak = -1, pwEpoch = 0, first = 0;
    for (i = 0; i < pw.length; i++) { if (pw[i] > peak) { peak = pw[i]; pwEpoch = i + 1; } }
    for (i = 0; i < ours.length; i++) { if (ours[i] > peak) { first = i + 1; break; } }
    effCache = { epochs: epochs, series: series, stationaryAde: EFF.stationaryAde,
                 note: { peak: peak, pwEpoch: pwEpoch, first: first, ratio: first ? pwEpoch / first : 0 } };
    return effCache;
  }

  var VW = 520, VH = 330, ML = 46, MR = 96, MT = 14, MB = 40;
  var PW_ = VW - ML - MR, PH_ = VH - MT - MB;
  function xOf(e) { return ML + e / (N_EPOCH + 1) * PW_; }
  function yOf(panel, v) { return MT + (1 - (v - panel.y0) / (panel.y1 - panel.y0)) * PH_; }

  function curvePaths(panel, s) {
    var E = efficiencySeries().epochs, d = s[panel.key];
    var fm = pchip(E, d.mean), fs = pchip(E, d.sd), up = [], lo = [], line = [], steps = (N_EPOCH - 1) * 8, i;
    for (i = 0; i <= steps; i++) {
      var e = 1 + i / 8, mv = fm(e), sv = fs(e), X = f2(xOf(e));
      line.push((i ? "L" : "M") + X + " " + f2(yOf(panel, mv)));
      up.push((i ? "L" : "M") + X + " " + f2(yOf(panel, mv + sv)));
      lo.push("L" + X + " " + f2(yOf(panel, mv - sv)));
    }
    return { line: line.join(""), band: up.join("") + lo.reverse().join("") + "Z" };
  }

  function endLabels(panel, data) {
    var items = [];
    each(data.series, function (s) { items.push({ id: s.id, text: s.name, y: yOf(panel, s[panel.key].mean[N_EPOCH - 1]) }); });
    if (panel.key === "ade") { items.push({ id: "stat", text: "Stationary", y: yOf(panel, data.stationaryAde) }); }
    items.sort(function (a, b) { return a.y - b.y; });
    var gap = 15, i, k, over;
    for (k = 0; k < 8; k++) {
      for (i = 1; i < items.length; i++) {
        if (items[i].y - items[i - 1].y < gap) {
          over = (gap - (items[i].y - items[i - 1].y)) / 2;
          items[i - 1].y -= over; items[i].y += over;
        }
      }
    }
    return items;
  }

  function panelSvg(panel, data, ids) {
    var s = [], i, x1 = ML, x2 = ML + PW_, yb = MT + PH_;
    s.push('<svg class="amd-chart-svg" viewBox="0 0 ' + VW + " " + VH + '" role="img" aria-labelledby="' + ids.title + '" focusable="false">');
    s.push('<defs><clipPath id="' + ids.clip + '"><rect class="amd-chart-reveal" x="0" y="0" width="' + VW + '" height="' + VH + '"/></clipPath></defs>');
    for (i = 0; i < panel.ticks.length; i++) {
      var ty = f2(yOf(panel, panel.ticks[i]));
      s.push('<line class="amd-chart-grid" x1="' + x1 + '" x2="' + x2 + '" y1="' + ty + '" y2="' + ty + '"/>');
      s.push('<text class="amd-chart-tick" x="' + (x1 - 8) + '" y="' + ty + '" dy="0.32em" text-anchor="end">' + panel.ticks[i].toFixed(panel.tickDigits) + "</text>");
    }
    for (i = 0; i < X_TICKS.length; i++) {
      var tx = f2(xOf(X_TICKS[i]));
      s.push('<line class="amd-chart-grid amd-chart-grid-x" x1="' + tx + '" x2="' + tx + '" y1="' + MT + '" y2="' + yb + '"/>');
      s.push('<text class="amd-chart-tick" x="' + tx + '" y="' + (yb + 17) + '" text-anchor="middle">' + X_TICKS[i] + "</text>");
    }
    s.push('<line class="amd-chart-axis" x1="' + x1 + '" x2="' + x2 + '" y1="' + yb + '" y2="' + yb + '"/>');
    s.push('<text class="amd-chart-axis-title" x="' + f2((x1 + x2) / 2) + '" y="' + (VH - 5) + '" text-anchor="middle">Training epoch</text>');
    if (panel.key === "ade") {
      var sy = f2(yOf(panel, data.stationaryAde));
      s.push('<line class="amd-chart-ref" x1="' + x1 + '" x2="' + f2(xOf(N_EPOCH)) + '" y1="' + sy + '" y2="' + sy + '"/>');
    }
    s.push('<g clip-path="url(#' + ids.clip + ')">');
    var order = [2, 1, 0];
    for (i = 0; i < order.length; i++) {
      var sr = data.series[order[i]], cp = curvePaths(panel, sr);
      s.push('<path class="amd-chart-band amd-chart-s-' + sr.id + '" d="' + cp.band + '"/>');
    }
    for (i = 0; i < order.length; i++) {
      var sl = data.series[order[i]];
      s.push('<path class="amd-chart-line amd-chart-s-' + sl.id + '" d="' + curvePaths(panel, sl).line + '"/>');
    }
    s.push("</g>");

    s.push('<g class="amd-chart-ends">');
    var labels = endLabels(panel, data), xe = xOf(N_EPOCH);
    for (i = 0; i < labels.length; i++) {
      var L = labels[i];
      if (L.id !== "stat") {
        var sv = null;
        each(data.series, function (q) { if (q.id === L.id) { sv = q; } });
        s.push('<circle class="amd-chart-enddot amd-chart-s-' + L.id + '" cx="' + f2(xe) + '" cy="' + f2(yOf(panel, sv[panel.key].mean[N_EPOCH - 1])) + '" r="3.5"/>');
      }
      s.push('<text class="amd-chart-endlabel" x="' + f2(xe + 10) + '" y="' + f2(L.y) + '" dy="0.32em">' + esc(L.text) + "</text>");
    }
    s.push("</g>");
    if (panel.key === "dqs" && data.note.first) {
      var n = data.note, ay = yOf(panel, n.peak), xa = xOf(n.pwEpoch) - 5, xb = xOf(n.first) + 4;
      s.push('<g class="amd-chart-note-g">');
      s.push('<line class="amd-chart-arrow" x1="' + f2(xa) + '" x2="' + f2(xb + 7) + '" y1="' + f2(ay) + '" y2="' + f2(ay) + '"/>');
      s.push('<path class="amd-chart-arrowhead" d="M' + f2(xb) + " " + f2(ay) + "L" + f2(xb + 9) + " " + f2(ay - 4.2) + "L" + f2(xb + 9) + " " + f2(ay + 4.2) + 'Z"/>');
      s.push('<text class="amd-chart-note-text" x="' + f2((xa + xb) / 2) + '" y="' + f2(ay - 10) + '" text-anchor="middle">' + n.ratio.toFixed(1) + "× fewer epochs</text>");
      s.push("</g>");
    }

    s.push('<g class="amd-chart-hover" visibility="hidden">');
    s.push('<line class="amd-chart-cross" x1="0" x2="0" y1="' + MT + '" y2="' + yb + '"/>');
    for (i = 0; i < data.series.length; i++) {
      s.push('<circle class="amd-chart-mark amd-chart-s-' + data.series[i].id + '" data-series="' + i + '" cx="0" cy="0" r="4.5"/>');
    }
    s.push("</g>");
    s.push('<rect class="amd-chart-hit" x="' + (ML - 6) + '" y="0" width="' + (PW_ + 12) + '" height="' + (yb + 4) + '"/>');
    s.push("</svg>");
    return s.join("");
  }

  function legendSample(id) {
    return '<svg class="amd-chart-sample" viewBox="0 0 30 10" width="30" height="10" aria-hidden="true" focusable="false"><line class="amd-chart-sample-line amd-chart-s-' + id + '" x1="1" x2="29" y1="5" y2="5"/></svg>';
  }

  function effTable(data) {
    var h = [], i, k, S = data.series;
    h.push('<table class="amd-chart-table"><caption>Trailing 5-epoch means. Stationary object ADE: ' + data.stationaryAde.toFixed(4) + ".</caption>");
    h.push('<thead><tr><th scope="col" rowspan="2">Epoch</th><th scope="colgroup" colspan="3">Dynamics (DQS), higher is better</th><th scope="colgroup" colspan="3">Object ADE, lower is better</th></tr><tr>');
    for (k = 0; k < 2; k++) { for (i = 0; i < S.length; i++) { h.push('<th scope="col">' + esc(S[i].name) + "</th>"); } }
    h.push("</tr></thead><tbody>");
    for (var e = 0; e < N_EPOCH; e++) {
      h.push('<tr><th scope="row">' + (e + 1) + "</th>");
      for (i = 0; i < S.length; i++) { h.push("<td>" + S[i].dqs.mean[e].toFixed(3) + "</td>"); }
      for (i = 0; i < S.length; i++) { h.push("<td>" + S[i].ade.mean[e].toFixed(4) + "</td>"); }
      h.push("</tr>");
    }
    h.push("</tbody></table>");
    return h.join("");
  }

  function mountEfficiency(element, ctx) {
    ctx = ctx || {};
    var data = efficiencySeries(), listeners = [], n = data.note;
    var root = document.createElement("div");
    root.className = "amd-chart-root amd-chart-eff";
    var html = [], ids = [];
    html.push('<div class="amd-chart-bar"><ul class="amd-chart-legend" aria-label="Series">');
    each(data.series, function (s) { html.push("<li>" + legendSample(s.id) + "<span>" + esc(s.legend) + "</span></li>"); });
    html.push("<li>" + legendSample("stat") + "<span>Stationary (object ADE)</span></li>");
    html.push('<li><span class="amd-chart-bandkey" aria-hidden="true"></span><span>Band: ±1 s.d.</span></li></ul>');
    html.push('<div class="amd-chart-tools"><button type="button" class="amd-chart-btn" data-act="replay">Replay</button>' +
              '<button type="button" class="amd-chart-btn" data-act="table" aria-pressed="false">View as table</button></div></div>');
    html.push('<div class="amd-chart-panels">');
    each(PANELS, function (p, i) {
      ids.push({ title: uid("amd-chart-t"), clip: uid("amd-chart-clip") });
      html.push('<div class="amd-chart-panel"><h3 class="amd-chart-title" id="' + ids[i].title + '">' + p.title + ' <span>' + p.better + "</span></h3>" +
                '<div class="amd-chart-plot" tabindex="0" role="group" aria-label="' + p.title + " by training epoch. Arrow keys read values." + '" data-panel="' + i + '">' +
                panelSvg(p, data, ids[i]) + '<div class="amd-chart-tip" role="status" aria-live="polite" hidden></div></div></div>');
    });
    html.push("</div>");
    html.push('<div class="amd-chart-tablewrap" hidden>' + effTable(data) + "</div>");
    html.push('<p class="amd-chart-note">OOD Human. Trailing 5-epoch mean, band ±1 s.d. ' +
              (n.first ? n.ratio.toFixed(1) + "×: PointWorld’s DQS peaks at epoch " + n.pwEpoch + ", AfterMath passes it at epoch " + n.first + "." : "") + "</p>");
    root.innerHTML = html.join("");
    element.appendChild(root);

    var plots = all(root, ".amd-chart-plot"), reveals = all(root, ".amd-chart-reveal");
    var panelsEl = root.querySelector(".amd-chart-panels"), tableEl = root.querySelector(".amd-chart-tablewrap");
    var current = 0;

    function setProgress(p) {
      var w = p >= 1 ? VW : xOf(1 + (N_EPOCH - 1) * ease(p)) + 1;
      each(reveals, function (r) { r.setAttribute("width", f2(w)); });
      if (p >= 1) { root.classList.remove("amd-chart-drawing"); } else { root.classList.add("amd-chart-drawing"); }
    }
    var runner = makeRunner(2600, setProgress);

    function showEpoch(e, src) {
      current = e;
      each(plots, function (plot, pi) {
        var panel = PANELS[pi], hover = plot.querySelector(".amd-chart-hover"), tip = plot.querySelector(".amd-chart-tip");
        if (!e) { hover.setAttribute("visibility", "hidden"); tip.hidden = true; return; }
        var X = xOf(e);
        hover.setAttribute("visibility", "visible");
        var cross = plot.querySelector(".amd-chart-cross");
        cross.setAttribute("x1", f2(X)); cross.setAttribute("x2", f2(X));
        each(all(plot, ".amd-chart-mark"), function (m, si) {
          m.setAttribute("cx", f2(X));
          m.setAttribute("cy", f2(yOf(panel, data.series[si][panel.key].mean[e - 1])));
        });
        if (plot !== src) { tip.hidden = true; return; }
        var rows = ['<b class="amd-chart-tip-head">Epoch ' + e + "</b>"], order = data.series.slice().sort(function (a, b) {
          return b[panel.key].mean[e - 1] - a[panel.key].mean[e - 1];
        });
        each(order, function (s) {
          rows.push('<span class="amd-chart-tip-row">' + legendSample(s.id) + "<span>" + esc(s.name) + "</span><b>" + s[panel.key].mean[e - 1].toFixed(panel.digits) +
                    "</b><i>±" + s[panel.key].sd[e - 1].toFixed(panel.digits) + "</i></span>");
        });
        if (panel.key === "ade") {
          rows.push('<span class="amd-chart-tip-row">' + legendSample("stat") + "<span>Stationary</span><b>" + data.stationaryAde.toFixed(panel.digits) + "</b><i></i></span>");
        }
        tip.innerHTML = rows.join("");
        tip.hidden = false;
        var frac = X / VW;
        tip.style.left = frac > 0.55 ? "auto" : (frac * 100 + 3) + "%";
        tip.style.right = frac > 0.55 ? ((1 - frac) * 100 + 3) + "%" : "auto";
      });
    }
    function epochAt(plot, clientX) {
      var r = plot.querySelector(".amd-chart-svg").getBoundingClientRect();
      if (!r.width) { return 0; }
      var sx = (clientX - r.left) / r.width * VW;
      return clamp(Math.round((sx - ML) / PW_ * (N_EPOCH + 1)), 1, N_EPOCH);
    }
    each(plots, function (plot) {
      var hit = plot.querySelector(".amd-chart-hit");
      on(hit, "pointermove", function (ev) { showEpoch(epochAt(plot, ev.clientX), plot); }, listeners);
      on(hit, "pointerdown", function (ev) { showEpoch(epochAt(plot, ev.clientX), plot); }, listeners);
      on(hit, "pointerleave", function () { if (document.activeElement !== plot) { showEpoch(0, null); } }, listeners);
      on(plot, "focus", function () { showEpoch(current || N_EPOCH, plot); }, listeners);
      on(plot, "blur", function () { showEpoch(0, null); }, listeners);
      on(plot, "keydown", function (ev) {
        var k = ev.key, e = current || N_EPOCH;
        if (k === "ArrowLeft") { e -= 1; } else if (k === "ArrowRight") { e += 1; } else if (k === "PageDown") { e -= 5; } else if (k === "PageUp") { e += 5; }
        else if (k === "Home") { e = 1; } else if (k === "End") { e = N_EPOCH; } else if (k === "Escape") { showEpoch(0, null); return; } else { return; }
        ev.preventDefault();
        showEpoch(clamp(e, 1, N_EPOCH), plot);
      }, listeners);
    });
    each(all(root, ".amd-chart-btn"), function (b) {
      on(b, "click", function () {
        if (b.getAttribute("data-act") === "replay") {
          if (!tableEl.hidden) { return; }
          runner.start();
        } else {
          var show = tableEl.hidden;
          tableEl.hidden = !show; panelsEl.hidden = show;
          b.setAttribute("aria-pressed", show ? "true" : "false");
          b.textContent = show ? "View as chart" : "View as table";
          if (show) { runner.finish(); }
        }
      }, listeners);
    });

    var played = false;
    var io = watchView(root, function () {
      if (!played) { played = true; if (!ctx.reducedMotion) { runner.start(); } } else { runner.resume(); }
    }, function () { runner.pause(); });

    return {
      destroy: function () {
        runner.stop(); io.disconnect();
        each(listeners, function (l) { l[0].removeEventListener(l[1], l[2]); });
        if (root.parentNode) { root.parentNode.removeChild(root); }
      }
    };
  }

  var DV = 240, DC = 120, R_OUT = 108, R_IN = 69;

  function groupTotals(g) { var t = 0; each(g.items, function (it) { t += it.clips; }); return t; }

  function dataGroups() {
    var out = [];
    each(GROUPS, function (g) {
      var total = groupTotals(g), a = 0, items = [];
      each(g.items, function (it) {
        var span = it.clips / total * 360;
        items.push({ key: it.key, name: it.name, clips: it.clips, emb: it.emb, media: it.media, c: it.c, share: it.clips / total, a0: a, a1: a + span });
        a += span;
      });
      out.push({ id: g.id, title: g.title, noun: g.noun, total: total, items: items });
    });
    return out;
  }
  function polar(r, deg) { var t = (deg - 90) * Math.PI / 180; return [DC + r * Math.cos(t), DC + r * Math.sin(t)]; }

  function sectorPath(a0, a1, gap) {
    var go = gap / 2 / R_OUT * 180 / Math.PI, gi = gap / 2 / R_IN * 180 / Math.PI;
    var o0 = a0 + go, o1 = a1 - go, i0 = a0 + gi, i1 = a1 - gi;
    if (o1 <= o0 || i1 <= i0) { o0 = i0 = a0; o1 = i1 = a1; }
    var p1 = polar(R_OUT, o0), p2 = polar(R_OUT, o1), p3 = polar(R_IN, i1), p4 = polar(R_IN, i0), large = (o1 - o0) > 180 ? 1 : 0;
    return "M" + f2(p1[0]) + " " + f2(p1[1]) + "A" + R_OUT + " " + R_OUT + " 0 " + large + " 1 " + f2(p2[0]) + " " + f2(p2[1]) +
           "L" + f2(p3[0]) + " " + f2(p3[1]) + "A" + R_IN + " " + R_IN + " 0 " + ((i1 - i0) > 180 ? 1 : 0) + " 0 " + f2(p4[0]) + " " + f2(p4[1]) + "Z";
  }

  function donutSvg(g, ids) {
    var s = [], rm = (R_OUT + R_IN) / 2, circ = 2 * Math.PI * rm;
    s.push('<svg class="amd-chart-svg amd-chart-donut-svg" viewBox="0 0 ' + DV + " " + DV + '" role="group" aria-labelledby="' + ids.title + '" focusable="false">');
    s.push('<defs><mask id="' + ids.mask + '" maskUnits="userSpaceOnUse" x="0" y="0" width="' + DV + '" height="' + DV + '">' +
           '<circle class="amd-chart-sweep" cx="' + DC + '" cy="' + DC + '" r="' + f2(rm) + '" fill="none" stroke="#fff" stroke-width="' + (R_OUT - R_IN + 6) +
           '" stroke-dasharray="' + f2(circ) + " " + f2(circ) + '" transform="rotate(-90 ' + DC + " " + DC + ')"/></mask></defs>');
    s.push('<circle class="amd-chart-track" cx="' + DC + '" cy="' + DC + '" r="' + f2(rm) + '" fill="none" stroke-width="' + (R_OUT - R_IN) + '"/>');
    s.push('<g class="amd-chart-ring">');
    each(g.items, function (it, i) {
      var label = it.name + (it.emb ? ", " + it.emb : "") + ": " + fmtInt(it.clips) + " clips, " + pct(it.clips, g.total) + " of the " + g.noun + " clips";
      s.push('<path class="amd-chart-seg amd-chart-c' + it.c + '" data-i="' + i + '" tabindex="0" role="button" aria-label="' + esc(label) + '" d="' + sectorPath(it.a0, it.a1, 2.5) + '"/>');
    });
    s.push("</g>");
    s.push('<text class="amd-chart-center-title" id="' + ids.title + '" x="' + DC + '" y="' + (DC - 24) + '" text-anchor="middle">' + g.title + "</text>");
    s.push('<text class="amd-chart-center-num" x="' + DC + '" y="' + (DC + 9) + '" text-anchor="middle">' + fmtInt(g.total) + "</text>");
    s.push('<text class="amd-chart-center-unit" x="' + DC + '" y="' + (DC + 31) + '" text-anchor="middle">clips</text>');
    s.push("</svg>");
    return s.join("");
  }

  function dataTable(groups) {
    var h = ['<table class="amd-chart-table"><caption>Clips by source. ' + fmtInt(POOL_TOTAL) + " in all.</caption>" +
             '<thead><tr><th scope="col">Set</th><th scope="col">Dataset</th><th scope="col">Robot</th><th scope="col">Clips</th><th scope="col">Share of set</th></tr></thead><tbody>'];
    each(groups, function (g) {
      each(g.items, function (it) {
        h.push("<tr><td>" + g.title + '</td><th scope="row">' + esc(it.name) + "</th><td>" + (it.emb ? esc(it.emb) : "") + "</td><td>" + fmtInt(it.clips) + "</td><td>" + pct(it.clips, g.total) + "</td></tr>");
      });
      h.push('<tr class="amd-chart-total"><td>' + g.title + '</td><th scope="row">All</th><td></td><td>' + fmtInt(g.total) + "</td><td>100.0%</td></tr>");
    });
    h.push("</tbody></table>");
    return h.join("");
  }

  function clipFor(label) {
    var media = window.AFTERMATH_MEDIA, list = media && media.gallery ? media.gallery : [];
    if (!label) { return null; }
    for (var i = 0; i < list.length; i++) { if (list[i] && list[i].dataset === label && list[i].src) { return list[i]; } }
    return null;
  }

  function mountData(element, ctx) {
    ctx = ctx || {};
    var groups = dataGroups(), listeners = [], grand = 0;
    each(groups, function (g) { grand += g.total; });
    var anyClip = false;
    each(groups, function (g) { each(g.items, function (it) { it.clip = clipFor(it.media); if (it.clip) { anyClip = true; } }); });

    var root = document.createElement("div");
    root.className = "amd-chart-root amd-chart-data" + (anyClip ? "" : " amd-chart-noclips");
    var html = [], ids = [];
    html.push('<div class="amd-chart-bar"><p class="amd-chart-summary"><b class="amd-chart-grand">' + fmtInt(grand) + "</b> clips: " +
              fmtInt(groups[0].total) + " human, " + fmtInt(groups[1].total) + " robot.</p>" +
              '<div class="amd-chart-tools"><button type="button" class="amd-chart-btn" data-act="replay">Replay</button>' +
              '<button type="button" class="amd-chart-btn" data-act="table" aria-pressed="false">View as table</button></div></div>');
    html.push('<div class="amd-chart-groups">');
    each(groups, function (g, gi) {
      ids.push({ title: uid("amd-chart-dt"), mask: uid("amd-chart-mask") });
      html.push('<div class="amd-chart-group" data-group="' + gi + '"><div class="amd-chart-donut">' + donutSvg(g, ids[gi]) + "</div>");
      html.push('<ul class="amd-chart-rows" aria-label="' + g.title + ' datasets">');
      each(g.items, function (it, i) {
        html.push('<li><button type="button" class="amd-chart-row" data-i="' + i + '"><span class="amd-chart-swatch amd-chart-c' + it.c + '" aria-hidden="true"></span>' +
                  '<span class="amd-chart-name">' + esc(it.name) + (it.emb ? ' <i class="amd-chart-emb">' + esc(it.emb) + "</i>" : "") + "</span>" +
                  '<span class="amd-chart-count" data-count="' + it.clips + '">' + fmtInt(it.clips) + '</span><span class="amd-chart-share">' + pct(it.clips, g.total) + "</span></button></li>");
      });
      html.push("</ul>");
      html.push('<div class="amd-chart-preview"><div class="amd-chart-frame"><video class="amd-chart-video" muted loop playsinline preload="none" tabindex="-1"></video>' +
                '<div class="amd-chart-plate" hidden></div></div><p class="amd-chart-cap"></p></div>');
      html.push("</div>");
    });
    html.push("</div>");
    html.push('<div class="amd-chart-tablewrap" hidden>' + dataTable(groups) + "</div>");
    html.push('<div class="amd-chart-tip amd-chart-tip-float" role="status" aria-live="polite" hidden></div>');
    root.innerHTML = html.join("");
    element.appendChild(root);

    var groupEls = all(root, ".amd-chart-group"), tip = root.querySelector(".amd-chart-tip-float");
    var groupsEl = root.querySelector(".amd-chart-groups"), tableEl = root.querySelector(".amd-chart-tablewrap");
    var grandEl = root.querySelector(".amd-chart-grand"), visible = false;
    var state = [];

    function showPreview(gi, i, play) {
      var g = groups[gi], it = g.items[i], el = groupEls[gi], st = state[gi];
      var video = el.querySelector(".amd-chart-video"), plate = el.querySelector(".amd-chart-plate"), cap = el.querySelector(".amd-chart-cap");
      st.shown = i;
      if (it.clip) {
        plate.hidden = true; video.hidden = false;
        if (visible && it.clip.poster && video.getAttribute("poster") !== it.clip.poster) { video.setAttribute("poster", it.clip.poster); }
        if (play) {
          if (video.getAttribute("src") !== it.clip.src) { video.setAttribute("src", it.clip.src); }
          var pr = video.play();
          if (pr && pr.then) { pr.then(null, function () {}); }
        } else if (video.getAttribute("src") && video.getAttribute("src") !== it.clip.src) {
          video.pause(); video.removeAttribute("src"); video.load();
        }
        cap.innerHTML = "<b>" + esc(it.name) + "</b>, validation clip, object motion predicted";
      } else {
        video.pause(); video.hidden = true; plate.hidden = false;
        plate.innerHTML = "<b>" + fmtInt(it.clips) + "</b><span>clips, " + pct(it.clips, g.total) + " of the " + g.noun + " set</span>";
        cap.innerHTML = "<b>" + esc(it.name) + "</b> · no sample clip";
      }
    }
    function pauseVideo(gi) { var v = groupEls[gi].querySelector(".amd-chart-video"); if (v && !v.paused) { v.pause(); } }

    function setActive(gi, i, how, ev) {
      var el = groupEls[gi], st = state[gi], g = groups[gi];
      st.active = i;
      each(all(el, ".amd-chart-seg"), function (s, k) { s.classList.toggle("amd-chart-on", k === i); });
      each(all(el, ".amd-chart-row"), function (r, k) { r.classList.toggle("amd-chart-on", k === i); r.setAttribute("aria-pressed", st.pinned === k ? "true" : "false"); });
      el.classList.toggle("amd-chart-dim", i >= 0);
      if (i < 0) {
        tip.hidden = true;
        if (st.pinned >= 0) { setActive(gi, st.pinned, "pin", null); } else { pauseVideo(gi); }
        return;
      }
      var it = g.items[i];
      showPreview(gi, i, how === "pin" || !ctx.reducedMotion);
      if (how === "pin" && !ev) { tip.hidden = true; return; }
      tip.innerHTML = '<b class="amd-chart-tip-head">' + esc(it.name) + "</b>" + (it.emb ? '<span class="amd-chart-tip-row"><span>Robot</span><b>' + esc(it.emb) + "</b></span>" : "") +
                      '<span class="amd-chart-tip-row"><span>Clips</span><b>' + fmtInt(it.clips) + "</b></span>" +
                      '<span class="amd-chart-tip-row"><span>Share of ' + g.noun + " clips</span><b>" + pct(it.clips, g.total) + "</b></span>";
      tip.hidden = false;
      var rr = root.getBoundingClientRect(), x, y;
      if (ev && ev.clientX !== undefined && how === "hover") { x = ev.clientX - rr.left; y = ev.clientY - rr.top; }
      else {
        var sr = el.querySelector(".amd-chart-donut-svg").getBoundingClientRect(), c = polar((R_OUT + R_IN) / 2, (it.a0 + it.a1) / 2);
        x = sr.left - rr.left + c[0] / DV * sr.width; y = sr.top - rr.top + c[1] / DV * sr.height;
      }
      var half = rr.width ? x / rr.width > 0.6 : false;
      tip.style.left = half ? "auto" : Math.round(x + 14) + "px";
      tip.style.right = half ? Math.round(rr.width - x + 14) + "px" : "auto";
      tip.style.top = Math.round(y + 12) + "px";
    }
    function pin(gi, i) {
      var st = state[gi];
      st.pinned = st.pinned === i ? -1 : i;
      setActive(gi, st.pinned, "pin", null);
    }

    each(groups, function (g, gi) {
      var def = 0, best = -1;
      each(g.items, function (it, i) { if (it.clip && it.clips > best) { best = it.clips; def = i; } });
      state.push({ shown: def, pinned: -1, active: -1 });
      showPreview(gi, def, false);
      var el = groupEls[gi];
      each(all(el, ".amd-chart-seg, .amd-chart-row"), function (node) {
        var i = parseInt(node.getAttribute("data-i"), 10);
        on(node, "pointerenter", function (ev) { if (ev.pointerType !== "touch") { setActive(gi, i, "hover", ev); } }, listeners);
        on(node, "pointermove", function (ev) { if (ev.pointerType !== "touch" && state[gi].active === i) { setActive(gi, i, "hover", ev); } }, listeners);
        on(node, "pointerleave", function (ev) { if (ev.pointerType !== "touch") { setActive(gi, -1, "hover", null); } }, listeners);
        on(node, "focus", function () { setActive(gi, i, "focus", null); }, listeners);
        on(node, "blur", function () { setActive(gi, -1, "focus", null); }, listeners);
        on(node, "click", function () { pin(gi, i); }, listeners);
        on(node, "keydown", function (ev) {
          if (node.tagName.toLowerCase() !== "button" && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); pin(gi, i); }
          if (ev.key === "Escape") { state[gi].pinned = -1; setActive(gi, -1, "hover", null); }
        }, listeners);
      });
    });

    var sweeps = all(root, ".amd-chart-sweep"), rings = all(root, ".amd-chart-ring"), nums = all(root, ".amd-chart-center-num"), counts = all(root, ".amd-chart-count");
    var circ = 2 * Math.PI * (R_OUT + R_IN) / 2;
    function setProgress(p) {
      var e = ease(p);
      each(rings, function (ring, gi) {
        if (p >= 1) { ring.removeAttribute("mask"); } else { ring.setAttribute("mask", "url(#" + ids[gi].mask + ")"); }
        sweeps[gi].setAttribute("stroke-dasharray", f2(circ * e) + " " + f2(circ));
        nums[gi].textContent = fmtInt(groups[gi].total * e);
      });
      each(counts, function (c) { c.textContent = fmtInt(parseInt(c.getAttribute("data-count"), 10) * e); });
      grandEl.textContent = fmtInt(grand * e);
    }
    var runner = makeRunner(1700, setProgress);

    each(all(root, ".amd-chart-btn"), function (b) {
      on(b, "click", function () {
        if (b.getAttribute("data-act") === "replay") {
          if (!tableEl.hidden) { return; }
          runner.start();
        } else {
          var show = tableEl.hidden;
          tableEl.hidden = !show; groupsEl.hidden = show;
          b.setAttribute("aria-pressed", show ? "true" : "false");
          b.textContent = show ? "View as chart" : "View as table";
          if (show) { runner.finish(); each(groups, function (g, gi) { pauseVideo(gi); }); tip.hidden = true; }
        }
      }, listeners);
    });

    var played = false;
    var io = watchView(root, function () {
      visible = true;
      each(groups, function (g, gi) {
        var it = g.items[state[gi].shown], v = groupEls[gi].querySelector(".amd-chart-video");
        if (it.clip && it.clip.poster && !v.getAttribute("poster")) { v.setAttribute("poster", it.clip.poster); }
        if (state[gi].pinned >= 0 && it.clip && v.getAttribute("src")) { var pr = v.play(); if (pr && pr.then) { pr.then(null, function () {}); } }
      });
      if (!played) { played = true; if (!ctx.reducedMotion) { runner.start(); } } else { runner.resume(); }
    }, function () {
      visible = false; runner.pause();
      each(groups, function (g, gi) { pauseVideo(gi); });
    });

    return {
      destroy: function () {
        runner.stop(); io.disconnect();
        each(listeners, function (l) { l[0].removeEventListener(l[1], l[2]); });
        each(all(root, ".amd-chart-video"), function (v) { v.pause(); v.removeAttribute("src"); v.load(); });
        if (root.parentNode) { root.parentNode.removeChild(root); }
      }
    };
  }

  NS.data = { mount: mountData, groups: dataGroups, total: POOL_TOTAL };
  NS.efficiency = { mount: mountEfficiency, series: efficiencySeries };
})();
