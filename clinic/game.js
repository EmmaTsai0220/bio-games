/* 生物診療室 遊戲程式 */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var statusEl = document.getElementById("status");
  var homeBtn = document.getElementById("homeBtn");

  var STEP_NAMES = { complaint: "主訴", ask: "問診", check: "檢查", dx: "診斷", explain: "解說" };
  var STEP_ORDER = ["complaint", "ask", "check", "dx", "explain"];
  var MODE_NAME = { intro: "入門版：神經科", adv: "進階版：綜合門診" };
  var SYSTEM_NAME = { neuro: "神經系統", endo: "內分泌系統" };
  var ORGAN_SYS = { cerebrum: "neuro", cerebellum: "neuro", brainstem: "neuro", cord: "neuro", motor: "neuro",
    pituitary: "endo", thyroid: "endo", parathyroid: "endo", adrenal: "endo", islet: "endo", gonad: "endo" };
  var LEVEL_NAME = { more: "分泌過多", less: "分泌過少", temp: "一時增加（正常反應）", inject: "注射的激素相對過多" };
  var SPOT_NAME = {
    brain: "大腦", cerL: "大腦左半球", cerR: "大腦右半球", cerebellum: "小腦", brainstem: "腦幹", cord: "脊髓",
    p_receptor: "受器", p_sensory: "感覺神經元", p_cordcenter: "脊髓（反射中樞）",
    p_cordup: "脊髓（和腦之間的傳導）", p_brain: "大腦", p_motor: "運動神經元", p_effector: "動器（肌肉）"
  };

  var S = null; // 一局的狀態

  /* ---------- 工具 ---------- */
  var lastKey = "";
  function h(html) {
    // 換到新畫面才播放淡入；同一畫面內點選（重畫）不播放，避免一直閃
    var key = (S && P && P.c ? P.c.id + "|" + P.step + "|" + (P.advPage || 0) : "") + "|" + html.slice(0, 90);
    app.innerHTML = html;
    if (key !== lastKey) { if (FX.clear) FX.clear(); app.classList.remove("enter"); void app.offsetWidth; app.classList.add("enter"); } else app.classList.remove("enter");
    lastKey = key;
    window.scrollTo(0, 0);
  }
  var FX = window.FX || { burst: function () {}, confetti: function () {}, shake: function () {}, flash: function () {}, countUp: function (el, v) { if (el) el.textContent = v; } };
  function $(sel) { return app.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(app.querySelectorAll(sel)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* ---------- 雲端（登入、跨平板存檔、排行榜） ---------- */
  var CLOUD = window.BioCloud || null;
  if (CLOUD) CLOUD.init("clinic");
  var LOCAL_KEYS = ["clinic_book", "clinic_best", "clinic_player", "clinic_meta"];
  function sumOf(o) { return Object.keys(o).reduce(function (a, k) { return a + (o[k] || 0); }, 0); }
  function cloudData() { var m = load("clinic_meta", {}); return { book: load("clinic_book", {}), best: load("clinic_best", {}), __owner: m.owner, __t: m.t }; }
  function syncCloud() {
    if (!CLOUD || !CLOUD.who()) return;
    var d = cloudData(); CLOUD.save(d); save("clinic_meta", { owner: d.__owner, t: d.__t });
    CLOUD.submitScore(sumOf(d.best), sumOf(d.book));
  }
  // 兩台平板合併：每個病例都取較好的成績
  function mergeData(a, b) {
    var m = { book: {}, best: {} };
    ["book", "best"].forEach(function (k) {
      [a[k] || {}, b[k] || {}].forEach(function (o) { Object.keys(o).forEach(function (id) { m[k][id] = Math.max(m[k][id] || 0, o[id]); }); });
    });
    return m;
  }

  function starsOf(score) { return score >= 90 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0; }
  function starHTML(n) { var s = ""; for (var i = 0; i < 3; i++) s += i < n ? '<b class="s">★</b>' : '<span class="off">★</span>'; return '<span class="stars">' + s + "</span>"; }
  function av(id, cls) { var c = window.CASES[id] || {}; return '<div class="avatar' + (cls ? " " + cls : "") + '">' + (window.ClinicArt ? window.ClinicArt.avatar(id, c) : c.avatar) + "</div>"; }
  var CFG = window.CLINIC_CONFIG || {};
  var ICON_BRAIN = '<svg viewBox="0 0 48 48"><path d="M24 8c-4-4-12-2-12 4-6 0-8 8-4 11-3 4 0 11 6 10 1 5 8 7 10 2V8z" fill="#f3b6ad" stroke="#c97c72" stroke-width="2"/><path d="M24 8c4-4 12-2 12 4 6 0 8 8 4 11 3 4 0 11-6 10-1 5-8 7-10 2V8z" fill="#f6c8c0" stroke="#c97c72" stroke-width="2"/><path d="M17 18q3 2 0 5M31 18q-3 2 0 5M16 29q4 0 5 3M32 29q-4 0-5 3" stroke="#c97c72" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  var ICON_FLASK = '<svg viewBox="0 0 48 48"><path d="M19 6h10M21 6v12L10 38q-2 5 4 5h20q6 0 4-5L27 18V6" fill="#fff" stroke="#a8392f" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 32h20l4 6q1 3-3 3H13q-4 0-3-3z" fill="#e0645a"/><circle cx="21" cy="27" r="2" fill="#e0645a"/><circle cx="27" cy="23" r="1.6" fill="#e0645a"/></svg>';
  function on(sel, fn) { $$(sel).forEach(function (el) { el.addEventListener("click", fn); }); }

  /* 把 {S}{O}{CER} 換成實際左右 */
  function resolveCase(id) {
    var c = JSON.parse(JSON.stringify(window.CASES[id]));
    c.id = id;
    c.questions = shuffle(c.questions); // 每次打亂問診順序，關鍵問題不會固定在前面
    if (c.sides) {
      var right = Math.random() < 0.5;
      var map = { "{S}": right ? "右" : "左", "{O}": right ? "左" : "右", "{CER}": right ? "cerL" : "cerR" };
      var fix = function (t) { return typeof t === "string" ? t.replace(/\{S\}|\{O\}|\{CER\}/g, function (m) { return map[m]; }) : t; };
      c.complaint = fix(c.complaint); c.explain = fix(c.explain); c.hint = fix(c.hint);
      c.questions.forEach(function (q) { q.q = fix(q.q); q.a = fix(q.a); });
      c.dxIntro = c.dxIntro.map(fix);
    }
    return c;
  }

  /* ---------- 首頁 ---------- */
  function renderHome() {
    S = null;
    homeBtn.hidden = true;
    statusEl.textContent = "";
    var p = load("clinic_player", { seat: "", name: "" });
    var cw = CLOUD && CLOUD.who();
    if (cw && !p.seat) p.seat = String(cw.seat);
    h(
      '<div class="card hero"><div class="hero-text"><h1>歡迎來到生物診療室</h1>' +
      "<p>今天由你值班。聽病人說明、問診、看檢查結果，找出身體哪裡出了問題！</p>" +
      (cw
        ? '<input type="hidden" id="seat" value="' + esc(p.seat) + '"><input type="hidden" id="pname" value="' + esc(p.name || (cw.surname + "同學")) + '">' +
          '<p class="doc-who">今天值班的醫師：<b>' + esc(CLOUD.label()) + "</b></p></div>"
        : '<div class="grid2 inputs"><label class="field">座號<input type="text" id="seat" value="' + esc(p.seat) + '" inputmode="numeric"></label>' +
          '<label class="field">姓名<input type="text" id="pname" value="' + esc(p.name) + '"></label></div>' +
          '<p class="muted small">座號和姓名只存在這台平板，會印在看診報告上。</p></div>') +
      '<div class="hero-pic">' + (window.ClinicArt ? window.ClinicArt.hero() : "") + "</div></div>" +
      '<div class="grid2">' +
      '<button class="mode" data-mode="intro"><span class="ico">' + ICON_BRAIN + '</span><span><b>入門版：神經科</b>課本 4-1 神經系統<br><span class="muted small">3 個診次，約 7 位病人</span></span></button>' +
      '<button class="mode adv" data-mode="adv"><span class="ico">' + ICON_FLASK + '</span><span><b>進階版：綜合門診</b>神經＋內分泌（4-1、4-2、5-3）<br><span class="muted small">3 個診次，約 12 位病人</span></span></button>' +
      "</div>" +
      '<div class="actions home-actions"><button id="helpBtn" class="help-btn">📖 遊戲說明</button><button id="bookBtn">📒 我的病歷本</button>' + (CLOUD ? '<button id="rankBtn">🏆 排行榜</button>' : "") + '<span id="whoSlot"></span></div>'
    );
    on(".mode", function () {
      save("clinic_player", { seat: $("#seat").value.trim(), name: $("#pname").value.trim() });
      startGame(this.getAttribute("data-mode"));
    });
    on("#bookBtn", renderBook);
    on("#helpBtn", showHelp);
    if (CLOUD) {
      on("#rankBtn", function () { CLOUD.showBoard({ title: "診療室排行榜", note: "比的是每位病人最好成績的加總，同分時比星星總數。", unit: "分" }); });
      $("#whoSlot").appendChild(CLOUD.badge(LOCAL_KEYS));
    }
  }

  /* ---------- 開局 ---------- */
  function startGame(mode) {
    var rounds = window.ROUNDS[mode];
    var used = {};
    var queue = [];
    var cover = load("clinic_cover_" + mode, {});
    // 從 pool 抽 n 個：先抽這台平板還沒看過的，全部看過一輪後重新開始
    function pickCover(key, pool, n) {
      var seen = cover[key] || [];
      var isPair = pool.every(function (x) { return window.PAIRS[x]; });
      var order = function (list) { list = shuffle(list); if (isPair) list.sort(function (a, b) { return overlap(a) - overlap(b); }); return list; };
      var fresh = order(pool.filter(function (x) { return seen.indexOf(x) < 0; }));
      var old = order(pool.filter(function (x) { return seen.indexOf(x) >= 0; }));
      var got = fresh.slice(0, n);
      if (got.length < n) got = got.concat(old.slice(0, n - got.length));
      got.forEach(function (x) { if (seen.indexOf(x) < 0) seen.push(x); });
      if (pool.every(function (x) { return seen.indexOf(x) >= 0; })) seen = [];
      cover[key] = seen;
      return got;
    }
    rounds.forEach(function (r, ri) {
      var picked = pickCover(ri + "p", r.pool, r.pick);
      // 混入 1 位神經科病人，避免整診答案都一樣
      if (r.mix) { var m = pickCover(ri + "m", r.mix, 1)[0]; picked.splice(Math.floor(Math.random() * (picked.length + 1)), 0, m); }
      picked.forEach(function (id) {
        if (window.PAIRS[id]) {
          window.PAIRS[id].ids.forEach(function (x) { used[x] = 1; });
          queue.push({ type: "pair", pid: id, round: ri });
        } else {
          used[id] = 1;
          queue.push({ type: "case", id: id, round: ri });
        }
      });
    });
    function overlap(pid) { return window.PAIRS[pid].ids.filter(function (x) { return used[x]; }).length + Math.random() * 0.5; }
    save("clinic_cover_" + mode, cover);
    window.ClinicQueue = queue; // 給測試用：這一局抽到的病人
    var total = 0;
    queue.forEach(function (s) { total += s.type === "pair" ? 2 : 1; });
    S = { mode: mode, rounds: rounds, queue: queue, qi: 0, results: [], total: total, seenRound: -1, player: load("clinic_player", {}) };
    homeBtn.hidden = false;
    nextSlot();
  }

  function nextSlot() {
    if (S.qi >= S.queue.length) { renderReport(); return; }
    var slot = S.queue[S.qi];
    if (slot.round !== S.seenRound) {
      S.seenRound = slot.round;
      renderRoundIntro(slot.round);
      return;
    }
    if (slot.type === "pair") {
      slot.sub = 0;
      renderPairIntro(slot);
    } else {
      startPatient(slot.id, null);
    }
  }

  function updateStatus() {
    var done = S.results.length;
    statusEl.textContent = MODE_NAME[S.mode] + "｜病人 " + Math.min(done + 1, S.total) + " / " + S.total;
  }

  function renderRoundIntro(ri) {
    updateStatus();
    var r = S.rounds[ri];
    var ids = [];
    S.queue.forEach(function (q) { if (q.round === ri) { if (q.type === "pair") ids = ids.concat(window.PAIRS[q.pid].ids); else ids.push(q.id); } });
    var parts = r.title.split("：");
    h('<div class="card waiting"><p class="muted">' + MODE_NAME[S.mode] + '</p><span class="round-no">' + esc(parts[0]) + "</span><h1>" + esc(parts[1] || r.title) + "</h1>" +
      '<p>候診室裡有 ' + ids.length + ' 位病人在等你。</p><div class="seats">' + ids.map(function (id, i) { return '<div class="seat">' + av(id) + "<span>" + (i + 1) + " 號</span></div>"; }).join("") + "</div>" +
      '<div class="actions" style="justify-content:center"><button class="primary" id="go">開始看診</button></div></div>');
    on("#go", nextSlot);
  }

  function renderPairIntro(slot) {
    updateStatus();
    var pr = window.PAIRS[slot.pid];
    var cards = pr.ids.map(function (id, i) {
      var c = window.CASES[id];
      return '<div class="card chart-card"><div class="patient">' + av(id) + '<div style="flex:1"><div class="who">病人 ' + "AB"[i] + "：" + esc(c.who) + '</div><div class="bubble">' + esc(c.complaint) + "</div></div></div></div>";
    }).join("");
    h('<div class="card"><h2>🔍 雙病人比較：' + esc(pr.title) + '</h2><p>這兩位病人的症狀很像，但原因可能完全不同。請分別幫他們診斷。</p></div>' + cards +
      '<div class="actions"><button class="primary" id="go">先看病人 A</button></div>');
    on("#go", function () { startPatient(pr.ids[0], slot); });
  }

  /* ---------- 單一病人 ---------- */
  var P = null; // 目前病人的狀態

  function startPatient(id, pairSlot) {
    var c = resolveCase(id);
    P = { c: c, pair: pairSlot, step: "complaint", asked: [], checkTried: false, checkOK: false, dxTries: 0, dxDone: false, dxScore: 0, answer: null };
    renderStep();
  }

  function stepsBar() {
    var idx = STEP_ORDER.indexOf(P.step);
    return '<div class="steps">' + STEP_ORDER.map(function (s, i) {
      var cls = i < idx ? "done" : i === idx ? "on" : "";
      if (s === "check" && !P.c.check) cls += " skip";
      return '<span class="' + cls + '"><i>' + (i < idx ? "✓" : i + 1) + "</i>" + STEP_NAMES[s] + "</span>";
    }).join("") + "</div>";
  }

  function patientCard() {
    var c = P.c;
    var label = P.pair ? "病人 " + "AB"[P.pair.sub] + "：" : "";
    if (P.step !== "complaint") {
      return '<div class="pstrip">' + av(c.id, "xs") + '<div class="pinfo"><div class="who">' + label + esc(c.who) + '</div><div class="say">「' + esc(c.complaint) + "」</div></div>" +
        (P.step !== "ask" && P.asked.length ? '<button class="notes-btn" id="notesBtn">📝 問診紀錄（' + P.asked.length + "）</button>" : "") + "</div>";
    }
    return '<div class="card chart-card"><div class="patient">' + av(c.id) + '<div style="flex:1"><div class="who">' + label + esc(c.who) + "</div>" +
      '<div class="bubble">「' + esc(c.complaint) + "」</div></div></div></div>";
  }

  // 主訴、問診：左邊放大病人，右邊是對話和題目（直放時改成上下排）
  function examRoom(main) {
    var c = P.c;
    var label = P.pair ? "病人 " + "AB"[P.pair.sub] + "：" : "";
    return '<div class="exam"><div class="card chart-card exam-pt">' + av(c.id, "xl") + '<div class="exam-say"><div class="who">' + label + esc(c.who) + "</div>" +
      '<div class="bubble">「' + esc(c.complaint) + "」</div></div></div>" +
      '<div class="card exam-main">' + main + "</div></div>";
  }

  function renderStep() {
    updateStatus();
    ({ complaint: stepComplaint, ask: stepAsk, check: stepCheck, dx: stepDx, explain: stepExplain })[P.step]();
  }
  function go(step) { P.step = step; renderStep(); }

  function stepComplaint() {
    h(stepsBar() + examRoom(
      '<h2>主訴</h2><p class="lead">先聽病人說明症狀。接下來可以問診，想問幾題都可以，也可以不問、直接往下。</p><p class="lead"><b>問診分從 30 分開始，每問 1 題扣 6 分</b>，所以先想清楚再問！</p>' +
      '<div class="actions"><button id="skip">不用問了，' + (P.c.check ? "直接做檢查" : "直接下診斷") + '</button><button class="primary" id="go">開始問診</button></div>'));
    on("#skip", function () { go(P.c.check ? "check" : "dx"); });
    on("#go", function () { go("ask"); });
  }

  function stepAsk() {
    var c = P.c;
    var qLeft = Math.max(0, 30 - 6 * P.asked.length);
    var qs = c.questions.map(function (q, i) {
      var asked = P.asked.indexOf(i) >= 0;
      if (asked) return '<button class="q asked' + (P.asked[P.asked.length - 1] === i && P.justAsked ? " just" : "") + '" disabled>' + esc(q.q) + '<span class="ans">' + esc(q.a) + "</span></button>";
      return '<button class="q" data-i="' + i + '"' + "><span>" + esc(q.q) + "</span></button>";
    }).join("");
    h(stepsBar() + examRoom(
      '<div class="ask-head"><h2>問診</h2><div class="ask-meter"><span>已問 <b>' + P.asked.length + '</b> 題</span><span>問診分 <b>' + qLeft + '</b> / 30</span><div class="bar"><i style="width:' + (qLeft / 30 * 100) + '%"></i></div></div></div>' +
      '<p class="muted small">每問 1 題扣 6 分，線索夠了就往下。</p><div class="qgrid">' + qs + "</div>" +
      '<div class="actions"><button class="primary" id="go">' + (c.check ? "線索夠了，去做檢查" : "線索夠了，去下診斷") + "</button></div>"));
    on(".q[data-i]", function () {
      P.asked.push(+this.getAttribute("data-i"));
      P.justAsked = true;
      var y = window.scrollY; stepAsk(); window.scrollTo(0, y);
      P.justAsked = false;
    });
    on("#go", function () { go(P.c.check ? "check" : "dx"); });
  }

  /* ---------- 檢查 ---------- */
  function stepCheck() {
    var ck = P.c.check;
    var quiz = ck.quiz;
    var opts = quiz.options.map(function (o, i) { return '<button data-i="' + i + '">' + esc(o) + "</button>"; }).join("");
    h(stepsBar() + patientCard() +
      '<div class="split"><div class="card"><h2>🔬 ' + esc(ck.title) + "</h2>" + renderCheckVisual(ck) + "</div>" +
      '<div class="card quiz-card"><h3 style="margin-top:0">讀圖小題</h3><p class="muted small">答對 +20 分，只有一次機會。</p><p>' + esc(quiz.q) + '</p><div class="choices" id="quiz">' + opts + '</div><div id="qfb"></div>' +
      '<div class="actions"><button class="primary" id="go" disabled>去下診斷</button></div></div></div>');
    bindCheckVisual(ck);
    bindNotes();
    on("#quiz button", function () {
      if (P.checkTried) return;
      P.checkTried = true;
      var i = +this.getAttribute("data-i");
      P.checkOK = i === quiz.answer;
      var picked = this;
      $$("#quiz button").forEach(function (b, j) { b.disabled = true; if (j === quiz.answer) b.classList.add("sel"); else if (b !== picked) b.classList.add("gone"); else b.classList.add("mine"); });
      if (P.checkOK) FX.burst(picked, "ok"); else { FX.shake(picked); FX.flash("bad"); }
      $("#qfb").innerHTML = '<div class="fb ' + (P.checkOK ? "ok" : "bad") + '">' + (P.checkOK ? "✅ 答對了！" : "❌ 正確答案是「" + esc(quiz.options[quiz.answer]) + "」。") + "<br>" + esc(quiz.explain) + "</div>";
      $("#go").disabled = false;
    });
    on("#go", function () { go("dx"); });
  }

  function renderCheckVisual(ck) {
    switch (ck.type) {
      case "pupil": return pupilSVG(ck);
      case "ruler": return rulerTable(ck);
      case "brainmap": return brainMapSVG();
      case "knee": return kneeSVG();
      case "sense": return senseTable(ck);
      case "table": return infoTable(ck);
      case "height": return heightChart(ck);
      case "calcium": return calciumView(ck);
      case "glucose": return glucoseChart(ck);
      case "heart": return heartChart();
    }
    return "";
  }
  function bindCheckVisual(ck) {
    if (ck.type === "pupil") {
      on("#light", function () {
        var target = { slow: 12, none: 15 }[ck.patient] || 6;
        var dur = ck.patient === "slow" ? 1800 : 500;
        animR($("#pupN"), 15, 6, 500);
        animR($("#pupP"), 15, target, dur);
        $("#beam1").setAttribute("opacity", "0.5"); $("#beam2").setAttribute("opacity", "0.5");
        setTimeout(function () { var b1 = $("#beam1"), b2 = $("#beam2"); if (b1) b1.setAttribute("opacity", "0"); if (b2) b2.setAttribute("opacity", "0"); }, 2200);
        setTimeout(function () { var a = $("#pupN"), b = $("#pupP"); if (a) a.setAttribute("r", 15); if (b) b.setAttribute("r", 15); }, 2600);
      });
    }
    if (ck.type === "knee") {
      on("#hammer", function () {
        var g = $("#shin");
        g.style.transition = "transform .18s ease-out";
        g.style.transform = "rotate(-35deg)";
        setTimeout(function () { g.style.transition = "transform .4s ease-in"; g.style.transform = "rotate(0deg)"; }, 220);
      });
    }
  }
  function animR(el, from, to, dur) {
    if (!el) return;
    var t0 = null;
    function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur); el.setAttribute("r", from + (to - from) * k); if (k < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }

  function pupilSVG() {
    function eye(x, id, label) {
      return '<ellipse cx="' + x + '" cy="90" rx="70" ry="40" fill="#fff" stroke="#555" stroke-width="3"/>' +
        '<circle cx="' + x + '" cy="90" r="32" fill="#7a5230"/><circle id="' + id + '" cx="' + x + '" cy="90" r="15" fill="#111"/>' +
        '<text x="' + x + '" y="165" text-anchor="middle" font-size="20">' + label + "</text>";
    }
    return '<svg viewBox="0 0 520 180">' +
      '<polygon id="beam1" points="0,60 0,120 90,90" fill="#ffe066" opacity="0"/><polygon id="beam2" points="260,60 260,120 350,90" fill="#ffe066" opacity="0"/>' +
      eye(130, "pupN", "正常人") + eye(390, "pupP", "病人") + "</svg>" +
      '<div class="actions" style="justify-content:center"><button class="primary" id="light">🔦 照光</button></div><p class="note-demo">示意動畫</p>';
  }

  function rulerTable(ck) {
    var avg = function (a) { return Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length); };
    return '<p>受試者看到尺掉下就用手指接住，記錄接住處的刻度（公分）。數值越大，代表反應時間越長。</p>' +
      "<table><tr><th>組別</th><th>第 1 次</th><th>第 2 次</th><th>第 3 次</th><th>平均</th></tr>" +
      "<tr><td>喝酒前</td><td>" + ck.before.join("</td><td>") + "</td><td>" + avg(ck.before) + "</td></tr>" +
      "<tr><td>喝酒後</td><td>" + ck.after.join("</td><td>") + "</td><td>？</td></tr></table>" +
      '<p class="note-demo">示意數據</p>';
  }

  function brainMapSVG() {
    return '<svg viewBox="0 0 520 330" font-size="18">' +
      '<path d="M70 200 C40 120 110 40 230 35 C360 30 470 90 465 190 C460 240 420 260 380 255 L150 255 C110 255 80 235 70 200 Z" fill="#f6d9d2" stroke="#a66" stroke-width="3"/>' +
      '<path d="M215 40 C225 100 230 160 225 255 L160 255 C130 200 120 120 130 70 Z" fill="#ffd6a5" stroke="#a66"/>' +
      '<path d="M225 255 C230 160 225 100 215 40 C250 38 285 40 305 46 C300 120 300 190 290 255 Z" fill="#cde7b0" stroke="#a66"/>' +
      '<path d="M80 205 C90 160 120 150 160 160 C175 200 170 230 150 255 C110 255 85 235 80 205 Z" fill="#b5d8f2" stroke="#a66"/>' +
      '<path d="M290 255 C300 210 340 190 380 200 C400 215 395 245 380 255 Z" fill="#e3c7f2" stroke="#a66"/>' +
      '<path d="M400 120 C440 140 465 170 462 200 C440 215 410 210 395 190 C385 165 388 140 400 120 Z" fill="#fff3a3" stroke="#a66"/>' +
      '<ellipse cx="360" cy="285" rx="70" ry="32" fill="#e8b4a8" stroke="#a66"/>' +
      '<rect x="285" y="250" width="34" height="75" rx="14" fill="#d99a8c" stroke="#a66"/>' +
      '<text x="140" y="110">運動區</text><text x="230" y="120">感覺區</text><text x="88" y="215">語言區</text>' +
      '<text x="305" y="240">聽覺區</text><text x="400" y="175">視覺區</text>' +
      '<text x="372" y="292">小腦</text><text x="250" y="318">腦幹</text>' +
      '<text x="20" y="30" font-size="15" fill="#666">← 臉的方向</text></svg><p class="note-demo">大腦左側面示意圖（區域位置為簡化示意）</p>';
  }

  function infoTable(ck) {
    return '<table class="sense"><tr>' + ck.head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr>" +
      ck.rows.map(function (r) { return '<tr class="' + (r[3] === false ? "lost" : "") + '"><td>' + r[0] + "</td><td><b>" + r[1] + "</b></td><td>" + r[2] + "</td></tr>"; }).join("") + "</table>";
  }
  function senseTable(ck) {
    var mark = function (v) { return v === null ? '<span class="muted">（不用測）</span>' : v ? '<b class="ok-t">✓ 正常</b>' : '<b class="bad-t">✗ 沒有</b>'; };
    return '<table class="sense"><tr><th>部位</th><th>輕碰有感覺嗎？</th><th>能自己動嗎？</th></tr>' +
      ck.rows.map(function (r) { return '<tr class="' + (r[1] ? "" : "lost") + '"><td>' + r[0] + "</td><td>" + mark(r[1]) + "</td><td>" + mark(r[2]) + "</td></tr>"; }).join("") + "</table>";
  }
  function kneeSVG() {
    return '<svg viewBox="30 25 360 230" style="max-width:460px">' +
      '<rect x="40" y="70" width="230" height="40" rx="8" fill="#bcd" stroke="#678"/>' + // 椅子
      '<rect x="60" y="40" width="200" height="36" rx="18" fill="#f1c7a8" stroke="#a7795a" stroke-width="2"/>' + // 大腿
      '<g id="shin" style="transform-origin:260px 58px; transform-box:view-box">' +
      '<rect x="242" y="58" width="36" height="170" rx="16" fill="#f1c7a8" stroke="#a7795a" stroke-width="2"/>' +
      '<ellipse cx="275" cy="232" rx="38" ry="14" fill="#a7795a"/></g>' +
      '<circle cx="262" cy="62" r="20" fill="#f6d5bd" stroke="#a7795a" stroke-width="2"/>' +
      '<text x="290" y="100" font-size="16">膝蓋下方</text></svg>' +
      '<div class="actions" style="justify-content:center"><button class="primary" id="hammer">🔨 敲膝蓋下方</button></div><p class="note-demo">示意動畫</p>';
  }

  function calciumView(ck) {
    var min = 5, max = 12, W = 460;
    var x = function (v) { return 30 + (v - min) / (max - min) * W; };
    return "<table><tr><th>檢驗項目</th><th>病人數值</th><th>正常範圍（示意）</th></tr><tr><td>血鈣</td><td><b>" + ck.value.toFixed(1) + "</b> mg/dL</td><td>" + ck.lo + "～" + ck.hi + " mg/dL</td></tr></table>" +
      '<svg viewBox="0 0 520 110" font-size="15"><rect x="30" y="40" width="' + W + '" height="24" fill="#eee" rx="6"/>' +
      '<rect x="' + x(ck.lo) + '" y="40" width="' + (x(ck.hi) - x(ck.lo)) + '" height="24" fill="#bfe5c9"/>' +
      '<text x="' + ((x(ck.lo) + x(ck.hi)) / 2) + '" y="57" text-anchor="middle">正常範圍</text>' +
      '<polygon points="' + x(ck.value) + ",68 " + (x(ck.value) - 9) + ",88 " + (x(ck.value) + 9) + ',88" fill="#c0392b"/>' +
      '<text x="' + x(ck.value) + '" y="106" text-anchor="middle" fill="#c0392b">病人 ' + ck.value + "</text>" +
      [5, 6, 7, 8, 9, 10, 11, 12].map(function (v) { return '<text x="' + x(v) + '" y="32" text-anchor="middle" fill="#666">' + v + "</text>"; }).join("") +
      '</svg><p class="note-demo">示意數值</p>';
  }

  /* 通用折線圖 */
  function lineChart(o) {
    var W = 640, H = 360, L = 70, R = 20, T = 20, B = 64;
    var X = function (v) { return L + (v - o.xMin) / (o.xMax - o.xMin) * (W - L - R); };
    var Y = function (v) { return T + (1 - (v - o.yMin) / (o.yMax - o.yMin)) * (H - T - B); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" font-size="19">';
    if (o.band) s += '<rect x="' + L + '" y="' + Y(o.band.hi) + '" width="' + (W - L - R) + '" height="' + (Y(o.band.lo) - Y(o.band.hi)) + '" fill="#d9f0de"/>' +
      '<text x="' + (W - R - 6) + '" y="' + (Y(o.band.hi) + 18) + '" text-anchor="end" fill="#2f7a45">' + o.band.label + "</text>";
    if (o.area) {
      var up = o.area.hi.map(function (p) { return X(p[0]) + "," + Y(p[1]); });
      var dn = o.area.lo.slice().reverse().map(function (p) { return X(p[0]) + "," + Y(p[1]); });
      s += '<polygon points="' + up.concat(dn).join(" ") + '" fill="#d9f0de"/>';
    }
    o.yTicks.forEach(function (v) { s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e3ebe9"/><text x="' + (L - 8) + '" y="' + (Y(v) + 5) + '" text-anchor="end" fill="#555">' + v + "</text>"; });
    o.xTicks.forEach(function (t) { s += '<text x="' + X(t[0]) + '" y="' + (H - B + 22) + '" text-anchor="middle" fill="#555">' + t[1] + "</text>"; });
    s += '<line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#888"/><line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="#888"/>';
    s += '<text x="' + ((L + W - R) / 2) + '" y="' + (H - 8) + '" text-anchor="middle" fill="#333">' + o.xLabel + "</text>";
    s += '<text x="16" y="' + ((T + H - B) / 2) + '" text-anchor="middle" fill="#333" transform="rotate(-90 16 ' + ((T + H - B) / 2) + ')">' + o.yLabel + "</text>";
    (o.marks || []).forEach(function (m) { s += '<line x1="' + X(m[0]) + '" x2="' + X(m[0]) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#999" stroke-dasharray="4 4"/><text x="' + (X(m[0]) + 4) + '" y="' + (T + 14) + '" fill="#666" font-size="14">' + m[1] + "</text>"; });
    o.lines.forEach(function (ln) {
      s += '<polyline fill="none" stroke="' + ln.color + '" stroke-width="' + (ln.w || 4) + '"' + (ln.dash ? ' stroke-dasharray="8 6"' : "") + ' points="' + ln.pts.map(function (p) { return X(p[0]) + "," + Y(p[1]); }).join(" ") + '"/>';
      if (ln.dots) ln.pts.forEach(function (p) { s += '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="6" fill="' + ln.color + '"/>'; });
    });
    s += "</svg>";
    var legend = o.lines.filter(function (l) { return l.label; }).map(function (l) {
      return '<span style="display:inline-flex;align-items:center;gap:6px;margin-right:16px"><svg width="34" height="10" style="display:inline;margin:0"><line x1="0" x2="34" y1="5" y2="5" stroke="' + l.color + '" stroke-width="4"' + (l.dash ? ' stroke-dasharray="8 6"' : "") + "/></svg>" + l.label + "</span>";
    }).join("");
    return s + '<div class="small" style="text-align:center">' + legend + '</div><p class="note-demo">示意圖，數值僅供教學</p>';
  }

  function heightChart(ck) {
    var p3 = [[2, 82], [4, 96], [6, 108], [8, 118], [10, 127], [12, 137]];
    var p50 = [[2, 88], [4, 103], [6, 116], [8, 127], [10, 138], [12, 150]];
    var p97 = [[2, 94], [4, 111], [6, 125], [8, 137], [10, 150], [12, 164]];
    var html = lineChart({
      xMin: 2, xMax: 12, yMin: 70, yMax: 190, xLabel: "年齡（歲）", yLabel: "身高（公分）",
      xTicks: [2, 4, 6, 8, 10, 12].map(function (v) { return [v, v]; }), yTicks: [70, 90, 110, 130, 150, 170, 190],
      area: { lo: p3, hi: p97 },
      lines: [{ pts: p50, color: "#5aa36e", dash: true, w: 3, label: "同齡平均" }, { pts: ck.series, color: "#c0392b", dots: true, label: "病人" }]
    });
    html = '<p class="small">淺綠色區域是同齡兒童身高的正常範圍（課本延伸）。</p>' + html;
    if (ck.iq) {
      html += '<h3>學習能力測驗（示意）</h3><svg viewBox="0 0 520 120" font-size="16">' +
        '<text x="10" y="40">同齡平均</text><rect x="110" y="22" width="300" height="26" fill="#5aa36e"/><text x="418" y="41">100</text>' +
        '<text x="10" y="90">病人</text><rect x="110" y="72" width="' + (300 * ck.iq / 100) + '" height="26" fill="#c0392b"/><text x="' + (118 + 300 * ck.iq / 100) + '" y="91">' + ck.iq + "</text></svg>";
    }
    return html;
  }

  function glucoseChart(ck) {
    var normal = [[0, 90], [0.5, 135], [1, 125], [1.5, 110], [2, 100], [2.5, 95], [3, 90]];
    if (ck.curve === "low") {
      var low = [[7, 118], [7.5, 112], [8, 106], [8.5, 100], [9, 94], [9.5, 88], [10, 80], [10.5, 50]];
      return lineChart({
        xMin: 7, xMax: 10.5, yMin: 20, yMax: 180, xLabel: "時間", yLabel: "血糖（mg/dL）",
        xTicks: [[7, "7:00"], [8, "8:00"], [9, "9:00"], [10, "10:00"], [10.5, "10:30"]], yTicks: [20, 60, 100, 140, 180],
        band: { lo: 70, hi: 140, label: "正常範圍" }, marks: [[7, "打胰島素、沒吃早餐"], [10, "體育課跑步"]],
        lines: [{ pts: low, color: "#c0392b", dots: true, label: "病人" }]
      });
    }
    var pat = ck.curve === "diabetes" ? [[0, 150], [0.5, 240], [1, 270], [1.5, 250], [2, 220], [2.5, 200], [3, 185]]
      : [[0, 88], [0.5, 132], [1, 128], [1.5, 112], [2, 102], [2.5, 94], [3, 89]];
    return lineChart({
      xMin: 0, xMax: 3, yMin: 40, yMax: 300, xLabel: "吃飯後經過的時間（小時）", yLabel: "血糖（mg/dL）",
      xTicks: [[0, 0], [0.5, 0.5], [1, 1], [1.5, 1.5], [2, 2], [2.5, 2.5], [3, 3]], yTicks: [40, 100, 160, 220, 280],
      band: { lo: 70, hi: 140, label: "正常範圍" },
      lines: [{ pts: normal, color: "#5aa36e", dash: true, w: 3, label: "正常人" }, { pts: pat, color: "#c0392b", dots: true, label: "病人" }]
    });
  }

  function heartChart() {
    var pts = [[0, 75], [10, 78], [15, 108], [20, 125], [25, 112], [30, 95], [40, 80], [50, 76], [60, 75]];
    return lineChart({
      xMin: 0, xMax: 60, yMin: 50, yMax: 140, xLabel: "時間", yLabel: "心跳（次／分）",
      xTicks: [[0, "8:00"], [10, "8:10"], [20, "8:20"], [30, "8:30"], [40, "8:40"], [50, "8:50"], [60, "9:00"]], yTicks: [50, 70, 90, 110, 130],
      marks: [[20, "發考卷、開始作答"]],
      lines: [{ pts: pts, color: "#c0392b", dots: true, label: "病人心跳" }]
    });
  }

  /* ---------- 診斷 ---------- */
  function stepDx() { if (S.mode === "intro") dxIntro(); else dxAdv(); }

  /* 入門版：答案換成新圖的位置（大腦不分左右，只有「要分左右」的病例才問哪一邊） */
  function introAnswers(c) {
    var l = c.dxIntro, side = (l.indexOf("cerL") >= 0) !== (l.indexOf("cerR") >= 0) && l.indexOf("p_brain") < 0;
    var out = [];
    l.forEach(function (id) {
      var n = id;
      if (!side && (id === "cerL" || id === "cerR" || id === "p_brain")) n = "brain";
      if (id === "cord") n = "p_cordup";
      if (out.indexOf(n) < 0) out.push(n);
    });
    return { ids: out, side: side };
  }
  function nerveDiagram() {
    // 底圖：images/nerve-map.jpg（1731×909）。透明的點選區＋中文標籤疊在上面。
    var T = "rgba(255,255,255,0.01)";
    function tag(x, y, t, anchor) {
      var w = t.length * 42 + 44, x0 = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
      return '<rect x="' + x0 + '" y="' + (y - 42) + '" width="' + w + '" height="60" rx="30" fill="#fff" stroke="#4b7d76" stroke-width="3"/>' +
        '<text x="' + (x0 + w / 2) + '" y="' + (y + 2) + '" text-anchor="middle" font-size="40" font-weight="700" fill="#24433f">' + t + "</text>";
    }
    function lead(x1, y1, x2, y2) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#4b7d76" stroke-width="3"/><circle cx="' + x2 + '" cy="' + y2 + '" r="7" fill="#4b7d76"/>'; }
    function boxHit(id, x1, x2, label) {
      return '<g class="hit" data-id="' + id + '"><rect x="' + x1 + '" y="676" width="' + (x2 - x1) + '" height="222" rx="30" fill="' + T + '" stroke="none"/>' + tag((x1 + x2) / 2, 955, label, "middle") + "</g>";
    }
    return '<svg class="nmap" viewBox="0 0 1731 1000" font-family="inherit">' +
      '<image href="images/nerve-map.jpg" x="0" y="0" width="1731" height="909"/>' +
      '<g class="hit" data-id="brain"><path d="M500 250 L560 120 L700 40 L850 10 L1000 30 L1130 110 L1195 230 L1190 330 L1120 345 L1000 335 L905 372 L800 382 L760 440 L680 410 L600 362 L520 320 Z" fill="' + T + '" stroke="none"/>' + lead(420, 190, 560, 230) + tag(420, 205, "大腦", "end") + "</g>" +
      '<g class="hit" data-id="cerebellum"><ellipse cx="1030" cy="428" rx="118" ry="92" fill="' + T + '" stroke="none"/>' + lead(1260, 440, 1120, 430) + tag(1260, 455, "小腦") + "</g>" +
      '<g class="hit" data-id="brainstem"><path d="M796 392 L912 372 L928 440 L902 532 L838 532 L812 452 Z" fill="' + T + '" stroke="none"/>' + lead(620, 455, 820, 455) + tag(620, 470, "腦幹", "end") +
      '</g>' +
      '<g class="hit" data-id="p_cordup"><rect x="828" y="536" width="74" height="142" rx="16" fill="' + T + '" stroke="none"/>' + lead(1000, 590, 885, 600) + tag(1000, 590, "脊髓：和腦之間的傳導") + "</g>" +
      boxHit("p_receptor", 10, 333, "受器") + boxHit("p_sensory", 358, 688, "感覺神經元") + boxHit("p_cordcenter", 718, 1012, "脊髓（反射中樞）") +
      boxHit("p_motor", 1043, 1373, "運動神經元") + boxHit("p_effector", 1400, 1725, "動器（肌肉）") +
      "</svg>";
  }

  function dxIntro() {
    var ans = introAnswers(P.c);
    var askSide = ans.side && P.pick === "brain";
    var ready = P.pick && (!askSide || P.side);
    var sideBtn = function (v, t) { return '<button data-side="' + v + '" class="' + (P.side === v ? "sel" : "") + '">' + t + "</button>"; };
    h(stepsBar() + patientCard() +
      '<div class="split dx-split"><div class="card"><h2>神經系統圖</h2>' +
      '<div class="diagram-wrap fitdiag">' + nerveDiagram() + "</div></div>" +
      '<div class="card"><h2>下診斷</h2><p>哪裡出了問題？在圖上點出位置。</p>' +
      '<div class="picked-box">你選的位置<b id="pickName">' + (P.pick ? (askSide && P.side ? SPOT_NAME[P.side] : SPOT_NAME[P.pick]) : "還沒選") + "</b></div>" +
      '<div class="actions" id="sideWrap" style="justify-content:flex-start;margin:0 0 8px' + (askSide ? "" : ";display:none") + '"><button id="sideBtn">' + (P.side ? "改選左右邊" : "選大腦的哪一邊") + "</button></div>" +
      '<div id="dxfb"></div><div class="actions"><button class="primary" id="submit"' + (ready ? "" : " disabled") + ">確定診斷</button></div></div></div>");
    if (P.pick) $$('.hit[data-id="' + P.pick + '"]').forEach(function (g) { g.classList.add("picked"); });
    if (P.lastMsg) showDxMsg(P.lastMsg);
    bindNotes();
    function askSideModal() {
      var m = modal('<h2>是大腦的哪一邊？</h2><p>這位病人還要選出是大腦的哪一個半球。</p><div class="grid2 side-pick">' + sideBtn("cerL", "左半球") + sideBtn("cerR", "右半球") + "</div>");
      Array.prototype.forEach.call(m.el.querySelectorAll("[data-side]"), function (b) {
        b.addEventListener("click", function () { P.side = b.getAttribute("data-side"); m.close(); refresh(); });
      });
    }
    function refresh() {
      askSide = ans.side && P.pick === "brain";
      $$(".hit").forEach(function (g) { g.classList.toggle("picked", g.getAttribute("data-id") === P.pick); });
      $("#pickName").textContent = P.pick ? (askSide && P.side ? SPOT_NAME[P.side] : SPOT_NAME[P.pick]) : "還沒選";
      $("#sideWrap").style.display = askSide ? "" : "none";
      $("#sideBtn").textContent = P.side ? "改選左右邊" : "選大腦的哪一邊";
      $("#submit").disabled = !(P.pick && (!askSide || P.side));
    }
    on(".hit", function () {
      var id = this.getAttribute("data-id");
      if (id !== P.pick) { P.pick = id; P.side = null; }
      refresh();
      if (ans.side && id === "brain" && !P.side) askSideModal();
    });
    on("#sideBtn", askSideModal);
    on("#submit", function () {
      var pick = askSide ? P.side : P.pick;
      var ok = ans.ids.indexOf(pick) >= 0;
      P.answerText = SPOT_NAME[pick];
      gradeDx(ok, ok ? "" : "「" + SPOT_NAME[pick] + "」不對。提示：" + P.c.hint);
    });
  }

  function cluesCard() { return ""; }
  function bindNotes() {
    on("#notesBtn", function () {
      modal("<h2>📝 問診紀錄</h2>" + (P.asked.length ? '<ul class="notes">' + P.asked.map(function (i) { var q = P.c.questions[i]; return "<li><b>" + esc(q.q) + "</b><br>" + esc(q.a) + "</li>"; }).join("") + "</ul>" : "<p>沒有問任何問題。</p>"));
    });
  }
  function modal(inner, onClose) {
    var ov = document.createElement("div");
    ov.className = "modal-ov";
    ov.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + inner + '<button class="modal-x" aria-label="關閉">✕</button></div>';
    document.body.appendChild(ov);
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); if (onClose) onClose(); }
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    ov.querySelector(".modal-x").addEventListener("click", close);
    return { el: ov, close: close };
  }
  function showDxMsg(msg) {
    var el = $("#dxfb");
    if (el) el.innerHTML = '<div class="fb bad">❌ ' + esc(msg) + "<br>還有 " + (3 - P.dxTries) + " 次機會。</div>";
  }

  function dxAdv() {
    var a = P.adv || (P.adv = { system: null, reason: null, organ: null, spot: null, level: null });
    var page = P.advPage || 0;
    var lastPage = a.system === "endo" ? 3 : 2;
    var why = P.c.why;
    if (why && !P.whyOpts) P.whyOpts = shuffle([["ok", why.ok], ["n0", why.no[0]], ["n1", why.no[1]]]);
    var btn = function (k, v, label) { return '<button data-k="' + k + '" data-v="' + v + '" class="' + (a[k] === v ? "sel" : "") + '">' + label + "</button>"; };
    var orgName = function (id) { return (window.ORGANS.filter(function (o) { return o.id === id; })[0] || {}).name; };
    var body, can;
    if (page === 0) {
      body = "<h3>① 這是哪個系統的問題？</h3><div class=\"grid2\">" + btn("system", "neuro", "🧠 神經系統") + btn("system", "endo", "🧪 內分泌系統") + "</div>" +
        (why ? "<h3>② 哪一條線索最能幫你找到問題？</h3><div class=\"choices\">" + P.whyOpts.map(function (o) { return btn("reason", o[0], esc(o[1])); }).join("") + "</div>" : "");
      can = a.system && (a.reason || !why);
    } else if (page === 1) {
      var grp = function (sys, title, cls) {
        return '<div class="organ-group ' + cls + '"><h4>' + title + '</h4><div class="organ-grid">' +
          window.ORGANS.filter(function (o) { return ORGAN_SYS[o.id] === sys; }).map(function (o) { return btn("organ", o.id, o.name); }).join("") + "</div></div>";
      };
      body = '<h3>③ 出問題的是哪個構造？</h3><p class="muted small">先選名稱，下一步再到圖上找出它的位置。</p>' +
        (P.c.path ? '<div class="path-box"><b>🔀 想一想訊息走哪條路：</b>' + P.c.path.map(function (r) { return '<div class="path-row"><span class="path-lab">' + r[0] + '</span>' + r[1].map(function (x) { return "<i>" + x + "</i>"; }).join('<span class="arr">→</span>') + "</div>"; }).join("") + "</div>" : "") +
        grp("neuro", "🧠 神經系統", "og-neuro") + grp("endo", "🧪 內分泌系統", "og-endo");
      can = !!a.organ;
    } else if (page === 2) {
      body = '<h3>④ 「' + orgName(a.organ) + '」在哪裡？</h3><p class="muted small">在圖上點出它的位置。</p><div class="diagram-wrap fitdiag" id="bmap">' + window.ClinicArt.bodyMap(null, a.spotXY) + "</div>";
      can = !!a.spot;
    } else {
      body = "<h3>⑤ 激素的量怎麼了？</h3><div class=\"choices\">" + btn("level", "more", LEVEL_NAME.more) + btn("level", "less", LEVEL_NAME.less) + btn("level", "temp", LEVEL_NAME.temp) + btn("level", "inject", LEVEL_NAME.inject) + "</div>";
      can = !!a.level;
    }
    // 上方流程圖：做到哪一步、前面選了什麼
    var whyText = "";
    if (why && a.reason) P.whyOpts.forEach(function (o) { if (o[0] === a.reason) whyText = o[1]; });
    var flow = [
      ["系統", 0, a.system ? SYSTEM_NAME[a.system] : ""],
      ["線索", 0, whyText],
      ["構造", 1, a.organ ? orgName(a.organ) : ""],
      ["位置", 2, a.spot ? "已點選 ✓" : ""]
    ];
    if (!why) flow.splice(1, 1);
    if (a.system === "endo") flow.push(["激素量", 3, a.level ? LEVEL_NAME[a.level] : ""]);
    var flowHTML = '<div class="dxflow">' + flow.map(function (f, i) {
      var st = f[1] === page ? "on" : f[1] < page ? "done" : "";
      return (i ? '<span class="dxflow-arr">›</span>' : "") + '<div class="dxflow-step ' + st + '"><span class="dxflow-lab">' + (i + 1) + " " + f[0] + "</span>" +
        '<span class="dxflow-val"' + (f[0] === "位置" ? ' id="sumSpot"' : "") + ">" + esc(f[2] || "—") + "</span></div>";
    }).join("") + "</div>";
    h(stepsBar() + patientCard() + flowHTML +
      '<div class="card wizard' + (page === 2 ? " has-map" : "") + '">' + body +
      '<div id="dxfb"></div><div class="actions">' + (page > 0 ? '<button id="prev">← 上一步</button>' : "") +
      (page < lastPage ? '<button class="primary" id="next"' + (can ? "" : " disabled") + ">下一步 →</button>" : '<button class="primary" id="submit"' + (can ? "" : " disabled") + ">確定診斷</button>") +
      "</div></div>");
    if (P.lastMsg) showDxMsg(P.lastMsg);
    bindNotes();
    on("[data-k]", function () {
      var k = this.getAttribute("data-k");
      if (k === "organ" && a.organ !== this.getAttribute("data-v")) { a.spot = null; a.spotXY = null; }
      a[k] = this.getAttribute("data-v");
      if (a.system !== "endo") a.level = null;
      var y = window.scrollY; dxAdv(); window.scrollTo(0, y);
    });
    var map = $("#bmap svg");
    if (map) map.addEventListener("click", function (e) {
      var pt = map.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var p = pt.matrixTransform(map.getScreenCTM().inverse());
      var id = window.ClinicArt.nearestSpot(p.x, p.y);
      a.spot = id || "none";
      a.spotXY = [Math.round(p.x), Math.round(p.y)];
      var mk = map.querySelector("#mk"); if (mk) mk.innerHTML = window.ClinicArt.markSVG(a.spotXY);
      var cell = $("#sumSpot"); if (cell) cell.textContent = "已點選 ✓";
      var nb = $("#next") || $("#submit"); if (nb) nb.disabled = false;
    });
    on("#prev", function () { P.advPage = page - 1; dxAdv(); });
    var d = P.c.dxAdv;
    function pageMsg(k) {
      if (k === 0) {
        if (a.system !== d.system) return "① 系統選錯了。想想看：問題出在腦、脊髓、神經元這些傳遞訊息的構造，還是分泌激素的腺體？";
        if (why && a.reason !== "ok") return "② 系統對了，但你選的線索不是最關鍵的。找一找：哪一條最能說明是哪裡出了問題？";
      }
      if (k === 1 && a.organ !== d.organ) return "③ 構造選錯了。提示：" + P.c.hint;
      if (k === 2 && a.spot !== d.organ) return "④ 構造名稱對了，但位置點錯了。再找找「" + orgName(d.organ) + "」在身體的哪裡。";
      if (k === 3 && a.level !== d.level) return "⑤ 激素的量不對。提示：" + P.c.hint;
      return "";
    }
    function answerText() { return SYSTEM_NAME[a.system] + "・" + orgName(a.organ) + (a.level ? "・" + LEVEL_NAME[a.level] : ""); }
    on("#next", function () {
      var msg = pageMsg(page);
      if (msg) { P.answerText = answerText(); gradeDx(false, msg); return; }
      P.lastMsg = ""; P.advPage = page + 1; dxAdv();
    });
    on("#submit", function () {
      var msg = pageMsg(page);
      P.answerText = answerText();
      gradeDx(!msg, msg);
    });
  }

  function gradeDx(ok, msg) {
    P.dxTries++;
    var table = P.c.check ? [50, 30, 10] : [70, 42, 14];
    if (ok) {
      P.dxScore = table[P.dxTries - 1];
      P.dxOK = true; P.lastMsg = "";
      go("explain");
      return;
    }
    if (P.dxTries >= 3) {
      P.dxScore = 0; P.dxOK = false; P.lastMsg = "";
      go("explain");
      return;
    }
    P.lastMsg = msg;
    if (S.mode === "adv") dxAdv(); else showDxMsg(msg);
    var el = $("#dxfb"); if (el) el.scrollIntoView({ block: "center" });
    FX.flash("bad"); FX.shake(el && el.firstChild);
  }

  function correctText() {
    var c = P.c;
    if (S.mode === "intro") {
      return introAnswers(c).ids.map(function (id) { return SPOT_NAME[id]; }).join(" 或 ");
    }
    var d = c.dxAdv;
    var orgName = window.ORGANS.filter(function (o) { return o.id === d.organ; })[0].name;
    return SYSTEM_NAME[d.system] + "・" + orgName + (d.level ? "・" + LEVEL_NAME[d.level] : "");
  }

  /* ---------- 解說 ---------- */
  function stepExplain() {
    var c = P.c;
    var nAsk = P.asked.length;
    var qScore = P.dxOK ? Math.max(0, 30 - 6 * nAsk) : 0;
    var ckScore = c.check && P.checkOK ? 20 : 0;
    var score = qScore + ckScore + P.dxScore;
    var stars = starsOf(score);
    if (!P.recorded) {
      P.recorded = true;
      S.results.push({ id: c.id, name: c.name, answer: P.answerText, ok: P.dxOK, score: score, stars: stars, concept: c.concept, section: c.section });
      var book = load("clinic_book", {});
      book[c.id] = Math.max(book[c.id] || 0, stars);
      save("clinic_book", book);
      var best = load("clinic_best", {});
      best[c.id] = Math.max(best[c.id] || 0, score);
      save("clinic_best", best);
      syncCloud();
    }
    var isLastOfPair = P.pair && P.pair.sub === 1;
    var nextLabel = P.pair && P.pair.sub === 0 ? "看病人 B" : isLastOfPair ? "看兩位的比較" : S.results.length >= S.total ? "看看診報告" : "下一位病人";
    var chips = '<div class="chips"><span>💬 問診：問了 ' + nAsk + " 題 <b>+" + qScore + "</b></span>" +
      (c.check ? "<span>📈 讀圖：" + (P.checkOK ? "答對" : "答錯") + " <b>+" + ckScore + "</b></span>" : "") +
      "<span>🩺 診斷：" + (P.dxOK ? "第 " + P.dxTries + " 次答對" : "沒有答對") + " <b>+" + P.dxScore + "</b></span></div>";
    h(stepsBar() +
      '<div class="split explain-split"><div class="card"><div class="result-head"><div class="row" style="flex-wrap:nowrap;gap:14px">' + av(c.id, "sm") + '<div><h2 style="margin:0">' + (P.dxOK ? "✅ 診斷正確！" : "📋 正確診斷") + "</h2>" +
      "<p><b>" + esc(c.name) + "</b>" + (c.ext ? '<span class="tag">課本延伸</span>' : "") + "</p></div></div>" +
      '<div class="score-box' + (P.fxDone ? "" : " pop") + '"><div class="score-big" id="scoreNum">' + score + '</div><div class="muted small">分</div>' + starHTML(stars) + "</div></div>" +
      '<p class="small">正確答案：<b>' + esc(correctText()) + "</b>" + (P.dxOK ? "" : "<br>你的答案：" + esc(P.answerText || "")) + "</p>" + chips + "</div>" +
      '<div class="card rx"><h3 style="margin-top:0">推理說明</h3><p>' + esc(c.explain) + '</p><div class="fb info">🎯 會考提醒：' + esc(c.tip) + '</div><p class="muted small">課本對應：' + c.section + "</p>" +
      '<div class="actions next-row"><button class="primary big" id="next">' + nextLabel + "</button></div></div></div>");
    var res = $(".result-head .avatar");
    if (res) res.classList.add(P.dxOK ? "happy" : "sad");
    if (!P.fxDone) {
      P.fxDone = true;
      FX.countUp($("#scoreNum"), score);
      if (P.dxOK) setTimeout(function () { var sb = $(".score-box"); if (!sb) return; FX.burst(sb, "star"); if (stars === 3) FX.confetti(60); }, 450);
    }
    on("#next", function () {
      if (P.pair && P.pair.sub === 0) {
        P.pair.sub = 1;
        startPatient(window.PAIRS[P.pair.pid].ids[1], P.pair);
      } else if (isLastOfPair) {
        renderCompare(P.pair);
      } else {
        S.qi++; nextSlot();
      }
    });
  }

  function renderCompare(slot) {
    var pr = window.PAIRS[slot.pid];
    var rs = S.results.slice(-2);
    h('<div class="card"><h2>🔍 比一比：' + esc(pr.title) + "</h2>" +
      '<div class="grid2">' + pr.ids.map(function (id, i) {
        var c = window.CASES[id];
        return '<div class="card" style="margin:0;text-align:center"><div style="display:flex;justify-content:center">' + av(id) + '</div><p style="text-align:center"><b>病人 ' + "AB"[i] + "：" + esc(c.name) + "</b><br>" + starHTML(rs[i] ? rs[i].stars : 0) + "</p></div>";
      }).join("") + "</div>" +
      '<div class="fb info">' + esc(pr.compare) + "</div></div>" +
      '<div class="actions"><button class="primary" id="next">' + (S.qi + 1 >= S.queue.length ? "看看診報告" : "下一位病人") + "</button></div>");
    on("#next", function () { S.qi++; nextSlot(); });
  }

  /* ---------- 看診報告 ---------- */
  function renderReport() {
    statusEl.textContent = MODE_NAME[S.mode] + "｜看診結束";
    var rs = S.results;
    var total = rs.reduce(function (a, r) { return a + r.score; }, 0);
    var avg = Math.round(total / rs.length);
    var starSum = rs.reduce(function (a, r) { return a + r.stars; }, 0);
    var title = avg >= 90 ? "主治醫師" : avg >= 75 ? "住院醫師" : avg >= 60 ? "實習醫師" : "見習醫學生";
    var d = new Date();
    var dateStr = d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    var seenC = {};
    var review = rs.filter(function (r) { if (r.stars > 1 || seenC[r.concept]) return false; seenC[r.concept] = 1; return true; });
    var p = S.player || {};
    h('<div class="report"><div class="head"><div class="row" style="flex-wrap:nowrap">' + (CFG.logo ? '<img class="logo" src="' + esc(CFG.logo) + '" alt="">' : "") +
      '<div><div class="muted small">' + esc(CFG.school ? CFG.school + "・生物診療室" : "生物診療室") + "</div><h1>看診報告</h1>" +
      '<div class="meta"><span>座號 <b>' + esc(p.seat || "＿＿") + "</b></span><span>醫師 <b>" + esc(p.name || "＿＿＿") + "</b></span><span>" + MODE_NAME[S.mode] + "</span><span>" + dateStr + "</span></div></div></div>" +
      '<div class="head-right"><div class="sum"><div><small>平均</small><b>' + avg + "</b></div><div><small>星星</small><b>" + starSum + "/" + rs.length * 3 + '</b></div></div><div class="stamp"><div style="font-size:13px">評定</div><div>' + title + "</div></div></div></div>" +
      '<table class="small rtable"><tr><th>#</th><th>病例</th><th>你的診斷</th><th>結果</th><th>分數</th><th>星等</th></tr>' +
      rs.map(function (r, i) {
        return "<tr><td>" + (i + 1) + '</td><td class="l">' + esc(r.name) + '</td><td class="l">' + esc(r.answer || "") + "</td><td>" + (r.ok ? "✅" : "❌") + "</td><td>" + r.score + '</td><td class="st">' + "★".repeat(r.stars) + "☆".repeat(3 - r.stars) + "</td></tr>";
      }).join("") + "</table>" +
      '<div class="review"><b>📌 需要複習：</b>' + (review.length ? review.map(function (r) { return "<span>" + esc(r.concept) + "（" + r.section + "）</span>"; }).join("") : "全部病人都拿到 2 顆星以上，太棒了！") + "</div>" +
      "</div>" +
      '<div class="actions"><span class="muted small" style="margin-right:auto">📸 請截圖這個畫面交給老師</span><button id="book">📒 我的病歷本</button><button class="primary" id="again">再玩一次</button></div>');
    var mode = S.mode;
    var stamp = $(".stamp"); if (stamp) stamp.classList.add("slam");
    if (avg >= 75) setTimeout(function () { if ($(".report")) FX.confetti(110); }, 650);
    on("#again", function () { startGame(mode); });
    on("#book", renderBook);
  }

  /* ---------- 遊戲說明（可翻頁） ---------- */
  var HELP = [
    { img: "images/help-1.jpg", t: "① 聽主訴、問診", d: "先看病人說了什麼。想知道更多，就點問題來問。<b>每問 1 題扣 6 分</b>，線索夠了就往下。" },
    { img: "images/help-2.jpg", t: "② 做檢查", d: "有些病人要做檢查。看懂圖表後，回答 1 題讀圖小題。<b>答對 +20 分，只有一次機會。</b>" },
    { img: "images/help-3.jpg", t: "③ 下診斷", d: "入門版：在神經系統圖上<b>點出出問題的位置</b>。進階版：一步一步選系統、關鍵線索、構造名稱，再到圖上點出位置。答錯可以再試，最多 3 次。" },
    { img: "images/help-4.jpg", t: "④ 看解說", d: "看你的分數和推理說明。<b>黃色框是會考常考的重點</b>，看過的病人會收進病歷本。" },
    { rules: true, t: "⑤ 怎麼拿高分？", d: "每位病人滿分 100 分，由三個部分加起來。" }
  ];
  function rulesHTML() {
    return '<div class="rules">' +
      '<div class="rule"><div class="rule-top"><span>下診斷</span><b>50</b></div><ul><li>第 1 次答對：50</li><li>第 2 次答對：30</li><li>第 3 次答對：10</li></ul></div>' +
      '<div class="rule"><div class="rule-top"><span>讀圖小題</span><b>20</b></div><ul><li>答對 20 分</li><li>只有一次機會</li></ul></div>' +
      '<div class="rule"><div class="rule-top"><span>問診</span><b>30</b></div><ul><li>從 30 分開始</li><li>每問 1 題扣 6 分</li><li>診斷沒答對就沒有</li></ul></div></div>' +
      '<p class="small">💡 不用做檢查的病人，第 1 次就答對得 70 分。</p>' +
      '<div class="star-scale"><div><span class="stars">★★★</span>90 分以上</div><div><span class="stars">★★<span class="off">★</span></span>70～89</div><div><span class="stars">★<span class="off">★★</span></span>50～69</div></div>';
  }
  function showHelp() {
    var k = 0;
    var m = modal('<div id="helpBody"></div>');
    function draw() {
      var pg = HELP[k];
      m.el.querySelector("#helpBody").innerHTML = '<h2>' + pg.t + '</h2><p>' + pg.d + "</p>" +
        (pg.rules ? rulesHTML() : '<div class="shot"><img src="' + pg.img + '" alt="' + pg.t + ' 的遊戲畫面" onerror="this.parentNode.style.display=\'none\'"></div>') +
        '<div class="pager"><button id="hp"' + (k === 0 ? " disabled" : "") + '>← 上一頁</button><span class="dots">' + HELP.map(function (x, i) { return '<i class="' + (i === k ? "on" : "") + '"></i>'; }).join("") + "</span>" +
        (k < HELP.length - 1 ? '<button class="primary" id="hn">下一頁 →</button>' : '<button class="primary" id="hn">開始玩！</button>') + "</div>";
      m.el.querySelector("#hp").onclick = function () { if (k > 0) { k--; draw(); } };
      m.el.querySelector("#hn").onclick = function () { if (k < HELP.length - 1) { k++; draw(); } else m.close(); };
    }
    draw();
  }

  /* ---------- 病歷本 ---------- */
  function renderBook(tab) {
    homeBtn.hidden = false;
    statusEl.textContent = "我的病歷本";
    tab = tab === "E" ? "E" : "N";
    var book = load("clinic_book", {});
    var seen = Object.keys(book).length, all = Object.keys(window.CASES).length;
    var ids = Object.keys(window.CASES).filter(function (id) { return id.charAt(0) === tab; });
    h('<div class="card"><div class="ask-head"><h1 style="margin:0">📒 我的病歷本</h1><span class="muted">已收集 <b>' + seen + " / " + all + "</b> 種</span></div>" +
      '<p class="muted small">點病人卡片看解說。</p>' +
      '<div class="tabs"><button data-t="N" class="' + (tab === "N" ? "on" : "") + '">🧠 神經系統（4-1）</button><button data-t="E" class="' + (tab === "E" ? "on" : "") + '">🧪 內分泌與血糖（4-2、5-3）</button></div>' +
      '<div class="book-grid">' + ids.map(function (id) {
        var c = window.CASES[id];
        if (book[id] == null) return '<div class="book-tile locked">' + av(id, "sm") + "<b>？？？</b><span class=\"muted small\">還沒看過</span></div>";
        return '<button class="book-tile" data-id="' + id + '">' + av(id, "sm") + "<b>" + esc(c.name) + "</b>" + starHTML(book[id]) + "</button>";
      }).join("") + "</div></div>" +
      '<div class="actions"><button class="primary" id="back">回首頁</button></div>');
    on(".tabs button", function () { renderBook(this.getAttribute("data-t")); });
    on(".book-tile[data-id]", function () {
      var id = this.getAttribute("data-id"), c = window.CASES[id];
      var explain = c.explain.replace(/\{S\}半身/g, "一側半身").replace(/\{O\}側/g, "另一側").replace(/\{S\}|\{O\}/g, "");
      modal('<div class="row" style="flex-wrap:nowrap">' + av(id, "sm") + "<div><h2 style=\"margin:0\">" + esc(c.name) + (c.ext ? '<span class="tag">課本延伸</span>' : "") + "</h2>" + starHTML(book[id]) + "</div></div>" +
        "<p>" + esc(explain) + '</p><div class="fb info">🎯 ' + esc(c.tip) + '</div><p class="muted small">課本對應：' + c.section + "</p>");
    });
    on("#back", renderHome);
  }

  /* 回首頁要按兩次，避免誤觸 */
  var homeArmed = false;
  homeBtn.addEventListener("click", function () {
    if (!S || homeArmed || statusEl.textContent === "我的病歷本") { homeArmed = false; homeBtn.textContent = "回首頁"; renderHome(); return; }
    homeArmed = true;
    homeBtn.textContent = "再按一次回首頁（進度會消失）";
    setTimeout(function () { homeArmed = false; homeBtn.textContent = "回首頁"; }, 3000);
  });

  if (CLOUD) {
    var hasLocal = localStorage.getItem("clinic_book") || localStorage.getItem("clinic_best");
    var startLocal = hasLocal ? cloudData() : null;
    renderHome();
    CLOUD.start({ title: "登入生物診療室", board: true, local: startLocal, merge: mergeData }).then(function (r) {
      if (r.who) {
        var d = r.data || {};
        save("clinic_book", d.book || {}); save("clinic_best", d.best || {});
        save("clinic_meta", { owner: d.__owner, t: d.__t });
        syncCloud();
      }
      if (!S) renderHome();
    }).catch(function () {});
  } else renderHome();
})();
