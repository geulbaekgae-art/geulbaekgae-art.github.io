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

  /* tag filter on the home page — latest 3 full cards + headline-only older rows */
  var filters = document.querySelectorAll(".filter[data-filter]");
  var items = document.querySelectorAll(".post-card[data-tags], .post-row[data-tags]");
  var older = document.getElementById("olderList");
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
        var shownRows = 0;
        Array.prototype.forEach.call(items, function (item) {
          var tags = (item.getAttribute("data-tags") || "").split(/\s+/);
          var ok = target === "전체" || tags.indexOf(target) !== -1;
          item.hidden = !ok;
          if (ok) {
            shown += 1;
            if (item.classList.contains("post-row")) shownRows += 1;
          }
        });
        if (older) older.hidden = shownRows === 0;
        if (empty) empty.hidden = shown !== 0;
      });
    });
  }
})();

/* ================= Issue 32 study tools ================= */
(function () {
  "use strict";
  var bar = document.getElementById("studybar");
  var dataEl = document.getElementById("studyData");
  if (!bar || !dataEl) return;
  var root = document.documentElement;
  var DATA;
  try { DATA = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var HAS_AUDIO = DATA.audio !== false;
  var K = "geulbaekgae-study-";
  function get(k, d) { try { var v = window.localStorage.getItem(K + k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { window.localStorage.setItem(K + k, v); } catch (e) {} }
  function getJSON(k, d) { try { var v = window.localStorage.getItem(K + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function setJSON(k, v) { try { window.localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(t) { if (!isFinite(t) || t < 0) t = 0; t = Math.floor(t + 0.001); return Math.floor(t / 60) + ":" + pad(t % 60); }

  function setTopH() {
    var tb = document.querySelector(".topbar");
    if (tb) root.style.setProperty("--topbar-h", Math.round(tb.getBoundingClientRect().height) + "px");
  }
  setTopH();
  window.addEventListener("resize", setTopH);

  var moreBtn = $("sbMore");
  if (moreBtn) {
    moreBtn.addEventListener("click", function () {
      var open = bar.classList.toggle("sb-open");
      moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function initMp3Audio() {
  /* ================= audio ================= */
  var std = $("stdAudio");
  var fullBtn = $("sbPlay");
  var seek = $("sbSeek");
  var curEl = $("sbCur");
  var durEl = $("sbDur");
  var repeatBtn = $("sbRepeat");
  var pairs = $$(".pair[data-para]");
  var paraBtns = $$(".para-play");
  var loopBtns = $$(".para-loop");
  var state = { mode: "full", para: 0 };
  var rate = parseFloat(get("rate", "1"));
  if (!(rate >= 0.5 && rate <= 2)) rate = 1;
  var repeat = get("repeat", "0") === "1";
  var loopPara = 0;
  var seeking = false;

  function rateButtons() { return $$(".sb-chip.rate"); }
  function paintRate() {
    rateButtons().forEach(function (b) {
      var on = Math.abs(parseFloat(b.getAttribute("data-rate")) - rate) < 0.001;
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function applyRate() { std.playbackRate = rate; }
  function paintRepeat() {
    repeatBtn.setAttribute("aria-pressed", repeat ? "true" : "false");
    repeatBtn.title = repeat ? "반복 재생 켜짐" : "반복 재생 꺼짐";
  }
  function pairAt(t) {
    var acc = 0, secs = DATA.paraSeconds || [], gap = DATA.gap || 0;
    for (var i = 0; i < secs.length; i++) {
      if (t >= acc && t < acc + secs[i] + gap) return i + 1;
      acc += secs[i] + gap;
    }
    return secs.length;
  }
  function paintAudio() {
    var playing = state.mode !== null && !std.paused && !std.ended;
    fullBtn.textContent = playing && state.mode === "full" ? "⏸" : "▶";
    var flabel = playing && state.mode === "full" ? "전체 오디오 일시정지" : "전체 오디오 재생";
    fullBtn.setAttribute("aria-label", flabel);
    fullBtn.title = flabel;
    fullBtn.classList.toggle("is-playing", playing && state.mode === "full");
    var active = 0;
    if (playing) active = state.mode === "para" ? state.para : pairAt(std.currentTime || 0);
    pairs.forEach(function (p) {
      var n = parseInt(p.getAttribute("data-para"), 10);
      p.classList.toggle("is-playing", n === active);
    });
    paraBtns.forEach(function (b) {
      var n = parseInt(b.getAttribute("data-para"), 10);
      var on = playing && state.mode === "para" && state.para === n;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "⏸ 정지" : "▶ 듣기";
    });
    loopBtns.forEach(function (b) {
      var n = parseInt(b.getAttribute("data-para"), 10);
      var on = repeat && loopPara === n && state.mode === "para" && state.para === n;
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function paintTime() {
    var d = std.duration;
    if (isFinite(d) && d > 0) {
      durEl.textContent = fmt(d);
      if (!seeking) seek.value = String(Math.min(100, (std.currentTime / d) * 100));
    }
    curEl.textContent = fmt(std.currentTime || 0);
  }
  function start(mode, para) {
    if (state.mode === mode && state.para === para) {
      if (std.ended || (isFinite(std.duration) && std.currentTime >= std.duration - 0.05)) {
        try { std.currentTime = 0; } catch (e) {}
      }
    } else {
      state.mode = mode; state.para = para || 0;
      std.src = mode === "full" ? DATA.full : DATA.paras[(para || 1) - 1];
      std.load();
    }
    applyRate();
    var p = std.play();
    if (p && p.catch) p.catch(function () { paintAudio(); });
    paintAudio();
  }
  fullBtn.addEventListener("click", function () {
    if (state.mode !== null && !std.paused) { std.pause(); paintAudio(); return; }
    if (state.mode === "full") {
      if (std.ended || (isFinite(std.duration) && std.currentTime >= std.duration - 0.05)) std.currentTime = 0;
      applyRate();
      var p = std.play(); if (p && p.catch) p.catch(function () {});
      paintAudio();
      return;
    }
    loopPara = 0;
    start("full", 0);
  });
  paraBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var n = parseInt(b.getAttribute("data-para"), 10);
      if (state.mode === "para" && state.para === n && !std.paused) { std.pause(); paintAudio(); return; }
      if (loopPara && loopPara !== n) loopPara = 0;
      start("para", n);
    });
  });
  loopBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var n = parseInt(b.getAttribute("data-para"), 10);
      if (loopPara === n && state.mode === "para" && state.para === n) {
        loopPara = 0;
        if (!std.paused) std.pause();
        paintAudio();
        return;
      }
      loopPara = n;
      repeat = true;
      set("repeat", "1");
      paintRepeat();
      start("para", n);
    });
  });
  repeatBtn.addEventListener("click", function () {
    repeat = !repeat;
    if (!repeat) loopPara = 0;
    set("repeat", repeat ? "1" : "0");
    paintRepeat();
    paintAudio();
  });
  rateButtons().forEach(function (b) {
    b.addEventListener("click", function () {
      rate = parseFloat(b.getAttribute("data-rate")) || 1;
      set("rate", String(rate));
      applyRate();
      paintRate();
    });
  });
  std.addEventListener("loadedmetadata", function () { applyRate(); paintTime(); });
  std.addEventListener("durationchange", paintTime);
  std.addEventListener("timeupdate", function () { paintTime(); paintAudio(); });
  std.addEventListener("play", function () { applyRate(); paintAudio(); });
  std.addEventListener("pause", paintAudio);
  std.addEventListener("ended", function () {
    if (repeat && state.mode !== null) {
      try { std.currentTime = 0; } catch (e) {}
      applyRate();
      var p = std.play(); if (p && p.catch) p.catch(function () { paintAudio(); });
      return;
    }
    paintAudio();
  });
  seek.addEventListener("input", function () {
    seeking = true;
    var d = std.duration;
    if (isFinite(d) && d > 0) {
      std.currentTime = (parseFloat(seek.value) / 100) * d;
      curEl.textContent = fmt(std.currentTime);
    }
  });
  seek.addEventListener("change", function () { seeking = false; });
  seek.addEventListener("pointerup", function () { seeking = false; });
  paintRate(); paintRepeat(); paintAudio(); paintTime();

  /* preload the full-track metadata so the total time shows before the first play */
  state.mode = "full"; state.para = 0;
  std.src = DATA.full;
  try { std.load(); } catch (e) {}
  }

  /* Issue 33+: browser speech synthesis (no MP3) — same studybar, reads the EN paragraphs */
  function initTtsAudio() {
    var syn = window.speechSynthesis || null;
    var ttsPlayBtn = $("sbPlay");
    var ttsStopBtn = $("sbStop");
    var ttsStatus = $("sbTrack");
    var ttsRate = parseFloat(get("rate", "1"));
    if (!(ttsRate >= 0.5 && ttsRate <= 2)) ttsRate = 1;
    var ttsToken = 0;
    var ttsFull = false;
    function ttsRateBtns() { return $$(".sb-chip.rate"); }
    function ttsPaintRate() {
      ttsRateBtns().forEach(function (b) {
        var on = Math.abs(parseFloat(b.getAttribute("data-rate")) - ttsRate) < 0.001;
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    function ttsResetBtns() {
      $$(".pair.is-playing").forEach(function (p) { p.classList.remove("is-playing"); });
      $$(".para-play").forEach(function (b) {
        b.setAttribute("aria-pressed", "false");
        b.textContent = "▶ 듣기";
      });
      if (ttsPlayBtn) {
        ttsPlayBtn.textContent = "▶";
        ttsPlayBtn.classList.remove("is-playing");
        ttsPlayBtn.setAttribute("aria-label", "전체 오디오 재생");
        ttsPlayBtn.title = "전체 오디오 재생";
      }
      if (ttsStatus) ttsStatus.textContent = "원어민 음성 · 4문단";
    }
    function ttsStop() {
      ttsToken += 1;
      ttsFull = false;
      if (syn) { try { syn.cancel(); } catch (e) {} }
      ttsResetBtns();
    }
    function ttsSpeak(text, onend) {
      if (!syn || !window.SpeechSynthesisUtterance) { if (onend) onend(); return; }
      try { syn.cancel(); } catch (e) {}
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = ttsRate;
      u.onend = function () { if (onend) onend(); };
      u.onerror = function () { if (onend) onend(); };
      try { syn.speak(u); } catch (e) { if (onend) onend(); }
    }
    function ttsPairs() { return $$(".pair[data-para]"); }
    function ttsPlay(list, idx, token, single) {
      if (token !== ttsToken) return;
      if (idx >= list.length) { ttsStop(); return; }
      var pair = list[idx];
      $$(".pair.is-playing").forEach(function (p) { p.classList.remove("is-playing"); });
      $$(".para-play").forEach(function (b) { if (b !== pair.querySelector(".para-play")) { b.setAttribute("aria-pressed", "false"); b.textContent = "▶ 듣기"; } });
      pair.classList.add("is-playing");
      var n = parseInt(pair.getAttribute("data-para"), 10);
      var btn = pair.querySelector(".para-play");
      if (btn) { btn.setAttribute("aria-pressed", "true"); btn.textContent = "⏸ 정지"; }
      if (ttsPlayBtn && !single) {
        ttsPlayBtn.textContent = "⏸";
        ttsPlayBtn.classList.add("is-playing");
        ttsPlayBtn.setAttribute("aria-label", "전체 오디오 정지");
      }
      if (ttsStatus) ttsStatus.textContent = single ? ("듣는 중 · 문단 " + n) : ("듣는 중 · 문단 " + n + " / " + list.length);
      var p = pair.querySelector(".pair-col.en p");
      ttsSpeak(p ? p.textContent : "", function () {
        if (btn) { btn.setAttribute("aria-pressed", "false"); btn.textContent = "▶ 듣기"; }
        if (token !== ttsToken) return;
        if (single) { ttsStop(); return; }
        ttsPlay(list, idx + 1, token, false);
      });
    }
    if (ttsPlayBtn) ttsPlayBtn.addEventListener("click", function () {
      if (ttsFull) { ttsStop(); return; }
      var list = ttsPairs();
      if (!list.length) return;
      ttsStop();
      ttsToken += 1;
      ttsFull = true;
      ttsPlay(list, 0, ttsToken, false);
    });
    if (ttsStopBtn) ttsStopBtn.addEventListener("click", function () { ttsStop(); });
    $$(".para-play").forEach(function (b) {
      b.addEventListener("click", function () {
        var n = parseInt(b.getAttribute("data-para"), 10);
        var pair = document.getElementById("para-" + n);
        if (!pair) return;
        var wasPlaying = pair.classList.contains("is-playing");
        ttsStop();
        if (wasPlaying) return;
        ttsToken += 1;
        ttsPlay([pair], 0, ttsToken, true);
      });
    });
    ttsRateBtns().forEach(function (b) {
      b.addEventListener("click", function () {
        ttsRate = parseFloat(b.getAttribute("data-rate")) || 1;
        set("rate", String(ttsRate));
        ttsPaintRate();
      });
    });
    ttsPaintRate();
    ttsResetBtns();
  }
  if (HAS_AUDIO) initMp3Audio(); else initTtsAudio();

  /* ================= translation hide / reveal ================= */
  var news = $("news");
  var koBtn = $("sbKo");
  var koHidden = get("kohide", "0") === "1";
  function paintKo() {
    if (!news || !koBtn) return;
    news.classList.toggle("ko-hidden", koHidden);
    koBtn.setAttribute("aria-pressed", koHidden ? "true" : "false");
    var lbl = koBtn.querySelector(".lbl") || koBtn;
    lbl.textContent = koHidden ? "해석 보기" : "해석 숨기기";
    var ic = koBtn.querySelector(".ic") || koBtn;
    ic.textContent = koHidden ? "👀" : "🙈";
    var label = koHidden ? "한국어 해석 모두 보기" : "한국어 해석 모두 가리기";
    koBtn.title = label;
    koBtn.setAttribute("aria-label", label);
  }
  if (news && koBtn) {
    koBtn.addEventListener("click", function () {
      koHidden = !koHidden;
      set("kohide", koHidden ? "1" : "0");
      if (koHidden) $$(".pair-col.ko.revealed").forEach(function (c) { c.classList.remove("revealed"); });
      paintKo();
    });
    $$(".ko-cover").forEach(function (b) {
      b.addEventListener("click", function () {
        var col = b.closest(".pair-col.ko");
        if (col) col.classList.add("revealed");
      });
    });
    paintKo();
  }

  /* ================= font size ================= */
  var scale = parseFloat(get("scale", "1"));
  if (!(scale >= 0.9 && scale <= 1.3)) scale = 1;
  scale = Math.round(scale * 10) / 10;
  var fsVal = $("sbFsVal"), fsDown = $("sbFsDown"), fsUp = $("sbFsUp");
  function paintFs() {
    root.style.setProperty("--fs", String(scale));
    if (fsVal) fsVal.textContent = Math.round(scale * 100) + "%";
    if (fsDown) fsDown.disabled = scale <= 0.9001;
    if (fsUp) fsUp.disabled = scale >= 1.2999;
  }
  function stepFs(dir) {
    scale = Math.round((scale + dir * 0.1) * 10) / 10;
    if (scale < 0.9) scale = 0.9;
    if (scale > 1.3) scale = 1.3;
    set("scale", String(scale));
    paintFs();
  }
  if (fsDown) fsDown.addEventListener("click", function () { stepFs(-1); });
  if (fsUp) fsUp.addEventListener("click", function () { stepFs(1); });
  if (fsVal) fsVal.addEventListener("click", function () { scale = 1; set("scale", "1"); paintFs(); });
  paintFs();

  /* ================= word popup + word book ================= */
  var layer = $("wordLayer");
  var wordAudio = $("wordAudio");
  var vmap = {};
  DATA.vocab.forEach(function (v) { vmap[v.id] = v; });
  var saved = getJSON("words", []);
  if (!Array.isArray(saved)) saved = [];
  var savedSet = {};
  saved.forEach(function (id) { if (vmap[id]) savedSet[id] = true; });
  var savedFilterOn = false;
  var currentWord = 0, lastFocus = null;

  function countWordAudio() {
    if (!wordAudio) return;
    $$(".icon-btn.is-playing, #wordSay.is-playing").forEach(function (b) { b.classList.remove("is-playing"); });
  }
  if (wordAudio) {
    wordAudio.addEventListener("ended", countWordAudio);
  }
  function speakWord(v, btn) {
    if (!v) return;
    if (v.audio && wordAudio) {
      wordAudio.src = DATA.audioBase + v.audio;
      wordAudio.playbackRate = 1;
      try { wordAudio.currentTime = 0; } catch (e) {}
      var p = wordAudio.play();
      if (p && p.catch) p.catch(function () {});
      if (btn) { btn.classList.add("is-playing"); }
    } else if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(v.w);
        u.lang = "en-US";
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
        if (btn) { btn.classList.add("is-playing"); setTimeout(function () { btn.classList.remove("is-playing"); }, 1100); }
      } catch (e) {}
    }
  }
  function applySavedFilter() {
    var area = $("vocabArea");
    if (!area) return;
    area.classList.toggle("only-saved", savedFilterOn);
    var shown = 0;
    $$(".vocab-card[data-id]", area).forEach(function (c) {
      var on = !!savedSet[c.getAttribute("data-id")];
      var hide = savedFilterOn && !on;
      c.hidden = hide;
      if (!hide && savedFilterOn) shown++;
    });
    var empty = $("vocabEmpty");
    if (empty) empty.hidden = !(savedFilterOn && shown === 0);
    var extraBox = $("vocabMore");
    if (extraBox && savedFilterOn) {
      var hasExtra = $$("#vocabExtra .vocab-card[data-id]").some(function (c) { return !!savedSet[c.getAttribute("data-id")]; });
      if (hasExtra) extraBox.open = true;
    }
  }
  function paintSaved() {
    $$(".w[data-w]").forEach(function (b) { b.classList.toggle("saved", !!savedSet[b.getAttribute("data-w")]); });
    $$(".vocab-card[data-id]").forEach(function (c) {
      var id = c.getAttribute("data-id");
      var on = !!savedSet[id];
      c.classList.toggle("saved", on);
      var st = c.querySelector(".vocab-star");
      if (st) {
        st.setAttribute("aria-pressed", on ? "true" : "false");
        st.textContent = on ? "★" : "☆";
        st.title = on ? "내 단어장에서 빼기" : "내 단어장 저장";
      }
    });
    var cnt = 0;
    for (var k in savedSet) if (savedSet[k]) cnt++;
    var sc = $("savedCount");
    if (sc) sc.textContent = String(cnt);
    if (currentWord && $("wordSave")) {
      var on = !!savedSet[currentWord];
      var wb = $("wordSave");
      wb.setAttribute("aria-pressed", on ? "true" : "false");
      wb.textContent = on ? "★ 내 단어장 저장됨" : "☆ 내 단어장 저장";
    }
    applySavedFilter();
  }
  function toggleSave(id) {
    if (!vmap[id]) return;
    if (savedSet[id]) delete savedSet[id]; else savedSet[id] = true;
    var arr = [];
    for (var k in savedSet) if (savedSet[k]) arr.push(parseInt(k, 10));
    arr.sort(function (a, b) { return a - b; });
    setJSON("words", arr);
    paintSaved();
  }
  function openWord(id, opener) {
    var v = vmap[id];
    if (!v || !layer) return;
    currentWord = id;
    lastFocus = opener || null;
    $("wordHead").textContent = v.w;
    $("wordPos").textContent = v.pos;
    $("wordIpa").textContent = v.ipa || "";
    $("wordKo").textContent = v.ko;
    var note = $("wordNote");
    if (note) { note.textContent = v.note ? ("활용: " + v.note) : ""; note.hidden = !v.note; }
    $("wordEx").textContent = v.ex;
    $("wordExko").textContent = v.exko;
    var on = !!savedSet[id];
    var wb = $("wordSave");
    if (wb) { wb.setAttribute("aria-pressed", on ? "true" : "false"); wb.textContent = on ? "★ 내 단어장 저장됨" : "☆ 내 단어장 저장"; }
    layer.hidden = false;
    document.body.classList.add("word-open");
    var c = $("wordClose"); if (c) c.focus();
  }
  function closeWord() {
    if (!layer || layer.hidden) return;
    layer.hidden = true;
    document.body.classList.remove("word-open");
    currentWord = 0;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }
  if (layer) {
    $$(".w[data-w]").forEach(function (b) {
      b.addEventListener("click", function () { openWord(parseInt(b.getAttribute("data-w"), 10), b); });
    });
    $("wordClose").addEventListener("click", closeWord);
    var bd = layer.querySelector(".word-backdrop");
    if (bd) bd.addEventListener("click", closeWord);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeWord(); });
    $("wordSay").addEventListener("click", function () { speakWord(vmap[currentWord], $("wordSay")); });
    $("wordSave").addEventListener("click", function () { if (currentWord) toggleSave(currentWord); });
  }
  $$(".vocab-audio").forEach(function (b) {
    b.addEventListener("click", function () {
      var c = b.closest(".vocab-card");
      if (!c) return;
      speakWord(vmap[parseInt(c.getAttribute("data-id"), 10)], b);
    });
  });
  $$(".vocab-star").forEach(function (b) {
    b.addEventListener("click", function () {
      var c = b.closest(".vocab-card");
      if (c) toggleSave(parseInt(c.getAttribute("data-id"), 10));
    });
  });
  var sf = $("savedFilter");
  if (sf) sf.addEventListener("click", function () {
    savedFilterOn = !savedFilterOn;
    sf.setAttribute("aria-pressed", savedFilterOn ? "true" : "false");
    applySavedFilter();
  });
  paintSaved();

  /* ================= quiz ================= */
  var quizKey = "quiz-" + DATA.slug;
  var answers = getJSON(quizKey, {});
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) answers = {};
  var qmap = {};
  DATA.quiz.forEach(function (q) { qmap[q.id] = q; });
  Object.keys(answers).forEach(function (k) { if (!qmap[k]) delete answers[k]; });
  var qEls = $$(".quiz-q[data-qid]");
  var quizCorrect = $("quizCorrect"), quizDone = $("quizDone");
  $$(".quiz-total").forEach(function (e) { e.textContent = String(DATA.quiz.length); });

  function optionButtons(li) { return $$(".qopt", li); }
  function applyAnswer(li, pick) {
    var q = qmap[li.getAttribute("data-qid")];
    if (!q) return;
    var ok = pick === q.a;
    li.setAttribute("data-answered", "1");
    li.classList.toggle("is-correct", ok);
    li.classList.toggle("is-wrong", !ok);
    optionButtons(li).forEach(function (b) {
      var i = parseInt(b.getAttribute("data-i"), 10);
      b.disabled = true;
      b.classList.remove("correct", "wrong", "dim");
      if (i === q.a) b.classList.add("correct");
      else if (i === pick) b.classList.add("wrong");
      else b.classList.add("dim");
    });
    var res = li.querySelector(".qres");
    if (res) { res.hidden = false; res.textContent = ok ? "정답" : "오답"; res.className = "qres " + (ok ? "ok" : "ng"); }
    var ex = li.querySelector(".qex");
    if (ex) ex.hidden = false;
    var ansBox = li.querySelector(".qans");
    if (ansBox) ansBox.hidden = false;
    var hint = li.querySelector(".qhint");
    if (hint) hint.hidden = true;
  }
  function resetAnswer(li) {
    li.removeAttribute("data-answered");
    li.classList.remove("is-correct", "is-wrong");
    optionButtons(li).forEach(function (b) { b.disabled = false; b.classList.remove("correct", "wrong", "dim"); });
    var res = li.querySelector(".qres");
    if (res) { res.hidden = true; res.textContent = ""; res.className = "qres"; }
    var ex = li.querySelector(".qex");
    if (ex) ex.hidden = true;
    var ansBox = li.querySelector(".qans");
    if (ansBox) ansBox.hidden = true;
    var hint = li.querySelector(".qhint");
    if (hint) hint.hidden = false;
  }
  function paintQuiz() {
    var done = 0, correct = 0;
    var tabStat = {};
    (DATA.quizTabs || []).forEach(function (t) { tabStat[t.id] = { done: 0, total: 0 }; });
    DATA.quiz.forEach(function (q) {
      var ts = tabStat[q.tab];
      if (ts) ts.total += 1;
      if (typeof answers[q.id] === "number") {
        done += 1;
        if (ts) ts.done += 1;
        if (answers[q.id] === q.a) correct += 1;
      }
    });
    if (quizCorrect) quizCorrect.textContent = String(correct);
    if (quizDone) quizDone.textContent = String(done);
    $$(".qtab[data-tab]").forEach(function (b) {
      var t = b.getAttribute("data-tab");
      var st = tabStat[t];
      if (!st) return;
      var qn = b.querySelector(".qn");
      if (qn) qn.textContent = st.done + "/" + st.total;
    });
  }
  qEls.forEach(function (li) {
    var qid = li.getAttribute("data-qid");
    optionButtons(li).forEach(function (b) {
      b.addEventListener("click", function () {
        if (li.getAttribute("data-answered") === "1") return;
        var pick = parseInt(b.getAttribute("data-i"), 10);
        answers[qid] = pick;
        setJSON(quizKey, answers);
        applyAnswer(li, pick);
        paintQuiz();
      });
    });
    if (typeof answers[qid] === "number") applyAnswer(li, answers[qid]);
  });
  var resetBtn = $("quizReset");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    answers = {};
    try { window.localStorage.removeItem(K + quizKey); } catch (e) {}
    qEls.forEach(resetAnswer);
    paintQuiz();
  });
  $$(".qtab[data-tab]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-tab");
      $$(".qtab[data-tab]").forEach(function (x) {
        var on = x === b;
        x.setAttribute("aria-selected", on ? "true" : "false");
        x.classList.toggle("active", on);
        x.tabIndex = on ? 0 : -1;
      });
      $$(".quiz-panel[data-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== t; });
    });
  });
  paintQuiz();
})();

/* ---------- 이콘 워드 (Econ Word) — 토익 숙어집 (2026-12-31) ---------- */
(function () {
  "use strict";
  var app = document.getElementById("ewApp");
  if (!app) return;
  var KEY = app.getAttribute("data-ew-key") || "geulbaekgae-ew-saved";
  /* 2027-01-01: #3(발음 함정)처럼 다른 낱말을 쓰는 편은 data-ew-* 로 문구를 바꿀 수 있음 — 없으면 #1·#2 기존 문구 그대로 */
  var NOUN = app.getAttribute("data-ew-noun") || "숙어";
  var HIDE = app.getAttribute("data-ew-hide") || "뜻";
  var SAVE = app.getAttribute("data-ew-save") || "숙어장";
  var PERFECT = app.getAttribute("data-ew-perfect") || "만점이에요 — 토익 숙어 준비 완료 🎉";
  var cards = Array.prototype.slice.call(app.querySelectorAll(".ew-card"));
  var sections = Array.prototype.slice.call(app.querySelectorAll(".ew-theme"));
  var chips = Array.prototype.slice.call(app.querySelectorAll(".ew-chip[data-ew]"));
  var search = document.getElementById("ewSearch");
  var countEl = document.getElementById("ewCount");
  var emptyEl = document.getElementById("ewEmpty");
  var hideBtn = document.getElementById("ewHideKo");
  var savedN = document.getElementById("ewSavedN");
  var filter = "all";
  var query = "";
  var saved = [];
  try { var raw = window.localStorage.getItem(KEY); saved = raw ? JSON.parse(raw) : []; } catch (e) { saved = []; }
  if (!Array.isArray(saved)) saved = [];
  saved = saved.map(String);

  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }
  function has(id) { return saved.indexOf(id) !== -1; }
  function norm(s) { return (s || "").toLowerCase().replace(/\s+/g, " ").trim(); }

  function paintStars() {
    Array.prototype.forEach.call(app.querySelectorAll(".ew-star[data-ew-star]"), function (b) {
      var id = b.getAttribute("data-ew-star");
      var on = has(id);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "★" : "☆";
      var card = b.closest(".ew-card");
      var phrase = card ? card.querySelector(".ew-phrase") : null;
      var name = phrase ? phrase.textContent : "";
      b.setAttribute("aria-label", name + (on ? " 내 " + SAVE + "에서 빼기" : " 내 " + SAVE + " 저장"));
      b.title = on ? "내 " + SAVE + "에서 빼기" : "내 " + SAVE + " 저장";
    });
    if (savedN) savedN.textContent = String(saved.length);
  }

  function apply() {
    var shown = 0;
    sections.forEach(function (sec) {
      var secShown = 0;
      Array.prototype.forEach.call(sec.querySelectorAll(".ew-card"), function (card) {
        var id = card.getAttribute("data-ew-id");
        var theme = card.getAttribute("data-ew-theme");
        var okFilter = filter === "all" || (filter === "saved" ? has(id) : theme === filter);
        var hay = norm(card.textContent);
        var okQuery = !query || hay.indexOf(query) !== -1;
        var ok = okFilter && okQuery;
        card.hidden = !ok;
        if (ok) { shown += 1; secShown += 1; }
      });
      sec.hidden = secShown === 0;
    });
    if (countEl) countEl.textContent = NOUN + " " + shown + "개 표시 중";
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }

  chips.forEach(function (b) {
    b.addEventListener("click", function () {
      filter = b.getAttribute("data-ew") || "all";
      chips.forEach(function (x) {
        var on = x === b;
        x.classList.toggle("active", on);
        x.setAttribute("aria-pressed", on ? "true" : "false");
      });
      apply();
    });
  });

  if (search) {
    search.addEventListener("input", function () {
      query = norm(search.value);
      apply();
    });
  }

  Array.prototype.forEach.call(app.querySelectorAll(".ew-star[data-ew-star]"), function (b) {
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var id = b.getAttribute("data-ew-star");
      var i = saved.indexOf(id);
      if (i === -1) saved.push(id); else saved.splice(i, 1);
      save();
      paintStars();
      if (filter === "saved") apply();
    });
  });

  function setHide(on) {
    document.body.classList.toggle("ew-hide", on);
    if (hideBtn) {
      hideBtn.setAttribute("aria-pressed", on ? "true" : "false");
      hideBtn.textContent = on ? "👁 " + HIDE + " 보이기" : "🙈 " + HIDE + " 가리기";
      hideBtn.title = on ? HIDE + " 보이기" : HIDE + " 가리기";
    }
    Array.prototype.forEach.call(app.querySelectorAll(".ew-card.revealed"), function (c) {
      c.classList.remove("revealed");
      var cov = c.querySelector(".ew-cover");
      var ph = c.querySelector(".ew-phrase");
      if (cov) cov.setAttribute("aria-label", (ph ? ph.textContent : "") + " " + HIDE + " 보기");
    });
  }
  if (hideBtn) hideBtn.addEventListener("click", function () {
    setHide(!document.body.classList.contains("ew-hide"));
  });
  cards.forEach(function (card) {
    card.addEventListener("click", function (e) {
      if (!document.body.classList.contains("ew-hide")) return;
      if (e.target && e.target.closest && e.target.closest(".ew-star")) return;
      card.classList.toggle("revealed");
      var cov = card.querySelector(".ew-cover");
      var ph = card.querySelector(".ew-phrase");
      if (cov) cov.setAttribute("aria-label", (ph ? ph.textContent : "") + (card.classList.contains("revealed") ? " " + HIDE + " 다시 가리기" : " " + HIDE + " 보기"));
    });
  });

  paintStars();
  apply();

  /* quiz */
  var quiz = document.getElementById("ewQuiz");
  if (!quiz) return;
  var qs = Array.prototype.slice.call(quiz.querySelectorAll(".ew-q"));
  var total = qs.length;
  var correctEl = document.getElementById("ewQuizCorrect");
  var doneEl = document.getElementById("ewQuizDone");
  var resultEl = document.getElementById("ewQuizResult");
  var resetBtn = document.getElementById("ewQuizReset");
  var state = {};

  function paintQuiz() {
    var c = 0, d = 0;
    qs.forEach(function (q) { var k = q.getAttribute("data-ewq"); if (state[k]) { d += 1; if (state[k].ok) c += 1; } });
    if (correctEl) correctEl.textContent = String(c);
    if (doneEl) doneEl.textContent = String(d);
    if (resultEl) {
      if (d === total && total > 0) {
        resultEl.hidden = false;
        resultEl.textContent = total + "문항 중 " + c + "개 정답! " + (c === total ? PERFECT : (c >= Math.ceil(total * 0.7) ? "잘하고 있어요. 틀린 문항의 해설을 한 번 더 읽어 보세요." : "해설을 읽고 ↺ 다시 풀기로 복습해 보세요."));
      } else {
        resultEl.hidden = true;
        resultEl.textContent = "";
      }
    }
  }
  function resetQuiz() {
    state = {};
    qs.forEach(function (q) {
      q.removeAttribute("data-answered");
      q.classList.remove("is-correct", "is-wrong");
      Array.prototype.forEach.call(q.querySelectorAll(".ew-opt"), function (b) {
        b.disabled = false;
        b.classList.remove("correct", "wrong", "dim");
      });
      var ex = q.querySelector(".ew-exp");
      if (ex) ex.hidden = true;
    });
    paintQuiz();
  }
  qs.forEach(function (q) {
    var ans = parseInt(q.getAttribute("data-a"), 10);
    var opts = Array.prototype.slice.call(q.querySelectorAll(".ew-opt"));
    opts.forEach(function (b) {
      b.addEventListener("click", function () {
        if (q.getAttribute("data-answered") === "1") return;
        var pick = parseInt(b.getAttribute("data-i"), 10);
        var ok = pick === ans;
        q.setAttribute("data-answered", "1");
        q.classList.add(ok ? "is-correct" : "is-wrong");
        opts.forEach(function (x, j) {
          x.disabled = true;
          if (j === ans) x.classList.add("correct");
          else if (j === pick) x.classList.add("wrong");
          else x.classList.add("dim");
        });
        var ex = q.querySelector(".ew-exp");
        if (ex) ex.hidden = false;
        state[q.getAttribute("data-ewq")] = { ok: ok };
        paintQuiz();
      });
    });
  });
  if (resetBtn) resetBtn.addEventListener("click", resetQuiz);
  paintQuiz();
})();

