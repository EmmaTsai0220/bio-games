/* 神經遊樂園：國中自然 4-1 神經系統自學闖關（靜態檔，可放 GitHub Pages） */
(() => {
'use strict';
const app = document.getElementById('app');
try { history.scrollRestoration = 'manual'; } catch (e) {}
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 進度儲存 ---------- */
const KEY = 'neuroPark.v1';
const P0 = () => ({ done: {}, stars: {}, all: false, coins: 0, av: {}, own: {}, inv: { hint: 0, cut: 0, time: 0 }, seen: {} });
let P = P0();
try { P = Object.assign(P, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const CLOUD = window.BioCloud || null;
if (CLOUD) CLOUD.init('neuro');
const save = () => { if (CLOUD) CLOUD.save(P); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };
const totalStars = () => ALL.reduce((a, g) => a + (P.stars[g.id] || 0), 0); // 只算目前還在的關卡
// 兩台平板的進度合併：關卡完成與星星取較好的一份，其餘用較新的一份
const mergeP = (a, b) => {
  const n = (b.__t || 0) > (a.__t || 0) ? b : a, o = n === a ? b : a, m = Object.assign({}, o, n);
  m.done = Object.assign({}, o.done, n.done); m.seen = Object.assign({}, o.seen, n.seen); m.own = Object.assign({}, o.own, n.own);
  m.stars = Object.assign({}, o.stars); Object.keys(n.stars || {}).forEach(k => { m.stars[k] = Math.max(m.stars[k] || 0, n.stars[k]); });
  return m;
};

/* ---------- 圖 ---------- */
const NEURON = {
  vb: '0 0 440 230',
  art: `
  <g fill="none" stroke="#ff5ad9" stroke-width="6" stroke-linecap="round">
    <path d="M70,80 L40,45 M40,45 L18,40 M40,45 L35,18"/>
    <path d="M62,110 L20,112 M20,112 L6,96 M20,112 L8,132"/>
    <path d="M75,140 L50,182 M50,182 L28,192 M50,182 L52,210"/>
    <path d="M105,66 L118,28 M118,28 L104,10 M118,28 L140,16"/>
    <path d="M115,148 L135,190 M135,190 L160,196"/>
  </g>
  <path d="M132,108 C200,96 260,122 330,104 C350,99 362,104 372,106" fill="none" stroke="#ff5ad9" stroke-width="9" stroke-linecap="round"/>
  <g fill="none" stroke="#ff5ad9" stroke-width="5" stroke-linecap="round"><path d="M372,106 L408,80 M372,106 L414,108 M372,106 L404,138"/></g>
  <g fill="#ff5ad9"><circle cx="408" cy="80" r="6"/><circle cx="414" cy="108" r="6"/><circle cx="404" cy="138" r="6"/></g>
  <circle cx="95" cy="108" r="44" fill="#6b2a8f" stroke="#ff5ad9" stroke-width="4"/>
  <circle cx="95" cy="108" r="16" fill="#2b0d45" stroke="#ffb6ee" stroke-width="3"/>`,
  hs: { nuc: [95, 108, 95, 205], body: [70, 84, 190, 40], fib: [255, 108, 255, 165] }
};
const BRAIN = {
  vb: '0 0 440 400',
  art: `
  <path d="M74,202 C52,120 114,44 220,40 C326,36 392,112 378,188 C371,228 334,242 292,234 L184,238 C128,247 84,240 74,202Z" fill="#3a2a8a" stroke="#3ee8ff" stroke-width="4"/>
  <g fill="none" stroke="#3ee8ff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round">
    <path d="M120,110 C150,90 170,130 200,108 C230,86 250,124 280,104"/><path d="M104,160 C140,140 160,178 196,156 C226,138 250,176 290,154 C312,142 330,160 352,150"/>
    <path d="M160,70 C180,84 210,64 236,78"/><path d="M300,80 C320,100 340,92 356,116"/><path d="M130,206 C160,196 190,214 220,204"/></g>
  <ellipse cx="304" cy="266" rx="60" ry="34" fill="#6b2a8f" stroke="#ff5ad9" stroke-width="4"/>
  <g fill="none" stroke="#ff5ad9" stroke-opacity=".55" stroke-width="2.5"><path d="M252,256 C280,246 330,246 360,258"/><path d="M250,272 C282,264 330,264 362,274"/><path d="M262,288 C290,282 326,282 352,290"/></g>
  <path d="M202,228 L246,228 C248,262 244,292 242,314 L210,314 C208,292 204,262 202,228Z" fill="#7a5a1a" stroke="#ffd23f" stroke-width="4"/>
  <path d="M212,314 L240,314 L236,394 L216,394Z" fill="#7a3a1a" stroke="#ff8a3d" stroke-width="4"/>
  <text x="40" y="40" fill="#b4b2e0" font-size="17">← 臉部方向</text>`,
  hs: { cer: [200, 130, 200, 84], cbl: [318, 266, 340, 326], stem: [224, 268, 120, 268], sc: [226, 360, 120, 360] }
};
const FIGS = { neuron: NEURON, brain: BRAIN };

/* ---------- 共用元件 ---------- */
/* 遊戲時鐘：暫停時停止走動，所有倒數與等待都用它 */
let PAUSED = false, pauseAt = 0, pausedSum = 0, curPause = null;
document.addEventListener('visibilitychange', () => { if (document.hidden && curPause) curPause(); });
const gnow = () => (PAUSED ? pauseAt : performance.now()) - pausedSum;
const gwait = ms => new Promise(r => { const end = gnow() + ms; const tk = () => gnow() >= end ? r() : setTimeout(tk, 30); setTimeout(tk, Math.min(ms, 30)); });
const setPaused = on => { if (on === PAUSED) return; if (on) pauseAt = performance.now(); else pausedSum += performance.now() - pauseAt; PAUSED = on; document.body.classList.toggle('paused', on); };
/* 每題的答題時間（秒）；題目字多會多給一點 */
const QSEC = 20;
const qsecs = txt => QSEC + (String(txt || '').replace(/<[^>]+>/g, '').length > 70 ? 10 : 0);
function qtimer(host, secs, onEnd, before) {
  const tb = el('div', 'tbar qt', '<i></i><span></span>');
  if (before && before.parentNode === host) host.insertBefore(tb, before); else host.appendChild(tb);
  let T = secs * 1000; const t0 = gnow();
  const tick = () => {
    if (!tb.isConnected) return clearInterval(id);
    const left = Math.max(0, T - (gnow() - t0)), r = left / T;
    tb.firstChild.style.width = (r * 100) + '%'; tb.lastChild.textContent = `⏱ ${Math.ceil(left / 1000)}`; tb.classList.toggle('low', r < .25); tb.classList.toggle('last', left > 0 && left <= 5000);
    if (left <= 0) { clearInterval(id); tb.classList.add('out'); onEnd(); }
  };
  const id = setInterval(tick, 100); setTimeout(tick, 0);
  return { stop: () => clearInterval(id), add: ms => { T += ms; }, left: () => Math.max(0, T - (gnow() - t0)), el: tb };
}

/* 特效：粒子、飄字、輕晃、彩帶（減少動態設定時全部略過） */
const FX = (() => {
  let layer = null, pt = null;
  const L = () => { if (!layer || !layer.isConnected) { layer = el('div', 'fxl'); document.body.appendChild(layer); } return layer; };
  document.addEventListener('pointerdown', e => { pt = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  const at = () => pt && performance.now() - pt.t < 2500 ? pt : { x: innerWidth / 2, y: innerHeight / 2 };
  const COLS = ['#ffd23f', '#3ee8ff', '#ff5ad9', '#b6ff5c'];
  const burst = (x, y, o = {}) => {
    if (RM) return; const host = o.host || L(), cols = o.cols || COLS, n = o.n || 12;
    for (let i = 0; i < n; i++) {
      const p = el('i', 'fxp' + (o.star ? ' st' : '')), a = Math.random() * 6.283, d = (o.dist || 70) * (.5 + Math.random() * .8), z = (o.size || 8) * (.6 + Math.random() * .8);
      p.style.cssText = `left:${x}px;top:${y}px;--dx:${(Math.cos(a) * d).toFixed(1)}px;--dy:${(Math.sin(a) * d - (o.up ?? 20)).toFixed(1)}px;--c:${cols[i % cols.length]};--s:${z.toFixed(1)}px`;
      if (o.star) p.textContent = '★';
      host.appendChild(p); setTimeout(() => p.remove(), 800);
    }
  };
  const float = (x, y, txt, cls) => { if (RM) return; const f = el('b', 'fxf' + (cls ? ' ' + cls : ''), txt); f.style.left = x + 'px'; f.style.top = y + 'px'; L().appendChild(f); setTimeout(() => f.remove(), 1150); };
  const jolt = e => { if (!e || RM) return; e.classList.remove('jolt'); void e.offsetWidth; e.classList.add('jolt'); setTimeout(() => e.classList.remove('jolt'), 450); };
  const confetti = () => {
    if (RM) return; const cs = ['#ffd23f', '#3ee8ff', '#ff5ad9', '#b6ff5c', '#ff8a3d'];
    for (let i = 0; i < 56; i++) {
      const p = el('i', 'fxc'); p.style.cssText = `left:${(Math.random() * 100).toFixed(1)}vw;--c:${cs[i % 5]};--r:${(Math.random() * 720 - 360) | 0}deg;--x:${(Math.random() * 160 - 80) | 0}px;animation-delay:${(Math.random() * .7).toFixed(2)}s;animation-duration:${(1.9 + Math.random() * 1.4).toFixed(2)}s`;
      L().appendChild(p); setTimeout(() => p.remove(), 4200);
    }
  };
  return { at, burst, float, jolt, confetti };
})();

function feedback(box, ok, title, text) {
  const f = el('div', 'fb' + (ok ? '' : ' no'), `<b>${title}</b>${text || ''}`);
  box.querySelectorAll('.fb').forEach(x => x.remove());
  box.appendChild(f);
  f.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
  return f;
}
function nextBtn(box, label, fn, ghost) {
  const b = el('button', 'next' + (ghost ? ' ghost' : ''), label);
  b.onclick = fn; box.appendChild(b);
  b.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
  return b;
}
function shake(n) { n.classList.remove('shake'); void n.getBoundingClientRect(); n.classList.add('shake'); }

/* ---------- 題型 ---------- */
const R = {};

/* 分頁元件：每頁一小段，避免一直往下捲 */
function pager(c, pages, finishLabel, onFinish) {
  let p = 0; const body = el('div', 'pgbody'); const nav = el('div', 'pgnav');
  c.append(body, nav);
  const draw = () => {
    body.innerHTML = pages[p];
    nav.innerHTML = '';
    const prev = el('button', 'next ghost', '上一頁'); prev.style.visibility = p ? 'visible' : 'hidden'; prev.onclick = () => { if (p > 0) { p--; draw(); } };
    const dots = el('div', 'dots', pages.map((_, i) => `<i class="${i === p ? 'on' : ''}"></i>`).join(''));
    const last = p === pages.length - 1;
    const nx = el('button', 'next', last ? finishLabel : '下一頁'); nx.onclick = () => { if (last) onFinish(); else { p++; draw(); } };
    nav.append(prev, dots, nx);
  };
  draw();
}
R.info = (box, s, ctx) => {
  const c = el('div', 'card info'); c.appendChild(el('h2', '', s.title)); box.appendChild(c);
  const F = INFOFIG[ctx.game.id], stack = STACKFIG.includes(ctx.game.id) ? ' stack' : '';
  let pages;
  if (s.hl) pages = s.pts.map((t, i) => `<div class="ib one${stack}">${F ? `<div class="ifig">${F(s.hl[i])}</div>` : ''}<p class="pt">${t}</p></div>`);
  else {
    const fig = F ? F() : '';
    const chunks = []; for (let i = 0; i < s.pts.length; i += 2) chunks.push(s.pts.slice(i, i + 2));
    pages = chunks.map(ch => `<div class="ib${stack}">${fig ? `<div class="ifig">${fig}</div>` : ''}<ul>${ch.map(t => `<li>${t}</li>`).join('')}</ul></div>`);
  }
  pager(c, pages, s.btn || '開始挑戰', ctx.done);
};

R.mc = (box, s, ctx) => {
  const c = el('div', 'card'); let first = true;
  if (s.evt) c.appendChild(evtHead(s.evt, s.stepNo, s.memo));
  if (s.fig) c.appendChild(el('div', '', s.fig));
  c.appendChild(el('p', 'q', s.q));
  let qt = null, lost = false;
  skillbar(c, ctx.game, { used: () => { first = false; }, time: () => qt && qt.add(10000), cut: () => {
    const wr = [...opts.querySelectorAll('.opt:not(:disabled)')].filter(x => !x.dataset.ok);
    if (wr.length < 2) { toast2('選項太少，不能再刪了'); return false; }
    const x = wr[Math.random() * wr.length | 0]; x.disabled = true; x.classList.add('wrong'); return true; } });
  const opts = el('div', 'opts');
  const list = s.keep ? s.o.map((t, i) => [t, i === 0 ? 1 : 0]) : shuffle(s.o.map((t, i) => [t, i === 0 ? 1 : 0]));
  if (s.keep && s.order) list.sort((a, b) => s.order.indexOf(a[0]) - s.order.indexOf(b[0]));
  list.forEach(([t, ok]) => {
    const b = el('button', 'opt', t); if (ok) b.dataset.ok = 1;
    b.onclick = () => {
      if (ok) {
        qt && qt.stop(); c.querySelector('.skills')?.remove();
        b.classList.add('right'); opts.querySelectorAll('.opt').forEach(x => x.disabled = true);
        ctx.score(first, s.why || s.q); if (first && qt) ctx.quick(qt.left());
        feedback(c, true, first ? '答對了！' : '這次對了！', s.why);
        nextBtn(c, '下一步', ctx.done);
      } else {
        first = false; lost = true; b.classList.add('wrong'); b.disabled = true; shake(b); ctx.miss(s.why || s.q);
        feedback(c, false, '再想想看', s.hint || '');
      }
    };
    opts.appendChild(b);
  });
  c.appendChild(opts); box.appendChild(c);
  qt = qtimer(c, qsecs(s.q + s.o.join('')), () => {
    c.querySelector('.skills')?.remove();
    opts.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
    ctx.score(false, s.why || s.q); if (!lost) ctx.miss(s.why || s.q);
    feedback(c, false, '時間到！', s.why || ''); nextBtn(c, '下一步', ctx.done);
  }, c.querySelector('.q'));
};

/* 溫覺實驗：左手泡 A（溫水）、右手泡 C（冰水），再一起放進 B */
R.basin = (box, s, ctx) => {
  const SKIN = '#f6d3b3', HOT = '#ff8f7e', COLD = '#a9dcff';
  const hand = side => `<svg viewBox="0 0 64 96" aria-hidden="true"><g fill="var(--hc)" stroke="#2a2238" stroke-width="3" stroke-linejoin="round"><rect x="20" y="2" width="24" height="26" rx="4"/><rect x="10" y="22" width="44" height="40" rx="12"/>${[12, 22.5, 33, 43.5].map((x, i) => `<rect x="${x}" y="52" width="9" height="${[26, 33, 34, 28][side === 'L' ? i : 3 - i]}" rx="4.5"/>`).join('')}<rect x="${side === 'L' ? 46 : 2}" y="30" width="16" height="9" rx="4.5" transform="rotate(${side === 'L' ? 35 : -35} ${side === 'L' ? 50 : 14} 34)"/></g></svg>`;
  const pick = side => `<div class="wpick ${side}" hidden>${['冷', '不冷不熱', '熱'].map(t => `<button data-v="${t}">${t}</button>`).join('')}</div>`;
  const c = el('div', 'card');
  c.innerHTML = `<p class="q" id="w-ins">點 <b>A 盆</b>，把<b>左手</b>放進溫水</p>
    <div class="wstage">
      <div class="whand" id="hL" style="left:28%;--hc:${SKIN}">${pick('L')}${hand('L')}<span>左手</span></div>
      <div class="whand" id="hR" style="left:72%;--hc:${SKIN}">${pick('R')}${hand('R')}<span>右手</span></div>
      <div class="bowls">${[['A', '溫水', '35～40℃', 'hot'], ['B', '室溫水', '20～25℃', 'room'], ['C', '冰水', '10～15℃', 'cold']].map(b => `<button class="bowl ${b[3]}" data-b="${b[0]}"><span class="water"></span><b>${b[0]} 盆</b><small>${b[1]}・${b[2]}</small></button>`).join('')}</div>
    </div><p class="note" id="w-note">真正做實驗時，水溫不要太高或太低，以免燙傷或凍傷。</p>`;
  box.appendChild(c);
  const $ = q => c.querySelector(q), ins = $('#w-ins'), hL = $('#hL'), hR = $('#hR'), note = $('#w-note');
  let alive = true; ctx.onLeave(() => alive = false);
  const tapB = want => new Promise(res => {
    const h = e => { const b = e.target.closest('.bowl'); if (!b) return; if (b.dataset.b !== want) { shake(b); return; } c.removeEventListener('click', h); res(b); };
    c.addEventListener('click', h);
  });
  const dip = (h, left, color) => { h.style.left = left; h.classList.add('in'); if (color) setTimeout(() => h.style.setProperty('--hc', color), 500); };
  (async () => {
    await tapB('A'); dip(hL, '16.7%', HOT);
    ins.innerHTML = '點 <b>C 盆</b>，把<b>右手</b>放進冰水';
    await tapB('C'); dip(hR, '83.3%', COLD);
    ins.innerHTML = '泡著等一下……（真正的實驗要等 3 分鐘）';
    for (let i = 3; i > 0; i--) { note.textContent = `倒數 ${i}`; await wait(800); if (!alive) return; }
    note.textContent = '左手泡溫水變得紅紅的，右手泡冰水變得冰冰的。';
    ins.innerHTML = '點 <b>B 盆</b>，把<b>兩手</b>一起放進室溫水';
    await tapB('B');
    hL.classList.remove('in'); hR.classList.remove('in');
    await wait(250); dip(hL, '41%'); dip(hR, '59%'); await wait(650); if (!alive) return;
    ins.innerHTML = '兩手都在 B 盆裡。<b>左手、右手</b>各覺得水是冷還是熱？';
    note.textContent = '在每隻手旁邊選出它的感覺。';
    const ans = {}; c.querySelectorAll('.wpick').forEach(p => p.hidden = false);
    const chk = el('button', 'next', '確定'); chk.hidden = true; c.appendChild(chk);
    c.querySelectorAll('.wpick button').forEach(btn => btn.addEventListener('click', () => {
      const p = btn.parentElement, side = p.classList.contains('L') ? 'L' : 'R';
      if (p.classList.contains('done')) return;
      p.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === btn)); ans[side] = btn.dataset.v; chk.hidden = !(ans.L && ans.R);
    }));
    await new Promise(r => chk.addEventListener('click', r, { once: true })); chk.remove();
    const right = { L: '冷', R: '熱' };
    c.querySelectorAll('.wpick').forEach(p => { const side = p.classList.contains('L') ? 'L' : 'R'; p.classList.add('done'); p.querySelectorAll('button').forEach(x => { if (x.dataset.v === right[side]) x.classList.add('right'); else if (x.classList.contains('on')) x.classList.add('wrong'); }); });
    const why = '同一盆室溫水，兩手感覺卻相反！左手原本泡溫水，放進室溫水覺得<em>冷</em>；右手原本泡冰水，放進室溫水覺得<em>熱</em>。皮膚感覺的是「相對」的冷熱，不一定準確。';
    ctx.score(ans.L === right.L, '左手從溫水移到室溫水，覺得冷。'); ctx.score(ans.R === right.R, '右手從冰水移到室溫水，覺得熱。');
    note.textContent = '';
    const ok = ans.L === right.L && ans.R === right.R;
    feedback(c, ok, ok ? '答對了！' : '正確答案：左手覺得冷，右手覺得熱', why);
    nextBtn(c, '下一步', ctx.done);
  })();
};

/* 限時連擊：每題倒數，連續答對累積連擊 */
R.challenge = (box, s, ctx) => {
  const qs = s.qs;
  let qi = 0, combo = 0, best = 0, alive = true, timer = null, extra = 0;
  ctx.onLeave(() => { alive = false; clearInterval(timer); });
  const c = el('div', 'card chal'); const head = el('div', 'chead'); const body = el('div', 'cbody');
  c.append(head, body); box.appendChild(c);
  const drawHead = () => { head.innerHTML = `<span class="ctag">⚡ ${s.title || '限時連擊'}</span><span class="cprog">第 ${Math.min(qi + 1, qs.length)} / ${qs.length} 題</span><span class="combo${combo > 1 ? ' hot' : ''}">連擊 ×${combo}</span>`; };
  const finish = () => {
    clearInterval(timer); drawHead(); body.innerHTML = '';
    body.appendChild(el('div', 'cdone', `<div class="big">⚡</div><h2>挑戰完成！</h2><p>最高連擊 ×${best}</p>`));
    nextBtn(body, '下一步', ctx.done);
  };
  const ask = () => {
    if (!alive) return;
    if (qi >= qs.length) return finish();
    drawHead(); body.innerHTML = '';
    const q = qs[qi]; let T = (q.time || s.time || qsecs(q.q + q.o.join(''))) * 1000 + extra, t0 = gnow(), locked = false;
    const tbar = el('div', 'tbar', '<i></i>'); body.appendChild(tbar);
    if (qi === 0 && P.inv.time > 0 && !extra) {
      const tb = el('button', 'skb', `時間延長（每題多 10 秒，剩 ${P.inv.time} 個）`);
      tb.onclick = () => { P.inv.time--; save(); extra = 10000; T += 10000; tb.disabled = true; tb.textContent = '時間延長啟用中'; };
      body.appendChild(tb);
    }
    if (q.fig) body.appendChild(el('div', '', q.fig));
    body.appendChild(el('p', 'q', q.q));
    const opts = el('div', 'opts');
    const end = (ok, b) => {
      if (locked) return; locked = true; clearInterval(timer);
      opts.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
      if (ok) { combo++; best = Math.max(best, combo); } else { combo = 0; if (b) b.classList.add('wrong'); }
      ctx.score(ok, q.why || q.q); drawHead(); if (!ok) ctx.miss(q.why || q.q); else ctx.quick(T - (gnow() - t0));
      if (ok) { body.appendChild(el('div', 'cpop', combo > 1 ? `連擊 ×${combo}！` : '答對了！')); gwait(RM ? 300 : 1000).then(() => { if (alive) { qi++; ask(); } }); }
      else { feedback(body, false, b ? '可惜，答錯了' : '時間到！', q.why); nextBtn(body, qi + 1 >= qs.length ? '看結果' : '下一題', () => { qi++; ask(); }); }
    };
    const list = q.keep ? q.o.map((t, i) => [t, !i]) : shuffle(q.o.map((t, i) => [t, !i]));
    if (q.keep && q.order) list.sort((a, b) => q.order.indexOf(a[0]) - q.order.indexOf(b[0]));
    list.forEach(([t, ok]) => { const b = el('button', 'opt', t); if (ok) b.dataset.ok = 1; b.onclick = () => end(ok, b); opts.appendChild(b); });
    body.appendChild(opts);
    const bar = tbar.firstChild;
    timer = setInterval(() => {
      if (!alive) return clearInterval(timer);
      const r = Math.max(0, T - (gnow() - t0)) / T;
      bar.style.width = (r * 100) + '%'; tbar.classList.toggle('low', r < .25);
      if (r <= 0) end(false, null);
    }, 100);
  };
  ask();
};

/* 感覺迷宮（追逐迷宮）：吃光點；大顆受器寶珠會跳出題目，答對補愛心（滿了就加速）；被疲勞怪追到回起點、少一顆愛心 */
const MAZE = [
  '#############',
  '#o....#....o#',
  '#.##.###.##.#',
  '#.....o.....#',
  '#.##.#.#.##.#',
  '#....#.#....#',
  '###.#...#.###',
  '#.....#.....#',
  '#.##.###.##.#',
  '#o.#.....#.o#',
  '##.#.#.#.#.##',
  '#.....S.....#',
  '#############'
];
R.chase = (box, s, ctx) => {
  const ROWS = MAZE.length, COLS = MAZE[0].length;
  const wall = (x, y) => y < 0 || y >= ROWS || x < 0 || x >= COLS || MAZE[y][x] === '#';
  const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }, OPP = { u: 'd', d: 'u', l: 'r', r: 'l' };
  const qs = shuffle(s.qs);
  const dots = new Map(); let start = [6, 11], orbN = 0;
  MAZE.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') dots.set(x + ',' + y, { x, y });
    if (ch === 'o') dots.set(x + ',' + y, { x, y, orb: true, q: qs[orbN++ % qs.length] });
    if (ch === 'S') start = [x, y];
  }));
  const TOT = dots.size;
  const c = el('div', 'card chase');
  c.innerHTML = `<div class="chead"><span class="ctag">🌀 ${s.title || '感覺迷宮'}</span><span class="cprog"></span><span class="mzorb"></span><span class="mzboost">⚡ 加速中</span></div>`;
  const grid = el('div', 'mzgrid'), stage = el('div', 'mzstage'), cv = el('canvas'), me = el('div', 'mzme');
  const pad = el('div', 'mzpad', ['u', 'l', 'r', 'd'].map(d => `<button class="mzb ${d}" data-d="${d}" aria-label="${{ u: '上', d: '下', l: '左', r: '右' }[d]}">${{ u: '▲', d: '▼', l: '◀', r: '▶' }[d]}</button>`).join(''));
  const msg = el('div', 'smsg show intro mzmsg', `<b>操作方式</b>手指在迷宮上<em>往哪邊滑</em>，小訊就往哪邊走；也可以按方向鍵。<br>吃光所有光點就過關！<br><span class="mzlegend"><i class="lg dot"></i>光點　<i class="lg orb"></i>受器寶珠：答題，答對補愛心　<i class="lg mon"></i>疲勞怪：被追到會回起點、少一顆愛心</span>`);
  const go = el('button', 'next', '開始！'); msg.appendChild(go);
  stage.append(cv, me, msg); grid.append(stage, pad); c.appendChild(grid); box.appendChild(c);
  const prog = c.querySelector('.cprog'), orbEl = c.querySelector('.mzorb'), boostEl = c.querySelector('.mzboost');
  const g2 = cv.getContext('2d'); let bg = null, S = 0, ts = 0, ox = 0, oy = 0;
  let alive = true, raf = 0, state = 'intro', last = 0, freezeTo = 0, invTo = 0, boostTo = 0, eaten = 0, orbsGot = 0, t0 = 0;
  ctx.onLeave(() => { alive = false; cancelAnimationFrame(raf); });
  const pl = { x: start[0], y: start[1], dir: 'l', want: 'l', p: 0, moving: true };
  const MON = [
    { col: '#ff5ad9', home: [6, 6], mode: 'chase', delay: 1500 },
    { col: '#ff8a3d', home: [5, 6], mode: 'ahead', delay: 5000 },
    { col: '#b6ff5c', home: [7, 6], mode: 'wander', delay: 9000 }
  ].slice(0, s.mons || 3).map(m => Object.assign(m, { x: m.home[0], y: m.home[1], dir: 'u', p: 0, out: 0 }));
  const resetPos = () => {
    Object.assign(pl, { x: start[0], y: start[1], dir: 'l', want: 'l', p: 0, moving: true });
    const now = gnow(); MON.forEach((m, i) => Object.assign(m, { x: m.home[0], y: m.home[1], dir: 'u', p: 0, out: now + (state === 'intro' ? m.delay : 1200 + i * 1800) }));
  };
  resetPos();
  const pos = e => { const [dx, dy] = DIRS[e.dir]; return [e.x + dx * e.p, e.y + dy * e.p]; };
  const avMood = m => { me.innerHTML = avatarSVG(Object.assign({}, P.av, { mood: m }), Math.round(ts * 1.7)); };
  const drawHud = () => { prog.textContent = `光點 ${eaten} / ${TOT}`; orbEl.textContent = `寶珠 ${orbsGot} / ${orbN}`; };
  drawHud();
  // 迷宮背景只畫一次（尺寸改變才重畫）
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    S = Math.min(w, h); ts = S / COLS; ox = (w - S) / 2; oy = (h - S) / 2;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const b = bg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, ox, oy);
    b.fillStyle = '#16124a'; b.fillRect(0, 0, S, S);
    const lanes = col => { b.beginPath(); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { if (wall(x, y)) continue; const cx = (x + .5) * ts, cy = (y + .5) * ts; b.moveTo(cx, cy); b.lineTo(cx + .01, cy); if (!wall(x + 1, y)) { b.moveTo(cx, cy); b.lineTo(cx + ts, cy); } if (!wall(x, y + 1)) { b.moveTo(cx, cy); b.lineTo(cx, cy + ts); } } b.strokeStyle = col; b.stroke(); };
    b.lineCap = 'round'; b.lineJoin = 'round';
    b.shadowColor = '#3ee8ff'; b.shadowBlur = ts * .5; b.lineWidth = ts * .92; lanes('#3ee8ff');
    b.shadowBlur = 0; b.lineWidth = ts * .78; lanes('#0b0a22');
    avMood(state === 'boost' ? 'happy' : 'normal');
  };
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(stage); ctx.onLeave(() => ro.disconnect());
  // 操作：滑動、點迷宮（往點的方向走）、方向鍵、鍵盤
  const setWant = d => { if (d) pl.want = d; };
  let sw = null;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('button, .mzq')) return; e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch (_) {} sw = { x: e.clientX, y: e.clientY, moved: false }; });
  stage.addEventListener('pointermove', e => {
    if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (Math.hypot(dx, dy) > 22) { setWant(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); sw = { x: e.clientX, y: e.clientY, moved: true }; }
  });
  const swEnd = e => {
    if (!sw) return; const was = sw; sw = null; if (was.moved || e.type !== 'pointerup') return;
    const r = stage.getBoundingClientRect(), [px, py] = pos(pl), dx = e.clientX - r.left - ox - (px + .5) * ts, dy = e.clientY - r.top - oy - (py + .5) * ts;
    if (Math.hypot(dx, dy) > ts * .4) setWant(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'));
  };
  stage.addEventListener('pointerup', swEnd); stage.addEventListener('pointercancel', swEnd);
  pad.querySelectorAll('.mzb').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); setWant(b.dataset.d); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 160); }));
  const kd = e => { const d = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyW: 'u', KeyS: 'd', KeyA: 'l', KeyD: 'r' }[e.code]; if (d && state !== 'intro') { e.preventDefault(); setWant(d); } };
  document.addEventListener('keydown', kd); ctx.onLeave(() => document.removeEventListener('keydown', kd));
  const stop = e => { if (alive) e.preventDefault(); };
  c.addEventListener('selectstart', stop); c.addEventListener('contextmenu', stop); c.addEventListener('touchmove', stop, { passive: false });
  document.body.classList.add('noselect'); ctx.onLeave(() => document.body.classList.remove('noselect'));
  // 移動：走到格子中心時決定下一步
  const canGo = (e, d) => !wall(e.x + DIRS[d][0], e.y + DIRS[d][1]);
  const step = (e, dist, decide) => {
    let guard = 0;
    while (dist > 0 && guard++ < 8) {
      if (e.p === 0) { const d = decide(e); if (!d) { e.moving = false; return; } e.dir = d; e.moving = true; }
      const need = 1 - e.p;
      if (dist < need) { e.p += dist; return; }
      dist -= need; e.x += DIRS[e.dir][0]; e.y += DIRS[e.dir][1]; e.p = 0; e.arrive && e.arrive(e);
    }
  };
  const plDecide = e => canGo(e, e.want) ? e.want : canGo(e, e.dir) ? e.dir : null;
  pl.arrive = e => {
    const k = e.x + ',' + e.y, d = dots.get(k); if (!d) return;
    dots.delete(k); eaten++; drawHud();
    if (d.orb) { orbsGot++; drawHud(); quiz(d); }
    else if (!dots.size) win();
  };
  const monDecide = m => {
    const opts = Object.keys(DIRS).filter(d => d !== OPP[m.dir] && canGo(m, d));
    if (!opts.length) return canGo(m, OPP[m.dir]) ? OPP[m.dir] : null;
    if (m.mode === 'wander' || Math.random() < .22) return opts[Math.random() * opts.length | 0];
    let tx = pl.x, ty = pl.y; if (m.mode === 'ahead') { tx += DIRS[pl.dir][0] * 3; ty += DIRS[pl.dir][1] * 3; }
    return opts.sort((a, b) => Math.hypot(m.x + DIRS[a][0] - tx, m.y + DIRS[a][1] - ty) - Math.hypot(m.x + DIRS[b][0] - tx, m.y + DIRS[b][1] - ty))[0];
  };
  const caught = () => {
    state = 'caught'; avMood('sad'); stage.classList.add('hurt'); setTimeout(() => stage.classList.remove('hurt'), 500);
    const [px, py] = pos(pl), r = stage.getBoundingClientRect();
    ctx.miss('');
    banner('被疲勞怪追到了！<small>回到起點</small>', 'bad');
    FX.burst(r.left + ox + (px + .5) * ts, r.top + oy + (py + .5) * ts, { cols: ['#ff4d6d', '#ff9db0'], n: 12, size: 8, dist: 50 });
    gwait(1500).then(() => { if (!alive) return; resetPos(); invTo = gnow() + 1500; state = 'play'; avMood('normal'); });
  };
  let bn = null;
  const banner = (html, cls) => { bn && bn.remove(); bn = el('div', 'mzbn ' + (cls || ''), html); stage.appendChild(bn); const b = bn; setTimeout(() => b.remove(), 1500); };
  const quiz = d => {
    state = 'quiz'; const q = d.q;
    const box2 = el('div', 'mzq'), inner = el('div', 'mzqin', `<div class="mzqt"><span class="mzqi">${q.icon || '✨'}</span>受器寶珠</div><p class="q">${q.q}</p>`);
    const opts = el('div', 'opts'); inner.appendChild(opts); box2.appendChild(inner); stage.appendChild(box2);
    shuffle(q.o.map((t, i) => [t, !i])).forEach(([t, ok]) => {
      const b = el('button', 'opt', t); if (ok) b.dataset.ok = 1;
      b.onclick = () => {
        if (opts.dataset.done) return; opts.dataset.done = 1;
        opts.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        const r = b.getBoundingClientRect(); ctx.score(ok, q.why, { x: r.left + r.width / 2, y: r.top });
        let gain = '';
        if (ok) { if (ctx.heal && ctx.heal()) gain = '補 1 顆愛心 ♥'; else { boostTo = gnow() + 8000; gain = '愛心是滿的，改成加速 8 秒 ⚡'; } }
        feedback(inner, ok, ok ? `答對了！${gain}` : '可惜答錯了，這顆沒有獎勵', q.why);
        const nb = nextBtn(inner, dots.size ? '繼續走迷宮' : '看結果', () => { box2.remove(); invTo = gnow() + 1000; if (!dots.size) return win(); state = 'play'; avMood(boostTo > gnow() ? 'happy' : 'normal'); });
        nb.classList.add('mznext');
      };
      opts.appendChild(b);
    });
  };
  const win = () => {
    if (state === 'win') return; state = 'win'; cancelAnimationFrame(raf); draw(); avMood('happy');
    const box2 = el('div', 'mzq'); box2.appendChild(el('div', 'mzqin cdone', `<div class="big">🌀</div><h2>迷宮全破！</h2><p></p>`));
    box2.querySelector('p').textContent = `吃光所有光點，打開 ${orbsGot} 顆受器寶珠！`;
    nextBtn(box2.firstChild, '下一步', ctx.done); stage.appendChild(box2);
  };
  // 畫面
  const blob = (x, y, r, col, t, sleepy) => {
    g2.save(); g2.translate(x, y); g2.shadowColor = col; g2.shadowBlur = r * .8; g2.fillStyle = col;
    g2.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + t * .002; g2.moveTo(Math.cos(a) * r * .55 + r * .42, Math.sin(a) * r * .55); g2.arc(Math.cos(a) * r * .55, Math.sin(a) * r * .55, r * .42, 0, Math.PI * 2); }
    g2.arc(0, 0, r * .62, 0, Math.PI * 2); g2.fill(); g2.shadowBlur = 0;
    // 想睡的半閉眼睛和打哈欠的嘴
    g2.fillStyle = '#fff'; [-1, 1].forEach(s2 => { g2.beginPath(); g2.ellipse(s2 * r * .3, -r * .12, r * .2, r * .2, 0, 0, Math.PI * 2); g2.fill(); });
    g2.fillStyle = '#0b0a22'; [-1, 1].forEach(s2 => { g2.beginPath(); g2.ellipse(s2 * r * .3, -r * .05, r * .1, r * .1, 0, 0, Math.PI * 2); g2.fill(); });
    g2.fillStyle = col; [-1, 1].forEach(s2 => { g2.fillRect(s2 * r * .3 - r * .22, -r * .34, r * .44, r * .22); });
    g2.strokeStyle = '#0b0a22'; g2.lineWidth = Math.max(1.5, r * .08); [-1, 1].forEach(s2 => { g2.beginPath(); g2.moveTo(s2 * r * .3 - r * .2, -r * .12); g2.lineTo(s2 * r * .3 + r * .2, -r * .12); g2.stroke(); });
    g2.fillStyle = '#0b0a22'; g2.beginPath(); g2.ellipse(0, r * .3, r * .14, r * (.1 + .06 * Math.sin(t * .004)), 0, 0, Math.PI * 2); g2.fill();
    if (sleepy) { g2.fillStyle = '#fff'; g2.font = `900 ${r * .55}px sans-serif`; g2.fillText('z', r * .55, -r * .6 - (t * .02 % 6)); }
    g2.restore();
  };
  const draw = () => {
    if (!bg || !ts) return; const w = cv.width, h = cv.height, now = gnow();
    g2.save(); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, w, h); g2.drawImage(bg, 0, 0); g2.restore();
    g2.save(); g2.translate(ox, oy);
    dots.forEach(d => {
      const cx = (d.x + .5) * ts, cy = (d.y + .5) * ts;
      if (d.orb) { const r = ts * (.36 + .04 * Math.sin(now * .006)); g2.shadowColor = '#ffd23f'; g2.shadowBlur = ts * .6; g2.fillStyle = '#ffd23f'; g2.beginPath(); g2.arc(cx, cy, r, 0, Math.PI * 2); g2.fill(); g2.shadowBlur = 0; g2.font = `${ts * .42}px sans-serif`; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(d.q.icon || '✨', cx, cy + ts * .02); }
      else { g2.fillStyle = '#9ff4ff'; g2.shadowColor = '#3ee8ff'; g2.shadowBlur = ts * .25; g2.beginPath(); g2.arc(cx, cy, ts * .09, 0, Math.PI * 2); g2.fill(); g2.shadowBlur = 0; }
    });
    MON.forEach(m => { const [x, y] = pos(m); blob((x + .5) * ts, (y + .5) * ts, ts * .42, m.col, now + m.delay, now < m.out); });
    g2.restore();
    const [px, py] = pos(pl), Z = ts * 1.7;
    me.style.transform = `translate(${ox + (px + .5) * ts - Z / 2}px,${oy + (py + .5) * ts - Z * .58}px)`;
    me.classList.toggle('blink', now < invTo); me.classList.toggle('fast', now < boostTo);
    boostEl.classList.toggle('on', now < boostTo);
  };
  const loop = t => {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const now = gnow(), dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (state === 'play' && !PAUSED) {
      const frac = eaten / TOT, boost = now < boostTo;
      step(pl, dt * (boost ? 5.6 : 4.2), plDecide);
      if (state === 'play') MON.forEach(m => { if (now >= m.out) step(m, dt * (2.4 + frac * .9) * (s.slow || 1), monDecide); });
      if (state === 'play' && now >= invTo) { const [px, py] = pos(pl); if (MON.some(m => { const [x, y] = pos(m); return Math.hypot(x - px, y - py) < .62; })) caught(); }
    }
    draw();
  };
  go.onclick = () => {
    msg.classList.remove('show'); state = 'ready'; resetPos();
    let n = 3; const cd = el('div', 'mzbn cd', '3'); stage.appendChild(cd);
    const tick = () => { if (!alive) return; n--; if (n > 0) { cd.textContent = n; gwait(600).then(tick); } else { cd.textContent = '開始！'; gwait(500).then(() => cd.remove()); state = 'play'; last = gnow(); const now = gnow(); MON.forEach(m => { m.out = now + m.delay; }); } };
    gwait(600).then(tick);
  };
  size(); last = gnow(); raf = requestAnimationFrame(loop);
};

