/* 人體 RPG：轉大人任務（原名成長人生）：遊戲引擎 */
{
const D = window.GAME_DATA;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let KEY = 'growth-rpg-v1';
const W = 14, H = 10;
const SOLID = new Set(['#', 'T', 'B', 'S', 'D', 'K', 'W', '~', 'M', 'C', 'P', '+', 'L', 'N', 'E', 'O', 'G', 'H', 'V', 'Y', 'J', 'Q', 'Z']);
const STATN = { fit: '體能', react: '反應力', focus: '專注力', sugar: '血糖穩定', calm: '抗壓力' };

let S = null;           // 存檔狀態
let busy = false;       // 事件進行中
let player = { x: 0, y: 0, fx: 0, fy: 0, dir: 'down', path: [], step: 0, onArrive: null };
let tick = 0;

/* ---------- 存檔 ---------- */
const CLOUD = window.BioCloud || null;
if (CLOUD) CLOUD.init('growth');
function save() { if (CLOUD && !S.test) CLOUD.save(S); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 無法存檔時照常遊戲 */ } }
// 刪除進度重來：雲端也標記為空白，避免換平板又讀回舊進度
function wipe() {
  try { localStorage.removeItem(KEY); } catch (e) {}
  if (CLOUD && CLOUD.who() && !(S && S.test)) { CLOUD.save({ v: 0 }); CLOUD.flush().then(() => location.reload(), () => location.reload()); } else location.reload();
}
// 存檔版本：v3 在第 5 站插入「自然課」，舊存檔的站號往後移一格
function migrate(s) { if (!s) return null; if (s.v === 2) { if (s.stage >= 5) s.stage++; s.v = 3; } return s.v === 3 ? s : null; }
function load() { try { return migrate(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } }

function newState(name, g, look) {
  return {
    v: 3, name, g, look, fam: Math.round(Math.random() * 8 - 4),
    stats: { h: 0, fit: 5, react: 5, focus: 5, sugar: 5, calm: 5 },
    xp: 0, stage: 0, done: {}, cards: [], skills: [], rec: {}, ruler: null, life: [], pos: null, finished: false, hp: 5, wb: [], food: {}, combo: 0,
  };
}

/* ---------- 文字 ---------- */
const other = () => (S.g === 'm' ? '女' : '男');
const fill = t => String(t || '').replace(/\{name\}/g, S.name).replace(/\{other\}/g, other());
const skillName = id => { const k = D.SKILLS[id]; return id === 'sex' ? k[S.g] : k.n; };
const glandName = id => { const k = D.SKILLS[id]; return id === 'sex' ? k['g' + S.g] : k.g; };

/* ---------- 身高與等級 ---------- */
const RATIO = { m: { 0: .29, 2: .51, 9: .78, 12: .87, 13: .92, 14: .95, 15: .97, 16: .985, 18: 1, 20: 1 },
                f: { 0: .31, 2: .54, 9: .83, 12: .94, 13: .96, 14: .98, 15: .99, 16: 1, 18: 1, 20: 1 } };
function adultH() { return (S.g === 'm' ? 171 : 159) + S.fam + Math.max(-3, Math.min(6, S.stats.h)); }
function heightAt(age) { return Math.round(adultH() * RATIO[S.g][age]); }
// 升等越來越難：從第 n 級升到 n+1 級需要 40 + 15×(n−1) XP
const lvCost = n => 40 + 15 * (n - 1);
const lvInfo = () => { let lv = 1, rest = S.xp; while (rest >= lvCost(lv)) { rest -= lvCost(lv); lv++; } return { lv, rest, need: lvCost(lv) }; };
const level = () => lvInfo().lv;
/* 升級獎勵：稱號＋角色配件（只改外觀，不影響答題） */
const RANKS = [
  { lv: 1, t: '新生寶寶' },
  { lv: 2, t: '好奇寶寶', acc: 'clip', an: '髮飾' },
  { lv: 3, t: '反射小學徒', acc: 'scarf', an: '圍巾' },
  { lv: 4, t: '神經探險家', acc: 'cap', an: '帽子' },
  { lv: 5, t: '激素見習生', acc: 'badge', an: '徽章' },
  { lv: 6, t: '腺體收藏家', acc: 'cape', an: '披風' },
  { lv: 7, t: '血糖調控師' },
  { lv: 8, t: '恆定守護者', acc: 'crown', an: '王冠' },
  { lv: 10, t: '身體指揮官' },
  { lv: 12, t: '人體博士', acc: 'mortar', an: '博士帽' },
];
const rankOf = lv => RANKS.filter(r => r.lv <= lv).pop();
const nextRank = lv => RANKS.find(r => r.lv > lv);
const accOf = lv => RANKS.filter(r => r.lv <= lv && r.acc).map(r => r.acc);
const ACC = {
  clip:   { n: '髮飾', vs: ['髮箍', '愛心夾', '蝴蝶結'] },
  scarf:  { n: '圍巾', vs: ['紅色', '藍色', '綠色'] },
  cap:    { n: '帽子', hat: 1, vs: ['探險帽', '毛帽', '草帽'] },
  badge:  { n: '徽章', vs: ['橘色', '藍色', '綠色'] },
  cape:   { n: '披風', vs: ['紅色', '紫色', '藍色'] },
  crown:  { n: '王冠', hat: 1, vs: ['金色王冠', '銀色王冠', '花圈'] },
  mortar: { n: '博士帽', hat: 1, vs: ['黑色', '藍色', '紅色'] },
  glasses: { n: '眼鏡', hidden: 1, vs: ['圓框眼鏡', '墨鏡', '愛心眼鏡'] },
};
// 衣櫃狀態：S.wear[k] = { v: 樣式, on: 有沒有戴 }；帽子一次只戴一頂（S.hat）
function wearInit() {
  S.wear = S.wear || {}; S.pendAcc = S.pendAcc || [];
  for (const k of accOf(level())) if (!S.wear[k]) { S.wear[k] = { v: 0, on: true }; if (ACC[k].hat) S.hat = k; }
  if (S.hat === undefined) S.hat = '';
}
function wornAcc() {
  wearInit();
  const ks = accOf(level()); if (S.hid && S.hid.length && S.wear.glasses) ks.push('glasses');
  return ks.filter(k => ACC[k].hat ? S.hat === k : S.wear[k].on).map(k => ({ k, v: S.wear[k].v }));
}
const clampStat = v => Math.max(0, Math.min(10, v));

/* 角色表情：答對笑、答錯皺眉，幾秒後恢復 */
let mood = { k: '', until: 0 };
function setMood(k, sec = 2.6) { mood = { k, until: performance.now() + sec * 1000 }; }
const curMood = () => (performance.now() < mood.until ? mood.k : '');

// vis：特效要顯示成答對或答錯（戰鬥中第二次才命中，計分算錯但畫面仍是命中）
function record(tag, ok, vis = ok) {
  const r = S.rec[tag] || (S.rec[tag] = [0, 0]);
  const lv0 = level(), xp = ok ? 10 : 3;
  r[1]++; if (ok) r[0]++;
  S.xp += xp;
  FX.answer(vis, xp); setMood(vis ? 'happy' : 'sad');
  extraInit();
  if (ok) { S.combo++; if (S.combo % 3 === 0) { S.xp += 5; setTimeout(() => FX.text(FX.pt.x, FX.pt.y - 56, `連對 ${S.combo} 題！+5 XP`, 'win'), 350); } }
  else { S.combo = 0; if (!missed) hpLose(); }
  missed = false;
  hud();
  if (level() > lv0) levelUp();
}
function levelUp() { // 先記下來，等整段互動結束、回到地圖再慶祝
  const lv = level(), r = RANKS.find(x => x.lv === lv);
  extraInit(); S.hp = HP_MAX;
  S.pendLv = S.pendLv || []; if (!S.pendLv.includes(lv)) S.pendLv.push(lv);
  if (r && r.acc) { wearInit(); S.pendAcc.push(r.acc); }
  save();
}
async function showLevelUps() {
  while (S.pendLv && S.pendLv.length) {
    const lv = S.pendLv.shift(), r = RANKS.find(x => x.lv === lv); save();
    FX.banner(`Lv ${lv}　升級！`, r ? `新稱號「${r.t}」${r.acc ? `，獲得${r.an}！` : ''}` : `${S.name} 越來越厲害了！`, 'lv'); FX.confetti(r ? 60 : 40);
    const el = $('#hud-lv'); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
    setTimeout(() => toast('升級了，體力全部恢復！'), 900);
    await sleep(2100);
  }
}


/* ---------- 體力：答錯扣 1 格，0 格時要先找食物；升級補滿 ---------- */
const HP_MAX = 5;
function extraInit() {
  if (S.hp == null) S.hp = HP_MAX;
  S.wb = S.wb || []; S.food = S.food || {}; S.combo = S.combo || 0;
}
// 小遊戲裡每答錯一次就扣一顆愛心；之後的 record(…, false) 不再重複扣
let missed = false;
function miss() { S.combo = 0; hpLose(); missed = true; }
const missHp = miss;
function hpFloat() {
  const d = document.createElement('div'); d.className = 'hpfloat';
  d.innerHTML = S.hp > 0 ? `<b>❤️ −1</b><span>還剩 ${S.hp} 顆</span>` : '<b>❤️ −1</b><span>愛心用完了</span>';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1300);
}
function hpLose() {
  if (S.hp <= 0) return;
  S.hp--;
  const el = $('#hud-hp'); if (el) { el.innerHTML = hpHTML(); el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); }
  hpFloat();
  if (!S.hp) setTimeout(() => toast('體力用完了！做完這個任務後，先在這一站找食物補充。'), 1200);
}
function hpHTML() { return Array.from({ length: HP_MAX }, (_, i) => `<i class="${i < S.hp ? 'on' : ''}"></i>`).join(''); }
/* 找「邊邊角角」的格子：不在起點、各個人物、出口之間的最短路線上，旁邊越多牆越好 */
function sideSpots(st, n, seed0, avoid = []) {
  let seed = seed0 >>> 0;
  const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
  const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !SOLID.has(st.map[y][x]) && !st.npcs.some(q => q.x === x && q.y === y);
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const bfs = src => { const d = st.map.map(r => [...r].map(() => Infinity)), q = [];
    src.forEach(([x, y]) => { d[y][x] = 0; q.push([x, y]); });
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const [dx, dy] of N4) { const a = x + dx, b = y + dy; if (ok(a, b) && d[b][a] > d[y][x] + 1) { d[b][a] = d[y][x] + 1; q.push([a, b]); } } }
    return d; };
  const groups = [[st.start]];
  st.npcs.forEach(q => { const g = N4.map(([dx, dy]) => [q.x + dx, q.y + dy]).filter(([x, y]) => ok(x, y)); if (g.length) groups.push(g); });
  const ex = []; st.map.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') ex.push([x, y]); })); if (ex.length) groups.push(ex);
  const D = groups.map(bfs), route = new Set();
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
    const best = Math.min(...groups[j].map(([x, y]) => D[i][y][x])); if (!isFinite(best)) continue;
    st.map.forEach((r, y) => [...r].forEach((_, x) => { if (D[i][y][x] + D[j][y][x] === best) route.add(x + ',' + y); }));
  }
  const near = (x, y, k) => { for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) if (Math.abs(dx) + Math.abs(dy) <= k && route.has((x + dx) + ',' + (y + dy))) return true; return false; };
  const cand = [];
  st.map.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === 'X' || !ok(x, y) || !isFinite(D[0][y][x])) return;
    if (st.npcs.some(q => Math.abs(q.x - x) + Math.abs(q.y - y) < 2) || avoid.some(f => Math.abs(f.x - x) + Math.abs(f.y - y) < 3)) return;
    const onR = route.has(x + ',' + y);
    let wall = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && !ok(x + dx, y + dy)) wall++;
    cand.push({ x, y, sc: wall + (onR ? -20 : near(x, y, 1) ? 0 : 3) + rnd() * 2 });
  }));
  cand.sort((a, b) => b.sc - a.sc);
  const list = [];
  for (const c of cand) { if (list.length >= n) break; if (list.every(f => Math.abs(f.x - c.x) + Math.abs(f.y - c.y) >= 5)) list.push({ x: c.x, y: c.y }); }
  return list;
}
// 每一站藏 1 個食物，位置用站名當種子，每次都一樣
const FOODS = { s1: ['🍼', '奶', '喝了'], s2: ['🍌', '香蕉'], s3: ['🍙', '飯糰'], s7: ['🍎', '蘋果'], s4: ['🍌', '香蕉'], sL: ['🍙', '飯糰'], s5: ['🍞', '麵包'], s6: ['🍱', '便當'], s8: ['🌽', '烤玉米'], s9: ['🥪', '三明治'], s10: ['🍠', '地瓜'] };
let foodCache = { id: '', list: [] };
function foodSpots() {
  const st = stage();
  if (foodCache.id === st.id) return foodCache.list;
  const list = st.noWalk ? [] : sideSpots(st, 1, [...st.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)).map((f, i) => ({ ...f, k: st.id + ':' + i }));
  foodCache = { id: st.id, list };
  return list;
}
const foodLeft = () => foodSpots().filter(f => !(S && S.food && S.food[f.k]));
const foodAt = (x, y) => foodLeft().find(f => f.x === x && f.y === y);
function drawFood() {
  if (!S) return;
  const p = ts / 16;
  for (const f of foodLeft()) {
    const ph = (tick + f.x * 23 + f.y * 11) % 100; if (ph > 26) continue;
    const a = Math.sin(ph / 26 * Math.PI), cx = f.x * ts + ts / 2, cy = f.y * ts + ts * .55, L = (2 + a * 4) * p;
    ctx.globalAlpha = a; R(cx - L, cy - p * .6, L * 2, p * 1.2, '#fff3a0'); R(cx - p * .6, cy - L, p * 1.2, L * 2, '#fff3a0'); R(cx - p, cy - p, p * 2, p * 2, '#ffffff'); ctx.globalAlpha = 1;
  }
}
async function eatFood(f, gift) {
  busy = true;
  try {
    const [ic, nm, vb = '吃了'] = FOODS[stage().id] || ['🍙', '飯糰'];
    if (f) S.food[f.k] = 1;
    const add = gift ? 3 : 2, before = S.hp;
    S.hp = Math.min(HP_MAX, S.hp + add);
    save(); hud();
    openOv(`<p class="kicker">${gift ? '家人送點心來了' : '發現隱藏的食物！'}</p><div class="food-ic">${ic}</div><h2 class="q ctr">${gift ? `家人帶了${nm}給${esc(S.name)}` : `${esc(S.name)}${vb}${nm}`}</h2>
      <div class="fflow"><span>食物消化後<br>變成葡萄糖</span><b>→</b><span>血糖上升</span><b>→</b><span>細胞用葡萄糖<br>產生能量</span><b>→</b><span class="up">體力 +${S.hp - before}</span></div>
      <div class="hpbig">${hpHTML()}</div><button class="btn go">好，繼續冒險</button>`, 'mini');
    const r = $('.food-ic', card).getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 18, colors: ['#fff3a0', '#ffd27a', '#ff8aa0'], speed: 240 });
    await waitClick('.go'); closeOv();
  } finally { busy = false; }
}

/* ---------- 機會命運：地圖上看不見的格子，走過去才觸發 ---------- */
const CHANCE = [
  { good: 1, ic: '😴', t: '睡得飽飽的', d: '熟睡時生長激素分泌比較多，起床精神很好。', fx: '走路變快（這一站）', act: () => { S.buff = { st: S.stage, sp: 1.3, t: '精神很好：睡飽了，走路變快' }; } },
  { good: 1, ic: '💧', t: '口渴時喝了一杯水', d: '身體的水分回到剛好的範圍，舒服多了。', fx: '體力 +1', act: () => { S.hp = Math.min(HP_MAX, S.hp + 1); } },
  { good: 1, ic: '👓', t: '撿到一副眼鏡！', d: '這是機會命運才拿得到的配件，可以在「能力」→「衣櫃」戴上。', fx: '獲得隱藏配件', acc: 1 },
  { good: 0, ic: '🥱', t: '昨晚太晚睡', d: '睡不夠，注意力下降、反應變慢。', fx: '走路變慢（這一站）', act: () => { S.buff = { st: S.stage, sp: .45, t: '沒睡飽：反應變慢，走路變慢' }; } },
  { good: 0, ic: '🥤', t: '一口氣喝完一大杯含糖飲料', d: '血糖一下子衝高，胰島素把它降下來後，反而覺得累。', fx: '體力 −1', act: () => { if (S.hp > 1) S.hp--; } },
];
let chanceCache = { id: '', list: [] };
function chanceSpots() {
  const st = stage();
  if (chanceCache.id === st.id) return chanceCache.list;
  const list = [];
  if (!st.noWalk) {
    sideSpots(st, 1, [...st.id].reduce((a, c) => a * 37 + c.charCodeAt(0), 11), foodSpots()).forEach((f, i) => list.push({ ...f, k: st.id + ':c' + i }));
  }
  chanceCache = { id: st.id, list };
  return list;
}
const chanceAt = (x, y) => chanceSpots().find(f => f.x === x && f.y === y && !(S.chance && S.chance[f.k]));
async function encounterFX() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = document.createElement('div'); el.id = 'enc';
  el.innerHTML = Array.from({ length: 8 }, (_, i) => `<i style="top:${i * 12.5}%;transform-origin:${i % 2 ? 'right' : 'left'}"></i>`).join('');
  document.body.appendChild(el);
  await sleep(1050);
  setTimeout(() => el.remove(), 400); el.classList.add('out');
}
async function triggerChance(f) {
  busy = true;
  try {
    S.chance = S.chance || {}; S.chance[f.k] = 1;
    S.hid = S.hid || [];
    let pool = CHANCE.filter(c => !c.acc || S.hid.length < 3);
    const c = pool[Math.floor(Math.random() * pool.length)];
    let extra = '';
    if (c.acc) {
      const v = [0, 1, 2].filter(i => !S.hid.includes(i))[0]; S.hid.push(v);
      S.wear = S.wear || {}; S.wear.glasses = { v, on: true };
      extra = `<p class="chance-acc">獲得「${ACC.glasses.vs[v]}」！</p><canvas class="ch-cv" width="120" height="150"></canvas>`;
    } else c.act();
    save(); hud();
    await encounterFX();
    openOv(`<p class="kicker">${c.good ? '機會' : '命運'}</p><div class="chance ${c.good ? 'good' : 'bad'}"><div class="ch-ic">${c.ic}</div><h2 class="q ctr">${c.t}</h2><p>${c.d}</p>${extra}<div class="ch-fx">${c.fx}</div></div><div class="row"><button class="btn go">繼續</button></div>`, 'mini chance-win');
    if (c.acc) drawLook($('.ch-cv', card), playerLook(), stage().age < 5 ? 7 : 5);
    if (c.good) FX.confetti(30); else setMood('sad');
    await waitClick('.go'); closeOv();
  } finally { busy = false; }
}
const hasQ = ev => D.EV[ev].some(s => ['quiz', 'battle', 'order', 'mini'].includes(s.t));

/* ---------- 錯題本：選擇題和挑戰回合答錯會收進來 ---------- */
let curRef = null;
function addWrong(ref) {
  extraInit();
  const k = ref.ev + ':' + ref.i + ':' + (ref.r ?? -1);
  const e = S.wb.find(x => x.k === k);
  if (e) e.ok = false; else S.wb.push({ k, ev: ref.ev, i: ref.i, r: ref.r ?? -1, ok: false });
}
function wbItem(e) {
  const s = D.EV[e.ev] && D.EV[e.ev][e.i]; if (!s) return null;
  if (e.r >= 0) { const r = s.rounds && s.rounds[e.r]; return r ? { kind: 'battle', foe: s.foe, ...r } : null; }
  return s[S.g] ? { kind: 'quiz', ...s, ...s[S.g] } : { kind: 'quiz', ...s };
}
const wbAns = it => it.kind === 'quiz' ? optAns(it) : it.a.map(skillName).join(it.seq ? ' → ' : '、');
function wbEntryHTML(e, n) {
  const it = wbItem(e); if (!it) return '';
  return `<article class="wbe ${e.ok ? 'ok' : ''}"><p class="kicker">${n}・${esc(D.TAGS[it.tag] || '')}${it.kind === 'battle' ? `・挑戰「${esc(it.foe)}」` : ''}<span class="wbs">${e.ok ? '已訂正 ✓' : '待複習'}</span></p>
    <h3>${esc(fill(it.q))}</h3><p class="wba">正確答案：<b>${esc(wbAns(it))}</b></p><p class="muted">${esc(fill(it.why))}</p></article>`;
}
async function openWrongBook() {
  if (busy) return;
  extraInit();
  const list = S.wb.filter(e => wbItem(e)), todo = list.filter(e => !e.ok);
  openOv(`<p class="kicker">錯題本</p><h2 class="q">答錯的題目都收在這裡</h2>
    <div class="wbsum"><div><strong>${list.length}</strong><small>收集的錯題</small></div><div><strong>${todo.length}</strong><small>還沒訂正</small></div><div><strong>${list.length - todo.length}</strong><small>已訂正</small></div></div>
    <div class="opts"><button class="opt" id="wb-read"${list.length ? '' : ' disabled'}><b>📖</b><span>閱讀模式：看題目、答案和說明</span></button>
    <button class="opt" id="wb-rev"${todo.length ? '' : ' disabled'}><b>✏️</b><span>複習模式：重新作答，答對拿回 7 XP</span></button></div>
    ${list.length ? '' : '<p class="muted">目前沒有錯題，繼續保持！</p>'}<div class="row"><button class="btn ghost go">關閉</button></div>`, 'mini');
  const pick = await new Promise(r => { $('.go', card).onclick = () => r(''); $('#wb-read', card).onclick = () => r('read'); $('#wb-rev', card).onclick = () => r('rev'); });
  if (!pick) return closeOv();
  if (pick === 'read') {
    const per = 2, pages = Math.ceil(list.length / per);
    closeOv();
    return tabbed(`錯題本・閱讀模式（${list.length} 題）`, Array.from({ length: pages }, (_, pg) => [`第 ${pg + 1} 頁`, () => `<div class="wbl">${list.slice(pg * per, pg * per + per).map((e, j) => wbEntryHTML(e, pg * per + j + 1)).join('')}</div>`]), 'wide');
  }
  busy = true;
  try { await reviewRun(todo); } finally { busy = false; }
}
async function reviewRun(todo) {
  let got = 0;
  for (let k = 0; k < todo.length; k++) {
    const e = todo[k], it = wbItem(e);
    const head = `<p class="kicker">複習模式 ${k + 1}／${todo.length}・${esc(D.TAGS[it.tag] || '')}</p><h2 class="q">${esc(fill(it.q))}</h2>`;
    let ok;
    if (it.kind === 'quiz') {
      const order = it.opts.map((_, i) => i); if (!(it.chart || it.table || it.keep)) order.sort(() => Math.random() - .5);
      openOv(`${head}${it.chart ? `<div class="chart">${chartSVG(D.CHARTS[it.chart])}</div>` : ''}${it.table ? tableHTML(D.RULER_TABLE) : ''}
        <div class="opts">${order.map((i, j) => `<button class="opt" data-i="${i}"><b>${'ABCD'[j]}</b><span>${esc(fill(it.opts[i]))}</span></button>`).join('')}</div><div class="fb" hidden></div>`, 'mini');
      ok = await pickOpt(it.a);
    } else {
      const need = it.a.length, sel = [];
      const grp = sys => S.skills.filter(id => D.SKILLS[id].sys === sys).map(id => `<button class="skill ${sys}" data-id="${id}"><span>${esc(skillName(id))}</span><small>${esc(glandName(id))}</small></button>`).join('');
      openOv(`${head}<p class="muted">${need > 1 ? `選 ${need} 個招式${it.seq ? '（注意先後順序）' : ''}，再按「確認」。` : '選出正確的招式。'}</p>
        <div class="skills${S.skills.some(id => D.SKILLS[id].sys === 'endo') ? ' both' : ''}"><div class="sg"><h3 class="neuro-t">神經系統</h3><div class="sgrid">${grp('neuro')}</div></div>${S.skills.some(id => D.SKILLS[id].sys === 'endo') ? `<div class="sg"><h3 class="endo-t">內分泌系統</h3><div class="sgrid">${grp('endo')}</div></div>` : ''}</div>
        <div class="fb" hidden></div><div class="row"><button class="btn" id="wb-ok" hidden>確認</button></div>`, 'mini battle-rev');
      await new Promise(res => {
        card.querySelectorAll('.skill').forEach(b => b.addEventListener('click', () => {
          const id = b.dataset.id;
          if (sel.includes(id)) sel.splice(sel.indexOf(id), 1); else if (sel.length < need) sel.push(id);
          card.querySelectorAll('.skill').forEach(x => { const j = sel.indexOf(x.dataset.id); x.classList.toggle('sel', j >= 0); x.dataset.n = j >= 0 && need > 1 ? j + 1 : ''; });
          if (need === 1 && sel.length) res(); else $('#wb-ok', card).hidden = sel.length < need;
        }));
        $('#wb-ok', card).onclick = res;
      });
      $('#wb-ok', card).hidden = true;
      ok = it.seq ? sel.every((id, j) => id === it.a[j]) : (sel.length === need && it.a.every(id => sel.includes(id)));
      card.querySelectorAll('.skill').forEach(b => { b.disabled = true; if (it.a.includes(b.dataset.id)) b.classList.add('right'); else if (sel.includes(b.dataset.id)) b.classList.add('wrong'); });
    }
    const lv0 = level();
    if (ok) { e.ok = true; got++; S.xp += 7; FX.answer(true, 7); setMood('happy'); } else { FX.puff(FX.pt.x, FX.pt.y); setMood('sad'); }
    save(); hud(); if (level() > lv0) levelUp();
    const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (ok ? 'ok' : 'no');
    const last = k === todo.length - 1;
    fb.innerHTML = `<strong>${ok ? '訂正成功！拿回 7 XP' : '還不對喔，正確答案是：' + esc(wbAns(it))}</strong><p>${esc(fill(it.why))}</p>
      <div class="row">${last ? '' : '<button class="btn ghost" id="wb-stop">先停在這裡</button>'}<button class="btn go2">${last ? '完成' : '下一題'}</button></div>`;
    const nx = await new Promise(r => { $('.go2', card).onclick = () => r(1); const s = $('#wb-stop', card); if (s) s.onclick = () => r(0); });
    if (!nx) break;
  }
  closeOv();
  if (got) toast(`這次訂正了 ${got} 題！`);
  await pickPending();
}

/* ---------- 畫面切換 ---------- */
function show(id) { for (const el of document.querySelectorAll('.screen')) el.hidden = el.id !== id; }

/* ---------- 像素繪圖 ---------- */
const THEMES = {
  home:   { fl: '#f3d9b1', fl2: '#eccfa3', wall: '#a8706a', wt: '#c98d84', rug: '#9fc6c0', rug2: '#8ab8b1', wood: '#a4693d' },
  home2:  { fl: '#e9d3b8', fl2: '#e0c7a9', wall: '#6f7fa8', wt: '#8d9cc4', rug: '#e3a5a5', rug2: '#d99393', wood: '#8c5a35' },
  park:   { gr: '#8fcf6f', gr2: '#84c564', tree: '#3f8a4a', tree2: '#2f6f3a', water: '#5fb3d9', wood: '#a4693d', flower: '#ff8fa3' },
  lab:    { fl: '#e4e8e6', fl2: '#d8dedb', wall: '#5f8a8a', wt: '#7aa8a8', board: '#2f5d47', wood: '#8aa0a8' },
  school: { fl: '#e8d6a8', fl2: '#dfcb98', wall: '#7c9a6b', wt: '#9ab886', board: '#2f5d47', wood: '#b07a45' },
  field:  { gr: '#7cc46a', gr2: '#71b85f', tree: '#3f8a4a', tree2: '#2f6f3a', track: '#d9694a', track2: '#cc5e40', fl: '#d8cfb8', fl2: '#cfc5ab', wood: '#a4693d' },
  pool:   { lanes: 1, fl: '#dfeef2', fl2: '#d2e6eb', wall: '#4f8fa8', wt: '#6fb0c8', water: '#3fa6d6', wood: '#7aa0b0' },
  exam:   { fl: '#e5dccb', fl2: '#dcd2bf', wall: '#6d6a8a', wt: '#8a87a8', board: '#2f4d5d', wood: '#9a7a55' },
  market: { fl: '#5c5470', fl2: '#544c67', wall: '#3a3350', wt: '#4b4366', wood: '#d9874a', lamp: '#ffd27a' },
  drive:  { gr: '#8fcf6f', gr2: '#84c564', tree: '#3f8a4a', tree2: '#2f6f3a', fl: '#77808c', fl2: '#6d7682', track: '#f0f0f0', track2: '#e4e4e4', wood: '#a4693d' },
  clinic: { fl: '#eef2ef', fl2: '#e3e9e5', wall: '#6f98a8', wt: '#8fb6c4', rug: '#b9d9cf', rug2: '#a8cfc3', wood: '#9a8a7a' },
  hall:   { fl: '#efe6d6', fl2: '#e6dcc9', wall: '#7a5a8a', wt: '#9a7aa8', rug: '#c25b5b', rug2: '#b44f4f', wood: '#8a6a4a' },
};

const cv = $('#map');
let ctx = cv.getContext('2d');
let ts = 40, ox = 0, oy = 0;

function resize() {
  const box = $('#stage-box'); if (!box || box.hidden) return;
  const bw = box.clientWidth, bh = box.clientHeight;
  ts = Math.max(16, Math.floor(Math.min((bw - 16) / W, (bh - 16) / H)));
  const dpr = window.devicePixelRatio || 1;
  cv.style.width = ts * W + 'px'; cv.style.height = ts * H + 'px';
  cv.width = ts * W * dpr; cv.height = ts * H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const td = $('#todo'); if (td) td.style.top = (12 + ts * H + 8 + 14) + 'px';
}
// 直放時，房間下方顯示「這一站還有幾件事」
let todoKey = '';
function updateTodo() {
  const td = $('#todo'); if (!td || !S) return;
  const left = stage().npcs.filter(n => npcVisible(n) && npcPending(n)).length;
  const k = S.stage + ':' + left; if (k === todoKey) return; todoKey = k;
  td.hidden = false;
  td.innerHTML = left ? `這一站還有 <b>${left}</b> 件事：點頭上有 <i class="bang">!</i> 或 <i class="q">?</i> 的人或物品。` : '這一站完成了！走到<b>出口</b>就能前往下一站。';
}

function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

