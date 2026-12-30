// 呼吸運動模型：胸腔動畫取自「轉大人任務」（growth/game.js 的 chestSVG、setChest），獨立成一頁，不用登入、不存紀錄。
const $ = q => document.querySelector(q);
function chestSVG() {
  const uid = 'c' + Math.random().toString(36).slice(2, 7);
  const ribs = [0, 1, 2, 3, 4, 5].map(i => ['L', 'R'].map(sd => `<g class="rib" data-i="${i}" data-s="${sd}"><path class="rb-o" d=""/><path class="rb-i" d=""/><path class="rb-c" d=""/></g>`).join('')).join('');
  const parts = [...Array(8)].map((_, i) => `<circle class="air-p" data-k="${i}" r="3.2" cx="160" cy="0"/>`).join('');
  return `<svg viewBox="-40 0 400 380" class="chest" role="img" aria-label="胸腔示意圖：肋骨、肺、橫膈">
    <defs>
      <radialGradient id="${uid}bg" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#fff8ef"/><stop offset="1" stop-color="#f1e2d0"/></radialGradient>
      <linearGradient id="${uid}skin" x1="0" x2="1"><stop offset="0" stop-color="#f3c9a8"/><stop offset=".5" stop-color="#fbe0c9"/><stop offset="1" stop-color="#f0c3a0"/></linearGradient>
      <radialGradient id="${uid}lung" cx="45%" cy="35%" r="75%"><stop offset="0" stop-color="#ffc3cc"/><stop offset=".55" stop-color="#f08aa0"/><stop offset="1" stop-color="#c95774"/></radialGradient>
      <linearGradient id="${uid}bone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e6d6bb"/></linearGradient>
      <linearGradient id="${uid}dia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2735f"/><stop offset="1" stop-color="#a8402f"/></linearGradient>
      <radialGradient id="${uid}heart" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e86a5c"/><stop offset="1" stop-color="#9e2b25"/></radialGradient>
      <filter id="${uid}sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#5a3a2a" flood-opacity=".28"/></filter>
      <clipPath id="${uid}clip"><path class="above" d=""/></clipPath>
    </defs>
    <rect x="-40" width="400" height="380" rx="14" fill="url(#${uid}bg)"/>
    <path d="M128 6 L128 40 Q70 48 46 78 Q28 104 26 160 L24 352 L296 352 L294 160 Q292 104 274 78 Q250 48 192 40 L192 6 Z" fill="url(#${uid}skin)" stroke="#b98a6a" stroke-width="2.5" filter="url(#${uid}sh)"/>
    <path d="M52 96 Q160 74 268 96 L268 300 Q160 330 52 300 Z" fill="#7a4b4b" opacity=".12"/>
    <g clip-path="url(#${uid}clip)"><g class="lungs" filter="url(#${uid}sh)">
      <path d="M146 112 Q120 98 102 110 Q72 132 66 190 Q60 252 72 294 Q112 266 146 262 Q150 230 148 200 Z" fill="url(#${uid}lung)" stroke="#8e3550" stroke-width="2.5"/>
      <path d="M174 112 Q200 98 218 110 Q248 132 254 190 Q260 252 248 294 Q210 266 186 264 Q176 256 184 246 Q170 236 172 200 Z" fill="url(#${uid}lung)" stroke="#8e3550" stroke-width="2.5"/>
      <g fill="none" stroke="#fbd3da" stroke-width="2" stroke-linecap="round" opacity=".85">
        <path d="M146 150 Q120 170 100 200 M124 168 Q118 200 110 238 M108 196 Q90 210 84 236 M134 190 Q130 230 124 262"/>
        <path d="M174 150 Q200 170 220 200 M196 168 Q202 200 210 238 M212 196 Q230 210 236 236 M186 190 Q190 228 200 258"/>
      </g>
      <path d="M86 150 Q100 162 104 182 M234 150 Q220 162 216 182" stroke="#b9506c" stroke-width="1.5" fill="none" opacity=".6"/>
    </g></g>
    <g class="trachea">
      <path d="M150 6 L150 132 Q146 144 132 152 M170 6 L170 132 Q174 144 188 152" fill="none" stroke="#c98d86" stroke-width="3"/>
      <path d="M150 6 L170 6 L170 132 Q174 144 188 152 L184 158 Q168 148 160 140 Q152 148 136 158 L132 152 Q146 144 150 132 Z" fill="#f2c4bc"/>
      ${[16, 30, 44, 58, 72, 86, 100, 114].map(y => `<path d="M151 ${y} Q160 ${y + 4} 169 ${y}" stroke="#d9a29a" stroke-width="2.5" fill="none"/>`).join('')}
      ${parts}
    </g>
    <path class="heart" d="M160 176 Q186 168 196 190 Q204 222 178 246 Q164 256 156 244 Q142 222 148 196 Q150 180 160 176 Z" fill="url(#${uid}heart)" stroke="#6e1f1a" stroke-width="2" opacity=".92"/>
    <g class="ribs">${ribs}</g>
    <path d="M154 116 L166 116 L168 232 Q160 244 152 232 Z" fill="url(#${uid}bone)" stroke="#a89474" stroke-width="2"/>
    <path class="diaph" id="diaph" d="" fill="url(#${uid}dia)" stroke="#7d2a1f" stroke-width="2"/>
    <g class="lbls">
      <path d="M2 190 L84 190" stroke="#4a4060" stroke-width="1.5"/><text x="-2" y="195" class="ctl" text-anchor="end">肺</text>
      <path d="M306 160 L246 160" stroke="#4a4060" stroke-width="1.5"/><text x="310" y="165" class="ctl">肋骨</text>
      <path d="M204 24 L172 40" stroke="#4a4060" stroke-width="1.5"/><text x="206" y="28" class="ctl">氣管</text>
      <path d="M306 316 L264 316" stroke="#4a4060" stroke-width="1.5"/><text x="310" y="321" class="ctl" style="fill:#a8402f">橫膈</text>
    </g>
    <g class="pbadge" id="pbo" opacity="0"><rect x="-30" y="10" width="112" height="46" rx="8" stroke="#2a2238" stroke-width="2.5"/><text x="26" y="28" text-anchor="middle" class="pbt">外界空氣</text><text x="26" y="49" text-anchor="middle" class="pbv" id="pbov"></text></g>
    <g class="pbadge" id="pbi" opacity="0"><rect x="58" y="196" width="88" height="46" rx="8" stroke="#2a2238" stroke-width="2.5"/><text x="102" y="214" text-anchor="middle" class="pbt">肺內</text><text x="102" y="235" text-anchor="middle" class="pbv" id="pbiv"></text></g>
    <text id="pflow" x="134" y="92" text-anchor="end" class="pfl" opacity="0"></text>
    <g id="phint" opacity="0"><rect x="34" y="352" width="252" height="26" rx="13" fill="#ffd27a" stroke="#2a2238" stroke-width="2"/><text x="160" y="371" text-anchor="middle" class="pht">氣體由 壓力大 → 壓力小</text></g>
  </svg>`;
}
function setChest(root, a, labels) {
  // a：0＝呼氣完、1＝吸氣完
  if (!root.querySelector('#diaph')) return;
  root.querySelectorAll('.rib').forEach(g => {
    const i = +g.dataset.i, sd = g.dataset.s === 'L' ? -1 : 1;
    const y0 = 122 + i * 24 - a * (4 + i * 1.6), w = 74 + i * 6 + a * (6 + i), drop = 26 + i * 3 - a * (8 + i * 1.5);
    const sx = 160 + sd * 8, ex = 160 + sd * w, cx1 = 160 + sd * (w * .45), cx2 = 160 + sd * (w + 10);
    const d = `M${sx} ${y0} C${cx1} ${y0 - 16} ${cx2} ${y0 - 6} ${ex} ${y0 + drop}`;
    g.querySelector('.rb-o').setAttribute('d', d); g.querySelector('.rb-i').setAttribute('d', d);
    g.querySelector('.rb-c').setAttribute('d', `M${sx} ${y0} L${160 + sd * 26} ${y0 - 3}`);
  });
  const dy = 296 + a * 32, sy = 304 + a * 10;
  root.querySelector('#diaph').setAttribute('d', `M50 ${sy} C90 ${dy - 70} 140 ${dy - 46} 160 ${dy - 30} C180 ${dy - 46} 230 ${dy - 70} 270 ${sy} L270 ${sy + 12} C230 ${dy - 56} 180 ${dy - 34} 160 ${dy - 18} C140 ${dy - 34} 90 ${dy - 56} 50 ${sy + 12} Z`);
  // 肺只畫在橫膈上方
  root.querySelector('.above').setAttribute('d', `M-40 0 L-40 ${sy + 6} L50 ${sy + 6} C90 ${dy - 63} 140 ${dy - 40} 160 ${dy - 24} C180 ${dy - 40} 230 ${dy - 63} 270 ${sy + 6} L360 ${sy + 6} L360 0 Z`);
  root.querySelector('.lungs').setAttribute('transform', `translate(160 104) scale(${1 + a * .07} ${1 + a * .18}) translate(-160 -104)`);
  root.querySelector('.heart').setAttribute('transform', `translate(0 ${a * 8})`);
  const inh = labels === 'in', exh = labels === 'out', ph = (performance.now() / 900) % 1;
  root.querySelectorAll('.air-p').forEach(p => {
    const k = +p.dataset.k, f = ((k / 8) + (inh ? ph : -ph) + 2) % 1;
    p.setAttribute('cy', 4 + f * 124); p.setAttribute('cx', 160 + Math.sin(k * 2.1) * 4);
    p.style.opacity = inh || exh ? .9 : 0;
  });
  const on = inh || exh, BIG = '#ffd6cc', SMALL = '#cfe2ff';
  ['#pbo', '#pbi', '#pflow', '#phint'].forEach(q => root.querySelector(q).setAttribute('opacity', on ? 1 : 0));
  if (on) {
    root.querySelector('#pbo rect').setAttribute('fill', inh ? BIG : SMALL); root.querySelector('#pbov').textContent = inh ? '氣壓較大' : '氣壓較小';
    root.querySelector('#pbi rect').setAttribute('fill', inh ? SMALL : BIG); root.querySelector('#pbiv').textContent = inh ? '氣壓較小' : '氣壓較大';
    root.querySelector('#pflow').textContent = inh ? '空氣流入 ↓' : '氣體排出 ↑';
  }
}