/* 是非滑卡：卡片上是一句敘述（s 裡的 {a} 隨機換成正確或錯誤答案），往右滑＝對、往左滑＝錯 */
R.swipe = (box, s, ctx) => {
  // 每題隨機出正確答案或錯誤答案（約一半一半）
  const cards = s.qs.map(q => { const t = Math.random() < .5; const wrong = q.o.slice(1); return { q, t, a: t ? q.o[0] : wrong[Math.random() * wrong.length | 0] }; });
  let ci = 0, got = 0, alive = true; ctx.onLeave(() => alive = false);
  const c = el('div', 'card swp');
  c.innerHTML = `<div class="chead"><span class="ctag">🃏 ${s.title || '是非滑卡'}</span><span class="cprog"></span></div><p class="note swhint">這句話對嗎？<b>往右滑＝對</b>、<b>往左滑＝錯</b>，也可以按下面的按鈕。</p>`;
  const deck = el('div', 'deck'); const ctl = el('div', 'swctl');
  const no = el('button', 'swb no', '✗ 錯'), yes = el('button', 'swb yes', '✓ 對'); ctl.append(no, yes);
  const fb = el('div', 'swfb');
  c.append(deck, ctl, fb); box.appendChild(c);
  const prog = c.querySelector('.cprog');
  let card = null, busy = false, qt = null;
  const show = () => {
    if (!alive) return;
    fb.innerHTML = ''; busy = false; qt && qt.stop(); c.querySelector('.qt')?.remove();
    if (ci >= cards.length) { c.querySelector('.qt')?.remove(); deck.innerHTML = ''; ctl.remove(); c.querySelector('.swhint').remove(); fb.appendChild(el('div', 'cdone', `<div class="big">🃏</div><h2>全部判斷完了！</h2><p>答對 ${got} / ${cards.length} 張</p>`)); nextBtn(fb, '下一步', ctx.done); return; }
    prog.textContent = `第 ${ci + 1} / ${cards.length} 張`;
    const k = cards[ci];
    deck.innerHTML = '';
    if (cards[ci + 1]) deck.appendChild(el('div', 'scard under'));
    card = el('div', 'scard', `${k.q.fig ? `<div class="sfig">${k.q.fig}</div>` : ''}${k.q.s ? `<p class="sst">${k.q.s.replace('{a}', `<b>${k.a}</b>`)}</p>` : `<p class="sq">${k.q.q}</p><p class="sa">${k.a}</p>`}<span class="stamp ok">對</span><span class="stamp no">錯</span><span class="stamp tt">時間到</span>`);
    card.dataset.t = k.t ? 1 : 0;
    deck.appendChild(card);
    qt = qtimer(c, qsecs((k.q.s || k.q.q) + k.a), () => timeUp(), deck);
    let sx = 0, dx = 0, drag = false;
    card.addEventListener('pointerdown', e => { if (busy) return; drag = true; sx = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; });
    card.addEventListener('pointermove', e => { if (!drag) return; dx = e.clientX - sx; card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; card.classList.toggle('lean-r', dx > 40); card.classList.toggle('lean-l', dx < -40); });
    const up = () => { if (!drag) return; drag = false; card.style.transition = ''; if (Math.abs(dx) > 90) decide(dx > 0); else { card.style.transform = ''; card.classList.remove('lean-r', 'lean-l'); } };
    card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
  };
  const swWhy = k => (k.q.s ? `「${k.q.s.replace('{a}', k.q.o[0])}」` : `${k.q.q}答案：${k.q.o[0]}。`) + (k.q.why || '');
  const timeUp = () => {
    if (busy || !card) return; busy = true;
    const k = cards[ci]; card.classList.add('tout'); ctx.score(false, swWhy(k)); ctx.miss(swWhy(k));
    const why = k.q.s ? (k.t ? `這句話是對的。${k.q.why || ''}` : `這句話是錯的，應該是「${k.q.o[0]}」。${k.q.why || ''}`) : (k.q.why || '');
    feedback(fb, false, '時間到！', why); nextBtn(fb, ci + 1 >= cards.length ? '看結果' : '下一張', () => { ci++; show(); });
  };
  const decide = say => {
    if (busy || !card) return; busy = true; qt && qt.stop();
    const k = cards[ci], ok = say === k.t;
    card.classList.add(say ? 'go-r' : 'go-l');
    ctx.score(ok, swWhy(k)); if (ok) { got++; qt && ctx.quick(qt.left()); } else ctx.miss(swWhy(k));
    const why = k.q.s ? (k.t ? `這句話是對的。${k.q.why || ''}` : `這句話是錯的，應該是「${k.q.o[0]}」。${k.q.why || ''}`) : (k.t ? `「${k.a}」是正確答案。${k.q.why || ''}` : `「${k.a}」不對，正確答案是「${k.q.o[0]}」。${k.q.why || ''}`);
    if (ok) { fb.appendChild(el('div', 'cpop', '判斷正確！')); gwait(RM ? 300 : 900).then(() => { ci++; show(); }); }
    else { feedback(fb, false, '判斷錯了', why); nextBtn(fb, ci + 1 >= cards.length ? '看結果' : '下一張', () => { ci++; show(); }); }
  };
  no.onclick = () => decide(false); yes.onclick = () => decide(true);
  show();
};