function drawTile(ch, x, y, th, open) {
  const X = x * ts, Y = y * ts, p = ts / 16, odd = (x + y) % 2;
  const floor = () => R(X, Y, ts, ts, odd ? th.fl : th.fl2);
  const grass = () => { R(X, Y, ts, ts, odd ? th.gr : th.gr2); R(X + 3 * p, Y + 4 * p, p, 2 * p, th.gr2); R(X + 11 * p, Y + 10 * p, p, 2 * p, th.gr2); };
  switch (ch) {
    case '.': th.gr && !th.fl ? grass() : floor(); if (th.lamp && (x * 7 + y) % 9 === 0) R(X + 7 * p, Y + 7 * p, 2 * p, 2 * p, '#6a6280'); break;
    case ',': th.gr ? grass() : floor(); break;
    case 'F': grass(); for (const [a, b] of [[3, 4], [10, 6], [6, 11]]) { R(X + a * p, Y + b * p, 3 * p, 3 * p, th.flower); R(X + (a + 1) * p, Y + (b + 1) * p, p, p, '#fff3a0'); } break;
    case 'R': R(X, Y, ts, ts, odd ? th.rug : th.rug2); R(X + p, Y + p, ts - 2 * p, p, 'rgba(255,255,255,.18)'); break;
    case '=': R(X, Y, ts, ts, odd ? th.track : th.track2); R(X, Y + 7 * p, ts, p, 'rgba(255,255,255,.55)'); break;
    case '#': R(X, Y, ts, ts, th.wall); R(X, Y, ts, 5 * p, th.wt); R(X, Y + ts - p, ts, p, 'rgba(0,0,0,.25)'); if (th.lamp && y === 0) { R(X, Y + 11 * p, ts, p, '#2a2238'); for (let i = 0; i < 2; i++) R(X + (3 + i * 8) * p, Y + 12 * p, 2 * p, 2 * p, ['#ffd27a', '#ff8fa3', '#8fd3ff'][(x * 2 + i) % 3]); if ((x * 5) % 3 === 0) { R(X + 4 * p, Y + 2 * p, p, p, '#fff8d0'); } } break;
    case 'T': grass(); R(X + 6 * p, Y + 11 * p, 4 * p, 5 * p, '#7a4a2a'); R(X + 2 * p, Y + p, 12 * p, 11 * p, th.tree); R(X + 4 * p, Y + 2 * p, 5 * p, 4 * p, th.tree2 === th.tree ? th.tree : '#5aa35e'); R(X + 2 * p, Y + 10 * p, 12 * p, 2 * p, th.tree2); break;
    case '~': case 'Z': R(X, Y, ts, ts, th.water); if (th.lanes && y % 2 === 0) for (let i = 0; i < 4; i++) R(X + i * 4 * p + p, Y + 15 * p, 2 * p, p, i % 2 ? '#ffffff' : '#d64545'); R(X + ((tick >> 4) + x) % 3 * 4 * p, Y + 5 * p, 4 * p, p, 'rgba(255,255,255,.5)'); R(X + ((tick >> 4) + y) % 3 * 3 * p + 2 * p, Y + 11 * p, 3 * p, p, 'rgba(255,255,255,.35)');
      if (ch === 'Z') { // 池塘裡的石頭
        const rk = (a, b, w, h) => { R(X + a * p, Y + (b + h) * p, w * p, p, 'rgba(0,40,80,.35)'); R(X + a * p, Y + b * p, w * p, h * p, '#8c8c96'); R(X + (a + 1) * p, Y + b * p, (w - 2) * p, p, '#b9b9c2'); R(X + a * p, Y + (b + h - 1) * p, w * p, p, '#6a6a74'); };
        if ((x + y) % 2) { rk(2, 3, 7, 5); rk(9, 9, 5, 4); } else { rk(4, 7, 8, 6); rk(1, 2, 4, 3); }
      } break;
    case 'B': floor(); R(X + p, Y + p, 14 * p, 14 * p, '#ffffff'); R(X + p, Y + p, 14 * p, 4 * p, '#f2a6b5'); R(X + p, Y + 15 * p, 14 * p, p, 'rgba(0,0,0,.2)'); break;
    case 'S': floor(); R(X + p, Y, 14 * p, 15 * p, th.wood); R(X + 2 * p, Y + 3 * p, 12 * p, p, 'rgba(0,0,0,.25)'); R(X + 2 * p, Y + 8 * p, 12 * p, p, 'rgba(0,0,0,.25)'); R(X + 3 * p, Y + p, 2 * p, 2 * p, '#e6c35a'); R(X + 8 * p, Y + 5 * p, 3 * p, 3 * p, '#6fa8dc'); break;
    case 'D': floor(); R(X + 2 * p, Y + 3 * p, 12 * p, 8 * p, th.wood); R(X + 2 * p, Y + 3 * p, 12 * p, 2 * p, 'rgba(255,255,255,.25)'); R(X + 3 * p, Y + 11 * p, p, 4 * p, th.wood); R(X + 12 * p, Y + 11 * p, p, 4 * p, th.wood); break;
    case 'Q': grass(); // 公園長椅：木條椅面＋椅背＋鐵椅腳
      R(X + p, Y + 3 * p, 14 * p, 2 * p, '#a0603a'); R(X + p, Y + 6 * p, 14 * p, 2 * p, '#a0603a'); R(X + p, Y + 3 * p, 14 * p, p, 'rgba(255,255,255,.25)');
      R(X + p, Y + 9 * p, 14 * p, 3 * p, '#b8743f'); R(X + p, Y + 9 * p, 14 * p, p, 'rgba(255,255,255,.3)'); R(X + p, Y + 12 * p, 14 * p, p, 'rgba(0,0,0,.25)');
      R(X + 2 * p, Y + 3 * p, p, 11 * p, '#3a3a44'); R(X + 13 * p, Y + 3 * p, p, 11 * p, '#3a3a44'); break;
    case 'K': floor(); R(X, Y + 2 * p, ts, 12 * p, th.wood); R(X, Y + 2 * p, ts, 2 * p, 'rgba(255,255,255,.3)'); R(X, Y + 13 * p, ts, p, 'rgba(0,0,0,.25)'); if (th.lamp) R(X + 4 * p, Y, 8 * p, 2 * p, th.lamp); break;
    case 'C': case 'P': case '+': { // 牆上的裝飾：時鐘、海報或畫框、紅十字
      R(X, Y, ts, ts, th.wall); R(X, Y, ts, 5 * p, th.wt); R(X, Y + ts - p, ts, p, 'rgba(0,0,0,.25)');
      if (ch === 'C') { R(X + 4 * p, Y + 4 * p, 8 * p, 8 * p, '#2a2238'); R(X + 5 * p, Y + 5 * p, 6 * p, 6 * p, '#fff8ec'); R(X + 7.5 * p, Y + 6 * p, p, 2.5 * p, '#2a2238'); R(X + 7.5 * p, Y + 8 * p, 2.5 * p, p, '#d64545'); }
      else if (ch === '+') { R(X + 3 * p, Y + 3 * p, 10 * p, 10 * p, '#ffffff'); R(X + 7 * p, Y + 4 * p, 2 * p, 8 * p, '#d64545'); R(X + 4 * p, Y + 7 * p, 8 * p, 2 * p, '#d64545'); }
      else { const c = th.poster || ['#f2c94c', '#8fcf6f', '#f2a6b5', '#8fd3ff'][x % 4]; R(X + 3 * p, Y + 3 * p, 10 * p, 9 * p, '#6a4a2a'); R(X + 4 * p, Y + 4 * p, 8 * p, 7 * p, c); R(X + 5 * p, Y + 8 * p, 3 * p, 2 * p, 'rgba(255,255,255,.6)'); R(X + 8 * p, Y + 6 * p, 3 * p, 4 * p, 'rgba(0,0,0,.18)'); }
      break; }
    case 'L': // 實驗桌：水槽、燒杯、顯微鏡
      floor(); R(X, Y + 3 * p, ts, 11 * p, '#5f7a80'); R(X, Y + 3 * p, ts, 2 * p, '#9fb8bd'); R(X, Y + 13 * p, ts, p, 'rgba(0,0,0,.3)');
      if (x % 2) { R(X + 3 * p, Y + 6 * p, 6 * p, 4 * p, '#cfe3ea'); R(X + 5 * p, Y + 3 * p, p, 3 * p, '#c0c8cc'); R(X + 11 * p, Y + 4 * p, 3 * p, 5 * p, 'rgba(140,210,255,.8)'); R(X + 11 * p, Y + 6 * p, 3 * p, 3 * p, '#5fb3d9'); }
      else { R(X + 6 * p, Y + 2 * p, 3 * p, 6 * p, '#2a2238'); R(X + 4 * p, Y + 8 * p, 7 * p, 2 * p, '#2a2238'); R(X + 9 * p, Y + 5 * p, 2 * p, 2 * p, '#c0c8cc'); }
      break;
    case 'N': // 考場單人桌：考卷和准考證號碼
      floor(); R(X + 3 * p, Y + 3 * p, 10 * p, 8 * p, th.wood); R(X + 3 * p, Y + 3 * p, 10 * p, p, 'rgba(255,255,255,.25)'); R(X + 4 * p, Y + 11 * p, p, 4 * p, th.wood); R(X + 11 * p, Y + 11 * p, p, 4 * p, th.wood);
      R(X + 5 * p, Y + 4 * p, 5 * p, 5 * p, '#ffffff'); R(X + 6 * p, Y + 5 * p, 3 * p, p, '#9a9aaa'); R(X + 6 * p, Y + 7 * p, 3 * p, p, '#9a9aaa'); R(X + 10 * p, Y + 4 * p, 2 * p, 2 * p, '#f2c94c');
      break;
    case 'E': { // 司令台旁的看台：一排排座位和觀眾
      R(X, Y, ts, ts, th.fl); for (let i = 0; i < 3; i++) { R(X, Y + (2 + i * 5) * p, ts, 4 * p, ['#3b7ddd', '#e0912f', '#2fae7f'][(i + x) % 3]); R(X, Y + (5 + i * 5) * p, ts, p, 'rgba(0,0,0,.25)'); }
      for (let i = 0; i < 3; i++) if ((x + i) % 2) { R(X + (3 + i * 4) * p, Y + p, 2 * p, 2 * p, '#f2c9a0'); R(X + (3 + i * 4) * p, Y, 2 * p, p, '#2b2b2b'); }
      break; }
    case 'O': // 三角錐
      th.gr ? grass() : floor(); R(X + 4 * p, Y + 13 * p, 8 * p, 2 * p, '#2a2238'); R(X + 6 * p, Y + 4 * p, 4 * p, 9 * p, '#ff7a2f'); R(X + 5 * p, Y + 9 * p, 6 * p, 4 * p, '#ff7a2f'); R(X + 6 * p, Y + 7 * p, 4 * p, 2 * p, '#ffffff'); R(X + 7 * p, Y + 3 * p, 2 * p, p, '#ff7a2f');
      break;
    case 'G': // 紅綠燈
      th.gr ? grass() : floor(); R(X + 7 * p, Y + 8 * p, 2 * p, 8 * p, '#4a4a55'); R(X + 4 * p, Y, 8 * p, 9 * p, '#2a2238');
      R(X + 5 * p, Y + p, 2 * p, 2 * p, (tick >> 6) % 3 === 0 ? '#ff4a4a' : '#5a2a2a'); R(X + 7 * p, Y + 4 * p, 2 * p, 2 * p, (tick >> 6) % 3 === 1 ? '#ffd24a' : '#5a4a2a'); R(X + 9 * p, Y + p, 2 * p, 2 * p, (tick >> 6) % 3 === 2 ? '#4aff8a' : '#2a5a3a');
      break;
    case 'H': // 展示櫃：玻璃罩裡的收藏品
      floor(); R(X + p, Y + 9 * p, 14 * p, 6 * p, th.wood); R(X + 2 * p, Y + p, 12 * p, 8 * p, 'rgba(190,225,245,.75)'); R(X + 2 * p, Y + p, 12 * p, p, '#ffffff'); R(X + 2 * p, Y + p, p, 8 * p, 'rgba(255,255,255,.7)');
      R(X + 6 * p, Y + 4 * p, 4 * p, 5 * p, ['#f2c94c', '#d64545', '#3b7ddd', '#8fcf6f', '#b07ad6'][x % 5]); R(X + 7 * p, Y + 3 * p, 2 * p, p, '#ffffff');
      break;
    case 'V': // 沙發
      floor(); R(X, Y + 4 * p, ts, 10 * p, '#c0574f'); R(X, Y + 3 * p, ts, 4 * p, '#d9736b'); R(X + p, Y + 8 * p, 14 * p, p, 'rgba(0,0,0,.2)'); R(X + 7.5 * p, Y + 7 * p, p, 6 * p, 'rgba(0,0,0,.15)');
      break;
    case 'Y': // 盆栽
      floor(); R(X + 5 * p, Y + 10 * p, 6 * p, 5 * p, '#b0603a'); R(X + 3 * p, Y + 2 * p, 10 * p, 8 * p, '#4f9a55'); R(X + 5 * p, Y + 3 * p, 4 * p, 3 * p, '#6fbf6a');
      break;
    case 'J': // 溜滑梯
      th.gr ? grass() : floor(); R(X + 2 * p, Y + 2 * p, 2 * p, 13 * p, '#3b7ddd'); R(X + 6 * p, Y + 2 * p, 2 * p, 13 * p, '#3b7ddd'); for (let i = 0; i < 4; i++) R(X + 2 * p, Y + (4 + i * 3) * p, 6 * p, p, '#8fd3ff');
      R(X + 2 * p, Y + p, 6 * p, 2 * p, '#d64545'); for (let i = 0; i < 6; i++) R(X + (8 + i) * p, Y + (3 + i * 2) * p, 2 * p, 3 * p, '#f2c94c');
      break;
    case 'M': { // 夜市攤位：條紋遮雨棚＋攤車
      floor(); const cs = [['#d64545', '#fff3e0'], ['#e0912f', '#fff3e0'], ['#2fae7f', '#fff3e0'], ['#3b7ddd', '#fff3e0']][Math.floor(x / 4) % 4];
      R(X + p, Y + 5 * p, p, 6 * p, '#4a3a2a'); R(X + 14 * p, Y + 5 * p, p, 6 * p, '#4a3a2a');
      for (let i = 0; i < 4; i++) { R(X + i * 4 * p, Y, 4 * p, 5 * p, i % 2 ? cs[1] : cs[0]); R(X + i * 4 * p + p, Y + 5 * p, 2 * p, p, i % 2 ? cs[1] : cs[0]); }
      R(X + 6 * p, Y + 6 * p, 4 * p, 3 * p, '#ffd27a'); R(X + 7 * p, Y + 9 * p, 2 * p, p, '#c98a2a');
      R(X, Y + 10 * p, ts, 5 * p, th.wood); R(X, Y + 10 * p, ts, p, 'rgba(255,255,255,.35)'); R(X, Y + 15 * p, ts, p, 'rgba(0,0,0,.3)');
      R(X + 2 * p, Y + 8 * p, 3 * p, 2 * p, ['#f2c94c', '#c94f4f', '#8fcf6f', '#f2a6b5'][(x + y) % 4]); R(X + 11 * p, Y + 8 * p, 3 * p, 2 * p, ['#c94f4f', '#f2c94c', '#f2a6b5', '#8fcf6f'][(x + y) % 4]);
      break; }
    case 'W': R(X, Y, ts, ts, th.wall); R(X, Y + 2 * p, ts, 11 * p, th.board); R(X, Y + 13 * p, ts, p, '#c9b28a'); break;
    case 'X': R(X, Y, ts, ts, open ? '#ffe28a' : '#8a7a6a'); R(X + p, Y, 14 * p, ts, open ? '#fff1b8' : '#6a5a4a');
      if (open) { const a = 2 + (tick >> 3) % 3; R(X + 7 * p, Y + (3 + a) * p, 2 * p, 6 * p, '#e07a2e'); R(X + 5 * p, Y + (7 + a) * p, 6 * p, 2 * p, '#e07a2e'); }
      break;
  }
}

const LOOKS = {
  mom: { skin: '#f2c9a0', hair: '#4a2e22', style: 1, shirt: '#e78aa8', pants: '#5a5f8a' },
  dad: { skin: '#e8b88f', hair: '#2b2b2b', style: 0, shirt: '#4f86c6', pants: '#3d3d4d' },
  grandma: { skin: '#f0c8a4', hair: '#d8d8d8', style: 3, shirt: '#9a6fb0', pants: '#4d4d5d' },
  grandpa: { skin: '#e6b48c', hair: '#cfcfcf', style: 0, shirt: '#8a6a4a', pants: '#3d3d4d' },
  doctor: { skin: '#f2c9a0', hair: '#3a2a20', style: 0, shirt: '#ffffff', pants: '#6a8fb0', coat: 1 },
  nurse: { skin: '#f2c9a0', hair: '#2b2b2b', style: 2, shirt: '#ffffff', pants: '#f2a6b5', coat: 1 },
  teacher: { skin: '#e8b88f', hair: '#3a2a20', style: 0, shirt: '#5aa36a', pants: '#4d4d5d' },
  coach: { skin: '#d9a57a', hair: '#1f1f1f', style: 0, shirt: '#d64545', pants: '#d64545' },
  kid: { skin: '#f2c9a0', hair: '#2b2b2b', style: 0, shirt: '#f0b43a', pants: '#3d5a8a' },
  vendor: { skin: '#e0ad84', hair: '#2b2b2b', style: 0, shirt: '#f4f1e8', pants: '#3d3d4d', apron: 1 },
};
const KID_SHIRTS = ['#f0b43a', '#6cc3b5', '#b58ad6', '#ef8a5a'];

const NPC_G = { mom: 'f', grandma: 'f', nurse: 'f', dad: 'm', grandpa: 'm', doctor: 'm', teacher: 'm', coach: 'm', vendor: 'm' };
function drawPerson(cx, by, look, age, gen, dir, walk, md = '') {
  SPRITES.draw(ctx, cx, by, ts / 16, look, age, gen, dir, walk ? Math.floor(tick / 8) % 2 : 0, true, md);
}
// 生病躺在床上的同學：蓋棉被、戴口罩
function drawSick(x, y) {
  const X = x * ts, Y = y * ts, p = ts / 16;
  R(X + p, Y + 9 * p, 14 * p, 7 * p, '#f4f7fb'); R(X + p, Y + 9 * p, 14 * p, 2 * p, '#9cc3e6'); R(X + p, Y + 15 * p, 14 * p, p, '#c9d6e3');
  R(X + 5 * p, Y + 0.5 * p, 6 * p, 2.5 * p, '#bcdcf2'); R(X + 5 * p, Y + 3 * p, 6 * p, 0.5 * p, '#8fb9d8'); R(X + 4 * p, Y - 0.5 * p, p, 0.5 * p, '#8fb9d8'); R(X + 11 * p, Y - 0.5 * p, p, 0.5 * p, '#8fb9d8');
}
function drawCrib(x, y, front) {
  const X = x * ts, Y = y * ts, p = ts / 16, wood = '#e8c48a', dk = '#a4693d';
  if (!front) { R(X - p, Y - 2 * p, 18 * p, 2 * p, dk); for (let i = 0; i < 6; i++) R(X + (i * 3) * p, Y, p, 9 * p, wood); R(X - p, Y + 8 * p, 18 * p, 7 * p, '#ffffff'); R(X - p, Y + 8 * p, 18 * p, 2 * p, '#f2a6b5'); }
  else { R(X - p, Y + 10 * p, 18 * p, 2 * p, dk); for (let i = 0; i < 6; i++) R(X + (i * 3) * p, Y + 12 * p, p, 4 * p, wood); R(X - p, Y + 15 * p, 18 * p, p, dk); }
}
function playerLook() {
  const l = S.look;
  return { skin: l.skin, hair: l.hairC, style: l.style, shirt: l.shirt, pants: '#3d4f7a', acc: wornAcc() };
}

function drawObj(n, x, y) {
  const X = x * ts, Y = y * ts, p = ts / 16, bob = Math.sin(tick / 12 + x) * p * .6;
  R(X + 2 * p, Y + 3 * p + bob, 12 * p, 11 * p, '#2a2238');
  R(X + 3 * p, Y + 4 * p + bob, 10 * p, 9 * p, '#fff8ec');
  ctx.fillStyle = '#2a2238'; ctx.font = `900 ${Math.round(8 * p)}px "Noto Sans TC", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(n.glyph, X + 8 * p, Y + 8.8 * p + bob);
}

function drawBoss(x, y) {
  const X = x * ts, Y = y * ts, p = ts / 16, s = Math.sin(tick / 10) * p;
  R(X + p, Y + 2 * p + s, 14 * p, 13 * p, '#3d4f8a'); R(X + 3 * p, Y + 4 * p + s, 3 * p, 3 * p, '#fff'); R(X + 10 * p, Y + 4 * p + s, 3 * p, 3 * p, '#fff');
  R(X + 4 * p, Y + 5 * p + s, p, p, '#2a2238'); R(X + 11 * p, Y + 5 * p + s, p, p, '#2a2238'); R(X + 5 * p, Y + 10 * p + s, 6 * p, 2 * p, '#ff6b4a');
}

function npcVisible(n) { return !n.after || [].concat(n.after).every(a => S.done[stage().id + ':' + a]); }
function npcPending(n) { return !S.done[stage().id + ':' + n.id]; }
const stage = () => D.STAGES[S.stage];
function exitOpen() { return stage().npcs.every(n => !npcPending(n)); }
function npcAt(x, y) { return stage().npcs.find(n => n.x === x && n.y === y && npcVisible(n)); }

/* 不會動的地板、牆、家具先畫在背景圖上，每格只畫一次；水和出口才每格重畫 */
let bgCv = null, bgKey = '', frozenKey = '';
const LIVE = new Set(['~', 'X', 'G', 'Z']);
function drawBg(st, th, open) {
  const dpr = window.devicePixelRatio || 1, key = [S.stage, ts, open, dpr, cv.width].join();
  if (bgKey !== key) {
    bgCv = bgCv || document.createElement('canvas'); bgCv.width = cv.width; bgCv.height = cv.height;
    const real = ctx; ctx = bgCv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
    try { st.map.forEach((row, y) => [...row].forEach((ch, x) => { if (!LIVE.has(ch)) drawTile(ch, x, y, th, open); })); } finally { ctx = real; }
    bgKey = key;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bgCv, 0, 0); ctx.restore();
  st.map.forEach((row, y) => [...row].forEach((ch, x) => { if (LIVE.has(ch)) drawTile(ch, x, y, th, open); }));
}
function draw() {
  tick++;
  if ($('#game').hidden) return requestAnimationFrame(draw);
  updateTodo();
  // 題目視窗打開時地圖被蓋住，停止重畫（換站後至少先畫一次）
  const fk = S.stage + ',' + ts + ',' + cv.width;
  if (!ov.hidden && frozenKey === fk) return requestAnimationFrame(draw);
  frozenKey = fk;
  const st = stage(), th = THEMES[st.theme], open = exitOpen();
  ctx.clearRect(0, 0, cv.width, cv.height);
  drawBg(st, th, open);
  drawMapFx(open);
  // 人物依 y 排序
  const ents = st.npcs.filter(npcVisible).map(n => ({ y: n.y, f: () => {
    if (n.kind === 'obj') drawObj(n, n.x, n.y);
    else if (n.kind === 'boss') drawBoss(n.x, n.y);
    else { const lk = { ...LOOKS[n.kind] }; const kid = n.kind === 'kid'; if (kid) { lk.shirt = KID_SHIRTS[(n.x + n.y) % 4]; lk.style = (n.x + n.y) % 2 ? 1 : 0; } drawPerson(n.x * ts + ts / 2, n.y * ts + ts, lk, kid ? st.age : 35, kid ? ((n.x + n.y) % 2 ? 'f' : 'm') : NPC_G[n.kind], 'down', false); if (n.sick) drawSick(n.x, n.y); }
    if (npcPending(n)) {
      const tall = n.kind !== 'obj' && n.kind !== 'boss' && !(n.kind === 'kid' && stage().age < 12);
      const bx = n.x * ts + ts / 2, by = n.y * ts - ts * (tall ? .66 : n.kind === 'obj' ? .1 : .32) + Math.sin(tick / 8) * 2;
      R(bx - ts * .14, by - ts * .2, ts * .28, ts * .34, n.life ? '#3b7ddd' : '#ff6b4a');
      ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(ts * .26)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      { const ch = n.life ? '?' : '!'; ctx.textBaseline = 'alphabetic'; const m = ctx.measureText(ch); ctx.fillText(ch, bx, by - ts * .03 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
    }
  } }));
  ents.push({ y: player.fy, f: () => {
    if (st.noWalk) { drawCrib(player.x, player.y, false); drawPerson(player.fx * ts + ts / 2, player.fy * ts + ts * .78, playerLook(), st.age, S.g, 'down', false, curMood()); drawCrib(player.x, player.y, true); drawEmote(player.fx * ts + ts / 2, player.fy * ts + ts * .2); }
    else { const nerv = statuses().some(x => x.id === 'nerv') ? (tick % 6 < 3 ? 1 : -1) * ts / 32 : 0; drawPerson(player.fx * ts + ts / 2 + nerv, player.fy * ts + ts, playerLook(), st.age, S.g, player.dir, player.path.length > 0, curMood()); drawEmote(player.fx * ts + ts * .95, player.fy * ts + ts - ts * (st.age >= 12 ? 1.25 : st.age >= 9 ? 1.05 : .8)); drawStatus(player.fx * ts + ts / 2, player.fy * ts + ts - ts * (st.age >= 12 ? 1.15 : st.age >= 9 ? .95 : .7)); }
  } });
  ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
  moveStep();
  requestAnimationFrame(draw);
}

/* ---------- 地圖小特效：點擊標記、走路揚塵、出口閃光、表情泡泡 ---------- */
let tapMark = null;
const dust = [];
function drawMapFx(open) {
  const p = ts / 16;
  if (tapMark) {
    const k = (tick - tapMark.t) / 22;
    if (k >= 1) tapMark = null;
    else {
      const X = tapMark.x * ts, Y = tapMark.y * ts, d = (2 + k * 4) * p, L = 4 * p;
      ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff8ec';
      for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const cx = sx ? X + ts - d : X + d, cy = sy ? Y + ts - d : Y + d;
        R(sx ? cx - L : cx, cy - p / 2 - (sy ? p : 0), L, p * 1.5, '#fff8ec'); R(cx - (sx ? p * 1.5 : 0), sy ? cy - L : cy, p * 1.5, L, '#fff8ec');
      }
      ctx.globalAlpha = 1;
    }
  }
  if (player.path.length && tick % 9 === 0 && !stage().noWalk) dust.push({ x: player.fx * ts + ts / 2 + (Math.random() - .5) * ts * .3, y: player.fy * ts + ts * .92, t: tick });
  for (let i = dust.length - 1; i >= 0; i--) {
    const k = (tick - dust[i].t) / 24; if (k >= 1) { dust.splice(i, 1); continue; }
    ctx.globalAlpha = .55 * (1 - k); const s = (1.5 + k * 2.5) * p;
    R(dust[i].x - s / 2, dust[i].y - k * 4 * p - s / 2, s, s, '#f3e6cf');
  }
  ctx.globalAlpha = 1;
  if (open) stage().map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== 'X') return;
    const ph = (tick + x * 17) % 40; if (ph > 20) return;
    ctx.globalAlpha = 1 - ph / 20; R(x * ts + ((x * 5 + (tick >> 3)) % 12 + 2) * p, y * ts + (12 - ph * .5) * p, 1.5 * p, 1.5 * p, '#fff3a0'); ctx.globalAlpha = 1;
  }));
}
function drawEmote(x, y) {
  const m = curMood(); if (!m) return;
  const p = ts / 16, b = Math.sin(tick / 6) * p;
  if (m === 'happy') { // 音符
    R(x + 2 * p, y - 7 * p + b, p * 1.2, 6 * p, '#e0912f'); R(x + 2 * p, y - 7 * p + b, 3.5 * p, p * 1.2, '#e0912f');
    R(x, y - 2 * p + b, 3 * p, 2.4 * p, '#e0912f'); R(x + .4 * p, y - 1.6 * p + b, 2.2 * p, 1.6 * p, '#ffd27a');
  } else { // 汗滴
    R(x + p, y - 5 * p + b * .5, 2 * p, 2 * p, '#7fd0ff'); R(x + .5 * p, y - 3 * p + b * .5, 3 * p, 3 * p, '#7fd0ff'); R(x + p, y - 2.5 * p + b * .5, p, p, '#e6f7ff');
  }
}

/* ---------- 角色狀態：依血糖與能力值改變外觀 ---------- */
function statuses() {
  if (!S) return [];
  const st = [], bs = S.bs || 90, k = S.stats;
  if (S.buff && S.buff.st === S.stage) st.push({ id: S.buff.sp > 1 ? 'fit' : 'tired', t: S.buff.t, sp: S.buff.sp });
  if (bsOn() && bs < BS_LO) st.push({ id: 'low', t: '頭暈、冒冷汗：血糖偏低', sp: .7 });
  else if (bsOn() && bs > BS_HI) st.push({ id: 'high', t: '昏昏欲睡：血糖太高，走路變慢', sp: .6 });
  if (S.hp != null && S.hp <= 1) st.push({ id: 'tired', t: S.hp ? '沒力氣：體力快用完了，走路變慢' : '走不動了：體力用完了，先找食物', sp: S.hp ? .6 : .45 });
  if (stage().age >= 9) {
    if (k.calm <= 3) st.push({ id: 'nerv', t: '有點緊張：抗壓力低', sp: 1 });
    if (k.fit >= 8) st.push({ id: 'fit', t: '精神很好：體能佳，走路比較快', sp: 1.3 });
    else if (k.fit <= 3) st.push({ id: 'tired', t: '容易喘：體能比較差', sp: .8 });
    if (k.focus >= 8) st.push({ id: 'focus', t: '頭腦清楚：專注力高', sp: 1 });
  }
  return st;
}
// 有變慢的狀態時，變快的效果不算（血糖太高就是會想睡、走不快）
function walkMul() { const st = statuses(), slow = st.filter(x => x.sp < 1); return (slow.length ? slow : st).reduce((m, x) => m * x.sp, 1); }
let lastStepT = 0;
function drawStatus(cx, top) {
  const st = statuses(); if (!st.length) return;
  const p = ts / 11;
  st.slice(0, 2).forEach((s, j) => {
    const x = cx + (j ? 7 : -7) * p * (st.length > 1 ? 1 : 0), y = top - 3 * p;
    if (s.id === 'low') { for (let i = 0; i < 3; i++) { const a = tick / 12 + i * 2.1; R(x + Math.cos(a) * 5 * p - p, y + Math.sin(a) * 2 * p - p, 2 * p, 2 * p, '#ffd27a'); } R(x + 5 * p, y + 4 * p + (tick / 4 % 6) * p * .3, p * 1.4, p * 2, '#7fd0ff'); }
    if (s.id === 'high') { ctx.fillStyle = '#9b8cff'; ctx.font = `900 ${Math.round(5 * p)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('Zz', x + 3 * p + Math.sin(tick / 15) * p, y - (tick / 3 % 8) * p * .25); }
    if (s.id === 'nerv') { R(x - 5 * p, y + 5 * p + (tick / 5 % 5) * p * .4, p * 1.4, p * 2, '#7fd0ff'); R(x + 5 * p, y + 3 * p + ((tick / 5 + 2) % 5) * p * .4, p * 1.4, p * 2, '#7fd0ff'); }
    if (s.id === 'fit') { const f = tick / 6 % 4 < 2; R(x - 6 * p, y + (f ? 0 : 2) * p, p, p, '#fff38a'); R(x + 6 * p, y + (f ? 2 : 0) * p, p, p, '#fff38a'); R(x, y - 2 * p + (f ? p : 0), p, p, '#fff38a'); }
    if (s.id === 'tired') { const r = (tick / 4 % 10) * p * .3; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(x + 6 * p + r, y + 6 * p, 1.6 * p, 0, 7); ctx.fill(); }
    if (s.id === 'focus') { R(x - 1.5 * p, y - p, 3 * p, 3 * p, '#ffe066'); R(x - p, y + 2 * p, 2 * p, p, '#8a8a8a'); }
  });
}
function statusHud() {
  const el = $('#hud-st'); if (!el) return;
  const st = statuses();
  el.hidden = !st.length; el.innerHTML = st.slice(0, 2).map(x => `<span>${esc(x.t)}</span>`).join('');
}
setInterval(statusHud, 600);

/* ---------- 移動 ---------- */
function walkable(x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  const ch = stage().map[y][x];
  if (SOLID.has(ch)) return false;
  if (npcAt(x, y)) return false;
  return true;
}
function bfs(sx, sy, goal) {
  const q = [[sx, sy]], prev = new Map([[sx + ',' + sy, null]]);
  while (q.length) {
    const [x, y] = q.shift();
    if (goal(x, y)) { const path = []; let k = x + ',' + y; while (k && k !== sx + ',' + sy) { path.unshift(k.split(',').map(Number)); k = prev.get(k); } return path; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (!prev.has(k) && walkable(nx, ny)) { prev.set(k, x + ',' + y); q.push([nx, ny]); }
    }
  }
  return null;
}
function faceTo(x, y) {
  const dx = x - player.x, dy = y - player.y;
  player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}
function moveStep() {
  if (!player.path.length) { lastStepT = 0; return; }
  // 依實際經過的時間移動：120Hz 螢幕不會走得比較快
  const now = performance.now(), dt = lastStepT ? Math.min(50, now - lastStepT) : 16.7; lastStepT = now;
  const [tx, ty] = player.path[0], sp = 0.14 * walkMul() * dt / 16.7;
  const dx = tx - player.fx, dy = ty - player.fy;
  if (Math.abs(dx) + Math.abs(dy) <= sp) {
    player.fx = player.x = tx; player.fy = player.y = ty; player.path.shift();
    const fd = !busy && foodAt(tx, ty); if (fd) { player.path = []; player.onArrive = null; eatFood(fd); return; }
    const cf = !busy && chanceAt(tx, ty); if (cf) { player.path = []; player.onArrive = null; triggerChance(cf); return; }
    if (!player.path.length && player.onArrive) { const f = player.onArrive; player.onArrive = null; f(); }
  } else {
    player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    player.fx += Math.sign(dx) * Math.min(sp, Math.abs(dx)); player.fy += Math.sign(dy) * Math.min(sp, Math.abs(dy));
  }
}
function goTo(x, y) {
  if (busy) return;
  const n = npcAt(x, y);
  if (stage().noWalk) { // 嬰兒還不會走路：點人或物品直接觸發
    if (n) return talk(n);
    { const fd = foodAt(x, y); if (fd) return eatFood(fd); }
    if (stage().map[y] && stage().map[y][x] === 'X') return exitOpen() ? nextStage() : toast('還有人在等你！先點頭上有 ! 或 ? 的人或物品。');
    return toast('寶寶還不會走路，點一點家人或物品就好。');
  }
  if (n) {
    const adj = (ax, ay) => Math.abs(ax - x) + Math.abs(ay - y) === 1;
    if (adj(player.x, player.y)) { faceTo(x, y); return talk(n); }
    const p = bfs(player.x, player.y, adj);
    if (p) { player.path = p; player.onArrive = () => { faceTo(x, y); talk(n); }; }
    return;
  }
  if (stage().map[y] && stage().map[y][x] === 'X') {
    if (!exitOpen()) return toast('還有人在等你！先找頭上有 ! 或 ? 的人或物品。');
    const p = bfs(player.x, player.y, (a, b) => a === x && b === y);
    if (p) { player.path = p; player.onArrive = nextStage; }
    return;
  }
  const p = bfs(player.x, player.y, (a, b) => a === x && b === y);
  if (p) { player.path = p; player.onArrive = null; tapMark = { x, y, t: tick }; }
}
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect();
  goTo(Math.floor((e.clientX - r.left) / ts), Math.floor((e.clientY - r.top) / ts));
});
document.addEventListener('keydown', e => {
  if ($('#game').hidden || busy || player.path.length || (S && stage().noWalk)) return;
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (!d) return;
  e.preventDefault();
  const nx = player.x + d[0], ny = player.y + d[1];
  faceTo(nx, ny);
  const n = npcAt(nx, ny);
  if (n) return talk(n);
  if (stage().map[ny] && stage().map[ny][nx] === 'X') return goTo(nx, ny);
  if (walkable(nx, ny)) player.path = [[nx, ny]];
});

/* ---------- HUD ---------- */
function hud() {
  if (!S) return;
  const st = stage();
  $('#hud-name').textContent = S.name;
  $('#hud-lv').textContent = 'Lv ' + level();
  $('#hud-rank').textContent = rankOf(level()).t;
  extraInit(); $('#hud-hp').innerHTML = hpHTML(); $('#hud-hp').title = `體力 ${S.hp}／${HP_MAX}`;
  { const li = lvInfo(); $('#hud-xp').style.width = li.rest / li.need * 100 + '%'; }
  $('#hud-stage').textContent = `第${S.stage + 1}站　${st.title}・${st.age}歲`;
  $('#hud-h').textContent = heightAt(st.age) + ' cm';
  bsHud();
}
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2600); }

/* ---------- 對話框 ---------- */

/* ---------- 中文換行：以「詞」為單位，不把詞拆開，標點不放行首 ---------- */
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null;
const NO_START = /^[，。、！？；：）」』】》…—～％,.!?;:)\]%]/, NO_END = /[（「『【《(\[]$/;
const segWords = t => SEG ? [...SEG.segment(t)].map(s => s.segment) : [...t];
const canBreakBefore = (a, b) => !NO_START.test(b) && !NO_END.test(a);
let wbrBusy = false;
function wbrify(root) {
  if (!SEG || wbrBusy) return;
  wbrBusy = true;
  try {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement && !n.parentElement.closest('svg,script,style,textarea,canvas,#dlg-text') && /[一-鿿].*[一-鿿]/.test(n.data)) ? 1 : 2 });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    for (const n of list) {
      // 換行規則：一句話（。！？）講完才換行；逗號隔開的短句（6 字以內）不拆開
      const pe = n.parentElement, sentBr = !pe.closest('button,.pill,.chip,.skill,td,th,.ochip,.otrack,.hearts,#hud-st,#toast');
      const parts = [];
      n.data.split(/(?<=[，、；：。！？])/).forEach(c => { if (c.replace(/[，、；：。！？「」（）\s]/g, '').length <= 6) parts.push(c); else parts.push(...segWords(c)); });
      const brAfter = t => sentBr && /[。！？]$/.test(t);
      const nx = n.nextSibling, tailBr = brAfter(n.data) && nx && nx.nodeName !== 'BR' && (nx.textContent || '').trim();
      if (parts.length < 2 && !tailBr) continue;
      const frag = document.createDocumentFragment();
      let buf = parts[0];
      for (let k = 1; k < parts.length; k++) {
        if (brAfter(parts[k - 1]) && !/^[」』）)]/.test(parts[k])) { frag.appendChild(document.createTextNode(buf)); frag.appendChild(document.createElement('br')); buf = parts[k]; }
        else if (canBreakBefore(parts[k - 1], parts[k])) { frag.appendChild(document.createTextNode(buf)); frag.appendChild(document.createElement('wbr')); buf = parts[k]; }
        else buf += parts[k];
      }
      frag.appendChild(document.createTextNode(buf));
      if (tailBr) frag.appendChild(document.createElement('br'));
      n.replaceWith(frag);
    }
  } finally { wbrBusy = false; }
}
{
  const mo = new MutationObserver(ms => { const roots = new Set(ms.map(m => m.target.nodeType === 1 ? m.target : m.target.parentElement).filter(Boolean)); mo.disconnect(); roots.forEach(wbrify); watch(); });
  const watch = () => ['#ov-card', '#todo', '#toast', '#hud-st'].forEach(s => { const el = document.querySelector(s); if (el) mo.observe(el, { childList: true, subtree: true, characterData: true }); });
  watch();
}
const dlg = $('#dlg');
function say(who, text) {
  return new Promise(res => {
    dlg.hidden = false;
    $('#dlg-who').textContent = who; $('#dlg-who').hidden = !who;
    const full = fill(text), body = $('#dlg-text');
    let i = 0, done = false;
    // 先排好整段（以詞為單位換行），再一個詞一個詞顯示，版面不會跳動
    const words = segWords(full);
    body.innerHTML = words.map((w, k) => (k && canBreakBefore(words[k - 1], w) ? '<wbr>' : '') + `<span class="tw">${esc(w)}</span>`).join('');
    const sp = body.querySelectorAll('.tw');
    const iv = setInterval(() => { for (let n = 0; n < 2 && i < sp.length; n++) sp[i++].classList.add('on'); if (i >= sp.length) { clearInterval(iv); done = true; } }, 40);
    const next = e => {
      e.preventDefault();
      if (!done) { clearInterval(iv); sp.forEach(s => s.classList.add('on')); done = true; return; }
      dlg.removeEventListener('pointerup', next); document.removeEventListener('keydown', key);
      dlg.hidden = true; res();
    };
    const key = e => { if (e.key === 'Enter' || e.key === ' ') next(e); };
    dlg.addEventListener('pointerup', next); document.addEventListener('keydown', key);
  });
}