// n：吸氣、e：呼氣（和轉大人任務的 BREATH_ROWS 相同）
const ROWS = [
  { k: '肋骨', n: '上舉', e: '下降' },
  { k: '橫膈', n: '下降', e: '上升' },
  { k: '胸腔體積', n: '變大', e: '變小' },
  { k: '肺內壓力', n: '變小', e: '變大' },
  { k: '氣體流動', n: '流入肺', e: '排出肺' },
];
const WHY = {
  in: '吸氣時胸腔變大，肺內壓力變小，空氣才會流進來。',
  out: '呼氣時胸腔變小，肺內壓力變大，氣體被擠出去。',
};
const MOVE = 1800, HOLD = 1100, REST = 500; // 毫秒：動作、停在最後、回到開頭
const box = $('#model'), panel = $('#panel');
box.innerHTML = chestSVG();
setChest(box, 0, '');

let mode = '', t0 = 0, raf = 0, checked = false, pick = {};
// 一直重播同一個動作，直到按另一個按鈕
function frame(now) {
  const t = (now - t0) % (MOVE + HOLD + REST), ease = (1 - Math.cos(Math.min(1, t / MOVE) * Math.PI)) / 2;
  const rest = t > MOVE + HOLD, p = rest ? 0 : ease;
  setChest(box, mode === 'in' ? p : 1 - p, rest ? '' : mode);
  raf = requestAnimationFrame(frame);
}
function play(k) {
  const fresh = k !== mode || checked;
  mode = k; t0 = performance.now();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  $('#bin').setAttribute('aria-pressed', k === 'in'); $('#bout').setAttribute('aria-pressed', k === 'out');
  if (fresh) ask();
}
function ask() {
  checked = false; pick = {};
  panel.innerHTML = `<h2>${mode === 'in' ? '吸氣' : '呼氣'}時，每一項怎麼變化？</h2><ul>` + ROWS.map((r, i) => {
    const o = Math.random() < .5 ? [r.n, r.e] : [r.e, r.n];
    return `<li data-i="${i}"><span>${r.k}</span>${o.map(v => `<button class="pill" aria-pressed="false">${v}</button>`).join('')}</li>`;
  }).join('') + '</ul><div id="foot"><p>看著模型，每一項選一個答案。</p></div>';
  panel.querySelectorAll('.pill').forEach(b => b.onclick = () => {
    if (checked) return;
    const li = b.closest('li');
    li.querySelectorAll('.pill').forEach(x => x.setAttribute('aria-pressed', x === b));
    pick[li.dataset.i] = b.textContent;
    if (Object.keys(pick).length === ROWS.length && !$('#check')) {
      $('#foot').innerHTML = '<button class="btn" id="check">檢查答案</button>';
      $('#check').onclick = check;
    }
  });
}
function check() {
  checked = true;
  let good = 0;
  panel.querySelectorAll('li').forEach(li => {
    const ans = ROWS[li.dataset.i][mode === 'in' ? 'n' : 'e'];
    if (pick[li.dataset.i] === ans) good++;
    li.querySelectorAll('.pill').forEach(x => {
      x.disabled = true;
      if (x.textContent === ans) x.classList.add('right');
      else if (x.getAttribute('aria-pressed') === 'true') x.classList.add('wrong');
    });
  });
  const all = good === ROWS.length;
  $('#foot').innerHTML = `<p role="status"><b class="${all ? 'ok' : 'no'}">${all ? '全部正確！' : `答對 ${good}／${ROWS.length}，綠色是正確答案。`}</b><br>${WHY[mode]}</p>`;
}
$('#bin').onclick = () => play('in');
$('#bout').onclick = () => play('out');