R.sort = (box, s, ctx) => {
  const c = el('div', 'card');
  c.appendChild(el('p', 'q', s.q));
  let qt = null, lost = false;
  skillbar(c, ctx.game, { used: () => { first = false; }, time: () => qt && qt.add(10000) });
  const card = el('div', 'sortcard'); const bins = el('div', 'bins'); const cnt = el('div', 'count');
  c.append(card, bins, cnt); box.appendChild(c);
  const items = shuffle(s.items); let i = 0, first = true, lock = false;
  const show = () => {
    card.textContent = items[i][0]; cnt.textContent = `第 ${i + 1} / ${items.length} 張`; first = true; lost = false; lock = false; c.querySelectorAll('.fb,.next').forEach(x => x.remove());
    qt && qt.stop(); c.querySelector('.qt')?.remove();
    qt = qtimer(c, qsecs(items[i][0]), () => {
      if (lock) return; lock = true; const [t, ans, why] = items[i];
      ctx.score(false, `${t}：${s.bins[ans]}。${why || ''}`); if (!lost) ctx.miss(`${t}：${s.bins[ans]}。${why || ''}`);
      feedback(c, false, '時間到！', `答案是「${s.bins[ans]}」。${why || ''}`);
      nextBtn(c, i < items.length - 1 ? '下一張' : '完成', () => { i++; i < items.length ? show() : (c.querySelector('.qt')?.remove(), ctx.done()); });
    }, card);
  };
  s.bins.forEach((name, bi) => {
    const b = el('button', 'bin', name);
    b.onclick = () => {
      if (lock) return;
      const [t, ans, why] = items[i];
      if (bi === ans) {
        lock = true; qt && qt.stop(); ctx.score(first, `${t}：${s.bins[ans]}。${why || ''}`); if (first && qt) ctx.quick(qt.left());
        feedback(c, true, `${s.bins[ans]}，答對了！`, why);
        nextBtn(c, i < items.length - 1 ? '下一張' : '完成', () => { i++; i < items.length ? show() : ctx.done(); });
      } else { first = false; lost = true; shake(card); feedback(c, false, `不是${name}喔`, s.hint ? s.hint : '再看一次重點，想想它的功能。'); ctx.miss(`${t}：${s.bins[ans]}。${why || ''}`); }
    };
    bins.appendChild(b);
  });
  show();
};

function svgFig(fig) {
  const F = FIGS[fig];
  let hs = '';
  for (const [id, [x, y]] of Object.entries(F.hs)) hs += `<g class="hs pulse" data-z="${id}" transform="translate(${x},${y})"><circle r="20"/><text>?</text></g>`;
  return `<svg viewBox="${F.vb}" role="img">${F.art}<g class="lbls"></g>${hs}</svg>`;
}
function addLabel(svg, fig, id, text) {
  const [, , lx, ly] = FIGS[fig].hs[id]; const w = text.length * 19 + 22;
  svg.querySelector('.lbls').insertAdjacentHTML('beforeend', `<g class="lbl" transform="translate(${lx},${ly})"><rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="17"/><text>${text}</text></g>`);
}

R.place = (box, s, ctx) => {
  const c = el('div', 'card');
  c.appendChild(el('p', 'q', s.q));
  const grid = el('div', 'pgrid'); const fig = el('div', 'fig', svgFig(s.fig)); const side = el('div', 'side');
  grid.append(fig, side); c.appendChild(grid);
  const svg = fig.querySelector('svg');
  // 只留需要的熱點
  svg.querySelectorAll('.hs').forEach(g => { if (!s.labels.some(l => l[0] === g.dataset.z)) g.remove(); });
  const chips = el('div', 'chips'); side.appendChild(chips); box.appendChild(c);
  let sel = null, left = s.labels.length;
  const miss = {};
  shuffle(s.labels).forEach(([id, name, why]) => {
    const b = el('button', 'chip', name); b.dataset.z = id;
    b.onclick = () => { chips.querySelectorAll('.chip').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; feedback(side, true, `已選「${name}」`, '現在點圖上正確位置的 ? 圈圈。'); };
    chips.appendChild(b);
  });
  svg.querySelectorAll('.hs').forEach(g => g.addEventListener('click', () => {
    if (g.classList.contains('ok')) return;
    if (!sel) { feedback(side, false, '先選一個名稱', '選好名稱，再點圖上的 ? 圈圈。'); return; }
    const id = sel.dataset.z, item = s.labels.find(l => l[0] === id);
    if (g.dataset.z === id) {
      g.classList.remove('pulse'); g.classList.add('ok'); g.querySelector('text').textContent = '✓';
      addLabel(svg, s.fig, id, item[1]); sel.disabled = true; sel.classList.remove('sel'); sel = null;
      ctx.score(!miss[id], `${item[1]}：${item[2]}`);
      left--;
      if (left) feedback(side, true, `${item[1]}，正確！`, item[2]);
      else { feedback(side, true, '全部放對了！', item[2]); nextBtn(side, '下一步', ctx.done); }
    } else { miss[id] = 1; shake(fig); feedback(side, false, `那裡不是「${item[1]}」`, s.hints && s.hints[id] ? s.hints[id] : '再對照一下重點。'); ctx.miss(`${item[1]}：${item[2]}`); }
  }));
};

const TILES = ['受器', '感覺神經元', '大腦', '脊髓', '腦幹', '運動神經元', '動器'];
function evtHead(evt, stepNo, memo) {
  const h = el('div', 'evt', `<small>任務事件</small><b>${evt}</b>`);
  if (stepNo) {
    // 前面步驟選好的答案留在畫面上，例如「① 反射作用 ✓」「② 脊髓 ✓」
    const st = el('div', 'steps3');
    ['① 反射還是意識', '② 派中樞', '③ 拼路徑'].forEach((t, i) => st.appendChild(el('span', i + 1 < stepNo ? 'ok' : i + 1 === stepNo ? 'on' : '', i + 1 < stepNo && memo && memo[i] ? `${'①②③'[i]} ${memo[i]} ✓` : t)));
    h.appendChild(st);
  }
  return h;
}
// 拖曳：拖超過 8px 才算拖，放開時回傳底下格子的編號（沒有就是 null）
function dragify(b, can, label, onDrop) {
  let sx = 0, sy = 0, ghost = null, drag = false, over = null;
  b.addEventListener('pointerdown', e => { if (!can()) return; sx = e.clientX; sy = e.clientY; drag = false; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => {
    if (!b.hasPointerCapture(e.pointerId)) return;
    if (!drag && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { drag = true; ghost = el('div', 'tile ghost', label()); document.body.appendChild(ghost); b.classList.add('lifting'); }
    if (!drag) return;
    ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
    ghost.hidden = true; const hit = document.elementFromPoint(e.clientX, e.clientY); ghost.hidden = false;
    const sl = hit && hit.closest && hit.closest('.slot');
    if (over && over !== sl) over.classList.remove('hov');
    over = sl && sl !== b ? sl : null; if (over) over.classList.add('hov');
  });
  const end = () => {
    if (!drag) return;
    b.classList.remove('lifting'); if (ghost) ghost.remove(); ghost = null;
    const i = over ? +over.dataset.i : null; if (over) over.classList.remove('hov'); over = null;
    b.dataset.dragged = 1; setTimeout(() => delete b.dataset.dragged, 50);
    drag = false; onDrop(i);
  };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
}

R.path = (box, s, ctx) => {
  const c = el('div', 'card');
  if (s.evt) c.appendChild(evtHead(s.evt, s.stepNo || 0, s.memo));
  c.appendChild(el('p', 'q', s.q || '把圖卡拖到格子裡（或依序點選），接出訊號的路徑：'));
  skillbar(c, ctx.game, { used: () => { first = false; } });
  const slots = el('div', 'slots'); const tiles = el('div', 'tiles');
  c.append(slots, tiles); box.appendChild(c);
  const N = s.ans.length, cur = Array(N).fill(null); let first = true, done = false;
  // 每張圖卡一個實體；答案裡出現兩次的（例如脊髓）就給兩張。放進格子的圖卡從下面消失
  const INST = []; TILES.forEach(t => { const k = Math.max(1, s.ans.filter(x => x === t).length); for (let j = 0; j < k; j++) INST.push(t); });
  const tb = [];
  const syncTiles = () => tb.forEach((b, j) => { b.hidden = cur.includes(j); });
  const draw = (err = -1) => {
    slots.innerHTML = '<span class="arr">刺激 ➜</span>';
    s.ans.forEach((_, i) => {
      if (i) slots.appendChild(el('span', 'arr', '➜'));
      const b = el('button', 'slot' + (cur[i] != null ? ' f' : '') + (i === err ? ' err' : ''), cur[i] != null ? INST[cur[i]] : '');
      b.dataset.i = i;
      b.onclick = () => { if (b.dataset.dragged || done || cur[i] == null) return; cur[i] = null; draw(); };
      // 拖曳已放好的圖卡到另一格：兩格交換（拖到空格就是移過去）
      dragify(b, () => !done && cur[i] != null, () => INST[cur[i]], to => {
        if (to == null || to === i) return;
        const t = cur[to]; cur[to] = cur[i]; cur[i] = t; draw(); check();
      });
      slots.appendChild(b);
    });
    slots.appendChild(el('span', 'arr', '➜ 反應'));
    syncTiles();
  };
  const put = async (j, i) => {
    if (done) return;
    if (i == null) i = cur.indexOf(null);
    if (i < 0) return;
    cur[i] = j; draw(); check();
  };
  const check = async () => {
    if (done || cur.includes(null)) return;
    const bad = cur.findIndex((x, k) => INST[x] !== s.ans[k]);
    if (bad < 0) {
      done = true; ctx.score(first, `${s.evt || ''}：${s.ans.join('→')}`);
      const sl = [...slots.querySelectorAll('.slot')];
      for (const n of sl) { n.classList.add('lit'); await wait(RM ? 0 : 220); }
      feedback(c, true, '訊號送達！', s.why); nextBtn(c, '下一步', ctx.done);
    } else {
      first = false; draw(bad); ctx.miss(`${s.evt || ''}：${s.ans.join('→')}`);
      feedback(c, false, `第 ${bad + 1} 格不對`, (s.hint || '') + ' 把格子裡的圖卡拖到另一格可以互換，點一下格子可以拿掉。');
    }
  };
  INST.forEach((t, j) => {
    const b = el('button', 'tile', t); tb.push(b);
    dragify(b, () => !done, () => t, i => { if (i != null) put(j, i); });
    b.onclick = () => { if (b.dataset.dragged) return; put(j); };
    tiles.appendChild(b);
  });
  draw();
};

/* 事件：三步驟 */
const CENTERS = ['脊髓', '腦幹', '大腦'];
function eventSteps(e) {
  return [
    { t: 'mc', evt: e.evt, stepNo: 1, keep: 1, order: ['反射作用', '意識行為'], q: '這是反射作用還是意識行為？', o: [e.type, e.type === '反射作用' ? '意識行為' : '反射作用'], why: e.whyType, hint: '想想看：需要經過大腦思考、判斷嗎？' },
    { t: 'mc', evt: e.evt, stepNo: 2, memo: [e.type], keep: 1, order: CENTERS, q: '由哪一個中樞發出命令？', o: [e.center, ...CENTERS.filter(x => x !== e.center)], why: e.whyCenter, hint: e.type === '反射作用' ? '反射作用不經大腦，中樞是脊髓或腦幹。肢體反射在脊髓；眨眼、唾液分泌、瞳孔收縮在腦幹。' : '意識行為由大腦控制。' },
    { t: 'path', evt: e.evt, stepNo: 3, memo: [e.type, e.center], q: e.pathQ, ans: e.path, why: e.whyPath, hint: e.hint || '' }
  ];
}

/* ---------- 特殊玩法 ---------- */
R.whack = (box, s, ctx) => {
  const c = el('div', 'card');
  c.innerHTML = `<p class="q">受器冒出來就打！動器（肌肉、腺體）不要打。</p><div class="hud"><span>得分 <b class="sc">0</b></span><span>剩下 <b class="lf">${s.n}</b> 隻</span></div>`;
  const holes = el('div', 'holes'); const toast = el('div', 'toast');
  const go = el('button', 'next', '開始！');
  c.append(holes, toast, go); box.appendChild(c);
  const H = [];
  for (let i = 0; i < 9; i++) { const h = el('button', 'hole'); h.setAttribute('aria-label', '洞'); const m = el('div', 'mole'); h.appendChild(m); holes.appendChild(h); H.push([h, m]); }
  let score = 0, alive = true; ctx.onLeave(() => alive = false);
  go.onclick = async () => {
    go.remove();
    const nr = Math.round(s.n * .55), pick = (a, k) => { let o = []; while (o.length < k) o = o.concat(shuffle(a)); return o.slice(0, k); };
    const seq = shuffle([...pick(s.rec, nr).map(t => [t, 1]), ...pick(s.eff, s.n - nr).map(t => [t, 0])]);
    let last = -1;
    for (let k = 0; k < seq.length; k++) {
      let idx; do { idx = Math.random() * 9 | 0; } while (idx === last); last = idx;
      const [h, m] = H[idx]; const [t, isRec] = seq[k];
      // 括號裡的說明換到第二行
      { const mm = t.match(/^(.*?)（(.*)）$/); m.innerHTML = mm ? `<b>${mm[1]}</b><small>（${mm[2]}）</small>` : `<b>${t}</b>`; } m.className = 'mole up';
      let hit = false;
      h.onclick = () => {
        if (hit) return; hit = true;
        if (isRec) { score++; m.classList.add('hit'); toast.innerHTML = `<span style="color:var(--ok)">打中了！${t}有受器，負責接受刺激。</span>`; }
        else { m.classList.add('bad'); toast.innerHTML = `<span style="color:var(--bad)">${t}是動器，負責產生反應，不要打！</span>`; ctx.miss(`${t}是動器，負責產生反應。`); }
      };
      await gwait(Math.max(1100, s.life - k * 40)); if (!alive) return;
      h.onclick = null; m.classList.remove('up');
      const right = isRec ? hit : !hit;
      if (!isRec && !hit) score++;
      ctx.score(right, isRec ? `${t}有受器，接受刺激。` : `${t}是動器（${/腺/.test(t) ? '腺體' : '肌肉'}），產生反應。`);
      if (isRec && !hit) toast.innerHTML = `<span style="color:var(--c3)">漏掉了：${t}有受器！</span>`;
      c.querySelector('.sc').textContent = score; c.querySelector('.lf').textContent = seq.length - k - 1;
      await gwait(260);
    }
    feedback(c, true, `打地鼠結束，答對 ${score} / ${seq.length}`, '受器分布在眼、耳、鼻、舌、皮膚；動器分成肌肉和腺體。');
    nextBtn(c, '下一步', ctx.done);
  };
};

R.flip = (box, s, ctx) => {
  const c = el('div', 'card');
  c.innerHTML = `<p class="q">翻頁動畫：12 張火柴人的圖，把速度拉快，看看會發生什麼事？</p>`;
  const fl = el('div', 'flip'); const sp = el('div', 'row');
  sp.innerHTML = `<span>慢</span><input type="range" min="1" max="24" value="2" aria-label="翻頁速度" style="flex:1"><span>快</span>`;
  const lab = el('p', 'note', '');
  c.append(fl, sp, lab); box.appendChild(c);
  // 火柴人打架：A 出拳、B 被打退，B 回踢、A 被踢退
  const G = { lean: 5, a1: 40, e1: 110, a2: 15, e2: 125, l1: 22, k1: -12, l2: -20, k2: -8, dy: 0 };
  const P_ = o => Object.assign({}, G, o);
  const KF = [
    [P_({ x: 95 }), P_({ x: 205 }), null],
    [P_({ x: 110, lean: 0, a1: -35, e1: 95 }), P_({ x: 205 }), null],
    [P_({ x: 122, lean: 18, a1: 88, e1: 0, a2: 10, e2: 100, l1: 35, l2: -30 }), P_({ x: 208 }), [190, 74]],
    [P_({ x: 125, lean: 10, a1: 70, e1: 20 }), P_({ x: 218, lean: -28, a1: 150, e1: 30, a2: 120, e2: 30, l1: 30 }), null],
    [P_({ x: 112 }), P_({ x: 232, lean: -38, a1: 165, e1: 20, a2: 140, e2: 20, l1: 40, k1: -5, l2: -10, dy: 4 }), null],
    [P_({ x: 100 }), P_({ x: 214, lean: 0 }), null],
    [P_({ x: 100 }), P_({ x: 192, lean: -8, l1: 75, k1: -95, dy: -6 }), null],
    [P_({ x: 100 }), P_({ x: 172, lean: -22, a1: 10, e1: 60, l1: 103, k1: 0, l2: -12 }), [116, 118]],
    [P_({ x: 90, lean: -30, a1: 140, e1: 30, a2: 160, e2: 20, l1: 30, l2: -5 }), P_({ x: 185, lean: -10, l1: 50, k1: -60 }), null],
    [P_({ x: 78, lean: -18, a1: 120, e1: 40, dy: 3 }), P_({ x: 200 }), null],
    [P_({ x: 90 }), P_({ x: 205 }), null],
    [P_({ x: 95, dy: 3 }), P_({ x: 205, dy: 3 }), null]
  ];
  const rad = d => d * Math.PI / 180;
  const man = (q, f, col) => {
    const hy = 132 + q.dy, H = [q.x, hy];
    const at = (o, len, ang) => [o[0] + Math.sin(rad(ang)) * len * f, o[1] + Math.cos(rad(ang)) * len];
    const sh = [q.x + Math.sin(rad(q.lean)) * 44 * f, hy - Math.cos(rad(q.lean)) * 44];
    const hd = [q.x + Math.sin(rad(q.lean)) * 60 * f, hy - Math.cos(rad(q.lean)) * 60];
    const seg = pts => `<polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    const limb = (o, a, e, l1, l2) => { const m = at(o, l1, a), t = at(m, l2, a + e); return seg([o, m, t]); };
    return `<g stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none">${seg([H, sh])}<circle cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="12" fill="#fff"/>${limb(sh, q.lean + q.a2, q.e2, 22, 22)}${limb(H, q.l2, q.k2, 27, 27)}${limb(H, q.l1, q.k1, 27, 27)}${limb(sh, q.lean + q.a1, q.e1, 22, 22)}</g>`;
  };
  const pow = ([x, y]) => { let d = ''; for (let k = 0; k < 16; k++) { const r = k % 2 ? 9 : 20, a = k / 16 * Math.PI * 2; d += `${k ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`; } return `<path d="${d}Z" fill="#ffd23f" stroke="#f08a00" stroke-width="3"/>`; };
  const frames = KF.map(([A, B, hit], i) => `<svg viewBox="0 0 300 200"><rect width="300" height="200" fill="#fff"/><line x1="10" y1="186" x2="290" y2="186" stroke="#bbb" stroke-width="3"/>${man(A, 1, '#222')}${man(B, -1, '#c0392b')}${hit ? pow(hit) : ''}<text x="290" y="24" font-size="16" fill="#999" text-anchor="end">第 ${i + 1} 張</text></svg>`);
  const NF = frames.length;
  let f = 0, timer = null; const range = sp.querySelector('input'); let saw = false;
  const tick = () => { fl.innerHTML = frames[f]; f = (f + 1) % NF; };
  const run = () => { clearInterval(timer); const fps = +range.value; timer = setInterval(tick, 1000 / fps); lab.textContent = fps < 8 ? `每秒 ${fps} 張：看得出一張一張的圖。` : `每秒 ${fps} 張：圖連起來，兩個火柴人好像真的在打架！`; if (fps >= 12 && !saw) { saw = true; nextBtn(c, '我看到他們在打架了', () => { clearInterval(timer); ctx.done(); }); } };
  range.oninput = run; tick(); run();
  ctx.onLeave(() => clearInterval(timer));
};

R.after = (box, s, ctx) => {
  const c = el('div', 'card');
  c.innerHTML = `<p class="q">負片後像體驗：盯著紅色圓中間的黑點 15 秒，不要移開視線。時間到畫面會變白，繼續盯著黑點。</p>`;
  const a = el('div', 'after', '<div class="blob"></div><div class="dot"></div>');
  const big = el('div', 'big', '15'); const go = el('button', 'next', '開始盯');
  c.append(a, big, go); box.appendChild(c);
  let alive = true; ctx.onLeave(() => alive = false);
  go.onclick = async () => {
    go.remove();
    for (let t = 15; t > 0; t--) { if (!alive) return; big.textContent = t; await wait(1000); }
    if (!alive) return;
    a.querySelector('.blob').style.visibility = 'hidden'; big.textContent = '看白色的地方！';
    await wait(5000); if (!alive) return;
    big.remove(); a.remove(); c.querySelector('.q').remove();
    c.appendChild(el('p', 'q', '你在白色畫面上看到的殘影是什麼顏色？（照實回報就好，沒有對錯）'));
    const o = el('div', 'opts');
    ['青綠色（和紅色不同）', '紅色（和原本一樣）', '什麼都沒看到'].forEach((t, i) => {
      const b = el('button', 'opt', t);
      b.onclick = () => { o.querySelectorAll('.opt').forEach(x => x.disabled = true); b.classList.add('sel'); o.querySelectorAll('.opt')[0].classList.add('right'); feedback(c, true, i === 0 ? '你看到的和多數人一樣：青綠色的圓' : '你的結果已記錄。多數人會看到青綠色的圓', '盯太久造成視覺疲勞，移開後看到和原物顏色不同的影像，這就是「負片後像」。如果沒看到，可以再試一次，盯久一點。'); nextBtn(c, '下一步', ctx.done); };
      o.appendChild(b);
    });
    c.appendChild(o);
  };
};

/* 中樞戰機：拖動戰鬥機左右移動、自動射擊，打爆負責這件事的中樞 */
R.shoot = (box, s, ctx) => {
  const CEN = [['脊髓', '#3ee8ff'], ['腦幹', '#ff5ad9'], ['小腦', '#b6ff5c'], ['大腦', '#ffd23f']];
  const seq = shuffle(s.pool).slice(0, s.n);
  const c = el('div', 'card shoot');
  c.innerHTML = `<div class="chead"><span class="ctag">🚀 中樞戰機</span><span class="cprog"></span><span class="combo">連擊 ×0</span></div>`;
  const grid = el('div', 'sgrid'), side = el('div', 'sside', '<div class="qevt sevt">手指左右滑動移動戰鬥機，打爆「負責這件事的中樞」！</div><p class="shint">每個中樞要打好幾下才會破，瞄準了再按發射！</p>');
  const fire = el('button', 'fire', '🔥 按住發射'); fire.disabled = true;
  const stage = el('div', 'sstage'); const ship = el('div', 'ship', '<svg viewBox="0 0 60 60"><path d="M30 2 L40 30 L56 44 L56 52 L38 46 L34 56 L26 56 L22 46 L4 52 L4 44 L20 30Z" fill="#3ee8ff" stroke="#fff" stroke-width="2"/><circle cx="30" cy="26" r="6" fill="#0b0a22" stroke="#fff" stroke-width="2"/></svg>');
  const msg = el('div', 'smsg show intro', '<b>操作方式</b>一隻手在畫面上左右滑動（或點戰場）移動戰鬥機，另一隻手按住「發射」。<br>用電腦可以按住空白鍵，或在戰場按住滑鼠。'); stage.append(ship, msg);
  const go = el('button', 'next', '開始！');
  side.appendChild(go); grid.append(side, stage, fire); c.appendChild(grid); box.appendChild(c);
  const prog = c.querySelector('.cprog'), comboEl = c.querySelector('.combo'), evt = c.querySelector('.sevt');
  let lastBoom = null;
  let W = 0, H = 0, sx = 0, alive = true, raf = 0, combo = 0, qi = -1, blocks = [], bullets = [], phase = 'idle', lastShot = 0, slow = 1;
  ctx.onLeave(() => { alive = false; cancelAnimationFrame(raf); });
  const size = () => { W = stage.clientWidth || W; H = stage.clientHeight || H; if (!sx) sx = W / 2; };
  const moveTo = x => { sx = Math.max(24, Math.min(W - 24, x)); ship.style.transform = `translateX(${sx - 28}px)`; };
  // 移動和發射分開：拖動戰場只會移動；按住「發射」鈕（或空白鍵、或用滑鼠在戰場按住）才會射擊
  let firing = 0, mouseFire = false;
  // 移動：手指放在戰場上＝戰機直接移到那裡；放在戰場外（題目區、空白處）＝跟著手指左右滑動
  const drags = new Map();
  c.addEventListener('pointerdown', e => {
    if (e.target.closest('.fire, button, .skb')) return;
    const sr = stage.getBoundingClientRect(), inStage = e.clientX >= sr.left && e.clientX <= sr.right && e.clientY >= sr.top && e.clientY <= sr.bottom;
    if (!inStage && e.pointerType === 'mouse') return;
    e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (_) {}
    drags.set(e.pointerId, { abs: inStage, x0: e.clientX, s0: sx });
    if (inStage) moveTo(e.clientX - sr.left);
    if (inStage && e.pointerType === 'mouse') mouseFire = true;
  });
  c.addEventListener('pointermove', e => {
    const d = drags.get(e.pointerId);
    if (d) { e.preventDefault(); d.abs ? moveTo(e.clientX - stage.getBoundingClientRect().left) : moveTo(d.s0 + (e.clientX - d.x0) * 1.3); }
    else if (e.pointerType === 'mouse' && e.target.closest('.sstage')) moveTo(e.clientX - stage.getBoundingClientRect().left);
  });
  const dEnd = e => drags.delete(e.pointerId);
  c.addEventListener('pointerup', dEnd); c.addEventListener('pointercancel', dEnd); c.addEventListener('lostpointercapture', dEnd);
  // 防止滑動時選到網頁文字、跳出放大鏡或選單
  const stop = e => { if (alive) e.preventDefault(); };
  c.addEventListener('selectstart', stop); c.addEventListener('contextmenu', stop); c.addEventListener('dragstart', stop);
  c.addEventListener('touchmove', stop, { passive: false });
  document.body.classList.add('noselect'); ctx.onLeave(() => document.body.classList.remove('noselect'));
  const mouseUp = () => { mouseFire = false; };
  c.addEventListener('pointerup', mouseUp); c.addEventListener('pointercancel', mouseUp);
  const fOn = e => { e.preventDefault(); if (fire.disabled) return; try { fire.setPointerCapture(e.pointerId); } catch (_) {} firing++; fire.classList.add('on'); };
  const fOff = () => { firing = 0; fire.classList.remove('on'); };
  fire.addEventListener('pointerdown', fOn); fire.addEventListener('pointerup', fOff); fire.addEventListener('pointercancel', fOff); fire.addEventListener('lostpointercapture', fOff);
  fire.addEventListener('contextmenu', e => e.preventDefault());
  const kd = e => { if (e.code === 'Space' && !fire.disabled) { e.preventDefault(); firing = Math.max(firing, 1); fire.classList.add('on'); } };
  const ku = e => { if (e.code === 'Space') fOff(); };
  document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
  // 平板旋轉或視窗大小改變時，重新計算戰場寬度，方塊跟著等比例移動
  const onResize = () => { const oW = W; size(); if (oW && W !== oW) { const r = W / oW; blocks.forEach(b => { b.x0 *= r; b.w = Math.min(120, W / 4 - 14); b.sway *= r; }); moveTo(sx * r); } };
  window.addEventListener('resize', onResize);
  ctx.onLeave(() => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('resize', onResize); });
  if (P.inv.time > 0) {
    const tb = el('button', 'skb', `時間延長：中樞掉得慢一點（剩 ${P.inv.time} 個）`);
    tb.onclick = () => { P.inv.time--; save(); slow = .72; tb.disabled = true; tb.textContent = '時間延長啟用中'; };
    side.insertBefore(tb, go);
  }
  const shots = () => combo >= 4 ? 3 : combo >= 2 ? 2 : 1;
  const spawn = () => {
    qi++; blocks.forEach(b => b.el.remove()); blocks = [];
    if (qi >= seq.length) return finish();
    const [t] = seq[qi]; evt.innerHTML = `<small>第 ${qi + 1} 件</small>${t}`;
    prog.textContent = `第 ${qi + 1} / ${seq.length} 題`;
    const lanes = shuffle([0, 1, 2, 3]), lw = W / 4;
    // 越後面越難：掉落變快；第 4 題起會左右移動，第 7 題起有防護盾、移動更快
    const v = (34 + qi * 5) * slow;
    CEN.forEach(([name, col], n) => {
      const hp = 2 + (Math.random() * 3 | 0); // 至少打兩下，避免剛好停在錯的下面就打爆
      const sway = qi >= 3 && Math.random() < .5 + qi * .04 ? (qi >= 6 ? 55 : 32) : 0;
      const shield = qi >= 6 && Math.random() < .45 ? 2 : 0;
      const e = el('div', 'blk' + (shield ? ' sh' : ''), `<b>${name}</b><span class="hp">${'●'.repeat(hp)}</span>`);
      e.style.setProperty('--bc', col); stage.appendChild(e);
      blocks.push({ name, el: e, hp, shield, x0: lanes[n] * lw + lw / 2, x: 0, y: -40 - Math.random() * 90, v: v * (0.85 + Math.random() * .3), sway, col, ph: Math.random() * 6, sp: qi >= 6 ? 2.4 : 1.4, w: Math.min(120, lw - 14), h: 56 });
    });
    lastBoom = null; phase = 'play'; lastShot = performance.now() + 600; // 新題目先停火一下，讓學生看清楚再移動
  };
  const resolve = (ok, how) => {
    phase = 'pause'; const [t, ans, why] = seq[qi];
    if (ok) { combo++; } else combo = 0;
    comboEl.textContent = `連擊 ×${combo}`; comboEl.classList.toggle('hot', combo > 1);
    if (ok && !RM) { comboEl.classList.remove('bump'); void comboEl.offsetWidth; comboEl.classList.add('bump'); }
    const sr = stage.getBoundingClientRect();
    ctx.score(ok, `${t}：${ans}。${why}`, lastBoom ? { x: sr.left + lastBoom.x, y: sr.top + lastBoom.y } : { x: sr.left + W / 2, y: sr.top + H * .7 });
    if (!ok) { stage.classList.remove('hurt'); void stage.offsetWidth; stage.classList.add('hurt'); }
    msg.className = 'smsg show ' + (ok ? 'ok' : 'no');
    msg.innerHTML = ok ? `<b>${combo > 1 ? `連擊 ×${combo}！` : '打對了！'}</b>${why}${combo === 2 || combo === 4 ? '<br>子彈變多了！' : ''}` : `<b>${how}</b>應該是「${ans}」：${why}`;
    if (!ok) ctx.miss(`${t}：${ans}。${why}`);
    gwait(ok ? 1600 : 3200).then(() => { if (!alive) return; msg.className = 'smsg'; spawn(); });
  };
  const finish = () => {
    phase = 'end'; cancelAnimationFrame(raf); bullets.forEach(b => b.el.remove()); bullets = [];
    evt.innerHTML = '任務完成！';
    grid.remove(); comboEl.remove(); prog.textContent = `${seq.length} 題全部完成`;
    feedback(c, true, '中樞戰機任務完成！', '肢體反射找脊髓；眨眼、唾液、瞳孔反射和心跳呼吸找腦幹；平衡協調找小腦；需要思考判斷的找大腦。');
    nextBtn(c, '下一步', ctx.done);
  };
  let tPrev = 0;
  const loop = now => {
    if (!alive) return;
    if (PAUSED) { tPrev = now; raf = requestAnimationFrame(loop); return; }
    const dt = Math.min(50, now - (tPrev || now)) / 1000; tPrev = now;
    if (phase === 'play') {
      if ((firing || mouseFire) && now - lastShot > 200) {
        lastShot = now; const n = shots();
        for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2); const b = el('i', 'blt'); stage.appendChild(b); bullets.push({ el: b, x: sx + off * 12, y: H - 70, vx: off * 70 }); }
      }
      for (const b of blocks) { b.y += b.v * dt; b.x = b.x0 + (b.sway ? Math.sin(gnow() / 1000 * b.sp + b.ph) * b.sway : 0); b.x = Math.max(b.w / 2, Math.min(W - b.w / 2, b.x)); b.el.style.transform = `translate(${b.x - b.w / 2}px,${b.y}px)`; b.el.style.width = b.w + 'px'; }
      for (const u of bullets) {
        u.y -= 520 * dt; u.x += u.vx * dt; u.el.style.transform = `translate(${u.x - 3}px,${u.y}px)`;
        const hit = blocks.find(b => u.x > b.x - b.w / 2 && u.x < b.x + b.w / 2 && u.y > b.y && u.y < b.y + b.h);
        if (hit) {
          u.dead = 1;
          FX.burst(u.x, hit.y + hit.h, { host: stage, n: 3, size: 5, dist: 22, up: 6, cols: [hit.shield ? '#9fe8ff' : hit.col, '#ffffff'] });
          if (hit.shield) { hit.shield--; if (!hit.shield) hit.el.classList.remove('sh'); hit.el.classList.add('ding'); setTimeout(() => hit.el.classList.remove('ding'), 90); }
          else { hit.hp--; hit.el.querySelector('.hp').textContent = '●'.repeat(Math.max(0, hit.hp)); hit.el.classList.add('ding'); setTimeout(() => hit.el.classList.remove('ding'), 90); }
          if (hit.hp <= 0) {
            hit.el.classList.add('boom'); blocks = blocks.filter(b => b !== hit); setTimeout(() => hit.el.remove(), 350);
            lastBoom = { x: hit.x, y: hit.y + hit.h / 2 }; FX.burst(hit.x, hit.y + hit.h / 2, { host: stage, n: 18, size: 9, dist: 75, up: 0, cols: [hit.col, '#ffffff', hit.col] });
            const ans = seq[qi][1];
            resolve(hit.name === ans, `打爆了「${hit.name}」，不對喔！`); break;
          }
        }
        if (u.y < -20) u.dead = 1;
      }
      bullets = bullets.filter(u => { if (u.dead) u.el.remove(); return !u.dead; });
      if (phase === 'play') { const ans = blocks.find(b => b.name === seq[qi][1]); if (ans && ans.y > H - 110) resolve(false, '太慢了，中樞掉下去了！'); }
    } else { bullets.forEach(u => u.el.remove()); bullets = []; }
    raf = requestAnimationFrame(loop);
  };
  go.onclick = () => { go.remove(); fire.disabled = false; msg.className = 'smsg'; c.querySelectorAll('.skb').forEach(x => x.remove()); size(); moveTo(W / 2); spawn(); raf = requestAnimationFrame(loop); };
  size(); moveTo(W / 2);
};