/* ---------- 視窗 ---------- */
const ov = $('#ov'), card = $('#ov-card');
function openOv(html, cls = '') { const fresh = ov.hidden; card.className = 'win ' + cls + (fresh ? ' enter' : ' swap'); card.innerHTML = html; ov.hidden = false; card.scrollTop = 0; card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; }
function closeOv() { ov.hidden = true; card.innerHTML = ''; }
const waitClick = sel => new Promise(r => $(sel, card).addEventListener('click', r, { once: true }));

/* ---------- 圖表 ---------- */
function chartSVG(c) {
  const VW = 600, VH = 300, L = 56, Rm = 16, T = 18, B = 44;
  const xs = c.xs, x0 = xs[0], x1 = xs[xs.length - 1];
  const X = v => L + (v - x0) / (x1 - x0) * (VW - L - Rm), Y = v => T + (1 - (v - c.ymin) / (c.ymax - c.ymin)) * (VH - T - B);
  let s = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${esc(c.yl)}隨${esc(c.xl)}變化的折線圖">`;
  if (c.band) {
    const pts = xs.map((x, i) => `${X(x)},${Y(c.band.hi[i])}`).concat(xs.map((x, i) => `${X(x)},${Y(c.band.lo[i])}`).reverse());
    s += `<polygon points="${pts.join(' ')}" fill="#2a2238" opacity=".1"/>`;
    if (c.band.label) s += `<text x="${L + 6}" y="${Y(c.band.hi[0]) + 16}" text-anchor="start" class="ct">${esc(c.band.label)}</text>`;
  }
  const yt = c.yt || 5;
  for (let i = 0; i <= yt; i++) {
    const v = c.ymin + (c.ymax - c.ymin) * i / yt, y = Y(v);
    s += `<line x1="${L}" x2="${VW - Rm}" y1="${y}" y2="${y}" stroke="#2a2238" opacity=".1"/>`;
    if (!c.noTicks && !c.noY) s += `<text x="${L - 8}" y="${y + 5}" text-anchor="end" class="ct">${Math.round(v)}</text>`;
  }
  if (!c.noTicks) xs.forEach(x => { if (Number.isInteger(x)) s += `<text x="${X(x)}" y="${VH - B + 20}" text-anchor="middle" class="ct">${x}</text>`; });
  s += `<line x1="${L}" x2="${VW - Rm}" y1="${VH - B}" y2="${VH - B}" stroke="#2a2238" stroke-width="2"/><line x1="${L}" x2="${L}" y1="${T}" y2="${VH - B}" stroke="#2a2238" stroke-width="2"/>`;
  s += `<text x="${(L + VW - Rm) / 2}" y="${VH - 6}" text-anchor="middle" class="ct">${esc(c.xl)}</text>`;
  s += `<text transform="translate(16 ${(T + VH - B) / 2}) rotate(-90)" text-anchor="middle" class="ct">${esc(c.yl)}</text>`;
  (c.marks || []).forEach(m => { s += `<line x1="${X(m.x)}" x2="${X(m.x)}" y1="${T}" y2="${VH - B}" stroke="#2a2238" stroke-dasharray="4 4" opacity=".5"/><text x="${X(m.x) + 5}" y="${T + 14}" class="ct">${esc(m.l)}</text>`; });
  // 多條線：在左上角畫圖例，避免線尾標籤互相重疊
  if (c.series.length > 1 && !c.noTicks) c.series.forEach((se, k) => { const lx = L + 14 + k * 78; s += `<line x1="${lx}" x2="${lx + 26}" y1="${T + 16}" y2="${T + 16}" stroke="${se.c}" stroke-width="5"/><text x="${lx + 32}" y="${T + 23}" class="cl" fill="${se.c}">${esc(se.n)}</text>`; });
  if (c.band && c.band.legend && !c.noTicks) { const lx = L + 14 + (c.series.length > 1 ? c.series.length * 78 + 10 : 0); s += `<rect x="${lx}" y="${T + 7}" width="26" height="18" fill="#2a2238" opacity=".15"/><text x="${lx + 32}" y="${T + 22}" class="ct">${esc(c.band.legend)}</text>`; }
  c.series.forEach(se => {
    s += `<polyline fill="none" stroke="${se.c}" stroke-width="4" stroke-linejoin="round" points="${xs.map((x, i) => X(x) + ',' + Y(se.ys[i])).join(' ')}"/>`;
  });
  if (c.series.length > 1 && c.noTicks) c.series.forEach((se, k) => { const i = k ? 6 : 1; s += `<text x="${X(xs[i]) + 8}" y="${Y(se.ys[i]) - 8}" class="cl" fill="${se.c}">${esc(se.n)}</text>`; });
  (c.pts || []).forEach(pt => { const x = X(xs[pt.i]), y = Y(c.series[0].ys[pt.i]); s += `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#2a2238" stroke-width="2.5"/><text x="${x}" y="${y - 14}" text-anchor="middle" class="cl">${pt.l}</text>`; });
  return s + '</svg>';
}
function tableHTML(t) {
  return `<div class="scroll"><table class="data"><thead><tr>${t.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((v, i) => i ? `<td class="num">${v}</td>` : `<th>${esc(v)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- 選擇題 ---------- */
/* 選項作答：a 是數字＝單選；a 是陣列＝多選（點選後按「確定」） */
async function pickOpt(a) {
  const btns = [...card.querySelectorAll('.opt')];
  let pick;
  if (Array.isArray(a)) {
    const box = card.querySelector('.opts'); box.insertAdjacentHTML('afterend', '<div class="row"><button class="btn go" id="mok" disabled>確定</button></div>');
    const ok = $('#mok', card), sel = new Set();
    btns.forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); b.classList.toggle('on', sel.has(i)); ok.disabled = !sel.size; }));
    await new Promise(r => ok.addEventListener('click', r, { once: true }));
    ok.parentElement.remove(); pick = [...sel];
  } else pick = await new Promise(r => btns.forEach(b => b.addEventListener('click', () => r(+b.dataset.i), { once: true })));
  const want = [].concat(a), got = [].concat(pick);
  const right = want.length === got.length && want.every(i => got.includes(i));
  btns.forEach(b => { b.disabled = true; const i = +b.dataset.i; if (want.includes(i)) b.classList.add('right'); else if (got.includes(i)) b.classList.add('wrong'); });
  return right;
}
const optAns = (v) => [].concat(v.a).map(i => fill(v.opts[i])).join('、');
async function quiz(s) {
  const v = s[S.g] ? { ...s, ...s[S.g] } : s;
  const keep = v.chart || v.table || v.keep;
  const order = v.opts.map((_, i) => i);
  if (!keep) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  openOv(`<p class="kicker">${esc(D.TAGS[v.tag])}</p><h2 class="q">${esc(fill(v.q))}${Array.isArray(v.a) ? '<small class="multi">（可以選不只一個）</small>' : ''}</h2>
    ${v.chart ? `<div class="chart">${chartSVG(D.CHARTS[v.chart])}</div>` : ''}${v.table ? tableHTML(D.RULER_TABLE) : ''}
    <div class="opts">${order.map((i, k) => `<button class="opt" data-i="${i}"><b>${'ABCD'[k]}</b><span>${esc(fill(v.opts[i]))}</span></button>`).join('')}</div>
    <div class="fb" hidden></div>`);
  const ok = await pickOpt(v.a);
  const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (ok ? 'ok' : 'no');
  fb.innerHTML = `<strong>${ok ? '答對了！+10 XP' : '答錯了，正確答案是：' + esc(optAns(v))}</strong><p>${esc(fill(v.why))}</p><button class="btn go">繼續</button>`;
  record(v.tag, ok);
  if (!ok && curRef) addWrong(curRef);
  $('.go', card).focus();
  await waitClick('.go'); closeOv();
}


/* 傳導路徑圖：藍色＝刺激到中樞（傳入），紅色＝中樞到動器（傳出）。座標是原圖 802×1961
   dots：[x, y, 名稱, 文字方向, 出現時機(0 起點/1 藍線到/2 紅線途中/3 紅線到), 角色] */
const NPATH = {
  grasp: { s: [[722, 1110], [655, 820], [585, 545], [398, 545]], m: [[398, 585], [565, 585], [625, 835], [690, 1125]],
    dots: [[722, 1110, '手心', 'e', 0, '受器'], [398, 565, '脊髓', 'e', 1, '中樞'], [645, 900, '手部肌肉', 'e', 3, '動器']] },
  drive: { s: [[528, 222], [470, 190], [400, 140]], m: [[395, 160], [395, 320], [395, 1060], [330, 1160], [305, 1500], [295, 1860]],
    dots: [[528, 222, '眼', 's', 0, '受器'], [400, 140, '大腦', 'e', 1, '中樞'], [395, 700, '脊髓', 'e', 2, ''], [300, 1300, '腿部肌肉', 'e', 3, '動器']] },
};
function nerveFig(k) {
  return `<div class="ofig"><svg viewBox="0 0 802 1961" class="nfig" data-k="${k}"><image href="img/nerve-body.png" x="0" y="0" width="802" height="1961"/><g class="npath"></g></svg>
    <p class="nleg"><span><i class="s"></i>刺激 → 中樞</span><span><i class="m"></i>中樞 → 動器</span></p><button class="btn small nreplay" type="button">再看一次</button></div>`;
}
let nerveRun = 0;
async function drawNerve(k) {
  const P = NPATH[k], svg = card.querySelector('.nfig'); if (!P || !svg) return;
  const run = ++nerveRun, live = () => run === nerveRun && svg.isConnected;
  const pts = a => a.map(p => p.join(',')).join(' ');
  const g = svg.querySelector('.npath');
  g.innerHTML = `<polyline class="ns" points="${pts(P.s)}"/><polyline class="nm" points="${pts(P.m)}"/>
    ${P.dots.map(([x, y, t, a, w, r]) => { const tx = a === 'e' ? x - 30 : x + 30, an = a === 'e' ? 'end' : 'start';
      return `<g class="nd" data-w="${w}"><circle cx="${x}" cy="${y}" r="16"/><text x="${tx}" y="${y + 14}" text-anchor="${an}">${t}${r ? `<tspan class="nr r${w}" x="${tx}" dy="58">${r}</tspan>` : ''}</text></g>`; }).join('')}`;
  const [a, b] = g.querySelectorAll('polyline');
  for (const el of [a, b]) { const L = el.getTotalLength(); el.style.transition = 'none'; el.style.strokeDasharray = L; el.style.strokeDashoffset = L; }
  const show = w => g.querySelectorAll(`.nd[data-w="${w}"]`).forEach(d => d.classList.add('on'));
  a.getBoundingClientRect(); a.style.transition = b.style.transition = '';
  await sleep(150); if (!live()) return; show(0);
  await sleep(450); if (!live()) return; a.style.strokeDashoffset = 0;
  await sleep(950); if (!live()) return; show(1);
  await sleep(450); if (!live()) return; b.style.strokeDashoffset = 0;
  await sleep(450); if (!live()) return; show(2);
  await sleep(500); if (!live()) return; show(3);
}

/* ---------- 拖拉字卡：排出傳導路徑 ---------- */
async function orderCards(s) {
  const all = s.seq.map((t, i) => ({ t, i })).concat((s.extra || []).map((t, k) => ({ t, i: -1 - k })));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const n = s.seq.length, slots = Array(n).fill(null);
  let tries = 0, firstOk = null;
  openOv(`<p class="kicker">${esc(D.TAGS[s.tag])}・排排看</p><h2 class="q">${esc(fill(s.q))}</h2>
    <p class="muted ohint">把字卡<b>拖到格子裡</b>，也可以<b>點字卡</b>放進下一個空格；點格子裡的字卡可以拿回來。${s.extra && s.extra.length ? '有字卡用不到喔！' : ''}</p>
    <div class="otrack"><span class="ostart">${esc(s.start)}</span>${slots.map((_, k) => `<span class="oarr">→</span><span class="oslot" data-k="${k}"><em>${k + 1}</em></span>`).join('')}</div>
    <div class="opool"></div>
    <div class="fb" hidden></div><div class="row"><button class="btn go ocheck" hidden>檢查</button></div>`, 'mini order');
  if (s.fig) { const w = document.createElement('div'); w.className = 'omain'; while (card.firstChild) w.appendChild(card.firstChild); card.appendChild(w); card.insertAdjacentHTML('beforeend', nerveFig(s.fig)); card.classList.add('has-fig', 'wide'); card.querySelector('.nreplay').onclick = () => drawNerve(s.fig); drawNerve(s.fig); }
  const pool = $('.opool', card), check = $('.ocheck', card);
  const chip = c => `<button class="ochip" data-c="${c.i}">${esc(c.t)}</button>`;
  const inSlot = c => slots.some(x => x && x.i === c.i);
  let locked = false;
  const render = () => {
    card.querySelectorAll('.oslot').forEach((el, k) => { el.innerHTML = slots[k] ? chip(slots[k]) : `<em>${k + 1}</em>`; el.classList.toggle('on', !!slots[k]); el.classList.remove('right', 'wrong'); });
    pool.innerHTML = all.filter(c => !inSlot(c)).map(chip).join('');
    check.hidden = slots.some(x => !x) || locked;
  };
  const byId = id => all.find(c => c.i === +id);
  const tapChip = (c, fromSlot) => { if (fromSlot >= 0) slots[fromSlot] = null; else { const k = slots.indexOf(null); if (k >= 0) slots[k] = c; } render(); };
  render();
  card.addEventListener('pointerdown', e => {
    const el = e.target.closest('.ochip'); if (!el || locked) return;
    e.preventDefault();
    const c = byId(el.dataset.c), fromSlot = el.closest('.oslot') ? +el.closest('.oslot').dataset.k : -1;
    const x0 = e.clientX, y0 = e.clientY; let ghost = null;
    const move = ev => {
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) { ghost = el.cloneNode(true); ghost.classList.add('ghost'); document.body.appendChild(ghost); el.classList.add('lift'); }
      if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; card.querySelectorAll('.oslot').forEach(sl => sl.classList.remove('hov')); const t = document.elementFromPoint(ev.clientX, ev.clientY); const sl = t && t.closest('.oslot'); if (sl) sl.classList.add('hov'); }
    };
    const up = ev => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (!ghost) return tapChip(c, fromSlot);
      ghost.remove();
      const t = document.elementFromPoint(ev.clientX, ev.clientY), sl = t && t.closest('.oslot');
      if (sl) { const k = +sl.dataset.k; if (fromSlot >= 0) { slots[fromSlot] = slots[k]; slots[k] = c; } else slots[k] = c; }
      else if (fromSlot >= 0 && t && t.closest('.opool')) slots[fromSlot] = null;
      render();
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
  const fb = $('.fb', card);
  while (true) {
    await new Promise(r => check.addEventListener('click', r, { once: true }));
    tries++;
    const ok = slots.every((x, k) => x.i === k);
    if (firstOk === null) firstOk = ok;
    locked = true; check.hidden = true;
    card.querySelectorAll('.oslot').forEach((el, k) => el.classList.add(slots[k].i === k ? 'right' : 'wrong'));
    if (!ok) miss();
    fb.hidden = false; fb.className = 'fb pop ' + (ok ? 'ok' : 'no');
    if (ok || tries >= 2) {
      fb.innerHTML = `<strong>${ok ? (tries === 1 ? '排對了！+10 XP' : '這次排對了！') : '正確的順序是：'}</strong>${ok ? '' : `<p>${esc(s.start)} → ${s.seq.map(esc).join(' → ')}</p>`}<p>${esc(fill(s.why))}</p><button class="btn go2">繼續</button>`;
      record(s.tag, firstOk);
      await waitClick('.go2'); closeOv(); return;
    }
    fb.innerHTML = `<strong>紅色的格子放錯了。</strong><p>${esc(s.hint || '想一想：訊息要先「傳入」中樞，中樞處理後再「傳出」到動器。')}</p><button class="btn go2">把錯的拿回來，再試一次</button>`;
    await waitClick('.go2');
    slots.forEach((x, k) => { if (x.i !== k) slots[k] = null; });
    locked = false; fb.hidden = true; render();
  }
}

/* ---------- 回合挑戰 ---------- */
function foeHTML(f) {
  return `<div class="foe" style="--fc:${f.color}"><div class="foe-body"><span class="eye l"></span><span class="eye r"></span><span class="glyph">${esc(f.glyph)}</span></div></div>`;
}
async function battle(s) {
  // 保險：若事件順序不同而缺少招式，先補學，避免卡關
  const need = [...new Set(s.rounds.flatMap(r => r.a))].filter(id => !S.skills.includes(id));
  if (need.length) await learnSkills(need);
  const total = s.rounds.length;
  let hp = total;
  for (let ri = 0; ri < total; ri++) {
    const r = s.rounds[ri];
    let first = true;
    while (true) {
      const sel = [];
      const need = r.a.length;
      const sk = S.skills.slice();
      const grp = sys => sk.filter(id => D.SKILLS[id].sys === sys).map(id => `<button class="skill ${sys}" data-id="${id}"><span>${esc(skillName(id))}</span><small>${esc(glandName(id))}</small></button>`).join('');
      openOv(`<div class="arena">
          <div class="foe-wrap"><canvas class="me-cv" width="64" height="76" aria-label="${esc(S.name)}"></canvas>${foeHTML(s)}<div class="foe-name">${esc(s.foe)}</div>
            <div class="hp"><i style="width:${hp / total * 100}%"></i></div></div>
          <div class="bq"><span class="kicker">第 ${ri + 1}／${total} 回合・${esc(D.TAGS[r.tag])}</span><p>${esc(fill(r.q))}</p>
            ${need > 1 ? `<div class="slots">${Array.from({ length: need }, (_, k) => `<span class="slot" data-k="${k}">${r.seq ? (k ? '再' : '先') : '招式 ' + (k + 1)}</span>`).join('')}</div>` : ''}</div>
        </div>
        <div class="skills${sk.some(id => D.SKILLS[id].sys === 'endo') ? ' both' : ''}"><div class="sg"><h3 class="neuro-t">神經系統</h3><div class="sgrid">${grp('neuro')}</div></div>
          ${sk.some(id => D.SKILLS[id].sys === 'endo') ? `<div class="sg"><h3 class="endo-t">內分泌系統</h3><div class="sgrid">${grp('endo')}</div></div>` : ''}</div>
        <div class="fb" hidden></div><div class="row"><button class="btn ghost undo" hidden>重選</button><button class="btn go" hidden>出招！</button></div>`, 'battle');
      const slots = card.querySelectorAll('.slot');
      const go = $('.go', card), undo = $('.undo', card);
      const me = md => { const c = $('.me-cv', card); if (!c) return; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 64, 76); SPRITES.draw(x, 32, 72, 2.9, playerLook(), stage().age, S.g, 'right', 0, true, md); };
      me('');
      const refresh = () => {
        slots.forEach((el, k) => { el.textContent = sel[k] ? skillName(sel[k]) : (r.seq ? (k ? '再' : '先') : '招式 ' + (k + 1)); el.classList.toggle('on', !!sel[k]); });
        go.hidden = sel.length < need; undo.hidden = !sel.length || need === 1;
        card.querySelectorAll('.skill').forEach(b => b.classList.toggle('sel', sel.includes(b.dataset.id)));
      };
      const fire = await new Promise(res => {
        card.querySelectorAll('.skill').forEach(b => b.addEventListener('click', () => {
          const id = b.dataset.id;
          if (sel.includes(id)) { sel.splice(sel.indexOf(id), 1); return refresh(); }
          if (sel.length >= need) return;
          sel.push(id); refresh();
          if (need === 1) res(true);
        }));
        undo.addEventListener('click', () => { sel.length = 0; refresh(); });
        go.addEventListener('click', () => res(true));
      });
      if (!fire) continue;
      const ok = r.seq ? sel.every((id, k) => id === r.a[k]) : (sel.length === need && r.a.every(id => sel.includes(id)));
      card.querySelectorAll('.skill').forEach(b => b.disabled = true);
      go.hidden = true; undo.hidden = true;
      const fb = $('.fb', card); fb.hidden = false;
      if (ok) {
        hp--;
        record(r.tag, first, true);
        me('happy');
        $('.hp i', card).style.width = hp / total * 100 + '%';
        $('.foe', card).classList.add('hit');
        { const b = $('.foe', card).getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + b.height / 2, { n: 14, colors: ['#fff3a0', '#ffffff', '#ffd27a'], speed: 260 }); }
        fb.className = 'fb pop ok';
        fb.innerHTML = `<strong>${first ? '命中！+10 XP' : '命中！+3 XP'}</strong><p>${esc(fill(r.why))}</p><button class="btn go2">${hp ? '下一回合' : '勝利！'}</button>`;
        await waitClick('.go2');
        if (!hp) { // 打倒：怪物倒下、星星散開
          const f = $('.foe', card); f.classList.remove('hit'); f.classList.add('faint');
          const b = f.getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + b.height / 2, { n: 26, colors: ['#ff6b4a', '#ffd27a', '#3b7ddd', '#2fae7f'], speed: 380 });
          FX.text(b.left + b.width / 2, b.top, '勝利！', 'win');
          await sleep(700);
        }
        break;
      } else {
        if (first && curRef) addWrong({ ...curRef, r: ri });
        first = false;
        miss();
        const wrongId = sel.find(id => !r.a.includes(id));
        const m = (wrongId && r.miss[wrongId]) || r.miss.default ||
          (r.seq && r.a.every(id => sel.includes(id)) ? '招式對了，但順序錯了。' : '這招沒有效，再想想看。');
        card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
        me('sad'); setMood('sad'); FX.puff(FX.pt.x, FX.pt.y);
        { const f = $('.foe', card); f.classList.remove('laugh'); void f.offsetWidth; f.classList.add('laugh'); }
        fb.className = 'fb pop no';
        fb.innerHTML = `<strong>沒有效果……</strong><p>${esc(fill(m))}</p><button class="btn go2">再試一次</button>`;
        await waitClick('.go2');
      }
    }
  }
  closeOv();
  toast(`打倒了「${s.foe}」！`);
}

/* ---------- 生活選擇 ---------- */
async function life(s) {
  openOv(`<p class="kicker life-k">生活選擇・沒有標準答案</p><h2 class="q">${esc(fill(s.q))}</h2>
    <div class="opts">${s.opts.map((o, i) => `<button class="opt life" data-i="${i}"><span>${esc(fill(o.l))}</span></button>`).join('')}</div>
    <div class="fb" hidden></div>`);
  const i = await new Promise(r => card.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => r(+b.dataset.i), { once: true })));
  const o = s.opts[i];
  card.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (+b.dataset.i === i) b.classList.add('chosen'); });
  const fx = Object.entries(o.fx).filter(([, v]) => v);
  for (const [k, v] of fx) S.stats[k] = k === 'h' ? S.stats.h + v : clampStat(S.stats[k] + v);
  S.life.push(o.l);
  if (o.set) Object.assign(S, o.set);
  if (o.bs != null) { S.bs = Math.max(50, Math.min(200, (S.bs || 90) + o.bs)); }
  const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb life';
  fb.className = 'fb life pop';
  fb.innerHTML = `<div class="chips">${fx.map(([k, v]) => `<span class="chip ${v > 0 ? 'up' : 'down'}">${k === 'h' ? '長高潛力' : STATN[k]} ${v > 0 ? '+' + v : v}</span>`).join('') || '<span class="chip">能力值沒有變化</span>'}${o.bs && bsOn() ? `<span class="chip ${o.bs > 30 ? 'down' : 'up'}">血糖 ${o.bs > 0 ? '+' + o.bs : o.bs}</span>` : ''}</div><p>${esc(o.note)}</p><button class="btn go">繼續</button>`;
  await waitClick('.go'); closeOv(); hud();
}

/* ---------- 技能與圖鑑 ---------- */
async function learnSkills(ids, title, why) {
  const fresh = ids.filter(id => !S.skills.includes(id));
  if (!fresh.length) return;
  S.skills.push(...fresh);
  openOv(`<p class="kicker">解鎖身體能力</p><h2 class="q">${esc(title || '解鎖新能力')}</h2>${why ? `<p>${esc(fill(why))}</p>` : ''}
    <div class="learn">${fresh.map(id => `<div class="skill ${D.SKILLS[id].sys} big"><span>${esc(skillName(id))}</span><small>${D.SKILLS[id].sys === 'neuro' ? '神經系統' : '內分泌系統'}・${esc(glandName(id))}</small></div>`).join('')}</div>
    <p class="muted">藍色是神經系統，橘色是內分泌系統。</p>
    <button class="btn go">好！</button>`);
  await waitClick('.go'); closeOv();
}
/* 圖鑑卡的流程圖（文字太長的卡片改用圖表示） */
const FLOWS = {
  glycogen: () => {
    const box = (x, y, w, h, t1, t2, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="#2a2238" stroke-width="3"/><text x="${x + w / 2}" y="${y + (t2 ? h / 2 - 4 : h / 2 + 7)}" text-anchor="middle" class="fl-b">${t1}</text>${t2 ? `<text x="${x + w / 2}" y="${y + h / 2 + 18}" text-anchor="middle" class="fl-s">${t2}</text>` : ''}`;
    const arr = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="4" marker-end="url(#fa-${c.slice(1)})"/>`;
    const mk = c => `<marker id="fa-${c.slice(1)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${c}"/></marker>`;
    return `<svg viewBox="0 0 660 290" class="flow" role="img" aria-label="血糖與肝糖的流程圖">
      <defs>${mk('#2a2238')}${mk('#3b7ddd')}${mk('#e0912f')}</defs>
      ${box(10, 40, 130, 64, '食物', '（醣類）', '#fff')}
      ${arr('M140 72 L222 72', '#2a2238')}<text x="181" y="60" text-anchor="middle" class="fl-l">消化吸收</text>
      ${box(226, 34, 190, 76, '血液中的葡萄糖', '＝血糖', '#ffe0d2')}
      ${box(510, 34, 140, 76, '肝糖', '存在肝臟、肌肉', '#fff1c9')}
      ${arr('M416 56 L504 56', '#3b7ddd')}<text x="460" y="26" text-anchor="middle" class="fl-l" style="fill:#2f6fd1">胰島素</text><text x="460" y="46" text-anchor="middle" class="fl-s" style="fill:#2f6fd1">合成肝糖</text>
      ${arr('M510 92 L422 92', '#e0912f')}<text x="466" y="116" text-anchor="middle" class="fl-l" style="fill:#b86a12">升糖素</text><text x="466" y="136" text-anchor="middle" class="fl-s" style="fill:#b86a12">肝臟的肝糖分解</text>
      ${arr('M321 110 L321 186', '#3b7ddd')}<text x="331" y="146" class="fl-l" style="fill:#2f6fd1">胰島素</text><text x="331" y="166" class="fl-s" style="fill:#2f6fd1">葡萄糖進入細胞</text>
      ${box(236, 190, 170, 60, '全身的細胞', '利用葡萄糖產生能量', '#e3f5ec')}
      <text x="10" y="286" class="fl-s">血糖高 → 胰島素讓血糖下降；血糖低 → 升糖素讓血糖上升</text>
    </svg>`;
  },
};
function cardHTML(id, big) {
  const c = D.CARDS[id];
  const body = FLOWS[id] ? FLOWS[id]() : `<p>${esc(c.text)}</p>`;
  return `<article class="dex ${c.sys}${big ? ' big' : ''}"><span class="dex-sys">${c.sys === 'neuro' ? '神經系統' : c.sys === 'endo' ? '內分泌系統' : c.sys === 'immune' ? '免疫與防禦' : '比較'}</span><h3>${esc(c.n)}</h3>${body}</article>`;
}
async function getCard(id) {
  if (S.cards.includes(id)) return;
  S.cards.push(id);
  openOv(`<p class="kicker">身體圖鑑 +1</p>${cardHTML(id, true)}<button class="btn go">收進圖鑑</button>`);
  await waitClick('.go'); closeOv();
}

/* ---------- 小遊戲：冷熱水 ---------- */
async function miniWater() {
  const SKIN = '#f6d3b3', HOT = '#ff8f7e', COLD = '#a9dcff';
  const hand = (side) => `<svg viewBox="0 0 64 96" aria-hidden="true"><g fill="var(--hc)" stroke="#2a2238" stroke-width="3" stroke-linejoin="round">
      <rect x="20" y="2" width="24" height="26" rx="4"/>
      <rect x="10" y="22" width="44" height="40" rx="12"/>
      ${[12, 22.5, 33, 43.5].map((x, i) => `<rect x="${x}" y="52" width="9" height="${[28, 34, 33, 26][side === 'L' ? i : 3 - i]}" rx="4.5"/>`).join('')}
      <rect x="${side === 'L' ? 46 : 2}" y="30" width="16" height="9" rx="4.5" transform="rotate(${side === 'L' ? 35 : -35} ${side === 'L' ? 50 : 14} 34)"/>
    </g></svg>`;
  const bowls = [['A', '熱水', '35～40℃', 'hot'], ['B', '室溫水', '20～25℃', 'room'], ['C', '冰水', '10～15℃', 'cold']];
  const pick = side => `<div class="wpick ${side}" hidden>${['冷', '溫溫的', '熱'].map(t => `<button data-v="${t}">${t}</button>`).join('')}</div>`;
  openOv(`<p class="kicker">實驗・皮膚的溫覺</p><h2 class="q" id="w-ins">點 <b>A 盆</b>，把<b>左手</b>放進熱水</h2>
    <div class="wstage">
      <div class="whand" id="hL" style="left:28%;--hc:${SKIN}">${pick('L')}${hand('L')}<span>左手</span></div>
      <div class="whand" id="hR" style="left:72%;--hc:${SKIN}">${pick('R')}${hand('R')}<span>右手</span></div>
      <div class="bowls">${bowls.map(b => `<button class="bowl ${b[3]}" data-b="${b[0]}"><span class="water"></span><b>${b[0]} 盆</b><small>${b[1]}・${b[2]}</small></button>`).join('')}</div>
    </div>
    <p class="muted" id="w-note">水溫勿過高或過低，以免燙傷或凍傷。</p><div class="fb" hidden></div><div class="row"><button class="btn" id="wchk" hidden>確定</button></div>`, 'mini water');
  const ins = $('#w-ins', card), hL = $('#hL', card), hR = $('#hR', card), note = $('#w-note', card);
  const tapB = want => new Promise(res => {
    const h = e => { const b = e.target.closest('.bowl'); if (!b) return; if (b.dataset.b !== want) { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 400); return; } card.removeEventListener('click', h); res(b); };
    card.addEventListener('click', h);
  });
  const dip = (h, left, color) => { h.style.left = left; h.classList.add('in'); if (color) setTimeout(() => h.style.setProperty('--hc', color), 500); };
  await tapB('A'); dip(hL, '16.7%', HOT);
  ins.innerHTML = '點 <b>C 盆</b>，把<b>右手</b>放進冰水';
  await tapB('C'); dip(hR, '83.3%', COLD);
  ins.innerHTML = '泡著等一下……（真正的實驗要等 3 分鐘）';
  for (let i = 3; i > 0; i--) { note.textContent = `倒數 ${i}`; await sleep(800); }
  note.textContent = '左手泡熱水變得紅紅的，右手泡冰水變得冰冰的。';
  ins.innerHTML = '點 <b>B 盆</b>，把<b>兩手</b>一起放進室溫水';
  await tapB('B');
  hL.classList.remove('in'); hR.classList.remove('in');
  await sleep(250); dip(hL, '41%'); dip(hR, '59%');
  await sleep(650);
  ins.innerHTML = '兩手都在 B 盆裡。<b>左手、右手</b>各覺得水是冷還是熱？';
  note.textContent = '在每隻手旁邊選出它的感覺。';
  const ans = {};
  card.querySelectorAll('.wpick').forEach(p => p.hidden = false);
  const chk = $('#wchk', card);
  card.querySelectorAll('.wpick button').forEach(btn => btn.addEventListener('click', () => {
    const p = btn.parentElement, side = p.classList.contains('L') ? 'L' : 'R';
    if (p.classList.contains('done')) return;
    p.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === btn)); ans[side] = btn.dataset.v;
    chk.hidden = !(ans.L && ans.R);
  }));
  await new Promise(r => chk.addEventListener('click', r, { once: true }));
  chk.hidden = true;
  const right = { L: '冷', R: '熱' }, ok = ans.L === right.L && ans.R === right.R;
  card.querySelectorAll('.wpick').forEach(p => { const side = p.classList.contains('L') ? 'L' : 'R'; p.classList.add('done'); p.querySelectorAll('button').forEach(x => { if (x.dataset.v === right[side]) x.classList.add('right'); else if (x.classList.contains('on')) x.classList.add('wrong'); }); });
  record('lab', ok);
  note.textContent = '';
  const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (ok ? 'ok' : 'no');
  fb.innerHTML = `<strong>${ok ? '答對了！+10 XP' : '正確答案：左手覺得冷，右手覺得熱'}</strong><p>同一盆室溫水，兩手感覺卻相反！左手原本泡熱水，摸到室溫水覺得<b>冷</b>；右手原本泡冰水，摸到室溫水覺得<b>熱</b>。皮膚感覺的是「相對」的冷熱。</p><button class="btn go">繼續</button>`;
  await waitClick('.go'); closeOv();
}

