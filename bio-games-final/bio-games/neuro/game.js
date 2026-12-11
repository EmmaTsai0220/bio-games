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
const totalStars = () => Object.keys(P.stars).reduce((a, k) => a + (P.stars[k] || 0), 0);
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
  const fig = INFOFIG[ctx.game.id] ? INFOFIG[ctx.game.id]() : '';
  const chunks = []; for (let i = 0; i < s.pts.length; i += 2) chunks.push(s.pts.slice(i, i + 2));
  const pages = chunks.map(ch => `<div class="ib">${fig ? `<div class="ifig">${fig}</div>` : ''}<ul>${ch.map(t => `<li>${t}</li>`).join('')}</ul></div>`);
  pager(c, pages, s.btn || '開始挑戰', ctx.done);
};

R.mc = (box, s, ctx) => {
  const c = el('div', 'card'); let first = true;
  if (s.evt) c.appendChild(evtHead(s.evt, s.stepNo));
  if (s.fig) c.appendChild(el('div', '', s.fig));
  c.appendChild(el('p', 'q', s.q));
  skillbar(c, ctx.game, { used: () => { first = false; }, cut: () => {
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
        b.classList.add('right'); opts.querySelectorAll('.opt').forEach(x => x.disabled = true);
        ctx.score(first, s.why || s.q);
        feedback(c, true, first ? '答對了！' : '這次對了！', s.why);
        nextBtn(c, '下一步', ctx.done);
      } else {
        first = false; b.classList.add('wrong'); b.disabled = true; shake(b);
        feedback(c, false, '再想想看', s.hint || '');
      }
    };
    opts.appendChild(b);
  });
  c.appendChild(opts); box.appendChild(c);
};

R.sort = (box, s, ctx) => {
  const c = el('div', 'card');
  c.appendChild(el('p', 'q', s.q));
  skillbar(c, ctx.game, { used: () => { first = false; } });
  const card = el('div', 'sortcard'); const bins = el('div', 'bins'); const cnt = el('div', 'count');
  c.append(card, bins, cnt); box.appendChild(c);
  const items = shuffle(s.items); let i = 0, first = true, lock = false;
  const show = () => { card.textContent = items[i][0]; cnt.textContent = `第 ${i + 1} / ${items.length} 張`; first = true; lock = false; c.querySelectorAll('.fb,.next').forEach(x => x.remove()); };
  s.bins.forEach((name, bi) => {
    const b = el('button', 'bin', name);
    b.onclick = () => {
      if (lock) return;
      const [t, ans, why] = items[i];
      if (bi === ans) {
        lock = true; ctx.score(first, `${t}：${s.bins[ans]}。${why || ''}`);
        feedback(c, true, `${s.bins[ans]}，答對了！`, why);
        nextBtn(c, i < items.length - 1 ? '下一張' : '完成', () => { i++; i < items.length ? show() : ctx.done(); });
      } else { first = false; shake(card); feedback(c, false, `不是${name}喔`, s.hint ? s.hint : '再看一次重點，想想它的功能。'); }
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
    } else { miss[id] = 1; shake(fig); feedback(side, false, `那裡不是「${item[1]}」`, s.hints && s.hints[id] ? s.hints[id] : '再對照一下重點。'); }
  }));
};

const TILES = ['受器', '感覺神經元', '大腦', '脊髓', '腦幹', '運動神經元', '動器'];
function evtHead(evt, stepNo) {
  const h = el('div', 'evt', `<small>任務事件</small><b>${evt}</b>`);
  if (stepNo) {
    const st = el('div', 'steps3');
    ['① 反射還是意識', '② 派中樞', '③ 拼路徑'].forEach((t, i) => st.appendChild(el('span', i + 1 < stepNo ? 'ok' : i + 1 === stepNo ? 'on' : '', t)));
    h.appendChild(st);
  }
  return h;
}
R.path = (box, s, ctx) => {
  const c = el('div', 'card');
  if (s.evt) c.appendChild(evtHead(s.evt, s.stepNo || 0));
  c.appendChild(el('p', 'q', s.q || '依序點選，把訊號的路徑接起來：'));
  skillbar(c, ctx.game, { used: () => { first = false; } });
  const slots = el('div', 'slots'); const tiles = el('div', 'tiles');
  c.append(slots, tiles); box.appendChild(c);
  const cur = []; let first = true, done = false;
  const draw = (err = -1) => {
    slots.innerHTML = '<span class="arr">刺激 ➜</span>';
    s.ans.forEach((_, i) => {
      if (i) slots.appendChild(el('span', 'arr', '➜'));
      const b = el('button', 'slot' + (cur[i] ? ' f' : '') + (i === err ? ' err' : ''), cur[i] || '');
      b.onclick = () => { if (done || !cur[i]) return; cur.splice(i); draw(); };
      slots.appendChild(b);
    });
    slots.appendChild(el('span', 'arr', '➜ 反應'));
  };
  TILES.forEach(t => {
    const b = el('button', 'tile', t);
    b.onclick = async () => {
      if (done || cur.length >= s.ans.length) return;
      cur.push(t); draw();
      if (cur.length === s.ans.length) {
        const bad = cur.findIndex((x, i) => x !== s.ans[i]);
        if (bad < 0) {
          done = true; ctx.score(first, `${s.evt || ''}：${s.ans.join('→')}`);
          const sl = [...slots.querySelectorAll('.slot')];
          for (const n of sl) { n.classList.add('lit'); await wait(RM ? 0 : 220); }
          feedback(c, true, '訊號送達！', s.why); nextBtn(c, '下一步', ctx.done);
        } else {
          first = false; draw(bad);
          feedback(c, false, `第 ${bad + 1} 格不對`, (s.hint || '') + ' 點一下格子可以從那裡重排。');
        }
      }
    };
    tiles.appendChild(b);
  });
  draw();
};

/* 事件：三步驟 */
const CENTERS = ['脊髓', '腦幹', '大腦'];
function eventSteps(e) {
  return [
    { t: 'mc', evt: e.evt, stepNo: 1, keep: 1, order: ['反射作用', '意識行為'], q: '這是反射作用還是意識行為？', o: [e.type, e.type === '反射作用' ? '意識行為' : '反射作用'], why: e.whyType, hint: '想想看：需要經過大腦思考、判斷嗎？' },
    { t: 'mc', evt: e.evt, stepNo: 2, keep: 1, order: CENTERS, q: '由哪一個中樞發出命令？', o: [e.center, ...CENTERS.filter(x => x !== e.center)], why: e.whyCenter, hint: e.type === '反射作用' ? '反射作用不經大腦，中樞是脊髓或腦幹。肢體反射在脊髓；眨眼、唾液分泌、瞳孔收縮在腦幹。' : '意識行為由大腦控制。' },
    { t: 'path', evt: e.evt, stepNo: 3, ans: e.path, why: e.whyPath, hint: e.hint || '' }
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
      m.textContent = t; m.className = 'mole up';
      let hit = false;
      h.onclick = () => {
        if (hit) return; hit = true;
        if (isRec) { score++; m.classList.add('hit'); toast.innerHTML = `<span style="color:var(--ok)">打中了！${t}有受器，負責接受刺激。</span>`; }
        else { m.classList.add('bad'); toast.innerHTML = `<span style="color:var(--bad)">${t}是動器，負責產生反應，不要打！</span>`; }
      };
      await wait(Math.max(1100, s.life - k * 40)); if (!alive) return;
      h.onclick = null; m.classList.remove('up');
      const right = isRec ? hit : !hit;
      if (!isRec && !hit) score++;
      ctx.score(right, isRec ? `${t}有受器，接受刺激。` : `${t}是動器（${/腺/.test(t) ? '腺體' : '肌肉'}），產生反應。`);
      if (isRec && !hit) toast.innerHTML = `<span style="color:var(--c3)">漏掉了：${t}有受器！</span>`;
      c.querySelector('.sc').textContent = score; c.querySelector('.lf').textContent = seq.length - k - 1;
      await wait(260);
    }
    feedback(c, true, `打地鼠結束，答對 ${score} / ${seq.length}`, '受器分布在眼、耳、鼻、舌、皮膚；動器分成肌肉和腺體。');
    nextBtn(c, '下一步', ctx.done);
  };
};

R.flip = (box, s, ctx) => {
  const c = el('div', 'card');
  c.innerHTML = `<p class="q">翻頁動畫：把速度拉快，看看會發生什麼事？</p>`;
  const fl = el('div', 'flip'); const sp = el('div', 'row');
  sp.innerHTML = `<span>慢</span><input type="range" min="1" max="24" value="2" aria-label="翻頁速度" style="flex:1"><span>快</span>`;
  const lab = el('p', 'note', '');
  c.append(fl, sp, lab); box.appendChild(c);
  const frames = [];
  for (let i = 0; i < 8; i++) {
    const a = Math.sin(i / 8 * Math.PI * 2) * 35, b = -a;
    const leg = (ang, x) => { const r = ang * Math.PI / 180; return `<line x1="150" y1="130" x2="${150 + Math.sin(r) * 50 + x}" y2="${130 + Math.cos(r) * 50}"/>`; };
    const arm = (ang) => { const r = ang * Math.PI / 180; return `<line x1="150" y1="78" x2="${150 + Math.sin(r) * 40}" y2="${78 + Math.cos(r) * 40}"/>`; };
    frames.push(`<svg viewBox="0 0 300 200"><rect width="300" height="200" fill="#fff"/><line x1="10" y1="184" x2="290" y2="184" stroke="#bbb" stroke-width="3"/><g stroke="#222" stroke-width="7" stroke-linecap="round" fill="none"><circle cx="150" cy="48" r="18"/><line x1="150" y1="66" x2="150" y2="130"/>${leg(a, 0)}${leg(b, 0)}${arm(b)}${arm(a)}</g><text x="270" y="30" font-size="18" fill="#999" text-anchor="end">第 ${i + 1} 張</text></svg>`);
  }
  let f = 0, timer = null; const range = sp.querySelector('input'); let saw = false;
  const tick = () => { fl.innerHTML = frames[f]; f = (f + 1) % 8; };
  const run = () => { clearInterval(timer); const fps = +range.value; timer = setInterval(tick, 1000 / fps); lab.textContent = fps < 8 ? `每秒 ${fps} 張：看得出一張一張的圖。` : `每秒 ${fps} 張：圖連起來，人好像在跑！`; if (fps >= 12 && !saw) { saw = true; nextBtn(c, '我看到人在跑了', () => { clearInterval(timer); ctx.done(); }); } };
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
      const ok = got === ans; if (ok) sc++;
      ctx.score(ok, `${t}：${ans}。${why}`);
      toast.innerHTML = ok ? `<span style="color:var(--ok)">派對了！${why}</span>` : `<span style="color:var(--bad)">${got ? '派錯了' : '太慢了'}！應該是${ans}：${why}</span>`;
      c.querySelector('.sc').textContent = sc;
      await wait(ok ? 1300 : 2600);
    }
    ev.textContent = `派遣完成：${sc} / ${seq.length}`;
    feedback(c, true, '指揮官辛苦了！', '反射作用由脊髓或腦幹直接發出命令；需要思考判斷的意識行為由大腦控制；維持平衡、協調動作靠小腦。');
    nextBtn(c, '下一步', ctx.done);
  };
};