/* 訊號賽跑場：猜哪條跑道的訊號先到動器，看比賽，再說出原因 */
R.race = (box, s, ctx) => {
  const rs = s.rounds; let ri = 0, alive = true; ctx.onLeave(() => alive = false);
  const wait = ms => gwait(RM ? Math.min(ms, 60) : ms);
  const c = el('div', 'card race'); box.appendChild(c);
  const show = () => {
    if (!alive) return;
    if (ri >= rs.length) { c.innerHTML = ''; c.appendChild(el('div', 'cdone', '<div class="big">🏁</div><h2>五輪比賽都跑完了！</h2><p>反射作用不必等大腦判斷，所以比較快；意識行為要經過大腦，疲勞、分心會變慢，練習會變快。</p>')); nextBtn(c, '完成', ctx.done); return; }
    const r = rs[ri];
    c.innerHTML = `<div class="chead"><span class="ctag">🏁 訊號賽跑場</span><span class="cprog">第 ${ri + 1} / ${rs.length} 輪｜${r.title}</span></div>`;
    const lanes = el('div', 'lanes');
    const mk = (L, key) => {
      const d = el('div', 'lane2 ' + key, `<div class="llab"><span class="lk">${key === 'a' ? '上' : '下'}</span>${L.tag ? `<span class="ltag">${L.tag}</span>` : ''}${L.lab}<strong class="rank"></strong></div><div class="track"><div class="sts">${L.st.map(t => `<span class="${t === '大腦' || t === '脊髓' || t === '腦幹' ? 'cen' : ''}${t === '大腦' ? ' brain' : ''}">${t}</span>`).join('<i></i>')}</div><b class="runner"></b><em class="bub"></em></div>`);
      lanes.appendChild(d); return d;
    };
    const A = mk(r.a, 'a'), B = mk(r.b, 'b'); c.appendChild(lanes);
    const q = el('div', 'rq', '<p class="q">你猜哪一條跑道的訊號，會先到終點（動器）？</p>');
    const ops = el('div', 'rops'); q.appendChild(ops); c.appendChild(q);
    const fb = el('div', 'rfb'); c.appendChild(fb);
    [['a', '上面先到'], ['b', '下面先到'], ['tie', '差不多同時']].forEach(([k, t]) => { const b = el('button', 'opt', t); b.onclick = () => go(k, b); ops.appendChild(b); });
    let qt = qtimer(q, QSEC, () => go(null, null), q.querySelector('.q'));
    const run = async (lane, L) => {
      const sts = [...lane.querySelectorAll('.sts span')], rn = lane.querySelector('.runner'), bub = lane.querySelector('.bub');
      const at = k => { const e = sts[k]; return e.offsetLeft + e.offsetWidth / 2; };
      rn.style.transition = 'none'; rn.style.left = at(0) + 'px'; rn.classList.add('on'); sts[0].classList.add('hit'); await wait(250);
      for (let k = 1; k < sts.length; k++) {
        if (!alive) return 0;
        rn.style.transition = `left ${RM ? 0 : 380}ms linear`; rn.style.left = at(k) + 'px'; await wait(390);
        sts[k].classList.add('hit');
        const t = sts[k].textContent;
        if (t === '大腦' || (t === '脊髓' || t === '腦幹') && !L.st.includes('大腦')) {
          if (t === '大腦') { bub.textContent = L.slow || '判斷中…'; bub.style.left = at(k) + 'px'; bub.classList.add('on'); }
          await wait(L.wait); bub.classList.remove('on');
        }
      }
      return performance.now();
    };
    const go = async (pick, btn) => {
      if (qt.done) return; qt.done = 1; qt.stop(); const qleft = qt.left(); qt.el.remove();
      ops.querySelectorAll('.opt').forEach(b => b.disabled = true); btn && btn.classList.add('picked');
      q.querySelector('.q').textContent = btn ? '比賽開始！看訊號怎麼跑…' : '時間到！還是看看訊號怎麼跑…';
      const [ta, tb] = await Promise.all([run(A, r.a), run(B, r.b)]);
      if (!alive) return;
      const first = r.ans;
      if (first === 'tie') { A.querySelector('.rank').textContent = '同時抵達'; B.querySelector('.rank').textContent = '同時抵達'; }
      else { (first === 'a' ? A : B).querySelector('.rank').textContent = '🥇 先到'; (first === 'a' ? B : A).querySelector('.rank').textContent = '慢了一點'; }
      (first === 'a' ? A : first === 'b' ? B : lanes).classList.add('win');
      const ok = pick === first;
      ctx.score(ok, r.exp); if (!ok) ctx.miss(r.exp); else ctx.quick(qleft);
      btn && btn.classList.add(ok ? 'right' : 'wrong'); if (!ok) ops.querySelector(`.opt:nth-child(${['a', 'b', 'tie'].indexOf(first) + 1})`).classList.add('right');
      q.querySelector('.q').innerHTML = ok ? '✅ 猜對了！' : btn ? '❌ 猜錯了，看看實際的結果。' : '⏱ 時間到了，看看實際的結果。';
      if (!alive) return;
      await wait(500);
      // 第二題：為什麼？
      ops.innerHTML = ''; q.querySelector('.q').innerHTML = `${ok ? '✅ 猜對了！' : btn ? '❌ 猜錯了。' : '⏱ 時間到了。'}<b>為什麼會這樣？</b>`;
      const lock = () => ops.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
      qt = qtimer(q, qsecs(r.why.join('')), () => { lock(); ctx.score(false, r.exp); ctx.miss(r.exp); feedback(fb, false, '時間到！', r.exp); nextBtn(fb, ri + 1 >= rs.length ? '看結果' : '下一輪', () => { ri++; show(); }); }, q.querySelector('.q').nextSibling);
      shuffle(r.why.map((t, i) => [t, i === 0])).forEach(([t, isOk]) => {
        const b = el('button', 'opt', t); if (isOk) b.dataset.ok = 1;
        b.onclick = () => {
          qt.stop(); const wl = qt.left(); qt.el.remove(); lock();
          if (!isOk) b.classList.add('wrong');
          ctx.score(isOk, r.exp); if (!isOk) ctx.miss(r.exp); else ctx.quick(wl);
          feedback(fb, isOk, isOk ? '答對了！' : '再想一想', r.exp);
          nextBtn(fb, ri + 1 >= rs.length ? '看結果' : '下一輪', () => { ri++; show(); });
        };
        ops.appendChild(b);
      });
    };
  };
  show();
};

R.quick = (box, s, ctx) => {
  const c = el('div', 'card');
  c.innerHTML = `<p class="q">緊急派遣：事件跳出來，馬上派給負責的中樞！</p><div class="hud"><span>派對 <b class="sc">0</b></span><span>第 <b class="no">0</b> / ${s.n} 件</span></div>`;
  const tm = el('div', 'timer', '<i></i>'); const ev = el('div', 'qevt', '準備好了嗎？');
  const cs = el('div', 'centers'); const toast = el('div', 'toast'); const go = el('button', 'next', '開始派遣');
  c.append(tm, ev, cs, toast, go); box.appendChild(c);
  const names = ['脊髓', '腦幹', '小腦', '大腦'];
  let pick = null; const btns = names.map(n => { const b = el('button', 'bin', n); b.disabled = true; b.onclick = () => pick && pick(n); cs.appendChild(b); return b; });
  let alive = true, extra = 0; ctx.onLeave(() => alive = false);
  if (P.inv.time > 0) {
    const tb = el('button', 'skb', `使用時間延長（每件多 2 秒，剩 ${P.inv.time} 個）`);
    tb.onclick = () => { if (extra) return; P.inv.time--; save(); extra = 2000; tb.disabled = true; tb.textContent = '時間延長啟用中'; };
    c.insertBefore(tb, go);
  }
  go.onclick = async () => {
    go.remove(); c.querySelectorAll('.skb').forEach(x => x.remove()); let sc = 0;
    const seq = shuffle(s.pool).slice(0, s.n);
    for (let k = 0; k < seq.length; k++) {
      if (!alive) return;
      const [t, ans, why] = seq[k];
      ev.textContent = t; toast.innerHTML = ''; c.querySelector('.no').textContent = k + 1; btns.forEach(b => b.disabled = false);
      const limit = Math.max(3000, 6000 - k * 200) + extra; const bar = tm.querySelector('i');
      bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
      bar.style.transition = `width ${limit}ms linear`; bar.style.width = '0%';
      const got = await new Promise(res => { const to = setTimeout(() => res(null), limit); pick = n => { clearTimeout(to); res(n); }; });
      pick = null; btns.forEach(b => b.disabled = true);
      bar.style.width = getComputedStyle(bar).width; bar.style.transition = 'none'; // 點了就停住倒數
      const ok = got === ans; if (ok) sc++;
      ctx.score(ok, `${t}：${ans}。${why}`); if (!ok) ctx.miss(`${t}：${ans}。${why}`);
      toast.innerHTML = ok ? `<span style="color:var(--ok)">派對了！${why}</span>` : `<span style="color:var(--bad)">${got ? '派錯了' : '太慢了'}！應該是${ans}：${why}</span>`;
      c.querySelector('.sc').textContent = sc;
      await wait(ok ? 1300 : 2600);
    }
    ev.textContent = `派遣完成：${sc} / ${seq.length}`;
    feedback(c, true, '指揮官辛苦了！', '反射作用由脊髓或腦幹直接發出命令；需要思考判斷的意識行為由大腦控制；維持平衡、協調動作靠小腦。');
    nextBtn(c, '下一步', ctx.done);
  };
};



