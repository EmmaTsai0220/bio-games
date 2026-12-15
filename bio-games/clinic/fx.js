/* 診療室 視覺特效（只有畫面效果，不影響計分與玩法）
 * FX.burst(el 或 {x,y}, "ok"|"star")  在某個位置噴出小粒子
 * FX.confetti()                        從畫面上方灑彩帶（過關、三顆星）
 * FX.shake(el)                         答錯時搖一搖
 * FX.flash("bad")                      畫面邊緣閃一下紅光
 * FX.countUp(el, to)                   分數從 0 數到 to
 * 使用者在系統設定「減少動態效果」時全部自動關閉。 */
(function () {
  var FX_CFG = {
    maxParticles: 160,
    gravity: 0.32,
    colors: {
      ok: ["#2f9e7a", "#7fd6b8", "#ffd166", "#ffffff"],
      star: ["#ffd166", "#ffbf3c", "#fff3c4"],
      confetti: ["#e0645a", "#2f9e7a", "#ffd166", "#4a86c5", "#c9a0dc"]
    }
  };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cv = null, ctx = null, parts = [], running = false, dpr = 1;

  function ensure() {
    if (cv) return;
    cv = document.createElement("canvas");
    cv.className = "fx-canvas";
    cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    ctx = cv.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
  }
  function resize() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = window.innerWidth * dpr; cv.height = window.innerHeight * dpr;
    cv.style.width = window.innerWidth + "px"; cv.style.height = window.innerHeight + "px";
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function add(p) { if (parts.length < FX_CFG.maxParticles) parts.push(p); }
  function loop() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.vy += FX_CFG.gravity * p.g; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      if (p.life <= 0 || p.y > window.innerHeight + 40) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life / 25);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
      if (p.shape === "star") starPath(p.s); else if (p.shape === "dot") { ctx.beginPath(); ctx.arc(0, 0, p.s / 2, 0, 6.283); } else { ctx.beginPath(); ctx.rect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, cv.width, cv.height); }
  }
  function starPath(r) {
    ctx.beginPath();
    for (var k = 0; k < 10; k++) { var rr = k % 2 ? r * 0.45 : r, a = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath();
  }
  function start() { if (!running) { running = true; requestAnimationFrame(loop); } }
  function center(t) {
    if (t && t.getBoundingClientRect) { var b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }
    return t || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }

  var FX = {
    burst: function (target, kind) {
      if (reduce) return;
      ensure();
      var c = center(target), n = kind === "star" ? 18 : 26;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 5;
        add({ x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, g: 0.6, rot: 0, vr: (Math.random() - .5) * .3,
          s: kind === "star" ? 9 + Math.random() * 6 : 5 + Math.random() * 5, c: pick(FX_CFG.colors[kind === "star" ? "star" : "ok"]),
          shape: kind === "star" ? "star" : (Math.random() < .5 ? "dot" : "rect"), life: 50 + Math.random() * 20 });
      }
      start();
    },
    confetti: function (amount) {
      if (reduce) return;
      ensure();
      var n = amount || 90, w = window.innerWidth;
      for (var i = 0; i < n; i++) {
        add({ x: Math.random() * w, y: -20 - Math.random() * 120, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 3, g: 0.25,
          rot: Math.random() * 6, vr: (Math.random() - .5) * .25, s: 8 + Math.random() * 6, c: pick(FX_CFG.colors.confetti), shape: "rect", life: 110 + Math.random() * 40 });
      }
      start();
    },
    shake: function (el) {
      if (reduce || !el) return;
      el.classList.remove("fx-shake"); void el.offsetWidth; el.classList.add("fx-shake");
    },
    flash: function (kind) {
      if (reduce) return;
      var f = document.createElement("div");
      f.className = "fx-flash " + (kind || "bad");
      document.body.appendChild(f);
      setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 600);
    },
    countUp: function (el, to) {
      if (!el) return;
      if (reduce || !to) { el.textContent = to; return; }
      var t0 = null, dur = 700;
      function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }
      el.textContent = "0"; requestAnimationFrame(f);
    },
    clear: function () { parts.length = 0; },
    reduce: reduce
  };
  window.FX = FX;
})();