/* ---------- 小遊戲：上路開車（正常／疲勞／酒駕） ---------- */
const DRIVES = [
  { id: 'normal', n: '正常駕駛', desc: '精神很好、沒有喝酒。專心開，遇到黃燈就煞車。', seq: ['light', 'ball', 'ped', 'car', 'light', 'dog'] },
  { id: 'tired', n: '疲勞駕駛', desc: '昨天熬夜打電動，只睡了三小時……眼皮會一直想闔上。', seq: ['light', 'ped', 'car', 'scooter'] },
  { id: 'drunk', n: '酒駕（模擬）', desc: '喝了酒之後開車。畫面會搖晃、看東西有疊影，手腳的動作也會慢半拍。', seq: ['light', 'dog', 'car', 'scooter'] },
];
async function miniDrive() {
  const res = [];
  for (let k = 0; k < DRIVES.length; k++) {
    const d = DRIVES[k];
    openOv(`<p class="kicker">上路開車 ${k + 1}／${DRIVES.length}</p><h2 class="q">第 ${k + 1} 趟：${esc(d.n)}</h2>
      <p>${esc(d.desc)}</p>
      <div class="dhelp"><span>🎡 <b>方向盤</b>：按住左右拖曳，讓車子保持在車道中間</span><span>🟩 <b>油門</b>：按住加速</span><span>🟥 <b>煞車</b>：按住減速、停車</span></div><p class="dkeys">用電腦玩也可以按鍵盤：<kbd>←</kbd><kbd>→</kbd> 轉方向盤，<kbd>↑</kbd> 油門，<kbd>↓</kbd> 煞車</p>
      <div class="row"><button class="btn go">出發！</button></div>`, 'mini drivewin');
    await waitClick('.go');
    const r = await driveRun(d); res.push({ d, rts: r.rts });
    const avg1 = r.rts.length ? r.rts.reduce((a, b) => a + b, 0) / r.rts.length : 0, best = r.rts.length ? Math.min(...r.rts) : 0;
    openOv(`<p class="kicker">上路開車 ${k + 1}／${DRIVES.length}</p><h2 class="q">第 ${k + 1} 趟完成：${esc(d.n)}</h2>
      <div class="dsum">
        <div><span>平均反應時間</span><b>${avg1.toFixed(2)} 秒</b></div>
        <div><span>最快的一次</span><b>${best.toFixed(2)} 秒</b></div>
        <div><span>遇到突發狀況</span><b>${r.evs} 次</b></div>
        <div class="${r.hit ? 'bad' : ''}"><span>撞到</span><b>${r.hit} 次</b></div>
        <div class="${r.red ? 'bad' : ''}"><span>闖紅燈</span><b>${r.red} 次</b></div>
        <div class="${r.off > 3 ? 'bad' : ''}"><span>偏出車道</span><b>${r.off.toFixed(1)} 秒</b></div>
      </div>
      <p>${r.hit || r.red ? '有撞到或闖紅燈，代表反應來不及。' : '沒有撞到、也沒有闖紅燈，開得很安全！'}時速 50 公里時，${avg1.toFixed(2)} 秒的反應時間裡，車子會先往前衝 <b>${(avg1 * 50 / 3.6).toFixed(1)}</b> 公尺才開始煞車。</p>
      <div class="row"><button class="btn go">${k < DRIVES.length - 1 ? '下一趟' : '看三趟比較'}</button></div>`, 'mini');
    await waitClick('.go');
  }
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const n = res[0].rts, rows = res.map(r => ({ n: r.d.n, rt: avg(r.rts) }));
  const mx = Math.max(...rows.map(r => r.rt), 1.2);
  const speed = 50 / 3.6;
  if (n.length >= 2 && n[n.length - 1] < n[0]) S.stats.react = clampStat(S.stats.react + 1);
  S.drive = rows.map(r => +r.rt.toFixed(2)); save();
  openOv(`<p class="kicker">上路開車・結果</p><h2 class="q">三趟的平均反應時間</h2>
    <div class="dres">${rows.map((r, i) => `<div class="dbar"><span>${esc(r.n)}</span><div class="dtrack"><i class="c${i}" style="width:${r.rt / mx * 100}%"></i></div><b>${r.rt.toFixed(2)} 秒</b><small>時速 50 公里時，煞車前多開 <b>${(r.rt * speed).toFixed(1)}</b> 公尺</small></div>`).join('')}</div>
    <p>第一趟每次的反應時間：${n.map(t => t.toFixed(2) + ' 秒').join(' → ')}${n.length >= 2 && n[n.length - 1] < n[0] ? '，越練越快！' : '。'}</p>
    <p class="muted">疲勞時眼皮闔上看不到危險；喝酒後大腦判斷變慢、小腦無法協調動作。反應時間變長，煞車前車子就多衝出一段距離。</p>
    <div class="row"><button class="btn go">繼續</button></div>`, 'mini');
  await waitClick('.go'); closeOv();
}
function driveRun(d) {
  return new Promise(done => {
    openOv(`<div class="drive">
        <canvas id="dcv" width="640" height="330"></canvas>
        <div class="dmsg" id="dmsg"></div><div class="dspd" id="dspd">0 km/h</div>
        <div class="dlid t" id="lidT"></div><div class="dlid b" id="lidB"></div>
      </div>
      <div class="dctl"><div class="wheel" id="wheel"><i></i></div><div class="pedals"><button class="pedal brake" id="pbrake">煞車</button><button class="pedal gas" id="pgas">油門</button></div></div>
      <p class="dkeys">用電腦玩：<kbd>←</kbd><kbd>→</kbd> 轉方向盤，<kbd>↑</kbd> 油門，<kbd>↓</kbd> 煞車</p>`, 'mini drivewin');
    const cv2 = $('#dcv', card), c2 = cv2.getContext('2d'), W2 = 640, H2 = 330, HZ = 118, F = 330, CH = 1.4, SEG = 4, NSEG = 110;
    const msg = $('#dmsg', card), spd = $('#dspd', card), lidT = $('#lidT', card), lidB = $('#lidB', card), wheel = $('#wheel', card);
    const inp = { gas: 0, brake: 0, steer: 0 }, hist2 = [];
    const hold = (el, key) => { const on = e => { e.preventDefault(); inp[key] = 1; el.classList.add('on'); }, off = () => { inp[key] = 0; el.classList.remove('on'); };
      el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off); };
    hold($('#pgas', card), 'gas'); hold($('#pbrake', card), 'brake');
    let wx = null;
    const steerFrom = e => { const r = wheel.getBoundingClientRect(); inp.steer = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2))); };
    wheel.addEventListener('pointerdown', e => { e.preventDefault(); wx = 1; wheel.setPointerCapture(e.pointerId); steerFrom(e); });
    wheel.addEventListener('pointermove', e => { if (wx != null) steerFrom(e); });
    const wup = () => { wx = null; inp.steer = 0; };
    wheel.addEventListener('pointerup', wup); wheel.addEventListener('pointercancel', wup);
    const KEYS = { ArrowUp: 'gas', ArrowDown: 'brake', ' ': 'brake' }, pd = { gas: $('#pgas', card), brake: $('#pbrake', card) };
    const kd = e => { if (!/^Arrow| $/.test(e.key)) return; e.preventDefault(); const k = KEYS[e.key]; if (k) { inp[k] = 1; pd[k].classList.add('on'); } if (e.key === 'ArrowLeft') inp.steer = -1; if (e.key === 'ArrowRight') inp.steer = 1; };
    const ku = e => { const k = KEYS[e.key]; if (k) { inp[k] = 0; pd[k].classList.remove('on'); } if (e.key === 'ArrowLeft' && inp.steer < 0 || e.key === 'ArrowRight' && inp.steer > 0) inp.steer = 0; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    const drunk = d.id === 'drunk', tired = d.id === 'tired', delay = drunk ? .45 : 0;
    const ph = Math.random() * 100;
    const curveAt = z => .0018 * Math.sin((z + ph) / 70) + .0011 * Math.sin((z + ph) / 26) + .0006 * Math.sin((z + ph) / 13);
    // 路線：真正會變燈的號誌、一直是綠燈的號誌、滾出來的球，順序打亂
    const plan = [];
    d.seq.forEach(k => plan.push(k));
    for (let i = 0; i < (d.id === 'normal' ? 3 : 2); i++) plan.splice(Math.floor(Math.random() * (plan.length + 1)), 0, 'green');
    if (plan[0] !== 'green') plan.unshift('green');
    let t = 0, v = 0, dist = 0, x = 0, bg = 0, last = performance.now(), msgT = 0;
    const rts = [], st = { red: 0, hit: 0, off: 0, evs: 0 };
    const CROSS = { ball: { bx: 4.5, vx: -3.2, trig: 18 }, ped: { bx: 4.8, vx: -1.5, trig: 26 }, dog: { bx: -6.5, vx: 4.2, trig: 16 }, scooter: { bx: 4.2, vx: -2.6, trig: 26, vz: 6 } };
    let bDown = -1, bPrev = 0, ev = null, nextAt = 35, endAt = null, lid = 0, lidPlan = tired ? 6 : 1e9;
    // 街景：住宅區 → 市區 → 田園 → 河濱公園，一路變換
    const ZONES = ['town', 'city', 'field', 'park'];
    const zoneAt = z => ZONES[Math.floor(Math.max(0, z) / 220) % 4];
    const KINDS = { town: ['house', 'house', 'tree', 'bush', 'lamp', 'pole', 'house2'], city: ['building', 'building', 'shop', 'shop', 'lamp', 'busstop', 'store'], field: ['paddy', 'tree', 'pine', 'farm', 'fence', 'sign', 'paddy'], park: ['tree', 'pine', 'bench', 'flower', 'lamp', 'bush', 'slide'] };
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const roll = o => { o.kind = pick(KINDS[zoneAt(o.z)]); o.c = pick(['#e9c46a', '#f4a261', '#90be6d', '#a3c4f3', '#f2a6b5', '#e8e2d0']); o.c2 = pick(['#b5523b', '#3d5a8a', '#4f8a5a', '#7a4a7a']); o.h = 1 + Math.random(); o.far = Math.random() * 2.5; };
    const trees = Array.from({ length: 84 }, (_, i) => { const o = { z: i * 9 + Math.random() * 5, side: i % 2 ? 1 : -1 }; roll(o); return o; });
    const clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 120 + Math.random() * 60, y: 14 + Math.random() * 46, s: .7 + Math.random() * .8 }));
    const say = (txt, cls) => { msg.textContent = txt; msg.className = 'dmsg on ' + (cls || ''); msgT = 2.2; };
    say('按住「油門」出發！');
    const spawn = () => {
      const kind = plan.shift();
      if (kind !== 'green') st.evs++;
      if (CROSS[kind]) ev = { kind, z: dist + 30 + Math.random() * 8, st: 'wait', ...CROSS[kind] };
      else if (kind === 'car') ev = { kind, z: dist + 34, st: 'go', cv: 9, ts: t };
      else ev = { kind: 'light', change: kind === 'light', z: dist + 55 + Math.random() * 20, st: 'g', trig: 26 + Math.random() * 12 };
    };
    // 投影：先算每一段道路中心的偏移（彎道）
    let segs = [];
    const buildSegs = () => {
      segs = []; let dx = 0, off = 0;
      const first = SEG - dist % SEG;
      for (let k = 0; k <= NSEG; k++) { const dd = k === 0 ? 1 : first + (k - 1) * SEG; const c = curveAt(dist + dd); dx += c * SEG; off += dx * SEG; segs.push({ d: dd, off, idx: Math.floor((dist + dd) / SEG) }); }
    };
    const offAt = dd => { if (dd <= 1) return 0; const k = Math.min(NSEG - 1, Math.max(1, Math.floor((dd - segs[1].d) / SEG) + 1)), a = segs[k], b = segs[k + 1]; return a.off + (b.off - a.off) * Math.max(0, Math.min(1, (dd - a.d) / SEG)); };
    const P = (wx2, z) => { const dd = Math.max(1, z - dist), sc = F / dd; return [W2 / 2 + (wx2 + offAt(dd) - x) * sc, HZ + CH * sc, sc, dd]; };
    const quad = (x1, y1, w1, x2, y2, w2, col) => { c2.fillStyle = col; c2.beginPath(); c2.moveTo(x1 - w1, y1); c2.lineTo(x1 + w1, y1); c2.lineTo(x2 + w2, y2); c2.lineTo(x2 - w2, y2); c2.fill(); };
    const box = (x0, y0, w, h, col) => { c2.fillStyle = col; c2.fillRect(x0, y0, w, h); };
    const drawTree = (o) => {
      const near = ['lamp', 'pole', 'sign', 'busstop', 'fence', 'bench', 'flower', 'bush'].includes(o.kind);
      const wx = o.side > 0 ? (near ? 4.3 : 6 + o.far) : (near ? -7.8 : -9.5 - o.far);
      const [tx, ty, sc, dd] = P(wx, o.z); if (dd < 2 || dd > 300) return;
      const k = o.kind;
      if (k === 'house' || k === 'house2' || k === 'farm') { // 透天厝／農舍
        const w = sc * (k === 'farm' ? 3.6 : 3), h = sc * (k === 'house2' ? 4.6 : 3.2);
        box(tx - w / 2, ty - h, w, h, o.c); box(tx + w * .2, ty - h, w * .3, h, 'rgba(0,0,0,.15)');
        if (k !== 'house2') { c2.fillStyle = o.c2; c2.beginPath(); c2.moveTo(tx - w * .6, ty - h); c2.lineTo(tx, ty - h - sc * 1.6); c2.lineTo(tx + w * .6, ty - h); c2.fill(); }
        else { box(tx - w * .55, ty - h - sc * .3, w * 1.1, sc * .35, o.c2); box(tx - w * .4, ty - h * .55, w * .8, sc * .2, '#777'); }
        box(tx - w * .12, ty - sc * 1.3, w * .24, sc * 1.3, '#6b4a2b');
        for (const fx of [-.32, .32]) { box(tx + w * fx - sc * .35, ty - h * .78, sc * .7, sc * .6, '#cfe8f7'); if (k === 'house2') box(tx + w * fx - sc * .35, ty - h * .42, sc * .7, sc * .6, '#cfe8f7'); }
        if (k === 'farm') { box(tx + w * .55, ty - sc * .9, sc * 1.4, sc * .9, '#d9b36a'); }
        return;
      }
      if (k === 'building') { // 市區大樓：一格一格的窗戶
        const w = sc * 3.4, h = sc * (5 + o.h * 4);
        box(tx - w / 2, ty - h, w, h, ['#8a93a8', '#b7a99a', '#7d9fb0', '#a8a0b8'][Math.floor(o.h * 3.9) % 4]); box(tx + w * .25, ty - h, w * .25, h, 'rgba(0,0,0,.18)');
        if (sc > 2.2) for (let yy = 0; yy < h - sc; yy += sc * 1.1) for (let xx = -w / 2 + sc * .4; xx < w / 2 - sc * .5; xx += sc * .9) box(tx + xx, ty - h + sc * .5 + yy, sc * .5, sc * .55, (Math.floor(xx + yy) % 3) ? '#d7ecf8' : '#ffe9a8');
        box(tx - w / 2, ty - sc * 1.2, w, sc * 1.2, '#4a4a55'); box(tx - sc * .5, ty - sc * 1.1, sc, sc * 1.1, '#cfe8f7');
        return;
      }
      if (k === 'shop' || k === 'store') { // 店面：遮雨棚和招牌；便利商店是白底綠橘條
        const w = sc * 3.2, h = sc * 3.4;
        box(tx - w / 2, ty - h, w, h, k === 'store' ? '#f4f4f4' : o.c);
        if (k === 'store') { box(tx - w / 2, ty - h + sc * .3, w, sc * .35, '#2fae7f'); box(tx - w / 2, ty - h + sc * .65, w, sc * .3, '#ff8a3a'); }
        else { box(tx - w * .45, ty - h + sc * .25, w * .9, sc * .8, o.c2); if (sc > 3) { c2.fillStyle = '#fff'; c2.font = `bold ${Math.max(8, sc * .55)}px sans-serif`; c2.textAlign = 'center'; c2.fillText(['早餐', '書局', '麵店', '藥局', '飲料'][Math.floor(o.h * 4.9) % 5], tx, ty - h + sc * .85); } }
        for (let i = 0; i < 6; i++) box(tx - w / 2 + i * w / 6, ty - h * .55, w / 6, sc * .5, i % 2 ? '#fff' : (k === 'store' ? '#2fae7f' : '#d64545'));
        box(tx - w * .4, ty - h * .42, w * .8, h * .42, '#cfe8f7'); box(tx - sc * .3, ty - h * .42, sc * .6, h * .42, '#9cc3dd');
        return;
      }
      if (k === 'paddy') { // 稻田：一排排秧苗，旁邊有稻草人
        c2.fillStyle = '#86c04a'; c2.beginPath(); c2.ellipse(tx, ty, sc * 2.6, sc * .5, 0, 0, 7); c2.fill();
        c2.fillStyle = '#5f9a32'; for (let i = -2; i <= 2; i++) box(tx + i * sc * .9, ty - sc * .6, sc * .15, sc * .5, '#5f9a32');
        if (o.h > 1.6) { box(tx - sc * .08, ty - sc * 2.2, sc * .16, sc * 2.2, '#8a6a3a'); box(tx - sc * .7, ty - sc * 1.7, sc * 1.4, sc * .15, '#8a6a3a'); c2.fillStyle = '#e9c46a'; c2.beginPath(); c2.arc(tx, ty - sc * 2.35, sc * .35, 0, 7); c2.fill(); box(tx - sc * .5, ty - sc * 2.75, sc, sc * .2, '#c0392b'); }
        return;
      }
      if (k === 'lamp') { box(tx - sc * .08, ty - sc * 4.2, sc * .16, sc * 4.2, '#5a5a66'); box(tx - sc * (o.side > 0 ? .9 : -.1), ty - sc * 4.2, sc * .8, sc * .14, '#5a5a66'); box(tx - sc * (o.side > 0 ? 1 : -.6) + sc * .1, ty - sc * 4.1, sc * .4, sc * .25, '#fff3b0'); return; }
      if (k === 'pole') { box(tx - sc * .1, ty - sc * 5, sc * .2, sc * 5, '#7a6a5a'); box(tx - sc * .8, ty - sc * 4.6, sc * 1.6, sc * .12, '#7a6a5a'); c2.strokeStyle = 'rgba(40,40,40,.5)'; c2.lineWidth = Math.max(1, sc * .04); c2.beginPath(); c2.moveTo(tx - sc * .8, ty - sc * 4.6); c2.quadraticCurveTo(tx - sc * 3, ty - sc * 4, tx - sc * 6, ty - sc * 4.7); c2.stroke(); return; }
      if (k === 'sign') { box(tx - sc * .06, ty - sc * 2.6, sc * .12, sc * 2.6, '#888'); c2.fillStyle = '#fff'; c2.beginPath(); c2.arc(tx, ty - sc * 2.9, sc * .55, 0, 7); c2.fill(); c2.strokeStyle = '#d64545'; c2.lineWidth = sc * .14; c2.stroke(); if (sc > 4) { c2.fillStyle = '#222'; c2.font = `bold ${sc * .45}px sans-serif`; c2.textAlign = 'center'; c2.fillText('50', tx, ty - sc * 2.75); } return; }
      if (k === 'busstop') { box(tx - sc * 1.2, ty - sc * 2.4, sc * 2.4, sc * .2, '#3d5a8a'); box(tx - sc * 1.1, ty - sc * 2.2, sc * .12, sc * 2.2, '#3d5a8a'); box(tx + sc, ty - sc * 2.2, sc * .12, sc * 2.2, '#3d5a8a'); box(tx - sc * .9, ty - sc * .8, sc * 1.8, sc * .2, '#a0603a'); box(tx - sc * .4, ty - sc * 2, sc * .8, sc * .9, 'rgba(200,230,250,.7)'); return; }
      if (k === 'fence') { for (let i = -1; i <= 1; i++) box(tx + i * sc * .9 - sc * .07, ty - sc * 1.1, sc * .14, sc * 1.1, '#e8e2d0'); box(tx - sc * 1.1, ty - sc * .9, sc * 2.2, sc * .14, '#e8e2d0'); box(tx - sc * 1.1, ty - sc * .45, sc * 2.2, sc * .14, '#e8e2d0'); return; }
      if (k === 'bench') { box(tx - sc * .9, ty - sc * .7, sc * 1.8, sc * .2, '#a0603a'); box(tx - sc * .9, ty - sc * 1.2, sc * 1.8, sc * .18, '#a0603a'); box(tx - sc * .8, ty - sc * .5, sc * .12, sc * .5, '#555'); box(tx + sc * .7, ty - sc * .5, sc * .12, sc * .5, '#555'); return; }
      if (k === 'flower') { c2.fillStyle = '#4f8a3a'; c2.beginPath(); c2.ellipse(tx, ty - sc * .2, sc * 1.2, sc * .35, 0, 0, 7); c2.fill(); for (let i = 0; i < 5; i++) { c2.fillStyle = ['#ff8fa3', '#ffd84a', '#ffffff', '#c38fff', '#ff8fa3'][i]; c2.beginPath(); c2.arc(tx + (i - 2) * sc * .45, ty - sc * .45 - (i % 2) * sc * .15, sc * .18, 0, 7); c2.fill(); } return; }
      if (k === 'bush') { c2.fillStyle = '#3f8a4a'; c2.beginPath(); c2.arc(tx - sc * .4, ty - sc * .5, sc * .6, 0, 7); c2.arc(tx + sc * .4, ty - sc * .55, sc * .65, 0, 7); c2.fill(); c2.fillStyle = '#5aa35e'; c2.beginPath(); c2.arc(tx, ty - sc * .8, sc * .5, 0, 7); c2.fill(); return; }
      if (k === 'slide') { box(tx - sc, ty - sc * 2.4, sc * .15, sc * 2.4, '#3b7ddd'); box(tx - sc * .5, ty - sc * 2.4, sc * .15, sc * 2.4, '#3b7ddd'); box(tx - sc, ty - sc * 2.5, sc * .65, sc * .2, '#d64545'); c2.strokeStyle = '#f2c94c'; c2.lineWidth = sc * .3; c2.beginPath(); c2.moveTo(tx - sc * .4, ty - sc * 2.3); c2.lineTo(tx + sc * 1.2, ty - sc * .1); c2.stroke(); return; }
      if (k === 'pine') { box(tx - sc * .12, ty - sc * 1.2, sc * .24, sc * 1.2, '#6b4a2b'); c2.fillStyle = '#2f6f3a'; for (let i = 0; i < 3; i++) { c2.beginPath(); c2.moveTo(tx, ty - sc * (4 - i * .9)); c2.lineTo(tx - sc * (.7 + i * .3), ty - sc * (2.6 - i * .7)); c2.lineTo(tx + sc * (.7 + i * .3), ty - sc * (2.6 - i * .7)); c2.fill(); } return; }
      box(tx - sc * .15, ty - sc * 2, sc * .3, sc * 2, '#6b4a2b');
      c2.fillStyle = '#2f7a3d'; c2.beginPath(); c2.arc(tx, ty - sc * 2.6, sc * 1.1, 0, 7); c2.fill();
      c2.fillStyle = '#3f9a4d'; c2.beginPath(); c2.arc(tx - sc * .3, ty - sc * 2.9, sc * .7, 0, 7); c2.fill();
    };
    const loop = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
      hist2.push([t, { ...inp }]); while (hist2.length && hist2[0][0] < t - 1) hist2.shift();
      const ip = delay ? (hist2.find(h => h[0] >= t - delay) || [0, inp])[1] : inp;
      v += (ip.gas ? 4 : -.9) * dt; if (ip.brake) v -= 11 * dt; v = Math.max(0, Math.min(16.7, v));
      dist += v * dt;
      const cNow = curveAt(dist);
      bg += cNow * v * dt * 260;
      x += (ip.steer * 2.6 + cNow * v * v * .75 + (drunk ? Math.sin(t * .9) * .5 : 0)) * dt * (v > .5 ? 1 : 0); x = Math.max(-5, Math.min(3.2, x));
      if (inp.brake && !bPrev) bDown = t; bPrev = inp.brake; // 煞車要在狀況出現後才踩下去，才算反應時間
      // 事件
      if (!ev && plan.length && dist >= nextAt) spawn();
      if (ev && ev.kind === 'light') {
        const ahead = ev.z - dist;
        if (ev.change) {
          if (ev.st === 'g' && ahead < ev.trig) { ev.st = 'y'; ev.t0 = t; if (tired) lidPlan = t + .05; }
          if (ev.st === 'y' && t - ev.t0 > 1.6) ev.st = 'r';
          if ((ev.st === 'y' || ev.st === 'r') && ev.rt == null && inp.brake && bDown >= ev.t0) { ev.rt = t - ev.t0; rts.push(ev.rt); say(`反應時間 ${ev.rt.toFixed(2)} 秒`, 'ok'); }
          if (ev.st === 'r' && v < .3 && ahead >= 0 && !ev.wait) { ev.wait = t; say('停好了！等綠燈……'); }
          if (ev.wait && t - ev.wait > 1.8) { ev.st = 'g2'; ev.wait = null; say('綠燈，出發！'); }
        }
        if (ahead < 0 && !ev.passed) { ev.passed = true; if (ev.st === 'r' && v > 1) { st.red++; say('闖紅燈了！太慢踩煞車。', 'no'); } if (ev.change && ev.rt == null) { ev.rt = Math.max(1.5, t - (ev.t0 || t)); rts.push(ev.rt); } }
        if (ev.passed && ahead < -10) { ev = null; nextAt = dist + 18 + Math.random() * 20; }
      } else if (ev && CROSS[ev.kind]) { // 突然衝出來：球、行人、狗、機車
        if (ev.vz) ev.z += (ev.st === 'roll' ? ev.vz : 0) * dt;
        const ahead = ev.z - dist;
        if (ev.st === 'wait' && ahead < ev.trig) { ev.st = 'roll'; ev.t0 = t; if (tired) lidPlan = t + .05; }
        if (ev.st === 'roll') { ev.bx += ev.vx * dt; if (ev.rt == null && inp.brake && bDown >= ev.t0) { ev.rt = t - ev.t0; rts.push(ev.rt); say(`反應時間 ${ev.rt.toFixed(2)} 秒`, 'ok'); } }
        if (ev.st === 'roll' && ahead < 1.2 && ahead > -1 && !ev.hit && Math.abs(ev.bx - x) < 1.4) { ev.hit = true; st.hit++; say({ ball: '碰！撞到球了，還好沒有人受傷。', ped: '危險！撞到行人了！', dog: '撞到小狗了！要更早煞車。', scooter: '和機車擦撞了！' }[ev.kind], 'no'); }
        if (ahead < -3 || ahead > 45 || ev.bx < -7.5 || ev.bx > 5.5) { if (ev.rt == null) { ev.rt = Math.max(1.5, t - (ev.t0 || t)); rts.push(ev.rt); } ev = null; nextAt = dist + 16 + Math.random() * 16; }
      } else if (ev && ev.kind === 'car') { // 前車突然煞車
        ev.z += ev.cv * dt; const ahead = ev.z - dist;
        if (ev.st === 'go' && (ahead < 22 || t - ev.ts > 7)) { ev.st = 'brake'; ev.t0 = t; if (tired) lidPlan = t + .05; }
        if (ev.st === 'brake') { ev.cv = Math.max(0, ev.cv - 9 * dt); if (ev.cv === 0) { ev.stopT = ev.stopT || t; if (t - ev.stopT > 1.2) { ev.st = 'away'; ev.awayT = t; } } }
        if (ev.st === 'away') ev.cv = Math.min(26, ev.cv + 12 * dt); // 前車開走：比玩家最高速快，不用一直跟在後面
        if (ev.st !== 'go' && ev.rt == null && inp.brake && bDown >= ev.t0) { ev.rt = t - ev.t0; rts.push(ev.rt); say(`反應時間 ${ev.rt.toFixed(2)} 秒`, 'ok'); }
        if (ahead < 2.6 && Math.abs(x) < 1.5 && !ev.hit) { ev.hit = true; st.hit++; v = Math.min(v, ev.cv); say('追撞前車了！要保持安全距離。', 'no'); }
        if ((ev.st === 'away' && (ahead > 30 || t - ev.awayT > 3.5)) || ahead < -8) { if (ev.rt == null) { ev.rt = 1.5; rts.push(ev.rt); } ev = null; nextAt = dist + 16 + Math.random() * 16; }
      }
      if (!ev && !plan.length && endAt == null) endAt = t + 2.5;
      if (tired) { if (t >= lidPlan) { lid = Math.min(1, lid + dt * 2.2); if (lid >= 1 && t - lidPlan > .9) lidPlan = t + 4 + Math.random() * 3; } else lid = Math.max(0, lid - dt * 3); lidT.style.height = lidB.style.height = lid * 50 + '%'; }
      // 畫面
      buildSegs();
      c2.save();
      if (drunk) { c2.translate(W2 / 2, H2 / 2); c2.rotate(Math.sin(t * 1.7) * .05); c2.translate(-W2 / 2 + Math.sin(t * 1.1) * 10, -H2 / 2); }
      const scene = () => {
        const sky = c2.createLinearGradient(0, 0, 0, HZ); sky.addColorStop(0, '#5aa9e6'); sky.addColorStop(1, '#cfe9f7'); c2.fillStyle = sky; c2.fillRect(-60, -60, W2 + 120, HZ + 60);
        c2.fillStyle = '#fff6c8'; c2.beginPath(); c2.arc(540 - bg * .05 % 40, 34, 16, 0, 7); c2.fill();
        clouds.forEach(cl => { const cx = ((cl.x - bg * .3 - t * 6) % 760 + 760) % 760 - 60; c2.fillStyle = 'rgba(255,255,255,.9)'; c2.beginPath(); c2.ellipse(cx, cl.y, 26 * cl.s, 9 * cl.s, 0, 0, 7); c2.ellipse(cx + 14 * cl.s, cl.y - 6 * cl.s, 16 * cl.s, 9 * cl.s, 0, 0, 7); c2.fill(); });
        // 遠山（彎道時會左右移動）
        c2.fillStyle = '#8fb3c9'; c2.beginPath(); c2.moveTo(-60, HZ);
        for (let i = -60; i <= W2 + 60; i += 20) c2.lineTo(i, HZ - 22 - 16 * Math.sin((i + bg) / 55) - 9 * Math.sin((i + bg) / 23));
        c2.lineTo(W2 + 60, HZ); c2.fill();
        c2.fillStyle = '#6f9a5a'; c2.fillRect(-60, HZ, W2 + 120, H2 + 60);
        for (let k = segs.length - 1; k > 0; k--) {
          const n = segs[k - 1], f = segs[k];
          const sn = F / n.d, sf = F / f.d, yn = HZ + CH * sn, yf = HZ + CH * sf;
          if (yn < HZ) continue;
          const cn = W2 / 2 + (n.off - x) * sn, cf = W2 / 2 + (f.off - x) * sf;
          const alt = Math.floor(f.idx / 2) % 2;
          const mid = -1.75;
          const zn = zoneAt(dist + f.d), GC = { town: ['#7cc46a', '#71b85f'], city: ['#b8b3aa', '#ada79d'], field: ['#a3d063', '#94c455'], park: ['#6fc07a', '#64b46e'] }[zn];
          c2.fillStyle = alt ? GC[0] : GC[1]; c2.fillRect(-60, yf, W2 + 120, yn - yf + 1);
          if (zn === 'city') { quad(cn + mid * sn, yn, 5.2 * sn, cf + mid * sf, yf, 5.2 * sf, alt ? '#d8d2c6' : '#cfc8bb'); }
          if (zn === 'park' && f.idx % 6 < 3) { c2.fillStyle = '#5fb3d9'; const rx = cn + (mid - 16) * sn; c2.fillRect(rx - 4 * sn, yf, 6 * sn, yn - yf + 1); }
          quad(cn + mid * sn, yn, 3.9 * sn, cf + mid * sf, yf, 3.9 * sf, alt ? '#d64545' : '#f4f4f4');
          quad(cn + mid * sn, yn, 3.65 * sn, cf + mid * sf, yf, 3.65 * sf, alt ? '#6d7682' : '#727b87');
          if (alt) quad(cn + mid * sn, yn, .1 * sn, cf + mid * sf, yf, .1 * sf, '#ffd84a');
        }
        const objs = [];
        trees.forEach(o => { if (o.z < dist + 1) { while (o.z < dist + 1) o.z += 84 * 9; roll(o); } objs.push({ z: o.z, f: () => drawTree(o) }); });
        if (ev && ev.kind === 'light') objs.push({ z: ev.z, f: () => {
          const [sx, sy, sc, dd] = P(2.6, ev.z), [l1x, l1y] = P(-1.75, ev.z), [l2x] = P(1.75, ev.z); if (dd < 1.2) return;
          c2.fillStyle = '#fff'; c2.fillRect(l1x, l1y - sc * .1, l2x - l1x, sc * .25);
          c2.fillStyle = '#333'; c2.fillRect(sx - sc * .1, sy - sc * 3.6, sc * .2, sc * 3.6); c2.fillRect(sx - sc * .6, sy - sc * 6.4, sc * 1.2, sc * 3.2);
          c2.fillStyle = 'rgba(0,0,0,.25)'; c2.fillRect(sx + sc * .3, sy - sc * 6.4, sc * .3, sc * 3.2);
          const col = { g: '#3c3', g2: '#3c3', y: '#fc3', r: '#f33' }[ev.st];
          [['r', 1], ['y', 0], ['g', -1]].forEach(([k2, oy2]) => { const on = k2 === ev.st[0]; c2.fillStyle = on ? col : '#555'; if (on) { c2.shadowColor = col; c2.shadowBlur = 14; } c2.beginPath(); c2.arc(sx, sy - sc * 4.8 - oy2 * sc, sc * .4, 0, 7); c2.fill(); c2.shadowBlur = 0; });
        } });
        if (ev && ev.kind === 'ball' && ev.st === 'roll') objs.push({ z: ev.z, f: () => { const [bx2, by2, sc, dd] = P(ev.bx, ev.z); if (dd < .6) return; c2.fillStyle = 'rgba(0,0,0,.25)'; c2.beginPath(); c2.ellipse(bx2, by2, sc * .5, sc * .12, 0, 0, 7); c2.fill(); const g = c2.createRadialGradient(bx2 - sc * .15, by2 - sc * .65, sc * .05, bx2, by2 - sc * .5, sc * .5); g.addColorStop(0, '#ffb199'); g.addColorStop(1, '#e04a2a'); c2.fillStyle = g; c2.beginPath(); c2.arc(bx2, by2 - sc * .5, sc * .5, 0, 7); c2.fill(); } });
        if (ev && CROSS[ev.kind] && ev.kind !== 'ball' && ev.st === 'roll') objs.push({ z: ev.z, f: () => {
          const [px, py, sc, dd] = P(ev.bx, ev.z); if (dd < .6) return;
          const B = (x0, y0, w, h, c) => { c2.fillStyle = c; c2.fillRect(px + x0 * sc, py - y0 * sc - h * sc, w * sc, h * sc); };
          c2.fillStyle = 'rgba(0,0,0,.25)'; c2.beginPath(); c2.ellipse(px, py, sc * .6, sc * .14, 0, 0, 7); c2.fill();
          if (ev.kind === 'ped') { const sw = Math.sin(t * 9) * .12; B(-.22 + sw, 0, .16, .8, '#2a3d66'); B(.06 - sw, 0, .16, .8, '#2a3d66'); B(-.3, .8, .6, .7, '#f2c94c'); B(-.18, 1.5, .36, .34, '#f2c9a0'); B(-.2, 1.76, .4, .14, '#2b2b2b'); }
          else if (ev.kind === 'dog') { const sw = Math.sin(t * 14) * .08; B(-.5, .25, 1, .35, '#a0703a'); B(.38, .45, .3, .3, '#a0703a'); B(.55, .55, .12, .1, '#2a2238'); B(-.4 + sw, 0, .1, .25, '#8a5a2a'); B(.3 - sw, 0, .1, .25, '#8a5a2a'); B(-.62, .5, .14, .1, '#8a5a2a'); }
          else if (ev.kind === 'scooter') { B(-.5, .15, 1, .35, '#d64545'); c2.fillStyle = '#222'; c2.beginPath(); c2.arc(px - .38 * sc, py - .15 * sc, .16 * sc, 0, 7); c2.arc(px + .38 * sc, py - .15 * sc, .16 * sc, 0, 7); c2.fill(); B(-.2, .5, .4, .55, '#3b7ddd'); B(-.16, 1.05, .32, .32, '#ffffff'); B(.25, .45, .08, .5, '#666'); }
        } });
        if (ev && ev.kind === 'car') objs.push({ z: ev.z, f: () => {
          const [px, py, sc, dd] = P(0, ev.z); if (dd < 1.5) return;
          const B = (x0, y0, w, h, c) => { c2.fillStyle = c; c2.fillRect(px + x0 * sc, py - y0 * sc - h * sc, w * sc, h * sc); };
          c2.fillStyle = 'rgba(0,0,0,.3)'; c2.beginPath(); c2.ellipse(px, py, sc * 1.1, sc * .18, 0, 0, 7); c2.fill();
          B(-.95, .25, 1.9, .65, '#4f7fb8'); B(-.75, .9, 1.5, .5, '#3d6a9e'); B(-.6, .95, 1.2, .35, '#cfe3f0'); B(-.8, .1, .25, .2, '#222'); B(.55, .1, .25, .2, '#222'); B(-.3, .35, .6, .18, '#f4f4f4');
          const on = ev.st === 'brake' || (ev.st === 'away' && ev.cv < 3); if (on) { c2.shadowColor = '#ff3030'; c2.shadowBlur = 16; }
          B(-.9, .62, .3, .16, on ? '#ff3030' : '#8a2020'); B(.6, .62, .3, .16, on ? '#ff3030' : '#8a2020'); c2.shadowBlur = 0;
        } });
        objs.sort((a, b) => b.z - a.z).forEach(o => o.f());
      };
      scene();
      if (drunk) { c2.globalAlpha = .35; c2.translate(14 + Math.sin(t * 2) * 6, 0); scene(); c2.globalAlpha = 1; }
      c2.restore();
      // 駕駛座：A 柱、儀表板、後照鏡
      c2.fillStyle = '#2a2238';
      c2.beginPath(); c2.moveTo(0, 0); c2.lineTo(70, 0); c2.lineTo(18, H2 - 70); c2.lineTo(0, H2 - 70); c2.fill();
      c2.beginPath(); c2.moveTo(W2, 0); c2.lineTo(W2 - 70, 0); c2.lineTo(W2 - 18, H2 - 70); c2.lineTo(W2, H2 - 70); c2.fill();
      c2.fillRect(0, 0, W2, 10);
      const dash = c2.createLinearGradient(0, H2 - 80, 0, H2); dash.addColorStop(0, '#3d3450'); dash.addColorStop(1, '#1f1a2b');
      c2.fillStyle = dash; c2.beginPath(); c2.moveTo(0, H2); c2.lineTo(0, H2 - 62); c2.quadraticCurveTo(W2 / 2, H2 - 92, W2, H2 - 62); c2.lineTo(W2, H2); c2.fill();
      c2.fillStyle = '#2a2238'; c2.fillRect(W2 / 2 - 60, 10, 120, 26); c2.fillStyle = '#9fc6d9'; c2.fillRect(W2 / 2 - 54, 14, 108, 18);
      if (Math.abs(x) > 1.3 && v > 2) { st.off += dt; if (msgT <= 0) say('車子偏出車道了！轉方向盤回到中間。', 'no'); }
      msgT -= dt; if (msgT <= 0) msg.className = 'dmsg';
      spd.textContent = Math.round(v * 3.6) + ' km/h';
      wheel.style.setProperty('--r', (ip.steer * 60) + 'deg');
      if (endAt != null && t > endAt) { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); closeOv(); return done({ rts, ...st, time: t }); }
      if (!$('#dcv', card)) return;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}