/* ---------- 關卡資料 ---------- */
const ZONES = [
 { id: 'z1', name: '摩天輪廣場', sub: '認識受器、動器、神經元和腦', col: 'var(--c1)', colHex: '#3ee8ff', intro: ['受器接受刺激，動器產生反應', '神經元是傳遞訊息的基本單位', '腦和脊髓是中樞，各有分工'], games: [
  { id: 'g1', name: '受器打地鼠', desc: '分辨受器和動器', steps: [
    { t: 'info', title: '刺激與反應', pts: ['環境的變化就是<em>刺激</em>，生物接受刺激後會產生<em>反應</em>，中間要經過受器、神經系統和動器。', '<em>受器</em>：接受環境的刺激，多分布在眼、耳、鼻、舌、皮膚等感覺器官。', '<em>神經系統</em>：把受器傳來的訊息傳導與整合，再發出命令。', '<em>動器</em>：產生反應，分成兩類：<em>肌肉</em>（產生動作）和<em>腺體</em>（產生分泌物，例如汗腺分泌汗液）。'], hl: [[0, 4], [1], [2], [3, 4]] },
    { t: 'whack', n: 14, life: 1700, rec: ['眼睛（接收光線）', '耳朵（接收聲音）', '鼻腔（接收氣味）', '舌頭（接收味道）', '皮膚（感受觸碰）', '皮膚（感受冷熱）'], eff: ['手部肌肉', '腿部肌肉', '頸部肌肉', '汗腺', '唾腺', '口部及喉部肌肉'] },
    { t: 'swipe', qs: [
      { q: '動器可以分成哪兩類？', s: '動器可以分成{a}兩類。', o: ['肌肉和腺體', '受器和神經', '大腦和脊髓', '皮膚和眼睛'], why: '肌肉收縮產生動作；腺體產生分泌物，例如汗腺分泌汗液。' },
      { q: '聽到朋友呼喚而轉頭尋找聲音，「刺激」是什麼？', s: '聽到朋友呼喚而轉頭尋找聲音，這裡的「刺激」是{a}。', o: ['朋友呼喚的聲音', '頸部肌肉收縮', '轉頭的動作', '耳朵裡的聽覺受器'], why: '刺激是環境的變化（光線、聲音、氣味等）；耳內聽覺受器接受刺激，頸部肌肉是動器，轉頭是反應。' },
      { q: '天氣熱時流汗幫助散熱，負責「流汗」的動器屬於哪一類？', s: '天氣熱時流汗幫助散熱，負責流汗的動器屬於{a}。', o: ['腺體', '肌肉', '受器', '神經'], why: '汗腺是腺體，分泌汗液協助體熱散失。' }
    ] }
  ]},
  { id: 'g2', name: '神經元積木城', desc: '拼出神經元的構造', steps: [
    { t: 'info', title: '神經元（神經細胞）', pts: ['神經系統主要由<em>神經細胞</em>組成，又稱為<em>神經元</em>，是傳遞訊息的基本單位。', '<em>細胞本體</em>：含有<em>細胞核</em>，負責維持神經元的生長及代謝。', '<em>神經纖維</em>：細胞向外延伸的突起，用來傳遞訊息。'], hl: [['body', 'nuc', 'fib'], ['body', 'nuc'], ['fib']] },
    { t: 'place', fig: 'neuron', q: '先點下面的名稱，再點圖上正確位置的 ? 圈圈：', labels: [['body', '細胞本體', '細胞本體含有細胞核，維持神經元的生長及代謝。'], ['nuc', '細胞核', '細胞核位在細胞本體中。'], ['fib', '神經纖維', '神經纖維是向外延伸的突起，可以傳遞訊息。']], hints: { body: '細胞本體是中間圓圓的大部分。', nuc: '細胞核在細胞本體的正中央。', fib: '神經纖維是細長、向外延伸的部分。' } },
    { t: 'challenge', qs: [
      { q: '神經元的另一個名稱是？', o: ['神經細胞', '神經纖維', '神經系統', '受器'], why: '神經元就是神經細胞。' },
      { q: '負責維持神經元生長及代謝的是哪個部分？', o: ['細胞本體（含細胞核）', '神經纖維', '脊髓', '受器'], why: '細胞本體中含有細胞核，負責維持神經元的生長及代謝。' },
      { q: '神經纖維的主要功能是什麼？', o: ['傳遞訊息', '儲存養分', '保護腦部', '分泌汗液'], why: '神經纖維是細胞向外延伸的突起，可用來傳遞訊息。' }
    ] }
  ]},
  { id: 'g3', name: '大腦摩天輪', desc: '腦的構造、分工與中樞、周圍神經', steps: [
    { t: 'info', title: '中樞神經與腦的分工', pts: ['<em>中樞神經系統</em>：腦和脊髓，分別由腦殼和脊柱保護，是指揮中心。', '<em>周圍神經系統</em>：12 對腦神經和 31 對脊神經，分布到全身，傳送感覺與運動訊息。', '<em>大腦</em>：分左右半球，主管感覺、運動、語言、記憶、思考和情感等有意識的行為；右腦控制左半身，左腦控制右半身。', '<em>小腦</em>：在大腦後側下方，協調全身肌肉活動、維持平衡。', '<em>腦幹</em>：在大腦下方、小腦前方，是生命中樞，控制心搏、呼吸。', '<em>脊髓</em>：在身體背側中央、腦幹下方，傳遞腦和身體之間的訊息，也能不經大腦直接發出命令。'], hl: [['cer', 'cbl', 'stem', 'sc'], [], ['cer'], ['cbl'], ['stem'], ['sc']] },
    { t: 'place', fig: 'brain', q: '把名稱放到腦部側面圖上正確的位置（臉朝左邊）：', labels: [['cer', '大腦', '大腦是腦最大的部分，分成左右兩個半球。'], ['cbl', '小腦', '小腦位於大腦後側下方。'], ['stem', '腦幹', '腦幹是大腦下方、小腦前方的柱狀構造。'], ['sc', '脊髓', '脊髓在腦幹下方，由脊柱保護。']], hints: { cer: '大腦是最大、在最上面的部分。', cbl: '小腦在大腦的後下方（臉的另一側）。', stem: '腦幹在大腦下方、小腦前方，像柱子。', sc: '脊髓接在腦幹下面往下延伸。' } },
    { t: 'sort', q: '這個功能屬於腦的哪一部分？', bins: ['大腦', '小腦', '腦幹'], items: [['思考與記憶', 0, '大腦主管記憶、思考等有意識的行為。'], ['說話、理解語言', 0, '大腦主管語言。'], ['喜怒哀樂等情感', 0, '大腦主管情感。'], ['維持身體平衡', 1, '小腦維持身體平衡。'], ['協調全身肌肉活動', 1, '小腦協調全身肌肉活動。'], ['貓能在窄窄的牆上走得很穩、鳥能在空中靈活飛行，靠的是這個部分特別發達', 1, '小腦協調肌肉、維持平衡，動作敏捷的動物小腦特別發達。'], ['控制心搏與呼吸', 2, '腦幹控制心搏、呼吸等生命現象。'], ['人體的生命中樞', 2, '腦幹是生命中樞，受損可能導致死亡。']] },
    { t: 'swipe', qs: [
      { q: '如果右腦半球受傷，哪裡可能無法正常活動？', s: '如果右腦半球受傷，{a}可能無法正常活動。', o: ['左半身', '右半身', '全身', '只有頭部'], why: '右腦半球控制左半身的活動，左腦半球控制右半身。', hint: '大腦對身體的控制是左右交叉的。' },
      { q: '脊髓除了在腦和身體之間傳遞訊息，還有什麼功能？', s: '脊髓除了在腦和身體之間傳遞訊息，還能{a}。', o: ['接受刺激後不經大腦，直接傳出命令，應付緊急狀況', '分泌汗液', '產生思考與記憶', '接受光線刺激'], why: '脊髓能將頸部以下的訊息傳到腦、把腦的命令傳出；也能不經大腦直接傳出命令。' }
    ] },
    { t: 'sort', q: '屬於中樞神經系統，還是周圍神經系統？', bins: ['中樞神經系統', '周圍神經系統'], items: [['腦', 0, '腦和脊髓是中樞神經。'], ['脊髓', 0, '腦和脊髓是中樞神經。'], ['12 對腦神經', 1, '腦神經由腦發出，分布到全身。'], ['31 對脊神經', 1, '脊神經由脊髓發出，分布到全身。'], ['整合訊息、控制全身活動的指揮中心', 0, '中樞神經是指揮中心。'], ['分布到全身，傳送感覺與運動訊息', 1, '這是周圍神經的工作。']] }
  ]}
 ]},
 { id: 'z2', name: '奇幻感官屋', sub: '後像錯覺、溫覺實驗和感覺疲勞', col: 'var(--c2)', colHex: '#ff5ad9', intro: ['眼睛、皮膚、鼻子、舌頭的感覺都有限制，也會疲勞', '親身體驗後像和溫覺實驗'], games: [
  { id: 'g4', name: '後像魔術秀', desc: '正片後像與負片後像', steps: [
    { t: 'info', title: '視覺暫留與後像', pts: ['眼內受器接受畫面刺激後，影像會暫存在腦中形成<em>後像</em>，稱為<em>視覺暫留</em>。', '<em>正片後像</em>：後像顏色和原物相同；和下一張畫面連起來，就像連續的動作，例如卡通。', '<em>負片後像</em>：盯著畫面太久造成<em>視覺疲勞</em>，會看到和原物顏色不同的影像。'], hl: ['all', 'pos', 'neg'], btn: '魔術秀開演' },
    { t: 'flip' },
    { t: 'swipe', qs: [
      { q: '一張張分開的圖，快速翻動時看起來會動，原因是？', s: '一張張分開的圖快速翻動時看起來會動，是因為{a}。', o: ['後像和下一張畫面連在一起（視覺暫留）', '圖片真的在動', '眼睛會自己補畫', '翻動時產生了反射作用'], why: '看過的畫面會在腦中停留一下（後像），和下一張畫面接起來，看起來就像在動。' },
      { q: '翻頁動畫中，後像的顏色和原圖相同，這叫做？', s: '翻頁動畫中，後像的顏色和原圖相同，這叫做{a}。', o: ['正片後像', '負片後像', '感覺疲勞', '反射作用'], why: '後像顏色和原物相同，稱為正片後像。' }
    ] },
    { t: 'after' },
    { t: 'challenge', qs: [
      { q: '剛剛看到和原本顏色不同的殘影，稱為什麼？主要原因是？', o: ['負片後像，因為視覺疲勞', '正片後像，因為視覺暫留', '負片後像，因為眼睛受傷', '反射作用，因為腦幹控制'], why: '盯著畫面太久造成視覺疲勞，看到與原物顏色不同的影像，稱為負片後像。' },
      { q: '下列哪一個是應用「視覺暫留」的例子？', o: ['卡通動畫和電影', '用放大鏡看螞蟻', '照鏡子', '戴太陽眼鏡'], why: '卡通和電影把一張張畫面連續播放，靠視覺暫留看起來像連續動作。' }
    ] }
  ]},
  { id: 'g5', name: '冷熱溫泉池', desc: '三盆水實驗與摸額頭量體溫', steps: [
    { t: 'info', title: '實驗 4-1-2 溫覺', pts: ['準備三盆水：<em>A 盆</em> 35～40℃、<em>B 盆</em>室溫 20～25℃、<em>C 盆</em> 10～15℃。', '左手放 A 盆、右手放 C 盆，3 分鐘後兩手同時放進 B 盆。', '接下來你可以自己動手做做看！'], btn: '下水試試' },
    { t: 'basin' },
    { t: 'challenge', qs: [
      { q: '從這個實驗可以知道，皮膚感覺到的溫度？', o: ['是相對的冷熱變化，不一定準確', '是準確的溫度數值', '只能感覺熱，不能感覺冷', '和原本手的溫度無關'], why: '皮膚的受器感覺的是相對變化，所以感覺器官有它的限制。' },
      { q: '想用手摸額頭判斷自己有沒有發燒超過 38℃，最好的做法是？', o: ['用體溫計測量，因為手的感覺不準確', '手越冰摸起來越準', '摸久一點就會準', '請別人用手摸就一定準'], why: '手原本的溫度會影響感覺，摸額頭只能感覺相對冷熱，要用體溫計才準確。' }
    ] }
  ]},
  { id: 'g6', name: '感覺迷宮', desc: '生活中的感覺疲勞', steps: [
    { t: 'info', title: '感覺疲勞', pts: ['同一種刺激<em>持續</em>一段時間後，感覺會<em>變弱</em>，就是感覺疲勞。', '眼睛、鼻子、舌頭、皮膚都會發生，例如游泳剛下水覺得冷，過一陣子就不覺得冷了。'], btn: '走進迷宮' },
    { t: 'chase', title: '感覺迷宮', qs: [
      { icon: '🌡️', q: '游泳剛下水覺得很冷，過一陣子就不覺得冷了。原因是？', o: ['皮膚的溫度受器持續受到刺激，感覺變弱', '水溫突然變高了', '皮膚的受器消失了', '大腦停止工作'], why: '持續相同的刺激，感覺會變弱，這是感覺疲勞。' },
      { icon: '👃', q: '走進有異味的房間，待久了就不覺得臭。這是哪一種感覺疲勞？', o: ['嗅覺', '味覺', '視覺', '聽覺'], why: '鼻腔的嗅覺受器持續受氣味刺激，感覺變弱。' },
      { icon: '👅', q: '先吃很甜的糖果，再吃芭樂，芭樂吃起來會？', o: ['比較不甜', '比較甜', '和平常一樣甜', '變成鹹的'], why: '舌頭的味覺受器剛受過強烈甜味刺激，對甜味的感覺變弱。' },
      { icon: '⌚', q: '戴上手錶一段時間後，幾乎感覺不到它在手上。這是哪裡的受器疲勞？', o: ['皮膚中感受接觸和壓力的受器', '眼睛的視覺受器', '耳朵的聽覺受器', '舌頭的味覺受器'], why: '皮膚中有感受溫度、接觸及壓力的受器，持續受刺激後感覺變弱。' },
      { icon: '👁️', q: '盯著手機很久，移開視線看白牆時，看到顏色不同的殘影。這是？', o: ['視覺疲勞造成的負片後像', '正片後像', '反射作用', '聽覺疲勞'], why: '視覺疲勞會看到與原物顏色不同的影像，稱為負片後像。' }
    ] }
  ]}
 ]},
 { id: 'z3', name: '訊號雲霄飛車', sub: '訊號賽跑、判斷反射或意識、派中樞、拼路徑', col: 'var(--c3)', colHex: '#ffd23f', intro: ['先讓訊號賽跑：反射不經大腦，所以比較快', '每個事件三步：判斷反射或意識、派中樞、拼路徑'], games: [
  { id: 'g12', name: '訊號賽跑場', desc: '比一比：誰的訊號先到終點？', steps: [
    { t: 'info', title: '反應時間', hl: [0, 1, 2, 3], pts: ['從受器接受刺激，到動器做出反應，中間經過的時間叫做<em>反應時間</em>。', '<em>反射作用</em>：訊號到脊髓或腦幹就直接發出命令，不必等大腦判斷，所以反應時間<em>比較短</em>。', '<em>意識行為</em>：訊號要先傳到大腦，經過判斷再發出命令，所以反應時間<em>比較長</em>。', '<em>疲勞或分心</em>時，大腦判斷變慢，意識行為的反應時間會<em>變長</em>；多練習則能讓反應變快。'], btn: '進入賽跑場' },
    { t: 'race', rounds: [
      { title: '反射 vs 意識', a: { lab: '小蟲突然飛近眼睛，眨了一下眼', st: ['受器', '感覺神經元', '腦幹', '運動神經元', '動器'], wait: 150 }, b: { lab: '看到同學丟球過來，伸手接住', st: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], wait: 900 }, ans: 'a',
        why: ['眨眼是反射作用，不必等大腦判斷', '眨眼用到的肌肉比較少', '兩個都要經過大腦，只是運氣不同'], exp: '眨眼是反射作用，訊號到腦幹就直接發出命令；接球要先到大腦判斷球的方向，所以比較慢。' },
      { title: '同一個人，狀態不同', a: { lab: '精神很好時，接住丟來的球', st: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], wait: 900 }, b: { tag: '😴 熬夜', lab: '熬夜後很疲勞，接住丟來的球', st: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], wait: 2000, slow: '疲勞，判斷變慢…' }, ans: 'a',
        why: ['疲勞時大腦判斷變慢', '疲勞時眼睛的受器不見了', '疲勞時接球變成了反射作用'], exp: '接球是意識行為，要靠大腦判斷；疲勞時大腦處理變慢，反應時間就變長。' },
      { title: '專心 vs 分心', a: { tag: '📱 滑手機', lab: '邊滑手機，聽到同學叫名字才轉頭', st: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], wait: 2300, slow: '注意力在手機上…' }, b: { lab: '專心時，聽到同學叫名字就轉頭', st: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], wait: 900 }, ans: 'b',
        why: ['分心時大腦沒有馬上處理這個訊息', '分心時耳朵完全聽不到聲音', '分心時轉頭變成反射作用'], exp: '聽到名字再轉頭是意識行為；分心時大腦忙著處理別的事，判斷變慢，反應時間變長。' },
      { title: '反射也會被分心影響嗎？', a: { lab: '專心時，輕敲膝蓋下方', st: ['受器', '感覺神經元', '脊髓', '運動神經元', '動器'], wait: 150 }, b: { tag: '📱 滑手機', lab: '邊滑手機時，輕敲膝蓋下方', st: ['受器', '感覺神經元', '脊髓', '運動神經元', '動器'], wait: 150 }, ans: 'tie',
        why: ['膝跳是反射作用，由脊髓直接下命令', '滑手機會讓腿變得更有力', '敲膝蓋的力量每次都不一樣'], exp: '膝跳是反射作用，訊號到脊髓就直接發出命令，不用等大腦判斷，所以專不專心，速度都差不多。' },
      { title: '練習有用嗎？', a: { lab: '第一次打桌球，回擊來球', st: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], wait: 1400, slow: '還不熟，想比較久…' }, b: { tag: '🏓 練習一個月', lab: '練習一個月後，回擊來球', st: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], wait: 500 }, ans: 'b',
        why: ['練習後大腦判斷、下命令更熟練', '練習後回擊變成了反射作用', '練習後眼睛的受器變多了'], exp: '練習讓大腦判斷更快，所以反應變快；但回擊仍然要經過大腦，還是意識行為。' }
    ] }
  ]},
  { id: 'g7', name: '新手軌道', desc: '哼歌、縮手、膝跳', steps: [
    { t: 'info', title: '神經傳導途徑', pts: ['<em>感覺神經元</em>：把受器接收的訊息傳到中樞神經。', '<em>運動神經元</em>：把中樞神經的命令傳到動器。', '<em>意識行為</em>：由大腦控制，例如聽旋律哼歌。', '<em>反射作用</em>：不經大腦意識控制，直接由脊髓或腦幹發出命令，反應時間較短，可以應付緊急狀況、減少大腦負擔。', '每個任務三步：① 判斷反射還是意識 ② 派中樞 ③ 拼出訊號路徑。'], hl: ['s', 'm', 'c', 'r', null], btn: '坐上雲霄飛車' },
    ...eventSteps({ evt: '聽到喜歡的旋律，跟著哼起歌來', type: '意識行為', center: '大腦', path: ['受器', '感覺神經元', '大腦', '運動神經元', '動器'], whyType: '跟著旋律哼歌需要大腦控制，是意識行為。', whyCenter: '意識行為由大腦發出命令。', whyPath: '耳內受器 → 感覺神經元 → 大腦 → 運動神經元 → 口部及喉部肌肉（課本圖 4-8）。' }),
    ...eventSteps({ evt: '手指不小心碰到熱茶壺，立刻把手縮回', type: '反射作用', center: '脊髓', path: ['受器', '感覺神經元', '脊髓', '運動神經元', '動器'], whyType: '不經思考立即縮手，是反射作用。', whyCenter: '肢體的反射中樞是脊髓。', whyPath: '皮膚受器 → 感覺神經元 → 脊髓 → 運動神經元 → 手部肌肉，不經過大腦，所以很快。' }),
    ...eventSteps({ evt: '輕敲膝蓋下方的韌帶，小腿自己往前踢', type: '反射作用', center: '脊髓', path: ['受器', '感覺神經元', '脊髓', '運動神經元', '動器'], whyType: '膝跳反射不需要思考，是反射作用。', whyCenter: '膝跳是肢體反射，由脊髓發出命令。', whyPath: '受器 → 感覺神經元 → 脊髓 → 運動神經元 → 腿部肌肉。' })
  ]},
  { id: 'g8', name: '進階軌道', desc: '眨眼、流口水、打桌球', steps: [
    ...eventSteps({ evt: '有小蟲突然飛近眼睛，不自覺眨了一下眼', type: '反射作用', center: '腦幹', path: ['受器', '感覺神經元', '腦幹', '運動神經元', '動器'], whyType: '異物接近而不經意眨眼，是反射作用。', whyCenter: '眨眼的反射中樞在腦幹，不是脊髓。', whyPath: '眼睛受器 → 感覺神經元 → 腦幹 → 運動神經元 → 眼皮肌肉。' }),
    ...eventSteps({ evt: '嘗到美食，嘴裡不自覺分泌唾液', type: '反射作用', center: '腦幹', path: ['受器', '感覺神經元', '腦幹', '運動神經元', '動器'], whyType: '不自覺分泌唾液是反射作用。', whyCenter: '唾液分泌的反射中樞在腦幹。', whyPath: '舌頭味覺受器 → 感覺神經元 → 腦幹 → 運動神經元 → 唾腺（腺體也是動器）。' }),
    ...eventSteps({ evt: '打桌球時，眼睛盯著球，揮拍把球打回去', type: '意識行為', center: '大腦', path: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], whyType: '要判斷球的方向再揮拍，是意識行為。', whyCenter: '由大腦判斷並發出命令。', whyPath: '眼內受器 → 感覺神經元 → 大腦 → 脊髓 → 運動神經元 → 手部肌肉。大腦的命令要經過脊髓才傳到手（課本圖 4-9）。', hint: '手的動作，大腦的命令要先往下傳到哪裡？' })
  ]},
  { id: 'g9', name: '極速軌道', desc: '燙到之後、聽槍聲起跑', steps: [
    ...eventSteps({ evt: '手碰到熱茶壺，立刻把手縮回', type: '反射作用', center: '脊髓', path: ['受器', '感覺神經元', '脊髓', '運動神經元', '動器'], whyType: '不經思考就立刻縮手，是反射作用。', whyCenter: '肢體的反射作用由脊髓發出命令。', whyPath: '反射作用由脊髓直接發出命令：受器 → 感覺神經元 → 脊髓 → 運動神經元 → 手部肌肉。' }),
    { t: 'mc', evt: '手碰到熱茶壺：縮手，也感覺到痛，接著去沖冷水', q: '縮手和感覺到痛，哪一個先發生？', o: ['先縮手，之後才感覺到痛', '先感覺到痛，才把手縮回', '兩個一定同時發生'], why: '縮手是反射作用，不經大腦所以比較快；痛的感覺要傳到大腦才產生。' },
    ...eventSteps({ evt: '感覺到痛，去摸燙到的地方、沖冷水', type: '意識行為', center: '大腦', pathQ: '訊息從手先到脊髓，再上傳到大腦；大腦的命令再往下傳。拼出 7 格路徑：', path: ['受器', '感覺神經元', '脊髓', '大腦', '脊髓', '運動神經元', '動器'], whyType: '感覺到痛、決定去沖冷水，都經過大腦，是意識行為。', whyCenter: '決定去沖冷水的命令由大腦發出。', whyPath: '受器 → 感覺神經元 → 脊髓 → 大腦 → 脊髓 → 運動神經元 → 肌肉（課本圖 4-10 B）。脊髓可以重複使用！', hint: '手的訊息要先經過脊髓才上到大腦。' }),
    ...eventSteps({ evt: '賽跑時聽到起跑槍聲，立刻起跑', type: '意識行為', center: '大腦', path: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], whyType: '聽到槍聲、判斷後決定起跑，需要大腦，是意識行為。', whyCenter: '起跑的命令由大腦發出。', whyPath: '耳內受器 → 感覺神經元 → 大腦 → 脊髓 → 運動神經元 → 腿部肌肉。' }),
    { t: 'sort', q: '賽跑過程中，這件事主要由腦的哪一部分負責？', bins: ['大腦', '小腦', '腦幹'], items: [['聽到槍聲、決定起跑', 0, '判斷和決定由大腦負責。'], ['奔跑時維持身體平衡、協調腿部動作', 1, '小腦協調肌肉活動、維持平衡。'], ['跑步時調節心跳和呼吸', 2, '腦幹控制心搏、呼吸。'], ['記得比賽要跑幾圈', 0, '記憶由大腦負責。']] }
  ]}
 ]},
 { id: 'z4', name: '自由落體塔', sub: '期末魔王關：中樞戰機', col: 'var(--c4)', colHex: '#ff8a3d', intro: ['開中樞戰機，當身體的指揮官', '把每件事派給正確的中樞，打贏最後一關'], games: [
  { id: 'g10', name: '中樞戰機', desc: '開戰鬥機，打爆負責的中樞', steps: [
    { t: 'info', title: '指揮官守則', pts: ['肢體的反射（縮手、膝跳）→ <em>脊髓</em>', '眨眼、唾液分泌、瞳孔收縮等反射，還有心跳、呼吸 → <em>腦幹</em>', '維持平衡、協調動作 → <em>小腦</em>', '需要思考、判斷、記憶的意識行為 → <em>大腦</em>', '每件事有時間限制，越後面越快！'], hl: ['脊髓', '腦幹', '小腦', '大腦', 'all'], btn: '投幣開始' },
    { t: 'shoot', n: 10, pool: [
      ['手碰到燙的鍋子，立刻縮手', '脊髓', '肢體反射的中樞在脊髓。'], ['敲膝蓋下方，小腿踢出', '脊髓', '膝跳反射的中樞在脊髓。'], ['光腳踩到尖石頭，腳立刻抬起', '脊髓', '這是肢體的反射作用。'],
      ['沙子吹向眼睛，立刻眨眼', '腦幹', '眨眼反射的中樞在腦幹。'], ['吃到酸梅，嘴裡不自覺分泌唾液', '腦幹', '唾液分泌反射的中樞在腦幹。'], ['走到大太陽下，瞳孔變小', '腦幹', '瞳孔收縮反射的中樞在腦幹。'], ['睡覺時也持續呼吸', '腦幹', '腦幹是生命中樞，控制呼吸。'], ['運動後心跳加快', '腦幹', '腦幹控制心搏。'],
      ['走平衡木不掉下來', '小腦', '小腦維持身體平衡。'], ['騎腳踏車保持平衡', '小腦', '小腦協調肌肉、維持平衡。'],
      ['背英文單字', '大腦', '記憶由大腦負責。'], ['看到紅燈，決定停下來', '大腦', '需要判斷，是大腦控制的意識行為。'], ['聽到起跑槍聲，決定起跑', '大腦', '聽到並判斷後起跑，是意識行為。'], ['看到直尺掉下來，用手指夾住', '大腦', '接尺需要看見並判斷，是意識行為。'], ['跟著音樂哼歌', '大腦', '哼歌是大腦控制的意識行為。'], ['想起昨天晚餐吃什麼', '大腦', '回想記憶由大腦負責。']
    ] }
  ]}
 ]}
];
const ALL = ZONES.flatMap(z => z.games.map(g => Object.assign(g, { zone: z })));