R.ruler = (box, s, ctx) => {
  const c = el('div', 'card');
  c.innerHTML = `<p class="q">接尺測速（實驗 4-1-1）：按「準備」後，直尺會在隨機時間掉下來，看到它掉就立刻按「抓！」。共測 5 次。</p>`;
  const rb = el('div', 'rulerbox'); const ru = el('div', 'ruler'); const fg = el('div', 'fingers');
  rb.append(ru, fg);
  const btn = el('button', 'grab', '準備'); const msg = el('div', 'toast', ''); const out = el('div', '');
  c.append(rb, btn, msg, out); box.appendChild(c);
  const LEN = 45; let pxcm = 8, fingerY = 0, state = 'idle', t0 = 0, raf = 0, tmo = 0;
  const layout = () => {
    const H = rb.clientHeight; pxcm = (H - 40) / (LEN + 22); // 直尺長 45 cm，下方留空間看它掉落
    ru.style.height = (LEN * pxcm) + 'px'; fingerY = 20 + LEN * pxcm; fg.style.top = (fingerY - 14) + 'px';
    ru.innerHTML = ''; for (let i = 0; i <= LEN; i++) { const m = el('span', i % 5 ? 'm' : i ? '' : 'z', i % 5 ? '' : String(i)); m.style.top = ((LEN - i) * pxcm - (i ? 0 : 16)) + 'px'; ru.appendChild(m); }
    ru.style.top = '20px';
  };
  layout();
  const ro = new ResizeObserver(() => { if (state === 'idle') layout(); }); ro.observe(rb);
  const data = [];
  let alive = true; ctx.onLeave(() => { alive = false; cancelAnimationFrame(raf); clearTimeout(tmo); ro.disconnect(); });
  const fall = () => {
    const t = (performance.now() - t0) / 1000; const d = 490 * t * t;
    ru.style.transform = `translateY(${d * pxcm}px)`;
    if (d > LEN + 5) { state = 'idle'; msg.innerHTML = '<span style="color:var(--bad)">直尺掉下去了！這次不算，再試一次。</span>'; btn.textContent = '準備'; ru.style.transform = ''; return; }
    raf = requestAnimationFrame(fall);
  };
  const press = e => {
    if (e) e.preventDefault();
    if (!alive) return;
    if (state === 'idle') {
      if (data.length >= 5) return;
      state = 'wait'; ru.style.transform = ''; btn.textContent = '抓！'; msg.textContent = '盯著直尺⋯⋯';
      tmo = setTimeout(() => { state = 'fall'; t0 = performance.now(); raf = requestAnimationFrame(fall); }, 1000 + Math.random() * 2500);
    } else if (state === 'wait') {
      clearTimeout(tmo); state = 'idle'; btn.textContent = '準備'; msg.innerHTML = '<span style="color:var(--c3)">太早了！要看到直尺掉下來才抓。</span>';
    } else if (state === 'fall') {
      cancelAnimationFrame(raf); const t = (performance.now() - t0) / 1000; const d = Math.min(LEN, 490 * t * t);
      ru.style.transform = `translateY(${d * pxcm}px)`;
      data.push(d); state = 'idle';
      msg.innerHTML = `第 ${data.length} 次：滑落 <b>${d.toFixed(1)} cm</b>，反應時間約 <b>${Math.sqrt(d / 490).toFixed(3)} 秒</b>`;
      btn.textContent = data.length < 5 ? '準備' : '完成 5 次';
      if (data.length >= 5) { btn.disabled = true; showData(); }
    }
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') press(e); });
  rb.addEventListener('pointerdown', e => { if (state === 'fall') press(e); });
  const showData = () => {
    rb.remove(); btn.remove(); msg.remove(); c.querySelector('.q').textContent = '你的接尺數據';
    out.className = 'dgrid';
    const avg = data.reduce((a, b) => a + b, 0) / data.length;
    out.innerHTML = `<table class="data"><tr><th>次數</th><th>滑落距離 (cm)</th><th>反應時間 (秒)</th></tr>${data.map((d, i) => `<tr><td>第 ${i + 1} 次</td><td>${d.toFixed(1)}</td><td>${Math.sqrt(d / 490).toFixed(3)}</td></tr>`).join('')}<tr><td><b>平均</b></td><td><b>${avg.toFixed(1)}</b></td><td><b>${Math.sqrt(avg / 490).toFixed(3)}</b></td></tr></table>`;
    const W = 520, Hh = 240, L = 46, B = 34, T = 34, Rr = 34;
    const max = Math.max(10, Math.ceil(Math.max(...data) / 5) * 5);
    const x = i => L + i * (W - L - Rr) / 4, y = v => T + (1 - v / max) * (Hh - T - B);
    let g = '';
    for (let v = 0; v <= max; v += max / 5) g += `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" stroke="#2c2868"/><text x="${L - 8}" y="${y(v)}" fill="#b4b2e0" font-size="14" text-anchor="end" dominant-baseline="central">${v}</text>`;
    data.forEach((d, i) => g += `<text x="${x(i)}" y="${Hh - 10}" fill="#b4b2e0" font-size="14" text-anchor="middle">第${i + 1}次</text>`);
    g += `<polyline fill="none" stroke="#ff8a3d" stroke-width="4" points="${data.map((d, i) => `${x(i)},${y(d)}`).join(' ')}"/>`;
    data.forEach((d, i) => g += `<circle cx="${x(i)}" cy="${y(d)}" r="7" fill="#ff8a3d"/><text x="${x(i)}" y="${y(d) - 14}" fill="#f1f0ff" font-size="14" text-anchor="middle">${d.toFixed(1)}</text>`);
    out.insertAdjacentHTML('beforeend', `<div class="chart fig"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="5 次接尺滑落距離折線圖">${g}<text x="${W - Rr}" y="${T - 14}" fill="#b4b2e0" font-size="13" text-anchor="end">滑落距離 (cm)</text></svg></div>`);
    feedback(c, true, `5 次完成！第 1 次 ${data[0].toFixed(1)} cm，第 5 次 ${data[4].toFixed(1)} cm`, data[4] < data[0] ? '第 5 次比較短，反應變快了。想想看為什麼？（平板觸控有一點延遲，所以時間會比實際稍長，重點是比較前後的變化。）' : '第 5 次沒有比較短，可能是不專心或累了。想想看還有哪些原因？');
    nextBtn(c, '下一步', ctx.done);
  };
};

R.drive = (box, s, ctx) => {
  const c = el('div', 'card');
  c.innerHTML = `<p class="q">車速每秒 20 公尺。按「出發」後盯著前車，<b>煞車燈一亮</b>就按「踩煞車！」。</p>`;
  const road = el('div', 'road', `<div class="lane"></div><svg class="car" viewBox="0 0 64 40"><rect x="2" y="8" width="56" height="22" rx="8" fill="#3ee8ff"/><rect x="14" y="2" width="30" height="14" rx="5" fill="#1b1846" stroke="#3ee8ff" stroke-width="2"/><circle cx="16" cy="32" r="6" fill="#f1f0ff"/><circle cx="46" cy="32" r="6" fill="#f1f0ff"/></svg><svg class="front" viewBox="0 0 64 40" style="position:absolute;top:34px;right:3%;width:64px;height:40px"><rect x="6" y="8" width="56" height="22" rx="8" fill="#b4b2e0"/><rect x="20" y="2" width="30" height="14" rx="5" fill="#1b1846" stroke="#b4b2e0" stroke-width="2"/><circle cx="18" cy="32" r="6" fill="#f1f0ff"/><circle cx="48" cy="32" r="6" fill="#f1f0ff"/><rect class="bl" x="2" y="12" width="7" height="8" rx="2" fill="#552"/></svg><div class="dist"></div>`);
  const ctl = el('div', 'row'); ctl.style.justifyContent = 'center'; ctl.style.margin = '12px 0';
  const go = el('button', 'next', '出發'); const brake = el('button', 'next', '踩煞車！'); brake.disabled = true;
  ctl.style.gap = '16px'; [go, brake].forEach(b => { b.style.margin = '0'; }); brake.style.background = 'var(--bad)'; brake.style.color = '#fff';
  ctl.append(go, brake);
  const mine = el('div', 'toast', '');
  const part2 = el('div', 'p2'); part2.hidden = true;
  part2.innerHTML = `<p class="q" style="margin-top:14px">點點看：不同狀態的駕駛，踩煞車前車子會前進多遠？</p>`;
  const st = el('div', 'states'); const tb = el('div', '');
  part2.append(st, tb);
  c.append(road, ctl, mine, part2); box.appendChild(c);
  const S = s.states; let myT = 0;
  const car = road.querySelector('.car'), dist = road.querySelector('.dist'), bl = road.querySelector('.bl');
  const maxD = () => Math.max(...S.map(x => x[1]), myT) * 20;
  const place = t => { car.style.left = `calc(2% + ${(20 * t / maxD()) * 68}%)`; };
  let state = 'idle', t0 = 0, tmo = 0, alive = true; ctx.onLeave(() => { alive = false; clearTimeout(tmo); });
  const seen = new Set();
  const check = () => { if (myT && seen.size === S.length && !c.querySelector('.next.fin')) { const b = nextBtn(c, '看完了，回答問題', ctx.done); b.classList.add('fin'); } };
  go.onclick = () => {
    if (state !== 'idle') return;
    state = 'wait'; go.disabled = true; brake.disabled = false; bl.setAttribute('fill', '#552'); car.style.transition = 'none'; car.style.left = '2%';
    mine.textContent = '專心看前車⋯⋯'; dist.textContent = '';
    tmo = setTimeout(() => { if (!alive) return; state = 'lit'; bl.setAttribute('fill', '#ff3b3b'); t0 = performance.now(); }, 1500 + Math.random() * 2500);
  };
  brake.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (state === 'wait') { clearTimeout(tmo); state = 'idle'; go.disabled = false; brake.disabled = true; mine.innerHTML = '<span style="color:var(--c3)">太早了！要等前車煞車燈亮才踩。再按「出發」試一次。</span>'; return; }
    if (state !== 'lit') return;
    const t = (performance.now() - t0) / 1000; myT = Math.round(t * 100) / 100;
    state = 'idle'; go.disabled = false; brake.disabled = true; go.textContent = '再試一次';
    car.style.transition = ''; place(myT);
    dist.textContent = `你的反應 ${myT.toFixed(2)} 秒，車子前進 ${(20 * myT).toFixed(1)} 公尺才開始煞車`;
    mine.innerHTML = `真正開車還要把腳移到煞車上，反應時間會更長。`;
    part2.hidden = false; check();
  });
  S.forEach(([name, t]) => {
    const b = el('button', 'bin', name);
    b.onclick = () => {
      st.querySelectorAll('.bin').forEach(x => x.classList.remove('on')); b.classList.add('on');
      car.style.transition = ''; place(t);
      dist.textContent = `${name}：反應 ${t} 秒，車子前進 ${(20 * t).toFixed(0)} 公尺才開始煞車`;
      seen.add(name); check();
    };
    st.appendChild(b);
  });
  tb.innerHTML = `<table class="data"><tr><th>駕駛狀態</th><th>反應時間 (秒)</th></tr>${S.map(([n, t]) => `<tr><td>${n}</td><td>${t}</td></tr>`).join('')}</table><p class="note">表中為示意數據，包含看到危險、判斷、把腳移到煞車上的時間。</p>`;
};