/* ---------- 小遊戲：呼吸調節＋胸腔動畫 ---------- */
function chestSVG() {
  const uid = 'c' + Math.random().toString(36).slice(2, 7);
  const ribs = [0, 1, 2, 3, 4, 5].map(i => ['L', 'R'].map(sd => `<g class="rib" data-i="${i}" data-s="${sd}"><path class="rb-o" d=""/><path class="rb-i" d=""/><path class="rb-c" d=""/></g>`).join('')).join('');
  const parts = [...Array(8)].map((_, i) => `<circle class="air-p" data-k="${i}" r="3.2" cx="160" cy="0"/>`).join('');
  return `<svg viewBox="0 0 320 380" class="chest" aria-label="胸腔示意圖：肋骨、肺、橫膈">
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
    <rect width="320" height="380" rx="14" fill="url(#${uid}bg)"/>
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
      <path d="M58 126 L82 150" stroke="#4a4060" stroke-width="1.5"/><text x="22" y="122" class="ctl">肺</text>
      <path d="M286 128 L250 146" stroke="#4a4060" stroke-width="1.5"/><text x="300" y="126" class="ctl" text-anchor="end">肋骨</text>
      <path d="M204 24 L172 40" stroke="#4a4060" stroke-width="1.5"/><text x="206" y="28" class="ctl">氣管</text>
      <text x="300" y="342" class="ctl" text-anchor="end" style="fill:#a8402f">橫膈</text>
    </g>
    <g class="pbadge" id="pbo" opacity="0"><rect x="10" y="10" width="112" height="46" rx="8" stroke="#2a2238" stroke-width="2.5"/><text x="66" y="28" text-anchor="middle" class="pbt">外界空氣</text><text x="66" y="49" text-anchor="middle" class="pbv" id="pbov"></text></g>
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
  root.querySelector('.above').setAttribute('d', `M0 0 L0 ${sy + 6} L50 ${sy + 6} C90 ${dy - 63} 140 ${dy - 40} 160 ${dy - 24} C180 ${dy - 40} 230 ${dy - 63} 270 ${sy + 6} L320 ${sy + 6} L320 0 Z`);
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
async function miniBreath() {
  const LO = 40, HI = 60;
  openOv(`<p class="kicker">呼吸與氣體恆定</p><div class="shead"><h2 class="q">調整呼吸快慢，讓二氧化碳留在正常範圍</h2><button class="btn" id="bgo">▶ 開跑</button></div>
    <div class="breath">
      <div class="bchest">${chestSVG()}<p class="bphase" id="bph">平靜呼吸</p></div>
      <div class="bside">
        <div class="cobar"><span>血液中的二氧化碳</span><div class="cog"><div class="coz" style="left:${LO}%;width:${HI - LO}%"></div><i id="codot"></i></div><b id="cotxt">正常</b></div>
        <label class="lab" for="brate">呼吸次數：<b id="brv">16</b> 次／分</label>
        <input type="range" id="brate" min="8" max="60" value="16" disabled>
        <div class="cap" id="bcap">平靜時每分鐘大約呼吸 15～18 次。按「開跑」開始八百公尺！</div>
        <div class="tbar"><i id="btb"></i></div>
      </div>
    </div>`, 'mini');
  const root = card, sl = $('#brate', card), brv = $('#brv', card), cap = $('#bcap', card), dot = $('#codot', card), cot = $('#cotxt', card), ph = $('#bph', card);
  sl.addEventListener('input', () => brv.textContent = sl.value);
  let a = 0, cyc = 0, last = performance.now(), run = false, raf;
  const idle = now => { const dt = (now - last) / 1000; last = now; cyc += dt * 16 / 60; a = (1 - Math.cos(cyc * 2 * Math.PI)) / 2; setChest(root, a, Math.sin(cyc * 2 * Math.PI) > 0 ? 'in' : 'out'); if (!run) raf = requestAnimationFrame(idle); };
  raf = requestAnimationFrame(idle);
  await new Promise(r => $('#bgo', card).addEventListener('click', r, { once: true }));
  $('#bgo', card).hidden = true; sl.disabled = false; run = true; cancelAnimationFrame(raf);
  const DUR = 26, phases = [[0, 16, '開跑！肌肉大量使用氧氣，產生很多二氧化碳。'], [14, 16, '跑完了，站著休息。']];
  let t = 0, co = 50, inZ = 0, n = 0, shown = 0;
  await new Promise(done => {
    last = performance.now();
    const loop = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
      const running = t < 14, prod = running ? 44 : 16, R = +sl.value;
      if (shown < phases.length && t >= phases[shown][0]) { cap.textContent = phases[shown][2]; cap.classList.remove('flash'); void cap.offsetWidth; cap.classList.add('flash'); shown++; }
      co += (prod - R) * .13 * dt; co = Math.max(5, Math.min(95, co));
      n++; if (co >= LO && co <= HI) inZ++;
      dot.style.left = co + '%';
      cot.textContent = co > HI ? '太高！呼吸要加快' : co < LO ? '太低！呼吸太快了' : '正常'; cot.className = co > HI ? 'hi' : co < LO ? 'lo' : 'ok';
      ph.textContent = running ? '跑步中' : '休息中';
      cyc += dt * R / 60; a = (1 - Math.cos(cyc * 2 * Math.PI)) / 2; setChest(root, a, Math.sin(cyc * 2 * Math.PI) > 0 ? 'in' : 'out');
      $('#btb', card).style.width = Math.min(100, t / DUR * 100) + '%';
      if (t >= DUR) return done();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  const pct = Math.round(inZ / n * 100), ok = pct >= 65;
  record('breath', ok);
  // 慢動作：自己按吸／呼
  openOv(`<p class="kicker">呼吸與氣體恆定・${ok ? '做得好！' : '再看一次'}</p><h2 class="q">二氧化碳有 ${pct}% 的時間在正常範圍</h2>
    <div class="breath">
      <div class="bchest">${chestSVG()}</div>
      <div class="bside">
        <p>跑步時二氧化碳變多，<b>腦幹的呼吸中樞</b>讓呼吸變快；休息後再慢下來。現在按按鈕，慢動作看看胸腔怎麼變化，再選出每一項的變化（吸氣、呼氣都要做）：</p>
        <div class="row"><button class="btn" id="bin">吸氣</button><button class="btn" id="bout">呼氣</button></div>
        <ul class="bexp" id="bexp"><li>先按「吸氣」或「呼氣」。</li></ul>
        <button class="btn go" hidden>繼續</button>
      </div>
    </div>`, 'mini');
  let cur = 0, seen = new Set();
  setChest(card, 0, '');
  const anim = (to, lab) => new Promise(r => { const a0 = cur, t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / 1400); cur = a0 + (to - a0) * (1 - Math.cos(k * Math.PI)) / 2; setChest(card, cur, lab); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
  const R = D.BREATH_ROWS, bi = $('#bin', card), bo = $('#bout', card), ul = $('#bexp', card);
  let allOk = true;
  const go = async k => {
    bi.disabled = bo.disabled = true; ul.innerHTML = '';
    await anim(k === 'in' ? 1 : 0, k);
    let looping = true;
    (async () => { while (looping) { await sleep(900); if (!looping || !card.isConnected) break; cur = k === 'in' ? 0 : 1; setChest(card, cur, k); await sleep(400); if (!looping || !card.isConnected) break; await anim(k === 'in' ? 1 : 0, k); } })();
    const key = k === 'in' ? 'n' : 'e', pick = {};
    ul.innerHTML = `<li class="brqh">看著左邊的模型（會一直重播${k === 'in' ? '吸氣' : '呼氣'}），每一項是怎麼變化的？</li>` + R.map((r, i) => {
      const o = Math.random() < .5 ? [r.n, r.e] : [r.e, r.n];
      return `<li class="brq" data-i="${i}"><span>${esc(r.k)}</span>${o.map(v => `<button class="pill" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</li>`; }).join('') + `<li class="brqh"><button class="btn" id="bck" hidden>檢查</button></li>`;
    ul.querySelectorAll('.brq .pill').forEach(b => b.onclick = () => { const li = b.closest('.brq'); if (li.classList.contains('done')) return; li.querySelectorAll('.pill').forEach(x => x.classList.toggle('on', x === b)); pick[li.dataset.i] = b.dataset.v; $('#bck', card).hidden = Object.keys(pick).length < R.length; });
    await new Promise(r => $('#bck', card).addEventListener('click', r, { once: true }));
    looping = false;
    let good = 0;
    ul.querySelectorAll('.brq').forEach(li => { const ans = R[+li.dataset.i][key]; li.classList.add('done'); li.querySelectorAll('.pill').forEach(x => { if (x.dataset.v === ans) x.classList.add('right'); else if (x.classList.contains('on')) x.classList.add('wrong'); }); if (pick[li.dataset.i] === ans) good++; });
    if (good < R.length) { allOk = false; miss(); }
    $('#bck', card).parentElement.innerHTML = good === R.length ? '<b class="sfb ok">全部正確！</b>' : `<b class="sfb no">答對 ${good}／${R.length}，綠色是正確答案。${k === 'in' ? '吸氣時胸腔變大，肺內壓力變小，空氣才會流進來。' : '呼氣時胸腔變小，肺內壓力變大，氣體被擠出去。'}</b>`;
    seen.add(k); bi.disabled = bo.disabled = false;
    if (seen.size === 2) $('.go', card).hidden = false;
  };
  bi.onclick = () => go('in'); bo.onclick = () => go('out');
  await waitClick('.go'); record('breath', allOk); closeOv();
}

/* ---------- 第五章：恆定性小遊戲 ---------- */
const HOMEO = {
  heat: { title: '大太陽下跑完八百公尺', g: { n: '體溫', u: '℃', lo: 36.5, hi: 37.5, min: 35, max: 40, start: 38.8, dp: 1 },
    intro: '太陽好大，又剛跑完，體溫升高了！體溫上升會刺激腦內的體溫控制中樞，開啟「散熱」。選出身體會做的反應（不只一個）。',
    cards: [
      { t: '流汗', ok: 1, why: '汗水蒸發時會帶走熱量。' },
      { t: '皮膚表面的微血管擴張', ok: 1, why: '流到皮膚表面的血液變多，熱量比較容易散出去，所以臉會紅紅的。' },
      { t: '活動力下降', ok: 1, why: '活動減少，產生的熱量就變少。' },
      { t: '肌肉收縮、顫抖', ok: 0, why: '顫抖會「產生」熱量，是太冷時的反應。' },
      { t: '皮膚表面的微血管收縮', ok: 0, why: '血管收縮會「減少」散熱，是太冷時的反應。' },
      { t: '食慾增加', ok: 0, why: '食慾增加是為了產生更多能量，是太冷時的反應。' },
    ], done: '體溫上升 → 刺激腦內的體溫控制中樞 → 流汗、皮膚微血管擴張、活動力下降 → 體溫回到 37℃ 左右。' },
  cold: { title: '從泳池上岸，風一吹好冷', g: { n: '體溫', u: '℃', lo: 36.5, hi: 37.5, min: 34, max: 39, start: 35.6, dp: 1 },
    intro: '上岸後身上的水蒸發，加上風一吹，熱量一直散失，體溫下降了！體溫控制中樞開啟「產熱、減少散熱」。選出身體會做的反應（不只一個）。',
    cards: [
      { t: '肌肉收縮、顫抖（打哆嗦）', ok: 1, why: '肌肉收縮、顫抖會產生熱量。' },
      { t: '皮膚表面的微血管收縮', ok: 1, why: '流到皮膚表面的血液變少，減少熱量散失，所以嘴唇會發白。' },
      { t: '食慾增加', ok: 1, why: '吃更多東西，獲得養分來產生能量。' },
      { t: '流汗', ok: 0, why: '流汗是散熱，太熱時才會。' },
      { t: '皮膚表面的微血管擴張', ok: 0, why: '血管擴張會讓熱量散得更快，太熱時才會。' },
      { t: '活動力下降', ok: 0, why: '活動力下降是減少產熱，太熱時才會。' },
    ], done: '體溫下降 → 刺激腦內的體溫控制中樞 → 顫抖、皮膚微血管收縮、食慾增加 → 體溫回到 37℃ 左右。' },
  thirst: { title: '鹹酥雞好鹹', g: { n: '體內水分', u: '', lo: 45, hi: 55, min: 20, max: 80, start: 30, word: 1 },
    intro: '吃了很鹹的鹹酥雞，剛剛逛夜市又流了一身汗，血液中的水分太少了！選出身體會做的反應（不只一個）。',
    cards: [
      { t: '腦內發出指令，感覺口渴 → 喝水', ok: 1, why: '口渴的感覺讓人去喝水，增加體內的水分。' },
      { t: '腎臟形成較少的尿液', ok: 1, why: '尿量減少，水分就不會流失太多。' },
      { t: '腎臟形成較多的尿液', ok: 0, why: '水分已經太少了，再多排尿，水分會更少。' },
      { t: '流更多汗', ok: 0, why: '流汗會讓水分流失更多。' },
    ], done: '水分太少 → 腦內發出指令，感覺口渴而喝水；腎臟形成較少尿液 → 水分回到正常範圍。' },
  flood: { title: '一口氣喝了兩大杯水', g: { n: '體內水分', u: '', lo: 45, hi: 55, min: 20, max: 80, start: 72, word: 1 },
    intro: '解完渴，又一口氣灌了兩大杯水，現在體內的水分太多了！身體會怎麼做？',
    cards: [
      { t: '腎臟濾出多餘的水分，形成尿液排出', ok: 1, why: '血液流經腎臟時，多餘的水分被濾出，形成尿液。' },
      { t: '感覺口渴，再多喝水', ok: 0, why: '水分已經太多了，不會再口渴。' },
      { t: '腎臟形成較少的尿液', ok: 0, why: '水分太多時，尿液會變多，不是變少。' },
    ], done: '水分太多 → 血液流經腎臟時濾出多餘的水分 → 形成尿液排出 → 水分回到正常範圍。' },
};
async function miniHomeo(s) {
  const c = HOMEO[s.cfg], g = c.g, pct = v => (v - g.min) / (g.max - g.min) * 100;
  const fmt = v => g.word ? (v < g.lo ? '偏少' : v > g.hi ? '偏多' : '正常') : v.toFixed(g.dp) + g.u;
  const cards = c.cards.map((x, i) => ({ ...x, i })).sort(() => Math.random() - .5);
  const need = c.cards.filter(x => x.ok).length;
  openOv(`<p class="kicker">${esc(D.TAGS.homeo)}</p><h2 class="q">${esc(c.title)}</h2>
    <div class="homeo">
      <div class="hgauge"><span>${esc(g.n)}</span><div class="gauge"><div class="gz" style="bottom:${pct(g.lo)}%;height:${pct(g.hi) - pct(g.lo)}%"><span>正常</span></div><div class="gv" id="hv"></div><b id="hnum"></b></div></div>
      <div class="hside"><p class="hintro">${esc(c.intro)}</p>
        <div class="hcards">${cards.map(x => `<button class="hcard" data-i="${x.i}">${esc(x.t)}</button>`).join('')}</div>
        <p class="sfb" id="hfb"></p>
        <div class="row"><button class="btn go" hidden>繼續</button></div></div>
    </div>`, 'mini');
  let v = g.start, target = v, wrong = 0, got = 0;
  const hv = $('#hv', card), hn = $('#hnum', card), fb = $('#hfb', card);
  const draw = () => { hv.style.bottom = pct(v) + '%'; hn.textContent = fmt(v); hn.parentElement.className = 'gauge ' + (v > g.hi ? 'hi' : v < g.lo ? 'lo' : 'ok'); };
  draw();
  const mid = (g.lo + g.hi) / 2;
  const tick = setInterval(() => { v += (target - v) * .12; draw(); }, 50);
  await new Promise(done => card.querySelectorAll('.hcard').forEach(b => b.addEventListener('click', () => {
    if (b.disabled) return; b.disabled = true;
    const x = c.cards[+b.dataset.i];
    b.classList.add(x.ok ? 'right' : 'wrong');
    fb.className = 'sfb ' + (x.ok ? 'ok' : 'no'); fb.textContent = (x.ok ? '對！' : '不對：') + x.why;
    if (x.ok) { got++; target = got === need ? mid : g.start + (mid - g.start) * got / (need + .5); }
    else { wrong++; miss(); target = target + (target > mid ? 1 : -1) * (g.hi - g.lo) * .25; }
    if (got === need) {
      card.querySelectorAll('.hcard').forEach(y => y.disabled = true);
      setTimeout(() => { fb.className = 'sfb ok'; fb.innerHTML = `<b>回到正常範圍了！</b>${esc(c.done)}`; $('.go', card).hidden = false; done(); }, 900);
    }
  })));
  record('homeo', wrong === 0);
  await waitClick('.go'); clearInterval(tick); closeOv();
}