/* ---------- 解鎖 ---------- */
const zoneDone = z => z.games.every(g => P.done[g.id]);
let leaveFns = [];
function leave() { leaveFns.forEach(f => { try { f(); } catch (e) {} }); leaveFns = []; }

/* ---------- 地圖、小訊、神經幣、商店（改版） ---------- */
const AV_COLORS = [['青光', '#3ee8ff'], ['桃紅', '#ff5ad9'], ['閃黃', '#ffd23f'], ['螢綠', '#b6ff5c'], ['橘焰', '#ff8a3d'], ['星紫', '#a98bff']];
const SHOP = [
  { id: 'hat_party', cat: 'look', slot: 'hat', name: '派對帽', price: 30 },
  { id: 'hat_crown', cat: 'look', slot: 'hat', name: '霓虹王冠', price: 80 },
  { id: 'gl_sun', cat: 'look', slot: 'glasses', name: '酷炫墨鏡', price: 40 },
  { id: 'gl_round', cat: 'look', slot: 'glasses', name: '博士圓框眼鏡', price: 40 },
  { id: 'wing', cat: 'look', slot: 'wings', name: '霓虹翅膀', price: 100 },
  { id: 'tr_star', cat: 'look', slot: 'trail', name: '星星光尾', price: 60 },
  { id: 'tr_rainbow', cat: 'look', slot: 'trail', name: '彩虹光尾', price: 90 },
  { id: 'fx_firework', cat: 'look', slot: 'fx', name: '地圖煙火', price: 120 },
  { id: 'bd_myelin', cat: 'gear', slot: 'board', name: '髓鞘滑板', price: 70, note: '在地圖上移動更快' },
  { id: 'bd_rocket', cat: 'gear', slot: 'board', name: '火箭鞋', price: 110, note: '在地圖上移動超快' },
  { id: 'sk_hint', cat: 'skill', skill: 'hint', name: '重點卡', price: 15, note: '答題時打開這關的重點提示' },
  { id: 'sk_cut', cat: 'skill', skill: 'cut', name: '刪去法', price: 20, note: '選擇題先刪掉一個錯的選項' },
  { id: 'sk_time', cat: 'skill', skill: 'time', name: '時間延長', price: 20, note: '限時關卡每件事多 2 秒' }
];

/* 小訊：霓虹小機器人（img/bot-*.png，四種表情）＋商店配件疊在上面 */
const botSrc = mood => `img/bot-${['happy', 'sad', 'nervous'].includes(mood) ? mood : 'normal'}.png`;
// 座標系 320×320（圖片原尺寸），外框留空間給帽子與翅膀
function avatarLayers(av) {
  const c = av.color || '#3ee8ff';
  // 選的顏色＝小訊身後的光環
  let back = `<radialGradient id="aura${c.slice(1)}" r=".5"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset=".6" stop-color="${c}" stop-opacity=".18"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><ellipse cx="160" cy="170" rx="150" ry="165" fill="url(#aura${c.slice(1)})"/>`, front = '';
  if (av.trail === 'tr_star') back += `<g fill="#ffd23f">${[[48, 236, 1], [26, 206, .6], [8, 176, .35]].map(([x, y, o]) => `<text x="${x}" y="${y}" font-size="40" opacity="${o}" text-anchor="middle">★</text>`).join('')}</g>`;
  if (av.trail === 'tr_rainbow') back += ['#ff5a5a', '#ffd23f', '#b6ff5c', '#3ee8ff', '#a98bff'].map((col, i) => `<circle cx="${72 - i * 18}" cy="${250 - i * 7}" r="${15 - i * 2}" fill="${col}" opacity="${1 - i * .15}"/>`).join('');
  if (av.wings) back += `<g fill="${c}" fill-opacity=".45" stroke="${c}" stroke-width="5" style="filter:drop-shadow(0 0 8px ${c})"><path d="M122,196 C84,140 24,150 22,190 C20,226 70,238 118,228Z"/><path d="M62,180 C80,186 100,196 116,208" fill="none" stroke="#fff" stroke-opacity=".7"/><path d="M210,196 C248,140 308,150 310,190 C312,226 262,238 214,228Z"/><path d="M270,180 C252,186 232,196 216,208" fill="none" stroke="#fff" stroke-opacity=".7"/></g>`;
  if (av.glasses === 'gl_sun') front += `<g fill="#0b0a22" stroke="#3ee8ff" stroke-width="2"><rect x="104" y="104" width="50" height="36" rx="10"/><rect x="164" y="104" width="50" height="36" rx="10"/><rect x="152" y="114" width="14" height="6" stroke="none"/></g>`;
  if (av.glasses === 'gl_round') front += `<g fill="none" stroke="#ffd23f" stroke-width="6"><circle cx="130" cy="123" r="26"/><circle cx="188" cy="123" r="26"/><path d="M156,121 h6"/></g>`;
  if (av.hat === 'hat_party') front += `<path d="M126,64 L158,-12 L190,64Z" fill="#ff5ad9" stroke="#fff" stroke-width="4"/><path d="M140,32 L176,32" stroke="#ffd23f" stroke-width="6"/><circle cx="158" cy="-14" r="11" fill="#ffd23f"/>`;
  if (av.hat === 'hat_crown') front += `<path d="M112,64 L112,18 L136,40 L160,4 L184,40 L208,18 L208,64Z" fill="#ffd23f" stroke="#fff" stroke-width="4" stroke-linejoin="round" style="filter:drop-shadow(0 0 10px #ffd23f)"/><circle cx="160" cy="46" r="7" fill="#ff5ad9"/>`;
  if (av.board === 'bd_myelin') front += `<rect x="80" y="304" width="160" height="18" rx="9" fill="#ffffff" stroke="${c}" stroke-width="5"/><circle cx="110" cy="330" r="9" fill="#fff"/><circle cx="210" cy="330" r="9" fill="#fff"/>`;
  if (av.board === 'bd_rocket') front += `<path d="M112,300 l-14,32 h28Z M200,300 l-14,32 h28Z" fill="#ff8a3d"/><path d="M112,330 l-7,20 l14,0Z M200,330 l-7,20 l14,0Z" fill="#ffd23f"/>`;
  return { back, front };
}
function avatarSVG(av, size) {
  const { back, front } = avatarLayers(av);
  return `<svg viewBox="-30 -30 380 380" width="${size}" height="${size}" aria-hidden="true">${back}<image href="${botSrc(av.mood)}" x="0" y="0" width="320" height="320"/>${front}</svg>`;
}

/* 地圖幾何 */
// 地圖底圖 img/map-bg.jpg 是 1024×4154，換算成寬 400 時高 1623
const MAPW = 400, MAPH = 1623, STEP = 110, TOP = 240, BOT = MAPH - TOP - STEP * 10;
const nodeXY = k => [Math.round(200 + 120 * Math.sin(k * 1.05 + .5)), MAPH - BOT - k * STEP];
const ENTRY = [200, MAPH - 50], CASTLE = [200, 120], CASTLE_ART = [200, 80];
function catmull(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d;
}
const ROUTE = [ENTRY, ...ALL.map((g, k) => nodeXY(k)), CASTLE];
function segPath(a, b) { // 第 a 點到第 b 點（ROUTE 索引）
  const pts = ROUTE; let d = '';
  const i = a, p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[b], p3 = pts[b + 1] || p2;
  d = `M${p1[0]},${p1[1]} C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  return d;
}

const gameOpen = k => P.all || k === 0 || !!P.done[ALL[k - 1].id];
const curIndex = () => { let k = 0; while (k < ALL.length && P.done[ALL[k].id]) k++; return k; }; // ALL.length = 全破，站在城堡前

function sceneArt() {
  const C = ['#3ee8ff', '#ff5ad9', '#ffd23f', '#ff8a3d'];
  const n = k => nodeXY(k);
  let r = 11; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  let s = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#160a3d"/><stop offset=".3" stop-color="#2a0f4a"/><stop offset=".55" stop-color="#2b1430"/><stop offset=".8" stop-color="#0f1d45"/><stop offset="1" stop-color="#06213a"/></linearGradient>
    <radialGradient id="glowC" r=".5"><stop offset="0" stop-color="#3ee8ff" stop-opacity=".35"/><stop offset="1" stop-color="#3ee8ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowP" r=".5"><stop offset="0" stop-color="#ff5ad9" stop-opacity=".32"/><stop offset="1" stop-color="#ff5ad9" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowY" r=".5"><stop offset="0" stop-color="#ffd23f" stop-opacity=".28"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowO" r=".5"><stop offset="0" stop-color="#ff8a3d" stop-opacity=".3"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>
    <radialGradient id="moon" cx=".4" cy=".4" r=".6"><stop offset="0" stop-color="#fffbe6"/><stop offset=".7" stop-color="#ffe7a8"/><stop offset="1" stop-color="#f5c96a"/></radialGradient>
    <linearGradient id="hillA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1d6e"/><stop offset=".55" stop-color="#1a1250" stop-opacity=".8"/><stop offset="1" stop-color="#120c38" stop-opacity="0"/></linearGradient>
    <linearGradient id="hillB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1552"/><stop offset=".55" stop-color="#140f3c" stop-opacity=".85"/><stop offset="1" stop-color="#0b0a22" stop-opacity="0"/></linearGradient>
    ${C.map((c, i) => `<radialGradient id="nd${i}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="${c}"/><stop offset="1" stop-color="${['#0b6f86', '#8a1d74', '#9a7400', '#a4420a'][i]}"/></radialGradient>`).join('')}
    <radialGradient id="ndL" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#8f8cb8"/><stop offset="1" stop-color="#2c2a52"/></radialGradient>
  </defs>
  <image href="img/map-bg.jpg" x="0" y="0" width="${MAPW}" height="${MAPH}" preserveAspectRatio="none"/>`;
  // ---- 區域招牌（燈泡看板）----
  ZONES.forEach((z, i) => {
    const [px, y] = n(i * 3); const w = z.name.length * 24 + 40, c = C[i];
    const sx = px < 200 ? MAPW - w / 2 - 8 : w / 2 + 8;
    let bulbs = ''; const per = 2 * (w + 44); for (let t = 0; t < per; t += 16) { let bx, by; if (t < w) { bx = -w / 2 + t; by = -22; } else if (t < w + 44) { bx = w / 2; by = -22 + (t - w); } else if (t < 2 * w + 44) { bx = w / 2 - (t - w - 44); by = 22; } else { bx = -w / 2; by = 22 - (t - 2 * w - 44); } bulbs += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="2.6" fill="${(t / 16) % 2 ? '#fff' : c}"/>`; }
    s += `<g transform="translate(${sx},${y})"><rect x="${-w / 2 + 14}" y="20" width="5" height="34" fill="#4a4870"/><rect x="${w / 2 - 19}" y="20" width="5" height="34" fill="#4a4870"/><rect x="${-w / 2}" y="-22" width="${w}" height="44" rx="10" fill="#0b0a22" stroke="${c}" stroke-width="3" style="filter:drop-shadow(0 0 10px ${c})"/><g class="bulbs">${bulbs}</g><text y="1" text-anchor="middle" dominant-baseline="central" font-size="21" font-weight="900" fill="#fff" style="filter:drop-shadow(0 0 4px ${c})">${z.name}</text></g>`;
  });
  // ---- 結業城堡標示（城堡本身在底圖上）----
  s += `<g transform="translate(318,${CASTLE_ART[1] + 82})"><rect x="-58" y="-16" width="116" height="32" rx="16" fill="#0b0a22" fill-opacity=".85" stroke="#ffd23f" stroke-width="2"/><text text-anchor="middle" dominant-baseline="central" font-size="18" font-weight="900" fill="#ffd23f">結業城堡</text></g>`;
  return s;
}

function fireworks() {
  if (!P.av.fx) return '';
  let s = ''; const cs = ['#ff5ad9', '#3ee8ff', '#ffd23f', '#b6ff5c'];
  [[110, 70], [300, 60], [200, 30]].forEach(([x, y], i) => { s += `<g class="fw" style="animation-delay:${i * .7}s" transform="translate(${x},${y})">`; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; s += `<line x1="0" y1="0" x2="${Math.cos(a) * 26}" y2="${Math.sin(a) * 26}" stroke="${cs[(i + k) % 4]}" stroke-width="3" stroke-linecap="round"/>`; } s += '</g>'; });
  return s;
}

/* 關卡按鈕：霓虹燈圈＋星星膠囊（GEAR 只用在舊說明圖已移除） */
const GEAR = (() => { let p = ''; const n = 16; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = i % 2 ? 37.5 : 41; p += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1); } return p + 'Z'; })();
const STAR10 = (() => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.6 : 10.5; p += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1); } return p + 'Z'; })();
function mapSVG() {
  const d = catmull(ROUTE);
  let nodes = '';
  ALL.forEach((g, k) => {
    const [x, y] = nodeXY(k), open = gameOpen(k), done = P.done[g.id], st = P.stars[g.id] || 0;
    const col = g.zone.colHex, zi = ZONES.indexOf(g.zone), dark = ['#0b6f86', '#8a1d74', '#9a7400', '#a4420a'][zi];
    const w = g.name.length * 17 + 26, ly = done ? 78 : 60;
    nodes += `<g class="node${open ? '' : ' lockd'}${!done && open ? ' now' : ''}" data-k="${k}" transform="translate(${x},${y}) scale(.84)" role="button" tabindex="0" aria-label="第 ${k + 1} 關 ${g.name}${open ? '' : '（未解鎖）'}">
      <circle class="ring" r="50" fill="${col}" fill-opacity=".16" stroke="${col}" stroke-width="2" stroke-opacity=".5" opacity="0"/>
      <circle r="38" fill="#0b0a22" fill-opacity=".92"/>
      <circle r="38" fill="none" stroke="${open ? col : '#5a5880'}" stroke-width="5" style="${open ? `filter:drop-shadow(0 0 ${done ? 6 : 12}px ${col})` : ''}"/>
      <circle r="30" fill="none" stroke="${open ? col : '#5a5880'}" stroke-width="1.5" opacity=".5"/>
      ${open ? `<text y="1" text-anchor="middle" dominant-baseline="central" font-size="32" font-weight="900" fill="${col}" style="filter:drop-shadow(0 0 6px ${col})">${k + 1}</text>` : '<g transform="translate(0,-1) scale(1.15)"><rect x="-10" y="-3" width="20" height="15" rx="4" fill="#bdbbe0"/><path d="M-6,-3 v-5 a6,6 0 0 1 12,0 v5" stroke="#bdbbe0" stroke-width="3.4" fill="none"/><circle cy="4.5" r="2.3" fill="#0b0a22"/></g>'}
      ${done ? `<g transform="translate(0,40)"><rect x="-42" y="-13" width="84" height="26" rx="13" fill="#0b0a22" stroke="${col}" stroke-width="2"/>${[0, 1, 2].map(i => `<path d="${STAR10}" transform="translate(${(i - 1) * 24},0)" fill="${i < st ? '#ffd23f' : '#3a3870'}" style="${i < st ? 'filter:drop-shadow(0 0 4px #ffd23f)' : ''}"/>`).join('')}</g>` : ''}
      <g transform="translate(0,${ly})"><rect x="${-w / 2}" y="-14" width="${w}" height="28" rx="14" fill="#0b0a22" fill-opacity=".9" stroke="${open ? col : '#4a4870'}" stroke-width="1.5"/><text text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="700" fill="${open ? '#f1f0ff' : '#8a88ac'}">${g.name}</text></g>
    </g>`;
  });
  const done = ALL.every(g => P.done[g.id]);
  return `<svg class="mapsvg" viewBox="0 0 ${MAPW} ${MAPH}" role="img" aria-label="神經遊樂園闖關地圖">
    ${sceneArt()}
    <path d="${d}" fill="none" stroke="#3ee8ff" stroke-width="40" stroke-linecap="round" opacity=".12"/>
    <path d="${d}" fill="none" stroke="#0b0a22" stroke-width="30" stroke-linecap="round" opacity=".85"/>
    <path d="${d}" fill="none" stroke="#2a2660" stroke-width="24" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#3a3580" stroke-width="24" stroke-dasharray="1 13" stroke-linecap="butt"/>
    <path d="${d}" fill="none" stroke="#ff5ad9" stroke-width="5" stroke-linecap="round" style="filter:drop-shadow(0 0 6px #ff5ad9)"/>
    <path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 22" stroke-linecap="round" class="flow"/>
    ${nodes}
    <g class="node castle${done ? ' now' : ' lockd'}" data-k="castle" transform="translate(${CASTLE_ART[0]},${CASTLE_ART[1]})" role="button" tabindex="0" aria-label="結業城堡"><rect x="-110" y="-75" width="220" height="130" fill="transparent"/></g>
    ${fireworks()}
    <g class="avatar" transform="translate(0,0)"></g>
  </svg>`;
}

