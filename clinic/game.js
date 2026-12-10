/* 生物診療室 遊戲程式 */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var statusEl = document.getElementById("status");
  var homeBtn = document.getElementById("homeBtn");

  var MAX_ASK = 3;
  var STEP_NAMES = { complaint: "主訴", ask: "問診", check: "檢查", dx: "診斷", explain: "解說" };
  var STEP_ORDER = ["complaint", "ask", "check", "dx", "explain"];
  var MODE_NAME = { intro: "入門版：神經科", adv: "進階版：綜合門診" };
  var SYSTEM_NAME = { neuro: "神經系統", endo: "內分泌系統" };
  var LEVEL_NAME = { more: "分泌過多", less: "分泌過少", temp: "一時增加（正常反應）", inject: "注射的激素相對過多" };
  var REASON = {
    fast: "訊息靠神經元一個接一個傳導，是傳遞的路徑（腦、脊髓、神經元）出了問題",
    slow: "訊息靠腺體分泌激素、隨血液運送，是某種激素多了或少了"
  };
  var SPOT_NAME = {
    cerL: "左腦半球", cerR: "右腦半球", cerebellum: "小腦", brainstem: "腦幹", cord: "脊髓",
    p_receptor: "受器", p_sensory: "感覺神經元", p_cordcenter: "脊髓（反射中樞）",
    p_cordup: "脊髓（和腦之間的傳導）", p_brain: "大腦", p_motor: "運動神經元", p_effector: "動器（肌肉）"
  };

  var S = null; // 一局的狀態

  /* ---------- 工具 ---------- */
  function h(html) { app.innerHTML = html; window.scrollTo(0, 0); }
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
  function starHTML(n) { var s = ""; for (var i = 0; i < 3; i++) s += i < n ? "★" : '<span class="off">★</span>'; return '<span class="stars">' + s + "</span>"; }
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
      '<div class="card"><h1>歡迎來到生物診療室</h1>' +
      '<p>你是今天值班的醫師。聽病人說明、問診、看檢查結果，找出是身體哪裡出了問題！</p>' +
      '<div class="grid2"><label class="field">座號<input type="text" id="seat" value="' + esc(p.seat) + '" inputmode="numeric"></label>' +
      '<label class="field">姓名<input type="text" id="pname" value="' + esc(p.name) + '"></label></div>' +
      '<p class="muted small">座號和姓名只存在這台平板上，會顯示在最後的看診報告。</p></div>' +
      '<div class="grid2">' +
      '<button class="mode" data-mode="intro"><b>🧠 入門版：神經科</b>課本 4-1 神經系統<br><span class="muted small">3 個診次，約 7 位病人</span></button>' +
      '<button class="mode" data-mode="adv"><b>🧪 進階版：綜合門診</b>神經＋內分泌（4-1、4-2、5-3）<br><span class="muted small">3 個診次，約 10 位病人，含雙病人比較</span></button>' +
      "</div>" +
      '<div class="actions"><button id="bookBtn">📒 我的病歷本</button>' + (CLOUD ? '<button id="rankBtn">🏆 排行榜</button>' : "") + '<span id="whoSlot"></span></div>' +
      '<div class="card small muted"><b>怎麼玩：</b>每位病人有 5 個步驟：聽主訴 → 問診（挑 ' + MAX_ASK + ' 題）→ 做檢查 → 下診斷 → 看解說。' +
      "每位病人滿分 100 分：問到 1 條關鍵線索 +15 分（共 2 條）、檢查讀圖題答對 +20 分、診斷第 1 次答對 +50 分（第 2 次 +30、第 3 次 +10）。" +
      "沒有檢查的病人，診斷第 1 次答對 +70 分。答錯可以重答。90 分以上 3 顆星、70 分以上 2 顆星、50 分以上 1 顆星。</div>"
    );
    on(".mode", function () {
      save("clinic_player", { seat: $("#seat").value.trim(), name: $("#pname").value.trim() });
      startGame(this.getAttribute("data-mode"));
    });
    on("#bookBtn", renderBook);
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
    rounds.forEach(function (r, ri) {
      var pool = shuffle(r.pool);
      // 雙病人比較：優先選前面沒出現過的病人
      if (pool.every(function (x) { return window.PAIRS[x]; })) {
        pool.sort(function (a, b) { return overlap(a) - overlap(b); });
      }
      var picked = pool.slice(0, r.pick);
      // 混入 1 位神經科病人，避免整診答案都一樣
      if (r.mix) { var m = shuffle(r.mix)[0]; picked.splice(Math.floor(Math.random() * (picked.length + 1)), 0, m); }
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
    h('<div class="card" style="text-align:center"><p class="muted">' + MODE_NAME[S.mode] + "</p><h1>" + esc(r.title) + "</h1>" +
      '<p>候診室裡有病人在等你了。</p><div class="actions" style="justify-content:center"><button class="primary" id="go">開始看診</button></div></div>');
    on("#go", nextSlot);
  }

  function renderPairIntro(slot) {
    updateStatus();
    var pr = window.PAIRS[slot.pid];
    var cards = pr.ids.map(function (id, i) {
      var c = window.CASES[id];
      return '<div class="card"><div class="patient"><div class="avatar">' + c.avatar + '</div><div><b>病人 ' + "AB"[i] + "：" + esc(c.who) + '</b><div class="bubble">' + esc(c.complaint) + "</div></div></div></div>";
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
      return '<span class="' + cls + '">' + (i + 1) + ". " + STEP_NAMES[s] + "</span>";
    }).join("") + "</div>";
  }

  function patientCard() {
    var c = P.c;
    var label = P.pair ? "病人 " + "AB"[P.pair.sub] + "：" : "";
    return '<div class="card"><div class="patient"><div class="avatar">' + c.avatar + '</div><div style="flex:1"><b>' + label + esc(c.who) + "</b>" +
      '<div class="bubble">「' + esc(c.complaint) + "」</div></div></div></div>";
  }

  function renderStep() {
    updateStatus();
    ({ complaint: stepComplaint, ask: stepAsk, check: stepCheck, dx: stepDx, explain: stepExplain })[P.step]();
  }
  function go(step) { P.step = step; renderStep(); }

  function stepComplaint() {
    h(stepsBar() + patientCard() +
      '<div class="card"><p>先聽病人說明症狀。接下來你可以問 <b>' + MAX_ASK + " 個問題</b>，要挑最能幫你找出原因的問題。</p>" +
      '<div class="actions"><button class="primary" id="go">開始問診</button></div></div>');
    on("#go", function () { go("ask"); });
  }

  function stepAsk() {
    var c = P.c;
    var left = MAX_ASK - P.asked.length;
    var qs = c.questions.map(function (q, i) {
      var asked = P.asked.indexOf(i) >= 0;
      if (asked) return '<button class="q asked" disabled>🗨️ ' + esc(q.q) + '<span class="ans">→ ' + esc(q.a) + "</span></button>";
      return '<button class="q" data-i="' + i + '"' + (left <= 0 ? " disabled" : "") + ">🗨️ " + esc(q.q) + "</button>";
    }).join("");
    h(stepsBar() + patientCard() +
      '<div class="card"><h2>問診</h2><p>還可以問 <b>' + left + "</b> 題。</p>" + qs +
      '<div class="actions"><button class="primary" id="go"' + (left > 0 ? " disabled" : "") + ">" + (c.check ? "去做檢查" : "去下診斷") + "</button></div></div>");
    on(".q[data-i]", function () {
      P.asked.push(+this.getAttribute("data-i"));
      stepAsk();
      var last = $$(".q.asked");
      if (last.length) last[last.length - 1].scrollIntoView({ block: "center" });
    });
    on("#go", function () { go(P.c.check ? "check" : "dx"); });
  }

  /* ---------- 檢查 ---------- */
  function stepCheck() {
    var ck = P.c.check;
    var quiz = ck.quiz;
    var opts = quiz.options.map(function (o, i) { return '<button data-i="' + i + '">' + esc(o) + "</button>"; }).join("");
    h(stepsBar() +
      '<div class="card"><h2>🔬 ' + esc(ck.title) + "</h2>" + renderCheckVisual(ck) + "</div>" +
      '<div class="card"><h3>讀圖小題（答對 +20 分，只有一次機會）</h3><p>' + esc(quiz.q) + '</p><div class="choices" id="quiz">' + opts + '</div><div id="qfb"></div>' +
      '<div class="actions"><button class="primary" id="go" disabled>去下診斷</button></div></div>');
    bindCheckVisual(ck);
    on("#quiz button", function () {
      if (P.checkTried) return;
      P.checkTried = true;
      var i = +this.getAttribute("data-i");
      P.checkOK = i === quiz.answer;
      $$("#quiz button").forEach(function (b, j) { b.disabled = true; if (j === quiz.answer) b.classList.add("sel"); });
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
    var W = 640, H = 340, L = 64, R = 20, T = 20, B = 56;
    var X = function (v) { return L + (v - o.xMin) / (o.xMax - o.xMin) * (W - L - R); };
    var Y = function (v) { return T + (1 - (v - o.yMin) / (o.yMax - o.yMin)) * (H - T - B); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" font-size="15">';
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

  function brainDiagram() {
    // 後視圖：畫面左邊＝病人的左邊
    return '<svg viewBox="0 0 400 400" font-size="18">' +
      '<g class="hit" data-id="cerL"><path d="M195 30 C110 25 40 70 40 150 C40 200 70 225 120 230 L195 230 Z" fill="#f6d9d2" stroke="#a66" stroke-width="3"/><text x="85" y="140">左腦半球</text></g>' +
      '<g class="hit" data-id="cerR"><path d="M205 30 C290 25 360 70 360 150 C360 200 330 225 280 230 L205 230 Z" fill="#f6d9d2" stroke="#a66" stroke-width="3"/><text x="235" y="140">右腦半球</text></g>' +
      '<g class="hit" data-id="cerebellum"><path d="M70 250 C70 225 120 222 170 235 L170 290 C130 300 75 290 70 250 Z M330 250 C330 225 280 222 230 235 L230 290 C270 300 325 290 330 250 Z" fill="#e8b4a8" stroke="#a66" stroke-width="3"/><text x="92" y="268">小腦</text><text x="262" y="268">小腦</text></g>' +
      '<g class="hit" data-id="brainstem"><rect x="175" y="232" width="50" height="78" rx="16" fill="#d99a8c" stroke="#a66" stroke-width="3"/><text x="200" y="278" text-anchor="middle">腦幹</text></g>' +
      '<g class="hit" data-id="cord"><rect x="185" y="312" width="30" height="80" rx="10" fill="#f0c9a0" stroke="#a66" stroke-width="3"/><text x="225" y="360">脊髓</text></g>' +
      "</svg><p class=\"muted small\" style=\"text-align:center\">後視圖：從病人背後看，畫面左邊就是病人的左邊（示意）</p>";
  }
  function pathDiagram() {
    function box(id, x, y, w, label, fill) {
      return '<g class="hit" data-id="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="64" rx="12" fill="' + fill + '" stroke="#4b7d76" stroke-width="3"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (y + 39) + '" text-anchor="middle">' + label + "</text></g>";
    }
    var arrow = function (x1, y1, x2, y2) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#4b7d76" stroke-width="3" marker-end="url(#ah)"/>'; };
    return '<svg viewBox="0 0 780 340" font-size="16"><defs><marker id="ah" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" refX="12" refY="7" orient="auto"><path d="M0 0 L14 7 L0 14 Z" fill="#4b7d76"/></marker></defs>' +
      box("p_brain", 310, 12, 140, "大腦", "#f6d9d2") +
      box("p_cordup", 270, 138, 220, "脊髓：和腦之間的傳導", "#fbe6cf") +
      box("p_receptor", 8, 262, 95, "受器", "#dff1ec") +
      box("p_sensory", 128, 262, 130, "感覺神經元", "#dff1ec") +
      box("p_cordcenter", 293, 262, 174, "脊髓（反射中樞）", "#fbe6cf") +
      box("p_motor", 500, 262, 125, "運動神經元", "#e4e7f8") +
      box("p_effector", 655, 262, 118, "動器（肌肉）", "#e4e7f8") +
      arrow(103, 294, 126, 294) + arrow(258, 294, 291, 294) + arrow(467, 294, 498, 294) + arrow(625, 294, 653, 294) +
      arrow(360, 260, 360, 204) + arrow(360, 136, 360, 78) + arrow(400, 78, 400, 136) + arrow(400, 204, 400, 260) +
      '<text x="350" y="112" font-size="14" fill="#666" text-anchor="end">↑ 感覺傳到腦</text><text x="410" y="112" font-size="14" fill="#666">↓ 腦的命令傳下來</text>' +
      "</svg>";
  }

  function dxIntro() {
    var tab = P.tab || "brain";
    h(stepsBar() + patientCard() +
      '<div class="card"><h2>下診斷：哪裡出了問題？</h2><p>在圖上點選出問題的位置，再按「確定診斷」。可以切換兩張圖。</p>' +
      '<div class="tabs"><button data-t="brain" class="' + (tab === "brain" ? "on" : "") + '">🧠 腦部圖</button><button data-t="path" class="' + (tab === "path" ? "on" : "") + '">🔀 神經傳導路徑圖</button></div>' +
      '<div class="diagram-wrap">' + (tab === "brain" ? brainDiagram() : pathDiagram()) + "</div>" +
      '<p>你選的位置：<b id="pickName">' + (P.pick ? SPOT_NAME[P.pick] : "（還沒選）") + "</b></p>" +
      '<div id="dxfb"></div><div class="actions"><button class="primary" id="submit"' + (P.pick ? "" : " disabled") + ">確定診斷</button></div></div>" + cluesCard());
    if (P.pick) $$('.hit[data-id="' + P.pick + '"]').forEach(function (g) { g.classList.add("picked"); });
    on(".tabs button", function () { P.tab = this.getAttribute("data-t"); dxIntro(); });
    on(".hit", function () {
      P.pick = this.getAttribute("data-id");
      $$(".hit").forEach(function (g) { g.classList.remove("picked"); });
      this.classList.add("picked");
      $("#pickName").textContent = SPOT_NAME[P.pick];
      $("#submit").disabled = false;
    });
    on("#submit", function () {
      var ok = P.c.dxIntro.indexOf(P.pick) >= 0;
      P.answerText = SPOT_NAME[P.pick];
      gradeDx(ok, ok ? "" : "「" + SPOT_NAME[P.pick] + "」不對。提示：" + P.c.hint);
    });
  }

  function cluesCard() {
    if (!P.asked.length) return "";
    return '<div class="card small"><b>📝 問診紀錄</b><ul>' + P.asked.map(function (i) { var q = P.c.questions[i]; return "<li>" + esc(q.q) + " → " + esc(q.a) + "</li>"; }).join("") + "</ul></div>";
  }

  function dxAdv() {
    var a = P.adv || (P.adv = { system: null, reason: null, organ: null, level: null });
    var organs = window.ORGANS.map(function (o) { return '<button data-k="organ" data-v="' + o.id + '" class="' + (a.organ === o.id ? "sel" : "") + '">' + o.name + "</button>"; }).join("");
    var btn = function (k, v, label) { return '<button data-k="' + k + '" data-v="' + v + '" class="' + (a[k] === v ? "sel" : "") + '">' + label + "</button>"; };
    var ready = a.system && a.reason && a.organ && (a.system !== "endo" || a.level);
    h(stepsBar() + patientCard() +
      '<div class="card"><h2>下診斷</h2>' +
      "<h3>① 這是哪個系統的問題？</h3><div class=\"grid2\">" + btn("system", "neuro", "🧠 神經系統") + btn("system", "endo", "🧪 內分泌系統") + "</div>" +
      "<h3>② 你的理由是？</h3><div class=\"choices\">" + btn("reason", "fast", REASON.fast) + btn("reason", "slow", REASON.slow) + "</div>" +
      "<h3>③ 是哪個部位或腺體？</h3><div class=\"organs\">" + organs + "</div>" +
      (a.system === "endo" ? "<h3>④ 激素的量怎麼了？</h3><div class=\"grid2\">" + btn("level", "more", LEVEL_NAME.more) + btn("level", "less", LEVEL_NAME.less) + btn("level", "temp", LEVEL_NAME.temp) + btn("level", "inject", LEVEL_NAME.inject) + "</div>" : "") +
      '<div id="dxfb"></div><div class="actions"><button class="primary" id="submit"' + (ready ? "" : " disabled") + ">確定診斷</button></div></div>" + cluesCard());
    on("[data-k]", function () {
      a[this.getAttribute("data-k")] = this.getAttribute("data-v");
      if (a.system !== "endo") a.level = null;
      var y = window.scrollY; dxAdv(); window.scrollTo(0, y);
    });
    on("#submit", function () {
      var d = P.c.dxAdv;
      var expReason = d.system === "neuro" ? "fast" : "slow";
      var orgName = (window.ORGANS.filter(function (o) { return o.id === a.organ; })[0] || {}).name;
      P.answerText = SYSTEM_NAME[a.system] + "・" + orgName + (a.level ? "・" + LEVEL_NAME[a.level] : "");
      var msg = "";
      if (a.system !== d.system) msg = "① 系統選錯了。想想看：出問題的是腦、脊髓、神經元這些傳遞訊息的構造，還是分泌激素的腺體？";
      else if (!d.anyReason && a.reason !== expReason) msg = "② 系統對了，但理由不對。神經系統靠神經元傳導訊息；內分泌系統靠激素隨血液運送到全身。";
      else if (a.organ !== d.organ) msg = "③ 部位或腺體不對。提示：" + P.c.hint;
      else if (d.system === "endo" && a.level !== d.level) msg = "④ 激素的量不對。提示：" + P.c.hint;
      gradeDx(!msg, msg);
    });
  }

  function gradeDx(ok, msg) {
    P.dxTries++;
    var table = P.c.check ? [50, 30, 10] : [70, 42, 14];
    if (ok) {
      P.dxScore = table[P.dxTries - 1];
      P.dxOK = true;
      go("explain");
      return;
    }
    if (P.dxTries >= 3) {
      P.dxScore = 0; P.dxOK = false;
      go("explain");
      return;
    }
    $("#dxfb").innerHTML = '<div class="fb bad">❌ ' + esc(msg) + "<br>還有 " + (3 - P.dxTries) + " 次機會。</div>";
    $("#dxfb").scrollIntoView({ block: "center" });
  }

  function correctText() {
    var c = P.c;
    if (S.mode === "intro") {
      return c.dxIntro.map(function (id) { return SPOT_NAME[id]; }).join(" 或 ");
    }
    var d = c.dxAdv;
    var orgName = window.ORGANS.filter(function (o) { return o.id === d.organ; })[0].name;
    return SYSTEM_NAME[d.system] + "・" + orgName + (d.level ? "・" + LEVEL_NAME[d.level] : "");
  }

  /* ---------- 解說 ---------- */
  function stepExplain() {
    var c = P.c;
    var keys = P.asked.filter(function (i) { return c.questions[i].key; }).length;
    var qScore = keys * 15;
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
    var missed = c.questions.filter(function (q, i) { return q.key && P.asked.indexOf(i) < 0; });
    var isLastOfPair = P.pair && P.pair.sub === 1;
    var nextLabel = P.pair && P.pair.sub === 0 ? "看病人 B" : isLastOfPair ? "看兩位的比較" : S.results.length >= S.total ? "看看診報告" : "下一位病人";
    h(stepsBar() +
      '<div class="card"><div class="row" style="justify-content:space-between"><div><h2 style="margin:0">' + (P.dxOK ? "✅ 診斷正確！" : "📋 正確診斷") + "</h2>" +
      "<p><b>" + esc(c.name) + "</b>" + (c.ext ? '<span class="tag">課本延伸</span>' : "") + "</p>" +
      '<p class="small">正確答案：' + esc(correctText()) + (P.dxOK ? "" : "<br>你的答案：" + esc(P.answerText || "")) + "</p></div>" +
      '<div style="text-align:center"><div class="score-big">' + score + '</div><div class="muted small">分</div>' + starHTML(stars) + "</div></div>" +
      '<table class="small"><tr><th>問診關鍵線索</th><th>檢查讀圖</th><th>診斷</th></tr><tr><td>' + keys + " / 2 條（" + qScore + " 分）</td><td>" +
      (c.check ? (P.checkOK ? "答對（20 分）" : "答錯（0 分）") : "這位沒有檢查") + "</td><td>" + (P.dxOK ? "第 " + P.dxTries + " 次答對" : "未答對") + "（" + P.dxScore + " 分）</td></tr></table>" +
      (missed.length ? '<p class="clue">💡 漏掉的關鍵問題：' + missed.map(function (q) { return "「" + esc(q.q) + "」"; }).join("、") + "</p>" : "") +
      "</div>" +
      '<div class="card"><h3>🩺 推理說明</h3><p>' + esc(c.explain) + '</p><div class="fb info">🎯 會考提醒：' + esc(c.tip) + '</div><p class="muted small">課本對應：' + c.section + "</p></div>" +
      '<div class="actions"><button class="primary" id="next">' + nextLabel + "</button></div>");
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
        return '<div class="card" style="margin:0"><div class="avatar" style="margin:0 auto">' + c.avatar + '</div><p style="text-align:center"><b>病人 ' + "AB"[i] + "：" + esc(c.name) + "</b><br>" + starHTML(rs[i] ? rs[i].stars : 0) + "</p></div>";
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
    h('<div class="report"><div class="head"><div><div class="muted small">生物診療室</div><h1>看診報告</h1></div><div class="stamp"><div style="font-size:14px">評定</div><div>' + title + "</div></div></div>" +
      '<div class="meta"><div>座號：' + esc(p.seat || "＿＿") + "</div><div>醫師：" + esc(p.name || "＿＿＿＿") + "</div><div>版本：" + MODE_NAME[S.mode] + "</div><div>日期：" + dateStr + "</div></div>" +
      '<table class="small"><tr><th>#</th><th>病例</th><th>你的診斷</th><th>結果</th><th>分數</th><th>星等</th></tr>' +
      rs.map(function (r, i) {
        return "<tr><td>" + (i + 1) + '</td><td class="l">' + esc(r.name) + '</td><td class="l">' + esc(r.answer || "") + "</td><td>" + (r.ok ? "✅" : "❌") + "</td><td>" + r.score + "</td><td>" + "★".repeat(r.stars) + "☆".repeat(3 - r.stars) + "</td></tr>";
      }).join("") +
      '</table><div class="row" style="justify-content:space-around;margin:14px 0;text-align:center">' +
      '<div><div class="muted small">平均分數</div><div class="score-big">' + avg + '</div></div><div><div class="muted small">星星總數</div><div class="score-big">' + starSum + " / " + rs.length * 3 + "</div></div></div>" +
      "<h3>📌 需要複習</h3>" + (review.length ? "<ul>" + review.map(function (r) { return "<li>" + esc(r.concept) + "（課本 " + r.section + "）</li>"; }).join("") + "</ul>" : "<p>全部病人都拿到 2 顆星以上，太棒了！</p>") +
      "</div>" +
      '<p class="muted small" style="text-align:center">📸 請把這個畫面截圖，交給老師。</p>' +
      '<div class="actions"><button id="book">📒 我的病歷本</button><button class="primary" id="again">再玩一次</button></div>');
    var mode = S.mode;
    on("#again", function () { startGame(mode); });
    on("#book", renderBook);
  }

  /* ---------- 病歷本 ---------- */
  function renderBook() {
    homeBtn.hidden = false;
    statusEl.textContent = "我的病歷本";
    var book = load("clinic_book", {});
    var groups = [["🧠 神經系統（4-1）", /^N/], ["🧪 內分泌與血糖（4-2、5-3）", /^E/]];
    var seen = Object.keys(book).length, all = Object.keys(window.CASES).length;
    h('<div class="card"><h1>📒 我的病歷本</h1><p>看過的病例會收進這裡，可以隨時翻閱複習。目前收集 <b>' + seen + " / " + all + "</b> 種。</p></div>" +
      groups.map(function (g) {
        return "<h2>" + g[0] + "</h2>" + Object.keys(window.CASES).filter(function (id) { return g[1].test(id); }).map(function (id) {
          var c = window.CASES[id];
          if (book[id] == null) return '<div class="card book-item locked">🔒 ？？？<span class="muted small">（還沒看過這位病人）</span></div>';
          var explain = c.explain.replace(/\{S\}半身/g, "一側半身").replace(/\{O\}側/g, "另一側").replace(/\{S\}|\{O\}/g, "");
          return '<div class="card book-item"><div class="row" style="justify-content:space-between"><b>' + c.avatar + " " + esc(c.name) + (c.ext ? '<span class="tag">課本延伸</span>' : "") + "</b>" + starHTML(book[id]) + "</div>" +
            '<p class="small">' + esc(explain) + '</p><p class="small clue">🎯 ' + esc(c.tip) + "</p></div>";
        }).join("");
      }).join("") +
      '<div class="actions"><button class="primary" id="back">回首頁</button></div>');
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