/* 泳池來回游：一直游不會冷但血糖下降；停下來省血糖但體溫下降。學生當「身體指揮中心」 */
async function miniSwim() {
  const LEN = 50, GOAL = 200;
  const M = {
    t: { n: '體溫', u: '℃', lo: 36.5, hi: 37.5, min: 35, max: 39, dp: 1 },
    s: { n: '血糖', u: '', lo: 70, hi: 140, min: 30, max: 200, dp: 0 },
    g: { n: '肝糖存量', u: '%', lo: 0, hi: 100, min: 0, max: 100, dp: 0 },
  };
  openOv(`<p class="kicker">${esc(D.TAGS.homeo)}・${esc(D.TAGS.sugar)}</p><div class="shead"><h2 class="q">泳池來回游 200 公尺</h2><b class="sdist" id="sdist">0／200 公尺</b></div>
    <div class="swim">
      <div class="smeters">${['t', 's', 'g'].map(k => `<div class="smt ${k}"><span>${M[k].n}</span><div class="str">${k !== 'g' ? `<i class="sz" style="left:${(M[k].lo - M[k].min) / (M[k].max - M[k].min) * 100}%;width:${(M[k].hi - M[k].lo) / (M[k].max - M[k].min) * 100}%"></i>` : ''}<i class="sf" id="sf${k}"></i></div><b id="sv${k}"></b></div>`).join('')}</div>
      <div class="spool"><canvas id="scv" width="640" height="190"></canvas><div class="smsg" id="smsg"></div>
        <div class="sstart" id="sstart"><b>身體指令：什麼時候分泌？有什麼作用？</b><span><i>腎上腺素</i>運動、緊張時分泌：心跳加快、血糖上升</span><span><i>升糖素</i>血糖偏低時分泌：肝糖分解，血糖上升</span><span><i>胰島素</i>血糖偏高時分泌：葡萄糖進入細胞，血糖下降</span><em>看完後，點「划水」開始游</em></div>
        <div class="ssup" id="ssup" hidden><p id="swall">到池邊了！要吃東西，還是繼續游？</p><button class="btn ssnack" data-k="banana">🍌 吃香蕉</button><button class="btn ssnack" data-k="drink">🧃 喝運動飲料</button><button class="btn go2x" id="sgo">繼續游 →</button></div></div>
      <div class="sctl"><button class="btn sstroke" id="sstroke">🏊 划水</button>
        <div class="scmd"><p>身體指令</p><div>${[['adr', '分泌腎上腺素'], ['glu', '分泌升糖素'], ['ins', '分泌胰島素']].map(([k, n]) => `<button class="btn scb" data-c="${k}">${n}</button>`).join('')}</div></div></div>
      <p class="muted sk">一下一下點「划水」往前游（電腦可按空白鍵）。游太慢會冷，游太快會熱，要用游的快慢讓體溫留在綠色範圍。</p>
      <p class="muted sk">要在對的時機按「身體指令」，按錯會扣一顆愛心。</p>
    </div>`, 'mini swimwin');
  const cv = $('#scv', card), c = cv.getContext('2d'), W = 640, H = 190, X0 = 46, X1 = W - 46;
  const msg = $('#smsg', card), sup = $('#ssup', card), dist0 = $('#sdist', card);
  let temp = 37, sugar = 105, gly = 100, spd = 0, dist = 0, t = 0, green = 0, last = performance.now();
  let sweat = 0, boost = 0, adrLap = -1, sprint = false, adrN = 0, gTo = 0, iTo = 0, started = false, warnS = '', tW = 0, sW = 0, paused = false, atWall = false, wallIdx = 0, eat = null, shiver = 0, ins = 0, glucN = 0, wrong = 0, cdT = 0, cdS = 0, msgT = 0, bub = [];
  const snacks = { banana: 1, drink: 1 }, ate = [];
  const say = (s, cls) => { if (!sup.hidden) { $('#swall', card).textContent = s; return; } msg.textContent = s; msg.className = 'smsg on ' + (cls || ''); msgT = 2.6; };
  const draw = () => {
    for (const [k, v] of [['t', temp], ['s', sugar], ['g', gly]]) {
      const m = M[k], p = Math.max(0, Math.min(100, (v - m.min) / (m.max - m.min) * 100));
      $('#sf' + k, card).style[k === 'g' ? 'width' : 'left'] = p + '%';
      $('#sv' + k, card).textContent = v.toFixed(m.dp) + (m.u ? ' ' + m.u : '');
      if (k !== 'g') $('#sv' + k, card).className = v < m.lo ? 'lo' : v > m.hi ? 'hi' : 'ok';
      const bad = k !== 'g' && (v < m.lo || v > m.hi);
      card.querySelector('.smt.' + k).classList.toggle('warn', bad);
    }
    dist0.textContent = `${Math.min(GOAL, Math.floor(dist))}／${GOAL} 公尺`;
    // 泳池
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5ec4e8'); g.addColorStop(1, '#2f9fd0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 9; i++) { const yy = 20 + i * 20 + Math.sin(t * 1.3 + i) * 3; c.fillRect(((t * 22 + i * 70) % (W + 80)) - 80, yy, 60, 3); }
    c.fillStyle = '#e8e2d0'; c.fillRect(0, 0, X0 - 10, H); c.fillRect(X1 + 10, 0, W - X1 - 10, H);
    c.fillStyle = '#c9c1aa'; c.fillRect(X0 - 14, 0, 4, H); c.fillRect(X1 + 10, 0, 4, H);
    for (let i = 0; i < (X1 - X0) / 12; i++) { c.fillStyle = i % 4 < 2 ? '#d64545' : '#ffffff'; c.fillRect(X0 + i * 12, 6, 10, 8); c.fillRect(X0 + i * 12, H - 14, 10, 8); }
    c.fillStyle = '#1d4f7a'; c.fillRect(X0 + 20, H / 2 - 3, X1 - X0 - 40, 6); c.fillRect(X0 + 20, H / 2 - 16, 6, 32); c.fillRect(X1 - 26, H / 2 - 16, 6, 32);
    c.font = 'bold 13px sans-serif'; c.fillStyle = '#6a6280'; c.textAlign = 'center'; c.fillText('起點', X0 / 2 - 4, H / 2 + 4); c.fillText(LEN + 'm', (X1 + W) / 2 + 4, H / 2 + 4);
    // 泳者
    const lap = Math.floor(dist / LEN), f = (dist % LEN) / LEN, dir = lap % 2 ? -1 : 1;
    const px = dist >= GOAL ? X0 : X0 + (dir > 0 ? f : 1 - f) * (X1 - X0), py = H / 2 - 34;
    for (const b of bub) { c.fillStyle = `rgba(255,255,255,${b.a})`; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); }
    c.save(); c.translate(px, py); c.scale(dir, 1);
    const arm = Math.sin(t * 9) * (spd > .3 ? 1 : .2);
    c.fillStyle = 'rgba(0,40,80,.25)'; c.beginPath(); c.ellipse(-8, 6, 34, 9, 0, 0, 7); c.fill();
    c.fillStyle = '#f2c9a0'; c.fillRect(-36, -2 + arm * 3, 14, 5); c.fillRect(-36, 6 - arm * 3, 14, 5);
    c.fillStyle = '#2a3d66'; c.fillRect(-22, -4, 26, 14);
    c.fillStyle = '#f2c9a0'; c.fillRect(-6 + arm * 10, -14, 22, 5); c.fillRect(-6 - arm * 10, 13, 22, 5);
    c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(12, 3, 9, 0, 7); c.fill(); c.fillStyle = '#d64545'; c.beginPath(); c.arc(10, 3, 9, Math.PI * .55, Math.PI * 1.45); c.fill(); c.fillRect(4, -6, 8, 18);
    c.restore();
    if (shiver > 0 || temp < M.t.lo) { c.fillStyle = 'rgba(160,210,255,.35)'; c.fillRect(0, 0, W, H); }
    if (temp > M.t.hi) { c.fillStyle = 'rgba(255,140,120,.22)'; c.fillRect(0, 0, W, H); }
    if (eat) { c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(px - 26, py - 40, 52, 30); c.font = '22px sans-serif'; c.fillText(eat.k === 'banana' ? '🍌' : '🧃', px, py - 17); }
  };
  const cmd = (b) => {
    if (!started || dist >= GOAL || b.disabled) return;
    b.disabled = true; setTimeout(() => { b.disabled = false; }, 900);
    const k = b.dataset.c, bad = (txt, tag) => { miss(); if (tag === 'sugar') sW++; else tW++; wrong++; b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 600); say('不對：' + txt, 'no'); };
    const good = txt => { b.classList.add('right'); setTimeout(() => b.classList.remove('right'), 600); say(txt, 'ok'); };
    if (k === 'adr') {
      if (spd < .5 || atWall) bad('現在停著沒有在運動，也不緊張，不會分泌腎上腺素。', 'sugar');
      else if (adrLap === wallIdx) say('這一趟已經分泌過腎上腺素了，游到下一趟再說。');
      else { adrLap = wallIdx; adrN++; boost = 4; const use = Math.min(gly, 8); gly -= use; gTo += 10; good('運動時分泌腎上腺素：心跳加快、血糖上升，游得更有力！'); }
    } else if (k === 'glu') {
      if (gly <= 1) return say('肝糖用完了，升糖素沒辦法再提高血糖！到池邊吃東西吧。', 'no');
      glucN++; const use = Math.min(gly, 34); gly -= use; gTo += use * 1.1;
      if (sugar > M.s.hi - 20) bad('血糖並不低，再分泌升糖素會讓血糖太高！', 'sugar');
      else good('升糖素讓肝糖分解成葡萄糖，血糖回升了。肝糖存量也變少了。');
    } else if (k === 'ins') {
      ins++; iTo += 30;
      if (sugar < M.s.hi - 10) bad('血糖不高，分泌胰島素會讓血糖更低！', 'sugar');
      else good('胰島素讓葡萄糖進入細胞，血糖下降了。');
    } else if (k === 'shiv') {
      if (temp >= 37.1) bad(temp > M.t.hi ? '體溫已經偏高，再顫抖產熱會更熱！' : '現在體溫正常，不需要顫抖產熱。', 'homeo');
      else { shiver = 5; good('肌肉顫抖會產生熱量，皮膚血管收縮可以減少散熱。'); }
    } else {
      if (temp < 37.3) { temp -= .2; bad('體溫不高，流汗、血管擴張會散失更多熱量，體溫會更低！', 'homeo'); }
      else { sweat = 5; good('皮膚血管擴張，熱量傳到池水裡；也會流汗，只是汗混進水裡感覺不到。'); }
    }
    draw();
  };
  card.querySelectorAll('.scb').forEach(b => b.addEventListener('click', () => cmd(b)));
  const stroke = () => { if (paused || dist >= GOAL || eat) return; if (!started) { started = true; $('#sstart', card).hidden = true; last = performance.now(); } if (atWall && !sup.hidden) return; atWall = false; const weak = (sugar < 60 ? .45 : 1) * (temp < 36 ? .7 : 1); spd = Math.min(6.5 * weak * (boost > 0 ? 1.3 : 1), spd + 1.25 * weak * (boost > 0 ? 1.3 : 1)); bub.push({ x: 0, y: 0, r: 3, a: .8, fresh: 1 }); };
  $('#sstroke', card).addEventListener('pointerdown', e => { e.preventDefault(); stroke(); });
  const kd = e => { if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); if (!e.repeat) stroke(); } };
  window.addEventListener('keydown', kd);
  $('#sgo', card).addEventListener('click', () => { if (eat) return; sup.hidden = true; atWall = false; say('繼續游！划水前進。'); });
  sup.querySelectorAll('.ssnack').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.k; if (!snacks[k] || eat || paused) return; snacks[k]--; b.disabled = true; ate.push(k);
    eat = { k, left: k === 'banana' ? 2.5 : 1.5, add: k === 'banana' ? 45 : 35 };
    say(k === 'banana' ? '吃香蕉中……停在池邊時，體溫會下降喔。' : '喝運動飲料中……');
  }));
  await new Promise(finish => {
    const loop = now => {
      if (!card.querySelector('#scv')) return finish();
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (started && !paused) {
        t += dt;
        // 移動
        spd *= Math.exp(-.85 * dt); if (spd < .05) spd = 0;
        const before = dist; dist += spd * dt;
        const nextWall = (wallIdx + 1) * LEN;
        if (dist >= nextWall && before < nextWall) { dist = nextWall; spd = 0; wallIdx++; if (dist < GOAL) { atWall = true; sup.hidden = !(snacks.banana + snacks.drink); if (sup.hidden) say(`游完 ${dist} 公尺，轉身繼續游！`); else { msg.className = 'smsg'; msgT = 0; $('#swall', card).textContent = `游完 ${dist} 公尺，到池邊了！要吃東西，還是繼續游？`; } } }
        // 體溫：游泳時肌肉產熱；停下來時水帶走熱
        const prod = .03 + .024 * spd + .0008 * spd * spd + (shiver > 0 ? .14 : 0), loss = .11 + (sweat > 0 ? .16 : 0);
        temp += (prod - loss) * .6 * dt; temp = Math.max(35.2, Math.min(38.4, temp));
        if (shiver > 0) shiver -= dt;
        if (sweat > 0) sweat -= dt;
        if (boost > 0) boost -= dt;
        if (!sprint && dist >= GOAL - LEN && !atWall) { sprint = true; say('教練吹哨：「最後 50 公尺，衝刺！」'); }
        // 血糖：肌肉用掉葡萄糖，游越快用越多
        sugar -= (.35 + .7 * spd) * dt;
        if (eat) { const a = eat.add / eat.left * dt; sugar += a; eat.done = (eat.done || 0) + a; if (eat.done >= eat.add) { say(eat.k === 'banana' ? '吃完香蕉了！食物消化後，葡萄糖進入血液。' : '喝完了！糖分很快被吸收。', 'ok'); eat = null; } }
        if (gTo > 0) { const a = Math.min(gTo, 22 * dt); sugar += a; gTo -= a; }
        if (iTo > 0) { const a = Math.min(iTo, 22 * dt); sugar -= a; iTo -= a; }
        sugar = Math.max(35, Math.min(190, sugar));
        if (temp >= M.t.lo && temp <= M.t.hi && sugar >= M.s.lo && sugar <= M.s.hi) green += dt;
        cdS -= dt;
        // 量表掉出範圍時提醒一次（要學生自己按身體指令）
        const w = temp < M.t.lo ? '體溫偏低了！划快一點，讓肌肉產熱。' : temp > M.t.hi ? '游太快，體溫偏高了！放慢一點。' : sugar < M.s.lo ? (gly > 1 ? '血糖偏低了！' : '') : sugar > M.s.hi ? '血糖偏高了！' : '';
        if (w && w !== warnS) say(w.endsWith('！') ? w + '要分泌什麼激素？' : w, 'no');
        warnS = w;
        if (sugar < M.s.lo && gly <= 1 && cdS <= 0 && !eat) { cdS = 8; say('肝糖用完了，升糖素也沒辦法了！游到池邊吃東西補充。', 'no'); }
        if (sugar < 60 && msgT <= 0) say('肚子好餓、手腳沒力……游不快了。', 'no');
        if (dist >= GOAL) { window.removeEventListener('keydown', kd); draw(); return finish(); }
        msgT -= dt; if (msgT <= 0) msg.className = 'smsg';
        // 泡泡
        const lap = Math.floor(dist / LEN), f = (dist % LEN) / LEN, dir = lap % 2 ? -1 : 1, px = X0 + (dir > 0 ? f : 1 - f) * (X1 - X0);
        bub.forEach(b => { if (b.fresh) { b.x = px - dir * 30; b.y = H / 2 - 34 + (Math.random() - .5) * 14; b.fresh = 0; } b.a -= dt * .6; b.r += dt * 4; });
        bub = bub.filter(b => b.a > 0);
      }
      draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  window.removeEventListener('keydown', kd);
  record('sugar', sW === 0);
  const pct = Math.round(green / Math.max(1, t) * 100), star = pct >= 80 ? 3 : pct >= 55 ? 2 : 1;
  openOv(`<p class="kicker">${esc(D.TAGS.homeo)}・${esc(D.TAGS.sugar)}</p><h2 class="q">游完 200 公尺了！ ${'⭐'.repeat(star)}${'☆'.repeat(3 - star)}</h2>
    <div class="dsum">
      <div><span>花的時間</span><b>${t.toFixed(0)} 秒</b></div>
      <div><span>體溫和血糖都在正常範圍</span><b>${pct}%</b></div>
      <div class="${wrong ? 'bad' : ''}"><span>下錯指令</span><b>${wrong} 次</b></div>
      <div><span>分泌腎上腺素／升糖素</span><b>${adrN}／${glucN} 次</b></div>
      <div><span>肝糖剩下</span><b>${Math.round(gly)}%</b></div>
      <div><span>吃的東西</span><b>${ate.length ? ate.map(k => k === 'banana' ? '🍌' : '🧃').join(' ') : '沒有吃'}</b></div>
    </div>
    <p>游泳時，肌肉靠呼吸作用分解葡萄糖，產生能量和熱量，所以血糖一直下降。</p>
    <p>升糖素能讓肝糖分解成葡萄糖，但肝糖存量有限，用完就要靠吃東西補充。</p>
    <div class="row"><button class="btn go">繼續</button></div>`, 'mini');
  await waitClick('.go'); closeOv();
}

/* 運動前後的身體儀表板：恆定是「維持在範圍內」 */
async function miniDash() {
  const G = [
    { n: '體溫', u: '℃', lo: 36.5, hi: 37.5, min: 35.5, max: 39.5, k: [36.8, 38.3, 37.0], dp: 1 },
    { n: '心跳', u: '次/分', lo: 60, hi: 100, min: 40, max: 200, k: [75, 178, 82], dp: 0 },
    { n: '呼吸', u: '次/分', lo: 15, hi: 18, min: 8, max: 50, k: [16, 44, 17], dp: 0 },
    { n: '血糖', u: '', lo: 70, hi: 140, min: 40, max: 200, k: [95, 80, 92], dp: 0 },
  ];
  const P = ['比賽前：休息中', '跑步中', '休息 10 分鐘後'];
  openOv(`<p class="kicker">${esc(D.TAGS.homeo)}</p><div class="shead"><h2 class="q">身體儀表板：跑步前、中、後</h2><button class="btn" id="dgo">▶ 播放</button></div>
    <div class="dash">${G.map((g, i) => `<div class="drow"><span>${g.n}</span><div class="dtr"><i class="dz" style="left:${(g.lo - g.min) / (g.max - g.min) * 100}%;width:${(g.hi - g.lo) / (g.max - g.min) * 100}%"></i><i class="dd" id="dd${i}"></i></div><b id="dv${i}"></b></div>`).join('')}</div>
    <div class="cap" id="dcap">${P[0]}。綠色是正常範圍。</div>
    <div class="row"><button class="btn go" hidden>繼續</button></div>`, 'mini');
  const set = f => G.forEach((g, i) => { const seg = Math.min(1, Math.floor(f)), r = f - seg, v = g.k[seg] + (g.k[Math.min(2, seg + 1)] - g.k[seg]) * (f >= 2 ? 0 : r); $('#dd' + i, card).style.left = (v - g.min) / (g.max - g.min) * 100 + '%'; $('#dv' + i, card).textContent = v.toFixed(g.dp) + ' ' + g.u; });
  set(0);
  await new Promise(r => $('#dgo', card).addEventListener('click', r, { once: true }));
  $('#dgo', card).hidden = true;
  const cap = $('#dcap', card);
  for (let k = 0; k < 2; k++) {
    cap.textContent = k ? '休息中……呼吸、心跳、體溫慢慢恢復。' : '開跑！肌肉需要更多氧氣，也產生更多熱量和二氧化碳。';
    const t0 = performance.now();
    await new Promise(r => { const f = now => { const p = Math.min(1, (now - t0) / 3500); set(k + p); p < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
    await sleep(600);
  }
  cap.innerHTML = '跑步時數值會<b>暫時離開</b>正常範圍；休息後又<b>回到範圍內</b>。神經和內分泌系統協調呼吸、循環、皮膚等器官，讓身體維持在穩定的範圍，這就是<b>恆定性</b>。';
  $('.go', card).hidden = false;
  await waitClick('.go'); closeOv();
}

/* 烏龜和人：環境溫度改變時，體溫會不會跟著變？ */
async function miniThermo() {
  const W = 560, H = 210, L = 46, B = 34, T = 10, X = e => L + (e - 5) / 35 * (W - L - 12), Y = b => T + (1 - (b - 0) / 45) * (H - T - B);
  const pts = new Map();
  openOv(`<p class="kicker">${esc(D.TAGS.homeo)}</p><h2 class="q">拖動滑桿改變氣溫，看看烏龜和人的體溫</h2>
    <div class="thermo">
      <div class="tpair">
        <div class="tani"><svg viewBox="0 0 120 80" class="turtle"><ellipse cx="60" cy="50" rx="34" ry="20" fill="#7a9a4a" stroke="#2a2238" stroke-width="3"/><path d="M36 46 Q60 22 84 46" fill="#9bbb5e" stroke="#2a2238" stroke-width="2"/><circle cx="100" cy="48" r="9" fill="#a8c46a" stroke="#2a2238" stroke-width="3"/><circle cx="103" cy="45" r="1.8" fill="#2a2238"/><rect x="34" y="62" width="10" height="10" rx="3" fill="#a8c46a" stroke="#2a2238" stroke-width="2"/><rect x="76" y="62" width="10" height="10" rx="3" fill="#a8c46a" stroke="#2a2238" stroke-width="2"/></svg>
          <b>烏龜</b><span class="tb" id="tT"></span><small class="ttag" id="tTs">？</small></div>
        <div class="tani"><svg viewBox="0 0 80 100" class="human"><circle cx="40" cy="20" r="13" fill="#f6d3b3" stroke="#2a2238" stroke-width="3"/><rect x="24" y="35" width="32" height="38" rx="8" fill="#3b7ddd" stroke="#2a2238" stroke-width="3"/><rect x="26" y="72" width="11" height="22" fill="#3d4f7a" stroke="#2a2238" stroke-width="2"/><rect x="43" y="72" width="11" height="22" fill="#3d4f7a" stroke="#2a2238" stroke-width="2"/><g id="sweat" fill="#7fd0ff"><circle cx="58" cy="14" r="3"/><circle cx="22" cy="22" r="3"/></g><g id="shiv" stroke="#2a2238" stroke-width="2"><path d="M14 40 L8 44 M14 50 L8 54 M66 40 L72 44 M66 50 L72 54"/></g></svg>
          <b>人</b><span class="tb" id="tH"></span><small class="ttag" id="tHs">？</small></div>
      </div>
      <label class="lab" for="envT">氣溫：<b id="envV">25</b>℃</label><input type="range" id="envT" min="5" max="40" value="25">
      <div class="chart"><svg viewBox="0 0 ${W} ${H}" id="tchart">
        ${[0, 10, 20, 30, 40].map(b => `<line x1="${L}" x2="${W - 12}" y1="${Y(b)}" y2="${Y(b)}" stroke="#2a2238" opacity=".1"/><text x="${L - 6}" y="${Y(b) + 4}" text-anchor="end" class="ct">${b}</text>`).join('')}
        ${[5, 15, 25, 35].map(e => `<text x="${X(e)}" y="${H - B + 18}" text-anchor="middle" class="ct">${e}</text>`).join('')}
        <line x1="${L}" x2="${W - 12}" y1="${H - B}" y2="${H - B}" stroke="#2a2238" stroke-width="2"/><line x1="${L}" x2="${L}" y1="${T}" y2="${H - B}" stroke="#2a2238" stroke-width="2"/>
        <text x="${W - 12}" y="${H - 4}" text-anchor="end" class="ct">氣溫（℃）</text><text x="${L + 4}" y="${T + 12}" class="ct">體溫（℃）</text>
        <line x1="${X(5)}" y1="${Y(5)}" x2="${X(40)}" y2="${Y(40)}" stroke="#9a8f86" stroke-width="2.5" stroke-dasharray="7 6"/>
        <g id="tp"></g>
        <g class="tleg" transform="translate(${W - 300},${T + 4})"><rect x="-8" y="-4" width="290" height="24" rx="5" fill="#fff" opacity=".9"/>
          <circle cx="4" cy="8" r="5" fill="#3b7ddd"/><text x="14" y="13" class="ct">人</text>
          <circle cx="54" cy="8" r="5" fill="#7a9a4a"/><text x="64" y="13" class="ct">烏龜</text>
          <line x1="118" x2="146" y1="8" y2="8" stroke="#9a8f86" stroke-width="2.5" stroke-dasharray="7 6"/><text x="152" y="13" class="ct">氣溫（環境溫度）</text></g></svg></div>
      <p class="sfb" id="tfb">把氣溫拉到 10℃ 以下和 35℃ 以上，看圖上的點怎麼變。</p>
      <div class="row"><button class="btn go" hidden>繼續</button></div>
    </div>`, 'mini');
  const sl = $('#envT', card);
  let lo = false, hi = false;
  const upd = () => {
    const e = +sl.value, tb = Math.min(38, e + 1.5), hb = 37 + (e - 25) * .008 + .25 * Math.sin(e * 1.3) + .1 * Math.sin(e * 3.1);
    $('#envV', card).textContent = e; $('#tT', card).textContent = tb.toFixed(1) + '℃'; $('#tH', card).textContent = hb.toFixed(1) + '℃';
    $('#sweat', card).style.opacity = e > 30 ? 1 : 0; $('#shiv', card).style.opacity = e < 15 ? 1 : 0;
    pts.set(e, [tb, hb]);
    $('#tp', card).innerHTML = [...pts].map(([x, [a, b]]) => `<circle cx="${X(x)}" cy="${Y(a)}" r="4" fill="#7a9a4a"/><circle cx="${X(x)}" cy="${Y(b)}" r="4" fill="#3b7ddd"/>`).join('');
    if (e <= 10) lo = true; if (e >= 35) hi = true;
    if (lo && hi && $('.go', card).hidden) { const f = $('#tfb', card); f.className = 'sfb ok'; f.innerHTML = '人的體溫一直在 37℃ 左右，是<b>內溫動物</b>；烏龜的體溫跟著氣溫變，是<b>外溫動物</b>。'; $('#tTs', card).textContent = '爬蟲類・外溫動物'; $('#tHs', card).textContent = '哺乳類・內溫動物'; card.querySelectorAll('.ttag').forEach(t => t.classList.add('on')); $('.go', card).hidden = false; }
  };
  sl.addEventListener('input', upd); upd();
  await waitClick('.go'); closeOv();
}
async function miniClassify(s) {
  const items = s.items.slice().sort(() => Math.random() - .5), ans = {};
  openOv(`<p class="kicker">${esc(D.TAGS[s.tag])}・分類</p><h2 class="q">${esc(s.q)}</h2>
    <div class="clist">${items.map((x, i) => `<div class="crow" data-i="${i}"><span>${esc(x.n)}</span>${s.cats.map(c => `<button class="pill" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>`).join('')}</div>
    <div class="fb" hidden></div><div class="row"><button class="btn" id="cchk" hidden>檢查</button></div>`, 'mini');
  card.querySelectorAll('.crow .pill').forEach(b => b.addEventListener('click', () => {
    const r = b.closest('.crow'); if (r.classList.contains('done')) return;
    r.querySelectorAll('.pill').forEach(x => x.classList.toggle('on', x === b)); ans[r.dataset.i] = b.dataset.c;
    $('#cchk', card).hidden = Object.keys(ans).length < items.length;
  }));
  await new Promise(r => $('#cchk', card).addEventListener('click', r, { once: true }));
  $('#cchk', card).hidden = true;
  let good = 0;
  card.querySelectorAll('.crow').forEach(r => { const x = items[+r.dataset.i], ok = ans[r.dataset.i] === x.c; if (ok) good++; r.classList.add('done'); r.querySelectorAll('.pill').forEach(p => { if (p.dataset.c === x.c) p.classList.add('right'); else if (p.classList.contains('on')) p.classList.add('wrong'); }); });
  record(s.tag, good === items.length);
  const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (good === items.length ? 'ok' : 'no');
  fb.innerHTML = `<strong>${good === items.length ? '全部正確！' : `答對 ${good}／${items.length} 個`}</strong><p>${esc(s.why)}</p><button class="btn go2">繼續</button>`;
  await waitClick('.go2'); closeOv();
}

/* 健康檢查：在人體圖上點出中樞神經系統，再看周圍神經系統 */
async function miniNsys() {
  openOv(`<p class="kicker">${esc(D.TAGS.path)}・健康檢查</p>
    <div class="nsys"><svg viewBox="0 0 802 1961" class="nfig">
        <image href="img/nerve-full.png" x="0" y="0" width="802" height="1961"/>
        <rect class="miss" x="0" y="0" width="802" height="1961" fill="transparent"/>
        <ellipse class="hit" data-k="brain" cx="385" cy="170" rx="170" ry="140"/>
        <rect class="hit" data-k="cord" x="335" y="300" width="120" height="800" rx="30"/>
        <g class="nlab"></g></svg>
      <div class="nside"><h2 class="q" id="nq">醫師：「神經系統的指揮中心叫<b>中樞神經系統</b>。」<br>圖上黃色的線都是神經。點出哪些是中樞神經系統，共有 <b>2</b> 個部位。</h2>
        <p class="sfb" id="nfb"></p><button class="btn go" hidden>繼續</button></div></div>`, 'mini wide');
  const svg = $('.nfig', card), fb = $('#nfb', card), lab = $('.nlab', card), found = new Set();
  svg.querySelector('.miss').style.pointerEvents = 'all';
  let miss = 0;
  await new Promise(done => {
    svg.querySelectorAll('.hit').forEach(h => h.addEventListener('click', e => {
      e.stopPropagation();
      const k = h.dataset.k; if (found.has(k)) return;
      found.add(k); h.classList.add('on');
      lab.insertAdjacentHTML('beforeend', k === 'brain' ? '<line x1="590" y1="78" x2="470" y2="150"/><circle cx="470" cy="150" r="12"/><text x="600" y="100">腦</text>' : '<line x1="560" y1="740" x2="410" y2="740"/><circle cx="410" cy="740" r="12"/><text x="570" y="762" text-anchor="start">脊髓</text>');
      fb.className = 'sfb ok'; fb.textContent = k === 'brain' ? '對，這是腦！' : '對，這是脊髓！';
      const r = h.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + Math.min(r.height / 2, 60), { n: 12 });
      if (found.size === 2) done();
    }));
    svg.querySelector('.miss').addEventListener('click', () => { miss++; missHp(); fb.className = 'sfb no'; fb.textContent = `這裡不是中樞喔！提示：${found.has('brain') ? '' : '一個在頭裡面，'}${found.has('cord') ? '' : '一個是身體正中間，最粗、最長的那一條。'}`; });
  });
  record('path', miss === 0);
  await sleep(500);
  lab.insertAdjacentHTML('beforeend', '<g class="pnl"><line x1="150" y1="1395" x2="300" y2="1395"/><circle cx="300" cy="1395" r="12"/><text x="140" y="1350" text-anchor="end">周圍</text><text x="140" y="1420" text-anchor="end">神經</text></g>');
  $('#nq', card).innerHTML = '腦和脊髓是<b>中樞神經系統</b>。<br>其他從腦和脊髓分出去、連到全身的黃色線，是<b>周圍神經系統</b>。';
  fb.className = 'sfb'; fb.textContent = '';
  $('.go', card).hidden = false;
  await waitClick('.go'); closeOv();
}

const ICON_TURTLE = '<svg viewBox="0 0 120 80" class="aic"><ellipse cx="60" cy="50" rx="34" ry="20" fill="#7a9a4a" stroke="#2a2238" stroke-width="3"/><path d="M36 46 Q60 22 84 46" fill="#9bbb5e" stroke="#2a2238" stroke-width="2"/><circle cx="100" cy="48" r="9" fill="#a8c46a" stroke="#2a2238" stroke-width="3"/><circle cx="103" cy="45" r="1.8" fill="#2a2238"/></svg>';
const ICON_HUMAN = '<svg viewBox="0 0 80 100" class="aic"><circle cx="40" cy="20" r="13" fill="#f6d3b3" stroke="#2a2238" stroke-width="3"/><rect x="24" y="35" width="32" height="38" rx="8" fill="#3b7ddd" stroke="#2a2238" stroke-width="3"/><rect x="26" y="72" width="11" height="22" fill="#3d4f7a" stroke="#2a2238" stroke-width="2"/><rect x="43" y="72" width="11" height="22" fill="#3d4f7a" stroke="#2a2238" stroke-width="2"/></svg>';
/* 高溫、低溫時怎麼調節體溫：先冷再熱，一頁一種 */
async function miniAdjust(s) {
  const OPTS = ['流汗、皮膚血管擴張', '發抖、皮膚血管收縮', '躲到陰影或水裡', '曬太陽吸收熱量'];
  const PAGES = [
    { t: '很冷', ic: '❄️', rows: [{ n: '烏龜', tag: '爬蟲類・外溫', c: 3 }, { n: '人', tag: '哺乳類・內溫', c: 1 }],
      why: '烏龜是外溫動物，冷了靠<b>曬太陽</b>從環境吸收熱量。人是內溫動物，冷了會<b>發抖</b>產生熱，<b>皮膚血管收縮</b>減少散熱。' },
    { t: '很熱', ic: '☀️', rows: [{ n: '烏龜', tag: '爬蟲類・外溫', c: 2 }, { n: '人', tag: '哺乳類・內溫', c: 0 }],
      why: '烏龜熱了會<b>躲到陰影或水裡</b>，靠行為降溫。人熱了會<b>流汗</b>、<b>皮膚血管擴張</b>，把熱散出去。' },
  ];
  let allOk = true;
  for (const [pi, P] of PAGES.entries()) {
    const ans = {};
    openOv(`<p class="kicker">${esc(D.TAGS.homeo)}・調節體溫 ${pi + 1}／2</p><h2 class="q">${P.ic} 天氣${P.t}的時候，烏龜和人會怎麼調整？</h2>
      <div class="adj two">${P.rows.map((r, i) => `<div class="arow acard2 ${i ? 'hum' : 'tur'}" data-i="${i}"><div class="ahead">${i ? ICON_HUMAN : ICON_TURTLE}<span>${esc(r.n)}<small>${esc(r.tag)}</small></span></div><div class="aops">${OPTS.map((o, j) => `<button class="pill" data-j="${j}">${esc(o)}</button>`).join('')}</div></div>`).join('')}</div>
      <div class="fb" hidden></div><div class="row"><button class="btn" id="cchk" hidden>檢查</button></div>`, 'mini');
    card.querySelectorAll('.arow .pill').forEach(b => b.addEventListener('click', () => {
      const r = b.closest('.arow'); if (r.classList.contains('done')) return;
      r.querySelectorAll('.pill').forEach(x => x.classList.toggle('on', x === b)); ans[r.dataset.i] = +b.dataset.j;
      $('#cchk', card).hidden = Object.keys(ans).length < P.rows.length;
    }));
    await new Promise(r => $('#cchk', card).addEventListener('click', r, { once: true }));
    $('#cchk', card).hidden = true;
    let good = 0;
    card.querySelectorAll('.arow').forEach(r => { const x = P.rows[+r.dataset.i]; if (ans[r.dataset.i] === x.c) good++; r.classList.add('done'); r.querySelectorAll('.pill').forEach(p => { if (+p.dataset.j === x.c) p.classList.add('right'); else if (p.classList.contains('on')) p.classList.add('wrong'); }); });
    const ok = good === P.rows.length; if (!ok) { allOk = false; miss(); }
    const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (ok ? 'ok' : 'no');
    fb.innerHTML = `<strong>${ok ? '答對了！' : `答對 ${good}／${P.rows.length} 個`}</strong><p>${P.why}</p><button class="btn go2">繼續</button>`;
    await waitClick('.go2'); closeOv();
  }
  record('homeo', allOk);
}

/* 生物觀察箱：多種生物比較（第 1 頁內溫／外溫，第 2 頁含氮廢物） */
async function miniBio() {
  const AN = [
    { ic: '🐟', n: '鯉魚', t: 0, w: 0, c1: '水溫變低，牠的體溫也跟著變低。', c2: '一輩子住在水裡，身體周圍都是水。' },
    { ic: '🐸', n: '青蛙', t: 0, w: 1, c1: '冬天體溫下降，躲進土裡冬眠。', c2: '長大後常到陸地上生活。' },
    { ic: '🦎', n: '蜥蜴', t: 0, w: 2, c1: '早上要先曬太陽，身體暖了才跑得快。', c2: '住在乾燥的地方，很難喝到水。' },
    { ic: '🐦', n: '麻雀', t: 1, w: 2, c1: '下雪天，體溫還是維持在 40 ℃ 左右。', c2: '要飛行，身體不能帶太多水。' },
    { ic: '🐕', n: '狗', t: 1, w: 1, c1: '天氣熱時會張嘴喘氣，幫忙散熱。', c2: '和人一樣是哺乳類。' },
    { ic: '🧑', n: '人', t: 1, w: 1, c1: '冷的時候會發抖，產生熱量。', c2: '含氮廢物溶在尿液裡排出。' },
  ];
  const PAGES = [
    { key: 't', clue: 'c1', q: '這些生物是<b>內溫動物</b>還是<b>外溫動物</b>？看線索判斷。', opts: ['外溫', '內溫'],
      why: '<b>外溫動物</b>的體溫會跟著環境改變，像魚、青蛙、蜥蜴。<b>內溫動物</b>能把體溫維持在固定範圍，像鳥類和哺乳類。' },
    { key: 'w', clue: 'c2', q: '這些生物主要排出哪一種<b>含氮廢物</b>？', opts: ['氨', '尿素', '尿酸'],
      info: '<div class="bioinfo"><span><b>氨</b>毒性高，要用大量的水稀釋</span><span><b>尿素</b>毒性較低，溶在尿液裡排出</span><span><b>尿酸</b>幾乎不溶於水，排出時最省水</span></div>',
      why: '住在水裡的<b>魚</b>直接排出<b>氨</b>。<b>哺乳類</b>和長大後的<b>青蛙</b>排出<b>尿素</b>。<b>鳥類</b>和<b>爬蟲類</b>排出<b>尿酸</b>，可以省下很多水。' },
  ];
  let allOk = true;
  for (const [pi, P] of PAGES.entries()) {
    const ans = {};
    openOv(`<p class="kicker">${esc(D.TAGS.homeo)}・生物觀察箱 ${pi + 1}／2</p><h2 class="q">${P.q}</h2>${P.info || ''}
      <div class="bio">${AN.map((a, i) => `<div class="arow brow" data-i="${i}"><span class="bic">${a.ic}</span><span class="bname"><b>${a.n}</b><small>${esc(a[P.clue])}</small></span><span class="aops">${P.opts.map((o, j) => `<button class="pill" data-j="${j}">${o}</button>`).join('')}</span></div>`).join('')}</div>
      <div class="fb" hidden></div><div class="row"><button class="btn" id="cchk" hidden>檢查</button></div>`, 'mini wide');
    card.querySelectorAll('.arow .pill').forEach(b => b.addEventListener('click', () => {
      const r = b.closest('.arow'); if (r.classList.contains('done')) return;
      r.querySelectorAll('.pill').forEach(x => x.classList.toggle('on', x === b)); ans[r.dataset.i] = +b.dataset.j;
      $('#cchk', card).hidden = Object.keys(ans).length < AN.length;
    }));
    await new Promise(r => $('#cchk', card).addEventListener('click', r, { once: true }));
    $('#cchk', card).hidden = true;
    let good = 0;
    card.querySelectorAll('.arow').forEach(r => { const c = AN[+r.dataset.i][P.key]; if (ans[r.dataset.i] === c) good++; r.classList.add('done'); r.querySelectorAll('.pill').forEach(p => { if (+p.dataset.j === c) p.classList.add('right'); else if (p.classList.contains('on')) p.classList.add('wrong'); }); });
    const ok = good === AN.length; if (!ok) { allOk = false; miss(); }
    const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (ok ? 'ok' : 'no');
    fb.innerHTML = `<strong>${ok ? '全部答對！' : `答對 ${good}／${AN.length} 個`}</strong><p>${P.why}</p><button class="btn go2">繼續</button>`;
    await waitClick('.go2'); closeOv();
  }
  record('homeo', allOk);
}

/* 泌尿系統拼圖 */
async function miniUrinary() {
  const PARTS = [
    { id: 'kidney', n: '腎臟', f: '過濾血液，形成尿液。' },
    { id: 'ureter', n: '輸尿管', f: '把尿液從腎臟送到膀胱。' },
    { id: 'bladder', n: '膀胱', f: '儲存尿液，有尿意時收縮把尿液排出。' },
    { id: 'urethra', n: '尿道', f: '尿液經過這裡排出體外。' },
    { id: 'artery', n: '腎動脈', f: '把血液送進腎臟，讓腎臟過濾。', q: '血液經由<b>腎動脈</b>流進腎臟。看箭頭的方向，點一點圖上的<b>腎動脈</b>。' },
    { id: 'vein', n: '腎靜脈', f: '把腎臟過濾後、比較乾淨的血液送回心臟。', q: '腎臟過濾完的血液，經由<b>腎靜脈</b>流出腎臟。看箭頭的方向，點一點圖上的<b>腎靜脈</b>。' },
  ];
  const svg = sel => `<svg viewBox="0 0 260 330" class="uri">
    <rect x="122" y="10" width="16" height="250" rx="6" fill="#efe3cc" stroke="#b9a988" stroke-width="2"/>
    ${[30, 60, 90, 120, 150, 180, 210, 240].map(y => `<line x1="122" x2="138" y1="${y}" y2="${y}" stroke="#b9a988" stroke-width="2"/>`).join('')}
    <g class="up vessel${sel.artery ? ' done' : ''}" data-id="artery"><path d="M117 20 L117 230 M117 100 L96 100" stroke="#c94f4f" stroke-width="6" fill="none"/><path class="varr" d="M100 100 l13 -8 v16 Z M117 72 l-8 -12 h16 Z M117 180 l-8 -12 h16 Z"/><path d="M117 20 L117 230 M117 100 L96 100" stroke="transparent" stroke-width="16" fill="none"/></g>
    <g class="up vessel${sel.vein ? ' done' : ''}" data-id="vein"><path d="M143 20 L143 230 M143 104 L164 104" stroke="#3b7ddd" stroke-width="6" fill="none"/><path class="varr" d="M146 104 l13 -8 v16 Z M143 58 l-8 12 h16 Z M143 166 l-8 12 h16 Z"/><path d="M143 20 L143 230 M143 104 L164 104" stroke="transparent" stroke-width="16" fill="none"/></g>
    <g class="up${sel.kidney ? ' done' : ''}" data-id="kidney"><path d="M88 60 Q58 64 60 100 Q62 138 92 140 Q104 136 100 118 Q92 100 102 84 Q104 62 88 60 Z M172 60 Q202 64 200 100 Q198 138 168 140 Q156 136 160 118 Q168 100 158 84 Q156 62 172 60 Z" fill="#a4473f" stroke="#5e1f1a" stroke-width="3"/></g>
    <g class="up${sel.ureter ? ' done' : ''}" data-id="ureter"><path d="M100 110 Q114 170 118 236 M160 110 Q146 170 142 236" fill="none" stroke="#e7b84d" stroke-width="7" stroke-linecap="round"/><path d="M100 110 Q114 170 118 236 M160 110 Q146 170 142 236" fill="none" stroke="transparent" stroke-width="24"/></g>
    <g class="up${sel.bladder ? ' done' : ''}" data-id="bladder"><path d="M104 236 Q130 222 156 236 Q166 270 130 282 Q94 270 104 236 Z" fill="#f2c94c" stroke="#8a6a12" stroke-width="3"/></g>
    <g class="up${sel.urethra ? ' done' : ''}" data-id="urethra"><path d="M130 282 L130 318" stroke="#e7b84d" stroke-width="7" stroke-linecap="round"/><path d="M130 282 L130 318" stroke="transparent" stroke-width="26"/></g>
    <g class="vlab">${sel.artery ? '<path d="M106 100 L106 40 L14 40" stroke="#c94f4f"/><circle cx="106" cy="100" r="3" fill="#c94f4f"/><text x="14" y="33" fill="#a83a3a">腎動脈</text>' : ''}${sel.vein ? '<path d="M154 104 L154 40 L246 40" stroke="#3b7ddd"/><circle cx="154" cy="104" r="3" fill="#3b7ddd"/><text x="246" y="33" text-anchor="end" fill="#2a5aa8">腎靜脈</text>' : ''}</g>
    ${PARTS.filter(p => sel[p.id] && !p.q).map(p => { const [x, y, a] = { kidney: [210, 96, 'start'], ureter: [50, 186, 'end'], bladder: [172, 262, 'start'], urethra: [140, 318, 'start'] }[p.id]; return `<text x="${x}" y="${y}" text-anchor="${a}" class="ulb">${p.n}</text>`; }).join('')}
  </svg>`;
  const sel = {};
  let wrongAll = 0;
  for (const p of PARTS) {
    let first = true;
    while (true) {
      openOv(`<p class="kicker">${esc(D.TAGS.homeo)}・泌尿系統</p><div class="gpz">${svg(sel)}<div class="gside"><div class="gchip">${esc(p.n)}</div><p>${p.q || `點一點圖上的<b>${esc(p.n)}</b>在哪裡。`}</p><p class="sfb" id="ufb"></p><button class="btn go" hidden>再試一次</button></div></div>`, 'mini');
      const k = await new Promise(r => card.querySelectorAll('.up:not(.done)').forEach(g => g.addEventListener('click', () => r(g.dataset.id))));
      if (k === p.id) { sel[p.id] = 1; if (first) record('homeo', true); break; }
      first = false; wrongAll++; record('homeo', false);
      const w = PARTS.find(x => x.id === k); $('#ufb', card).className = 'sfb no'; $('#ufb', card).textContent = `這裡是${w.n}：${w.f}`; $('.go', card).hidden = false;
      await waitClick('.go');
    }
    openOv(`<p class="kicker">${esc(D.TAGS.homeo)}・泌尿系統</p><div class="gpz">${svg(sel)}<div class="gside"><div class="gchip ok">${esc(p.n)}</div><p class="sfb ok">找到了！</p><p>${esc(p.n)}：${esc(p.f)}</p><button class="btn go">${p.id === 'vein' ? '完成' : '下一個'}</button></div></div>`, 'mini');
    await waitClick('.go');
  }
  closeOv();
}

/* ---------- 小遊戲：接尺 ---------- */
async function miniRuler() {
  const PX = 4.2, G = 980, LEN = 45;
  const tr = [];
  openOv(`<p class="kicker">實驗・反應時間</p><h2 class="q">看到直尺一掉下來，就立刻按「抓！」</h2>
    <div class="ruler-area"><div class="rbox" id="rbox"><div class="ruler" id="ruler" style="height:${LEN * PX + 6}px">${Array.from({ length: LEN + 1 }, (_, i) => `<i style="bottom:${i * PX}px" class="${i % 5 ? '' : 'm'}">${i % 5 ? '' : i}</i>`).join('')}</div><div class="fingers" style="top:${10 + LEN * PX + 4}px"></div></div>
      <div class="rside"><table class="data small"><thead><tr><th>次</th><th>距離</th><th>時間</th></tr></thead><tbody id="rt"></tbody></table><p id="rmsg" class="muted">共測 5 次。按「準備」後盯著直尺，可以按「抓！」或直接點直尺。</p></div></div>
    <div class="row"><button class="btn" id="rready">準備</button><button class="btn catch" id="rcatch" disabled>抓！</button></div><button class="btn go" hidden>繼續</button>`, 'mini');
  const ruler = $('#ruler', card), msg = $('#rmsg', card), ready = $('#rready', card), grab = $('#rcatch', card);
  while (tr.length < 5) {
    ruler.style.transform = 'translateY(0)';
    ready.disabled = false; grab.disabled = true;
    await new Promise(r => ready.addEventListener('click', r, { once: true }));
    ready.disabled = true; grab.disabled = false;
    msg.textContent = '盯著直尺……';
    const delay = 1000 + Math.random() * 2000;
    let t0 = 0, raf = 0, caught = null;
    const result = await new Promise(res => {
      const tm = setTimeout(() => {
        t0 = performance.now();
        const fall = () => {
          const t = (performance.now() - t0) / 1000, d = 0.5 * G * t * t;
          ruler.style.transform = `translateY(${Math.min(d, LEN) * PX}px)`;
          if (d >= LEN) return res({ miss: true });
          raf = requestAnimationFrame(fall);
        };
        fall();
      }, delay);
      const box = $('#rbox', card);
      const onCatch = e => {
        e.preventDefault();
        grab.removeEventListener('pointerdown', onCatch); box.removeEventListener('pointerdown', onCatch);
        if (!t0) { clearTimeout(tm); return res({ early: true }); }
        cancelAnimationFrame(raf);
        const t = (performance.now() - t0) / 1000; res({ t, d: 0.5 * G * t * t });
      };
      grab.addEventListener('pointerdown', onCatch); box.addEventListener('pointerdown', onCatch);
    });
    cancelAnimationFrame(raf);
    grab.disabled = true;
    if (result.early) { msg.textContent = '太早了！要看到直尺掉下來才能抓。這次重來。'; continue; }
    if (result.miss) { msg.textContent = '沒抓到，直尺掉到地上了！這次重來。'; continue; }
    caught = { d: Math.round(result.d * 10) / 10, t: Math.round(result.t * 1000) / 1000 };
    ruler.style.transform = `translateY(${caught.d * PX}px)`;
    tr.push(caught);
    $('#rt', card).insertAdjacentHTML('beforeend', `<tr><td>${tr.length}</td><td class="num">${caught.d} cm</td><td class="num">${caught.t.toFixed(2)} 秒</td></tr>`);
    msg.textContent = `抓到了！在 ${caught.d} 公分處。`;
  }
  const avgD = Math.round(tr.reduce((a, b) => a + b.d, 0) / 5 * 10) / 10, avgT = Math.sqrt(2 * avgD / G);
  $('#rt', card).insertAdjacentHTML('beforeend', `<tr class="avg"><td>平均</td><td class="num">${avgD} cm</td><td class="num">${avgT.toFixed(2)} 秒</td></tr>`);
  const better = tr[4].d < tr[0].d;
  msg.textContent = `你的平均反應時間約 ${avgT.toFixed(2)} 秒。第 5 次比第 1 次${better ? '短，練習讓反應變快了' : '沒有比較短，可能是分心或疲勞'}。`;
  S.ruler = { avgD, avgT: Math.round(avgT * 100) / 100 };
  if (avgT < 0.2) S.stats.react = clampStat(S.stats.react + 1);
  $('.row', card).hidden = true;
  $('.go', card).hidden = false;
  await waitClick('.go'); closeOv();
}

/* ---------- 小遊戲：分類與比較表 ---------- */
async function miniSort() {
  const items = D.SORT_ITEMS.slice().sort(() => Math.random() - .5);
  const lab = { n: '神經系統', e: '內分泌系統', b: '兩者合作' };
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    openOv(`<p class="kicker">人生回顧・第 ${k + 1}／${items.length} 件</p><h2 class="q">這件事主要由哪個系統負責？</h2>
      <div class="memo"><p>${esc(it.t)}</p></div>
      <div class="opts three">${['n', 'e', 'b'].map(a => `<button class="opt sortb ${a}" data-a="${a}"><span>${lab[a]}</span></button>`).join('')}</div>
      <div class="dots">${items.map((_, i) => `<i class="${i < k ? 'd' : i === k ? 'c' : ''}"></i>`).join('')}</div><div class="fb" hidden></div>`, 'mini');
    const a = await new Promise(r => card.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => r(b.dataset.a), { once: true })));
    const ok = a === it.a;
    record('compare', ok);
    card.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (b.dataset.a === it.a) b.classList.add('right'); else if (b.dataset.a === a) b.classList.add('wrong'); });
    if (ok) { await sleep(650); continue; }
    const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop no';
    fb.innerHTML = `<strong>答案是：${lab[it.a]}</strong><p>${esc(it.why || '')}</p><button class="btn go">下一件</button>`;
    await waitClick('.go');
  }
  closeOv();
}
async function miniTable(s = {}) {
  const rows = s.rows ? D[s.rows] : D.TABLE_ROWS, cols = ['n', 'e'], heads = s.heads || ['神經系統', '內分泌系統'], tag = s.tag || 'compare';
  const cell = (r, i, col) => { const sw = Math.random() < .5, a = sw ? [r.e, r.n] : [r.n, r.e]; return `<td class="tc" data-i="${i}" data-c="${col}"><div class="sbtn">${a.map(v => `<button class="pill" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div></td>`; };
  openOv(`<p class="kicker">${s.rows ? esc(D.TAGS[tag]) + '・對照表' : '比較表'}</p><h2 class="q">${esc(s.title || '每一格點選正確的特性，全部選完再按「檢查」。')}</h2>
    <div class="scroll"><table class="data cmp"><thead><tr><th>比較</th><th class="neuro-t">${esc(heads[0])}</th><th class="endo-t">${esc(heads[1])}</th></tr></thead>
    <tbody>${rows.map((r, i) => `<tr><th>${esc(r.k)}</th>${cols.map(c => cell(r, i, c)).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="muted" id="tleft">還有 ${rows.length * 2} 格沒選。</p>
    <div class="fb" hidden></div><div class="row"><button class="btn" id="tchk" hidden>檢查</button></div>`, 'mini');
  const pick = {}, total = rows.length * 2, chk = $('#tchk', card);
  card.querySelectorAll('.tc .pill').forEach(b => b.addEventListener('click', () => {
    const td = b.closest('.tc'); if (td.classList.contains('done')) return;
    td.querySelectorAll('.pill').forEach(x => x.classList.toggle('on', x === b));
    pick[td.dataset.i + td.dataset.c] = b.dataset.v;
    const n = Object.keys(pick).length;
    $('#tleft', card).textContent = n < total ? `還有 ${total - n} 格沒選。` : '都選好了！';
    chk.hidden = n < total;
  }));
  await new Promise(r => chk.addEventListener('click', r, { once: true }));
  chk.hidden = true;
  let good = 0;
  card.querySelectorAll('.tc').forEach(td => {
    const r = rows[+td.dataset.i], want = r[td.dataset.c], got = pick[td.dataset.i + td.dataset.c], ok = got === want;
    if (ok) good++;
    td.classList.add('done');
    td.innerHTML = `<span class="filled ${ok ? 'ok' : 'fix'}">${ok ? '✓ ' : '✗ '}${esc(want)}</span>`;
  });
  rows.forEach((r, i) => record(tag, pick[i + 'n'] === r.n && pick[i + 'e'] === r.e));
  $('#tleft', card).textContent = '';
  const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (good === total ? 'ok' : 'no');
  fb.innerHTML = `<strong>${good === total ? '全部正確！' : `答對 ${good}／${total} 格`}</strong><p>${esc(s.why || (good === total ? '神經系統：迅速而短暫、局部；內分泌系統：緩慢而持久、廣泛。' : '打 ✗ 的格子已經改成正確答案，紅色的要再記一下。'))}</p><button class="btn go">繼續</button>`;
  await waitClick('.go'); closeOv();
  if (!s.rows) await getCard('compare');
}

/* ---------- 血糖儀表（地圖上常駐） ---------- */
const BS_LO = 70, BS_HI = 140;
function bsOn() { return S && S.skills.includes('insulin'); }
function bsHud() {
  const el = $('#hud-bs'); if (!el) return;
  if (!bsOn()) { el.hidden = true; return; }
  el.hidden = false;
  const v = Math.round(S.bs || 90);
  $('#bs-v', el).textContent = v;
  const pct = Math.max(0, Math.min(1, (v - 40) / 160));
  $('#bs-dot', el).style.left = pct * 100 + '%';
  el.className = 'bsm ' + (v > BS_HI ? 'hi' : v < BS_LO ? 'lo' : 'ok');
  $('#bs-tip', el).textContent = v > 110 ? '胰島素作用中 ↓' : v < 80 ? '升糖素作用中 ↑' : '正常';
}
setInterval(() => {
  if (!S || !bsOn() || $('#game').hidden || !$('#ov').hidden) return;
  const v = S.bs || 90;
  if (Math.abs(v - 90) > 1) { S.bs = v + (v > 90 ? -1 : 1); bsHud(); }
}, 450);

/* ---------- 小遊戲：血糖關卡 ---------- */
const HORM = {
  insulin:  { n: '胰島素', d: '↓ 讓葡萄糖進入細胞、合成肝糖', amt: -38, dur: 2.5 },
  glucagon: { n: '升糖素', d: '↑ 讓肝糖分解成葡萄糖', amt: 32, dur: 2.5 },
  epi:      { n: '腎上腺素', d: '↑ 運動、緊急時讓肝糖分解', amt: 32, dur: 1.5 },
};
const WHO = {
  insulin: { h: '胰臟裡的「胰島」→ 分泌胰島素', t: '血糖升高時，胰島分泌<b>胰島素</b>。胰島素隨著血液運送到全身，讓葡萄糖<b>進入細胞</b>被利用，也讓肝臟和肌肉把葡萄糖<b>合成肝糖</b>存起來，所以血糖會下降。' },
  glucagon: { h: '胰臟裡的「胰島」→ 分泌升糖素', t: '血糖偏低時，胰島分泌<b>升糖素</b>。升糖素讓肝臟裡的<b>肝糖分解成葡萄糖</b>，送回血液，所以血糖會回升。' },
  epi: { h: '腎臟上方的「腎上腺」→ 分泌腎上腺素', t: '運動或遇到緊急狀況時，腎上腺分泌<b>腎上腺素</b>。它讓<b>肝糖分解成葡萄糖</b>、心跳加快，提供身體需要的能量。' },
};
function sugarConfig(kind) {
  const bs = S.bs || 90;
  if (kind === 'watch') return { mode: 'watch', title: '看看身體怎麼管血糖', goal: '吃完午餐，身體會自己調節血糖。仔細看胰島怎麼做。', dur: 14, start: 90,
    events: [{ at: 1.2, k: 'meal', amt: Math.max(35, bs - 90), dur: 3, short: '午餐', label: '午餐的醣類被消化成葡萄糖，由小腸吸收進血液。' }] };
  if (kind === 'race') return { title: '八百公尺的血糖', goal: '跑步時肌肉一直用掉葡萄糖，分成起跑、中段、最後衝刺三段。血糖偏低時再派激素，別讓它掉出綠色區間！', dur: 25, start: Math.max(90, Math.min(bs, 110)), btns: ['insulin', 'glucagon', 'epi'],
    events: [
      { at: 1.5, k: 'drain', rate: -2, to: 82, dur: 4, ctx: 'ex', short: '起跑', label: '① 起跑！肌肉開始使用葡萄糖，血糖慢慢下降。' },
      { at: 6.5, k: 'drain', rate: -6, to: 55, dur: 6, ctx: 'ex', short: '中段', label: '② 第二圈，肌肉大量使用葡萄糖，血糖掉得更快！' },
      { at: 14, k: 'drain', rate: -9, to: 50, dur: 5, ctx: 'ex', short: '最後衝刺', label: '③ 最後衝刺！血糖下降得最快！' },
      { at: 19.5, k: 'drain', rate: 0, dur: 0.1, short: '跑完', label: '跑完了！慢慢走一走，休息一下。' },
    ] };
  if (kind === 'drink') return { title: '飲料後的血糖', goal: '看看剛剛的飲料讓血糖怎麼變化。需要派激素就派，不需要就不要亂派！', dur: 14, start: 90, btns: ['insulin', 'glucagon', 'epi'],
    events: [{ at: 1, k: 'meal', amt: Math.max(0, bs - 90), dur: 3, short: '喝飲料', label: bs - 90 > 40 ? '一大杯含糖飲料，葡萄糖快速進入血液！' : bs - 90 > 5 ? '喝了一點含糖的飲料。' : '喝白開水，沒有糖。' }] };
  if (kind === 'exam') {
    const skip = (S.breakfast === 'skip');
    return { title: '會考早上的血糖', goal: (skip ? '沒吃早餐就來考試……' : '有吃早餐。') + '一發考卷就好緊張，考試時大腦又一直在用葡萄糖。在對的時機派出對的激素！', dur: 19, start: skip ? 80 : 100, btns: ['insulin', 'glucagon', 'epi'],
      events: [{ at: 1, k: 'drain', rate: 0, dur: 3.5, ctx: 'em', short: '發考卷', label: '① 發考卷了，好緊張！心跳加快、手心冒汗。身體會分泌哪個激素？' },
        { at: 5, k: 'drain', rate: skip ? -3.6 : -2.2, to: skip ? 55 : 66, dur: 12, short: '考試', label: '② 第一節、第二節、第三節……大腦一直使用葡萄糖。' }] };
  }
  return { title: '夜市到隔天：血糖總挑戰', goal: '四件事接連發生，派出對的激素，讓血糖留在綠色區間。', dur: 34, start: 90, btns: ['insulin', 'glucagon', 'epi'], final: true,
    events: [
      { at: 1.5, k: 'meal', amt: 45, to: 172, dur: 3.5, short: '夜市大餐', label: '① 夜市大餐！大量醣類消化吸收進血液。' },
      { at: 8, k: 'meal', amt: 40, to: 165, dur: 2.5, short: '手搖飲', label: '② 回家前又買了一杯全糖手搖飲……' },
      { at: 14, k: 'drain', rate: -3.4, to: 55, dur: 7, short: '沒吃早餐', label: '③ 隔天睡過頭沒吃早餐，到了第三節……' },
      { at: 25, k: 'drain', rate: -6, to: 52, dur: 6, ctx: 'em', short: '被狗追', label: '④ 放學路上被大狗追，拔腿就跑！' },
    ] };
}
async function miniSugar(s) {
  const c = sugarConfig(s.cfg);
  const watch = c.mode === 'watch';
  const btns = (c.btns || []).filter(id => S.skills.includes(id));
  const yP = v => (v - 40) / 1.6;
  openOv(`<p class="kicker">血糖關卡</p><div class="shead"><h2 class="q">${esc(c.title)}</h2><button class="btn" id="sgo">▶ 開始</button></div>
    <div class="sugar2">
      <div class="sg-top">
        <div class="gauge"><div class="gz" style="bottom:${yP(BS_LO)}%;height:${yP(BS_HI) - yP(BS_LO)}%"><span>正常</span></div><div class="gv" id="gv"></div></div>
        <div class="lchart">
          <div class="ly">${[200, 140, 70, 40].map(y => `<span style="bottom:${yP(y)}%">${y}</span>`).join('')}<em>血糖（mg/dL）</em></div>
          <div class="lp" id="lp"><div class="gz" style="bottom:${yP(BS_LO)}%;height:${yP(BS_HI) - yP(BS_LO)}%"></div>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${c.events.map(e => `<line x1="${e.at / c.dur * 100}" x2="${e.at / c.dur * 100}" y1="0" y2="100" class="lev"/>`).join('')}<polyline id="lline" points=""/></svg>
            <i class="ldot" id="ldot"></i><b class="lnum" id="gnum">90</b></div>
          <div class="lx">時間 →</div>
        </div>
      </div>
      <div class="sside"><div class="cap" id="cap">${esc(c.goal)}</div>
        <div class="tbar"><i id="tbar"></i></div>
        ${watch ? '' : `<div class="hbtns">${btns.map(id => `<button class="skill endo hb" data-id="${id}" disabled><span>${HORM[id].n}</span><small>${HORM[id].d}</small></button>`).join('')}</div>`}
        <p class="sfb" id="sfb"></p></div>
      <div class="spz" id="spz" hidden><div class="spz-box"><p class="kicker">誰來調控？</p><h3 id="spz-h"></h3><p id="spz-t"></p><button class="btn" id="spz-ok">OK，看懂了</button></div></div>
    </div>`, 'mini sugarwin');
  const gv = $('#gv', card), gnum = $('#gnum', card), cap = $('#cap', card), sfb = $('#sfb', card), lline = $('#lline', card), ldot = $('#ldot', card);
  const drawMark = id => { const m = document.createElement('i'); m.className = 'lmk ' + id; m.style.left = ldot.style.left; m.style.bottom = ldot.style.bottom; m.title = HORM[id].n; $('#lp', card).appendChild(m); };
  gv.style.bottom = ldot.style.bottom = gnum.style.bottom = yP(c.start) + '%'; gnum.style.left = '0%'; gnum.textContent = Math.round(c.start);
  let paused = false;
  const pauseFor = (id) => { const w = WHO[id]; paused = true; $('#spz-h', card).textContent = w.h; $('#spz-t', card).innerHTML = w.t; $('#spz', card).hidden = false;
    $('#spz-ok', card).addEventListener('click', () => { $('#spz', card).hidden = true; paused = false; }, { once: true }); };
  const learnH = id => { S.hseen = S.hseen || []; if (S.hseen.includes(id)) return; S.hseen.push(id); save(); pauseFor(id); };
  await new Promise(r => $('#sgo', card).addEventListener('click', r, { once: true }));
  $('#sgo', card).hidden = true;
  card.querySelectorAll('.hb').forEach(b => b.disabled = false);
  let v = c.start, t = 0, good = 0, bad = 0, inZ = 0, n = 0, cool = 0, autoIns = 0;
  const fx = [], hist = [], marks = [];
  const active = () => c.events.filter(e => t >= e.at && t < e.at + (e.dur || 0));
  const say = (txt, cls) => { sfb.textContent = txt; sfb.className = 'sfb ' + (cls || ''); };
  card.querySelectorAll('.hb').forEach(b => b.addEventListener('click', () => {
    if (cool > 0) return say('激素正在作用，稍等一下再派。');
    const id = b.dataset.id, h = HORM[id], ctx = active().map(e => e.ctx);
    let ok, msg;
    if (id === 'insulin') { ok = v > 120 || (v > 105 && active().some(e => e.k === 'meal')); msg = ok ? '胰島素讓葡萄糖進入細胞、合成肝糖，血糖下降。' : `現在血糖 ${Math.round(v)}，沒有偏高。派胰島素會讓血糖掉得更低！`; }
    else if (id === 'glucagon') { ok = v < 85; msg = ok ? (ctx.includes('ex') || ctx.includes('em') ? '對！血糖偏低了，升糖素讓肝糖分解成葡萄糖，血糖回升。（運動、緊急時，腎上腺素也能讓肝糖分解。）' : '升糖素讓肝臟的肝糖分解成葡萄糖，血糖回升。') : `現在血糖 ${Math.round(v)}，還在正常範圍，不需要升高。升糖素要等血糖「偏低」（綠色區間下方附近）時再派。`; }
    else { ok = ctx.includes('ex') || ctx.includes('em'); msg = ok ? '腎上腺素讓肝糖分解，提供運動或緊急時需要的能量。' : '腎上腺素在運動或緊急狀況時分泌。現在不是這種情況。'; }
    ok ? good++ : (bad++, miss());
    say(msg, ok ? 'ok' : 'no');
    fx.push({ id, t0: t, amt: h.amt, dur: h.dur });
    marks.push({ t, id, ok, msg }); drawMark(id);
    cool = 1.2;
  }));
  const shown = new Set();
  await new Promise(done => {
    const iv = setInterval(() => {
      if (paused) return;
      const dt = 0.1; t += dt; cool = Math.max(0, cool - dt);
      for (const e of c.events) {
        if (t >= e.at && !shown.has(e)) { shown.add(e); if (e.to != null) { if (e.k === 'meal') e.amt = Math.max(e.amt, e.to - v); else e.rate = Math.min(e.rate, (e.to - v) / e.dur); } cap.textContent = e.label; cap.classList.remove('flash'); void cap.offsetWidth; cap.classList.add('flash'); }
        if (t >= e.at && t < e.at + e.dur) v += e.k === 'meal' ? e.amt / e.dur * dt : e.rate * dt;
      }
      for (const f of fx) if (t >= f.t0 && t < f.t0 + f.dur) v += f.amt / f.dur * dt;
      if (watch) {
        if (v > 115 && !autoIns) { autoIns = 1; fx.push({ id: 'insulin', t0: t, amt: -(v - 92), dur: 4 }); cap.textContent = '血糖上升了！胰島偵測到變化，分泌胰島素。'; marks.push({ t, id: 'insulin' }); learnH('insulin'); }
        if (autoIns === 1 && v < 112) { autoIns = 2; cap.textContent = '胰島素讓葡萄糖進入細胞利用，也在肝臟和肌肉合成肝糖。血糖慢慢回到正常範圍。'; }
      }
      v = Math.max(40, Math.min(200, v));
      n++; if (v >= BS_LO && v <= BS_HI) inZ++;
      if (n % 3 === 0) { hist.push([t, v]); lline.setAttribute('points', hist.map(p => (p[0] / c.dur * 100).toFixed(2) + ',' + (100 - yP(p[1])).toFixed(2)).join(' ')); }
      ldot.style.left = Math.min(100, t / c.dur * 100) + '%'; ldot.style.bottom = yP(v) + '%'; ldot.className = 'ldot ' + (v > BS_HI ? 'hi' : v < BS_LO ? 'lo' : 'ok');
      gv.style.bottom = (v - 40) / 1.6 + '%'; gnum.style.left = ldot.style.left; gnum.style.bottom = ldot.style.bottom; gnum.className = 'lnum ' + (v > BS_HI ? 'hi' : v < BS_LO ? 'lo' : 'ok'); gnum.classList.toggle('flip', t / c.dur > .8); gnum.classList.toggle('below', v > 150); gnum.textContent = Math.round(v);
      $('#tbar', card).style.width = Math.min(100, t / c.dur * 100) + '%';
      if (t >= c.dur) { clearInterval(iv); done(); }
    }, 100);
  });
  S.bs = Math.round(v); bsHud();
  const pct = Math.round(inZ / n * 100);
  const okAll = watch || (pct >= 70 && bad <= 1);
  if (!watch) record('sugar', okAll);
  // 結果頁：自己的血糖曲線
  const W = 600, H = marks.some(m => m.ok === false) ? 220 : 290, L = 46, B = 30, T = 40, X = x => L + x / c.dur * (W - L - 10), Y = y => T + (1 - (y - 40) / 160) * (H - T - B);
  const HC = { insulin: '#3b7ddd', glucagon: '#e0912f', epi: '#c94f4f' };
  const ptAt = t0 => hist.reduce((a, b) => Math.abs(b[0] - t0) < Math.abs(a[0] - t0) ? b : a, hist[0] || [0, 90]);
  const grp = [];
  marks.forEach(m => { const g = grp[grp.length - 1]; if (g && g.id === m.id && m.t - g.t1 < 2) { g.n++; g.t1 = m.t; } else grp.push({ id: m.id, t: m.t, t1: m.t, n: 1 }); });
  let lastX = -99, lastUp = false;
  const tags = grp.map(g => {
    const x = X(g.t), y = Y(ptAt(g.t)[1]), txt = HORM[g.id].n + (g.n > 1 ? `×${g.n}` : ''), w = txt.length * 13 + 12;
    const up = Math.abs(x - lastX) < 70 ? !lastUp : y > T + 40; lastX = x; lastUp = up;
    const ty = up ? y - 30 : y + 12, tx = Math.max(L + 2, Math.min(W - 12 - w, x - w / 2));
    return `<circle cx="${x}" cy="${y}" r="6" fill="${HC[g.id]}" stroke="#fff" stroke-width="2"/><line x1="${x}" x2="${x}" y1="${up ? y - 6 : y + 6}" y2="${up ? ty + 18 : ty}" stroke="${HC[g.id]}" stroke-width="2"/><rect x="${tx}" y="${ty}" width="${w}" height="18" rx="4" fill="${HC[g.id]}"/><text x="${tx + w / 2}" y="${ty + 13.5}" text-anchor="middle" fill="#fff" style="font-size:12px;font-weight:700">${txt}</text>`;
  }).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="這一關的血糖曲線">
    <rect x="${L}" y="${Y(BS_HI)}" width="${W - L - 10}" height="${Y(BS_LO) - Y(BS_HI)}" fill="#2fae7f" opacity=".15"/>
    ${[40, 70, 140, 200].map(y => `<text x="${L - 6}" y="${Y(y) + 5}" text-anchor="end" class="ct">${y}</text>`).join('')}
    <line x1="${L}" x2="${W - 10}" y1="${H - B}" y2="${H - B}" stroke="#2a2238" stroke-width="2"/><line x1="${L}" x2="${L}" y1="${T}" y2="${H - B}" stroke="#2a2238" stroke-width="2"/>
    <text x="${W - 10}" y="${H - 6}" text-anchor="end" class="ct">時間 →</text>
    ${c.events.map((e, i) => `<line x1="${X(e.at)}" x2="${X(e.at)}" y1="${T - 14}" y2="${H - B}" stroke="#2a2238" stroke-dasharray="4 4" opacity=".45"/><text x="${X(e.at) + 4}" y="${T - 18}" class="ct" style="font-weight:700">${(c.events.length > 1 ? '①②③④⑤⑥'[i] : '') + (e.short || '開始')}</text>`).join('')}
    <polyline fill="none" stroke="#d1782f" stroke-width="4" stroke-linejoin="round" points="${hist.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>
    ${tags}
  </svg>`;
  const wrongs = []; marks.filter(m => m.ok === false).forEach(m => { if (!wrongs.some(w => w.id === m.id && w.msg === m.msg)) wrongs.push(m); });
  const wrongHTML = wrongs.length ? `<div class="sbad"><b>這幾次不應該派：</b>${wrongs.slice(0, 3).map(m => `<p><span style="color:${HC[m.id]}">${HORM[m.id].n}</span>：${esc(m.msg)}</p>`).join('')}</div>` : '';
  const legend = watch ? '' : `<p class="legend"><i style="background:#3b7ddd"></i>胰島素 <i style="background:#e0912f"></i>升糖素 <i style="background:#c94f4f"></i>腎上腺素（標籤是你派出激素的時間點）</p>`;
  card.innerHTML = `<p class="kicker">血糖關卡・結果</p><h2 class="q">${watch ? '身體自己把血糖調回來了！' : okAll ? `漂亮！血糖有 ${pct}% 的時間在正常範圍` : `血糖只有 ${pct}% 的時間在正常範圍`}</h2>
    <div class="chart">${svg}</div>${legend}${wrongHTML}
    <p>${watch ? '進食後血糖上升 → 胰島分泌胰島素 → 血糖下降回到正常。之後的關卡，要換你來派激素！' : c.final ? '進食後上升、胰島素讓它下降、太久沒吃會下降、運動或緊急時腎上腺素讓它上升。' : okAll ? '你在對的時機派出了對的激素。' : bad > 1 ? `${wrongHTML ? '' : `有 ${bad} 次派錯激素。`}記得：血糖高用胰島素，血糖低用升糖素，運動和緊急時是腎上腺素。` : '血糖離開綠色區間太久了，下次早一點派激素。'}</p>
    <button class="btn go">繼續</button>`;
  await waitClick('.go'); closeOv();
}

/* 身體防衛隊：一張狀況卡，選是第幾道防線 */
async function miniDefense() {
  const LINES = [['第一道防線', '皮膚、黏膜、分泌物'], ['第二道防線', '白血球吞噬、發炎'], ['第三道防線', '特殊白血球、抗體']];
  const items = D.DEFENSE_ITEMS.slice().sort(() => Math.random() - .5);
  let good = 0;
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    openOv(`<p class="kicker">${esc(D.TAGS.immune)}・身體防衛隊 ${k + 1}／${items.length}</p><h2 class="q">這時候，是哪一道防線在保護你？</h2>
      <div class="dfcard"><span class="dfe" aria-hidden="true">${it.e}</span><p>${esc(it.t)}</p></div>
      <div class="dflines">${LINES.map((l, i) => `<button class="dfl l${i + 1}" data-i="${i}"><b>${l[0]}</b><small>${l[1]}</small></button>`).join('')}</div>
      <div class="fb" hidden></div>`, 'mini');
    const i = await new Promise(r => card.querySelectorAll('.dfl').forEach(b => b.addEventListener('click', () => r(+b.dataset.i), { once: true })));
    const ok = i === it.a; if (ok) good++; else miss();
    card.querySelectorAll('.dfl').forEach(b => { b.disabled = true; const j = +b.dataset.i; if (j === it.a) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); });
    const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (ok ? 'ok' : 'no');
    fb.innerHTML = `<strong>${ok ? '答對了！' : `答案是${LINES[it.a][0]}`}</strong><p>${esc(it.why)}</p><button class="btn go2">${k < items.length - 1 ? '下一張' : '看結果'}</button>`;
    await waitClick('.go2');
  }
  record('immune', good >= items.length - 1);
  openOv(`<p class="kicker">${esc(D.TAGS.immune)}・身體防衛隊</p><h2 class="q">答對 ${good}／${items.length} 張</h2>
    <div class="dfsum">${LINES.map((l, i) => `<div class="dfl l${i + 1}"><b>${l[0]}</b><small>${l[1]}</small></div>`).join('')}</div>
    <p>病原體要先闖過皮膚和黏膜，再遇到白血球，最後還有專門對付它的抗體。</p><button class="btn go">繼續</button>`, 'mini');
  await waitClick('.go'); closeOv();
}

/* ---------- 小遊戲：人體腺體拼圖 ---------- */
/* 腺體拼圖：圖上的器官拉線到兩側標籤，點標籤作答（座標是原圖 802×1290） */
const SPOTS = {
  brain:    { a: [[330, 90]], side: 'L', ly: 90, n: '大腦' },
  head:     { a: [[415, 180]], side: 'R', ly: 150, n: '腦垂腺的位置' },
  neck:     { a: [[380, 370]], side: 'L', ly: 370, n: '喉部（甲狀腺）' },
  inset:    { a: [[775, 330]], side: 'R', ly: 330, n: '甲狀腺的背面' },
  heart:    { a: [[400, 590]], side: 'R', ly: 560, n: '心臟' },
  liver:    { a: [[300, 720]], side: 'L', ly: 690, n: '肝臟' },
  stomach:  { a: [[480, 740]], side: 'R', ly: 690, n: '胃' },
  adrenal:  { a: [[500, 805], [280, 805]], side: 'R', ly: 800, n: '腎臟上方' },
  pancreas: { a: [[380, 850]], side: 'L', ly: 830, n: '胰臟' },
  kidney:   { a: [[255, 880]], side: 'L', ly: 930, n: '腎臟' },
  gut:      { a: [[300, 1030]], side: 'L', ly: 1040, n: '小腸' },
  gonadM:   { a: [[380, 1195]], side: 'R', ly: 1190, n: '睪丸' },
  gonadF:   { a: [[448, 1095], [312, 1095]], side: 'R', ly: 1095, n: '卵巢' },
};
const GLAND_SPOT = { pituitary: 'head', thyroid: 'neck', parathyroid: 'inset', adrenal: 'adrenal', islet: 'pancreas', gonad: null };
const GLAND_NAME = { pituitary: '腦垂腺', thyroid: '甲狀腺', parathyroid: '副甲狀腺', adrenal: '腎上腺', islet: '胰島', gonad: '性腺' };
function bodySVG(placed, spots, sel) {
  const gonad = S.g === 'f' ? 'gonadF' : 'gonadM';
  const lab = id => GLAND_NAME[id] + (id === 'gonad' ? (S.g === 'f' ? '（卵巢）' : '（睪丸）') : '');
  const BW = 250, BH = 74;
  return `<svg viewBox="-262 0 1326 1290" class="body" role="img" aria-label="人體內分泌腺位置圖">
    <image href="img/endo-${S.g === 'f' ? 'f' : 'm'}.jpg" x="0" y="0" width="802" height="1290"/>
    ${spots.map(k => {
      const key = k === 'gonad' ? gonad : k, sp = SPOTS[key], pl = placed.filter(g => (GLAND_SPOT[g] || gonad) === key);
      const bx = sp.side === 'L' ? -252 : 814, ex = sp.side === 'L' ? bx + BW : bx, [ax, ay] = sp.a[0];
      const txt = pl.length ? esc(pl.map(lab).join('、')) : '？';
      return `<g class="spot${pl.length ? ' done' : ''}${sel === k ? ' sel' : ''}" data-k="${k}">
        <path class="ld" d="M${ax} ${ay} L${sp.side === 'L' ? Math.min(ax - 30, ex + 40) : Math.max(ax + 30, ex - 40)} ${sp.ly} L${ex} ${sp.ly}"/>
        ${sp.a.map(([x, y]) => `<circle class="dot" cx="${x}" cy="${y}" r="13"/>`).join('')}
        <rect class="lb" x="${bx}" y="${sp.ly - BH / 2}" width="${BW}" height="${BH}" rx="14"/>
        <text x="${bx + BW / 2}" y="${sp.ly + 15}" text-anchor="middle" style="font-size:${txt.length > 6 ? 28 : 42}px">${txt}</text></g>`;
    }).join('')}
  </svg>`;
}
async function miniGland(s) {
  const id = s.id; S.glands = S.glands || [];
  if (S.glands.includes(id)) return;
  const spots = ['brain', 'head', 'neck', 'inset', 'heart', 'liver', 'stomach', 'adrenal', 'pancreas', 'kidney', 'gut', 'gonad'];
  const target = GLAND_SPOT[id] || 'gonad';
  let first = true;
  const hint = { parathyroid: '提示：它在另一個腺體的背面，看看右上角的放大圖。' }[id] || '';
  while (true) {
    openOv(`<p class="kicker">人體腺體拼圖 ${S.glands.length}／6</p>
      <div class="gpz">${bodySVG(S.glands, spots)}<div class="gside"><div class="gchip">${esc(GLAND_NAME[id])}</div>
      <p>把<b>${esc(GLAND_NAME[id])}</b>放到正確的位置：點它拉線出去的<b>標籤</b>。</p><p class="muted">${esc(hint)}</p><p class="sfb" id="gfb"></p><button class="btn go" hidden>繼續</button></div></div>`, 'mini wide');
    const k = await new Promise(r => card.querySelectorAll('.spot:not(.done), .spot.done').forEach(g => g.addEventListener('click', () => r(g.dataset.k))));
    const ok = k === target;
    if (ok) {
      S.glands.push(id); record('gland', first); save();
      card.querySelector('.gpz').innerHTML = `${bodySVG(S.glands, spots)}<div class="gside"><div class="gchip ok">${esc(GLAND_NAME[id])}</div><p class="sfb ok">${first ? '放對了！+10 XP' : '放對了！'}</p><p>${esc(D.CARDS[{ pituitary: 'pituitary', thyroid: 'thyroid', parathyroid: 'parathyroid', adrenal: 'adrenal', islet: 'islet', gonad: 'gonad' }[id]].text)}</p><button class="btn go">繼續</button></div>`;
      await waitClick('.go'); closeOv(); return;
    }
    first = false;
    const sp = SPOTS[k === 'gonad' ? (S.g === 'f' ? 'gonadF' : 'gonadM') : k];
    const fbx = $('#gfb', card); fbx.className = 'sfb no'; fbx.textContent = `不對喔，這條線指的是${sp.n}。再找找看！`;
    $('.go', card).hidden = false; $('.go', card).textContent = '再試一次';
    await waitClick('.go');
  }
}

/* ---------- 小遊戲：預測曲線 ---------- */
const PREDICT = {
  race: { chart: 'race', q: '先預測：跑步時和跑完後，心跳會怎麼變化？上下拖曳三個圓點畫出你的預測。', fixed: [0, 1], start: 100, handles: [3, 5, 8], hl: ['跑完時', '跑完 4 分鐘', '休息 10 分鐘'], floor: 55,
    rules: [
      { i: 3, gt: 150, ok: '跑步時心跳大幅上升，你畫對了。', no: '跑步時心跳會大幅上升，比你畫的更高。' },
      { i: 5, gt: 105, ok: '跑完後心跳不會馬上恢復，你注意到了！', no: '跑完後心跳不會立刻回到原本，要慢慢下降。' },
      { i: 8, lt: 120, ok: '最後慢慢恢復接近平常。', no: '休息十分鐘後，心跳會慢慢恢復接近平常。' },
    ], why: '跑完後身體還要補充氧氣，而且腎上腺素隨血液運送，作用比神經訊號持久，所以心跳是慢慢降下來的。' },
  signal: { chart: 'signal', q: '甲是神經系統的作用。換你畫出乙：內分泌系統（激素）的作用強度，會怎麼隨時間變化？上下拖曳圓點。', fixed: [0], start: 0, draw: 1, show: [0], handles: [1, 4, 8, 10],
    rules: [
      { i: 1, lt: 5, ok: '激素作用出現得比較慢，你畫對了。', no: '激素要隨血液運送，作用出現得比神經慢。' },
      { i: 8, gt: 3, ok: '激素作用維持得比較久，你畫對了。', no: '激素的作用比較持久，過了一段時間還在。' },
    ], why: '神經系統由神經纖維傳導，迅速而短暫；內分泌系統的激素由血液運送，緩慢而持久。' },
};
async function miniPredict(s) {
  const p = PREDICT[s.id], c = D.CHARTS[p.chart], si = p.draw || 0, real = c.series[si].ys;
  const vals = real.map((y, i) => p.fixed.includes(i) ? y : p.start);
  const hs = p.handles || real.map((_, i) => i).filter(i => !p.fixed.includes(i));
  const known = i => p.fixed.includes(i) || hs.includes(i);
  const interp = () => vals.forEach((_, i) => { if (known(i)) return; let a = i - 1, b = i + 1; while (a > 0 && !known(a)) a--; while (b < vals.length - 1 && !known(b)) b++; if (!known(b)) { vals[i] = vals[a]; return; } vals[i] = vals[a] + (vals[b] - vals[a]) * (i - a) / (b - a); });
  interp();
  const VW = 600, VH = 300, L = 56, Rm = 16, T = 18, B = 44, xs = c.xs, x0 = xs[0], x1 = xs[xs.length - 1];
  const X = v => L + (v - x0) / (x1 - x0) * (VW - L - Rm), Y = v => T + (1 - (v - c.ymin) / (c.ymax - c.ymin)) * (VH - T - B);
  const inv = py => c.ymin + (1 - (py - T) / (VH - T - B)) * (c.ymax - c.ymin);
  const render = reveal => {
    const base = chartSVG({ ...c, series: (p.show || []).map(k => c.series[k]) }).replace('</svg>', '');
    const mine = `<polyline fill="none" stroke="#2a2238" stroke-width="4" stroke-dasharray="${reveal ? '8 6' : '0'}" points="${xs.map((x, i) => X(x) + ',' + Y(vals[i])).join(' ')}"/>`
      + xs.map((x, i) => !hs.includes(i) || reveal ? '' : `<circle class="hd" data-i="${i}" cx="${X(x)}" cy="${Y(vals[i])}" r="14" fill="#ffd27a" stroke="#2a2238" stroke-width="3"/>${p.hl ? `<text x="${X(x)}" y="${Y(vals[i]) - 22}" text-anchor="${i === xs.length - 1 ? 'end' : 'middle'}" class="ct" style="font-weight:700">${esc(p.hl[hs.indexOf(i)])}</text>` : ''}`).join('');
    const rl = reveal ? `<polyline fill="none" stroke="${c.series[si].c}" stroke-width="5" points="${xs.map((x, i) => X(x) + ',' + Y(real[i])).join(' ')}"/>` : '';
    return base + mine + rl + '</svg>';
  };
  openOv(`<p class="kicker">預測曲線・圖表判讀</p><h2 class="q">${esc(p.q)}</h2><div class="chart pred" id="pc">${render(false)}</div>
    <p class="legend"><i style="background:#2a2238"></i>你的預測${p.show ? ` <i style="background:${c.series[0].c}"></i>${esc(c.series[0].n)}` : ''}</p>
    <p class="pwarn" id="pwarn" hidden></p><div class="fb" hidden></div><div class="row"><button class="btn" id="reveal">揭曉答案</button></div>`, 'mini');
  const pc = $('#pc', card);
  let drag = null;
  const pt = e => { const svg = pc.querySelector('svg'), r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * VW, (e.clientY - r.top) / r.height * VH]; };
  pc.addEventListener('pointerdown', e => {
    const [px] = pt(e);
    let best = null, bd = 1e9;
    xs.forEach((x, i) => { if (!hs.includes(i)) return; const d = Math.abs(X(x) - px); if (d < bd) { bd = d; best = i; } });
    if (best == null || bd > 40) return;
    drag = best; pc.setPointerCapture(e.pointerId); move(e); e.preventDefault();
  });
  const move = e => { if (drag == null) return; const [, py] = pt(e); vals[drag] = Math.max(c.ymin, Math.min(c.ymax, inv(py))); interp(); pc.innerHTML = render(false);
    if (p.floor != null) { const w = $('#pwarn', card); w.hidden = !vals.some(v => v < p.floor); w.textContent = '等等！心跳不可能降到這麼低。心跳停止（歸零）代表心臟不跳了，人會死亡。跑完步的人心跳還是很有力，休息時大約每分鐘 60～100 次。'; } };
  pc.addEventListener('pointermove', move);
  pc.addEventListener('pointerup', () => { drag = null; });
  await new Promise(r => $('#reveal', card).addEventListener('click', r, { once: true }));
  pc.innerHTML = render(true); pc.style.pointerEvents = 'none';
  const res = p.rules.map(r => ({ r, ok: r.gt != null ? vals[r.i] > r.gt : vals[r.i] < r.lt }));
  const okN = res.filter(x => x.ok).length, okAll = okN >= Math.ceil(p.rules.length * .6);
  record('chart', okAll);
  card.querySelector('.legend').innerHTML += ` <i style="background:${c.series[si].c}"></i>真正的曲線`;
  const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (okAll ? 'ok' : 'no');
  fb.innerHTML = `<strong>${okAll ? '預測得很好！+10 XP' : '和真正的曲線比一比'}</strong><ul>${res.map(x => `<li class="${x.ok ? 'y' : 'n'}">${esc(x.ok ? x.r.ok : x.r.no)}</li>`).join('')}</ul><p>${esc(p.why)}</p><button class="btn go">繼續</button>`;
  $('#reveal', card).parentElement.hidden = true;
  await waitClick('.go'); closeOv();
}

/* ---------- 小遊戲：生長激素調節器 ---------- */
async function miniGH() {
  const zone = v => v < 30 ? 0 : v > 70 ? 2 : 1;
  const T = [
    ['分泌過少', '成長期生長激素太少，會長得特別矮小，發育遲緩。'],
    ['剛剛好', '適量的生長激素，讓身體正常長大。'],
    ['分泌過多', '成長期生長激素太多，會長得特別高大。'],
  ];
  const seen = new Set();
  openOv(`<p class="kicker">生長激素調節器</p><h2 class="q">拉拉看：成長期的生長激素太少、剛好、太多，會怎麼樣？</h2>
    <div class="gh"><canvas id="ghc" width="300" height="300"></canvas><div class="gside">
      <label class="lab" for="ghr">生長激素的量</label><input type="range" id="ghr" min="0" max="100" value="50">
      <div class="ghl"><span>少</span><span>適量</span><span>多</span></div>
      <p class="ghz" id="ghz"></p><p id="ght"></p><p class="muted" id="ghm">三種情況都試試看，才能繼續。</p></div></div>
    <div class="fb" hidden></div>`, 'mini');
  const c = $('#ghc', card), cx = c.getContext('2d'), r = $('#ghr', card);
  const draw = () => {
    const v = +r.value, z = zone(v), f = 0.72 + v / 100 * 0.6;
    cx.clearRect(0, 0, 300, 300);
    cx.fillStyle = '#2a2238'; cx.globalAlpha = .12; for (let y = 290; y > 10; y -= 26) cx.fillRect(20, y, 260, 2); cx.globalAlpha = 1;
    SPRITES.draw(cx, 150, 292, 9.5 * f, playerLook(), 12, S.g, 'down', 0);
    $('#ghz', card).textContent = T[z][0]; $('#ghz', card).className = 'ghz z' + z; $('#ght', card).textContent = T[z][1];
    seen.add(z);
    if (seen.size === 3 && $('.fb', card).hidden) {
      $('#ghm', card).hidden = true;
      const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ok';
      fb.innerHTML = `<strong>發現了！</strong><p>激素只需要<b>微量</b>就有很大的影響，分泌過多或過少都對身體不好。</p><button class="btn go">繼續</button>`;
      $('.go', card).addEventListener('click', () => card.dispatchEvent(new Event('ghdone')), { once: true });
    }
  };
  r.addEventListener('input', draw); draw();
  await new Promise(res => card.addEventListener('ghdone', res, { once: true }));
  closeOv();
}

/* ---------- 小遊戲：視覺暫留（負片後像） ---------- */
async function miniAfter() {
  while (true) {
    openOv(`<p class="kicker">實驗・視覺暫留</p><h2 class="q" id="ai">盯著圖中央的黑點，不要移開視線。</h2>
      <div class="aft" id="aft"><div class="aft-img"></div><i class="aft-dot"></i></div>
      <div class="tbar"><i id="atb"></i></div><div class="row"><button class="btn" id="ago">開始盯 15 秒</button></div>`, 'mini');
    await new Promise(r => $('#ago', card).addEventListener('click', r, { once: true }));
    $('#ago', card).parentElement.hidden = true;
    for (let i = 0; i <= 150; i++) { $('#atb', card).style.width = i / 1.5 + '%'; $('#ai', card).textContent = `繼續盯著黑點……還有 ${Math.ceil((150 - i) / 10)} 秒`; await sleep(100); }
    $('#aft', card).classList.add('blank');
    $('#ai', card).textContent = '現在繼續看著黑點，你看到了什麼？';
    await sleep(1200);
    card.insertAdjacentHTML('beforeend', `<div class="opts three"><button class="opt" data-a="r"><span>紅色的圖形</span></button><button class="opt" data-a="c"><span>青綠色的圖形</span></button><button class="opt" data-a="n"><span>什麼都沒看到</span></button></div>`);
    const a = await new Promise(r => card.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => r(b.dataset.a), { once: true })));
    if (a === 'n') {
      card.querySelector('.opts').outerHTML = `<div class="fb pop no"><strong>再試一次</strong><p>眼睛要一直盯著黑點不要移動，也可以把平板拿近一點。</p><button class="btn go">重新開始</button></div>`;
      await waitClick('.go'); continue;
    }
    record('lab', a === 'c');
    card.querySelector('.opts').outerHTML = `<div class="fb pop ${a === 'c' ? 'ok' : 'no'}"><strong>${a === 'c' ? '你看到負片後像了！' : '仔細看，後像的顏色和原圖不一樣'}</strong><p>盯著紅色圖形很久後，看白色的地方會出現<b>青綠色</b>的後像，顏色和原圖相反，這叫做負片後像。這是視覺暫留的現象，也說明感覺器官有它的限制。</p><button class="btn go">繼續</button></div>`;
    await waitClick('.go'); closeOv(); return;
  }
}

/* ---------- 事件執行 ---------- */
async function talk(n) {
  if (busy) return;
  const key = stage().id + ':' + n.id;
  if (S.done[key]) return say(fill(n.name), n.life ? '這裡已經做過選擇了。' : '謝謝你！我們之前已經聊過了。');
  if (n.wait && ![].concat(n.wait).every(w => S.done[stage().id + ':' + w])) return say(fill(n.name), fill(n.waitMsg || '等一下再來找我吧。'));
  extraInit();
  if (S.hp <= 0 && hasQ(n.ev)) {
    if (foodLeft().length && !stage().noWalk) return say('', `${S.name}的肚子咕嚕咕嚕叫，沒有力氣挑戰了……在這一站四處走走，說不定會找到食物！`);
    await eatFood(null, true);
  }
  busy = true;
  try {
    for (const [si, s] of D.EV[n.ev].entries()) {
      if (s.skip) continue;
      curRef = { ev: n.ev, i: si };
      if (s.t === 'say') await say(fill(s.who), s[S.g] ? s.text + s[S.g] : s.text);
      else if (s.t === 'quiz') await quiz(s);
      else if (s.t === 'order') await orderCards(s);
      else if (s.t === 'battle') await battle(s);
      else if (s.t === 'life') await life(s);
      else if (s.t === 'skill') await learnSkills(s.ids, s.title, s.why);
      else if (s.t === 'card') await getCard(s.id);
      else if (s.t === 'mini') await ({ homeo: miniHomeo, dash: miniDash, thermo: miniThermo, adjust: miniAdjust, nsys: miniNsys, classify: miniClassify, urinary: miniUrinary, bio: miniBio, defense: miniDefense, breath: miniBreath, drive: miniDrive, water: miniWater, swim: miniSwim, ruler: miniRuler, sort: miniSort, table: miniTable, sugar: miniSugar, gland: miniGland, predict: miniPredict, gh: miniGH, after: miniAfter }[s.kind])(s);
    }
    curRef = null;
    S.done[key] = true;
    S.pos = [player.x, player.y];
    save(); hud();
    await pickPending();
    if (n.ev === 'e_final') { busy = false; return finish(); }
    if (exitOpen()) { FX.confetti(); FX.banner('這一站完成！', stage().noWalk ? '點發光的出口，長大到下一站' : '往下方發光的出口走'); setMood('happy', 4); }
  } finally { busy = false; }
}


/* ---------- 遊戲說明（第一次開始時出現，選單裡可以再看） ---------- */
const HUD_MARKS = [[97, '名字、等級和稱號'], [229, '體力（愛心）'], [321, '經驗值'], [592, '第幾站、年齡和身高'], [912, '能力：能力值、衣櫃'], [986, '錯題本'], [1060, '圖鑑'], [1126, '選單']];
const HELP = [
  { t: '畫面上方', body: () => `<div class="hhud"><img src="img/help-hud.png" alt="畫面上方的介面"><div class="hmarks">${HUD_MARKS.map(([x], i) => `<b style="left:${x / 1180 * 100}%">${i + 1}</b>`).join('')}</div></div>
      <ol class="hlist">${HUD_MARKS.map(([, t]) => `<li>${t}</li>`).join('')}</ol>` },
  { t: '走路和任務', img: 'help-map.jpg', li: ['點地面就會走過去。', '頭上有 <b class="bang">!</b> 的人或物品是任務，<b class="bang q">?</b> 是生活選擇，沒有標準答案。', '任務都完成後，下方的出口會發光，走過去就長大到下一站。'] },
  { t: '答題和挑戰', img: 'help-battle.jpg', li: ['挑戰時選出正確的身體能力（招式）。', '答對 +10 XP，連續答對 3 題再加 5 XP。', '答錯 +3 XP、扣 1 顆愛心，題目會收進錯題本，之後可以複習拿回經驗值。'] },
  { t: '體力和探索', img: 'help-food.jpg', li: ['愛心用完時，要先找食物補充體力。', '食物藏在地圖上，要自己四處走走才找得到。', '地圖上還藏著「機會命運」，可能變好，也可能變差！'] },
  { t: '升級和換裝', img: 'help-ward.jpg', li: ['每 60 XP 升一級，升級會補滿體力。', '升級時可能會有驚喜喔！', '在「能力」→「衣櫃」可以隨時換裝。'] },
];
async function showHelp() {
  const was = busy; busy = true;
  let pg = 0;
  await new Promise(done => {
    const paint = () => {
      const p = HELP[pg], last = pg === HELP.length - 1;
      openOv(`${last ? '' : '<button class="hskip" id="hskip">跳過說明 ✕</button>'}<p class="kicker">遊戲說明 ${pg + 1}／${HELP.length}</p><h2 class="q">${p.t}</h2>
        <div class="help">${p.body ? p.body() : `<img class="himg" src="img/${p.img}" alt=""><ul class="hli">${p.li.map(x => `<li>${x}</li>`).join('')}</ul>`}</div>
        <div class="hdots">${HELP.map((_, i) => `<i class="${i === pg ? 'on' : ''}"></i>`).join('')}</div>
        <div class="row hnav"><button class="btn ghost" id="hprev"${pg ? '' : ' hidden'}>上一頁</button><button class="btn go" id="hnext">${last ? '開始冒險！' : '下一頁'}</button></div>`, 'mini wide help-win');
      $('#hprev', card).onclick = () => { pg--; paint(); };
      if (!last) $('#hskip', card).onclick = () => { closeOv(); done(); };
      $('#hnext', card).onclick = () => { if (last) { closeOv(); done(); } else { pg++; paint(); } };
    };
    paint();
  });
  S.helpSeen = true; save();
  busy = was;
}

/* ---------- 站與站之間 ---------- */
async function stageIntro() {
  const st = stage();
  if (!S.helpSeen) await showHelp();
  busy = true;
  openOv(`<p class="kicker">第 ${S.stage + 1} 站・${st.age} 歲</p><h2 class="big-t">${esc(st.title)}</h2><p class="place">${esc(st.place)}</p>
    <p>${esc(fill(st.intro))}</p><p class="muted">${st.noWalk ? '' : '點地面走路，'}點頭上有 <b class="bang">!</b> 或 <b class="bang q">?</b> 的人或物品。</p>${innerHeight > innerWidth && !S.tipRot ? '<p class="muted">小提醒：把平板橫放，地圖會更大、更好點。</p>' : ''}
    <button class="btn go">出發</button>`, 'intro');
  await waitClick('.go'); closeOv(); busy = false;
}
async function nextStage() {
  if (busy) return;
  busy = true;
  try { await nextStageRun(); } catch (e) { busy = false; FX.wipe(false); throw e; } // 出錯時不要停在全黑畫面
}
async function nextStageRun() {
  await FX.wipe(true);
  const a = stage(), h0 = heightAt(a.age);
  S.stage++; S.pos = null; save();
  const b = stage(), h1 = heightAt(b.age);
  const ph0 = SPRITES.phase(a.age), ph1 = SPRITES.phase(b.age);
  openOv(`<p class="kicker">成長紀錄</p><h2 class="q">${a.age === b.age ? `${esc(S.name)}還是 ${b.age} 歲，下一站：${esc(b.title)}` : `${esc(S.name)}從 ${a.age} 歲長到 ${b.age} 歲`}</h2>
    <div class="grow"><canvas id="gcv" width="220" height="200"></canvas><div class="gnum"><span>${h0}</span><b>→</b><strong>${h1}</strong><small>cm</small></div></div>
    <p class="evolve" id="evo" hidden>長大了！從${SPRITES.PH_NAME[ph0]}變成${SPRITES.PH_NAME[ph1]}</p>
    ${statsHTML()}<button class="btn go">繼續</button>`, 'intro');
  FX.wipe(false);
  growAnim($('#gcv', card), a.age, b.age).then(ch => { const e = $('#evo', card); if (ch && e) { e.hidden = false; const r = $('#gcv', card).getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 30, colors: ['#fff3a0', '#ffd27a', '#ffffff', '#7fe0b8'], speed: 300, up: 60 }); } });
  await waitClick('.go');
  await FX.wipe(true); closeOv();
  busy = false;
  enterStage();
  FX.wipe(false);
}
function enterStage() {
  const st = stage();
  const p = S.pos || st.start;
  Object.assign(player, { x: p[0], y: p[1], fx: p[0], fy: p[1], dir: 'up', path: [], onArrive: null });
  hud(); resize();
  if (!S.pos) stageIntro();
}

function drawPortrait(c, age) {
  drawPersonOn(c.getContext('2d'), c.width / 2, c.height - 12, playerLook(), age, S.g);
}
function drawPersonOn(cx2, x, y, look, age, gen, keep, u = 7) {
  cx2.imageSmoothingEnabled = false;
  if (!keep) cx2.clearRect(0, 0, cx2.canvas.width, cx2.canvas.height);
  SPRITES.draw(cx2, x, y, u, look, age, gen, 'down', 0);
}
async function growAnim(c, a0, a1) {
  const p0 = SPRITES.phase(a0), p1 = SPRITES.phase(a1);
  drawPortrait(c, a0);
  if (p0 === p1 || matchMedia('(prefers-reduced-motion: reduce)').matches) { drawPortrait(c, a1); return false; }
  await sleep(600);
  for (let i = 0; i < 7; i++) { drawPortrait(c, i % 2 ? a0 : a1); await sleep(110 + i * 25); }
  drawPortrait(c, a1);
  return true;
}

function statsHTML() {
  return `<div class="stats">${Object.keys(STATN).map(k => `<div class="stat"><span>${STATN[k]}</span><div class="bar"><i style="width:${S.stats[k] * 10}%"></i></div><b>${S.stats[k]}</b></div>`).join('')}</div>`;
}

/* ---------- 面板 ---------- */
/* 分頁視窗：tabs = [[名稱, () => html, after?]] */
/* ---------- 配件：升級時選樣式、衣櫃隨時換 ---------- */
function lookWith(k, v) {
  const lk = playerLook(), acc = lk.acc.filter(a => a.k !== k && !(ACC[k].hat && ACC[a.k].hat));
  return { ...lk, acc: [...acc, { k, v }] };
}
function drawLook(c, lk, u) { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height); SPRITES.draw(x, c.width / 2, c.height - 8, u, lk, stage().age, S.g, 'down', 0, true, 'happy'); }
async function pickPending() {
  await showLevelUps();
  wearInit();
  while (S.pendAcc.length) { await pickAcc(S.pendAcc[0]); S.pendAcc.shift(); save(); }
}
async function pickAcc(k) {
  const a = ACC[k];
  openOv(`<p class="kicker">升級獎勵</p><h2 class="q">獲得新配件：${esc(a.n)}！選一個你喜歡的樣式</h2>
    <div class="apick">${a.vs.map((n, i) => `<button class="acard" data-v="${i}"><canvas width="120" height="150"></canvas><b>${esc(n)}</b></button>`).join('')}</div>
    <p class="muted">之後可以在「能力」→「衣櫃」隨時更換，也可以拿下來。</p>`, 'intro');
  card.querySelectorAll('.acard').forEach(b => drawLook($('canvas', b), lookWith(k, +b.dataset.v), stage().age < 5 ? 7.5 : 5));
  const v = await new Promise(r => card.querySelectorAll('.acard').forEach(b => b.addEventListener('click', () => r(+b.dataset.v), { once: true })));
  S.wear[k] = { v, on: true }; if (a.hat) S.hat = k;
  const b = card.querySelector(`.acard[data-v="${v}"]`).getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + b.height / 2, { n: 20 });
  await sleep(450); closeOv();
}
function wardTab() {
  const paint = () => {
    wearInit();
    const lv = level(), body = $('.tabbody', card); let hide = 0;
    body.innerHTML = `<div class="ward"><canvas id="wcv" width="180" height="210"></canvas><div class="wlist">${Object.keys(ACC).map(k => {
      const a = ACC[k], r = RANKS.find(x => x.acc === k);
      if (a.hidden) {
        const own = S.hid || [];
        if (!own.length) { hide++; return ''; }
        const w = S.wear[k] || { v: own[0], on: false };
        return `<div class="wrow"><b>${esc(a.n)}</b>${own.map(i => `<button class="pill wv${w.on && w.v === i ? ' on' : ''}" data-k="${k}" data-v="${i}">${esc(a.vs[i])}</button>`).join('')}<button class="pill woff${w.on ? '' : ' on'}" data-k="${k}">不戴</button></div>`;
      }
      if (r.lv > lv) { hide++; return ''; }
      const w = S.wear[k], on = a.hat ? S.hat === k : w.on;
      return `<div class="wrow"><b>${esc(a.n)}</b>${a.vs.map((n, i) => `<button class="pill wv${on && w.v === i ? ' on' : ''}" data-k="${k}" data-v="${i}">${esc(n)}</button>`).join('')}<button class="pill woff${on ? '' : ' on'}" data-k="${k}">不戴</button></div>`;
    }).join('')}${hide ? `<div class="wrow locked myst"><b>？？？</b><span>還有 ${hide} 樣配件藏起來了，繼續冒險就有機會拿到！</span></div>` : ''}</div></div><p class="muted">帽子類的配件一次只能戴一頂。</p>`;
    drawLook($('#wcv', card), playerLook(), stage().age < 5 ? 10 : 7);
    body.querySelectorAll('.wv').forEach(b => b.onclick = () => { const k = b.dataset.k; S.wear[k] = { v: +b.dataset.v, on: true }; if (ACC[k].hat) S.hat = k; save(); paint(); });
    body.querySelectorAll('.woff').forEach(b => b.onclick = () => { const k = b.dataset.k; if (ACC[k].hat) { if (S.hat === k) S.hat = ''; } else S.wear[k].on = false; save(); paint(); });
  };
  return ['衣櫃', () => '', paint];
}
function tabbed(kicker, tabs, cls = '', start = 0) {
  let cur = start;
  const paint = () => {
    openOv(`<p class="kicker">${esc(kicker)}</p><div class="tabs" role="tablist">${tabs.map((t, i) => `<button role="tab" aria-selected="${i === cur}" data-i="${i}">${esc(t[0])}</button>`).join('')}</div>
      <div class="tabbody">${tabs[cur][1]()}</div><button class="btn go">關閉</button>`, cls);
    card.querySelectorAll('[role=tab]').forEach(b => b.onclick = () => { cur = +b.dataset.i; paint(); });
    if (tabs[cur][2]) tabs[cur][2]();
    $('.go', card).onclick = closeOv;
  };
  paint();
}
function dexPages(onlyOwned) {
  const ids = Object.keys(D.CARDS).filter(id => !onlyOwned || S.cards.includes(id));
  const per = 6, pages = Math.max(1, Math.ceil(ids.length / per));
  return Array.from({ length: pages }, (_, pg) => [`第 ${pg + 1} 頁`, () => `<div class="dexgrid">${ids.slice(pg * per, pg * per + per).map(id => S.cards.includes(id) ? cardHTML(id) : `<article class="dex locked"><h3>？？？</h3><p>繼續冒險來解鎖。</p></article>`).join('')}</div>`]);
}
function glandMapTab() {
  return ['人體腺體圖', () => `<div class="gpz">${bodySVG(S.glands || [], ['head', 'neck', 'inset', 'adrenal', 'pancreas', 'gonad'])}<div class="gside"><p>已放好 <b>${(S.glands || []).length}</b>／6 個內分泌腺。</p><p class="muted">每認識一個腺體，就會在冒險中把它放到人體上。</p></div></div>`];
}
$('#b-stats').addEventListener('click', () => {
  if (busy) return;
  const st = stage();
  tabbed(`${S.name}・${st.age} 歲・${heightAt(st.age)} cm`, [
    ['能力值', () => `<div class="grow"><canvas id="gcv" width="220" height="200"></canvas><div class="gnum"><span>Lv</span><strong>${level()}</strong><small>${S.xp} XP</small></div></div><p class="rank-line">稱號：<b>${esc(rankOf(level()).t)}</b>　再拿 ${level() * 60 - S.xp} XP 就升到 Lv ${level() + 1}</p>${statsHTML()}<p class="muted">能力值由生活選擇決定；答題得到經驗值，提升等級。</p>`, () => drawPortrait($('#gcv', card), st.age)],
    wardTab(),
    ['身體能力', () => `<div class="learn">${S.skills.map(id => `<div class="skill ${D.SKILLS[id].sys}"><span>${esc(skillName(id))}</span><small>${esc(glandName(id))}</small></div>`).join('') || '<p class="muted">還沒有解鎖任何能力。</p>'}</div>`],
  ]);
});
$('#b-wb').addEventListener('click', openWrongBook);
$('#b-book').addEventListener('click', () => {
  if (busy) return;
  tabbed(`身體圖鑑 ${S.cards.length}／${Object.keys(D.CARDS).length}`, [...dexPages(false), glandMapTab()], 'wide');
});
$('#b-menu').addEventListener('click', () => {
  if (busy) return;
  openOv(`<p class="kicker">選單</p><h2 class="q">${CLOUD && CLOUD.who() ? '進度會自動存到雲端，換平板登入後可以接著玩。' : '進度會自動存在這台裝置上。'}</h2>
    <div class="opts"><button class="opt" id="m-close"><span>回到遊戲</span></button><button class="opt" id="m-help"><span>遊戲說明</span></button><button class="opt" id="m-reset"><span>重新開始（刪除目前進度）</span></button></div>`);
  $('#m-close', card).onclick = closeOv;
  $('#m-help', card).onclick = () => { closeOv(); showHelp(); };
  $('#m-reset', card).onclick = () => {
    $('#m-reset', card).outerHTML = '<button class="opt wrong" id="m-yes"><span>確定刪除，從頭開始</span></button>';
    $('#m-yes', card).onclick = wipe;
  };
});