function hub(moveFrom) {
  leave(); document.documentElement.style.setProperty('--z', 'var(--c1)');
  app.innerHTML = '';
  if (!P.av.color) return welcome();
  const top = el('header', 'hud2');
  top.innerHTML = `<button class="me" aria-label="我的小訊">${avatarSVG(P.av, 44)}</button><h1>神經遊樂園</h1><span class="coin"><i class="cn"></i><b>${P.coins}</b></span><button class="shopbtn">商店</button>`;
  app.appendChild(top);
  top.querySelector('.shopbtn').onclick = () => shop();
  const help = el('button', 'helpbtn', '?'); help.setAttribute('aria-label', '怎麼玩'); help.onclick = howto; top.querySelector('.shopbtn').after(help);
  if (CLOUD) {
    const rk = el('button', 'shopbtn', '排行榜'); rk.onclick = () => CLOUD.showBoard({ title: '神經遊樂園排行榜', note: '比比看誰的星星最多！', unit: '★' });
    top.querySelector('.shopbtn').before(rk);
    top.appendChild(CLOUD.badge([KEY]));
  }
  top.querySelector('.me').onclick = () => shop('look');
  let taps = 0; top.querySelector('h1').addEventListener('click', () => { if (++taps >= 5) { P.all = !P.all; save(); hub(); } });
  const wrap = el('main', 'mapwrap', mapSVG()); app.appendChild(wrap);
  if (P.all) wrap.appendChild(el('p', 'foot', '老師模式：所有關卡已開放（連點標題 5 次關閉）'));
  const svg = wrap.querySelector('svg');
  if (RM) svg.querySelectorAll('.flow').forEach(n => n.classList.remove('flow'));
  const av = svg.querySelector('.avatar');
  const k = curIndex();
  const place = ([x, y]) => av.setAttribute('transform', `translate(${x - 42},${y - 122})`);
  av.innerHTML = avatarSVG(P.av, 84).replace('<svg ', '<svg x="0" y="0" ');
  const target = ROUTE[k + 1]; // ROUTE[0] 是入口
  svg.querySelectorAll('.node').forEach(n => {
    const go = () => { const kk = n.dataset.k; if (kk === 'castle') { ALL.every(g => P.done[g.id]) ? cert() : toast2('完成全部 11 關，城堡就會開門！'); } else sheet(+kk); };
    n.addEventListener('click', go); n.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  const scrollTo = y => { const r = svg.getBoundingClientRect(); const yy = window.scrollY + r.top + y / MAPH * r.height - innerHeight * .55; window.scrollTo({ top: Math.max(0, yy), behavior: 'auto' }); };
  if (moveFrom != null && moveFrom + 1 < k + 1 && !RM) {
    const from = ROUTE[moveFrom + 1]; place(from); scrollTo(from[1]);
    walk(svg, av, moveFrom + 1, k + 1, place, scrollTo);
  } else {
    place(target);
    const focus = () => { const n = svg.querySelector(k < ALL.length ? `.node[data-k="${k}"]` : '.node.castle'); if (n && n.isConnected) n.scrollIntoView({ block: 'center' }); };
    requestAnimationFrame(focus); setTimeout(focus, 120);
  }
}

function walk(svg, av, a, b, place, scrollTo) {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', segPath(a, b)); p.setAttribute('fill', 'none'); svg.insertBefore(p, av);
  const L = p.getTotalLength(); const dur = P.av.board === 'bd_rocket' ? 600 : P.av.board === 'bd_myelin' ? 900 : 1500;
  const trail = P.av.trail; let t0 = null, last = 0;
  const cs = trail === 'tr_rainbow' ? ['#ff5a5a', '#ffd23f', '#b6ff5c', '#3ee8ff', '#a98bff'] : ['#ffd23f'];
  const step = ts => {
    if (!av.isConnected) return;
    if (t0 == null) t0 = ts; const u = Math.min(1, (ts - t0) / dur); const e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    const pt = p.getPointAtLength(L * e); place([pt.x, pt.y]);
    if (trail && ts - last > 40) {
      last = ts; const c = document.createElementNS('http://www.w3.org/2000/svg', trail === 'tr_star' ? 'text' : 'circle');
      if (trail === 'tr_star') { c.setAttribute('x', pt.x); c.setAttribute('y', pt.y - 30); c.setAttribute('font-size', '16'); c.setAttribute('fill', '#ffd23f'); c.textContent = '★'; }
      else { c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y - 36); c.setAttribute('r', '6'); c.setAttribute('fill', cs[Math.floor(ts / 40) % cs.length]); }
      c.setAttribute('class', 'trail'); svg.insertBefore(c, av); setTimeout(() => c.remove(), 700);
    }
    if (u > .1 && u < .95 && Math.floor(u * 10) % 3 === 0) scrollTo(pt.y);
    if (u < 1) requestAnimationFrame(step); else { p.remove(); scrollTo(pt.y); }
  };
  requestAnimationFrame(step);
}

function toast2(msg) {
  const t = el('div', 'toast2', msg); document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 1800); setTimeout(() => t.remove(), 2300);
}

function overlay(inner, onClose) {
  const o = el('div', 'veil'); const s = el('div', 'sheet'); s.appendChild(inner); o.appendChild(s);
  const close = () => { if (!o.isConnected) return; o.remove(); onClose && onClose(); };
  o.addEventListener('click', e => { if (e.target === o) close(); });
  document.body.appendChild(o);
  leaveFns.push(close); return close;
}

