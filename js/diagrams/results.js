(function () {
  "use strict";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = text; }
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) { if (arguments[i]) { parent.appendChild(arguments[i]); } }
    return parent;
  }
  function usable(T) { return T && Array.isArray(T.columns) && T.columns.length > 1 && Array.isArray(T.rows) && T.rows.length; }
  var modelGroups = {
    "AfterMath (Joint)": "joint",
    "AfterMath (Human-only)": "specialist",
    "AfterMath (Robot-only)": "specialist",
    "AfterMath (MSE)": "mse"
  };

  function niceMax(v) {
    var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), m = v / p;
    var steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    for (var i = 0; i < steps.length; i++) { if (m <= steps[i] + 1e-9) { return steps[i] * p; } }
    return 10 * p;
  }

  function parse(T) {
    var metrics = T.columns.slice(1).map(function (c) {
      var s = String(c);
      return { label: s.replace(/\s*[↑↓]\s*$/, ""), lower: s.indexOf("↓") >= 0 };
    });
    var rows = T.rows.map(function (r) {
      var label = String(r[0]);
      return { label: label, group: modelGroups[label] || "baseline",
               text: r.slice(1).map(String), v: r.slice(1).map(Number) };
    });
    var notes = String(T.note || "").split(/\.\s+|\.$/).filter(function (s) { return s && !/bold|underlin/i.test(s); });
    return { id: T.id || "", caption: String(T.caption || ""), metrics: metrics, rows: rows, notes: notes };
  }

  function go() {
    var C = window.AFTERMATH_CONTENT || {}, N = (C.sections || {}).numbers || {};
    var slot = document.querySelector('#numbers [data-table="all"]');
    var tables = (Array.isArray(N.tables) ? N.tables : []).filter(usable).map(parse);
    if (!slot || !tables.length) { return; }
    var metrics = tables[0].metrics;
    tables = tables.filter(function (B) { return B.metrics.length === metrics.length; });
    var sel = metrics.length - 1;
    metrics.forEach(function (m, i) { if (/dqs/i.test(m.label)) { sel = i; } });
    var reduced = false;
    try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { reduced = false; }

    var root = el("div", "amd-chart-root amd-res-root");
    var legend = add(el("ul", "amd-chart-legend"),
      add(el("li"), el("span", "amd-res-key amd-res-key-joint"), el("span", null, "AfterMath (Joint)")),
      add(el("li"), el("span", "amd-res-key amd-res-key-specialist"), el("span", null, "AfterMath (single-domain)")),
      add(el("li"), el("span", "amd-res-key amd-res-key-mse"), el("span", null, "AfterMath (MSE)")),
      add(el("li"), el("span", "amd-res-key"), el("span", null, "Baselines")));
    var tools = el("div", "amd-chart-tools");
    var group = el("div", "amd-res-metrics");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Metric");
    var mBtns = metrics.map(function (m, i) {
      var b = el("button", "amd-chart-btn", m.label);
      b.type = "button";
      b.addEventListener("click", function () { sel = i; draw(true); });
      group.appendChild(b);
      return b;
    });
    var tBtn = el("button", "amd-chart-btn", "View as table");
    tBtn.type = "button";
    tBtn.setAttribute("aria-pressed", "false");
    add(tools, tBtn);
    var head = add(el("div", "amd-chart-bar"), legend, tools);
    var panels = el("div", "amd-res-panels");
    var tip = el("div", "amd-chart-tip amd-chart-tip-float amd-res-tip");
    tip.hidden = true;

    var views = tables.map(function (B) {
      var p = el("section", "amd-res-panel");
      var title = el("h3", "amd-res-title", B.caption);
      var lead = el("p", "amd-chart-summary amd-res-lead");
      var list = el("div", "amd-res-rows");
      list.setAttribute("role", "list");
      var rows = B.rows.map(function (r) {
        var row = el("div", "amd-res-row amd-res-" + r.group);
        row.setAttribute("role", "listitem");
        row.tabIndex = 0;
        var bar = el("span", "amd-res-bar"), val = el("span", "amd-res-val");
        add(row, el("span", "amd-res-name", r.label), add(el("span", "amd-res-track"), bar, val));
        function show() { showTip(B, r, row); }
        row.addEventListener("pointerenter", show);
        row.addEventListener("focus", show);
        row.addEventListener("pointerleave", hideTip);
        row.addEventListener("blur", hideTip);
        list.appendChild(row);
        return { r: r, row: row, bar: bar, val: val };
      });
      var note = el("p", "amd-chart-note");
      add(p, add(el("header", "amd-res-head"), title, lead), list, note);
      panels.appendChild(p);
      return { B: B, rows: rows, lead: lead, list: list, note: note };
    });

    function showTip(B, r, row) {
      tip.textContent = "";
      add(tip, el("b", "amd-chart-tip-head", r.label + " · " + B.caption.replace(/,.*$/, "")));
      B.metrics.forEach(function (m, i) {
        var line = add(el("span", "amd-chart-tip-row"), el("span", null, m.label + (m.lower ? " ↓" : " ↑")), el("b", null, r.text[i]));
        if (i === sel) { line.classList.add("amd-res-tip-on"); }
        tip.appendChild(line);
      });
      tip.hidden = false;
      var rr = root.getBoundingClientRect(), a = row.getBoundingClientRect();
      var x = Math.min(Math.max(a.left - rr.left + a.width * 0.55, 8), rr.width - tip.offsetWidth - 8);
      var y = a.bottom - rr.top + 8;
      if (y + tip.offsetHeight > rr.height - 4) { y = a.top - rr.top - tip.offsetHeight - 8; }
      tip.style.left = x + "px";
      tip.style.top = y + "px";
    }
    function hideTip() { tip.hidden = true; }

    function draw(animate) {
      var m = metrics[sel], top = 0;
      views.forEach(function (V) { V.rows.forEach(function (x) { if (isFinite(x.r.v[sel])) { top = Math.max(top, x.r.v[sel]); } }); });
      top = niceMax(top || 1);
      mBtns.forEach(function (b, i) { b.setAttribute("aria-pressed", i === sel ? "true" : "false"); });
      views.forEach(function (V) {
        var order = V.rows.slice().sort(function (a, b) { return m.lower ? a.r.v[sel] - b.r.v[sel] : b.r.v[sel] - a.r.v[sel]; });
        order.forEach(function (x, k) {
          x.row.style.order = String(k);
          var f = isFinite(x.r.v[sel]) ? Math.max(x.r.v[sel] / top, 0) : 0;
          x.bar.style.transition = animate && !reduced ? "" : "none";
          x.bar.style.flexBasis = "calc((100% - 5.2em) * " + f.toFixed(4) + ")";
          x.val.textContent = x.r.text[sel];
          x.row.setAttribute("aria-label", x.r.label + ": " + m.label + " " + x.r.text[sel]);
        });

        var joint = null, bestBaseline = null;
        V.rows.forEach(function (x) {
          var r = x.r, score = r.v[sel];
          if (r.group === "joint") { joint = score; }
          if (r.group === "baseline" && isFinite(score) &&
              (!bestBaseline || (m.lower ? score < bestBaseline.v[sel] : score > bestBaseline.v[sel]))) {
            bestBaseline = r;
          }
        });
        V.lead.textContent = "";
        if (joint !== null && bestBaseline && bestBaseline.v[sel] > 0) {
          var baseline = bestBaseline.v[sel];
          var gain = (joint / baseline - 1) * (m.lower ? -100 : 100);
          if (gain > 0) {
            add(V.lead, el("b", null, gain.toFixed(gain >= 10 ? 0 : 1) + "%"),
                document.createTextNode((m.lower ? " lower " : " higher ") + m.label + " for Joint than for " + bestBaseline.label));
          }
        }
        var notes = V.B.notes.filter(function (s) { return /ADE|FDE/.test(s) ? /ADE|FDE/.test(m.label) : true; });
        V.note.textContent = notes.length ? notes.join(". ") + "." : "";
        V.note.hidden = !notes.length;
      });
      sub.textContent = m.label + (m.lower ? ", lower is better" : ", higher is better");
    }

    var sub = el("p", "amd-res-sub");
    var metricBar = add(el("div", "amd-res-metricbar"), group, sub);
    var wrap = el("div", "amd-chart-tablewrap amd-res-tables");
    wrap.hidden = true;
    slot.parentNode.insertBefore(root, slot);
    add(wrap, slot);
    add(root, head, metricBar, panels, wrap, tip);
    tBtn.addEventListener("click", function () {
      var show = wrap.hidden;
      wrap.hidden = !show;
      panels.hidden = show;
      metricBar.hidden = show;
      legend.style.visibility = show ? "hidden" : "";
      tBtn.setAttribute("aria-pressed", show ? "true" : "false");
      tBtn.textContent = show ? "View as chart" : "View as table";
      hideTip();
    });
    draw(false);
    if (!reduced && "IntersectionObserver" in window) {
      views.forEach(function (V) { V.rows.forEach(function (x) { x.bar.style.transition = "none"; x.bar.style.flexBasis = "0px"; }); });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { io.disconnect(); window.requestAnimationFrame(function () { draw(true); }); }
        });
      }, { threshold: 0.25 });
      io.observe(panels);
    }
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", go); } else { go(); }
})();
