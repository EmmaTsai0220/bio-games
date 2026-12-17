/* 人體 RPG：轉大人任務：畫面特效（粒子、飄字、橫幅、轉場）。只負責看起來的樣子，不影響遊戲規則。 */
window.FX = (() => {
  const CFG = {
    max: 180,             // 同時最多幾顆粒子
    grav: 900,            // 重力 px/s²
    okColors: ['#2fae7f', '#ffd27a', '#fff3a0', '#7fe0b8'],
    noColors: ['#b9b0a4', '#8a8296', '#d9d2c8'],
    confetti: ['#ff6b4a', '#3b7ddd', '#e0912f', '#2fae7f', '#8b5fbf', '#ffd27a'],
    wipeMs: 380,
  };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cv, ctx, raf = 0, last = 0;
  const P = [];
  const pt = { x: innerWidth / 2, y: innerHeight / 2 };
  document.addEventListener('pointerdown', e => { pt.x = e.clientX; pt.y = e.clientY; }, true);

  function ensure() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv); ctx = cv.getContext('2d');
    const fit = () => { const d = Math.min(1.5, devicePixelRatio || 1); /* 高解析平板限制解析度，省記憶體 */ cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    fit(); addEventListener('resize', fit);
  }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.t += dt; if (p.t >= p.life) { P.splice(i, 1); continue; }
      p.vy += (p.g ?? CFG.grav) * dt; p.vx *= p.drag; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.spin * dt;
      const a = 1 - p.t / p.life;
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.fillStyle = p.c;
      if (p.shape === 'rect') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillRect(-p.s / 2, -p.s * .3, p.s, p.s * .6); ctx.restore(); }
      else ctx.fillRect(Math.round(p.x - p.s / 2), Math.round(p.y - p.s / 2), p.s, p.s);
    }
    ctx.globalAlpha = 1;
    raf = P.length ? requestAnimationFrame(loop) : 0;
    if (!raf) ctx.clearRect(0, 0, cv.width, cv.height);
  }
  function add(p) {
    ensure();
    if (P.length >= CFG.max) P.shift();
    P.push({ t: 0, drag: .985, spin: 0, r: 0, shape: 'px', ...p });
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  // 一團方形像素火花
  function burst(x, y, { n = 16, colors = CFG.okColors, speed = 320, size = 7, life = .7, up = 120 } = {}) {
    if (reduced()) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (.45 + Math.random() * .7);
      add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, s: size * (.6 + Math.random() * .7), c: colors[i % colors.length], life: life * (.7 + Math.random() * .6) });
    }
  }
  // 一小團灰色煙霧（答錯）
  function puff(x, y) {
    if (reduced()) return;
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 60 + Math.random() * 80;
      add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -40, s: 6 + Math.random() * 6, c: CFG.noColors[i % 3], life: .55, drag: .94 });
    }
  }
  // 滿畫面彩帶（過關、升級）
  function confetti(n = 70) {
    if (reduced()) return;
    for (let i = 0; i < n; i++) {
      const fromL = i % 2 === 0, x = fromL ? -10 : innerWidth + 10, y = innerHeight * (.55 + Math.random() * .3);
      add({ x, y, vx: (fromL ? 1 : -1) * (260 + Math.random() * 420), vy: -(520 + Math.random() * 420), g: 620, s: 8 + Math.random() * 6, c: CFG.confetti[i % 6], life: 1.8 + Math.random() * .8, shape: 'rect', spin: (Math.random() - .5) * 14, drag: .99 });
    }
  }
  // 飄起來的文字（+10 XP）
  function text(x, y, str, cls = 'ok') {
    const el = document.createElement('div');
    el.className = 'fxt ' + cls; el.textContent = str;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
  // 畫面中央的大字橫幅
  // 兩個橫幅同時出現時，第二個排在後面
  let bannerFree = 0;
  function banner(str, sub = '', cls = '') {
    const now = performance.now(), wait = Math.max(0, bannerFree - now);
    bannerFree = now + wait + 1900;
    setTimeout(() => showBanner(str, sub, cls), wait);
  }
  function showBanner(str, sub, cls) {
    const el = document.createElement('div');
    el.className = 'fxb ' + cls; el.innerHTML = `<b></b>${sub ? '<small></small>' : ''}`;
    el.querySelector('b').textContent = str; if (sub) el.querySelector('small').textContent = sub;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }
  // 答題回饋：在剛剛點的位置
  function answer(ok, xp) {
    const x = pt.x, y = pt.y;
    if (ok) { burst(x, y); text(x, y - 18, `+${xp} XP`, 'ok'); }
    else { puff(x, y); text(x, y - 18, `+${xp} XP`, 'no'); }
  }
  // 圓形轉場：close=true 收起、false 打開
  function wipe(close) {
    let el = document.getElementById('wipe');
    if (!el) { el = document.createElement('div'); el.id = 'wipe'; document.body.appendChild(el); }
    if (reduced()) { el.className = close ? 'shut' : ''; return Promise.resolve(); }
    el.className = close ? 'closing' : 'opening';
    clearTimeout(wipe.guard);
    if (close) wipe.guard = setTimeout(() => { if (el.className === 'shut') el.className = 'opening'; }, 6000); // 保險：最多黑 6 秒
    return new Promise(r => setTimeout(() => { if (el.className === (close ? 'closing' : 'opening')) el.className = close ? 'shut' : ''; r(); }, CFG.wipeMs));
  }
  return { burst, puff, confetti, text, banner, answer, wipe, pt };
})();
