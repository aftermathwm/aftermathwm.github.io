(function () {
  "use strict";

  // The Dexmate tiles grow under the pointer (css/robots.css). A touch screen has no pointer to hover with,
  // so there a tap opens a tile and a tap anywhere else closes it.
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".robot-tile"));
  if (!tiles.length) { return; }
  var touch = !!(window.matchMedia && window.matchMedia("(hover: none)").matches);

  var grid = tiles[0].parentNode;

  function closeAll(except) {
    tiles.forEach(function (t) { if (t !== except) { t.classList.remove("is-open"); } });
    grid.classList.remove("has-open");
  }

  tiles.forEach(function (t) {
    t.addEventListener("click", function () {
      if (!touch) { return; }
      closeAll(t);
      grid.classList.toggle("has-open", t.classList.toggle("is-open"));
    });
    t.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { t.blur(); }
    });
  });

  document.addEventListener("click", function (e) {
    if (touch && !(e.target.closest && e.target.closest(".robot-tile"))) { closeAll(null); }
  });
})();