/* ---------- 關卡資料 ---------- */
const ZONES = [
 { id: 'z1', name: '摩天輪廣場', sub: '認識受器、動器、神經元和腦', col: 'var(--c1)', colHex: '#3ee8ff', intro: ['受器接受刺激，動器產生反應', '神經元是傳遞訊息的基本單位', '腦和脊髓是中樞，各有分工'], games: [
  { id: 'g1', name: '受器打地鼠', desc: '分辨受器和動器', steps: [
    { t: 'info', title: '刺激與反應', pts: ['生物用<em>受器</em>接受環境的<em>刺激</em>，受器多分布在眼、耳、鼻、舌、皮膚等感覺器官。', '訊息經神經系統傳導與整合後，由<em>動器</em>產生<em>反應</em>。', '動器分成兩類：<em>肌肉</em>（產生動作）和<em>腺體</em>（產生分泌物，例如汗腺分泌汗液）。'] },
    { t: 'whack', n: 14, life: 1700, rec: ['眼睛（接收光線）', '耳朵（接收聲音）', '鼻腔（接收氣味）', '舌頭（接收味道）', '皮膚（感受觸碰）', '皮膚（感受冷熱）'], eff: ['手部肌肉', '腿部肌肉', '頸部肌肉', '汗腺', '唾液腺', '口部及喉部肌肉'] },
    { t: 'mc', q: '動器可以分成哪兩類？', o: ['肌肉和腺體', '受器和神經', '大腦和脊髓', '皮膚和眼睛'], why: '肌肉收縮產生動作；腺體產生分泌物，例如汗腺分泌汗液。' },
    { t: 'mc', q: '聽到朋友呼喚而轉頭尋找聲音。下列哪一個是「刺激」？', o: ['朋友呼喚的聲音', '頸部肌肉收縮', '轉頭的動作', '耳朵裡的聽覺受器'], why: '刺激是環境的變化（光線、聲音、氣味等）；耳內聽覺受器接受刺激，頸部肌肉是動器，轉頭是反應。' },
    { t: 'mc', q: '天氣熱時流汗幫助散熱，負責「流汗」的動器屬於哪一類？', o: ['腺體', '肌肉', '受器', '神經'], why: '汗腺是腺體，分泌汗液協助體熱散失。' }
  ]},
  { id: 'g2', name: '神經元積木城', desc: '拼出神經元的構造', steps: [
    { t: 'info', title: '神經元（神經細胞）', pts: ['神經系統主要由<em>神經細胞</em>組成，又稱為<em>神經元</em>，是傳遞訊息的基本單位。', '<em>細胞本體</em>：含有<em>細胞核</em>，負責維持神經元的生長及代謝。', '<em>神經纖維</em>：細胞向外延伸的突起，用來傳遞訊息。'] },
    { t: 'place', fig: 'neuron', q: '先點下面的名稱，再點圖上正確位置的 ? 圈圈：', labels: [['body', '細胞本體', '細胞本體含有細胞核，維持神經元的生長及代謝。'], ['nuc', '細胞核', '細胞核位在細胞本體中。'], ['fib', '神經纖維', '神經纖維是向外延伸的突起，可以傳遞訊息。']], hints: { body: '細胞本體是中間圓圓的大部分。', nuc: '細胞核在細胞本體的正中央。', fib: '神經纖維是細長、向外延伸的部分。' } },
    { t: 'mc', q: '神經元的另一個名稱是？', o: ['神經細胞', '神經纖維', '神經系統', '受器'], why: '神經元就是神經細胞。' },
    { t: 'mc', q: '負責維持神經元生長及代謝的是哪個部分？', o: ['細胞本體（含細胞核）', '神經纖維', '脊髓', '受器'], why: '細胞本體中含有細胞核，負責維持神經元的生長及代謝。' },
    { t: 'mc', q: '神經纖維的主要功能是什麼？', o: ['傳遞訊息', '儲存養分', '保護腦部', '分泌汗液'], why: '神經纖維是細胞向外延伸的突起，可用來傳遞訊息。' }
  ]},
  { id: 'g3', name: '大腦摩天輪', desc: '腦的構造、分工與中樞、周圍神經', steps: [
    { t: 'info', title: '中樞神經與腦的分工', pts: ['<em>中樞神經系統</em>：腦和脊髓，分別由腦殼和脊柱保護，是指揮中心。', '<em>周圍神經系統</em>：12 對腦神經和 31 對脊神經，分布到全身，傳送感覺與運動訊息。', '<em>大腦</em>：分左右半球，主管感覺、運動、語言、記憶、思考和情感等有意識的行為；右腦控制左半身，左腦控制右半身。', '<em>小腦</em>：在大腦後側下方，協調全身肌肉活動、維持平衡。', '<em>腦幹</em>：在大腦下方、小腦前方，是生命中樞，控制心搏、呼吸。', '<em>脊髓</em>：在身體背側中央、腦幹下方，傳遞腦和身體之間的訊息，也能不經大腦直接發出命令。'] },
    { t: 'place', fig: 'brain', q: '把名稱放到腦部側面圖上正確的位置（臉朝左邊）：', labels: [['cer', '大腦', '大腦是腦最大的部分，分成左右兩個半球。'], ['cbl', '小腦', '小腦位於大腦後側下方。'], ['stem', '腦幹', '腦幹是大腦下方、小腦前方的柱狀構造。'], ['sc', '脊髓', '脊髓在腦幹下方，由脊柱保護。']], hints: { cer: '大腦是最大、在最上面的部分。', cbl: '小腦在大腦的後下方（臉的另一側）。', stem: '腦幹在大腦下方、小腦前方，像柱子。', sc: '脊髓接在腦幹下面往下延伸。' } },
    { t: 'sort', q: '這個功能屬於腦的哪一部分？', bins: ['大腦', '小腦', '腦幹'], items: [['思考與記憶', 0, '大腦主管記憶、思考等有意識的行為。'], ['說話、理解語言', 0, '大腦主管語言。'], ['喜怒哀樂等情感', 0, '大腦主管情感。'], ['維持身體平衡', 1, '小腦維持身體平衡。'], ['協調全身肌肉活動', 1, '小腦協調全身肌肉活動。'], ['貓和鳥類的這個部分特別發達', 1, '動作敏捷的動物小腦特別發達。'], ['控制心搏與呼吸', 2, '腦幹控制心搏、呼吸等生命現象。'], ['人體的生命中樞', 2, '腦幹是生命中樞，受損可能導致死亡。']] },
    { t: 'mc', q: '如果右腦半球受傷，哪裡可能無法正常活動？', o: ['左半身', '右半身', '全身', '只有頭部'], why: '右腦半球控制左半身的活動，左腦半球控制右半身。', hint: '大腦對身體的控制是左右交叉的。' },
    { t: 'sort', q: '屬於中樞神經系統，還是周圍神經系統？', bins: ['中樞神經系統', '周圍神經系統'], items: [['腦', 0, '腦和脊髓是中樞神經。'], ['脊髓', 0, '腦和脊髓是中樞神經。'], ['12 對腦神經', 1, '腦神經由腦發出，分布到全身。'], ['31 對脊神經', 1, '脊神經由脊髓發出，分布到全身。'], ['整合訊息、控制全身活動的指揮中心', 0, '中樞神經是指揮中心。'], ['分布到全身，傳送感覺與運動訊息', 1, '這是周圍神經的工作。']] },
    { t: 'mc', q: '脊髓除了在腦和身體之間傳遞訊息，還有什麼功能？', o: ['接受刺激後可不經大腦直接傳出命令，應付緊急狀況', '分泌汗液', '產生思考與記憶', '接受光線刺激'], why: '脊髓能將頸部以下的訊息傳到腦、把腦的命令傳出；也能不經大腦直接傳出命令。' }
  ]}
 ]},
 { id: 'z2', name: '奇幻感官屋', sub: '後像錯覺、溫覺實驗和感覺疲勞', col: 'var(--c2)', colHex: '#ff5ad9', intro: ['眼睛、皮膚、鼻子、舌頭的感覺都有限制，也會疲勞', '親身體驗後像和溫覺實驗'], games: [
  { id: 'g4', name: '後像魔術秀', desc: '正片後像與負片後像', steps: [
    { t: 'info', title: '視覺暫留與後像', pts: ['眼內受器接受畫面刺激後，影像會暫存在腦中形成<em>後像</em>，稱為<em>視覺暫留</em>。', '<em>正片後像</em>：後像顏色和原物相同；和下一張畫面連起來，就像連續的動作，例如卡通。', '<em>負片後像</em>：盯著畫面太久造成<em>視覺疲勞</em>，會看到和原物顏色不同的影像。'], btn: '魔術秀開演' },
    { t: 'flip' },
    { t: 'mc', q: '一張張分開的圖，快速翻動時看起來會動，原因是？', o: ['後像和下一張畫面連在一起（視覺暫留）', '圖片真的在動', '眼睛會自己補畫', '翻動時產生了反射作用'], why: '看過的畫面會在腦中停留一下（後像），和下一張畫面接起來，看起來就像在動。' },
    { t: 'mc', q: '翻頁動畫中，後像的顏色和原圖相同，這叫做？', o: ['正片後像', '負片後像', '感覺疲勞', '反射作用'], why: '後像顏色和原物相同，稱為正片後像。' },
    { t: 'after' },
    { t: 'mc', q: '剛剛看到和原本顏色不同的殘影，稱為什麼？主要原因是？', o: ['負片後像，因為視覺疲勞', '正片後像，因為視覺暫留', '負片後像，因為眼睛受傷', '反射作用，因為腦幹控制'], why: '盯著畫面太久造成視覺疲勞，看到與原物顏色不同的影像，稱為負片後像。' },
    { t: 'mc', q: '下列哪一個是應用「視覺暫留」的例子？', o: ['卡通動畫和電影', '用放大鏡看螞蟻', '照鏡子', '戴太陽眼鏡'], why: '卡通和電影把一張張畫面連續播放，靠視覺暫留看起來像連續動作。' }
  ]},
  { id: 'g5', name: '冷熱溫泉池', desc: '三盆水實驗與摸額頭量體溫', steps: [
    { t: 'info', title: '實驗 4-1-2 溫覺', pts: ['準備三盆水：<em>A 盆</em> 35～40℃、<em>B 盆</em>室溫 20～25℃、<em>C 盆</em> 10～15℃。', '右手放 A 盆、左手放 C 盆，3 分鐘後兩手同時放進 B 盆。', '先預測，再看結果。'], btn: '下水試試' },
    { t: 'mc', fig: '<div class="basins"><div class="basin a">A<small>35～40℃</small></div><div class="basin b">B<small>20～25℃</small></div><div class="basin c">C<small>10～15℃</small></div></div>', q: '右手從 A 盆（溫水）移到 B 盆，右手會覺得 B 盆的水？', o: ['冷', '熱', '和 A 盆一樣'], why: '右手原本在較熱的水中，移到 B 盆時溫度變低，所以覺得冷。' },
    { t: 'mc', fig: '<div class="basins"><div class="basin a">A<small>35～40℃</small></div><div class="basin b">B<small>20～25℃</small></div><div class="basin c">C<small>10～15℃</small></div></div>', q: '左手從 C 盆（冰水）移到 B 盆，左手會覺得 B 盆的水？', o: ['溫暖', '冷', '和 C 盆一樣'], why: '左手原本在較冷的水中，移到 B 盆時溫度變高，所以覺得溫暖。同一盆水，兩手感覺卻相反！' },
    { t: 'mc', q: '從這個實驗可以知道，皮膚感覺到的溫度？', o: ['是相對的冷熱變化，不一定準確', '是準確的溫度數值', '只能感覺熱，不能感覺冷', '和原本手的溫度無關'], why: '皮膚的受器感覺的是相對變化，所以感覺器官有它的限制。' },
    { t: 'mc', q: '想用手摸額頭判斷自己有沒有發燒超過 38℃，最好的做法是？', o: ['用體溫計測量，因為手的感覺不準確', '手越冰摸起來越準', '摸久一點就會準', '請別人用手摸就一定準'], why: '手原本的溫度會影響感覺，摸額頭只能感覺相對冷熱，要用體溫計才準確。' }
  ]},
  { id: 'g6', name: '感覺迷宮', desc: '生活中的感覺疲勞', steps: [
    { t: 'info', title: '感覺疲勞', pts: ['同一種刺激<em>持續</em>一段時間後，感覺會<em>變弱</em>，就是感覺疲勞。', '眼睛、鼻子、舌頭、皮膚都會發生，例如游泳剛下水覺得冷，過一陣子就不覺得冷了。'], btn: '走進迷宮' },
    { t: 'mc', q: '游泳剛下水覺得很冷，過一陣子就不覺得冷了。原因是？', o: ['皮膚的溫度受器持續受到刺激，感覺變弱', '水溫突然變高了', '皮膚的受器消失了', '大腦停止工作'], why: '持續相同的刺激，感覺會變弱，這是感覺疲勞。' },
    { t: 'mc', q: '走進有異味的房間，待久了就不覺得臭。這是哪一種感覺疲勞？', o: ['嗅覺', '味覺', '視覺', '聽覺'], why: '鼻腔的嗅覺受器持續受氣味刺激，感覺變弱。' },
    { t: 'mc', q: '先吃很甜的糖果，再吃芭樂，芭樂吃起來會？', o: ['比較不甜', '比較甜', '和平常一樣甜', '變成鹹的'], why: '舌頭的味覺受器剛受過強烈甜味刺激，對甜味的感覺變弱。' },
    { t: 'mc', q: '戴上手錶一段時間後，幾乎感覺不到它在手上。這是哪裡的受器疲勞？', o: ['皮膚中感受接觸和壓力的受器', '眼睛的視覺受器', '耳朵的聽覺受器', '舌頭的味覺受器'], why: '皮膚中有感受溫度、接觸及壓力的受器，持續受刺激後感覺變弱。' },
    { t: 'mc', q: '盯著手機很久，移開視線看白牆時，看到顏色不同的殘影。這是？', o: ['視覺疲勞造成的負片後像', '正片後像', '反射作用', '聽覺疲勞'], why: '視覺疲勞會看到與原物顏色不同的影像，稱為負片後像。' }
  ]}
 ]},
 { id: 'z3', name: '訊號雲霄飛車', sub: '判斷反射或意識、派中樞、拼路徑', col: 'var(--c3)', colHex: '#ffd23f', intro: ['每個事件三步：判斷反射或意識、派中樞、拼路徑', '反射作用不經大腦，所以反應比較快'], games: [
  { id: 'g7', name: '新手軌道', desc: '哼歌、縮手、膝跳', steps: [
    { t: 'info', title: '神經傳導途徑', pts: ['<em>感覺神經元</em>：把受器接收的訊息傳到中樞神經。', '<em>運動神經元</em>：把中樞神經的命令傳到動器。', '<em>意識行為</em>：由大腦控制，例如聽旋律哼歌。', '<em>反射作用</em>：不經大腦意識控制，直接由脊髓或腦幹發出命令，反應時間較短，可以應付緊急狀況、減少大腦負擔。', '每個任務三步：① 判斷反射還是意識 ② 派中樞 ③ 拼出訊號路徑。'], btn: '坐上雲霄飛車' },
    ...eventSteps({ evt: '聽到喜歡的旋律，跟著哼起歌來', type: '意識行為', center: '大腦', path: ['受器', '感覺神經元', '大腦', '運動神經元', '動器'], whyType: '跟著旋律哼歌需要大腦控制，是意識行為。', whyCenter: '意識行為由大腦發出命令。', whyPath: '耳內受器 → 感覺神經元 → 大腦 → 運動神經元 → 口部及喉部肌肉（課本圖 4-8）。' }),
    ...eventSteps({ evt: '手指不小心碰到熱茶壺，立刻把手縮回', type: '反射作用', center: '脊髓', path: ['受器', '感覺神經元', '脊髓', '運動神經元', '動器'], whyType: '不經思考立即縮手，是反射作用。', whyCenter: '肢體的反射中樞是脊髓。', whyPath: '皮膚受器 → 感覺神經元 → 脊髓 → 運動神經元 → 手部肌肉，不經過大腦，所以很快。' }),
    ...eventSteps({ evt: '輕敲膝蓋下方的韌帶，小腿自己往前踢', type: '反射作用', center: '脊髓', path: ['受器', '感覺神經元', '脊髓', '運動神經元', '動器'], whyType: '膝跳反射不需要思考，是反射作用。', whyCenter: '膝跳是肢體反射，由脊髓發出命令。', whyPath: '受器 → 感覺神經元 → 脊髓 → 運動神經元 → 腿部肌肉。' })
  ]},
  { id: 'g8', name: '進階軌道', desc: '眨眼、流口水、打桌球', steps: [
    ...eventSteps({ evt: '有小蟲突然飛近眼睛，不自覺眨了一下眼', type: '反射作用', center: '腦幹', path: ['受器', '感覺神經元', '腦幹', '運動神經元', '動器'], whyType: '異物接近而不經意眨眼，是反射作用。', whyCenter: '眨眼的反射中樞在腦幹，不是脊髓。', whyPath: '眼睛受器 → 感覺神經元 → 腦幹 → 運動神經元 → 眼皮肌肉。' }),
    ...eventSteps({ evt: '嘗到美食，嘴裡不自覺分泌唾液', type: '反射作用', center: '腦幹', path: ['受器', '感覺神經元', '腦幹', '運動神經元', '動器'], whyType: '不自覺分泌唾液是反射作用。', whyCenter: '唾液分泌的反射中樞在腦幹。', whyPath: '舌頭味覺受器 → 感覺神經元 → 腦幹 → 運動神經元 → 唾液腺（腺體也是動器）。' }),
    ...eventSteps({ evt: '打桌球時，眼睛盯著球，揮拍把球打回去', type: '意識行為', center: '大腦', path: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], whyType: '要判斷球的方向再揮拍，是意識行為。', whyCenter: '由大腦判斷並發出命令。', whyPath: '眼內受器 → 感覺神經元 → 大腦 → 脊髓 → 運動神經元 → 手部肌肉。大腦的命令要經過脊髓才傳到手（課本圖 4-9）。', hint: '手的動作，大腦的命令要先往下傳到哪裡？' })
  ]},
  { id: 'g9', name: '極速軌道', desc: '燙到之後、聽槍聲起跑', steps: [
    { t: 'mc', evt: '手碰到熱茶壺：縮手，也感覺到痛，接著去沖冷水', q: '縮手和感覺到痛，哪一個先發生？', o: ['先縮手，之後才感覺到痛', '先感覺到痛，才把手縮回', '兩個一定同時發生'], why: '縮手是反射作用，不經大腦所以比較快；痛的感覺要傳到大腦才產生。' },
    { t: 'path', evt: '第一條路徑：立刻縮手（反射作用）', ans: ['受器', '感覺神經元', '脊髓', '運動神經元', '動器'], why: '反射作用由脊髓直接發出命令。' },
    { t: 'mc', evt: '第二條路徑：感覺到痛，去摸燙到的地方、沖冷水', keep: 1, order: ['反射作用', '意識行為'], q: '感覺到痛而去沖冷水，屬於？', o: ['意識行為', '反射作用'], why: '感覺到痛、決定去沖冷水，都經過大腦，是意識行為。' },
    { t: 'path', evt: '第二條路徑：感覺到痛，去摸燙到的地方、沖冷水', q: '訊息從手先到脊髓，再上傳到大腦；大腦的命令再往下傳。拼出 7 格路徑：', ans: ['受器', '感覺神經元', '脊髓', '大腦', '脊髓', '運動神經元', '動器'], why: '受器 → 感覺神經元 → 脊髓 → 大腦 → 脊髓 → 運動神經元 → 肌肉（課本圖 4-10 B）。脊髓可以重複使用！', hint: '手的訊息要先經過脊髓才上到大腦。' },
    ...eventSteps({ evt: '賽跑時聽到起跑槍聲，立刻起跑', type: '意識行為', center: '大腦', path: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], whyType: '聽到槍聲、判斷後決定起跑，需要大腦，是意識行為。', whyCenter: '起跑的命令由大腦發出。', whyPath: '耳內受器 → 感覺神經元 → 大腦 → 脊髓 → 運動神經元 → 腿部肌肉。' }),
    { t: 'sort', q: '賽跑過程中，這件事主要由腦的哪一部分負責？', bins: ['大腦', '小腦', '腦幹'], items: [['聽到槍聲、決定起跑', 0, '判斷和決定由大腦負責。'], ['奔跑時維持身體平衡、協調腿部動作', 1, '小腦協調肌肉活動、維持平衡。'], ['跑步時調節心跳和呼吸', 2, '腦幹控制心搏、呼吸。'], ['記得比賽要跑幾圈', 0, '記憶由大腦負責。']] }
  ]}
 ]},
 { id: 'z4', name: '自由落體塔', sub: '限時派遣、接尺測速、安全駕駛', col: 'var(--c4)', colHex: '#ff8a3d', intro: ['限時派遣，當身體的指揮官', '測自己的反應時間，想想為什麼開車要保持安全距離'], games: [
  { id: 'g10', name: '反應快打機', desc: '限時把事件派給正確的中樞', steps: [
    { t: 'info', title: '指揮官守則', pts: ['肢體的反射（縮手、膝跳）→ <em>脊髓</em>', '眨眼、唾液分泌、瞳孔收縮等反射，還有心跳、呼吸 → <em>腦幹</em>', '維持平衡、協調動作 → <em>小腦</em>', '需要思考、判斷、記憶的意識行為 → <em>大腦</em>', '每件事有時間限制，越後面越快！'], btn: '投幣開始' },
    { t: 'quick', n: 14, pool: [
      ['手碰到燙的鍋子，立刻縮手', '脊髓', '肢體反射的中樞在脊髓。'], ['敲膝蓋下方，小腿踢出', '脊髓', '膝跳反射的中樞在脊髓。'], ['光腳踩到尖石頭，腳立刻抬起', '脊髓', '這是肢體的反射作用。'],
      ['沙子吹向眼睛，立刻眨眼', '腦幹', '眨眼反射的中樞在腦幹。'], ['吃到酸梅，嘴裡不自覺分泌唾液', '腦幹', '唾液分泌反射的中樞在腦幹。'], ['走到大太陽下，瞳孔變小', '腦幹', '瞳孔收縮反射的中樞在腦幹。'], ['睡覺時也持續呼吸', '腦幹', '腦幹是生命中樞，控制呼吸。'], ['運動後心跳加快', '腦幹', '腦幹控制心搏。'],
      ['走平衡木不掉下來', '小腦', '小腦維持身體平衡。'], ['騎腳踏車保持平衡', '小腦', '小腦協調肌肉、維持平衡。'],
      ['背英文單字', '大腦', '記憶由大腦負責。'], ['看到紅燈，決定停下來', '大腦', '需要判斷，是大腦控制的意識行為。'], ['聽到起跑槍聲，決定起跑', '大腦', '聽到並判斷後起跑，是意識行為。'], ['看到直尺掉下來，用手指夾住', '大腦', '接尺需要看見並判斷，是意識行為。'], ['跟著音樂哼歌', '大腦', '哼歌是大腦控制的意識行為。'], ['想起昨天晚餐吃什麼', '大腦', '回想記憶由大腦負責。']
    ] }
  ]},
  { id: 'g11', name: '自由落體接尺', desc: '測自己的反應時間', steps: [
    { t: 'info', title: '反應時間', pts: ['從受器接受刺激，經神經元傳遞訊息，到動器表現出反應所經過的時間，稱為<em>反應時間</em>。', '接尺實驗：直尺滑落的距離<em>越短</em>，反應時間<em>越短</em>。', '不同動作的神經傳導途徑不同，反應時間也不完全相同。'], btn: '開始測速' },
    { t: 'ruler' },
    { t: 'mc', keep: 1, order: ['反射作用', '意識行為'], q: '接尺實驗中，看到直尺落下用手指夾住，屬於？', o: ['意識行為', '反射作用'], why: '要用眼睛看、由大腦判斷後發出命令，是意識行為，不是反射作用。' },
    { t: 'path', evt: '接尺：看到直尺落下，用手指夾住', ans: ['受器', '感覺神經元', '大腦', '脊髓', '運動神經元', '動器'], why: '眼內受器 → 感覺神經元 → 大腦 → 脊髓 → 運動神經元 → 手部肌肉。' },
    { t: 'mc', q: '直尺滑落的距離越短，表示？', o: ['反應時間越短', '反應時間越長', '受器越少', '和反應時間無關'], why: '直尺掉落時間越短，滑落距離就越短，所以距離越短表示反應越快。' },
    { t: 'mc', q: '為什麼要重複測 5 次，再計算平均值？', o: ['減少單次測量的誤差，結果比較可靠', '讓受試者越來越累', '因為第一次一定測錯', '讓直尺掉得比較慢'], why: '多次測量取平均，可以減少偶然誤差。' },
    { t: 'mc', fig: '<table class="data"><tr><th>小明的接尺紀錄</th><th>第 1 次</th><th>第 2 次</th><th>第 3 次</th><th>第 4 次</th><th>第 5 次</th></tr><tr><td>滑落距離 (cm)</td><td>24</td><td>21</td><td>19</td><td>16</td><td>14</td></tr></table>', q: '換看小明的紀錄：他第 5 次的滑落距離比第 1 次短很多，最可能的原因是？', o: ['練習後比較熟練，反應變快', '接尺變成了反射作用', '直尺變重了', '眼睛的受器變多了'], why: '練習可以讓反應變快，但接尺仍然是經過大腦的意識行為。', hint: '想想看：練習會改變行為的種類嗎？' },
    { t: 'mc', q: '想探討「練習」會不會讓反應變快，下列哪一種做法最合理？', o: ['同一人用同一支直尺，比較練習前、後各測 5 次的平均', '每次換不同的同學只測 1 次', '每次換不同長度的直尺', '只測 1 次就下結論'], why: '要比較的是「有沒有練習」（操縱變因），其他條件像是同一個人、同一支直尺都要一樣，並多測幾次取平均。' }
  ]},
  { id: 'g12', name: '碰碰車駕訓場', desc: '反應時間和安全距離', steps: [
    { t: 'info', title: '為什麼要保持安全距離？', pts: ['從眼睛看見情況、大腦判定危險，到身體踩下煞車、車輛完全停止，都需要時間。', '反應時間越長，車子在踩煞車前前進得越遠，所以要保持安全距離。'], btn: '發動碰碰車' },
    { t: 'drive', states: [['專心駕駛', 0.8], ['疲勞', 1.2], ['酒後', 1.5], ['邊開車邊講手機', 1.6]] },
    { t: 'mc', q: '車速每秒 20 公尺，專心駕駛時反應時間 0.8 秒。從看見危險到踩下煞車，車子前進幾公尺？', o: ['16 公尺', '8 公尺', '20 公尺', '28 公尺'], why: '距離 = 速度 × 時間 = 20 × 0.8 = 16 公尺。' },
    { t: 'mc', q: '依照剛才的表格，哪一種狀態在反應時間內前進最遠？', o: ['邊開車邊講手機', '專心駕駛', '疲勞', '酒後'], why: '反應時間 1.6 秒最長，20 × 1.6 = 32 公尺。' },
    { t: 'mc', q: '酒後開車除了反應時間變長，動作也變得不協調、方向盤握不穩。這和腦的哪一部分受影響最有關？', o: ['小腦', '腦幹', '脊髓', '受器'], why: '小腦負責協調肌肉活動、維持身體平衡。酒精讓大腦反應變慢，也影響小腦，所以酒後絕對不能開車。' },
    { t: 'mc', q: '為什麼疲勞或分心時，要保持更長的安全距離？', o: ['反應時間變長，踩煞車前車子會前進更遠', '煞車會失靈', '反射作用會變快', '受器數量會變少'], why: '看到前車煞車到自己踩煞車是經大腦判斷的意識行為；疲勞、分心使反應時間變長。' }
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

function avatarSVG(av, size) {
  const c = av.color || '#3ee8ff';
  let s = '';
  if (av.trail === 'tr_star') s += `<g fill="#ffd23f">${[[-30, 12, 1], [-40, 2, .6], [-48, -6, .35]].map(([x, y, o]) => `<text x="${x}" y="${y}" font-size="14" opacity="${o}" text-anchor="middle">★</text>`).join('')}</g>`;
  if (av.trail === 'tr_rainbow') s += ['#ff5a5a', '#ffd23f', '#b6ff5c', '#3ee8ff', '#a98bff'].map((col, i) => `<circle cx="${-26 - i * 6}" cy="${6 - i * 2}" r="${5 - i * .6}" fill="${col}" opacity="${1 - i * .15}"/>`).join('');
  if (av.wings) s += `<g fill="${c}" opacity=".55" stroke="#fff" stroke-width="1.5"><path d="M-14,-4 C-44,-30 -50,4 -18,10Z"/><path d="M14,-4 C44,-30 50,4 18,10Z"/></g>`;
  if (av.board === 'bd_myelin') s += `<rect x="-24" y="22" width="48" height="8" rx="4" fill="#ffffff" stroke="${c}" stroke-width="2"/><circle cx="-14" cy="33" r="3.5" fill="#fff"/><circle cx="14" cy="33" r="3.5" fill="#fff"/>`;
  if (av.board === 'bd_rocket') s += `<path d="M-14,20 l-6,12 h12Z M14,20 l6,12 h-12Z" fill="#ff8a3d"/><path d="M-14,32 l-3,8 l6,0Z M14,32 l3,8 l-6,0Z" fill="#ffd23f"/>`;
  // 身體：會發光的訊號小精靈，四周有小突起（像神經元）
  s += `<g stroke="${c}" stroke-width="4" stroke-linecap="round"><path d="M0,-20 v-8 M17,-10 l7,-4 M17,10 l7,4 M-17,-10 l-7,-4 M-17,10 l-7,4 M0,20 v6"/></g>`;
  s += `<circle r="19" fill="${c}" style="filter:drop-shadow(0 0 8px ${c})"/><circle r="19" fill="url(#avg)"/>`;
  s += `<circle cx="-7" cy="-3" r="4" fill="#0b0a22"/><circle cx="7" cy="-3" r="4" fill="#0b0a22"/><circle cx="-6" cy="-4.5" r="1.4" fill="#fff"/><circle cx="8" cy="-4.5" r="1.4" fill="#fff"/><path d="M-6,7 Q0,12 6,7" stroke="#0b0a22" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  if (av.glasses === 'gl_sun') s += `<g fill="#0b0a22"><rect x="-15" y="-8" width="12" height="9" rx="3"/><rect x="3" y="-8" width="12" height="9" rx="3"/><rect x="-3" y="-6" width="6" height="2"/></g>`;
  if (av.glasses === 'gl_round') s += `<g fill="none" stroke="#0b0a22" stroke-width="2"><circle cx="-7" cy="-3" r="6.5"/><circle cx="7" cy="-3" r="6.5"/><path d="M-0.5,-3 h1"/></g>`;
  if (av.hat === 'hat_party') s += `<path d="M-10,-17 L0,-44 L10,-17Z" fill="#ff5ad9" stroke="#fff" stroke-width="1.5"/><circle cx="0" cy="-45" r="4" fill="#ffd23f"/>`;
  if (av.hat === 'hat_crown') s += `<path d="M-14,-16 L-14,-32 L-7,-24 L0,-36 L7,-24 L14,-32 L14,-16Z" fill="#ffd23f" stroke="#fff" stroke-width="1.5" style="filter:drop-shadow(0 0 6px #ffd23f)"/>`;
  return `<svg viewBox="-50 -52 100 96" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="avg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${s}</svg>`;
}

/* 地圖幾何 */
const MAPW = 400, STEP = 150, BOT = 230, TOP = 360;
const MAPH = BOT + TOP + STEP * 11;
const nodeXY = k => [Math.round(200 + 112 * Math.sin(k * 1.05 + .5)), MAPH - BOT - k * STEP];
const ENTRY = [200, MAPH - 50], CASTLE = [200, 258], CASTLE_ART = [200, 200];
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
const curIndex = () => { let k = 0; while (k < ALL.length && P.done[ALL[k].id]) k++; return k; }; // 12 = 全破，站在城堡前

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
  <rect width="${MAPW}" height="${MAPH}" fill="url(#sky)"/>`;
  // 星空
  for (let i = 0; i < 160; i++) { const y = rnd() * MAPH; s += `<circle cx="${(rnd() * MAPW).toFixed(1)}" cy="${y.toFixed(1)}" r="${(rnd() * 1.3 + .3).toFixed(2)}" fill="#fff" opacity="${(rnd() * .5 + .15).toFixed(2)}"${i % 9 ? '' : ' class="tw"'}/>`; }
  // 月亮
  s += `<circle cx="70" cy="70" r="34" fill="url(#moon)" style="filter:drop-shadow(0 0 18px #ffe7a8)"/><circle cx="58" cy="62" r="6" fill="#f1d58a" opacity=".6"/><circle cx="80" cy="82" r="4" fill="#f1d58a" opacity=".5"/>`;
  // 各區光暈
  [['glowC', 1], ['glowP', 4], ['glowY', 7], ['glowO', 10]].forEach(([g, k]) => { const [x, y] = n(k); s += `<ellipse cx="${x > 200 ? 90 : 310}" cy="${y}" rx="220" ry="260" fill="url(#${g})"/>`; });
  // 山丘剪影（每區底部，左右兩側）
  const hill = (y, flip, fill, h) => { const x0 = flip ? MAPW : 0, d = flip ? -1 : 1; return `<path d="M${x0},${y + 220} L${x0},${y - h} C${x0 + d * 60},${y - h - 30} ${x0 + d * 110},${y - h + 20} ${x0 + d * 170},${y - 10} C${x0 + d * 220},${y + 30} ${x0 + d * 260},${y + 120} ${x0 + d * 300},${y + 220}Z" fill="${fill}"/>`; };
  [0, 3, 6, 9].forEach((k, i) => { const y = n(k)[1] + 120; s += hill(y, i % 2, 'url(#hillA)', 50) + hill(y + 20, !(i % 2), 'url(#hillB)', 30); });
  // 燈串（兩段之間掛在空中）
  const lights = (x1, y1, x2, y2, sag) => { let o = `<path d="M${x1},${y1} Q${(x1 + x2) / 2},${y1 + sag} ${x2},${y2}" stroke="#4a4870" stroke-width="1.5" fill="none"/>`; for (let i = 1; i < 10; i++) { const t = i / 10, x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2, y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * (y1 + sag) + t * t * y2; o += `<circle cx="${x.toFixed(1)}" cy="${(y + 3).toFixed(1)}" r="3.2" fill="${C[i % 4]}" style="filter:drop-shadow(0 0 4px ${C[i % 4]})"/>`; } return o; };
  [1.5, 4.5, 7.5].forEach(k => { const y = MAPH - BOT - k * STEP; s += lights(10, y, 150, y + 10, 30) + lights(250, y + 10, 390, y, 30); });
  // 路燈與霓虹樹
  const lamp = (x, y, c) => `<g><rect x="${x - 2}" y="${y - 46}" width="4" height="46" fill="#4a4870"/><circle cx="${x}" cy="${y - 50}" r="7" fill="${c}" style="filter:drop-shadow(0 0 8px ${c})"/><ellipse cx="${x}" cy="${y}" rx="18" ry="5" fill="${c}" opacity=".18"/></g>`;
  const tree = (x, y, c) => `<g><rect x="${x - 2}" y="${y - 14}" width="4" height="14" fill="#3a2a5a"/><path d="M${x},${y - 56} L${x + 16},${y - 30} L${x + 8},${y - 30} L${x + 20},${y - 12} L${x - 20},${y - 12} L${x - 8},${y - 30} L${x - 16},${y - 30}Z" fill="#14123a" stroke="${c}" stroke-width="2.5" style="filter:drop-shadow(0 0 5px ${c})"/></g>`;
  ALL.forEach((g, k) => {
    const [x, y] = n(k); const side = x > 200 ? -1 : 1; const ox = x + side * 120;
    if (k % 3 === 1) s += tree(x > 200 ? 376 : 24, y + 50, C[ZONES.indexOf(g.zone)]);
    if (k % 3 === 2) s += lamp(Math.max(20, Math.min(380, x - side * 70)), y + 90, C[ZONES.indexOf(g.zone)]);
  });
  // ---- 摩天輪 ----
  const fw = (cx, cy, R0) => {
    let o = `<g><path d="M${cx - 44},${cy + R0 + 34} L${cx},${cy} L${cx + 44},${cy + R0 + 34}" stroke="#5a4fa0" stroke-width="7" fill="none" stroke-linejoin="round"/><rect x="${cx - 60}" y="${cy + R0 + 32}" width="120" height="10" rx="4" fill="#2c2868"/>`;
    o += `<g><circle cx="${cx}" cy="${cy}" r="${R0}" fill="none" stroke="#3ee8ff" stroke-width="4" style="filter:drop-shadow(0 0 6px #3ee8ff)"/><circle cx="${cx}" cy="${cy}" r="${R0 - 10}" fill="none" stroke="#3ee8ff" stroke-width="1.5" opacity=".6"/>`;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; o += `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(a) * R0).toFixed(1)}" y2="${(cy + Math.sin(a) * R0).toFixed(1)}" stroke="#3ee8ff" stroke-width="1.5" opacity=".7"/>`; }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; o += `<circle cx="${(cx + Math.cos(a) * R0).toFixed(1)}" cy="${(cy + Math.sin(a) * R0).toFixed(1)}" r="2.2" fill="${i % 2 ? '#fff' : '#ffd23f'}"/>`; }
    o += `</g>`;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, gx = cx + Math.cos(a) * R0, gy = cy + Math.sin(a) * R0; o += `<g><line x1="${gx.toFixed(1)}" y1="${gy.toFixed(1)}" x2="${gx.toFixed(1)}" y2="${(gy + 6).toFixed(1)}" stroke="#b4b2e0" stroke-width="1.5"/><path d="M${(gx - 9).toFixed(1)},${(gy + 8).toFixed(1)} h18 l-2,12 h-14Z" fill="${C[i % 4]}"/><rect x="${(gx - 6).toFixed(1)}" y="${(gy + 10).toFixed(1)}" width="12" height="5" rx="1" fill="#0b0a22" opacity=".55"/></g>`; }
    o += `<circle cx="${cx}" cy="${cy}" r="15" fill="#6b2a8f" stroke="#ff5ad9" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="6" fill="#ffb6ee"/></g>`;
    return o;
  };
  s += fw(n(1)[0] > 200 ? 92 : 308, n(1)[1] - 6, 62);
  // ---- 奇幻感官屋（條紋帳篷）----
  const tent = (cx, by) => {
    let o = '<g>'; const W = 120, H = 96;
    for (let i = 0; i < 8; i++) { const x1 = cx - W / 2 + i * W / 8, x2 = x1 + W / 8; o += `<path d="M${cx},${by - H} L${x1},${by} L${x2},${by}Z" fill="${i % 2 ? '#fff0fb' : '#ff5ad9'}"/>`; }
    o += `<path d="M${cx - W / 2},${by} ${Array.from({ length: 8 }, (_, i) => `q${W / 16},14 ${W / 8},0`).join(' ')}" fill="#ff5ad9" stroke="#ffd23f" stroke-width="2"/>`;
    o += `<rect x="${cx - W / 2 + 6}" y="${by + 6}" width="${W - 12}" height="56" fill="#3a0f40" stroke="#ff5ad9" stroke-width="2.5"/>`;
    o += `<path d="M${cx - 16},${by + 62} V${by + 30} Q${cx},${by + 14} ${cx + 16},${by + 30} V${by + 62}Z" fill="#ffd23f" opacity=".9"/><path d="M${cx - 16},${by + 30} Q${cx - 6},${by + 40} ${cx - 10},${by + 62} M${cx + 16},${by + 30} Q${cx + 6},${by + 40} ${cx + 10},${by + 62}" stroke="#ff5ad9" stroke-width="5" fill="none"/>`;
    [-40, 40].forEach(dx => { o += `<rect x="${cx + dx - 12}" y="${by + 16}" width="24" height="34" rx="12" fill="#bfe9ff" opacity=".8" stroke="#3ee8ff" stroke-width="2"/><path d="M${cx + dx - 6},${by + 22} l8,10" stroke="#fff" stroke-width="2.5" opacity=".8"/>`; });
    o += `<path d="M${cx},${by - H} v-24" stroke="#ffd23f" stroke-width="3"/><path d="M${cx},${by - H - 24} l22,6 l-22,6Z" fill="#3ee8ff" class="flag"/>`;
    o += `<g transform="translate(${cx},${by - H + 46})"><ellipse rx="18" ry="10" fill="#fff"/><circle r="7" fill="#3ee8ff"/><circle r="3" fill="#0b0a22"/></g></g>`;
    return o;
  };
  s += tent(n(4)[0] > 200 ? 92 : 308, n(4)[1] + 8);
  // ---- 雲霄飛車 ----
  const coaster = (cx, cy) => {
    const tr = `M${cx - 100},${cy + 60} C${cx - 50},${cy + 60} ${cx - 60},${cy - 60} ${cx},${cy - 60} C${cx + 55},${cy - 60} ${cx + 45},${cy + 20} ${cx},${cy + 20} C${cx - 45},${cy + 20} ${cx - 20},${cy + 60} ${cx + 100},${cy + 60}`;
    let o = `<g stroke="#6a5a20" stroke-width="3">${[-80, -50, -20, 10, 40, 70].map(dx => `<line x1="${cx + dx}" y1="${cy + 64}" x2="${cx + dx}" y2="${cy + 120}"/>`).join('')}<path d="M${cx - 90},${cy + 120} L${cx + 90},${cy + 120}" stroke="#4a3f15" stroke-width="5"/></g>`;
    o += `<path d="${tr}" fill="none" stroke="#ffd23f" stroke-width="9" style="filter:drop-shadow(0 0 6px #ffd23f)"/><path d="${tr}" fill="none" stroke="#3d3108" stroke-width="3" stroke-dasharray="3 7"/>`;
    o += `<g transform="translate(${cx + 52},${cy + 58})">${[0, 22, 44].map((dx, i) => `<g transform="translate(${dx},0)"><rect x="-10" y="-16" width="20" height="13" rx="4" fill="${C[(i + 1) % 4]}"/><circle cx="-3" cy="-20" r="3.5" fill="#ffe0c2"/><circle cx="4" cy="-20" r="3.5" fill="#ffe0c2"/></g>`).join('')}</g>`;
    return `<g>${o}</g>`;
  };
  s += coaster(n(7)[0] > 200 ? 110 : 290, n(7)[1] - 10);
  // ---- 自由落體塔 ----
  const tower = (cx, by) => {
    const H = 210; let o = `<g><rect x="${cx - 14}" y="${by - H}" width="28" height="${H}" fill="#2a1608" stroke="#ff8a3d" stroke-width="2.5"/>`;
    for (let y = by - H + 10; y < by - 8; y += 22) o += `<path d="M${cx - 14},${y} L${cx + 14},${y + 22} M${cx + 14},${y} L${cx - 14},${y + 22}" stroke="#ff8a3d" stroke-width="1.2" opacity=".55"/>`;
    o += `<g class="drop"><rect x="${cx - 34}" y="${by - H + 60}" width="68" height="18" rx="8" fill="#ff8a3d"/>${[-24, -8, 8, 24].map(dx => `<circle cx="${cx + dx}" cy="${by - H + 86}" r="5" fill="#ffe0c2"/><rect x="${cx + dx - 4}" y="${by - H + 78}" width="8" height="6" fill="#3ee8ff"/>`).join('')}</g>`;
    o += `<path d="M${cx - 22},${by - H} L${cx},${by - H - 30} L${cx + 22},${by - H}Z" fill="#ff8a3d"/><circle cx="${cx}" cy="${by - H - 36}" r="6" fill="#ff6b7a" class="blink"/>`;
    for (let i = 0; i < 9; i++) o += `<circle cx="${cx + (i % 2 ? 9 : -9)}" cy="${by - H + 20 + i * 21}" r="2.5" fill="${i % 3 ? '#ffd23f' : '#fff'}"/>`;
    o += `<rect x="${cx - 40}" y="${by}" width="80" height="10" rx="4" fill="#40200a" stroke="#ff8a3d" stroke-width="2"/></g>`;
    return o;
  };
  s += tower(n(10)[0] > 200 ? 84 : 316, n(10)[1] + 90);
  // ---- 區域招牌（燈泡看板）----
  ZONES.forEach((z, i) => {
    const [px, y] = n(i * 3); const w = z.name.length * 24 + 40, c = C[i];
    const sx = px < 200 ? MAPW - w / 2 - 8 : w / 2 + 8;
    let bulbs = ''; const per = 2 * (w + 44); for (let t = 0; t < per; t += 16) { let bx, by; if (t < w) { bx = -w / 2 + t; by = -22; } else if (t < w + 44) { bx = w / 2; by = -22 + (t - w); } else if (t < 2 * w + 44) { bx = w / 2 - (t - w - 44); by = 22; } else { bx = -w / 2; by = 22 - (t - 2 * w - 44); } bulbs += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="2.6" fill="${(t / 16) % 2 ? '#fff' : c}"/>`; }
    s += `<g transform="translate(${sx},${y})"><rect x="${-w / 2 + 14}" y="20" width="5" height="34" fill="#4a4870"/><rect x="${w / 2 - 19}" y="20" width="5" height="34" fill="#4a4870"/><rect x="${-w / 2}" y="-22" width="${w}" height="44" rx="10" fill="#0b0a22" stroke="${c}" stroke-width="3" style="filter:drop-shadow(0 0 10px ${c})"/><g class="bulbs">${bulbs}</g><text y="1" text-anchor="middle" dominant-baseline="central" font-size="21" font-weight="900" fill="#fff" style="filter:drop-shadow(0 0 4px ${c})">${z.name}</text></g>`;
  });
  // ---- 入口拱門與氣球 ----
  {
    const [ex, ey] = ENTRY; let bulbs = '';
    for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; bulbs += `<circle cx="${(ex + Math.cos(a) * 78).toFixed(1)}" cy="${(ey - 46 + Math.sin(a) * 46).toFixed(1)}" r="3" fill="${C[i % 4]}"/>`; }
    s += `<g><rect x="${ex - 86}" y="${ey - 50}" width="14" height="66" rx="4" fill="#2c2868" stroke="#3ee8ff" stroke-width="2"/><rect x="${ex + 72}" y="${ey - 50}" width="14" height="66" rx="4" fill="#2c2868" stroke="#3ee8ff" stroke-width="2"/><path d="M${ex - 78},${ey - 46} A78,46 0 0 1 ${ex + 78},${ey - 46}" fill="none" stroke="#3ee8ff" stroke-width="6" style="filter:drop-shadow(0 0 8px #3ee8ff)"/>${bulbs}<rect x="${ex - 52}" y="${ey - 104}" width="104" height="30" rx="8" fill="#0b0a22" stroke="#ff5ad9" stroke-width="2.5"/><text x="${ex}" y="${ey - 88}" text-anchor="middle" dominant-baseline="central" font-size="16" font-weight="900" fill="#fff">入口</text></g>`;
    const bal = (x, y, c, h) => `<g class="bob"><path d="M${x},${y + 16} q-4,${h / 2} 2,${h}" stroke="#b4b2e0" stroke-width="1" fill="none"/><ellipse cx="${x}" cy="${y}" rx="11" ry="14" fill="${c}" opacity=".9"/><ellipse cx="${x - 4}" cy="${y - 5}" rx="3" ry="4" fill="#fff" opacity=".55"/></g>`;
    s += bal(ex - 120, ey - 70, '#ff5ad9', 50) + bal(ex - 104, ey - 84, '#ffd23f', 60) + bal(ex - 134, ey - 88, '#3ee8ff', 62) + bal(ex + 124, ey - 76, '#b6ff5c', 54) + bal(ex + 140, ey - 90, '#ff8a3d', 66);
  }
  // ---- 結業城堡 ----
  {
    const [cx, cy] = CASTLE_ART;
    const turret = (x, top, w) => `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${cy + 60 - top}" fill="#2b1250" stroke="#ffd23f" stroke-width="2.5"/><path d="M${x - w / 2 - 6},${top} L${x},${top - 40} L${x + w / 2 + 6},${top}Z" fill="#ff5ad9" stroke="#ffd23f" stroke-width="2"/><path d="M${x},${top - 40} v-14" stroke="#ffd23f" stroke-width="2"/><path d="M${x},${top - 54} l14,4 l-14,4Z" fill="#3ee8ff" class="flag"/><rect x="${x - 5}" y="${top + 18}" width="10" height="14" rx="5" fill="#ffd23f"/>`;
    s += `<g style="filter:drop-shadow(0 0 12px #ffd23f88)">${turret(cx - 78, cy - 20, 30)}${turret(cx + 78, cy - 20, 30)}<rect x="${cx - 64}" y="${cy - 10}" width="128" height="70" fill="#3a1866" stroke="#ffd23f" stroke-width="2.5"/>${[-48, -24, 0, 24, 48].map(dx => `<rect x="${cx + dx - 8}" y="${cy - 20}" width="16" height="12" fill="#3a1866" stroke="#ffd23f" stroke-width="2"/>`).join('')}${turret(cx, cy - 70, 40)}<path d="M${cx - 18},${cy + 60} V${cy + 32} Q${cx},${cy + 14} ${cx + 18},${cy + 32} V${cy + 60}Z" fill="#ffd23f"/>${[-40, 40].map(dx => `<rect x="${cx + dx - 7}" y="${cy + 10}" width="14" height="18" rx="7" fill="#ffd23f" opacity=".85"/>`).join('')}</g>`;
    s += `<text x="${cx}" y="${cy - 150}" text-anchor="middle" font-size="22" font-weight="900" fill="#ffd23f" style="filter:drop-shadow(0 0 6px #ffd23f)">結業城堡</text>`;
    [[-120, -60], [116, -80], [-100, 20], [120, 10]].forEach(([dx, dy], i) => s += `<text x="${cx + dx}" y="${cy + dy}" font-size="${14 + i * 2}" fill="#ffd23f" class="tw" text-anchor="middle">✦</text>`);
  }
  return s;
}

function fireworks() {
  if (!P.av.fx) return '';
  let s = ''; const cs = ['#ff5ad9', '#3ee8ff', '#ffd23f', '#b6ff5c'];
  [[110, 70], [300, 60], [200, 30]].forEach(([x, y], i) => { s += `<g class="fw" style="animation-delay:${i * .7}s" transform="translate(${x},${y})">`; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; s += `<line x1="0" y1="0" x2="${Math.cos(a) * 26}" y2="${Math.sin(a) * 26}" stroke="${cs[(i + k) % 4]}" stroke-width="3" stroke-linecap="round"/>`; } s += '</g>'; });
  return s;
}

