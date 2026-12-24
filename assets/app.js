(function () {
  "use strict";
  var root = document.documentElement;
  var KEY = "geulbaekgae-theme";

  function stored() {
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(v) {
    try { window.localStorage.setItem(KEY, v); } catch (e) {}
  }
  function systemDark() {
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t === "dark" || t === "light") return t;
    return systemDark() ? "dark" : "light";
  }
  function paintToggle() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    var dark = currentTheme() === "dark";
    btn.textContent = dark ? "☀️" : "🌙";
    var label = dark ? "라이트 모드로 보기" : "다크 모드로 보기";
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  }

  var saved = stored();
  if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
  paintToggle();

  var toggle = document.getElementById("themeToggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      save(next);
      paintToggle();
    });
  }
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) {
      mq.addEventListener("change", function () {
        if (!root.getAttribute("data-theme")) paintToggle();
      });
    }
  }

  /* tag filter on the home page */
  var filters = document.querySelectorAll(".filter[data-filter]");
  var cards = document.querySelectorAll(".post-card[data-tags]");
  var empty = document.getElementById("emptyState");
  if (filters.length) {
    Array.prototype.forEach.call(filters, function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-filter");
        Array.prototype.forEach.call(filters, function (b) {
          var on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        var shown = 0;
        Array.prototype.forEach.call(cards, function (card) {
          var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
          var ok = target === "전체" || tags.indexOf(target) !== -1;
          card.hidden = !ok;
          if (ok) shown += 1;
        });
        if (empty) empty.hidden = shown !== 0;
      });
    });
  }
})();
