/* 檢查結果圖（沿用原本怪病診療室的畫法） */
(function () {
  var root = document;
  function $(sel) { return root.querySelector(sel); }
  function on(sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), function (el) { el.addEventListener("click", fn); }); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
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
      '<div class="actions" style="justify-content:center"><button class="primary" id="light">🔦 照光</button></div>';
  }

  function rulerTable(ck) {
    var avg = function (a) { return Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length); };
    return '<p>受試者看到尺掉下就用手指接住，記錄接住處的刻度（公分）。數值越大，代表反應時間越長。</p>' +
      "<table><tr><th>組別</th><th>第 1 次</th><th>第 2 次</th><th>第 3 次</th><th>平均</th></tr>" +
      "<tr><td>喝酒前</td><td>" + ck.before.join("</td><td>") + "</td><td>" + avg(ck.before) + "</td></tr>" +
      "<tr><td>喝酒後</td><td>" + ck.after.join("</td><td>") + "</td><td>？</td></tr></table>" +
      '';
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
      '<text x="20" y="30" font-size="15" fill="#666">← 臉的方向</text></svg>';
  }

  function infoTable(ck) {
    return '<table class="sense"><tr>' + ck.head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr>" +
      ck.rows.map(function (r) { return '<tr class="' + (r[3] === false ? "lost" : "") + '"><td>' + r[0] + "</td><td><b>" + r[1] + "</b></td><td>" + r[2] + "</td></tr>"; }).join("") + "</table>";
  }
  function senseTable(ck) {
    var mark = function (v) { return v === null ? '<span class="muted">—</span>' : v ? '<b class="ok-t">✓ 正常</b>' : '<b class="bad-t">✗ 沒有</b>'; };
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
      '<div class="actions" style="justify-content:center"><button class="primary" id="hammer">🔨 敲膝蓋下方</button></div>';
  }

  function calciumView(ck) {
    var min = 5, max = 12, W = 460;
    var x = function (v) { return 30 + (v - min) / (max - min) * W; };
    return "<table><tr><th>檢驗項目</th><th>病人數值</th><th>正常範圍</th></tr><tr><td>血鈣</td><td><b>" + ck.value.toFixed(1) + "</b> mg/dL</td><td>" + ck.lo + "～" + ck.hi + " mg/dL</td></tr></table>" +
      '<svg viewBox="0 0 520 110" font-size="15"><rect x="30" y="40" width="' + W + '" height="24" fill="#eee" rx="6"/>' +
      '<rect x="' + x(ck.lo) + '" y="40" width="' + (x(ck.hi) - x(ck.lo)) + '" height="24" fill="#bfe5c9"/>' +
      '<text x="' + ((x(ck.lo) + x(ck.hi)) / 2) + '" y="57" text-anchor="middle">正常範圍</text>' +
      '<polygon points="' + x(ck.value) + ",68 " + (x(ck.value) - 9) + ",88 " + (x(ck.value) + 9) + ',88" fill="#c0392b"/>' +
      '<text x="' + x(ck.value) + '" y="106" text-anchor="middle" fill="#c0392b">病人 ' + ck.value + "</text>" +
      [5, 6, 7, 8, 9, 10, 11, 12].map(function (v) { return '<text x="' + x(v) + '" y="32" text-anchor="middle" fill="#666">' + v + "</text>"; }).join("") +
      '</svg>';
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
    return s + '<div class="small" style="text-align:center">' + legend + '</div>';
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
    html = '<p class="small">淺綠色區域是同齡兒童身高的正常範圍。</p>' + html;
    if (ck.iq) {
      html += '<h3>學習能力測驗</h3><svg viewBox="0 0 520 120" font-size="16">' +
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

  function scanSVG(ck) {
    // 腦部掃描圖：spot = left / right / lang / shrink / none
    var sp = ck.spot || "none", side = sp === "lang";
    var file = sp === "left" || sp === "right" ? "left" : sp === "shrink" ? "shrink" : sp === "lang" ? "lang" : "normal";
    var lab = side ? '<b class="sl t">頭頂</b><b class="sl l">臉（前方）</b><b class="sl r">後腦</b><b class="sl cap">從病人的左側看</b>'
      : '<b class="sl t">臉（前方）</b><b class="sl l">病人的左邊</b><b class="sl r">病人的右邊</b><b class="sl cap">從頭頂往下看</b>';
    return '<div class="scanimg"><img src="img/scan_' + file + '.jpg" alt="腦部掃描"' + (sp === "right" ? ' style="transform:scaleX(-1)"' : "") + ">" + lab + "</div>";
  }
  function xraySVG(ck) {
    var ok = ck && ck.normal, s = '<svg viewBox="0 0 300 300" style="max-width:300px"><rect width="300" height="300" rx="16" fill="#152330"/>';
    for (var i = 0; i < 9; i++) { var y = 20 + i * 30; s += '<rect x="125" y="' + y + '" width="50" height="22" rx="6" fill="' + (i === 5 && !ok ? "#6b7f8e" : "#dde7ee") + '"/>'; }
    if (!ok) s += '<path d="M120 172l60 6" stroke="#ff8a7a" stroke-width="4"/><text x="190" y="182" fill="#ff8a7a" font-size="15">裂開</text>';
    return s + '<text x="12" y="290" fill="#9cb" font-size="13">背部脊椎骨（側面看）</text></svg>';
  }
  function render(ck) {
    if (ck.type === "scan") return scanSVG(ck);
    if (ck.type === "xray") return xraySVG(ck);
    if (ck.type === "text") return "";
    return renderCheckVisual(ck);
  }
  window.Checks = { render: render, bind: function (ck, el) { root = el || document; bindCheckVisual(ck); root = document; } };
})();