/* ---------- 結局 ---------- */
function finish() {
  S.finished = true; save();
  const tags = Object.keys(D.TAGS);
  const tot = tags.reduce((a, t) => a + (S.rec[t] ? S.rec[t][1] : 0), 0), ok = tags.reduce((a, t) => a + (S.rec[t] ? S.rec[t][0] : 0), 0);
  const pct = tot ? Math.round(ok / tot * 100) : 0;
  const best = Object.keys(STATN).reduce((a, k) => S.stats[k] > S.stats[a] ? k : a, 'fit');
  const ty = D.TYPES[best];
  const weak = tags.filter(t => S.rec[t] && S.rec[t][0] / S.rec[t][1] < .7);
  show('report');
  setTimeout(() => FX.confetti(90), 300);
  const pages = [
    () => `<header class="rep-h"><canvas id="rcv" width="220" height="220"></canvas>
      <div><p class="kicker">人生成績單</p><h1>${esc(S.name)}的轉大人任務</h1>
      <p class="type">${esc(ty.n)}・<span class="rank-t">${esc(rankOf(level()).t)}</span></p><p>${esc(ty.d)}</p>
      <div class="facts"><span><b>${adultH()}</b> cm</span><span><b>Lv ${level()}</b> ${S.xp} XP</span><span><b>${pct}%</b> 首次答對率</span>${S.ruler ? `<span><b>${S.ruler.avgT.toFixed(2)}</b> 秒 接尺反應</span>` : ''}</div></div></header>`,
    () => `<h2>觀念掌握度</h2><div class="tagbars">${tags.filter(t => S.rec[t]).map(t => { const r = S.rec[t], p = Math.round(r[0] / r[1] * 100); return `<div class="stat"><span>${esc(D.TAGS[t])}</span><div class="bar ${p < 70 ? 'low' : ''}"><i style="width:${p}%"></i></div><b>${p}%</b></div>`; }).join('')}</div>
      <p class="tip">${weak.length ? `建議再複習：${weak.map(t => D.TAGS[t]).join('、')}。` : '每個觀念都掌握得很好，可以挑戰神經遊樂園和診療室了！'}</p>`,
    () => `<h2>能力值</h2>${statsHTML()}<p class="muted">能力值來自你一路上的生活選擇。</p>`,
  ];
  let pg = 0;
  const paint = () => {
    $('#report').innerHTML = `<div class="rep"><div class="rep-body">${pages[pg]()}</div>
      <div class="rep-nav"><button class="btn ghost" id="r-prev" ${pg ? '' : 'disabled'}>上一頁</button><div class="dots">${pages.map((_, i) => `<i class="${i === pg ? 'c' : 'd'}"></i>`).join('')}</div>${pg < pages.length - 1 ? '<button class="btn" id="r-next">下一頁</button>' : '<button class="btn" id="r-book">身體圖鑑</button>'}</div>
      ${pg === pages.length - 1 ? '<div class="row"><button class="btn ghost" id="r-new">用新角色再玩一次</button></div>' : ''}</div>`;
    if (pg === 0) drawPersonOn($('#rcv').getContext('2d'), 110, 206, playerLook(), 20, S.g, false, 8);
    $('#r-prev').onclick = () => { pg--; paint(); };
    if ($('#r-next')) $('#r-next').onclick = () => { pg++; paint(); };
    if ($('#r-book')) $('#r-book').onclick = () => tabbed('身體圖鑑', [...dexPages(true), glandMapTab()], 'wide');
    if ($('#r-new')) $('#r-new').onclick = wipe;
  };
  paint();
}

