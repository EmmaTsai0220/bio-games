/* 生物診療室 插圖（全部用 SVG 畫，不需要外部圖片）
 * 想換成自己的圖片：在 data.js 的病例加上 img: "images/N1.png"，就會改用那張圖。
 */
(function () {
  "use strict";

  var SKIN = ["#f6d3b8", "#eebf9c", "#d9a27a"];
  var HAIR = { black: "#2b2522", brown: "#6b4430", gray: "#b9b4ae", white: "#e6e2dc", dark: "#3d2f28" };

  /* 每位病人的長相：age kid/teen/adult/elder、sex m/f、hair 髮型、hc 髮色、shirt 衣服顏色、其他小細節 */
  var LOOKS = {
    N1: { age: "teen", sex: "m", hair: "spiky", hc: "black", shirt: "#4a7bd0", skin: 1, sleep: true, bandage: true },
    N2: { age: "elder", sex: "f", hair: "bun", hc: "gray", shirt: "#9a6fc0", skin: 0 },
    N3: { age: "elder", sex: "m", hair: "bald", hc: "white", shirt: "#9c7a54", skin: 1, glasses: true },
    N4: { age: "adult", sex: "m", hair: "short", hc: "black", shirt: "#e08a3c", skin: 1, flush: true, dizzy: true },
    N5: { age: "adult", sex: "f", hair: "bob", hc: "brown", shirt: "#e47a9a", skin: 0, worried: true },
    N6: { age: "adult", sex: "m", hair: "short", hc: "black", skin: 0, bed: true },
    N7: { age: "adult", sex: "m", hair: "short", hc: "gray", skin: 1, bed: true, tube: true },
    N8: { age: "adult", sex: "m", hair: "short", hc: "dark", shirt: "#5aa36e", skin: 2, worried: true },
    N9: { age: "adult", sex: "m", hair: "side", hc: "gray", shirt: "#33507a", skin: 0, glasses: true },
    N10: { age: "teen", sex: "f", hair: "pony", hc: "black", shirt: "#f2c14e", skin: 0, bandaid: true },
    E1: { age: "kid", sex: "m", hair: "short", hc: "black", shirt: "#2aa198", skin: 1 },
    E2: { age: "kid", sex: "m", hair: "spiky", hc: "brown", shirt: "#d9534f", skin: 0 },
    E3: { age: "adult", sex: "f", hair: "long", hc: "black", shirt: "#ef7d62", skin: 0, sweat: true },
    E4: { age: "elder", sex: "f", hair: "bun", hc: "white", shirt: "#6d9e5a", skin: 2, goiter: true },
    E5: { age: "kid", sex: "f", hair: "bob", hc: "brown", shirt: "#f2c14e", skin: 1 },
    E6: { age: "adult", sex: "m", hair: "short", hc: "black", shirt: "#7d8a96", skin: 1, worried: true },
    E7: { age: "elder", sex: "m", hair: "side", hc: "gray", shirt: "#4f86c6", skin: 1 },
    E8: { age: "teen", sex: "f", hair: "long", hc: "black", shirt: "#ffffff", stripe: "#3f7fd0", skin: 0, sweat: true, pale: true },
    E9: { age: "teen", sex: "m", hair: "short", hc: "black", shirt: "#ffffff", stripe: "#2f6db5", skin: 1, sweat: true, worried: true }
  };

  function hairSVG(L, top) {
    var c = HAIR[L.hc] || HAIR.black;
    var t = top;
    switch (L.hair) {
      case "spiky": return '<path d="M33 ' + (t + 22) + ' Q32 ' + (t - 2) + ' 60 ' + (t - 4) + ' Q88 ' + (t - 2) + ' 87 ' + (t + 22) + ' L82 ' + (t + 10) + ' L76 ' + (t + 16) + ' L70 ' + (t + 6) + ' L62 ' + (t + 14) + ' L55 ' + (t + 5) + ' L48 ' + (t + 14) + ' L42 ' + (t + 8) + ' L38 ' + (t + 18) + ' Z" fill="' + c + '"/>';
      case "short": return '<path d="M33 ' + (t + 24) + ' Q31 ' + (t - 2) + ' 60 ' + (t - 3) + ' Q89 ' + (t - 2) + ' 87 ' + (t + 24) + ' Q80 ' + (t + 8) + ' 62 ' + (t + 9) + ' Q44 ' + (t + 9) + ' 33 ' + (t + 24) + ' Z" fill="' + c + '"/>';
      case "side": return '<path d="M33 ' + (t + 26) + ' Q30 ' + (t + 2) + ' 58 ' + (t - 2) + ' Q90 ' + (t) + ' 87 ' + (t + 26) + ' Q84 ' + (t + 10) + ' 50 ' + (t + 10) + ' Q40 ' + (t + 12) + ' 33 ' + (t + 26) + ' Z" fill="' + c + '"/>';
      case "bald": return '<path d="M31 ' + (t + 34) + ' Q30 ' + (t + 20) + ' 37 ' + (t + 16) + ' L38 ' + (t + 34) + ' Z M89 ' + (t + 34) + ' Q90 ' + (t + 20) + ' 83 ' + (t + 16) + ' L82 ' + (t + 34) + ' Z" fill="' + c + '"/>';
      case "bun": return '<circle cx="60" cy="' + (t - 6) + '" r="11" fill="' + c + '"/><path d="M32 ' + (t + 30) + ' Q28 ' + (t - 2) + ' 60 ' + (t - 2) + ' Q92 ' + (t - 2) + ' 88 ' + (t + 30) + ' Q84 ' + (t + 10) + ' 60 ' + (t + 8) + ' Q36 ' + (t + 10) + ' 32 ' + (t + 30) + ' Z" fill="' + c + '"/>';
      case "bob": return '<path d="M30 ' + (t + 44) + ' Q24 ' + (t - 2) + ' 60 ' + (t - 3) + ' Q96 ' + (t - 2) + ' 90 ' + (t + 44) + ' L82 ' + (t + 44) + ' Q84 ' + (t + 14) + ' 60 ' + (t + 11) + ' Q36 ' + (t + 14) + ' 38 ' + (t + 44) + ' Z" fill="' + c + '"/>';
      case "long": return '<path d="M28 ' + (t + 66) + ' Q20 ' + (t - 2) + ' 60 ' + (t - 3) + ' Q100 ' + (t - 2) + ' 92 ' + (t + 66) + ' L82 ' + (t + 60) + ' Q84 ' + (t + 14) + ' 60 ' + (t + 11) + ' Q36 ' + (t + 14) + ' 38 ' + (t + 60) + ' Z" fill="' + c + '"/>';
      case "pony": return '<path d="M86 ' + (t + 8) + ' Q104 ' + (t + 14) + ' 96 ' + (t + 46) + ' Q92 ' + (t + 26) + ' 84 ' + (t + 20) + ' Z" fill="' + c + '"/><path d="M33 ' + (t + 26) + ' Q30 ' + (t - 2) + ' 60 ' + (t - 3) + ' Q90 ' + (t - 2) + ' 87 ' + (t + 26) + ' Q78 ' + (t + 9) + ' 60 ' + (t + 9) + ' Q42 ' + (t + 9) + ' 33 ' + (t + 26) + ' Z" fill="' + c + '"/>';
    }
    return "";
  }

  function avatarSVG(id) {
    var L = LOOKS[id];
    if (!L) return null;
    var skin = L.pale ? "#f4dccb" : SKIN[L.skin || 0];
    var shade = "rgba(120,60,30,.18)";
    var s = '<svg viewBox="0 0 120 120" class="av" role="img" aria-label="病人">';
    if (L.bed) {
      // 躺在病床上：枕頭、被子，閉著眼睛
      s += '<rect width="120" height="120" fill="#e7f1f6"/>' +
        '<rect x="8" y="50" width="104" height="46" rx="18" fill="#ffffff" stroke="#c9dbe3" stroke-width="2"/>' +
        '<ellipse cx="60" cy="62" rx="24" ry="22" fill="' + skin + '"/>' +
        hairSVG(L, 40).replace(/fill="/, 'fill="') +
        '<path d="M48 64 q5 3 10 0 M62 64 q5 3 10 0" stroke="#5b4636" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M55 75 h10" stroke="#a06a55" stroke-width="2" stroke-linecap="round"/>' +
        (L.tube ? '<path d="M52 71 q8 5 16 0" stroke="#7fb3d5" stroke-width="3" fill="none"/><path d="M68 71 q14 4 30 30" stroke="#7fb3d5" stroke-width="3" fill="none"/>' : "") +
        '<path d="M0 86 Q60 74 120 86 L120 120 L0 120 Z" fill="#8cc5d8"/><path d="M0 86 Q60 74 120 86" stroke="#ffffff" stroke-width="4" fill="none" opacity=".7"/>';
      return s + "</svg>";
    }
    var headR = L.age === "kid" ? 27 : 25;
    var top = L.age === "kid" ? 26 : 24;
    s += '<rect width="120" height="120" fill="#e7f4f1"/>' +
      '<circle cx="60" cy="140" r="78" fill="#d5ece7"/>';
    if (L.hair === "long" || L.hair === "bob") s += hairSVG(L, top); // 後面的頭髮先畫
    // 身體
    s += '<path d="M16 120 Q18 88 60 86 Q102 88 104 120 Z" fill="' + L.shirt + '" stroke="rgba(0,0,0,.08)"/>';
    if (L.stripe) s += '<path d="M16 110 Q60 100 104 110" stroke="' + L.stripe + '" stroke-width="6" fill="none"/>';
    s += '<rect x="51" y="' + (top + 52) + '" width="18" height="14" rx="5" fill="' + skin + '"/>';
    if (L.goiter) s += '<ellipse cx="60" cy="' + (top + 62) + '" rx="15" ry="9" fill="' + skin + '" stroke="' + shade + '" stroke-width="2"/>';
    // 頭
    s += '<ellipse cx="34" cy="' + (top + 30) + '" rx="5" ry="7" fill="' + skin + '"/><ellipse cx="86" cy="' + (top + 30) + '" rx="5" ry="7" fill="' + skin + '"/>' +
      '<ellipse cx="60" cy="' + (top + 26) + '" rx="' + headR + '" ry="' + (headR + 3) + '" fill="' + skin + '"/>';
    if (!(L.hair === "long" || L.hair === "bob")) s += hairSVG(L, top);
    else s += hairSVG({ hair: "short", hc: L.hc }, top).replace('fill="', 'opacity="0" fill="');
    if (L.hair === "long" || L.hair === "bob") s += '<path d="M36 ' + (top + 18) + ' Q40 ' + (top - 2) + ' 60 ' + (top) + ' Q80 ' + (top - 2) + ' 84 ' + (top + 18) + ' Q72 ' + (top + 6) + ' 60 ' + (top + 10) + ' Q46 ' + (top + 6) + ' 36 ' + (top + 18) + ' Z" fill="' + (HAIR[L.hc] || HAIR.black) + '"/>';
    var ey = top + 28;
    if (L.sleep) s += '<path d="M46 ' + ey + ' q5 3 10 0 M64 ' + ey + ' q5 3 10 0" stroke="#4a3a30" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    else if (L.dizzy) s += '<path d="M47 ' + (ey - 3) + ' l8 6 M55 ' + (ey - 3) + ' l-8 6 M65 ' + (ey - 3) + ' l8 6 M73 ' + (ey - 3) + ' l-8 6" stroke="#4a3a30" stroke-width="2.4" stroke-linecap="round"/>';
    else s += '<ellipse cx="51" cy="' + ey + '" rx="3.2" ry="4" fill="#3a2c25"/><ellipse cx="69" cy="' + ey + '" rx="3.2" ry="4" fill="#3a2c25"/>' +
      '<circle cx="52" cy="' + (ey - 1.5) + '" r="1" fill="#fff"/><circle cx="70" cy="' + (ey - 1.5) + '" r="1" fill="#fff"/>';
    if (L.worried) s += '<path d="M45 ' + (ey - 9) + ' l9 3 M75 ' + (ey - 9) + ' l-9 3" stroke="#4a3a30" stroke-width="2" stroke-linecap="round"/>';
    if (L.age === "elder") s += '<path d="M44 ' + (ey - 13) + ' q16 -4 32 0" stroke="' + shade + '" stroke-width="1.6" fill="none"/><path d="M42 ' + (ey + 9) + ' q3 2 5 0 M73 ' + (ey + 9) + ' q3 2 5 0" stroke="' + shade + '" stroke-width="1.4" fill="none"/>';
    if (L.glasses) s += '<circle cx="51" cy="' + ey + '" r="8" fill="none" stroke="#333" stroke-width="2"/><circle cx="69" cy="' + ey + '" r="8" fill="none" stroke="#333" stroke-width="2"/><path d="M59 ' + ey + ' h2" stroke="#333" stroke-width="2"/>';
    var cheek = L.flush ? "rgba(230,70,70,.55)" : "rgba(240,120,120,.28)";
    s += '<ellipse cx="44" cy="' + (ey + 9) + '" rx="5" ry="3" fill="' + cheek + '"/><ellipse cx="76" cy="' + (ey + 9) + '" rx="5" ry="3" fill="' + cheek + '"/>';
    var my = ey + 15;
    if (L.sleep || L.worried || L.sweat || L.dizzy) s += '<path d="M54 ' + (my + 2) + ' q6 -3 12 0" stroke="#9b5a48" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    else s += '<path d="M53 ' + my + ' q7 6 14 0" stroke="#9b5a48" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    if (L.bandage) s += '<path d="M36 ' + (top + 12) + ' Q60 ' + (top + 2) + ' 84 ' + (top + 12) + '" stroke="#fff" stroke-width="7" fill="none"/><path d="M36 ' + (top + 12) + ' Q60 ' + (top + 2) + ' 84 ' + (top + 12) + '" stroke="#e3d9cf" stroke-width="1" fill="none"/>';
    if (L.sweat) s += '<path d="M88 ' + (top + 8) + ' q4 7 0 10 q-4 -3 0 -10 Z M30 ' + (top + 14) + ' q3 6 0 8 q-3 -2 0 -8 Z" fill="#7cc4ea"/>';
    if (L.bandaid) s += '<rect x="86" y="98" width="16" height="7" rx="3" fill="#f3d2a8" transform="rotate(-30 94 101)"/>';
    if (L.dizzy) s += '<path d="M40 ' + (top - 4) + ' a6 6 0 1 1 6 6 a3 3 0 1 1 -3 -3" stroke="#e2a13b" stroke-width="2" fill="none"/>';
    return s + "</svg>";
  }

  function avatar(id, c) {
    if (c && c.img) return '<img class="av" src="' + String(c.img).replace(/"/g, "") + '" alt="病人">';
    var svg = avatarSVG(id);
    return svg || '<span class="emoji">' + ((c && c.avatar) || "🙂") + "</span>";
  }

  /* 首頁插圖：診間 */
  function hero() {
    return '<svg viewBox="0 0 640 300" preserveAspectRatio="xMidYMid slice" class="hero-art" role="img" aria-label="診間插圖">' +
      '<defs><linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff3ee"/><stop offset="1" stop-color="#c8e8e1"/></linearGradient>' +
      '<linearGradient id="hd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9f1ef"/></linearGradient></defs>' +
      '<rect width="640" height="300" fill="url(#hw)"/>' +
      // 窗戶
      '<rect x="40" y="34" width="150" height="110" rx="10" fill="#bfe3f2" stroke="#ffffff" stroke-width="8"/><path d="M115 34 V144 M40 89 H190" stroke="#fff" stroke-width="6"/>' +
      '<circle cx="78" cy="66" r="14" fill="#fff6c9"/>' +
      // 心電圖螢幕
      '<rect x="430" y="40" width="170" height="104" rx="12" fill="#17423d"/><rect x="440" y="50" width="150" height="84" rx="6" fill="#0d2e2a"/>' +
      '<path d="M446 98 H480 L490 76 L502 122 L512 92 L520 98 H584" stroke="#5ff0b5" stroke-width="3" fill="none" stroke-linejoin="round"/>' +
      '<text x="452" y="70" fill="#5ff0b5" font-size="14" font-family="monospace">72 bpm</text>' +
      // 書桌
      '<rect x="0" y="210" width="640" height="90" fill="#b98b5f"/><rect x="0" y="206" width="640" height="10" fill="#d3a576"/>' +
      // 病歷夾
      '<g transform="rotate(-6 250 200)"><rect x="190" y="120" width="128" height="150" rx="10" fill="#8a5a33"/><rect x="200" y="134" width="108" height="128" rx="4" fill="url(#hd)"/>' +
      '<rect x="228" y="112" width="52" height="20" rx="6" fill="#c9ced1" stroke="#9aa3a7" stroke-width="2"/>' +
      '<path d="M214 158 H294 M214 176 H286 M214 194 H294 M214 212 H270" stroke="#9cc9c1" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M236 230 l10 10 l22 -24" stroke="#e0645a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      // 聽診器
      '<path d="M380 168 Q360 236 410 246 Q470 252 470 196" stroke="#2c3e50" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<path d="M380 168 q-14 -10 -6 -22 M380 168 q14 -12 22 -2" stroke="#2c3e50" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="470" cy="190" r="17" fill="#8fa3ad" stroke="#2c3e50" stroke-width="5"/><circle cx="470" cy="190" r="7" fill="#d9e2e6"/>' +
      // 藥罐與十字
      '<rect x="540" y="160" width="44" height="54" rx="8" fill="#ffffff" stroke="#cfdcd9" stroke-width="3"/><rect x="536" y="150" width="52" height="16" rx="5" fill="#e0645a"/>' +
      '<path d="M562 176 v22 M551 187 h22" stroke="#e0645a" stroke-width="6" stroke-linecap="round"/>' +
      "</svg>";
  }

  /* 進階版：人體位置圖。點標籤選部位 */
  var SPOTS = [
    // id, 名稱, 點的位置, 標籤在左(L)或右(R), 標籤的 y
    ["cerebrum", "大腦", 150, 52, "L", 40],
    ["cerebellum", "小腦", 166, 84, "L", 96],
    ["brainstem", "腦幹", 154, 92, "L", 152],
    ["cord", "脊髓", 150, 190, "L", 208],
    ["motor", "運動神經元", 96, 250, "L", 264],
    ["pituitary", "腦垂腺", 148, 74, "R", 40],
    ["thyroid", "甲狀腺", 150, 120, "R", 96],
    ["parathyroid", "副甲狀腺", 158, 126, "R", 152],
    ["adrenal", "腎上腺", 168, 220, "R", 208],
    ["islet", "胰島", 142, 236, "R", 264]
  ];
  function bodyMap(selected) {
    var s = '<svg viewBox="0 0 300 420" class="bodymap" font-size="15" role="img" aria-label="人體位置圖">' +
      // 身體輪廓
      '<g fill="#fbe3d3" stroke="#d8a98a" stroke-width="2.5">' +
      '<path d="M150 18 C118 18 104 42 106 68 C108 92 124 106 150 108 C176 106 192 92 194 68 C196 42 182 18 150 18 Z"/>' +
      '<path d="M138 104 L162 104 L164 122 L136 122 Z"/>' +
      '<path d="M100 128 Q150 116 200 128 L212 232 Q214 282 196 300 L104 300 Q86 282 88 232 Z"/>' +
      '<path d="M100 130 Q78 138 74 180 L66 290 Q64 306 78 306 Q88 306 90 290 L100 190 Z"/>' +
      '<path d="M200 130 Q222 138 226 180 L234 290 Q236 306 222 306 Q212 306 210 290 L200 190 Z"/>' +
      '<path d="M106 296 L146 296 L144 410 L118 410 Z M154 296 L194 296 L182 410 L156 410 Z"/></g>' +
      // 腦（剖面）
      '<path d="M118 70 C114 40 138 28 152 30 C176 30 188 46 184 66 C182 76 172 80 160 78 L124 80 C120 78 118 74 118 70 Z" fill="#f3b6ad" stroke="#c97c72" stroke-width="2"/>' +
      '<ellipse cx="168" cy="86" rx="15" ry="9" fill="#e79b8f" stroke="#c97c72" stroke-width="2"/>' +
      '<rect x="148" y="78" width="11" height="26" rx="5" fill="#d98a7e" stroke="#c97c72" stroke-width="2"/>' +
      // 脊髓
      '<rect x="146" y="104" width="9" height="160" rx="4" fill="#f2d08f" stroke="#c9a45c" stroke-width="2"/>' +
      // 甲狀腺
      '<path d="M140 118 q4 -6 8 2 q2 4 4 0 q4 -8 8 -2 q2 10 -10 10 q-12 0 -10 -10 Z" fill="#e48aa0" stroke="#b5607a" stroke-width="1.5"/>' +
      // 腎與腎上腺
      '<ellipse cx="128" cy="236" rx="10" ry="15" fill="#b5655b"/><ellipse cx="172" cy="236" rx="10" ry="15" fill="#b5655b"/>' +
      '<path d="M120 222 q8 -10 16 0 Z M164 222 q8 -10 16 0 Z" fill="#f0b43c"/>' +
      // 胰臟
      '<path d="M118 244 q20 -10 46 -6 q8 2 4 8 q-24 2 -48 6 q-6 -2 -2 -8 Z" fill="#f3c68b" stroke="#c99a5c" stroke-width="1.5"/>' +
      // 手臂上的神經
      '<path d="M146 140 Q110 150 96 190 L84 290" stroke="#e0c24a" stroke-width="3" fill="none" stroke-dasharray="6 4"/>' +
      '<circle cx="148" cy="74" r="3.5" fill="#7a3b8f"/>';
    SPOTS.forEach(function (p) {
      var id = p[0], name = p[1], x = p[2], y = p[3], side = p[4], ly = p[5];
      var on = selected === id;
      var lx = side === "L" ? 8 : 292;
      var tx = side === "L" ? 0 : 300;
      s += '<g class="spot' + (on ? " on" : "") + '" data-k="organ" data-v="' + id + '">' +
        '<line x1="' + x + '" y1="' + y + '" x2="' + (side === "L" ? 60 : 240) + '" y2="' + ly + '" stroke="' + (on ? "#e0645a" : "#7aa59e") + '" stroke-width="' + (on ? 2.5 : 1.5) + '"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + (on ? 7 : 5) + '" fill="' + (on ? "#e0645a" : "#ffffff") + '" stroke="' + (on ? "#a8392f" : "#2f6f66") + '" stroke-width="2.5"/>' +
        '<rect x="' + (side === "L" ? 3 : 211) + '" y="' + (ly - 15) + '" width="86" height="30" rx="15" fill="' + (on ? "#e0645a" : "#ffffff") + '" stroke="' + (on ? "#a8392f" : "#8fbab3") + '" stroke-width="2"/>' +
        '<text x="' + (side === "L" ? 46 : 254) + '" y="' + (ly + 5) + '" text-anchor="middle" fill="' + (on ? "#fff" : "#1f4842") + '" font-weight="700">' + name + "</text></g>";
      void lx; void tx;
    });
    return s + "</svg>";
  }

  window.ClinicArt = { avatar: avatar, hero: hero, bodyMap: bodyMap, LOOKS: LOOKS };
})();
