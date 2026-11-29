(function () {
  "use strict";

  var SLOTS = [
    ["arch", "method"],
    ["dataset", "data"],
    ["scaling", "efficiency"],
    ["counterfactual", "counterfactual"],
    ["downstream", "downstream"]
  ];

  function go() {
    var D = window.AfterMathDiagrams || {};
    var reduced = false;
    try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { reduced = false; }
    SLOTS.forEach(function (pair) {
      var fig = document.querySelector('[data-figure="' + pair[0] + '"]');
      var diagram = D[pair[1]];
      if (!fig || !diagram || typeof diagram.mount !== "function") { return; }
      var still = fig.querySelector(".plate") || fig.querySelector(".pending");
      var host = document.createElement("div");
      host.className = "diagram diagram-" + pair[1];
      fig.insertBefore(host, fig.firstChild);
      try {
        diagram.mount(host, { reducedMotion: reduced });
        if (still) { still.hidden = true; }
        for (var i = 0; i < fig.children.length; i++) {
          if (fig.children[i].tagName === "FIGCAPTION") { fig.children[i].hidden = true; }
        }
        fig.hidden = false;
        fig.classList.add("has-diagram");
      } catch (err) {
        if (host.parentNode) { host.parentNode.removeChild(host); }
        if (window.console && console.warn) { console.warn("Diagram '" + pair[1] + "' did not start; showing the still figure.", err); }
      }
    });
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", go); } else { go(); }
})();