/* ---------- 角色建立 ---------- */
const SKINS = ['#f6d3b3', '#eab88f', '#c98e63', '#8d5a3b'];
const HAIRS = ['#2b2b2b', '#5a3a26', '#a0522d', '#d9b45a'];
const SHIRTS = ['#ff6b4a', '#3b7ddd', '#2fae7f', '#e0912f', '#9b6bd1'];
const create = { g: null, style: 0, skin: SKINS[0], hairC: HAIRS[0], shirt: SHIRTS[0] };
function swatches(id, arr, key) {
  $(id).innerHTML = arr.map((c, i) => `<button class="sw${create[key] === c ? ' on' : ''}" style="background:${c}" data-c="${c}" aria-label="顏色 ${i + 1}"></button>`).join('');
  $(id).onclick = e => { const b = e.target.closest('.sw'); if (!b) return; create[key] = b.dataset.c; swatches(id, arr, key); preview(); };
}
function preview() {
  const c = $('#pv'), cx = c.getContext('2d'); cx.imageSmoothingEnabled = false;
  const lk = { skin: create.skin, hair: create.hairC, style: create.style, shirt: create.shirt, pants: '#3d4f7a' }, gen = create.g || 'm';
  cx.clearRect(0, 0, c.width, c.height);
  // 上面放大目前選的造型，下面用小圖顯示會長成什麼樣子
  drawPersonOn(cx, c.width / 2, 214, lk, 13, gen, true, 9);
  cx.fillStyle = 'rgba(42,34,56,.15)'; cx.fillRect(10, 228, c.width - 20, 2);
  [0, 2, 9, 13, 20].forEach((a, i) => drawPersonOn(cx, 30 + i * 40, c.height - 8, lk, a, gen, true, 2.4));
  $('#c-go').disabled = !(create.g && $('#c-name').value.trim());
}
function setupCreate() {
  swatches('#c-skin', SKINS, 'skin'); swatches('#c-hair', HAIRS, 'hairC'); swatches('#c-shirt', SHIRTS, 'shirt');
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { create.g = b.dataset.g; document.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); preview(); });
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { create.style = +b.dataset.st; document.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', x === b)); preview(); });
  $('#c-name').addEventListener('input', preview);
  $('#create-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#c-name').value.trim().slice(0, 8);
    if (!name || !create.g) return;
    S = newState(name, create.g, { skin: create.skin, hairC: create.hairC, style: create.style, shirt: create.shirt });
    save(); startGame();
  });
  preview();
}

function startGame() {
  show('game');
  requestAnimationFrame(() => { resize(); enterStage(); });
}
window.addEventListener('resize', resize);

/* ---------- 開始 ---------- */
let saved = load();
function showContinue() {
  $('#t-continue').hidden = !saved;
  if (saved) $('#t-continue').textContent = `繼續：${saved.name}（第 ${saved.stage + 1} 站）`;
}
showContinue();
if (CLOUD) {
  CLOUD.start({ title: '登入轉大人任務', local: saved }).then(r => {
    if (r.who) {
      saved = r.data ? migrate(r.data) : null;
      try { saved ? localStorage.setItem(KEY, JSON.stringify(saved)) : localStorage.removeItem(KEY); } catch (e) {}
    }
    showContinue();
    const bd = CLOUD.badge([KEY]); bd.style.cssText += ';margin-top:14px;justify-content:center';
    $('.t-btns').after(bd);
  }).catch(() => {});
}
$('#t-new').onclick = () => { show('create'); setupCreate(); };
$('#t-continue').onclick = () => { S = saved; if (S.finished) { finish(); return; } startGame(); };
{
  const tc = $('#title-art'), tx = tc.getContext('2d'); tx.imageSmoothingEnabled = false;
  const ages = [0, 2, 9, 13, 20], cols = ['#ff6b4a', '#e0912f', '#2fae7f', '#3b7ddd', '#9b6bd1'];
  tx.fillStyle = 'rgba(255,248,236,.12)'; tx.fillRect(0, 196, 640, 6);
  ages.forEach((a, i) => drawPersonOn(tx, 80 + i * 120, 198, { skin: '#f2c9a0', hair: '#2b2b2b', style: i % 2 ? 1 : 0, shirt: cols[i], pants: '#3d4f7a' }, a, i % 2 ? 'f' : 'm', true, 7));
}
requestAnimationFrame(draw);

// 老師測試用：在標題連點 5 下，可以直接選關（另存測試進度，不影響正式存檔）
{
  let taps = [], h1 = $('#title h1');
  h1.addEventListener('click', () => {
    const now = Date.now(); taps = taps.filter(x => now - x < 3000).concat(now);
    if (taps.length < 5) return; taps = [];
    openOv(`<p class="kicker">老師測試用</p><h2 class="q">直接選關</h2><p class="muted">會用測試角色開始，進度另外存，不影響正式存檔與雲端紀錄。</p>
      <div class="jgrid">${D.STAGES.map((st, i) => `<button class="pill" data-i="${i}">第 ${i + 1} 站・${esc(st.title)}</button>`).join('')}</div>
      <p class="muted">性別：<button class="pill on" data-jg="f">女</button> <button class="pill" data-jg="m">男</button>　<button class="btn ghost" id="jclose">取消</button></p>`, 'mini');
    let g = 'f';
    card.querySelectorAll('[data-jg]').forEach(b => b.onclick = () => { g = b.dataset.jg; card.querySelectorAll('[data-jg]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#jclose', card).onclick = closeOv;
    card.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      KEY = 'growth-rpg-test';
      S = newState('測試', g, { skin: '#f6d3b3', hairC: '#2b2b2b', style: g === 'f' ? 1 : 0, shirt: '#e78aa8' });
      S.test = true; S.stage = +b.dataset.i; S.skills = Object.keys(D.SKILLS); S.hseen = [];
      closeOv(); startGame();
    });
  });
}

window.__game = { hud: () => hud(), drv: () => window.__drv, foods: () => foodSpots(), chances: () => chanceSpots(), chance: () => triggerChance(chanceSpots()[0] || { k: 'x' }), wb: () => openWrongBook(), eat: () => eatFood(foodLeft()[0]), order: s => orderCards(s), chart: id => chartSVG(D.CHARTS[id]), mini: (k, s) => ({ homeo: miniHomeo, dash: miniDash, thermo: miniThermo, adjust: miniAdjust, nsys: miniNsys, classify: miniClassify, urinary: miniUrinary, bio: miniBio, defense: miniDefense, breath: miniBreath, drive: miniDrive, table: miniTable, water: miniWater, swim: miniSwim, sugar: miniSugar, gland: miniGland, predict: miniPredict, gh: miniGH, after: miniAfter, sort: miniSort })[k](s || {}), get S() { return S; }, talk: id => talk(stage().npcs.find(n => n.id === id)), goTo, nextStage };
}