function mapSVG() {
  const d = catmull(ROUTE);
  let nodes = '';
  ALL.forEach((g, k) => {
    const [x, y] = nodeXY(k), open = gameOpen(k), done = P.done[g.id], st = P.stars[g.id] || 0;
    const col = g.zone.colHex, zi = ZONES.indexOf(g.zone), dark = ['#0b6f86', '#8a1d74', '#9a7400', '#a4420a'][zi];
    const w = g.name.length * 17 + 26, ly = done ? 76 : 58;
    nodes += `<g class="node${open ? '' : ' lockd'}${!done && open ? ' now' : ''}" data-k="${k}" transform="translate(${x},${y})" role="button" tabindex="0" aria-label="第 ${k + 1} 關 ${g.name}${open ? '' : '（未解鎖）'}">
      <ellipse cy="36" rx="30" ry="8" fill="#000" opacity=".4"/>
      <circle class="ring" r="40" fill="none" stroke="${col}" stroke-width="3" opacity="0"/>
      <circle cy="6" r="32" fill="${open ? dark : '#1b1a33'}"/>
      <circle r="32" fill="url(#${open ? 'nd' + zi : 'ndL'})" stroke="${open ? '#fff' : '#6a6890'}" stroke-opacity=".7" stroke-width="2.5" style="${open ? `filter:drop-shadow(0 0 ${done ? 6 : 12}px ${col})` : ''}"/>
      <ellipse cx="-10" cy="-14" rx="13" ry="7" fill="#fff" opacity="${open ? .5 : .18}" transform="rotate(-28 -10 -14)"/>
      ${open ? `<text y="2" text-anchor="middle" dominant-baseline="central" font-size="26" font-weight="900" fill="#fff" stroke="${dark}" stroke-width="5" paint-order="stroke">${k + 1}</text>` : '<g transform="translate(0,2)"><rect x="-11" y="-3" width="22" height="16" rx="4" fill="#d6d4f0"/><path d="M-6.5,-3 v-5 a6.5,6.5 0 0 1 13,0 v5" stroke="#d6d4f0" stroke-width="3.5" fill="none"/><circle cy="5" r="2.5" fill="#2c2a52"/></g>'}
      ${done ? `<g transform="translate(0,52)">${[0, 1, 2].map(i => `<text x="${(i - 1) * 20}" y="${i === 1 ? -3 : 0}" text-anchor="middle" dominant-baseline="central" font-size="${i === 1 ? 22 : 19}" fill="${i < st ? '#ffd23f' : '#3a3860'}" stroke="#0b0a22" stroke-width="3" paint-order="stroke">★</text>`).join('')}</g>` : ''}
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
    <g class="node castle${done ? ' now' : ' lockd'}" data-k="castle" transform="translate(${CASTLE_ART[0]},${CASTLE_ART[1]})" role="button" tabindex="0" aria-label="結業城堡"><rect x="-90" y="-140" width="180" height="200" fill="transparent"/></g>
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
    const rk = el('button', 'shopbtn', '排行榜'); rk.onclick = () => CLOUD.showBoard({ title: '神經遊樂園排行榜', note: '比的是星星總數（每關取最好的一次），同分先達成的排前面。', unit: '★' });
    top.querySelector('.shopbtn').before(rk);
    const bd = CLOUD.badge([KEY]); bd.style.cssText += ';position:absolute;right:12px;top:100%;margin-top:4px;color:#fff';
    top.appendChild(bd);
  }
  top.querySelector('.me').onclick = () => shop('look');
  let taps = 0; top.querySelector('h1').addEventListener('click', () => { if (++taps >= 5) { P.all = !P.all; save(); hub(); } });
  const wrap = el('main', 'mapwrap', mapSVG()); app.appendChild(wrap);
  if (P.all) wrap.appendChild(el('p', 'foot', '老師模式：所有關卡已開放（連點標題 5 次關閉）'));
  const svg = wrap.querySelector('svg');
  if (RM) svg.querySelectorAll('.flow').forEach(n => n.classList.remove('flow'));
  const av = svg.querySelector('.avatar');
  const k = curIndex();
  const place = ([x, y]) => av.setAttribute('transform', `translate(${x - 30},${y - 96})`);
  av.innerHTML = avatarSVG(P.av, 60).replace('<svg ', '<svg x="0" y="0" ');
  const target = ROUTE[k + 1]; // ROUTE[0] 是入口
  svg.querySelectorAll('.node').forEach(n => {
    const go = () => { const kk = n.dataset.k; if (kk === 'castle') { ALL.every(g => P.done[g.id]) ? cert() : toast2('完成全部 12 關，城堡就會開門！'); } else sheet(+kk); };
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

function overlay(inner) {
  const o = el('div', 'veil'); const s = el('div', 'sheet'); s.appendChild(inner); o.appendChild(s);
  o.addEventListener('click', e => { if (e.target === o) o.remove(); });
  document.body.appendChild(o); const close = () => o.remove();
  leaveFns.push(close); return close;
}

function sheet(k) {
  const g = ALL[k], open = gameOpen(k), done = P.done[g.id], st = P.stars[g.id] || 0;
  const c = el('div', '');
  c.style.setProperty('--z', g.zone.col);
  c.innerHTML = `<span class="tag">第 ${k + 1} 關｜${g.zone.name}</span><h2 class="sh">${g.name}</h2><p>${g.desc}</p><p class="stars sm">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</p>${open ? '' : `<p style="color:var(--bad);font-weight:700">先完成第 ${k} 關「${ALL[k - 1].name}」才能進來喔！</p>`}`;
  const r = el('div', 'row'); r.style.justifyContent = 'flex-end';
  const x = el('button', 'next ghost', '關閉'); r.appendChild(x);
  if (open) { const b = el('button', 'next', done ? '再玩一次' : '開始'); r.appendChild(b); b.onclick = () => { close(); enter(g); }; }
  c.appendChild(r); const close = overlay(c); x.onclick = close;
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
  const w = el('main', 'wrap stage'); app.appendChild(w);
  const c = el('div', 'card res');
  c.innerHTML = `<h2 style="font-size:32px;font-weight:900;color:var(--c1)">歡迎來到神經遊樂園！</h2><p>我是「小訊」，一顆在神經裡奔跑的訊號。<br>先幫我挑一個顏色，我們一起闖關吧！</p>`;
  const pv = el('div', 'pv', avatarSVG({ color: AV_COLORS[0][1] }, 140)); c.appendChild(pv);
  const cs = el('div', 'swatches'); let pick = AV_COLORS[0][1];
  AV_COLORS.forEach(([n, col], i) => { const b = el('button', 'sw' + (i ? '' : ' on'), `<i style="background:${col}"></i>${n}`); b.onclick = () => { pick = col; cs.querySelectorAll('.sw').forEach(x => x.classList.remove('on')); b.classList.add('on'); pv.innerHTML = avatarSVG({ color: col }, 140); }; cs.appendChild(b); });
  c.appendChild(cs);
  const go = el('button', 'next', '進入樂園'); go.style.margin = '18px auto 0'; go.onclick = () => { P.av.color = pick; save(); hub(); howto(); };
  c.appendChild(go); w.appendChild(c);
}

function shop(tab) {
  leave(); document.documentElement.style.setProperty('--z', 'var(--c3)');
  app.innerHTML = '';
  const bar = el('div', 'bar'); const back = el('button', 'back', '← 地圖'); back.onclick = () => hub();
  const coin = el('span', 'coin', `<i class="cn"></i><b>${P.coins}</b>`);
  bar.append(back, el('h3', '', '小訊商店'), coin);
  const w = el('main', 'wrap stage'); app.append(bar, w);
  let cur = tab || 'look';
  const draw = () => {
    coin.innerHTML = `<i class="cn"></i><b>${P.coins}</b>`;
    w.innerHTML = '';
    const top = el('div', 'card shoptop');
    top.innerHTML = `<div class="pv">${avatarSVG(P.av, 120)}</div><div><b>我的小訊</b><p class="note" style="margin:4px 0 8px">換顏色：</p></div>`;
    const cs = el('div', 'swatches sm');
    AV_COLORS.forEach(([n, col]) => { const b = el('button', 'sw' + (P.av.color === col ? ' on' : ''), `<i style="background:${col}"></i>${n}`); b.onclick = () => { P.av.color = col; save(); draw(); }; cs.appendChild(b); });
    top.lastElementChild.appendChild(cs);
    const inv = el('p', 'note', `技能存量：重點卡 ${P.inv.hint}、刪去法 ${P.inv.cut}、時間延長 ${P.inv.time}`);
    top.lastElementChild.appendChild(inv);
    w.appendChild(top);
    const tabs = el('div', 'tabs');
    [['look', '裝飾'], ['gear', '裝備'], ['skill', '技能']].forEach(([id, n]) => { const b = el('button', 'tabb' + (cur === id ? ' on' : ''), n); b.onclick = () => { cur = id; draw(); }; tabs.appendChild(b); });
    w.appendChild(tabs);
    if (cur === 'skill') w.appendChild(el('p', 'note', '技能可以幫你學習，但用了技能的那一題，不算「第一次就答對」。'));
    const grid = el('div', 'shopgrid');
    SHOP.filter(it => it.cat === cur).forEach(it => {
      const own = !!P.own[it.id], worn = it.slot && (P.av[it.slot] === it.id || (it.slot === 'fx' && P.av.fx === it.id));
      const card = el('div', 'item' + (worn ? ' on' : ''));
      const pv = it.cat === 'skill' ? `<div class="skicon">${{ hint: '提', cut: '刪', time: '時' }[it.skill]}</div>` : it.slot === 'fx' ? `<div class="pv"><svg viewBox="-40 -40 80 80" width="80" height="80">${[0,1,2,3,4,5,6,7,8,9].map(k => `<line x2="${Math.cos(k * .628) * 30}" y2="${Math.sin(k * .628) * 30}" stroke="${['#ff5ad9', '#3ee8ff', '#ffd23f', '#b6ff5c'][k % 4]}" stroke-width="4" stroke-linecap="round"/>`).join('')}</svg></div>` : `<div class="pv">${avatarSVG(Object.assign({}, P.av, { [it.slot]: it.slot === 'wings' ? 1 : it.id }), 80)}</div>`;
      card.innerHTML = `${pv}<b>${it.name}</b>${it.note ? `<small>${it.note}</small>` : ''}`;
      const b = el('button', 'buy');
      if (it.cat === 'skill') { b.innerHTML = `<i class="cn"></i>${it.price}　買 1 個`; b.disabled = P.coins < it.price; b.onclick = () => { P.coins -= it.price; P.inv[it.skill]++; save(); draw(); }; }
      else if (!own) { b.innerHTML = `<i class="cn"></i>${it.price}`; b.disabled = P.coins < it.price; b.onclick = () => { P.coins -= it.price; P.own[it.id] = 1; P.av[it.slot] = it.slot === 'wings' ? 1 : it.id; save(); draw(); }; }
      else { b.textContent = worn ? '卸下' : '穿戴'; b.onclick = () => { P.av[it.slot] = worn ? null : (it.slot === 'wings' ? 1 : it.id); save(); draw(); }; }
      card.appendChild(b); grid.appendChild(card);
    });
    w.appendChild(grid);
    w.appendChild(el('p', 'note', '答題賺神經幣：第一次就答對 +2（重玩 +1），每拿到一顆新的星星 +10。'));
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
    const x = el('button', 'next', '知道了'); d.appendChild(x); const close = overlay(d); x.onclick = close;
  });
  if (opts.cut) add('cut', '刪去法', b => { if (!opts.cut()) { P.inv.cut++; save(); } b.disabled = true; });
  if (bar.children.length) c.appendChild(bar);
}



/* ---------- 重點卡的圖解 ---------- */
const flow = (arr, hi) => `<div class="flowc">${arr.map((t, i) => `${i ? '<span class="fa">➜</span>' : ''}<span class="fc${hi && hi.includes(i) ? ' hi' : ''}">${t}</span>`).join('')}</div>`;
function labeledFig(fig, list) {
  const F = FIGS[fig]; let l = '';
  for (const [id, name] of list) { const [x, y, lx, ly] = F.hs[id]; const w = name.length * 19 + 22; l += `<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="#4dffa6" stroke-width="2" stroke-dasharray="4 4"/><circle cx="${x}" cy="${y}" r="6" fill="#4dffa6"/><g class="lbl" transform="translate(${lx},${ly})"><rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="17"/><text>${name}</text></g>`; }
  return `<svg viewBox="${F.vb}" role="img">${F.art}${l}</svg>`;
}
const stick = a => { const r = a * Math.PI / 180; return `<svg viewBox="0 0 60 70" width="54"><rect width="60" height="70" rx="6" fill="#fff"/><g stroke="#222" stroke-width="4" stroke-linecap="round" fill="none"><circle cx="30" cy="16" r="7"/><line x1="30" y1="23" x2="30" y2="44"/><line x1="30" y1="44" x2="${30 + Math.sin(r) * 16}" y2="${44 + Math.cos(r) * 16}"/><line x1="30" y1="44" x2="${30 - Math.sin(r) * 16}" y2="${44 + Math.cos(r) * 16}"/></g></svg>`; };
const INFOFIG = {
  g1: () => flow(['刺激', '受器', '神經系統', '動器', '反應'], [1, 3]) + `<div class="twoc"><div><b>受器</b>眼、耳、鼻、舌、皮膚</div><div><b>動器</b>肌肉（動作）<br>腺體（分泌）</div></div>`,
  g2: () => labeledFig('neuron', [['body', '細胞本體'], ['nuc', '細胞核'], ['fib', '神經纖維']]),
  g3: () => labeledFig('brain', [['cer', '大腦'], ['cbl', '小腦'], ['stem', '腦幹'], ['sc', '脊髓']]),
  g4: () => `<div class="twoc"><div><b>正片後像</b><span class="strip">${[30, 0, -30].map(stick).join('')}</span>快速翻動，看起來像在動</div><div><b>負片後像</b><span class="strip"><i class="dotc" style="background:#e8132b"></i>➜<i class="dotc" style="background:#7fe8e0"></i></span>盯久了，看到不同顏色</div></div>`,
  g5: () => '<div class="basins"><div class="basin a">A<small>35～40℃</small></div><div class="basin b">B<small>20～25℃</small></div><div class="basin c">C<small>10～15℃</small></div></div><p class="note" style="text-align:center">右手泡 A、左手泡 C，3 分鐘後一起放進 B</p>',
  g6: () => `<div class="twoc"><div><b>剛下水</b>好冷！</div><div><b>過一陣子</b>不覺得冷了</div></div><p class="note" style="text-align:center">同樣的刺激一直持續，感覺就變弱</p>`,
  g7: () => `<p class="fl">意識行為（經過大腦）</p>${flow(['受器', '感覺神經元', '大腦', '運動神經元', '動器'], [2])}<p class="fl">反射作用（不經大腦）</p>${flow(['受器', '感覺神經元', '脊髓或腦幹', '運動神經元', '動器'], [2])}`,
  g10: () => `<div class="fourc">${[['脊髓', '縮手、膝跳'], ['腦幹', '眨眼、心跳、呼吸'], ['小腦', '平衡、協調'], ['大腦', '思考、判斷、記憶']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div>`,
  g11: () => `<svg viewBox="0 0 300 150" role="img" aria-label="接尺示意圖"><rect x="120" y="10" width="40" height="110" rx="5" fill="#ffd23f"/>${[0, 1, 2, 3, 4, 5].map(i => `<line x1="120" x2="132" y1="${20 + i * 18}" y2="${20 + i * 18}" stroke="#3a2a00" stroke-width="2"/>`).join('')}<rect x="95" y="112" width="90" height="16" rx="8" fill="none" stroke="#3ee8ff" stroke-width="3"/><path d="M200,20 v90" stroke="#ff8a3d" stroke-width="3" marker-end="url(#ah)"/><defs><marker id="ah" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8Z" fill="#ff8a3d"/></marker></defs><text x="212" y="60" fill="#f1f0ff" font-size="15">滑落距離</text><text x="212" y="82" fill="#ff8a3d" font-size="15" font-weight="700">越短越快</text></svg>`,
  g12: () => `<svg viewBox="0 0 320 110" role="img" aria-label="反應距離示意圖"><rect width="320" height="110" rx="12" fill="#15133a"/><line x1="0" y1="62" x2="320" y2="62" stroke="#ffffff44" stroke-width="3" stroke-dasharray="10 8"/><rect x="20" y="40" width="44" height="18" rx="6" fill="#3ee8ff"/><rect x="250" y="40" width="44" height="18" rx="6" fill="#b4b2e0"/><rect x="250" y="44" width="6" height="8" fill="#ff3b3b"/><path d="M64,86 H200" stroke="#ff8a3d" stroke-width="3"/><path d="M64,80 v12 M200,80 v12" stroke="#ff8a3d" stroke-width="3"/><text x="132" y="104" fill="#ff8a3d" font-size="14" text-anchor="middle" font-weight="700">反應時間內車子前進的距離</text><text x="272" y="30" fill="#ff6b7a" font-size="13" text-anchor="middle">煞車燈亮</text></svg>`
};
INFOFIG.g8 = INFOFIG.g9 = INFOFIG.g7;

/* ---------- 怎麼玩 ---------- */
function howto() {
  const node = (c, n, lock, star) => `<g transform="translate(${n})"><circle cy="5" r="26" fill="#0b0a22"/><circle r="26" fill="${lock ? '#4a4870' : c}" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>${lock ? '<rect x="-9" y="-4" width="18" height="13" rx="3" fill="#d6d4f0"/><path d="M-5,-4 v-4 a5,5 0 0 1 10,0 v4" stroke="#d6d4f0" stroke-width="3" fill="none"/>' : `<text text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="900" fill="#fff" stroke="#0b0a22" stroke-width="4" paint-order="stroke">${star}</text>`}</g>`;
  const pages = [
    `<h2 class="sh">在地圖上闖關</h2><svg viewBox="0 0 320 120" role="img" aria-label="地圖關卡示意"><path d="M40,90 C100,20 200,110 280,40" stroke="#ff5ad9" stroke-width="6" fill="none"/>${node('#3ee8ff', '40,90', 0, 1)}${node('#3ee8ff', '160,66', 0, 2)}${node('#3ee8ff', '280,40', 1)}<text x="40" y="128" fill="#ffd23f" font-size="16" text-anchor="middle">★★★</text><g transform="translate(160,22)">${avatarSVG(P.av, 0).replace(/<svg[^>]*>/, '<g transform="scale(.45)">').replace('</svg>', '</g>')}</g></svg><p>點發光的關卡開始玩。過關後，下一關才會打開，小訊也會跑過去。</p>`,
    `<h2 class="sh">拿星星、賺神經幣</h2><p class="big2"><span style="color:#ffd23f">★★★</span>　<i class="cn" style="width:30px;height:30px"></i></p><p>第一次就答對越多，星星越多。第一次就答對一題 +2 神經幣，拿到新的星星每顆 +10。</p>`,
    `<h2 class="sh">到商店打扮小訊</h2><div class="pv">${avatarSVG(Object.assign({}, P.av, { hat: 'hat_crown', wings: 1 }), 110)}</div><p>神經幣可以買帽子、翅膀、滑板，還有「重點卡、刪去法、時間延長」三種技能。</p>`,
    `<h2 class="sh">答錯沒關係</h2><p>答錯可以再試一次，也會看到說明。用了技能的那一題，就不算「第一次就答對」。</p><p>右上角的 <b>?</b> 可以再看一次這個說明。</p>`
  ];
  const d = el('div', 'howto'); d.style.setProperty('--z', 'var(--c1)'); const close = overlay(d); pager(d, pages, '開始闖關！', () => close());
}

/* ---------- 遊戲流程 ---------- */
function play(g) {
  leave(); document.documentElement.style.setProperty('--z', g.zone.col);
  app.innerHTML = '';
  const bar = el('div', 'bar'); const back = el('button', 'back', '← 地圖');
  back.onclick = () => hub();
  bar.append(back, el('h3', '', g.name), el('div', 'prog', '<i></i>'));
  const w = el('main', 'wrap stage'); app.append(bar, w);
  const steps = g.steps; let i = 0, got = 0, tot = 0, earn = 0; const miss = [];
  const wasDone = !!P.done[g.id], k = ALL.indexOf(g);
  const ctx = {
    game: g,
    score: (ok, why) => { tot++; if (ok) { got++; earn += wasDone ? 1 : 2; } else miss.push(why); },
    done: () => { leave(); i++; i < steps.length ? show() : result(); },
    onLeave: f => leaveFns.push(f)
  };
  const show = () => {
    w.innerHTML = ''; bar.querySelector('.prog i').style.width = (i / steps.length * 100) + '%';
    R[steps[i].t](w, steps[i], ctx); window.scrollTo(0, 0);
  };
  const result = () => {
    bar.querySelector('.prog i').style.width = '100%';
    const pct = tot ? got / tot : 1; const st = pct >= .9 ? 3 : pct >= .7 ? 2 : 1;
    const old = P.stars[g.id] || 0, bonus = Math.max(0, st - old) * 10;
    P.done[g.id] = true; P.stars[g.id] = Math.max(old, st); P.coins = (P.coins || 0) + earn + bonus; save();
    if (CLOUD) CLOUD.submitScore(totalStars(), 0);
    const unlocked = !wasDone && k < ALL.length - 1 ? `第 ${k + 2} 關「${ALL[k + 1].name}」` : !wasDone ? '結業城堡' : '';
    w.innerHTML = '';
    const c = el('div', 'card res', `<div class="stars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div><h2 style="font-size:28px;font-weight:900;margin:8px 0">${g.name} 完成！</h2><p>第一次就答對 ${got} / ${tot} 題</p><p class="gain">獲得神經幣 +${earn + bonus}${bonus ? `（含新星星獎勵 ${bonus}）` : ''}</p>${unlocked ? `<p style="color:var(--c3);font-weight:900">解鎖：${unlocked}！</p>` : ''}`);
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
    const r = el('div', 'row'); r.style.justifyContent = 'flex-end';
    const again = el('button', 'next ghost', '再玩一次'); again.onclick = () => play(g);
    const home = el('button', 'next', '回到地圖'); home.onclick = () => hub(wasDone ? null : k);
    r.append(again, home); c.appendChild(r); w.appendChild(c);
  };
  show();
}

function cert() {
  leave(); document.documentElement.style.setProperty('--z', 'var(--c3)');
  app.innerHTML = '';
  const bar = el('div', 'bar'); const back = el('button', 'back', '← 地圖'); back.onclick = () => hub();
  bar.append(back, el('h3', '', '結業證書')); const w = el('main', 'wrap stage'); app.append(bar, w);
  const form = el('div', 'card', `<p class="q">輸入你的班級、座號和姓名，產生結業證書，再截圖交給老師。</p><input class="field" id="cls" placeholder="班級，例如 701" autocomplete="off"><input class="field" id="num" placeholder="座號" inputmode="numeric" autocomplete="off"><input class="field" id="nm" placeholder="姓名" autocomplete="off">`);
  const go = el('button', 'next', '產生證書'); form.appendChild(go); w.appendChild(form);
  try { const s = JSON.parse(localStorage.getItem(KEY + '.who') || '{}'); ['cls', 'num', 'nm'].forEach(k => { if (s[k]) form.querySelector('#' + k).value = s[k]; }); } catch (e) {}
  const cw = CLOUD && CLOUD.who();
  if (cw) { if (!form.querySelector('#cls').value) form.querySelector('#cls').value = cw.cls; if (!form.querySelector('#num').value) form.querySelector('#num').value = cw.seat; }
  go.onclick = () => {
    const v = k => form.querySelector('#' + k).value.trim();
    const who = { cls: v('cls'), num: v('num'), nm: v('nm') };
    if (!who.nm) { feedback(form, false, '請輸入姓名', ''); return; }
    try { localStorage.setItem(KEY + '.who', JSON.stringify(who)); } catch (e) {}
    const total = ALL.reduce((a, g) => a + (P.stars[g.id] || 0), 0);
    const d = new Date(); const ds = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
    const c = el('div', 'cert');
    const esc = t => t.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    c.innerHTML = `<h2>神經遊樂園 結業證書</h2><p class="nm">${esc(who.cls)} 班 ${esc(who.num)} 號 ${esc(who.nm)}</p><p>完成國中自然 4‧1 神經系統全部 12 關</p><div class="stars">★ ${total} / ${ALL.length * 3}</div><p class="note" style="color:var(--ink)">${ALL.map(g => `${g.name} ${'★'.repeat(P.stars[g.id] || 0)}`).join('　')}</p><p>${ds}</p>`;
    w.innerHTML = ''; w.appendChild(c);
    const r = el('div', 'row'); r.style.justifyContent = 'flex-end';
    const home = el('button', 'next', '回到地圖'); home.onclick = () => hub(); r.appendChild(home); w.appendChild(r);
  };
}

if (CLOUD) {
  // 登入後用合併好的存檔；沒有雲端存檔且本機是別人的，就從頭開始
  CLOUD.start({ title: '登入神經遊樂園', board: true, local: localStorage.getItem(KEY) ? P : null, merge: mergeP }).then(r => {
    if (r.who) { P = Object.assign(P0(), r.data || {}); save(); if (totalStars()) CLOUD.submitScore(totalStars(), 0); }
    hub();
  }).catch(() => hub());
} else hub();
})();