function sheet(k) {
  const g = ALL[k], open = gameOpen(k), done = P.done[g.id], st = P.stars[g.id] || 0;
  const c = el('div', '');
  c.style.setProperty('--z', g.zone.col);
  c.className = 'lvl';
  c.innerHTML = `<span class="tag">第 ${k + 1} 關｜${g.zone.name}</span><h2 class="sh">${g.name}</h2><p class="ld">${g.desc}</p><div class="bigstars">${[0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}" style="--d:${i * .12}s">★</i>`).join('')}</div>${open ? `<p class="lhint">${st === 3 ? '已經拿到滿星了！' : done ? `再挑戰一次，拿到 ${st + 1} 顆星吧！` : '愛心留越多，星星越多'}</p>` : `<p class="lhint" style="color:var(--bad)">先完成第 ${k} 關「${ALL[k - 1].name}」才能進來喔！</p>`}`;
  const x = el('button', 'lx', '✕'); x.setAttribute('aria-label', '關閉'); c.appendChild(x);
  if (open) { const b = el('button', 'next lgo', done ? '再玩一次' : '開始'); c.appendChild(b); b.onclick = () => { close(); enter(g); }; }
  else { const b = el('button', 'next ghost lgo', '知道了'); c.appendChild(b); b.onclick = () => close(); }
  const close = overlay(c); x.onclick = close;
}

function enter(g) {
  const z = g.zone;
  if (!P.seen[z.id]) {
    P.seen[z.id] = 1; save();
    const c = el('div', ''); c.style.setProperty('--z', z.col);
    c.innerHTML = `<span class="tag">新區域</span><h2 class="sh">歡迎來到${z.name}</h2><p>${z.sub}</p><ul>${z.intro.map(t => `<li>${t}</li>`).join('')}</ul>`;
    const b = el('button', 'next', '出發！'); c.appendChild(b);
    const close = overlay(c); b.onclick = () => { close(); play(g); };
  } else play(g);
}

function welcome() {
  const w = el('main', 'wrap stage lvl-stage'); app.appendChild(w);
  const c = el('div', 'card res');
  c.innerHTML = `<h2 style="font-size:32px;font-weight:900;color:var(--c1)">歡迎來到神經遊樂園！</h2><p>我是「小訊」，在神經裡幫忙送訊號的小機器人。<br>先幫我挑一個光環顏色，我們一起闖關吧！</p>`;
  const pv = el('div', 'pv', avatarSVG({ color: AV_COLORS[0][1] }, 180)); c.appendChild(pv);
  const cs = el('div', 'swatches'); let pick = AV_COLORS[0][1];
  AV_COLORS.forEach(([n, col], i) => { const b = el('button', 'sw' + (i ? '' : ' on'), `<i style="background:${col}"></i>${n}`); b.onclick = () => { pick = col; cs.querySelectorAll('.sw').forEach(x => x.classList.remove('on')); b.classList.add('on'); pv.innerHTML = avatarSVG({ color: col }, 180); }; cs.appendChild(b); });
  c.appendChild(cs);
  const go = el('button', 'next', '進入樂園'); go.style.margin = '18px auto 0'; go.onclick = () => { P.av.color = pick; save(); hub(); howto(); };
  c.appendChild(go); w.appendChild(c);
}

function shop(tab) {
  leave(); document.documentElement.style.setProperty('--z', 'var(--c3)');
  app.innerHTML = ''; window.scrollTo(0, 0);
  const bar = el('div', 'bar'); const back = el('button', 'back', '← 地圖'); back.onclick = () => hub();
  const coin = el('span', 'coin', `<i class="cn"></i><b>${P.coins}</b>`);
  bar.append(back, el('h3', '', '小訊商店'), coin);
  const w = el('main', 'wrap stage'); app.append(bar, w);
  let cur = tab || 'look', busy = false;
  // 買東西：跳出「購買成功」、神經幣跳動，0.9 秒內不能連按
  const bought = (it, msg) => {
    busy = true; const y = window.scrollY; draw(); window.scrollTo(0, y);
    coin.classList.remove('bump'); void coin.offsetWidth; coin.classList.add('bump');
    const pop = el('div', 'buypop', `<div class="bp-ic">✓</div><b>購買成功！</b><p>${msg}</p><span class="bp-cost"><i class="cn"></i>−${it.price}</span>`);
    document.body.appendChild(pop);
    setTimeout(() => { busy = false; }, 900);
    setTimeout(() => pop.classList.add('out'), 1500); setTimeout(() => pop.remove(), 1900);
  };
  const draw = () => {
    coin.innerHTML = `<i class="cn"></i><b>${P.coins}</b>`;
    w.innerHTML = '';
    const top = el('div', 'card shoptop');
    top.innerHTML = `<div class="pv">${avatarSVG(P.av, 150)}</div><div><b>我的小訊</b><p class="note" style="margin:4px 0 8px">換光環顏色：</p></div>`;
    const cs = el('div', 'swatches sm');
    AV_COLORS.forEach(([n, col]) => { const b = el('button', 'sw' + (P.av.color === col ? ' on' : ''), `<i style="background:${col}"></i>${n}`); b.onclick = () => { P.av.color = col; save(); draw(); }; cs.appendChild(b); });
    top.lastElementChild.appendChild(cs);
    const inv = el('p', 'note', `技能存量：重點卡 ${P.inv.hint}、刪去法 ${P.inv.cut}、時間延長 ${P.inv.time}`);
    top.lastElementChild.appendChild(inv);
    w.appendChild(top);
    const tabs = el('div', 'tabs');
    [['look', '裝飾'], ['gear', '裝備'], ['skill', '技能']].forEach(([id, n]) => { const b = el('button', 'tabb' + (cur === id ? ' on' : ''), n); b.onclick = () => { cur = id; draw(); }; tabs.appendChild(b); });
    w.appendChild(tabs);
    if (cur === 'skill') w.appendChild(el('p', 'note', '卡關的時候，用技能幫自己一把！'));
    const grid = el('div', 'shopgrid');
    SHOP.filter(it => it.cat === cur).forEach(it => {
      const own = !!P.own[it.id], worn = it.slot && (P.av[it.slot] === it.id || (it.slot === 'fx' && P.av.fx === it.id));
      const card = el('div', 'item' + (worn ? ' on' : ''));
      const pv = it.cat === 'skill' ? `<div class="skicon">${{ hint: '提', cut: '刪', time: '時' }[it.skill]}</div>` : it.slot === 'fx' ? `<div class="pv"><svg viewBox="-40 -40 80 80" width="80" height="80">${[0,1,2,3,4,5,6,7,8,9].map(k => `<line x2="${Math.cos(k * .628) * 30}" y2="${Math.sin(k * .628) * 30}" stroke="${['#ff5ad9', '#3ee8ff', '#ffd23f', '#b6ff5c'][k % 4]}" stroke-width="4" stroke-linecap="round"/>`).join('')}</svg></div>` : `<div class="pv">${avatarSVG(Object.assign({}, P.av, { [it.slot]: it.slot === 'wings' ? 1 : it.id }), 100)}</div>`;
      card.innerHTML = `${pv}<b>${it.name}</b>${it.note ? `<small>${it.note}</small>` : ''}`;
      const b = el('button', 'buy');
      if (it.cat === 'skill') { b.innerHTML = `<i class="cn"></i>${it.price}　買 1 個`; b.disabled = P.coins < it.price; b.onclick = () => { if (busy) return; P.coins -= it.price; P.inv[it.skill]++; save(); bought(it, `${it.name} +1（現在有 ${P.inv[it.skill]} 個）`); }; }
      else if (!own) { b.innerHTML = `<i class="cn"></i>${it.price}`; b.disabled = P.coins < it.price; b.onclick = () => { if (busy) return; P.coins -= it.price; P.own[it.id] = 1; P.av[it.slot] = it.slot === 'wings' ? 1 : it.id; save(); bought(it, `買到「${it.name}」了，已經幫小訊穿上！`); }; }
      else { b.textContent = worn ? '卸下' : '穿戴'; b.onclick = () => { P.av[it.slot] = worn ? null : (it.slot === 'wings' ? 1 : it.id); save(); draw(); }; }
      card.appendChild(b); grid.appendChild(card);
    });
    w.appendChild(grid);
    w.appendChild(el('p', 'note', '答對題目、拿到新星星，都能賺神經幣！'));
  };
  draw();
}

/* 技能列：放在題目卡片裡 */
function skillbar(c, g, opts) {
  const bar = el('div', 'skills');
  const add = (key, label, fn) => {
    if (!P.inv[key]) return;
    const b = el('button', 'skb', `${label} ×${P.inv[key]}`);
    b.onclick = () => { if (!P.inv[key]) return; P.inv[key]--; save(); b.textContent = `${label} ×${P.inv[key]}`; if (!P.inv[key]) b.disabled = true; opts.used && opts.used(); fn(b); };
    bar.appendChild(b);
  };
  add('hint', '重點卡', () => {
    const info = g.steps.find(s => s.t === 'info') || g.zone.games.flatMap(x => x.steps).find(s => s.t === 'info');
    const d = el('div', ''); d.innerHTML = `<span class="tag">重點卡</span><h2 class="sh">${info.title}</h2><ul>${info.pts.map(p => `<li>${p}</li>`).join('')}</ul>`;
    const x = el('button', 'next', '知道了'); d.appendChild(x);
    const was = PAUSED; if (!was) setPaused(true); // 看重點卡時倒數先停住
    const close = overlay(d, () => { if (!was) setPaused(false); }); x.onclick = close;
  });
  if (opts.cut) add('cut', '刪去法', b => { if (!opts.cut()) { P.inv.cut++; save(); } b.disabled = true; });
  if (opts.time) add('time', '時間 +10 秒', b => { opts.time(); toast2('這題多了 10 秒！'); });
  if (bar.children.length) c.appendChild(bar);
}



/* ---------- 重點卡的圖解 ---------- */
const STACKFIG = ['g1', 'g7'];
const dimIf = (h, keys) => h !== undefined && h !== null && !keys.includes(h) ? ' dim' : '';
const flow = (arr, hi, dim) => `<div class="flowc${dim ? ' dim' : ''}">${arr.map((t, i) => `${i ? '<span class="fa">➜</span>' : ''}<span class="fc${hi && hi.includes(i) ? ' hi' : ''}">${t}</span>`).join('')}</div>`;
function labeledFig(fig, list, hi) {
  const F = FIGS[fig]; let l = '';
  for (const [id, name] of list) { if (hi && !hi.includes(id)) continue; const [x, y, lx, ly] = F.hs[id]; const w = name.length * 19 + 22; l += `<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="#4dffa6" stroke-width="2" stroke-dasharray="4 4"/><circle cx="${x}" cy="${y}" r="6" fill="#4dffa6"/><g class="lbl" transform="translate(${lx},${ly})"><rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="17"/><text>${name}</text></g>`; }
  return `<svg viewBox="${F.vb}" role="img">${F.art}${l}</svg>`;
}
const stick = a => { const r = a * Math.PI / 180; return `<svg viewBox="0 0 60 70" width="54"><rect width="60" height="70" rx="6" fill="#fff"/><g stroke="#222" stroke-width="4" stroke-linecap="round" fill="none"><circle cx="30" cy="16" r="7"/><line x1="30" y1="23" x2="30" y2="44"/><line x1="30" y1="44" x2="${30 + Math.sin(r) * 16}" y2="${44 + Math.cos(r) * 16}"/><line x1="30" y1="44" x2="${30 - Math.sin(r) * 16}" y2="${44 + Math.cos(r) * 16}"/></g></svg>`; };
const INFOFIG = {
  g1: h => flow(['刺激', '受器', '神經系統', '動器', '反應'], h === undefined ? [1, 3] : h) + `<div class="twoc"><div class="${h && !h.includes(1) ? 'dim' : ''}"><b>受器</b>眼、耳、鼻、舌、皮膚</div><div class="${h && !h.includes(3) ? 'dim' : ''}"><b>動器</b>肌肉（動作）<br>腺體（分泌）</div></div>`,
  g2: h => labeledFig('neuron', [['body', '細胞本體'], ['nuc', '細胞核'], ['fib', '神經纖維']], h),
  g3: h => labeledFig('brain', [['cer', '大腦'], ['cbl', '小腦'], ['stem', '腦幹'], ['sc', '脊髓']], h),
  g4: h => `<div class="twoc"><div class="${dimIf(h, ['pos', 'all'])}"><b>正片後像</b><span class="strip">${[30, 0, -30].map(stick).join('')}</span>快速翻動，看起來像在動</div><div class="${dimIf(h, ['neg', 'all'])}"><b>負片後像</b><span class="strip"><i class="dotc" style="background:#e8132b"></i>➜<i class="dotc" style="background:#7fe8e0"></i></span>盯久了，看到不同顏色</div></div>`,
  g5: () => '<div class="basins"><div class="basin a">A<small>35～40℃</small></div><div class="basin b">B<small>20～25℃</small></div><div class="basin c">C<small>10～15℃</small></div></div><p class="note" style="text-align:center">左手泡 A、右手泡 C，3 分鐘後一起放進 B</p>',
  g6: () => `<div class="twoc"><div><b>剛下水</b>好冷！</div><div><b>過一陣子</b>不覺得冷了</div></div><p class="note" style="text-align:center">同樣的刺激一直持續，感覺就變弱</p>`,
  g7: h => { const hi = h === 's' ? [1] : h === 'm' ? [3] : h === 'c' || h === 'r' ? [2] : h === undefined ? [2] : [];
    return `<p class="fl${h === 'r' ? ' dim' : ''}">意識行為（經過大腦）</p>${flow(['受器', '感覺神經元', '大腦', '運動神經元', '動器'], h === 'r' ? [] : hi, h === 'r')}<p class="fl${h === 'c' ? ' dim' : ''}">反射作用（不經大腦）</p>${flow(['受器', '感覺神經元', '脊髓或腦幹', '運動神經元', '動器'], h === 'c' ? [] : hi, h === 'c')}`; },
  g10: h => `<div class="fourc">${[['脊髓', '縮手、膝跳'], ['腦幹', '眨眼、心跳、呼吸'], ['小腦', '平衡、協調'], ['大腦', '思考、判斷、記憶']].map(([a, b]) => `<div class="${dimIf(h, [a, 'all'])}${h === a ? ' on' : ''}"><b>${a}</b>${b}</div>`).join('')}</div>`,
  g12: h => { const on = k => h === 0 || h === k || (h === 3 && k === 2); const lane = (y, names, k, col) => { const n = names.length, dx = 280 / (n - 1); return `<g opacity="${on(k) ? 1 : .25}"><line x1="20" x2="300" y1="${y}" y2="${y}" stroke="${col}" stroke-width="4" stroke-dasharray="2 6" stroke-linecap="round"/>${names.map((t, i) => { const x = 20 + i * dx, big = t === '大腦' || t === '脊髓' && n === 3; return `<circle cx="${x}" cy="${y}" r="${big ? 15 : 10}" fill="#0b0a22" stroke="${col}" stroke-width="3"/><text x="${x}" y="${y + 32}" fill="#fff" font-size="13" font-weight="700" text-anchor="middle">${t}</text>`; }).join('')}</g>`; }; return `<svg viewBox="0 0 320 180" role="img" aria-label="反射作用和意識行為的訊號路徑比較"><text x="20" y="18" fill="#3ee8ff" font-size="13" font-weight="900" opacity="${on(1) ? 1 : .3}">反射作用：路徑短，不必等大腦</text>${lane(42, ['受器', '脊髓', '動器'], 1, '#3ee8ff')}<text x="20" y="104" fill="#ff8a3d" font-size="13" font-weight="900" opacity="${on(2) ? 1 : .3}">意識行為：要繞到大腦判斷</text>${lane(128, ['受器', '脊髓', '大腦', '脊髓', '動器'], 2, '#ff8a3d')}${h === 3 ? '<text x="300" y="106" font-size="18" text-anchor="end">😴📱</text>' : ''}</svg>`; },
};
INFOFIG.g8 = INFOFIG.g9 = INFOFIG.g7;

/* ---------- 怎麼玩 ---------- */
function howto() {
  const node = (c, n, lock, star) => `<g transform="translate(${n})"><circle r="25" fill="#0b0a22"/><circle r="25" fill="none" stroke="${lock ? '#5a5880' : c}" stroke-width="4" style="${lock ? '' : `filter:drop-shadow(0 0 6px ${c})`}"/>${lock ? '<rect x="-9" y="-4" width="18" height="13" rx="3" fill="#d6d4f0"/><path d="M-5,-4 v-4 a5,5 0 0 1 10,0 v4" stroke="#d6d4f0" stroke-width="3" fill="none"/>' : `<text text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="900" fill="#fff" stroke="#0b0a22" stroke-width="4" paint-order="stroke">${star}</text>`}</g>`;
  const pages = [
    `<h2 class="sh">在地圖上闖關</h2><svg viewBox="0 0 320 140" role="img" aria-label="地圖關卡示意"><path d="M40,90 C100,20 200,110 280,40" stroke="#ff5ad9" stroke-width="6" fill="none"/>${node('#3ee8ff', '40,90', 0, 1)}${node('#3ee8ff', '160,66', 0, 2)}${node('#3ee8ff', '280,40', 1)}<g transform="translate(40,122) scale(.8)"><rect x="-42" y="-13" width="84" height="26" rx="13" fill="#0b0a22" stroke="#3ee8ff" stroke-width="2"/>${[-24, 0, 24].map(x => `<path d="${STAR10}" transform="translate(${x},0)" fill="#ffd23f"/>`).join('')}</g>${avatarSVG(P.av, 56).replace('<svg ', '<svg x="132" y="-8" ')}</svg><p>點發光的關卡開始玩。過關後，下一關才會打開，小訊也會跑過去。</p>`,
    `<h2 class="sh">守住愛心、拿星星</h2><p class="big2"><span style="color:#ff4d6d">♥♥♥</span>　<span style="color:#ffd23f">★★★</span>　<i class="cn" style="width:30px;height:30px"></i></p><p>每關有 3 顆愛心，答錯會少一顆。愛心留越多，星星越多！答對題目還能賺神經幣。</p>`,
    `<h2 class="sh">到商店打扮小訊</h2><div class="pv">${avatarSVG(Object.assign({}, P.av, { hat: 'hat_crown', wings: 1 }), 140)}</div><p>神經幣可以買帽子、翅膀、滑板，還有「重點卡、刪去法、時間延長」三種技能。</p>`,
    `<h2 class="sh">答錯沒關係</h2><p>答錯會看到說明，看懂了下次就會答對。</p><p>右上角的 <b>?</b> 可以再看一次這個說明。</p>`
  ];
  const d = el('div', 'howto'); d.style.setProperty('--z', 'var(--c1)'); const close = overlay(d); pager(d, pages, '開始闖關！', () => close());
}

/* ---------- 遊戲流程 ---------- */
function play(g, retry) {
  leave(); document.documentElement.style.setProperty('--z', g.zone.col);
  app.innerHTML = '';
  const bar = el('div', 'bar'); const back = el('button', 'back', '← 地圖');
  back.onclick = () => hub();
  const hb = el('div', 'hearts');
  const me = el('div', 'barme');
  const pz = el('button', 'pausebtn', '<span class="pzbars"><i></i><i></i></span>暫停'); pz.setAttribute('aria-label', '暫停');
  bar.append(back, el('h3', '', g.name), me, hb, pz, el('div', 'prog', '<i></i>'));
  const pauseMenu = () => {
    if (PAUSED || dead) return; setPaused(true);
    const ov = el('div', 'pauseov'); const box = el('div', 'pausebox', `<div class="pzicon"><span class="pzbars"><i></i><i></i></span></div><h2>暫停中</h2><p>${g.name}</p>`);
    const go = el('button', 'next', '▶ 繼續玩'), re = el('button', 'next ghost', '↻ 從頭重玩這關'), home = el('button', 'next ghost', '← 回到地圖');
    const close = () => { ov.remove(); setPaused(false); };
    go.onclick = close; re.onclick = () => { close(); play(g); }; home.onclick = () => { close(); hub(); };
    box.append(go, re, home); ov.appendChild(box); document.body.appendChild(ov); leaveFns.push(() => { if (ov.isConnected) close(); });
  };
  pz.onclick = pauseMenu;
  curPause = () => { if (pz.isConnected) pauseMenu(); };
  const w = el('main', 'wrap stage lvl-stage'); app.append(bar, w);
  const steps = g.steps; let got = 0, tot = 0, earn = 0, hearts = 3, dead = false; const miss = [];
  // 重來時跳過一開始的重點卡，直接從第一個遊戲開始
  let i = retry ? Math.max(0, steps.findIndex(x => x.t !== 'info')) : 0;
  const wasDone = !!P.done[g.id], k = ALL.indexOf(g);
  const drawHearts = lost => { hb.innerHTML = [0, 1, 2].map(n => `<i class="${n < hearts ? 'on' : ''}${lost && n === hearts ? ' pop' : ''}">♥</i>`).join(''); };
  drawHearts();
  let moodT = 0;
  const base = () => hearts === 1 ? 'nervous' : '';
  const mood = (m, ms) => { clearTimeout(moodT); me.innerHTML = avatarSVG(Object.assign({}, P.av, { mood: m || base() }), 60); me.classList.remove('hop', 'droop'); void me.offsetWidth; if (m === 'happy') me.classList.add('hop'); if (m === 'sad') me.classList.add('droop'); if (ms) moodT = setTimeout(() => mood(base()), ms); };
  mood();
  const fail = why => {
    dead = true; leave(); bar.querySelector('.prog i').style.width = '0%'; pz.remove(); curPause = null;
    w.innerHTML = '';
    const c = el('div', 'card res fail', `<div class="failme">${avatarSVG(Object.assign({}, P.av, { mood: 'sad' }), 140)}<span class="fh">💔</span><span class="fcheer">加油！</span></div><h2 style="font-size:28px;font-weight:900;margin:6px 0">愛心用完了！</h2><p>沒關係，再挑戰一次就好。</p>${why ? `<div class="miss"><b>剛剛答錯的觀念：</b><p>${why}</p></div>` : ''}`);
    const r = el('div', 'row rbtns');
    const home = el('button', 'next ghost', '回到地圖'); home.onclick = () => hub();
    const again = el('button', 'next', '從第一個遊戲重來'); again.onclick = () => play(g, true);
    r.append(home, again); c.appendChild(r); w.appendChild(c); window.scrollTo(0, 0);
  };
  const ctx = {
    game: g,
    score: (ok, why, pos) => {
      if (dead) return; tot++; if (ok) { got++; earn += wasDone ? 1 : 2; } else miss.push(why);
      const p = pos || FX.at();
      if (ok) { FX.burst(p.x, p.y, { star: true, n: 10, size: 18, dist: 80 }); FX.float(p.x, p.y - 16, `+${wasDone ? 1 : 2} 神經幣`); mood('happy', 1500); }
      else { FX.jolt(w.querySelector('.card')); mood('sad', 1800); }
    },
    heal: () => { if (dead || hearts >= 3) return false; hearts++; drawHearts(); const h = hb.children[hearts - 1]; if (h) { h.classList.add('pop'); const r = h.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { cols: ['#ff4d6d', '#ff9db0'], n: 10, size: 7, dist: 40 }); } mood('happy', 1500); return true; },
    miss: why => {
      if (dead) return; hearts--; drawHearts(true);
      const h = hb.children[hearts]; if (h) { const r = h.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { cols: ['#ff4d6d', '#ff9db0'], n: 10, size: 7, dist: 40, up: -10 }); }
      FX.jolt(hb); mood('sad', 1800);
      if (hearts <= 0) setTimeout(() => { if (!dead) fail(why); }, 700);
    },
    quick: left => {
      if (dead || left <= 10000) return; earn += 1;
      const p = FX.at(); setTimeout(() => FX.float(p.x, p.y - 52, '⚡ 快答 +1', 'qk'), 250);
    },
    done: () => { if (dead) return; leave(); i++; i < steps.length ? show() : result(); },
    onLeave: f => leaveFns.push(f)
  };
  const show = () => {
    w.innerHTML = ''; bar.querySelector('.prog i').style.width = (i / steps.length * 100) + '%';
    R[steps[i].t](w, steps[i], ctx); window.scrollTo(0, 0);
  };
  const result = () => {
    pz.remove(); curPause = null;
    bar.querySelector('.prog i').style.width = '100%';
    const st = Math.max(1, hearts); // 剩幾顆愛心就拿幾顆星
    const old = P.stars[g.id] || 0, bonus = Math.max(0, st - old) * 10;
    P.done[g.id] = true; P.stars[g.id] = Math.max(old, st); P.coins = (P.coins || 0) + earn + bonus; save();
    if (CLOUD) CLOUD.submitScore(totalStars(), 0);
    const unlocked = !wasDone && k < ALL.length - 1 ? `第 ${k + 2} 關「${ALL[k + 1].name}」` : !wasDone ? '結業城堡' : '';
    w.innerHTML = '';
    const cheer = st === 3 ? '完美過關！' : st === 2 ? '漂亮過關！' : '過關！';
    const c = el('div', 'card res win', `<div class="clr"><span>${cheer}</span></div><div class="restop"><div class="resme">${avatarSVG(Object.assign({}, P.av, { mood: 'happy' }), 112)}</div><div class="stars">${[0, 1, 2].map(n => `<i class="${n < st ? 'on' : ''}" style="--d:${(.35 + n * .35).toFixed(2)}s">${n < st ? '★' : '☆'}</i>`).join('')}</div></div><h2 class="rname">${g.name}</h2><div class="rchips"><div class="rchip"><small>剩下愛心</small><b class="rh">${'♥'.repeat(hearts)}<s>${'♥'.repeat(3 - hearts)}</s></b></div><div class="rchip"><small>一次就答對</small><b>${got}<em>/${tot}</em></b></div><div class="rchip coin"><small>神經幣</small><b>+<span class="cnt">0</span></b></div></div>${unlocked ? `<div class="unlock">🔓 解鎖 ${unlocked}</div>` : ''}`);
    const cnt = c.querySelector('.cnt'), gainAll = earn + bonus, t0 = performance.now();
    const tick = t => { const f = Math.min(1, (t - t0 - 900) / 700); cnt.textContent = Math.max(0, Math.round(gainAll * f)); if (f < 1 && c.isConnected) requestAnimationFrame(tick); };
    if (RM) cnt.textContent = gainAll; else requestAnimationFrame(tick);
    const uniq = [...new Set(miss)];
    if (uniq.length) {
      c.insertAdjacentHTML('beforeend', `<div class="miss"><b>要再複習的觀念：</b><ul>${uniq.slice(0, 2).map(m => `<li>${m}</li>`).join('')}</ul></div>`);
      if (uniq.length > 2) {
        const all = el('button', 'next ghost', `看全部 ${uniq.length} 個觀念`); all.style.margin = '4px 0 0';
        all.onclick = () => {
          const pages = []; for (let i = 0; i < uniq.length; i += 4) pages.push(`<ul>${uniq.slice(i, i + 4).map(m => `<li>${m}</li>`).join('')}</ul>`);
          const d = el('div', ''); d.innerHTML = '<span class="tag">要再複習的觀念</span>'; const close = overlay(d); pager(d, pages, '知道了', () => close());
        };
        c.querySelector('.miss').appendChild(all);
      }
    }
    const r = el('div', 'row rbtns');
    const again = el('button', 'next ghost', '再玩一次'); again.onclick = () => play(g);
    const home = el('button', 'next', '回到地圖'); home.onclick = () => hub(wasDone ? null : k);
    r.append(again, home); c.appendChild(r); w.appendChild(c);
    me.innerHTML = avatarSVG(Object.assign({}, P.av, { mood: 'happy' }), 60);
    setTimeout(() => { if (c.isConnected) FX.confetti(); }, 300);
  };
  show();
}

/* ---------- 全破：結算畫面 → 證書 ---------- */
const escH = t => String(t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function rankOf(total, max) {
  // 依總星數給稱號（遊戲風）
  if (total >= max) return { tier: 'legend', medal: '👑', name: '神經總指揮官', sub: '傳說級・全部三星' };
  if (total >= max * .8) return { tier: 'gold', medal: '🥇', name: '訊號特攻隊長', sub: '金牌' };
  if (total >= max * .6) return { tier: 'silver', medal: '🥈', name: '神經元探險家', sub: '銀牌' };
  return { tier: 'bronze', medal: '🥉', name: '樂園見習生', sub: '銅牌' };
}
function cert() {
  leave(); document.documentElement.style.setProperty('--z', 'var(--c3)');
  app.innerHTML = '';
  const bar = el('div', 'bar'); const back = el('button', 'back', '← 地圖'); back.onclick = () => hub();
  bar.append(back, el('h3', '', '全破結算')); const w = el('main', 'wrap stage'); app.append(bar, w);
  const max = ALL.length * 3, total = ALL.reduce((a, g) => a + (P.stars[g.id] || 0), 0), rk = rankOf(total, max);
  const c = el('div', 'card endcard');
  c.innerHTML = `<div class="endtop"><div class="endme">${avatarSVG(Object.assign({}, P.av, { mood: 'happy' }), 124)}</div><div><p class="endk">STAGE CLEAR</p><h2 class="endh">神經遊樂園 全破！</h2></div></div>
    <div class="endgrid">${ALL.map((g, k) => { const st = P.stars[g.id] || 0; return `<div class="eb" style="--d:${(.15 + k * .12).toFixed(2)}s;--zc:${g.zone.colHex}"><b>${k + 1}</b><span>${g.name}</span><i>${'★'.repeat(st)}<u>${'★'.repeat(3 - st)}</u></i></div>`; }).join('')}</div>
    <div class="endstats"><div><small>總星星</small><b class="cnt">0</b><em>/ ${max}</em></div><div><small>神經幣</small><b>${P.coins || 0}</b></div><div class="rk ${rk.tier}"><small>獲得稱號</small><b>${rk.medal} ${rk.name}</b></div></div>`;
  const r = el('div', 'row'); r.style.justifyContent = 'center';
  const home = el('button', 'next ghost', '回到地圖'); home.onclick = () => hub();
  const get = el('button', 'next', '🏅 領取證書'); get.onclick = () => form();
  r.append(home, get); c.appendChild(r); w.appendChild(c);
  // 星星數字往上跳
  const cnt = c.querySelector('.cnt'); let n = 0; const t0 = performance.now(), dur = RM ? 1 : 1400 + ALL.length * 60;
  const tick = now => { if (!cnt.isConnected) return; n = Math.min(total, Math.round(total * Math.min(1, (now - t0) / dur))); cnt.textContent = n; if (n < total) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  setTimeout(() => { if (c.isConnected) FX.confetti(); }, 500);

  const form = () => {
    const f = el('div', 'card', `<p class="q">在證書上寫上你的名字：</p><input class="field" id="cls" placeholder="班級，例如 701" autocomplete="off"><input class="field" id="num" placeholder="座號" inputmode="numeric" autocomplete="off"><input class="field" id="nm" placeholder="姓名" autocomplete="off">`);
    const go = el('button', 'next', '產生證書'); f.appendChild(go); w.innerHTML = ''; w.appendChild(f);
    try { const s = JSON.parse(localStorage.getItem(KEY + '.who') || '{}'); ['cls', 'num', 'nm'].forEach(k => { if (s[k]) f.querySelector('#' + k).value = s[k]; }); } catch (e) {}
    const cw = CLOUD && CLOUD.who();
    if (cw) { if (!f.querySelector('#cls').value) f.querySelector('#cls').value = cw.cls; if (!f.querySelector('#num').value) f.querySelector('#num').value = cw.seat; }
    go.onclick = () => {
      const v = k => f.querySelector('#' + k).value.trim();
      const who = { cls: v('cls'), num: v('num'), nm: v('nm') };
      if (!who.nm) { feedback(f, false, '請輸入姓名', ''); return; }
      try { localStorage.setItem(KEY + '.who', JSON.stringify(who)); } catch (e) {}
      card(who);
    };
  };
  const card = who => {
    const d = new Date(); const ds = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const zs = ZONES.map(z => { const got = z.games.reduce((a, g) => a + (P.stars[g.id] || 0), 0); return `<div class="zm" style="--zc:${z.colHex}"><b>${z.name}</b><span>★ ${got} / ${z.games.length * 3}</span></div>`; }).join('');
    const c2 = el('div', 'cert2 ' + rk.tier);
    c2.innerHTML = `<div class="c2in"><p class="c2k">🏆 成就解鎖</p>
      <div class="c2me">${avatarSVG(Object.assign({}, P.av, { mood: 'happy' }), 140)}</div>
      <p class="c2rank">${rk.medal} ${rk.name}</p><p class="c2sub">${rk.sub}稱號</p>
      <p class="c2to">頒給　<b>${escH(who.cls)}${who.cls ? ' 班' : ''} ${escH(who.num)}${who.num ? ' 號' : ''}　${escH(who.nm)}</b></p>
      <p class="c2msg">闖過神經遊樂園全部 ${ALL.length} 關，收集了 <b>★ ${total}</b> 顆星星！</p>
      <div class="c2zones">${zs}</div>
      <div class="c2foot"><span>${ds}</span><span>神經遊樂園 園長　小訊</span></div></div>`;
    w.innerHTML = ''; w.appendChild(c2);
    const r2 = el('div', 'row c2btns'); r2.style.justifyContent = 'center';
    const h2 = el('button', 'next ghost', '回到地圖'); h2.onclick = () => hub();
    const pr = el('button', 'next', '🖼 存成圖片'); pr.onclick = () => certImage(who, rk, total, ds);
    r2.append(h2, pr); w.appendChild(r2);
    w.appendChild(el('p', 'note c2tip', '按「存成圖片」後，長按圖片（電腦按右鍵）就能儲存；也可以直接截圖。'));
    FX.confetti();
  };
}

/* 證書轉成圖片：預覽頁面和平板常常擋掉列印，所以直接在畫布上畫出證書 */
function certImage(who, rk, total, ds) {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), F = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const tc = { legend: '#ffd23f', gold: '#ffd23f', silver: '#dfe6ff', bronze: '#ffb27a' }[rk.tier];
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.fillStyle = '#0b0a22'; g.fillRect(0, 0, W, H);
  const rb = g.createLinearGradient(0, 0, W, H); ['#3ee8ff', '#ff5ad9', '#ffd23f', '#b6ff5c'].forEach((c, i) => rb.addColorStop(i / 3, c));
  rr(30, 30, W - 60, H - 60, 56); g.fillStyle = rb; g.fill();
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a1f63'); bg.addColorStop(1, '#120e30');
  rr(44, 44, W - 88, H - 88, 46); g.fillStyle = bg; g.fill();
  const txt = (t, x, y, size, col, weight = 900, align = 'center') => { g.font = `${weight} ${size}px ${F}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  rr(W / 2 - 150, 100, 300, 70, 35); g.fillStyle = tc; g.fill(); txt('🏆 成就解鎖', W / 2, 136, 38, '#0b0a22');
  const done = () => {
    g.shadowColor = tc; g.shadowBlur = 30; txt(`${rk.medal} ${rk.name}`, W / 2, 520, 92, tc); g.shadowBlur = 0;
    txt(`${rk.sub}稱號`, W / 2, 610, 36, '#b4b2e0', 700);
    const who2 = `${who.cls ? who.cls + ' 班 ' : ''}${who.num ? who.num + ' 號　' : ''}${who.nm}`;
    txt('頒給', W / 2, 700, 38, '#ffffff', 700); txt(who2, W / 2, 775, 68, '#ffffff');
    g.strokeStyle = tc; g.setLineDash([10, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(200, 822); g.lineTo(W - 200, 822); g.stroke(); g.setLineDash([]);
    txt(`闖過神經遊樂園全部 ${ALL.length} 關，收集了 ★ ${total} 顆星星！`, W / 2, 890, 38, '#ffffff', 700);
    const bw = (W - 160 - 3 * 20) / 4;
    ZONES.forEach((z, i) => { const x = 80 + i * (bw + 20), got = z.games.reduce((a, gm) => a + (P.stars[gm.id] || 0), 0); rr(x, 960, bw, 130, 22); g.fillStyle = '#0b0a22'; g.fill(); g.strokeStyle = z.colHex; g.lineWidth = 3; g.stroke(); txt(z.name, x + bw / 2, 1005, 30, z.colHex); txt(`★ ${got} / ${z.games.length * 3}`, x + bw / 2, 1055, 34, '#ffffff', 700); });
    txt(ds, 90, 1180, 32, '#b4b2e0', 700, 'left'); txt('神經遊樂園 園長　小訊', W - 90, 1180, 32, '#b4b2e0', 700, 'right');
    let url = ''; try { url = cv.toDataURL('image/png'); } catch (e) {}
    const box = el('div', 'certimg');
    box.innerHTML = `<p class="q">長按圖片（電腦按右鍵）→「儲存影像」就能存起來：</p><img alt="證書圖片" src="${url}">`;
    // 在預覽頁（被嵌在別的網頁裡）下載會被擋，只在正式網站（GitHub Pages）顯示下載鈕
    let framed = true; try { framed = window.self !== window.top; } catch (e) {}
    if (!framed) {
      // 平板（iPad、Android）用系統分享面板，一鍵「儲存影像」到相簿；電腦直接下載
      const fname = `神經遊樂園證書_${who.cls}${who.num}_${who.nm}.png`;
      const a = el('a', 'next', '⬇ 儲存證書'); a.href = url; a.download = fname; box.appendChild(a);
      a.onclick = e => {
        if (!navigator.canShare) return; // 不支援分享就走一般下載
        e.preventDefault();
        cv.toBlob(b => {
          const file = new File([b], fname, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: '神經遊樂園證書' }).catch(() => {});
          else { const t = el('a'); t.href = url; t.download = fname; t.click(); }
        }, 'image/png');
      };
    }
    const close = overlay(box); const x = el('button', 'next ghost', '關閉'); x.onclick = () => close(); box.appendChild(x);
  };
  // 畫小訊
  // 小訊：先畫圖片（依顏色調色），再疊配件
  const av = Object.assign({}, P.av, { mood: 'happy' }), L = avatarLayers(av), X = W / 2 - 150, Y = 186, S = 300 / 380;
  const layer = (body, cb) => { if (!body) return cb(); const im = new Image(); im.onload = () => { g.drawImage(im, X, Y, 300, 300); cb(); }; im.onerror = cb; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 -30 380 380" width="300" height="300">${body}</svg>`); };
  const bot = new Image();
  bot.onload = () => { layer(L.back, () => { g.save(); g.drawImage(bot, X + 30 * S, Y + 30 * S, 320 * S, 320 * S); g.restore(); layer(L.front, done); }); };
  bot.onerror = done;
  bot.src = botSrc('happy');
}

/* ---------- 開場登入畫面 ---------- */
function enterPark() {
  if (!CLOUD || !CLOUD.who()) return hub();
  // 登入後用合併好的存檔；沒有雲端存檔且本機是別人的，就從頭開始
  CLOUD.start({ title: '登入神經遊樂園', board: true, local: localStorage.getItem(KEY) ? P : null, merge: mergeP }).then(r => {
    if (r.who) { P = Object.assign(P0(), r.data || {}); save(); if (totalStars()) CLOUD.submitScore(totalStars(), 0); }
    hub();
  }).catch(() => hub());
}
function titleScreen() {
  leave(); app.innerHTML = '';
  const t = el('main', 'title'); const pn = el('div', 'tpanel');
  pn.innerHTML = '<h1 class="tlogo">神經遊樂園</h1><p class="tsub">國中自然 4‧1 神經系統 闖關樂園</p>';
  t.appendChild(pn); app.appendChild(t);
  const w = CLOUD && CLOUD.who();
  const esc = x => String(x).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  if (w) {
    const b = el('div', 'tback', `<p>歡迎回來！</p><b>${esc(CLOUD.label())}</b>`);
    const go = el('button', 'tgo', '進入樂園'); go.onclick = () => { go.disabled = true; go.textContent = '載入中…'; enterPark(); };
    const sw = el('button', 'tskip', '不是我？換人登入'); sw.onclick = () => CLOUD.switchUser([KEY]);
    pn.append(b, go, sw); return;
  }
  const f = el('div', 'tform', `<label><span>班級</span><input id="t-cls" inputmode="numeric" maxlength="3" placeholder="例：701" autocomplete="off"></label>
<label><span>座號</span><input id="t-seat" inputmode="numeric" maxlength="2" placeholder="例：5" autocomplete="off"></label>
<label><span>姓氏</span><input id="t-sur" maxlength="2" placeholder="例：王" autocomplete="off"></label>`);
  const err = el('p', 'terr', '');
  const go = el('button', 'tgo', '登入，進入樂園');
  const note = el('p', 'tnote', '登入後，換平板也能接著玩。<br>排行榜只顯示「班級 - 姓氏同學」。');
  const sk = el('button', 'tskip', '先不登入，只存在這台平板'); sk.onclick = () => hub();
  pn.append(f, err, go, note, sk);
  const $ = id => f.querySelector(id);
  go.onclick = () => {
    const v = { cls: $('#t-cls').value.trim(), seat: $('#t-seat').value.trim(), surname: $('#t-sur').value.trim() };
    err.textContent = '';
    if (!/^[1-9]\d{2}$/.test(v.cls)) { err.textContent = '班級請輸入三位數字，例如 701'; return; }
    if (!(+v.seat >= 1 && +v.seat <= 60)) { err.textContent = '座號請輸入 1 到 60'; return; }
    if (!/^[\u4e00-\u9fff]{1,2}$/.test(v.surname)) { err.textContent = '姓氏請輸入一到兩個中文字'; return; }
    if (!CLOUD) return hub();
    go.disabled = true; go.textContent = '登入中…';
    CLOUD.login({ school: CLOUD.config.schools[0].id, cls: v.cls, seat: v.seat, surname: v.surname }).then(r => {
      if (r.ok) return enterPark();
      err.textContent = r.msg; go.disabled = false; go.textContent = '登入，進入樂園';
    });
  };
  pn.addEventListener('keydown', e => { if (e.key === 'Enter') go.click(); });
}
titleScreen();
})();