/* ---------- footer visitor counter (Cloudflare Worker · anonymous UV · KST) ---------- */
(function () {
  "use strict";
  var box = document.getElementById("siteViews");
  if (!box) return;
  var api = (box.getAttribute("data-visits-api") || "").replace(/\/+$/, "");
  if (!api) return;
  var slots = {
    today: box.querySelector('[data-sv="today"]'),
    avg: box.querySelector('[data-sv="avg"]'),
    total: box.querySelector('[data-sv="total"]')
  };
  function fmtInt(n) {
    n = Math.round(Number(n));
    if (!isFinite(n) || n < 0) return null;
    return n.toLocaleString("ko-KR");
  }
  function fmtAvg(n) {
    n = Number(n);
    if (!isFinite(n) || n < 0) return null;
    return n.toFixed(1);
  }
  function paint(d) {
    if (!d || typeof d !== "object") return;
    var t = fmtInt(d.today), a = fmtAvg(d.avg), tot = fmtInt(d.total);
    if (t !== null && slots.today) slots.today.textContent = t;
    if (a !== null && slots.avg) slots.avg.textContent = a;
    if (tot !== null && slots.total) slots.total.textContent = tot;
  }
  function visitorId() {
    var k = "geulbaekgae-visitor-id", v = null;
    try { v = window.localStorage.getItem(k); } catch (e) {}
    if (!v || !/^[A-Za-z0-9_-]{8,64}$/.test(v)) {
      v = "v";
      try {
        if (window.crypto && window.crypto.getRandomValues) {
          var b = new Uint8Array(16);
          window.crypto.getRandomValues(b);
          for (var i = 0; i < b.length; i++) v += ("0" + b[i].toString(16)).slice(-2);
        } else {
          v += String(Math.random()).slice(2) + String(Date.now());
        }
      } catch (e) { v += String(Math.random()).slice(2) + String(Date.now()); }
      try { window.localStorage.setItem(k, v); } catch (e) {}
    }
    return v;
  }
  function run() {
    var url = api + "/hit";
    var body = JSON.stringify({ id: visitorId() });
    if (window.fetch) {
      window.fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: body, mode: "cors", cache: "no-store", credentials: "omit", keepalive: true })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(paint)
        .catch(function () {});
    } else {
      try {
        var x = new XMLHttpRequest();
        x.open("POST", url, true);
        x.setRequestHeader("Content-Type", "application/json");
        x.onload = function () { try { if (x.status === 200) paint(JSON.parse(x.responseText)); } catch (e) {} };
        x.send(body);
      } catch (e) {}
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
