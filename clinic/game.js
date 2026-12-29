/* 怪病診療室：經營版 */
(function () {
  "use strict";
  var V = window.V2, CASES = window.CASES;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function img(name) { return "img/" + name + ".png"; }

  /* ---------- 存檔 ---------- */
  var KEY = "clinic2_save";
  // 排行榜計分版本：2＝比天數和錢。沒有 scoreV 的是舊存檔（比診斷人數），補上天數，錢從 0 開始累計
  function upSave(s) { if (!s.scoreV) { s.scoreV = 1; s.dayDone = Math.max(0, (s.day || 1) - 1); s.earned = 0; } return s; }
  function fresh() {
    return { scoreV: 2,  day: 1, money: V.startMoney, owned: {}, nurses: {}, nurseLv: 0, slots: { rehab: 1, rest: 1, icu: 1, care: 1, endo: 1 },
      chair: 0, decor: {}, boosts: {}, colors: { wall: 0, floor: 0, win: 0 }, ownedColors: { wall: [0], floor: [0], win: [0] },
      seen: [], returns: [], book: {}, hints: V.hints, served: 0, rooms: {}, rep: 0, okTotal: 0 };
  }
  var S = (function () { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.day) { s = Object.assign(fresh(), upSave(s)); if (!s.slots.icu) s.slots.icu = 1; if (!s.rooms) s.rooms = {}; if (s.nurses && s.nurses.cash) { s.nurses.rec = true; s.nurses.cash = false; }
      if (s.owned.xray || s.owned.scan) s.rooms.imaging = true; if (s.owned.hormone || s.owned.calcium || s.owned.heart || s.owned.puberty) s.rooms.labCenter = true; return s; } } catch (e) {} return fresh(); })();
  var CLOUD = window.BioCloud || null;
  function persist() {
    S.__t = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (CLOUD && CLOUD.who && CLOUD.who()) CLOUD.save(S);
  }

  /* ---------- 等角座標 ---------- */
  var SW = 2500, SH = 1600;
  function P(u, v) { return { x: 1250 + (u - v) * 1150, y: 320 + (u + v) * 575 }; }

  // 場景裡的站點：sprite 底部中心放在 (u,v)；spot 是病人站的位置；r 是科室的範圍 [u0,u1,v0,v1]
  var ST = {
    door:      { u: 1.0, v: 0.72, label: "門口", icon: "🚪" },
    reception: { u: 0.86, v: 0.48, w: 200, sprite: "reception", label: "服務台", icon: "🛎️", spot: [0.93, 0.555] },
    waiting:   { u: 0.78, v: 0.80, label: "候診區", icon: "🪑", spot: [0.76, 0.78] },
    consult:   { u: 0.53, v: 0.47, w: 200, sprite: "consult", label: "診間", icon: "🩺", spot: [0.61, 0.57], r: [0.42, 0.64, 0.38, 0.60], island: true },
    neuroLab:  { u: 0.10, v: 0.07, w: 160, sprite: "neuro_exam", label: "神經檢查室", icon: "🧠", spot: [0.12, 0.16], r: [0, 0.2, 0, 0.2], door: "v" },
    bloodLab:  { u: 0.28, v: 0.07, w: 140, sprite: "blood_station", label: "抽血檢驗室", icon: "🩸", spot: [0.30, 0.16], r: [0.2, 0.4, 0, 0.2], door: "v" },
    imaging:   { label: "影像檢查室", icon: "📷", r: [0.4, 0.6, 0, 0.2], door: "v", plot: { price: 2000, lv: 2, tests: ["xray", "scan"], lab: "neuroLab" } },
    labCenter: { label: "檢驗中心", icon: "🧫", r: [0.6, 0.8, 0, 0.2], door: "v", plot: { price: 2000, lv: 3, tests: ["hormone", "calcium", "heart", "puberty"], lab: "bloodLab" } },
    rehab:     { w: 120, sprite: "rehab_bars", label: "復健室", icon: "🦵", r: [0.8, 1.0, 0, 0.2], door: "v", beds: [[0.85, 0.06], [0.915, 0.06], [0.98, 0.06]] },
    icu:       { w: 130, sprite: "care_bed", label: "加護病房", icon: "🚨", r: [0, 0.2, 0.26, 0.445], door: "u", beds: [[0.06, 0.305], [0.06, 0.365], [0.06, 0.425]] },
    care:      { w: 130, sprite: "rest_bed", label: "照護病房", icon: "❤️", r: [0, 0.2, 0.445, 0.63], door: "u", beds: [[0.06, 0.49], [0.06, 0.55], [0.06, 0.61]] },
    rest:      { w: 130, sprite: "rest_bed", label: "休息觀察室", icon: "🛌", r: [0, 0.2, 0.63, 0.815], door: "u", beds: [[0.06, 0.675], [0.06, 0.735], [0.06, 0.795]] },
    endo:      { w: 130, sprite: "iv_bed", label: "內分泌病床", icon: "💧", r: [0, 0.2, 0.815, 1], door: "u", beds: [[0.06, 0.86], [0.06, 0.92], [0.06, 0.98]] },
    pharmacy:  { u: 0.41, v: 0.86, w: 180, sprite: "pharmacy", label: "藥局", icon: "💊", spot: [0.475, 0.925] }
  };
  // 每一站的圖示（GPT 畫的 icon，放在 img/ic/）
  var IC = { reception: "bell", waiting: "chair", consult: "stetho", neuroLab: "brain", bloodLab: "blood", imaging: "xray", labCenter: "tubes", rehab: "crutch", rest: "bed", icu: "monitor", care: "heart", endo: "iv", pharmacy: "pill", cashier: "coin" };
  function icon(name, cls) { return '<img class="ic' + (cls ? " " + cls : "") + '" src="img/ic/' + name + '.png" alt="">'; }
  function stIcon(k) { return IC[k] ? icon(IC[k]) : ST[k].icon; }
  // 治療室：第一張床就是站點
  Object.keys(ST).forEach(function (k) { var s = ST[k]; if (s.beds) { s.u = s.beds[0][0]; s.v = s.beds[0][1]; s.spot = s.door === "v" ? [s.beds[0][0], 0.16] : [0.16, s.beds[0][1]]; } });
  function built(k) { return !ST[k].plot || !!(S.rooms && S.rooms[k]); }
  function plotOf(t) { var r = null; Object.keys(ST).forEach(function (k) { if (ST[k].plot && ST[k].plot.tests.indexOf(t) >= 0) r = k; }); return r; }
  // 儀器擺設（買了才出現）
  var EXTRA = [
    { test: "xray", sprite: "xray", u: 0.46, v: 0.07, w: 140 },
    { test: "scan", sprite: "brain_scanner", u: 0.555, v: 0.08, w: 140 },
    { test: "hormone", sprite: "blood_analyzer", u: 0.65, v: 0.06, w: 110 },
    { test: "calcium", sprite: "blood_analyzer", u: 0.73, v: 0.06, w: 100, flip: true },
    { test: "heart", sprite: "heart_monitor", u: 0.78, v: 0.13, w: 60 },
    { test: "puberty", sprite: "growth_chart", u: 0.64, v: 0.14, w: 70 },
    { basic: true, sprite: "height_scale", u: 0.36, v: 0.10, w: 60 }
  ];
  // 醫院口碑等級
  var REP_LV = [0, 30, 80, 140, 210, 290, 380];   // 口碑到這些分數就升級（診斷正確 +10）
  function repLv() { var l = 0; REP_LV.forEach(function (x) { if ((S.rep || 0) >= x) l++; }); return l; }

  /* ---------- 畫面骨架 ---------- */
  var app = $("#app");
  app.innerHTML =
    '<header class="hud"><div class="brand"><span>🏥</span>怪病診療室</div>' +
    '<div class="chip day" id="hDay"></div><div class="chip clock"><i class="ring" id="hRing"></i><span id="hClock"></span></div><div class="chip cash"><i class="coin">$</i><span id="hMoney"></span></div><div class="chip rep"><b>⭐</b><span id="hRep"></span><i class="rbar"><i id="hRepBar"></i></i></div>' +
    '<div class="sp"></div><button class="hbtn shopb" id="bShop">🛒<span>商店</span></button><button class="hbtn" id="bBook">📒<span>病歷本</span></button><button class="hbtn" id="bRank">🏆<span>排行榜</span></button><button class="hbtn" id="bHelp">❔<span>玩法</span></button></header>' +
    '<div class="tipbar"><i class="tipicon" id="tipI">💡</i><span id="tip"></span></div>' +
    '<main id="sceneWrap"><div id="stage"></div><div class="zoom"><button id="zIn" aria-label="放大">＋</button><button id="zOut" aria-label="縮小">－</button></div><div class="draghint">✋ 可以拖曳畫面看其他地方</div></main><div id="plist"></div>' +
    '<div id="modal" class="modal" hidden></div><div id="toast" class="toast"></div><div id="banner" class="banner" hidden></div>';
  var stage = $("#stage"), wrap = $("#sceneWrap");
  $(".tipbar").onclick = function () { if (!G) return; var r = G.patients.filter(function (p) { return /^ready/.test(p.st); })[0] || SEL; if (r) lookAt(r.x, r.y - 60, true); };
  $("#zIn").onclick = function (e) { e.stopPropagation(); zoomBy(1.25); };
  $("#zOut").onclick = function (e) { e.stopPropagation(); zoomBy(0.8); };

  /* ---------- 鏡頭：放大、拖曳 ---------- */
  var X0 = 40, Y0 = 20, CW = 2420, CH = 1560;
  var CAM = { z: window.innerHeight > window.innerWidth ? 1.45 : 1.8, cx: 1250, cy: 800, k: 1 };     // z：相對「整個塞進畫面」的倍數；cx,cy：畫面中心對準的舞台座標
  function camK() { var w = window.innerWidth, h = window.innerHeight - 200; return Math.min(1.2, Math.max(w / CW, h / CH) * CAM.z); }
  function clampCam() {
    var w = wrap.clientWidth, h = wrap.clientHeight, k = CAM.k, hw = w / 2 / k, hh = h / 2 / k;
    CAM.cx = CW * k <= w ? X0 + CW / 2 : Math.max(X0 + hw, Math.min(X0 + CW - hw, CAM.cx));
    CAM.cy = CH * k <= h ? Y0 + CH / 2 : Math.max(Y0 + hh, Math.min(Y0 + CH - hh, CAM.cy));
  }
  function fit(anim) {
    CAM.k = camK(); clampCam();
    var w = wrap.clientWidth, h = wrap.clientHeight, k = CAM.k;
    stage.style.transition = anim ? "transform .45s ease" : "";
    stage.style.transform = "translate(" + (w / 2 - CAM.cx * k) + "px," + (h / 2 - CAM.cy * k) + "px) scale(" + k + ")";
    stage.classList.toggle("small", k < 0.62);
  }
  window.addEventListener("resize", function () { fit(); });
  function zoomBy(f) { CAM.z = Math.max(0.95, Math.min(3.4, CAM.z * f)); fit(true); }
  // 看得到某個點嗎？看不到就把鏡頭移過去
  function lookAt(x, y, force) {
    var w = wrap.clientWidth, h = wrap.clientHeight, k = CAM.k, sx = w / 2 + (x - CAM.cx) * k, sy = h / 2 + (y - CAM.cy) * k;
    if (!force && sx > 60 && sx < w - 60 && sy > 90 && sy < h - 40) return;
    CAM.cx = x; CAM.cy = y; fit(true);
  }
  (function dragPan() {
    var pts = {}, start = null, moved = false, pinch = null;
    wrap.addEventListener("pointerdown", function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length === 1) { start = { x: e.clientX, y: e.clientY, cx: CAM.cx, cy: CAM.cy }; moved = false; }
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: CAM.z }; moved = true; }
    });
    window.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length >= 2 && pinch) { var a = pts[ids[0]], b = pts[ids[1]]; CAM.z = Math.max(0.95, Math.min(3.4, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); fit(); return; }
      if (!start) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 10) return;
      moved = true; wrap.classList.add("dragging"); DIR.follow = false;
      CAM.cx = start.cx - dx / CAM.k; CAM.cy = start.cy - dy / CAM.k; fit();
    });
    function up(e) { delete pts[e.pointerId]; if (!Object.keys(pts).length) { start = null; pinch = null; setTimeout(function () { wrap.classList.remove("dragging"); }, 0); } }
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    // 拖曳後放開，不要算成「點一下」
    wrap.addEventListener("click", function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    wrap.addEventListener("wheel", function (e) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: false });
  })();

  function sprite(name, u, v, w, cls, flip) {
    var p = P(u, v);
    var el = document.createElement("div");
    el.className = "obj " + (cls || "");
    el.style.left = (p.x - w / 2) + "px"; el.style.top = (p.y) + "px"; el.style.width = w + "px";
    el.style.zIndex = Math.round(p.y);
    el.innerHTML = '<img src="' + img(name) + '" alt=""' + (flip ? ' style="transform:scaleX(-1)"' : "") + ">";
    stage.appendChild(el);
    return el;
  }

  function pts(arr) { return arr.map(function (q) { return q.x + "," + q.y; }).join(" "); }
  function drawRoom() {
    stage.innerHTML = "";
    var c = V.colors, wall = c.wall.opts[S.colors.wall][1], floor = c.floor.opts[S.colors.floor][1], win = c.win.opts[S.colors.win][1];
    var T = P(0, 0), R = P(1, 0), B = P(1, 1), L = P(0, 1), H = 260;
    var tiles = "";
    for (var i = 1; i < 20; i++) {
      var a = P(i / 20, 0), b = P(i / 20, 1), d = P(0, i / 20), e = P(1, i / 20);
      tiles += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/><line x1="' + d.x + '" y1="' + d.y + '" x2="' + e.x + '" y2="' + e.y + '"/>';
    }
    function winAt(u0, u1, side) {
      var p0 = side === "r" ? P(u0, 0) : P(0, u0), p1 = side === "r" ? P(u1, 0) : P(0, u1);
      return '<polygon points="' + p0.x + "," + (p0.y - 168) + " " + p1.x + "," + (p1.y - 168) + " " + p1.x + "," + (p1.y - 90) + " " + p0.x + "," + (p0.y - 90) +
        '" fill="#dff1fb" stroke="' + win + '" stroke-width="8"/>';
    }
    // 科室地板與矮牆
    var floors = "", walls = "", WH = 46;
    WALLS = [];
    function seg(u0, v0, u1, v1) {
      WALLS.push([u0, v0, u1, v1]);
      var a = P(u0, v0), b = P(u1, v1);
      return '<polygon class="pw" points="' + pts([a, b, { x: b.x, y: b.y - WH }, { x: a.x, y: a.y - WH }]) + '"/><line class="pwt" x1="' + a.x + '" y1="' + (a.y - WH) + '" x2="' + b.x + '" y2="' + (b.y - WH) + '"/>';
    }
    function withDoor(u0, v0, u1, v1) { // 中間留門
      var mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, gu = (u1 - u0) * 0.22, gv = (v1 - v0) * 0.22;
      return seg(u0, v0, mu - gu, mv - gv) + seg(mu + gu, mv + gv, u1, v1);
    }
    var tint = { neuroLab: "#e3eefb", bloodLab: "#fbe8ec", imaging: "#e8e6f7", labCenter: "#f7eadf", rehab: "#e3f4ea", icu: "#fde6e3", care: "#fbeef1", rest: "#e6f3f0", endo: "#e5f0f8", consult: "#eef6f4" };
    Object.keys(ST).forEach(function (k) {
      var s = ST[k]; if (!s.r) return;
      var r = s.r, q = [P(r[0], r[2]), P(r[1], r[2]), P(r[1], r[3]), P(r[0], r[3])];
      var open = !built(k);
      floors += '<polygon data-room="' + k + '" class="rf' + (open ? " plotf" : "") + '" points="' + pts(q) + '" fill="' + (open ? "rgba(255,255,255,.55)" : tint[k]) + '"/>';
      if (open) return;
      if (s.island) { walls += seg(r[0], r[2], r[1], r[2]) + seg(r[0], r[2], r[0], r[3]); return; }
      if (s.door === "v") { if (r[0] > 0) walls += seg(r[0], 0, r[0], r[3]); walls += seg(r[1], 0, r[1], r[3]); walls += withDoor(r[0], r[3], r[1], r[3]); }
      else { if (r[2] > 0) walls += seg(0, r[2], r[1], r[2]); walls += seg(0, r[3], r[1], r[3]); walls += withDoor(r[1], r[2], r[1], r[3]); }
    });
    buildNav();
    var svg = '<svg class="room" viewBox="0 0 ' + SW + " " + SH + '" width="' + SW + '" height="' + SH + '">' +
      '<polygon points="' + pts([T, L, { x: L.x, y: L.y - H }, { x: T.x, y: T.y - H }]) + '" fill="' + wall + '" stroke="#cfd6dc" stroke-width="2"/>' +
      '<polygon points="' + pts([T, R, { x: R.x, y: R.y - H }, { x: T.x, y: T.y - H }]) + '" fill="' + wall + '" stroke="#cfd6dc" stroke-width="2" style="filter:brightness(.96)"/>' +
      winAt(0.04, 0.16, "r") + winAt(0.24, 0.36, "r") + winAt(0.84, 0.96, "r") + winAt(0.24, 0.36, "l") + winAt(0.64, 0.76, "l") +
      '<polygon points="' + pts([T, R, B, L]) + '" fill="' + floor + '" stroke="#c9cfd5" stroke-width="3"/>' +
      '<g stroke="rgba(0,0,0,.045)" stroke-width="2">' + tiles + "</g>" + floors +
      '<polygon points="' + pts([P(1, 0.64), P(1, 0.8), P(0.95, 0.8), P(0.95, 0.64)]) + '" fill="#bfe3d6"/>' +
      '<g class="walls">' + walls + "</g></svg>";
    stage.insertAdjacentHTML("beforeend", svg);
    $$("[data-room]", stage).forEach(function (f) { f.addEventListener("click", function (e) { e.stopPropagation(); tapStation(f.getAttribute("data-room")); }); });

    function addTag(k, x, y, extra) {
      var s = ST[k], tg = document.createElement("div");
      tg.className = "stag" + (extra ? " " + extra : ""); tg.innerHTML = "<i>" + stIcon(k) + "</i>" + s.label + (s.plot && !built(k) ? "<em>Lv" + V.unlocks.filter(function (u) { return plotOf(u[1]) === k; })[0][0] + " 開放</em>" : "");
      tg.style.left = x + "px"; tg.style.top = y + "px";
      tg.addEventListener("click", function (e) { e.stopPropagation(); tapStation(k); });
      stage.appendChild(tg); s.tag = tg;
    }
    // 家具與門牌
    Object.keys(ST).forEach(function (k) {
      var s = ST[k];
      if (s.r) { // 門牌放在科室門口
        var r = s.r;
        if (!s.island && built(k)) { // 靠牆的科室：名稱掛在牆上
          var wa = s.door === "v" ? P((r[0] + r[1]) / 2, 0) : P(0, (r[2] + r[3]) / 2);
          addTag(k, wa.x, wa.y - 212, s.door === "v" ? "wall wr" : "wall wl");
        } else {
          var at = s.island ? P(r[0] + 0.03, r[2] + 0.03) : s.door === "v" ? P(r[1] - 0.055, r[3]) : P(r[1], r[3] - 0.055);
          if (!(s.plot && !built(k))) addTag(k, at.x, s.island ? at.y - 150 : at.y + 18, s.island ? "isle" : "");
        }
      }
      if (!s.sprite) return;
      var el = sprite(s.sprite, s.u, s.v, s.w, "station", s.flip);
      el.dataset.st = k;
      el.insertAdjacentHTML("afterbegin", '<div class="ring"></div>');
      el.insertAdjacentHTML("beforeend", '<div class="arrow">▼</div>');
      el.addEventListener("click", function (e) { e.stopPropagation(); tapStation(k); });
      s.el = el;
      if (!s.r) { var pp = P(s.u, s.v); addTag(k, pp.x - s.w * 0.42, pp.y - 6); }
      if (s.beds) for (var i = 1; i < S.slots[k]; i++) {
        var be = sprite(s.sprite, s.beds[i][0], s.beds[i][1], s.w, "deco", s.flip);
        be.addEventListener("click", function (e) { e.stopPropagation(); tapStation(k); });
      }
    });
    EXTRA.forEach(function (x) {
      if (x.test && !S.owned[x.test]) return;
      var el = sprite(x.sprite, x.u, x.v, x.w, "deco", x.flip);
      var room = x.test ? plotOf(x.test) : "bloodLab";
      el.addEventListener("click", function (e) { e.stopPropagation(); tapStation(room); });
    });
    sprite("heart_monitor", 0.13, 0.22, 52, "deco");
    if (S.boosts.rehab_tools) sprite("rehab_tools", 0.95, 0.15, 90, "deco");
    if (S.boosts.iv_pump_stand) sprite("iv_pump_stand", 0.15, 0.96, 55, "deco");
    // 候診椅
    var chairName = S.chair ? V.chairs[S.chair - 1].sprite : null;
    if (chairName) WAIT_SEATS.forEach(function (q) { sprite(chairName, q[0], q[1], S.chair === 3 ? 95 : 80, "deco"); });
    var dpos = { plant: [0.24, 0.98, 70], water_dispenser: [0.33, 0.97, 60], fish_tank: [0.30, 0.32, 110], tv: [0.72, 0.30, 120] };
    Object.keys(S.decor).forEach(function (k) { if (S.decor[k]) sprite(k, dpos[k][0], dpos[k][1], dpos[k][2], "deco"); });
    // 護理師
    // 站在櫃台旁邊（不站在櫃台後面，才不會被擋住看不到），頭上掛名牌
    function staffTag(el, t) { el.insertAdjacentHTML("beforeend", '<div class="name staffname">' + t + '</div>'); return el; }
    if (S.nurses.rec) staffTag(sprite("nurse_reception", 0.955, 0.45, 58, "staff"), "櫃台護理師");
    if (S.nurses.pharm) staffTag(sprite("nurse_cashier", 0.33, 0.97, 58, "staff"), "藥師");
    NUR = null;
    if (S.nurses.guide) { var gh = P(0.84, 0.66); NUR = { el: staffTag(sprite("nurse_guide", 0.84, 0.66, 58, "staff"), "帶位護理師"), home: gh, x: gh.x, y: gh.y, busy: false }; }
    stage.insertAdjacentHTML("beforeend", '<div id="finger" class="finger" hidden>👆</div><div id="coinBub" class="coinbub" hidden></div>');
    $("#coinBub").addEventListener("click", function (e) { e.stopPropagation(); collect(); });
    makeDir();
    if (G) G.patients.forEach(function (p) { stage.appendChild(p.el); });
    showCoin();
    fit();
  }

  /* ---------- 院長（玩家） ---------- */
  var DIR = { u: 0.62, v: 0.66, el: null, path: null, follow: false };
  function makeDir() {
    if (DIR.x == null) { var d = P(DIR.u, DIR.v); DIR.x = d.x; DIR.y = d.y; }
    DIR.el = document.createElement("div"); DIR.el.className = "pt dir";
    DIR.el.innerHTML = '<div class="shadow"></div><img src="' + img("doctor") + '" alt=""><div class="name">院長</div>';
    stage.appendChild(DIR.el); placeDir();
  }
  function placeDir() { DIR.el.style.left = (DIR.x - 28) + "px"; DIR.el.style.top = (DIR.y - 112) + "px"; DIR.el.style.zIndex = Math.round(DIR.y) + 6; }
  // 院長走到 (x,y)，到了再做 done；鏡頭跟著院長
  function dirWalk(x, y, done, cancel, via) {
    if (DIR.path && DIR.path.cancel) DIR.path.cancel();   // 換了新目標，原本要做的事取消
    var pts = via ? via.slice() : route(DIR.x, DIR.y, x, y), first = pts.shift();
    DIR.path = { x: first.x, y: first.y, rest: pts, done: done, cancel: cancel, with: !!via }; DIR.follow = true; DIR.el.classList.add("walk");
  }
  function dirStep(dt) {
    if (!DIR.path || !DIR.el) return;
    var dx = DIR.path.x - DIR.x, dy = DIR.path.y - DIR.y, d = Math.hypot(dx, dy), step = walkSpeed() * (DIR.path.with ? 1 : 1.25) * dt;
    if (d <= step && DIR.path.rest.length) { DIR.x = DIR.path.x; DIR.y = DIR.path.y; var nx = DIR.path.rest.shift(); DIR.path.x = nx.x; DIR.path.y = nx.y; placeDir(); }
    else if (d <= step) { DIR.x = DIR.path.x; DIR.y = DIR.path.y; var cb = DIR.path.done; DIR.path = null; DIR.el.classList.remove("walk"); placeDir(); if (cb) cb(); }
    else { DIR.x += dx / d * step; DIR.y += dy / d * step; placeDir(); }
    if (DIR.follow) { CAM.cx += (DIR.x - CAM.cx) * Math.min(1, dt * 4); CAM.cy += (DIR.y - 60 - CAM.cy) * Math.min(1, dt * 4); fit(); }
  }
  function dirTo(p, done) { dirWalk(p.x + 36, p.y + 6, done, done ? function () { p.busy = false; } : null); }
  function near(p) { return Math.hypot(DIR.x - p.x - 36, DIR.y - p.y - 6) < 30; }

  /* ---------- 金幣 ---------- */
  function showCoin() {
    var b = $("#coinBub"); if (!b) return;
    if (!G || !G.coin) { b.hidden = true; return; }
    var c = P(ST.reception.u, ST.reception.v);
    b.hidden = false; b.style.left = c.x + "px"; b.style.top = (c.y - 190) + "px";
    b.innerHTML = icon("coin", "big") + money(G.coin) + "<small>點我收款</small>";
  }
  function collect() {
    if (!G || !G.coin) return;
    var c = P(ST.reception.u, ST.reception.v);
    S.money += G.coin; floatText({ x: c.x, y: c.y - 60 }, "+" + money(G.coin), "gold"); G.coin = 0;
    showCoin(); persist(); hud();
  }
  function cheer(p) { if (p && G.patients.indexOf(p) >= 0) { p.pat = Math.min(100, p.pat + V.stepBonus); refresh(p); } }

  /* ---------- 遊戲狀態 ---------- */
  var G = null;   // 一天的狀態
  var NEXT = {    // 每種狀態下一站
    door: "reception", reg: "consult", needTest: "lab", needDx: "consult", needTreat: "treat", needPharm: "pharmacy", needPay: "reception"
  };
  var IDLE = { door: 1, reg: 1, readyAsk: 1, needTest: 1, readyLab: 1, needDx: 1, readyDx: 1, needTreat: 1, readyCure: 1, queue: 1, needPharm: 1, needPay: 1, readyPharm: 1, pharmWait: 1 };

  function calm() {
    var c = S.chair * V.chairCalm;
    Object.keys(S.decor).forEach(function (k) { if (S.decor[k]) c += V.decor[k].calm; });
    ["wall", "floor", "win"].forEach(function (k) { if (S.ownedColors[k].length > 1) c += V.colors[k].calm; });
    return Math.min(V.calmCap, c);
  }
  function walkSpeed() { return (S.boosts.guideline ? 1.15 : 1) * 650; }   // 每秒幾 px
  function owned(t) { return V.tests[t].basic || S.owned[t]; }

  function resolve(id) {
    var c = JSON.parse(JSON.stringify(CASES[id])); c.id = id; c.v = V.cases[id];
    c.side = null;
    if (c.sides) {
      var right = Math.random() < 0.5, map = { "{S}": right ? "右" : "左", "{O}": right ? "左" : "右", "{CER}": right ? "cerL" : "cerR" };
      var fix = function (t) { return typeof t === "string" ? t.replace(/\{S\}|\{O\}|\{CER\}/g, function (m) { return map[m]; }) : t; };
      c.complaint = fix(c.complaint); c.explain = fix(c.explain); c.hint = fix(c.hint); c.tip = fix(c.tip);
      c.questions.forEach(function (q) { q.q = fix(q.q); q.a = fix(q.a); });
      c.side = right ? "left" : "right"; c.sideWord = map["{O}"]; c.sideMap = map;
    }
    c.questions = shuffle(c.questions || []);
    return c;
  }

  function pickCase() {
    var here = G.patients.map(function (p) { return p.c.id; });
    for (var ri = 0; ri < S.returns.length; ri++) { // 回診的病人隔天才回來
      var r = S.returns[ri];
      if (G.today.indexOf(r) < 0 && here.indexOf(r) < 0) { S.returns.splice(ri, 1); return { id: r, ret: true }; }
    }
    var pool = Object.keys(V.cases).filter(function (id) { var v = V.cases[id]; return (!v.need || S.owned[v.need]) && here.indexOf(id) < 0 && G.today.indexOf(id) < 0; });
    if (!pool.length) return null;
    var unseen = pool.filter(function (id) { return S.seen.indexOf(id) < 0; });
    if (!unseen.length) { S.seen = S.seen.filter(function (id) { return pool.indexOf(id) < 0; }); unseen = pool; }
    return { id: shuffle(unseen)[0], ret: false };
  }

  var PID = 0;
  function spawn() {
    if (G.closing) return;
    if (G.patients.length >= V.maxInClinic) { G.nextAt = G.t + 5; return; }
    var pick = pickCase(); if (!pick) { G.nextAt = G.t + 10; return; }
    if (S.seen.indexOf(pick.id) < 0) S.seen.push(pick.id);
    G.today.push(pick.id);
    var c = resolve(pick.id);
    var p = { id: ++PID, c: c, st: "door", pat: pick.ret ? 70 : 100, ret: pick.ret, hint: V.hints > 0 && S.hints > 0, tests: [], wasted: 0, cureTries: 0, dept: null, at: "door" };
    if (S.hints > 0) S.hints--;
    var d = P(ST.door.u + 0.08, ST.door.v + 0.04);
    p.x = d.x; p.y = d.y;
    p.el = document.createElement("div");
    p.el.className = "pt" + (c.v.carer ? " " + c.v.carer[1] : "");
    p.el.innerHTML = '<div class="shadow"></div><div class="top"><div class="bar"><i></i></div><div class="mark"></div></div><img src="' + img(c.v.carer ? c.v.carer[1] : c.v.sprite) + '" alt=""><div class="name">' + esc(c.v.carer ? c.v.carer[0] : c.who.split("，")[0]) + (pick.ret ? "（回診）" : "") + "</div>";
    p.el.addEventListener("click", function (e) { e.stopPropagation(); tapPatient(p); });
    stage.appendChild(p.el);
    // 耐心條和時鐘放在人物圖的頭頂上方（每張圖高度不同，推床、輪椅更高）
    (function (el) { var im = el.querySelector("img"), tp = el.querySelector(".top");
      var fit = function () { if (im.offsetHeight) tp.style.bottom = (im.offsetHeight + 6) + "px"; };
      if (im.complete) fit(); im.addEventListener("load", fit); })(p.el);
    place(p);
    G.patients.push(p);
    G.nextAt = Infinity;   // 下一位等這位病人看完診（送去治療、繳費或離開）才來
    moveTo(p, "doorIn");
    if (!SEL && !G.modal) { var dd = P(0.94, 0.72); lookAt(dd.x, dd.y - 60); }
    if (G.patients.length === 1 && !G.welcomed) { G.welcomed = true; }
  }

  /* ---------- 走路路線：繞過牆壁和櫃台 ---------- */
  var WALLS = [], NAV = [];
  function UV(x, y) { var a = (x - 1250) / 1150, b = (y - 320) / 575; return [(a + b) / 2, (b - a) / 2]; }
  function cross(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
  function hits(a, b, w) {
    var L = Math.hypot(w[2] - w[0], w[3] - w[1]) || 1, ex = (w[2] - w[0]) / L * 0.012, ey = (w[3] - w[1]) / L * 0.012; // 牆兩端稍微延長，不能從牆角鑽過去
    var c = [w[0] - ex, w[1] - ey], d = [w[2] + ex, w[3] + ey], e = 1e-9;
    var d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
    return ((d1 > e && d2 < -e) || (d1 < -e && d2 > e)) && ((d3 > e && d4 < -e) || (d3 < -e && d4 > e));
  }
  function clear(a, b) { for (var i = 0; i < WALLS.length; i++) if (hits(a, b, WALLS[i])) return false; return true; }
  function buildNav() {
    // 診間只有兩面牆，前面兩邊留一個入口在角落
    var c = ST.consult.r;
    WALLS.push([c[1], c[2], c[1], c[2] + (c[3] - c[2]) * 0.55], [c[0], c[3], c[0] + (c[1] - c[0]) * 0.55, c[3]]);
    // 櫃台當作障礙物
    var boxes = [];
    ["reception", "pharmacy", "consult"].forEach(function (k) {
      var s = ST[k], b = [s.u - 0.075, s.u + 0.015, s.v - 0.075, s.v + 0.015]; boxes.push(b);
      WALLS.push([b[0], b[2], b[1], b[2]], [b[1], b[2], b[1], b[3]], [b[1], b[3], b[0], b[3]], [b[0], b[3], b[0], b[2]]);
    });
    var o = 0.03, pts = [];
    WALLS.forEach(function (w) {
      [[w[0], w[1]], [w[2], w[3]]].forEach(function (q) {
        [[o, o], [o, -o], [-o, o], [-o, -o]].forEach(function (d) {
          var n = [q[0] + d[0], q[1] + d[1]];
          if (n[0] < 0.02 || n[0] > 0.98 || n[1] < 0.02 || n[1] > 0.98) return;
          if (boxes.some(function (b) { return n[0] > b[0] - 0.005 && n[0] < b[1] + 0.005 && n[1] > b[2] - 0.005 && n[1] < b[3] + 0.005; })) return;
          if (pts.some(function (m) { return Math.abs(m[0] - n[0]) < 0.012 && Math.abs(m[1] - n[1]) < 0.012; })) return;
          pts.push(n);
        });
      });
    });
    NAV = pts.map(function (n) { return { q: n, nb: [] }; });
    for (var i = 0; i < NAV.length; i++) for (var j = i + 1; j < NAV.length; j++) {
      if (clear(NAV[i].q, NAV[j].q)) { var d = Math.hypot(NAV[i].q[0] - NAV[j].q[0], NAV[i].q[1] - NAV[j].q[1]); NAV[i].nb.push([j, d]); NAV[j].nb.push([i, d]); }
    }
  }
  // 從 (ax,ay) 走到 (bx,by)：回傳一串路點（畫面座標），最後一點是終點
  function route(ax, ay, bx, by) {
    var a = UV(ax, ay), b = UV(bx, by), end = { x: bx, y: by };
    if (!NAV.length || clear(a, b)) return [end];
    var n = NAV.length, dist = [], prev = [], done = [], i;
    for (i = 0; i < n; i++) { dist[i] = clear(a, NAV[i].q) ? Math.hypot(a[0] - NAV[i].q[0], a[1] - NAV[i].q[1]) : Infinity; prev[i] = -1; }
    var best = Infinity, last = -1;
    while (true) {
      var u = -1;
      for (i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] >= best) break;
      done[u] = true;
      if (clear(NAV[u].q, b)) { var tot = dist[u] + Math.hypot(NAV[u].q[0] - b[0], NAV[u].q[1] - b[1]); if (tot < best) { best = tot; last = u; } }
      NAV[u].nb.forEach(function (e) { var nd = dist[u] + e[1]; if (nd < dist[e[0]]) { dist[e[0]] = nd; prev[e[0]] = u; } });
    }
    if (last < 0) return [end];
    var out = [end];
    for (var k = last; k >= 0; k = prev[k]) { var pp = P(NAV[k].q[0], NAV[k].q[1]); out.unshift({ x: pp.x, y: pp.y }); }
    return out;
  }

  function place(p) {
    p.el.style.left = (p.x - 28) + "px"; p.el.style.top = (p.y - 112) + "px"; p.el.style.zIndex = Math.round(p.y) + 5;
  }

  var WAIT_SEATS = [[0.70, 0.79], [0.74, 0.75], [0.78, 0.71]];   // 候診椅和候診區第一排的位置
  var CARER_WAIT = [[0.645, 0.855], [0.59, 0.91]];   // 推床、輪椅在候診區停的位置（候診椅左邊）
  // 站點上的站位（同一站多人時錯開）
  function spotOf(key, p) {
    if (key === "doorIn") {   // 門口排隊：橫向錯開，不要疊在一起
      var dn = G.patients.filter(function (q) { return q !== p && q.at === "doorIn"; }).map(function (q) { return q.dslot; }), di = 0;
      while (dn.indexOf(di) >= 0) di++; p.dslot = di;
      return P(0.95 - (di % 4) * 0.065, 0.71 + (di % 4) * 0.065 + Math.floor(di / 4) * 0.08);
    }
    var s = ST[key], sp = s.spot || [s.u + 0.08, s.v + 0.08];
    var others = G.patients.filter(function (q) { return q !== p && q.at === key; }).length;
    if (key === "waiting" && p.c.v.carer) {   // 推床、輪椅停在候診椅旁邊，不佔椅子
      var cu = G.patients.filter(function (q) { return q !== p && q.at === "waiting" && q.c.v.carer; }).map(function (q) { return q.cseat; }), ci = 0;
      while (cu.indexOf(ci) >= 0) ci++;
      p.cseat = ci; p.el.classList.remove("seated");
      var cs = CARER_WAIT[ci % CARER_WAIT.length];
      return P(cs[0] + Math.floor(ci / CARER_WAIT.length) * 0.07, cs[1] + Math.floor(ci / CARER_WAIT.length) * 0.07);
    }
    if (key === "waiting") {
      var used = G.patients.filter(function (q) { return q !== p && q.at === "waiting" && !q.c.v.carer; }).map(function (q) { return q.seat; }), i = 0;
      while (used.indexOf(i) >= 0) i++;
      p.seat = i;
      // 候診區排成橫排，每人左右間隔約 90px；有買候診椅時前 3 位坐在椅子上
      var row = Math.floor(i / 3), k = i % 3, sp0 = WAIT_SEATS[k];
      p.el.classList.toggle("seated", !!S.chair && row === 0);
      return P(sp0[0] + 0.012 + row * 0.07 + (row % 2) * 0.02, sp0[1] + 0.012 + row * 0.07 - (row % 2) * 0.02);   // 後排錯開半格
    }
    if (key === "lab_neuroLab") { sp = ST.neuroLab.spot; key = "neuroLab"; }
    if (key === "reception") return P(sp[0] - others * 0.07, sp[1] + others * 0.07);   // 沿著櫃台並排，不要前後疊在一起
    if (key === "pharmacy") return P(sp[0] + others * 0.06, sp[1] - others * 0.06);
    return P(sp[0] + others * 0.045, sp[1] - others * 0.045);   // 同一站多人時左右錯開，方便點
  }

  function moveTo(p, key, done) {
    if (key !== "waiting") p.el.classList.remove("seated");
    var t = spotOf(key, p), legs = route(p.x, p.y, t.x, t.y);
    p.path = legs.slice();   // 陪同的人沿著同一條路走
    p.walking = true; p.at = key; p.el.classList.add("walk");
    clearTimeout(p.wt); clearTimeout(p.lt);
    var sx = p.x, sy = p.y, total = 0, lx = sx, ly = sy;
    legs.forEach(function (q) { total += Math.max(0.15, Math.hypot(q.x - lx, q.y - ly) / walkSpeed()); lx = q.x; ly = q.y; });
    var dur = total;
    p.x = t.x; p.y = t.y;
    (function leg() {   // 沿著路線一段一段走
      var q = legs.shift(); if (!q) return;
      var d = Math.max(0.15, Math.hypot(q.x - sx, q.y - sy) / walkSpeed());
      p.el.style.transition = "left " + d + "s linear, top " + d + "s linear";
      p.el.style.left = (q.x - 28) + "px"; p.el.style.top = (q.y - 112) + "px"; p.el.style.zIndex = Math.round(Math.max(q.y, sy)) + 5;
      sx = q.x; sy = q.y; if (legs.length) p.lt = setTimeout(leg, d * 1000);
    })();
    p.wt = setTimeout(function () { p.walking = false; p.el.classList.remove("walk"); p.el.style.transition = ""; if (key !== "waiting" && key !== "doorIn") cheer(p); if (done) done(); refresh(p); }, dur * 1000);
  }

  // 帶位護理師：走到病人旁邊，陪他走到診間，再走回原位
  var NUR = null;
  function follow(p, dx, dy) { return (p.path || [{ x: p.x, y: p.y }]).map(function (q) { return { x: q.x + dx, y: q.y + dy }; }); }
  function walkObj(o, tx, ty, cb, via) {
    var legs = via ? via.slice() : route(o.x, o.y, tx, ty), sx = o.x, sy = o.y, total = 0;
    o.x = tx; o.y = ty; clearTimeout(o.lt); clearTimeout(o.wt);
    (function leg() {
      var q = legs.shift(); if (!q) return;
      var d = Math.max(0.15, Math.hypot(q.x - sx, q.y - sy) / walkSpeed());
      o.el.style.transition = "left " + d + "s linear, top " + d + "s linear";
      o.el.style.left = (q.x - 29) + "px"; o.el.style.top = q.y + "px"; o.el.style.zIndex = Math.round(Math.max(q.y, sy)) + 4;
      sx = q.x; sy = q.y; total += d;
      if (legs.length) o.lt = setTimeout(leg, d * 1000); else o.wt = setTimeout(function () { o.el.style.transition = ""; if (cb) cb(); }, d * 1000);
    })();
  }
  function guideGo(p) {
    var n = NUR, k = targetOf(p);
    n.busy = true; p.busy = true;
    var home = function () { walkObj(n, n.home.x, n.home.y, function () { n.busy = false; }); };
    walkObj(n, p.x + 40, p.y + 4, function () {
      p.busy = false;
      if (!G || G.patients.indexOf(p) < 0 || targetOf(p) !== k || p.walking || isFull(k, p)) return home();
      send(p, k, true);
      walkObj(n, p.x + 40, p.y + 4, home, follow(p, 40, 4));
    });
  }
  function autoLater(p, target, sec) { setTimeout(function () { if (G && G.patients.indexOf(p) >= 0 && !p.walking && !p.busy) { if (isFull(target, p)) autoLater(p, target, 1); else send(p, target, true); } }, sec * 1000); }

  /* ---------- 點擊：先點病人，再點地點 ---------- */
  var SEL = null;
  function targetOf(p) {
    var n = NEXT[p.st];
    if (n === "lab") return p.c.v.dept === "neuro" ? "neuroLab" : "bloodLab";
    if (n === "treat") return p.c.v.room || "endo";
    return n || null;
  }
  function tapPatient(p) {
    if (G.modal) return;
    if (p.walking || p.busy) return;
    var OPEN = { readyAsk: openAsk, readyLab: openLab, readyDx: openDx, readyCure: openCure, readyPharm: giveMed };
    if (OPEN[p.st]) { unselect(); p.busy = true; return dirTo(p, function () { p.busy = false; if (G.patients.indexOf(p) >= 0 && OPEN[p.st] && !G.modal) OPEN[p.st](p); }); }
    if (p.st === "treating") return toast("⏳ " + pname(p) + "正在治療，等時鐘轉完一圈");
    if (p.st === "dispensing" || p.st === "pharmWait") return toast("💊 藥師正在配藥，請稍等");
    if (p.st === "registering" || p.st === "paying") return toast("⏳ " + pname(p) + "正在服務台" + (p.st === "paying" ? "繳費" : "掛號") + "，請稍等");
    if (p.st === "queue") return toast("🪑 治療室客滿，" + pname(p) + "正在排隊");
    var t = targetOf(p);
    if (!t) return;
    select(p);
    dirTo(p);
  }
  function select(p) {
    SEL = p;
    G.patients.forEach(function (q) { q.el.classList.toggle("sel", q === p); });
    $$(".station.goal, .stag.goal").forEach(function (el) { el.classList.remove("goal"); });
    var t = targetOf(p);
    if (t && ST[t].el) { ST[t].el.classList.add("goal"); ST[t].tag.classList.add("goal"); }
    setTip("把 <b>" + esc(pname(p)) + "</b> 帶去 <b class=\"hl\">" + stIcon(t) + " " + ST[t].label + "</b>，點一下發亮的地方！", "👉");
  }
  function unselect() {
    SEL = null;
    $$(".pt.sel").forEach(function (e) { e.classList.remove("sel"); });
    $$(".station.goal, .stag.goal").forEach(function (e) { e.classList.remove("goal"); });
    setTip("");
  }
  function tapStation(k) {
    if (G.modal) return;
    if (!SEL) {
      var waiting = G.patients.filter(function (p) { return p.at === k && /^ready/.test(p.st); })[0];
      if (waiting) return tapPatient(waiting);
      var f = frontOf(k);
      return dirWalk(f.x, f.y);
    }
    if (ST[k].plot) { toast("🙅 不是這裡喔！" + pname(SEL) + "要去 " + ST[targetOf(SEL)].icon + " " + ST[targetOf(SEL)].label); return; }
    var p = SEL, t = targetOf(p);
    if (k !== t) { toast("🙅 不是這裡喔！" + pname(p) + "要去 " + ST[t].icon + " " + ST[t].label); shake(ST[k].el); return; }
    if (isFull(k, p)) { toast("🚫 " + ST[k].label + "床位已滿，請稍後再帶過來"); shake(ST[k].el); return; }
    unselect();
    // 院長先走到病人旁邊，再帶他一起走過去
    p.busy = true;
    var go = function () { p.busy = false; if (G.patients.indexOf(p) < 0 || targetOf(p) !== k || isFull(k, p)) return; send(p, k, false); dirWalk(p.x + 36, p.y + 6, null, null, follow(p, 36, 6)); };
    if (near(p)) go(); else dirTo(p, go);
  }
  function frontOf(k) { var s = ST[k]; if (s.spot) return P(s.spot[0] + 0.03, s.spot[1] + 0.03); var r = s.r; return s.door === "v" ? P((r[0] + r[1]) / 2, r[3] + 0.04) : P(r[1] + 0.04, (r[2] + r[3]) / 2); }

  // 一站同時只能有一個人（治療室看買了幾個位置）
  // 這一站做完了：先回候診區坐，把位置讓出來
  function toWaiting(p) { if (G.patients.indexOf(p) >= 0) moveTo(p, "waiting"); }
  function capOf(k) { return V.treatRooms[k] ? S.slots[k] : k === "reception" ? 2 : k === "pharmacy" && S.nurses.pharm ? 3 : 1; }
  // 藥局拿藥：沒有藥師要院長點一下給藥；有藥師會自動給藥，每人約 15 秒，要排隊
  function gotMed(p) { p.st = "needPay"; p.treatLeft = 0; floatText(p, "💊 拿到藥了"); toWaiting(p); }
  function giveMed(p) { if (G.patients.indexOf(p) >= 0 && p.st === "readyPharm") gotMed(p); }
  function usersOf(k, p) { return G.patients.filter(function (q) { return q !== p && q.at === k; }).length; }
  function isFull(k, p) { return !!ST[k] && ST[k].sprite && usersOf(k, p) >= capOf(k); }
  function busyTags() {
    Object.keys(ST).forEach(function (k) { var s = ST[k]; if (s.tag) s.tag.classList.toggle("busy", usersOf(k, null) >= capOf(k)); });
  }
  function send(p, k, byNurse) {
    if (G.patients.indexOf(p) < 0) return;
    if (targetOf(p) !== k) return;
    if (isFull(k, p)) return;
    if (k === "reception" && p.st === "needPay") { p.st = "walking"; moveTo(p, "reception", function () { p.st = "paying"; p.treatLeft = p.treatTotal = V.payTime; }); return; }
    if (k === "reception") {
      moveTo(p, "reception", function () { p.st = "registering"; p.treatLeft = p.treatTotal = V.regTime; });   // 掛好號就在服務台等，等院長或護理師帶去診間
      p.st = "walking"; return;
    }
    if (k === "consult") {
      var dx = p.st === "needDx";
      p.st = "walking";
      moveTo(p, "consult", function () { p.st = dx ? "readyDx" : "readyAsk"; if (byNurse) pulse(p); });
      return;
    }
    if (k === "neuroLab" || k === "bloodLab") { p.st = "walking"; moveTo(p, k, function () { p.st = "readyLab"; }); return; }
    if (V.treatRooms[k]) { p.st = "walking"; moveTo(p, k, function () { arriveTreat(p, k); }); return; }
    if (k === "pharmacy") { p.st = "walking"; moveTo(p, "pharmacy", function () { p.st = S.nurses.pharm ? "pharmWait" : "readyPharm"; p.pq = G.t; }); return; }
  }
  function pulse() {}

  /* ---------- 治療 ---------- */
  function inRoom(k) { return G.patients.filter(function (q) { return q.room === k && q.st === "treating"; }).length; }
  function arriveTreat(p, k) {
    p.room = k;
    if (k === "endo" && !p.cured) { p.st = "readyCure"; return; }
    startTreatOrQueue(p);
  }
  // 前一位送去治療（或看完）了，下一位就早點來
  function hurry(p) { if (G && !p.hurried) { p.hurried = true; G.nextAt = Math.min(G.nextAt, G.t + 2); } }
  function startTreatOrQueue(p) {
    hurry(p);
    if (inRoom(p.room) < S.slots[p.room]) {
      p.st = "treating";
      var factor = 1;
      if (p.room === "endo" && S.boosts.iv_pump_stand) factor = 0.8;
      if (p.room !== "endo" && S.boosts.rehab_tools) factor = 0.8;
      p.treatLeft = p.treatTotal = V.treatTime * factor;
    } else { p.st = "queue"; }
  }

  function pay(p) {
    var v = V, earn;
    if (p.result === "wrong") earn = v.fee / 2;
    else { earn = v.fee + (p.wasted === 0 ? v.precisionTip : 0) + (p.c.v.dept === "endo" ? (p.cureTries <= 1 ? v.treatTip : 0) : v.treatTip); }
    G.coin = (G.coin || 0) + earn; G.income += earn;
    floatText(p, "+" + money(earn), "gold"); showCoin();
    if (S.nurses.rec) setTimeout(collect, 1200);
    leave(p, p.result === "wrong" ? "wrong" : "ok");
  }
  function leave(p, how) {
    hurry(p);
    G.patients.splice(G.patients.indexOf(p), 1);
    if (SEL === p) unselect();
    G.log.push({ id: p.c.id, who: p.c.who, how: how, c: p.c });
    var lv0 = repLv(); S.rep = Math.max(0, (S.rep || 0) + { ok: 10, wrong: 3, left: -5 }[how]); G.rep = (G.rep || 0) + { ok: 10, wrong: 3, left: -5 }[how];
    if (repLv() > lv0) { var un = Object.keys(ST).filter(function (k) { return ST[k].plot && ST[k].plot.lv === repLv(); }).map(function (k) { return ST[k].label; });
      var got = lvUnlocks(); if (got.length) drawRoom();
      setTimeout(function () { banner("⭐ 診所升到 Lv" + repLv() + "！", got.length ? "🎁 開放新的檢查：" + got.join("、") : "口碑越來越好，病人更信任你了"); }, 600); }
    S.book[p.c.id] = { ok: how === "ok", day: S.day };
    if (how === "ok") S.okTotal = (S.okTotal || 0) + 1;
    if (how === "wrong" && S.returns.indexOf(p.c.id) < 0) S.returns.push(p.c.id);
    if (how === "left") { p.el.classList.add("angry"); var mk = p.el.querySelector(".mark"); mk.innerHTML = icon("angry"); mk.dataset.k = "angry"; mk.className = "mark on"; floatText(p, "💢 等太久，生氣走了", "bad"); }
    var d = P(1.06, 0.72);
    p.el.style.transition = "left 1.2s linear, top 1.2s linear, opacity 1.2s";
    p.el.style.left = (d.x - 28) + "px"; p.el.style.top = (d.y - 112) + "px"; p.el.style.opacity = "0";
    setTimeout(function () { p.el.remove(); }, 1300);
    persist(); hud();
    freeSlotCheck();
  }
  function freeSlotCheck() { G.patients.forEach(function (q) { if (q.st === "queue") startTreatOrQueue(q); }); }

  /* ---------- 每一格時間 ---------- */
  var last = 0;
  function tick(now) {
    if (!G) return;
    var dt = Math.min(0.25, (now - (last || now)) / 1000); last = now;
    if (!G.paused) {   // 學生在看診、回答問題時，時間和耐心照樣在走（只有看玩法、排行榜時暫停）
      if (!G.modal) dirStep(dt);
      G.t += dt;
      if (!G.closing && G.t >= V.dayLength) { G.closing = true; banner("🌙 今天的門診結束！", "不再有新病人，把還在診所裡的病人看完"); setTip(""); }
      if (!G.closing && G.t >= G.nextAt) spawn();
      var drain = 100 / V.patienceTime * (1 - calm() / 100);
      G.patients.slice().forEach(function (p) {
        if (!p.walking && IDLE[p.st] && p.result !== "ok") {   // 診斷正確後就不會被氣走
          p.pat -= drain * dt;
          if (p.pat <= 0) { p.pat = 0; if (!G.modal) { leave(p, "left"); return; } }   // 視窗開著時先不讓病人離開，關掉後才走
        }
        if (p.st === "treating") {
          p.treatLeft -= dt;
          if (p.treatLeft <= 0) { p.st = "needPharm"; p.room = null; floatText(p, "✨ 治療完成！"); toWaiting(p); freeSlotCheck(); }
        }
        if (p.st === "dispensing") { p.treatLeft -= dt; if (p.treatLeft <= 0) gotMed(p); }
        if (p.st === "registering") { p.treatLeft -= dt; if (p.treatLeft <= 0) { p.st = "reg"; floatText(p, "📝 掛好號了"); } }
        if (p.st === "paying") { p.treatLeft -= dt; if (p.treatLeft <= 0) { p.st = "payDone"; pay(p); } }
        if (NUR && !NUR.busy && !p.walking && !p.busy && (p.st === "door" || p.st === "reg" || p.st === "needDx" || p.st === "needPharm") && !isFull(targetOf(p), p)) guideGo(p);
        if (false) { p.auto = true; (function (q) { setTimeout(function () { q.auto = false; if (G.patients.indexOf(q) >= 0 && q.st === "door") send(q, "reception", true); }, 700 - S.nurseLv * 200); })(p); }
        if (S.nurses.rec && !p.walking && !p.auto && p.st === "needPay") { p.auto = true; (function (q) { setTimeout(function () { q.auto = false; if (G.patients.indexOf(q) >= 0 && !q.walking) send(q, targetOf(q), true); }, 700 - S.nurseLv * 200); })(p); }
        refresh(p);
      });
      if (S.nurses.pharm && !G.patients.some(function (q) { return q.st === "dispensing"; })) {
        var nx = G.patients.filter(function (q) { return q.st === "pharmWait"; }).sort(function (a, b) { return a.pq - b.pq; })[0];
        if (nx) { nx.st = "dispensing"; nx.treatLeft = nx.treatTotal = V.pharmTime; }
      }
      if (G.closing && !G.patients.length && !G.ended) { G.ended = true; setTimeout(endDay, 800); }
      hud();
    }
    requestAnimationFrame(tick);
  }

  var MARK = { readyAsk: "alert", readyLab: "alert", readyDx: "alert", readyCure: "alert", readyPharm: "alert", queue: "chair", pharmWait: "chair" };
  function refresh(p) {
    if (!p.el) return;
    var bar = p.el.querySelector(".bar i"), mk = p.el.querySelector(".mark");
    var bw = bar.parentNode;
    var tm = p.st === "treating" || p.st === "dispensing" || p.st === "registering" || p.st === "paying";
    bw.classList.toggle("clock", tm);
    if (tm) {
      // 時鐘用 SVG 畫（舊版 iPad 的 Safari 也看得到）：白底方框裡，藍色扇形慢慢補成一個完整的圓
      var pie = bw.querySelector("svg.pie");
      if (!pie) { bw.insertAdjacentHTML("beforeend", '<svg class="pie" viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="18" fill="#e3ecef"/><circle class="arc" cx="20" cy="20" r="9" fill="none" stroke="#4b9be0" stroke-width="18" transform="rotate(-90 20 20)" stroke-dasharray="0 56.55"/></svg>'); pie = bw.querySelector("svg.pie"); }
      var f = Math.max(0, Math.min(1, 1 - p.treatLeft / p.treatTotal)), L = 56.55;
      pie.querySelector(".arc").setAttribute("stroke-dasharray", (f * L).toFixed(2) + " " + L);
      bar.className = "treat";
    }
    else { bar.style.width = p.pat + "%"; bar.className = p.pat < 30 ? "low" : p.pat < 60 ? "mid" : ""; }
    var todo = !!NEXT[p.st] && !p.walking, t = todo ? targetOf(p) : null;
    var ik = MARK[p.st] || (t && IC[t]) || "";
    if (mk.dataset.k !== ik) { mk.dataset.k = ik; mk.innerHTML = ik ? icon(ik) : ""; }
    mk.className = "mark" + (ik ? " on" : "");
    p.el.classList.toggle("ready", /^ready/.test(p.st));
    p.el.classList.toggle("todo", todo);
    p.el.classList.toggle("low", p.pat < 30 && !!IDLE[p.st]);
  }

  var STXT = { door: "帶去服務台掛號", reg: "帶去診間問診", readyAsk: "💬 在診間等你問診", needTest: "帶去檢查室", readyLab: "🔬 在檢查室等你", needDx: "帶回診間下診斷",
    readyDx: "🩺 等你下診斷", needTreat: "帶去治療室", readyCure: "💉 等你選治療", queue: "⏳ 排隊等治療", treating: "治療中", needPharm: "帶去藥局", readyPharm: "💊 在藥局等你給藥", pharmWait: "⏳ 排隊等拿藥", dispensing: "藥師配藥中", registering: "📝 掛號中", paying: "💰 繳費中", needPay: "帶去服務台繳費", walking: "走路中…" };
  var plT = 0;
  function plist(force) {
    var box = $("#plist"); if (!box || (!force && G.t - plT < 0.3)) return; plT = G.t;
    var ids = G.patients.map(function (p) { return p.id; }).join(",");
    if (box.dataset.ids !== ids) {
      box.dataset.ids = ids;
      box.innerHTML = G.patients.length ? G.patients.map(function (p) { return '<button class="pc" data-id="' + p.id + '"><img src="' + img(p.c.v.sprite) + '" alt=""><span><b>' + esc(p.c.who.split("，")[0]) + '</b><small></small><i class="pb"><i></i></i></span></button>'; }).join("") : '<p class="muted">還沒有病人，等一下就會有人來</p>';
      $$(".pc", box).forEach(function (b) { b.onclick = function () { var id = +b.getAttribute("data-id"); var p = G.patients.filter(function (q) { return q.id === id; })[0]; if (p) tapPatient(p); }; });
    }
    G.patients.forEach(function (p) {
      var b = box.querySelector('.pc[data-id="' + p.id + '"]'); if (!b) return;
      b.querySelector("small").textContent = p.walking ? "走路中…" : (STXT[p.st] || "");
      b.querySelector(".pb i").style.width = (p.st === "treating" ? 100 * (1 - p.treatLeft / p.treatTotal) : p.pat) + "%";
      b.classList.toggle("ready", /^ready/.test(p.st)); b.classList.toggle("sel", SEL === p);
    });
  }

  function hud() {
    if (G) plist();
    $("#hDay").innerHTML = "DAY <b>" + S.day + "</b>";
    var left = Math.max(0, V.dayLength - (G ? G.t : 0));
    $("#hClock").textContent = G && G.closing ? "門診結束" : Math.floor(left / 60) + ":" + ("0" + Math.floor(left % 60)).slice(-2);
    var lv = repLv(), lo = REP_LV[lv - 1], hi = REP_LV[lv] || lo + 200;
    $("#hRep").textContent = "Lv" + lv; $("#hRepBar").style.width = Math.min(100, 100 * ((S.rep || 0) - lo) / (hi - lo)) + "%";
    var mt = money(S.money), hm = $("#hMoney");
    if (hm.textContent !== mt) { if (hm.textContent) shake(hm.parentNode); hm.textContent = mt; }
    $("#hRing").style.setProperty("--p", G ? Math.min(100, 100 * G.t / V.dayLength) : 0);
    if (G && (G.t * 4 | 0) !== FT) { FT = G.t * 4 | 0; finger(); busyTags(); if (!G.modal && !SEL) setTip(""); }
  }
  function pname(p) { return p.c.who.split("，")[0]; }
  function setTip(h, icon) {
    if (!h) { var d = defaultTip(); h = d[1]; icon = d[0]; }
    $("#tip").innerHTML = h; var ti = $("#tipI"); ti.textContent = icon || "💡"; ti.classList.remove("pop"); void ti.offsetWidth; ti.classList.add("pop");
  }
  function defaultTip() {
    if (!G) return ["💡", ""];
    if (G.closing) return ["🌙", "門診結束：把還在的病人看完，就會結算今天的成果"];
    var r = G.patients.filter(function (p) { return /^ready/.test(p.st); });
    if (G.coin && !S.nurses.rec) return ["💰", "服務台上有金幣，點一下把錢收進來！"];
    if (r.length) return ["❗", "<b>" + esc(pname(r[0])) + "</b> 在等你！點頭上有 ❗ 的病人開始看診 <u class=\"find\">找病人在哪</u>"];
    var t = G.patients.filter(function (p) { return NEXT[p.st] && !p.walking; });
    if (t.length) return ["👆", "點病人，再點他頭上泡泡畫的地方，就能帶他過去"];
    if (!G.patients.length) return ["🚪", "等一下就有病人上門囉⋯⋯"];
    return ["💡", "病人走路、治療的時候不會扣耐心，放心！"];
  }
  function shake(el) { if (!el) return; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
  var banT;
  function banner(big, small) {
    var b = $("#banner"); b.innerHTML = "<div><b>" + big + "</b>" + (small ? "<small>" + small + "</small>" : "") + "</div>"; b.hidden = false;
    b.classList.remove("on"); void b.offsetWidth; b.classList.add("on");
    clearTimeout(banT); banT = setTimeout(function () { b.hidden = true; }, 2300);
  }
  function confetti(box) {
    var cols = ["#ffd24a", "#3fbf7f", "#4b9be0", "#e0645a", "#b07cd8"];
    for (var i = 0; i < 26; i++) { var c = document.createElement("i"); c.className = "cf"; c.style.left = (8 + Math.random() * 84) + "%"; c.style.background = cols[i % 5];
      c.style.animationDelay = (Math.random() * 0.3) + "s"; c.style.setProperty("--dx", (Math.random() * 120 - 60) + "px"); c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg"); box.appendChild(c); }
  }
  var FT = 0;
  function finger() {
    var f = $("#finger"); if (!f || !G) return;
    var show = null;
    if (!G.modal) {
      if (SEL && SEL.hint) { var t = targetOf(SEL); if (t && ST[t]) { var q = P(ST[t].u, ST[t].v); show = [q.x, q.y - 40]; } }
      else if (!SEL) { var h = G.patients.filter(function (p) { return p.hint && !p.walking && (NEXT[p.st] || /^ready/.test(p.st)); })[0]; if (h) show = [h.x + 18, h.y - 30]; }
    }
    if (!show) { f.hidden = true; return; }
    f.hidden = false; f.style.left = show[0] + "px"; f.style.top = show[1] + "px";
  }
  var toastT;
  function toast(t) { var el = $("#toast"); el.textContent = t; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove("on"); }, 2200); }
  function floatText(p, t, cls) {
    var el = document.createElement("div"); el.className = "float " + (cls || ""); el.textContent = t;
    el.style.left = (p.x - 150) + "px"; el.style.top = (p.y - 170) + "px"; el.style.zIndex = 5000;
    stage.appendChild(el); setTimeout(function () { el.remove(); }, 1600);
  }

  /* ---------- 彈出視窗 ---------- */
  function modal(html, cls) {
    var m = $("#modal"); G.modal = true;
    m.innerHTML = '<div class="sheet pop ' + (cls || "") + '">' + html + "</div>"; m.hidden = false; finger();
    return m;
  }
  function closeModal() { var m = $("#modal"); m.hidden = true; m.innerHTML = ""; if (G) G.modal = false; setTip(""); }
  function ptHead(p, extra) {
    return '<div class="phead"><img src="' + img(p.c.v.sprite) + '" alt=""><div><div class="who">' + esc(p.c.who) + (p.ret ? '<span class="badge">回診</span>' : "") +
      '</div><div class="say">「' + esc(p.c.complaint) + '」</div></div>' + (extra || "") + "</div>";
  }
  function mistake(p) { p.pat = Math.max(p.result === "ok" ? 10 : 0, p.pat - V.mistakeCost); }   // 診斷正確後耐心不會扣到 0

  // 1. 問診＋分科
  function openAsk(p) {
    var qs = p.c.questions.map(function (q, i) { return '<button class="q" data-i="' + i + '"><span>' + esc(q.q) + '</span><em hidden>' + esc(q.a) + "</em></button>"; }).join("");
    var m = modal(ptHead(p) +
      '<h3 class="ttl">💬 初步問診</h3><p class="muted">點問題卡片聽聽病人怎麼說（不問也可以），再決定要掛哪一科。</p><div class="qgrid">' + qs + "</div>" +
      '<div class="fb" id="fb"></div><div class="row end"><button class="dept neuro" data-d="neuro">🧠 掛神經科</button><button class="dept endo" data-d="endo">🧪 掛內分泌科</button></div>');
    $$(".q", m).forEach(function (b) { b.onclick = function () { b.classList.add("open"); b.querySelector("em").hidden = false; }; });
    if (p.hint) $(".dept[data-d='" + p.c.v.dept + "']", m).classList.add("hint");
    $$(".dept", m).forEach(function (b) {
      b.onclick = function () {
        var d = b.getAttribute("data-d");
        if (d !== p.c.v.dept) { mistake(p); b.classList.add("no"); b.disabled = true; shake(b); $("#fb", m).innerHTML = '<div class="bad">🤔 病人說：「醫生，我覺得不太像' + V.depts[d] + '的問題耶⋯⋯」（耐心 −' + V.mistakeCost + "）</div>"; if (p.pat <= 0) { closeModal(); leave(p, "left"); } return; }
        p.dept = d; p.st = "needTest"; closeModal(); toWaiting(p); toast((d === "neuro" ? "🧠 " : "🧪 ") + pname(p) + " 掛好" + V.depts[d] + "了！接著帶去 " + ST[targetOf(p)].icon + " " + ST[targetOf(p)].label);
      };
    });
  }

  // 2. 檢查
  function resultOf(p, t) {
    var r = (p.c.v.results || {})[t];
    if (!r && p.c.v.tests.indexOf(t) >= 0) r = p.c.check;
    if (!r && p.c.v.coma && /^(sense|memory|ruler|breath|hearing)$/.test(t)) r = { type: "text", title: V.tests[t].name, say: "病人昏迷，叫不醒，沒辦法回答問題、做動作，也沒辦法吹氣，這項檢查無法進行。" };
    if (!r) r = V.normal[t];   // 沒有特別設定：顯示正常的結果
    if (!r) return null;
    var map = p.c.sideMap || {}, age = +((String(p.c.who).match(/(\d+) 歲/) || [])[1] || 30);
    map["{PUB}"] = age <= 9 ? "還沒進入青春期，這個年紀屬於正常" : age <= 11 ? "還沒開始或剛開始發育，這個年紀都屬於正常" : "已經開始發育，屬於正常";
    r = JSON.parse(JSON.stringify(r).replace(/\{S\}|\{O\}|\{PUB\}/g, function (m) { return map[m] || m; }));
    if (r.spotBy) r.spot = p.c.side === "left" ? "left" : "right";
    return r;
  }
  function openLab(p) {
    var room = p.c.v.dept === "neuro" ? "neuroLab" : "bloodLab";
    var list = Object.keys(V.tests).filter(function (t) { return V.tests[t].room === room && owned(t); });
    function btns() {
      return list.map(function (t) {
        var o = owned(t), done = p.tests.indexOf(t) >= 0;
        return '<button class="test' + (done ? " done" : "") + (p.hint && p.c.v.tests.indexOf(t) >= 0 && !done ? " hint" : "") + '" data-t="' + t + '"' + (o ? "" : " disabled") + ">" +
          esc(V.tests[t].name) + "<small>" + (o ? (done ? "看結果" : money(V.testCost)) : "🔒 " + (built(plotOf(t)) ? "要買儀器" : "未解鎖")) + "</small></button>";
      }).join("");
    }
    var m = modal(ptHead(p) + '<div class="lab"><div class="tests"><h3 class="ttl">' + stIcon(room) + " " + V.rooms[room] + '</h3><div id="tl">' + btns() + '</div></div><div class="result" id="res"><div class="nothing">🔬<br>從左邊選一項檢查<br><small>每項 $50，沒用的檢查也要付錢，想清楚再選！</small></div></div></div>' +
      '<div class="row end"><button class="primary" id="ok" disabled>檢查完了，回診間</button></div>', "wide");
    function bind() {
      $$(".test", m).forEach(function (b) { b.onclick = function () { show(b.getAttribute("data-t")); }; });
    }
    function show(t) {
      if (p.tests.indexOf(t) < 0) { p.tests.push(t); S.money -= V.testCost; G.spent += V.testCost; if (p.c.v.tests.indexOf(t) < 0) p.wasted++; hud(); }
      $("#tl", m).innerHTML = btns(); bind();
      $$(".test", m).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === t); });
      var r = resultOf(p, t), box = $("#res", m);
      if (!r) { box.innerHTML = '<h3>' + esc(V.tests[t].name) + '</h3><div class="nothing">🤷<br>這項檢查沒有找到有用的線索<br><small>想想看：病人的症狀跟哪個構造有關？</small></div>'; }
      else {
        var q = r.quiz;
        box.innerHTML = "<h3>" + esc(r.title || V.tests[t].name) + "</h3>" + (r.extra ? '<div class="vis small t-' + r.type + '">' + window.Checks.render(r) + "</div>" : window.Checks.render(r)) + (r.extra ? window.Checks.render({ type: "table", head: r.extra.head, rows: r.extra.rows }) : "") + (r.say ? '<p class="say2">' + esc(r.say) + "</p>" : "") +
          (q ? '<div class="quiz"><b>看圖小題（答對 +' + money(V.quizBonus) + "）</b> " + esc(q.q) + '<div class="qopts">' + q.options.map(function (o, i) { return '<button data-i="' + i + '">' + esc(o) + "</button>"; }).join("") + '</div><div class="qfb"></div></div>' : "");
        window.Checks.bind(r, box);
        if (q) {
          var qk = p.c.id + t;
          $$(".qopts button", box).forEach(function (b) {
            b.onclick = function () {
              if (p["q_" + qk] != null) return; var i = +b.getAttribute("data-i"); p["q_" + qk] = i;
              var ok = i === q.answer;
              $$(".qopts button", box).forEach(function (x, j) { x.disabled = true; if (j === q.answer) x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
              if (ok) { S.money += V.quizBonus; G.income += V.quizBonus; hud(); }
              $(".qfb", box).innerHTML = (ok ? "✅ 答對了！" : "❌ 答錯了，再仔細看看圖。") + " " + esc(q.explain);
            };
          });
        }
      }
      $("#ok", m).disabled = false;
    }
    bind();
    if (p.tests.length) { $("#ok", m).disabled = false; }
    $("#ok", m).onclick = function () { p.st = "needDx"; closeModal(); toWaiting(p); toast("📋 檢查做完了！帶 " + pname(p) + " 回 🩺 診間下診斷"); };
  }

  // 3. 診斷：檢查紀錄寫成文字或小表格
  // 診斷時的檢查紀錄：表格或文字結果，加上檢查時的小總結（看圖小題答過才顯示解說）
  function noteOf(r, done) {
    if (!r) return "：沒有找到有用的線索";
    var yn = function (v) { return v === true ? "✔ 正常" : v === false ? "✘ 異常" : "—"; };
    var t = r.extra ? { type: "table", head: r.extra.head, rows: r.extra.rows } : r, body = "";
    if (t.type === "table" && t.rows) body = '<table class="mini"><tr>' + t.head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr>" +
      t.rows.map(function (w) { return '<tr class="' + (w[3] === false ? "lost" : "") + '"><td>' + esc(w[0]) + "</td><td><b>" + esc(w[1]) + "</b></td><td>" + esc(w[2]) + "</td></tr>"; }).join("") + "</table>";
    else if (t.type === "sense" && t.rows) body = '<table class="mini"><tr><th>部位</th><th>感覺</th><th>動作</th></tr>' +
      t.rows.map(function (w) { return '<tr class="' + (w[1] ? "" : "lost") + '"><td>' + esc(w[0]) + "</td><td>" + yn(w[1]) + "</td><td>" + yn(w[2]) + "</td></tr>"; }).join("") + "</table>";
    if (body) { if (r.say) body += '<p class="sum1">' + esc(r.say) + "</p>"; }
    else body = "：" + esc(r.say || (r.quiz && done ? "" : r.quiz ? "已做檢查（看圖小題還沒回答）" : "有發現異常"));
    if (r.quiz && done) body += '<p class="sum1">💡 ' + esc(r.quiz.explain) + "</p>";
    return body;
  }
  function openDx(p) {
    var d = p.c.v.dept, pick = { organ: [], level: null }, ans = [].concat(p.c.v.organ), need = ans.length;
    var notes = p.tests.map(function (t) { return '<li><b>' + esc(V.tests[t].name) + '</b>' + noteOf(resultOf(p, t), p["q_" + p.c.id + t] != null) + "</li>"; }).join("");
    var orgs = V.organs[d].map(function (o) { return '<button class="org ' + d + '" data-o="' + o[0] + '">' + o[1] + "</button>"; }).join("");
    var lv = d === "endo" ? '<h4 id="lvq">先選構造，再判斷激素的量</h4><div class="opts" id="lv">' + V.levels.map(function (l) { return '<button class="lvl" data-l="' + l[0] + '">' + l[1] + "</button>"; }).join("") + "</div>" : "";
    var m = modal(ptHead(p) + '<div class="dxgrid"><div><h3 class="ttl">📋 檢查紀錄</h3><ul class="notes">' + (notes || "<li>沒有做檢查</li>") + '</ul></div><div><h3 class="ttl">🩺 下診斷</h3><h4>哪個構造出了問題？<small class="muted">（選 ' + need + ' 個）</small></h4><div class="opts">' + orgs + "</div>" + lv + "</div></div>" +
      '<div class="row end"><button class="primary" id="ok" disabled>確定診斷</button></div>', "wide");
    if (p.hint) { ans.forEach(function (o) { $(".org[data-o='" + o + "']", m).classList.add("hint"); }); if (lv) $(".lvl[data-l='" + p.c.v.level + "']", m).classList.add("hint"); }
    function upd() { $("#ok", m).disabled = !(pick.organ.length === need && (d !== "endo" || pick.level)); }
    $$(".org", m).forEach(function (b) { b.onclick = function () { var o = b.getAttribute("data-o"), at = pick.organ.indexOf(o);
      if (need === 1) pick.organ = [o]; else if (at >= 0) pick.organ.splice(at, 1); else { pick.organ.push(o); if (pick.organ.length > need) pick.organ.shift(); }
      $$(".org", m).forEach(function (x) { x.classList.toggle("on", pick.organ.indexOf(x.getAttribute("data-o")) >= 0); }); var hq = $("#lvq", m); if (hq) hq.textContent = (V.hormoneOf[pick.organ[0]] || "激素") + "的量怎麼了？"; upd(); }; });
    $$(".lvl", m).forEach(function (b) { b.onclick = function () { pick.level = b.getAttribute("data-l"); $$(".lvl", m).forEach(function (x) { x.classList.toggle("on", x === b); }); upd(); }; });
    $("#ok", m).onclick = function () {
      var ok = pick.organ.length === need && ans.every(function (o) { return pick.organ.indexOf(o) >= 0; }) && (d !== "endo" || pick.level === p.c.v.level);
      hurry(p);   // 下完診斷，下一位病人就來
      if (ok) {
        p.result = "ok";
        var v = p.c.v, nextTxt;
        if (d === "endo" && !v.room) { nextTxt = "下一步：帶去「內分泌病床」選擇治療方式。"; p.st = "needTreat"; }
        else if (v.room) { nextTxt = "下一步：帶去「" + V.treatRooms[v.room] + "」。" + esc(v.note); p.st = "needTreat"; }
        else if (v.leave) { nextTxt = esc(v.note); p.st = "leaving"; }
        else { nextTxt = esc(v.note) + "（不用治療，直接去繳費）"; p.st = "needPay"; hurry(p); }
        var vm = modal('<div class="verdict ok"><div class="big">🎉 診斷正確！</div><p class="dxname">這位病人應該是：<b>「' + esc(p.c.name) + '」</b></p><p class="key">📌 ' + esc(p.c.tip || "") + '</p><p>' + nextTxt + '</p><div class="row end"><button class="primary" id="ok2">太好了！</button></div></div>'); confetti(vm.querySelector(".sheet"));
      } else {
        p.result = "wrong"; mistake(p); p.st = "needPay"; hurry(p);
        modal('<div class="verdict bad"><div class="big">😵 診斷錯了⋯⋯</div><p class="key">💡 提示：' + esc(p.c.hint || "") + '</p><p>病人先去繳費（只付一半），<b>明天會再來回診</b>，到時候再挑戰一次！</p><div class="row end"><button class="primary" id="ok2">知道了</button></div></div>'); shake($("#modal .sheet"));
      }
      $("#ok2").onclick = function () { closeModal(); if (p.result === "ok" && p.c.v.leave) { pay(p); return; } if (p.pat <= 0 && p.result !== "ok") leave(p, "left"); else { if (p.pat < 30 && p.result === "ok") p.pat = 30; toWaiting(p); } };
    };
  }

  // 4. 內分泌選治療
  function openCure(p) {
    var opts = shuffle(V.cures).map(function (c) { return '<button class="cure" data-c="' + c[0] + '">' + c[1] + "</button>"; }).join("");
    var m = modal(ptHead(p) + "<h3 class='ttl'>💉 選擇治療方式</h3><p class='muted'>診斷：" + esc(p.c.name) + '</p><div class="opts cures">' + opts + '</div><div class="fb" id="fb"></div>');
    if (p.hint) $(".cure[data-c='" + p.c.v.cure + "']", m).classList.add("hint");
    $$(".cure", m).forEach(function (b) {
      b.onclick = function () {
        var c = b.getAttribute("data-c"); p.cureTries++;
        if (c !== p.c.v.cure) { mistake(p); b.classList.add("no"); b.disabled = true; shake(b); $("#fb", m).innerHTML = '<div class="bad">😣 病人說：「好像沒有比較好⋯⋯」再選一次。（耐心 −' + V.mistakeCost + "）</div>"; if (p.pat <= 0) { closeModal(); leave(p, "left"); } return; }
        p.cured = true; closeModal();
        if (c === "none") { p.st = "needPay"; p.room = null; hurry(p); toWaiting(p); toast("😌 不用治療！帶 " + pname(p) + " 去服務台繳費"); return; }
        startTreatOrQueue(p);
      };
    });
  }

  /* ---------- 一天的開始與結束 ---------- */
  // 檢查項目依天數免費開放
  function lvUnlocks() {   // 依診所等級開放新的檢查（以前是依天數）
    var got = [];
    V.unlocks.forEach(function (u) {
      if (repLv() >= u[0] && !S.owned[u[1]]) {
        S.owned[u[1]] = true; var k = plotOf(u[1]);
        if (k && !S.rooms[k]) { S.rooms[k] = true; got.push(ST[k].label); }
        got.push(V.tests[u[1]].name);
      }
    });
    if (got.length) persist();
    return got;
  }
  function startDay() {
    closeModal();
    G = { t: 0, nextAt: 1.5, patients: [], today: [], log: [], income: 0, spent: 0, modal: false, closing: false };
    var got = lvUnlocks();
    drawRoom(); hud(); setTip(""); banner("☀️ DAY " + S.day, got.length ? "🎁 新開放的檢查：" + got.join("、") : "開始看診！病人陸續上門");
    last = 0; requestAnimationFrame(tick);
  }
  // 排行榜：比累計診斷正確的病人數，同分比病歷本收集到（診斷正確過）的病例數
  function sendScore() {
    if (!CLOUD || !CLOUD.submitScore || !CLOUD.who || !CLOUD.who()) return Promise.resolve();
    // 排行榜：先比完成了幾天，同天數再比累計賺到的錢（買東西不會讓名次下降）
    var force = S.scoreV !== 2;   // 舊版是比診斷正確人數，第一次送新分數時直接蓋掉
    return Promise.resolve(CLOUD.submitScore(Math.min(100000, S.dayDone || 0), Math.min(100000, Math.round(S.earned || 0)), force))
      .then(function (ok) { if (force && ok) { S.scoreV = 2; persist(); } }).catch(function () {});
  }
  function openRank() {
    if (!CLOUD || !CLOUD.showBoard) return toast("目前連不上排行榜");
    var wasG = G && !G.paused; if (wasG) G.paused = true;
    sendScore().then(function () { return CLOUD.showBoard({ title: "怪病診療室排行榜", note: "先比完成了幾天，天數一樣再比累計賺到的錢。", unit: "天", fmt: function (d, m) { return "第 " + d + " 天・$" + m; } }).then(function () {
      var c = document.querySelector(".bc-ov #bc-close");
      if (c) c.addEventListener("click", function () { if (wasG && G) G.paused = false; }); else if (wasG && G) G.paused = false;
    }); });
  }
  function endDay() {
    collect();
    if (!G.counted) { G.counted = true; S.dayDone = Math.max(S.dayDone || 0, S.day); S.earned = (S.earned || 0) + G.income; persist(); sendScore(); }   // 看解說再回來會重跑 endDay，只算一次
    var ok = G.log.filter(function (l) { return l.how === "ok"; }).length, wrong = G.log.filter(function (l) { return l.how === "wrong"; }).length, left = G.log.filter(function (l) { return l.how === "left"; }).length;
    var order = G.log.slice().sort(function (a, b) { var r = { wrong: 0, left: 1, ok: 2 }; return r[a.how] - r[b.how]; });
    var rows = order.map(function (l, i) { return '<button class="bk ' + l.how + '" data-i="' + i + '"><b>' + { ok: "✅", wrong: "❌", left: "😠" }[l.how] + "</b> " + esc(l.who.split("，")[0]) + "<small>" + esc(l.c.name) + "</small></button>"; }).join("");
    var all = ok + wrong + left, star = !all ? 0 : ok / all >= 0.8 && left === 0 ? 3 : ok / all >= 0.5 ? 2 : ok ? 1 : 0;
    var stars = '<div class="stars">' + [0, 1, 2].map(function (i) { return '<i class="' + (i < star ? "on" : "") + '" style="animation-delay:' + (0.3 + i * 0.25) + 's">★</i>'; }).join("") + "</div>";
    var cheer = ["明天再加油！", "還不錯，繼續努力！", "做得很好！", "完美的一天！"][star];
    var m = modal('<div class="endhead"><h2>🌙 第 ' + S.day + ' 天結束　' + cheer + "</h2>" + stars + '</div><div class="sum"><div><b>' + money(G.income) + '</b>收入</div><div><b>' + money(G.spent) + '</b>檢查費用</div><div><b>' + ok + '</b>診斷正確</div><div><b>' + wrong + '</b>診斷錯誤（明天回診）</div><div><b>' + left + "</b>等太久離開</div></div>" +
      '<h3 class="ttl">📒 今天的病歷本 <small class="muted">點一下看解說</small></h3><div class="bkgrid">' + (rows || '<p class="muted">今天沒有病人</p>') + '</div><div class="row end"><button class="primary big" id="shop">🛒 前往商店</button></div>', "wide");
    $$(".bk", m).forEach(function (b) { b.onclick = function () { var l = order[+b.getAttribute("data-i")]; explain(l.c, function () { endDay2(); }); }; });
    $("#shop", m).onclick = function () { S.day++; persist(); G.modal = true; openShop(true); };
    function endDay2() { endDay(); }
  }
  function explain(c, back) {
    var m = modal('<h2>' + esc(c.name) + '</h2><p class="muted">' + esc(c.who) + "</p><p>" + esc(c.explain) + '</p><p class="key">重點：' + esc(c.tip || "") + '</p><div class="row end"><button class="primary" id="back">返回</button></div>');
    $("#back", m).onclick = back;
  }

  /* ---------- 商店 ---------- */
  function shopItems(tab) {
    var items = [];
    function add(name, desc, price, done, act, rec, sprite, lock) { items.push({ name: name, desc: desc, price: price, done: done, act: act, rec: rec, sprite: sprite, lock: lock }); }
    if (tab === "machine" || /^plot:/.test(tab)) {
      var only = /^plot:/.test(tab) ? tab.slice(5) : null;
      var cheapest = Object.keys(V.tests).filter(function (k) { return !V.tests[k].basic && !S.owned[k] && built(plotOf(k)); }).sort(function (a, b) { return V.tests[a].price - V.tests[b].price; })[0];
      Object.keys(ST).forEach(function (k) {
        var s = ST[k]; if (!s.plot || (only && only !== k)) return;
        s.plot.tests.forEach(function (t) {
          if (!S.owned[t]) return;
          var x = V.tests[t], day = V.unlocks.filter(function (u) { return u[1] === t; })[0][0];
          var ids = Object.keys(V.cases).filter(function (id) { return V.cases[id].need === t; });
          add(x.name, "多 " + ids.length + " 位新病人", 0, S.owned[t], null, false, EXTRA.filter(function (e) { return e.test === t; })[0].sprite, S.owned[t] ? null : "⭐ Lv" + day + " 開放");
        });
      });
    }
    if (tab === "nurse") {
      Object.keys(V.nurses).forEach(function (k) { var n = V.nurses[k]; add(n.name, n.say, n.price, S.nurses[k], function () { S.nurses[k] = true; }, false, n.sprite); });
      if (S.nurseLv < V.nurseUp.length) add("護理師升級（第 " + (S.nurseLv + 1) + " 級）", "所有護理師做事更快", V.nurseUp[S.nurseLv], false, function () { S.nurseLv++; }, false, "nurse_guide");
    }
    if (tab === "treat" || /^room:/.test(tab)) {
      var one = /^room:/.test(tab) ? tab.slice(5) : null;
      Object.keys(V.treatRooms).forEach(function (k) {
        if (one && one !== k) return;
        var n = S.slots[k];
        if (n < 3) add(V.treatRooms[k] + "：第 " + (n + 1) + " 張床", "同時可以多治療一個人（現在 " + n + " 張）", V.slotPrice[n], false, function () { S.slots[k]++; }, false, ST[k].sprite);
        else if (one) add(V.treatRooms[k] + "：床位已滿級", "已經有 3 張床了", 0, true, null, false, ST[k].sprite);
      });
      Object.keys(V.boosts).forEach(function (k) {
        if (one && !((k === "iv_pump_stand" && one === "endo") || (k === "rehab_tools" && one !== "endo"))) return;
        var b = V.boosts[k]; add(b.name, b.say, b.price, S.boosts[k], function () { S.boosts[k] = true; }, false, k === "guideline" ? null : k);
      });
    }
    if (tab === "wait") {
      if (S.chair < V.chairs.length) { var ch = V.chairs[S.chair]; add(ch.name, (S.chair ? "升級候診椅，" : "排隊的病人有得坐，") + "耐心下降變慢 " + V.chairCalm + "%", ch.price, false, function () { S.chair++; }, false, ch.sprite); }
      Object.keys(V.decor).forEach(function (k) { var d = V.decor[k]; add(d.name, "耐心下降變慢 " + d.calm + "%", d.price, S.decor[k], function () { S.decor[k] = true; }, false, k); });
    }
    return items;
  }
  function itemsHTML(items) {
    return '<div class="items">' + (items.length ? items.map(function (it, i) {
      return '<div class="item' + (it.done ? " done" : "") + '">' + (it.sprite ? '<img src="' + img(it.sprite) + '" alt="">' : '<div class="noimg">🏗️</div>') +
        '<div class="txt"><b>' + esc(it.name) + (it.rec && !it.done && !it.lock ? '<span class="badge rec">推薦先買</span>' : "") + "</b><small>" + esc(it.desc) + "</small></div>" +
        (it.done ? '<span class="owned">✔ 完成</span>' : it.lock ? '<button class="buy" disabled>' + it.lock + "</button>" :
          '<button class="buy" data-i="' + i + '"' + (S.money < it.price ? " disabled" : "") + ">" + money(it.price) + "</button>") + "</div>";
    }).join("") : '<p class="muted">這一區都買齊了！</p>') + "</div>";
  }
  function bindBuy(m, items, reopen) {
    $$(".buy[data-i]", m).forEach(function (b) {
      b.onclick = function () {
        var it = items[+b.getAttribute("data-i")]; if (S.money < it.price) return;
        S.money -= it.price; it.act(); persist(); drawRoom(); toast("🎉 " + it.name + " 完成！"); reopen();
      };
    });
  }
  // 點一間科室：打開商店對應的分頁
  function tabFor(k) { return ST[k].plot ? "machine" : V.treatRooms[k] ? "treat" : { reception: "nurse", pharmacy: "nurse" }[k] || "machine"; }
  var SHOP_TABS = [["nurse", "護理師"], ["treat", "治療室"], ["wait", "候診區"], ["deco", "裝潢"]];
  function openShop(fromEnd, tab) {
    tab = tab && tab !== "machine" ? tab : "nurse";
    var items = tab === "deco" ? [] : shopItems(tab);
    var body;
    if (tab === "deco") {
      body = ["wall", "floor", "win"].map(function (k) {
        var c = V.colors[k];
        return '<div class="colrow"><b>' + c.name + '</b>' + c.opts.map(function (o, i) {
          var have = S.ownedColors[k].indexOf(i) >= 0, cur = S.colors[k] === i;
          return '<button class="col' + (cur ? " on" : "") + '" data-k="' + k + '" data-i="' + i + '"><i style="background:' + o[1] + '"></i>' + o[0] + "<small>" + (cur ? "使用中" : have ? "換上" : money(c.price)) + "</small></button>";
        }).join("") + "</div>";
      }).join("") + '<p class="muted">每一類第一次換新顏色，耐心下降變慢（壁紙 5%、地板 5%、窗框 3%）。買過的顏色可以免費換來換去。</p>';
    } else body = itemsHTML(items);
    var m = modal('<div class="shophead"><h2>🛒 商店</h2><div class="chip cash">💰 ' + money(S.money) + '</div><div class="chip">耐心下降變慢 ' + calm() + "%（最多 " + V.calmCap + '%）</div></div><div class="tabs">' +
      SHOP_TABS.map(function (t) { return '<button class="tab' + (t[0] === tab ? " on" : "") + '" data-t="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>" + body +
      '<div class="row end">' + (fromEnd ? '<button class="primary" id="go">開始第 ' + S.day + " 天</button>" : '<button class="primary" id="go">關閉</button>') + "</div>", "wide shop");
    $$(".tab", m).forEach(function (b) { b.onclick = function () { openShop(fromEnd, b.getAttribute("data-t")); }; });
    bindBuy(m, items, function () { openShop(fromEnd, tab); });
    $$(".col", m).forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-k"), i = +b.getAttribute("data-i"), c = V.colors[k];
      if (S.ownedColors[k].indexOf(i) < 0) { if (S.money < c.price) return toast("金額不足"); S.money -= c.price; S.ownedColors[k].push(i); }
      S.colors[k] = i; persist(); openShop(fromEnd, tab); }; });
    $("#go", m).onclick = function () { if (fromEnd) startDay(); else { closeModal(); drawRoom(); } };
  }

  /* ---------- 首頁、玩法、病歷本 ---------- */
  function helpHTML() {
    var steps = [["reception", "1 掛號", "點病人，再點<b>服務台</b>"], ["consult", "2 問診", "到<b>診間</b>聽症狀，選神經科或內分泌科"], ["neuro_exam", "3 檢查", "到<b>檢查室</b>挑有用的檢查"],
      ["doctor", "4 診斷", "回<b>診間</b>找出哪裡出問題"], ["rest_bed", "5 治療", "送去<b>治療室</b>休息恢復"], ["pharmacy", "6 領藥繳費", "<b>藥局</b>拿藥，再回<b>服務台</b>繳費"]];
    return '<h2 class="ttl">🎮 怎麼玩</h2><div class="steps">' + steps.map(function (x) { return '<div class="step"><img src="' + img(x[0]) + '" alt=""><b>' + x[1] + "</b><small>" + x[2] + "</small></div>"; }).join("") + "</div>" +
      '<div class="rules"><div>👨‍⚕️ <b>你是院長</b>：點病人，院長會走過去；再點要去的地方，院長就帶病人過去。</div><div>🏥 <b>點科室</b>可以升級、加床、蓋新科室；繳費的💰金幣要點一下才會收進來。</div><div><span class="pbar"><i></i></span><b>耐心條</b>：病人<b>等你</b>或你<b>做錯</b>時會變短，每走到一個站點會回復一些。</div><div><span class="bub">' + icon("bell") + '</span><b>頭上泡泡</b>：告訴你病人下一站要去哪；出現 ' + icon("alert") + ' 代表病人在等你看診，快點他！</div></div>';
  }
  function home() {
    var started = S.day > 1 || S.served;
    var m = $("#modal"); m.hidden = false;
    var cast = ["old_man", "jh_girl", "nurse_reception", "doctor", "nurse_guide", "jh_boy", "old_woman"].map(function (n, i) { return '<img src="' + img(n) + '" alt="" style="animation-delay:' + (i * 0.12) + 's">'; }).join("");
    m.innerHTML = '<div class="sheet home pop"><div class="hero"><div class="logo"><small>神經 × 內分泌</small>怪病診療室</div><p>經營你的診所，找出病人到底是哪裡出了問題！</p><div id="whoSlot"></div><div class="cast">' + cast + "</div></div>" + helpHTML() +
      '<div class="row end"><button class="ghost" id="rank2">🏆 排行榜</button>' + (started ? '<button class="ghost" id="reset">重新開始</button>' : "") + '<button class="primary big" id="go">' + (started ? "▶ 繼續第 " + S.day + " 天" : "▶ 開始看診") + "</button></div></div>";
    $("#go").onclick = function () { S.served = 1; persist(); startDay(); };
    $("#rank2").onclick = openRank;
    if (CLOUD && CLOUD.badge) $("#whoSlot").appendChild(CLOUD.badge([KEY]));
    if (started) $("#reset").onclick = function () { if (window.confirm("確定要重新開始嗎？錢和買過的東西都會清掉。")) { var sv = S.scoreV; S = fresh(); S.scoreV = sv || 2; persist(); home(); } };
    hud();
  }
  $("#bRank").onclick = openRank;
  $("#bHelp").onclick = function () { if (!G) return; G.paused = true; var m = modal(helpHTML() + '<div class="row end"><button class="primary" id="back">回到遊戲</button></div>'); $("#back", m).onclick = function () { G.paused = false; closeModal(); }; };
  $("#bShop").onclick = function () { if (!G || G.modal) return; toast("🛒 看診時間不能採購，今天結束後再一起買喔！"); };
  $("#bBook").onclick = function () {
    if (!G) return; G.paused = true;
    var ids = Object.keys(V.cases), page = 0, per = 10;
    function draw() {
      var list = ids.slice(page * per, page * per + per).map(function (id) { var b = S.book[id]; return '<button class="bk ' + (b ? (b.ok ? "ok" : "wrong") : "none") + '" data-id="' + id + '"' + (b ? "" : " disabled") + "><b>" + (b ? (b.ok ? "✅" : "❌") : "？") + "</b> " + (b ? esc(CASES[id].name) : "還沒遇到") + "</button>"; }).join("");
      var m = modal('<h2>📒 病歷本</h2><div class="bkgrid">' + list + '</div><div class="row end"><button class="ghost" id="pv"' + (page ? "" : " disabled") + '>上一頁</button><button class="ghost" id="nx"' + ((page + 1) * per < ids.length ? "" : " disabled") + '>下一頁</button><button class="primary" id="back">回到遊戲</button></div>', "wide");
      $$(".bk", m).forEach(function (b) { b.onclick = function () { var c = resolve(b.getAttribute("data-id")); explain(c, draw); }; });
      $("#pv", m).onclick = function () { page--; draw(); }; $("#nx", m).onclick = function () { page++; draw(); };
      $("#back", m).onclick = function () { G.paused = false; closeModal(); };
    }
    draw();
  };
  stage.addEventListener("click", function (e) { if (e.target === stage || e.target.closest("svg.room")) unselect(); });

  window.Clinic2 = { S: function () { return S; }, G: function () { return G; }, send: send, wait: function (p) { toWaiting(p); }, spawn: spawn, targetOf: targetOf, route: route, nav: function () { return NAV.length; }, P: P };

  hud();
  drawRoom();
  if (CLOUD && CLOUD.init) {
    CLOUD.init("clinic2");
    CLOUD.start({ local: S, title: "登入怪病診療室", board: true }).then(function (r) {
      if (r && r.data && r.data.day) { S = Object.assign(fresh(), upSave(r.data)); persist(); }
      else if (r && r.who) { S = fresh(); persist(); }   // 換人後這位同學沒有雲端存檔：從第 1 天開始，不接別人的進度
      home(); drawRoom(); }, function () { home(); });
  } else home();
})();
