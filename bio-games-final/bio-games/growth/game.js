/* 成長人生：遊戲引擎 */
{
const D = window.GAME_DATA;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const KEY = 'growth-rpg-v1';
const W = 14, H = 10;
const SOLID = new Set(['#', 'T', 'B', 'S', 'D', 'K', 'W', '~']);
const STATN = { fit: '體能', react: '反應力', focus: '專注力', sugar: '血糖穩定', calm: '抗壓力' };

let S = null;           // 存檔狀態
let busy = false;       // 事件進行中
let player = { x: 0, y: 0, fx: 0, fy: 0, dir: 'down', path: [], step: 0, onArrive: null };
let tick = 0;

/* ---------- 存檔 ---------- */
const CLOUD = window.BioCloud || null;
if (CLOUD) CLOUD.init('growth');
function save() { if (CLOUD) CLOUD.save(S); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 無法存檔時照常遊戲 */ } }
// 刪除進度重來：雲端也標記為空白，避免換平板又讀回舊進度
function wipe() {
  try { localStorage.removeItem(KEY); } catch (e) {}
  if (CLOUD && CLOUD.who()) { CLOUD.save({ v: 0 }); CLOUD.flush().then(() => location.reload(), () => location.reload()); } else location.reload();
}
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 2 ? s : null; } catch (e) { return null; } }

function newState(name, g, look) {
  return {
    v: 2, name, g, look, fam: Math.round(Math.random() * 8 - 4),
    stats: { h: 0, fit: 5, react: 5, focus: 5, sugar: 5, calm: 5 },
    xp: 0, stage: 0, done: {}, cards: [], skills: [], rec: {}, ruler: null, life: [], pos: null, finished: false,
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
const level = () => Math.floor(S.xp / 60) + 1;
const clampStat = v => Math.max(0, Math.min(10, v));

function record(tag, ok) {
  const r = S.rec[tag] || (S.rec[tag] = [0, 0]);
  r[1]++; if (ok) r[0]++;
  S.xp += ok ? 10 : 3;
  hud();
}

/* ---------- 畫面切換 ---------- */
function show(id) { for (const el of document.querySelectorAll('.screen')) el.hidden = el.id !== id; }

/* ---------- 像素繪圖 ---------- */
const THEMES = {
  home:   { fl: '#f3d9b1', fl2: '#eccfa3', wall: '#a8706a', wt: '#c98d84', rug: '#9fc6c0', rug2: '#8ab8b1', wood: '#a4693d' },
  home2:  { fl: '#e9d3b8', fl2: '#e0c7a9', wall: '#6f7fa8', wt: '#8d9cc4', rug: '#e3a5a5', rug2: '#d99393', wood: '#8c5a35' },
  park:   { gr: '#8fcf6f', gr2: '#84c564', tree: '#3f8a4a', tree2: '#2f6f3a', water: '#5fb3d9', wood: '#a4693d', flower: '#ff8fa3' },
  school: { fl: '#e8d6a8', fl2: '#dfcb98', wall: '#7c9a6b', wt: '#9ab886', board: '#2f5d47', wood: '#b07a45' },
  field:  { gr: '#7cc46a', gr2: '#71b85f', tree: '#3f8a4a', tree2: '#2f6f3a', track: '#d9694a', track2: '#cc5e40', fl: '#d8cfb8', fl2: '#cfc5ab', wood: '#a4693d' },
  pool:   { fl: '#dfeef2', fl2: '#d2e6eb', wall: '#4f8fa8', wt: '#6fb0c8', water: '#3fa6d6', wood: '#7aa0b0' },
  exam:   { fl: '#e5dccb', fl2: '#dcd2bf', wall: '#6d6a8a', wt: '#8a87a8', board: '#2f4d5d', wood: '#9a7a55' },
  market: { fl: '#5c5470', fl2: '#544c67', wall: '#3a3350', wt: '#4b4366', wood: '#d9874a', lamp: '#ffd27a' },
  drive:  { gr: '#8fcf6f', gr2: '#84c564', tree: '#3f8a4a', tree2: '#2f6f3a', fl: '#77808c', fl2: '#6d7682', track: '#f0f0f0', track2: '#e4e4e4', wood: '#a4693d' },
  hall:   { fl: '#efe6d6', fl2: '#e6dcc9', wall: '#7a5a8a', wt: '#9a7aa8', rug: '#c25b5b', rug2: '#b44f4f', wood: '#8a6a4a' },
};

const cv = $('#map'), ctx = cv.getContext('2d');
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
    case '#': R(X, Y, ts, ts, th.wall); R(X, Y, ts, 5 * p, th.wt); R(X, Y + ts - p, ts, p, 'rgba(0,0,0,.25)'); break;
    case 'T': grass(); R(X + 6 * p, Y + 11 * p, 4 * p, 5 * p, '#7a4a2a'); R(X + 2 * p, Y + p, 12 * p, 11 * p, th.tree); R(X + 4 * p, Y + 2 * p, 5 * p, 4 * p, th.tree2 === th.tree ? th.tree : '#5aa35e'); R(X + 2 * p, Y + 10 * p, 12 * p, 2 * p, th.tree2); break;
    case '~': R(X, Y, ts, ts, th.water); R(X + ((tick >> 4) + x) % 3 * 4 * p, Y + 5 * p, 4 * p, p, 'rgba(255,255,255,.5)'); R(X + ((tick >> 4) + y) % 3 * 3 * p + 2 * p, Y + 11 * p, 3 * p, p, 'rgba(255,255,255,.35)'); break;
    case 'B': floor(); R(X + p, Y + p, 14 * p, 14 * p, '#ffffff'); R(X + p, Y + p, 14 * p, 4 * p, '#f2a6b5'); R(X + p, Y + 15 * p, 14 * p, p, 'rgba(0,0,0,.2)'); break;
    case 'S': floor(); R(X + p, Y, 14 * p, 15 * p, th.wood); R(X + 2 * p, Y + 3 * p, 12 * p, p, 'rgba(0,0,0,.25)'); R(X + 2 * p, Y + 8 * p, 12 * p, p, 'rgba(0,0,0,.25)'); R(X + 3 * p, Y + p, 2 * p, 2 * p, '#e6c35a'); R(X + 8 * p, Y + 5 * p, 3 * p, 3 * p, '#6fa8dc'); break;
    case 'D': floor(); R(X + 2 * p, Y + 3 * p, 12 * p, 8 * p, th.wood); R(X + 2 * p, Y + 3 * p, 12 * p, 2 * p, 'rgba(255,255,255,.25)'); R(X + 3 * p, Y + 11 * p, p, 4 * p, th.wood); R(X + 12 * p, Y + 11 * p, p, 4 * p, th.wood); break;
    case 'K': floor(); R(X, Y + 2 * p, ts, 12 * p, th.wood); R(X, Y + 2 * p, ts, 2 * p, 'rgba(255,255,255,.3)'); R(X, Y + 13 * p, ts, p, 'rgba(0,0,0,.25)'); if (th.lamp) R(X + 4 * p, Y, 8 * p, 2 * p, th.lamp); break;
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
function drawPerson(cx, by, look, age, gen, dir, walk) {
  SPRITES.draw(ctx, cx, by, ts / 16, look, age, gen, dir, walk ? Math.floor(tick / 8) % 2 : 0);
}
function drawCrib(x, y, front) {
  const X = x * ts, Y = y * ts, p = ts / 16, wood = '#e8c48a', dk = '#a4693d';
  if (!front) { R(X - p, Y - 2 * p, 18 * p, 2 * p, dk); for (let i = 0; i < 6; i++) R(X + (i * 3) * p, Y, p, 9 * p, wood); R(X - p, Y + 8 * p, 18 * p, 7 * p, '#ffffff'); R(X - p, Y + 8 * p, 18 * p, 2 * p, '#f2a6b5'); }
  else { R(X - p, Y + 10 * p, 18 * p, 2 * p, dk); for (let i = 0; i < 6; i++) R(X + (i * 3) * p, Y + 12 * p, p, 4 * p, wood); R(X - p, Y + 15 * p, 18 * p, p, dk); }
}
function playerLook() {
  const l = S.look;
  return { skin: l.skin, hair: l.hairC, style: l.style, shirt: l.shirt, pants: '#3d4f7a' };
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

function draw() {
  tick++;
  if ($('#game').hidden) return requestAnimationFrame(draw);
  const st = stage(), th = THEMES[st.theme], open = exitOpen();
  ctx.clearRect(0, 0, cv.width, cv.height);
  st.map.forEach((row, y) => [...row].forEach((ch, x) => drawTile(ch, x, y, th, open)));
  // 人物依 y 排序
  const ents = st.npcs.filter(npcVisible).map(n => ({ y: n.y, f: () => {
    if (n.kind === 'obj') drawObj(n, n.x, n.y);
    else if (n.kind === 'boss') drawBoss(n.x, n.y);
    else { const lk = { ...LOOKS[n.kind] }; const kid = n.kind === 'kid'; if (kid) { lk.shirt = KID_SHIRTS[(n.x + n.y) % 4]; lk.style = (n.x + n.y) % 2 ? 1 : 0; } drawPerson(n.x * ts + ts / 2, n.y * ts + ts, lk, kid ? st.age : 35, kid ? ((n.x + n.y) % 2 ? 'f' : 'm') : NPC_G[n.kind], 'down', false); }
    if (npcPending(n)) {
      const tall = n.kind !== 'obj' && n.kind !== 'boss' && !(n.kind === 'kid' && stage().age < 12);
      const bx = n.x * ts + ts / 2, by = n.y * ts - ts * (tall ? .66 : .32) + Math.sin(tick / 8) * 2;
      R(bx - ts * .14, by - ts * .2, ts * .28, ts * .34, n.life ? '#3b7ddd' : '#ff6b4a');
      ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(ts * .26)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(n.life ? '?' : '!', bx, by - ts * .03);
    }
  } }));
  ents.push({ y: player.fy, f: () => {
    if (st.noWalk) { drawCrib(player.x, player.y, false); drawPerson(player.fx * ts + ts / 2, player.fy * ts + ts * .78, playerLook(), st.age, S.g, 'down', false); drawCrib(player.x, player.y, true); }
    else drawPerson(player.fx * ts + ts / 2, player.fy * ts + ts, playerLook(), st.age, S.g, player.dir, player.path.length > 0);
  } });
  ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
  moveStep();
  requestAnimationFrame(draw);
}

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
  if (!player.path.length) return;
  const [tx, ty] = player.path[0], sp = 0.14;
  const dx = tx - player.fx, dy = ty - player.fy;
  if (Math.abs(dx) + Math.abs(dy) <= sp) {
    player.fx = player.x = tx; player.fy = player.y = ty; player.path.shift();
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
  if (p) { player.path = p; player.onArrive = null; }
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
  $('#hud-xp').style.width = (S.xp % 60) / 60 * 100 + '%';
  $('#hud-stage').textContent = `第${S.stage + 1}站　${st.title}・${st.age}歲`;
  $('#hud-h').textContent = heightAt(st.age) + ' cm';
  bsHud();
}
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2600); }

/* ---------- 對話框 ---------- */
const dlg = $('#dlg');
function say(who, text) {
  return new Promise(res => {
    dlg.hidden = false;
    $('#dlg-who').textContent = who; $('#dlg-who').hidden = !who;
    const full = fill(text), body = $('#dlg-text');
    let i = 0, done = false;
    body.textContent = '';
    const iv = setInterval(() => { i += 2; body.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(iv); done = true; } }, 22);
    const next = e => {
      e.preventDefault();
      if (!done) { clearInterval(iv); body.textContent = full; done = true; return; }
      dlg.removeEventListener('pointerup', next); document.removeEventListener('keydown', key);
      dlg.hidden = true; res();
    };
    const key = e => { if (e.key === 'Enter' || e.key === ' ') next(e); };
    dlg.addEventListener('pointerup', next); document.addEventListener('keydown', key);
  });
}

/* ---------- 視窗 ---------- */
const ov = $('#ov'), card = $('#ov-card');
function openOv(html, cls = '') { card.className = 'win ' + cls; card.innerHTML = html; ov.hidden = false; card.scrollTop = 0; }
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
    if (!c.noTicks) s += `<text x="${L - 8}" y="${y + 5}" text-anchor="end" class="ct">${Math.round(v)}</text>`;
  }
  if (!c.noTicks) xs.forEach(x => { if (Number.isInteger(x)) s += `<text x="${X(x)}" y="${VH - B + 20}" text-anchor="middle" class="ct">${x}</text>`; });
  s += `<line x1="${L}" x2="${VW - Rm}" y1="${VH - B}" y2="${VH - B}" stroke="#2a2238" stroke-width="2"/><line x1="${L}" x2="${L}" y1="${T}" y2="${VH - B}" stroke="#2a2238" stroke-width="2"/>`;
  s += `<text x="${(L + VW - Rm) / 2}" y="${VH - 6}" text-anchor="middle" class="ct">${esc(c.xl)}</text>`;
  s += `<text transform="translate(16 ${(T + VH - B) / 2}) rotate(-90)" text-anchor="middle" class="ct">${esc(c.yl)}</text>`;
  (c.marks || []).forEach(m => { s += `<line x1="${X(m.x)}" x2="${X(m.x)}" y1="${T}" y2="${VH - B}" stroke="#2a2238" stroke-dasharray="4 4" opacity=".5"/><text x="${X(m.x) + 5}" y="${T + 14}" class="ct">${esc(m.l)}</text>`; });
  // 多條線：在左上角畫圖例，避免線尾標籤互相重疊
  if (c.series.length > 1 && !c.noTicks) c.series.forEach((se, k) => { const lx = L + 14 + k * 78; s += `<line x1="${lx}" x2="${lx + 26}" y1="${T + 16}" y2="${T + 16}" stroke="${se.c}" stroke-width="5"/><text x="${lx + 32}" y="${T + 23}" class="cl" fill="${se.c}">${esc(se.n)}</text>`; });
  c.series.forEach(se => {
    s += `<polyline fill="none" stroke="${se.c}" stroke-width="4" stroke-linejoin="round" points="${xs.map((x, i) => X(x) + ',' + Y(se.ys[i])).join(' ')}"/>`;
    if (c.series.length > 1 && c.noTicks) { const i = se.ys.length - 1; s += `<text x="${X(xs[i]) - 4}" y="${Y(se.ys[i]) - 10}" text-anchor="end" class="cl" fill="${se.c}">${esc(se.n)}</text>`; }
  });
  if (c.series.length > 1 && c.noTicks) c.series.forEach((se, k) => { const i = k ? 6 : 1; s += `<text x="${X(xs[i]) + 8}" y="${Y(se.ys[i]) - 8}" class="cl" fill="${se.c}">${esc(se.n)}</text>`; });
  (c.pts || []).forEach(pt => { const x = X(xs[pt.i]), y = Y(c.series[0].ys[pt.i]); s += `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#2a2238" stroke-width="2.5"/><text x="${x}" y="${y - 14}" text-anchor="middle" class="cl">${pt.l}</text>`; });
  return s + '</svg>';
}
function tableHTML(t) {
  return `<div class="scroll"><table class="data"><thead><tr>${t.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((v, i) => i ? `<td class="num">${v}</td>` : `<th>${esc(v)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- 選擇題 ---------- */
async function quiz(s) {
  const v = s[S.g] ? { ...s, ...s[S.g] } : s;
  const keep = v.chart || v.table;
  const order = v.opts.map((_, i) => i);
  if (!keep) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  openOv(`<p class="kicker">${esc(D.TAGS[v.tag])}</p><h2 class="q">${esc(fill(v.q))}</h2>
    ${v.chart ? `<div class="chart">${chartSVG(D.CHARTS[v.chart])}</div>` : ''}${v.table ? tableHTML(D.RULER_TABLE) : ''}
    <div class="opts">${order.map((i, k) => `<button class="opt" data-i="${i}"><b>${'ABCD'[k]}</b><span>${esc(fill(v.opts[i]))}</span></button>`).join('')}</div>
    <div class="fb" hidden></div>`);
  const pick = await new Promise(r => card.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => r(+b.dataset.i), { once: true })));
  const ok = pick === v.a;
  card.querySelectorAll('.opt').forEach(b => { b.disabled = true; const i = +b.dataset.i; if (i === v.a) b.classList.add('right'); else if (i === pick) b.classList.add('wrong'); });
  const fb = $('.fb', card); fb.hidden = false; fb.className = 'fb pop ' + (ok ? 'ok' : 'no');
  fb.innerHTML = `<strong>${ok ? '答對了！+10 XP' : '答錯了，正確答案是：' + esc(fill(v.opts[v.a]))}</strong><p>${esc(fill(v.why))}</p><button class="btn go">繼續</button>`;
  record(v.tag, ok);
  $('.go', card).focus();
  await waitClick('.go'); closeOv();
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
          <div class="foe-wrap">${foeHTML(s)}<div class="foe-name">${esc(s.foe)}</div>
            <div class="hp"><i style="width:${hp / total * 100}%"></i></div></div>
          <div class="bq"><span class="kicker">第 ${ri + 1}／${total} 回合・${esc(D.TAGS[r.tag])}</span><p>${esc(fill(r.q))}</p>
            ${need > 1 ? `<div class="slots">${Array.from({ length: need }, (_, k) => `<span class="slot" data-k="${k}">${r.seq ? (k ? '再' : '先') : '招式 ' + (k + 1)}</span>`).join('')}</div>` : ''}</div>
        </div>
        <div class="skills"><div class="sg"><h3 class="neuro-t">神經系統</h3><div class="sgrid">${grp('neuro')}</div></div>
          ${sk.some(id => D.SKILLS[id].sys === 'endo') ? `<div class="sg"><h3 class="endo-t">內分泌系統</h3><div class="sgrid">${grp('endo')}</div></div>` : ''}</div>
        <div class="fb" hidden></div><div class="row"><button class="btn ghost undo" hidden>重選</button><button class="btn go" hidden>出招！</button></div>`, 'battle');
      const slots = card.querySelectorAll('.slot');
      const go = $('.go', card), undo = $('.undo', card);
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
        record(r.tag, first);
        $('.hp i', card).style.width = hp / total * 100 + '%';
        $('.foe', card).classList.add('hit');
        fb.className = 'fb pop ok';
        fb.innerHTML = `<strong>${first ? '命中！+10 XP' : '命中！+3 XP'}</strong><p>${esc(fill(r.why))}</p><button class="btn go2">${hp ? '下一回合' : '勝利！'}</button>`;
        await waitClick('.go2');
        break;
      } else {
        first = false;
        const wrongId = sel.find(id => !r.a.includes(id));
        const m = (wrongId && r.miss[wrongId]) || r.miss.default ||
          (r.seq && r.a.every(id => sel.includes(id)) ? '招式對了，但順序錯了。' : '這招沒有效，再想想看。');
        card.classList.add('shake');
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
    <p class="muted">這些能力會加進挑戰時的招式列。藍色是神經系統，橘色是內分泌系統，要選出這個情境真正在作用的那一個。</p>
    <button class="btn go">好！</button>`);
  await waitClick('.go'); closeOv();
}
function cardHTML(id, big) {
  const c = D.CARDS[id];
  const text = c.text;
  return `<article class="dex ${c.sys}${big ? ' big' : ''}"><span class="dex-sys">${c.sys === 'neuro' ? '神經系統' : c.sys === 'endo' ? '內分泌系統' : '比較'}</span><h3>${esc(c.n)}</h3><p>${esc(text)}</p></article>`;
}
async function getCard(id) {
  if (S.cards.includes(id)) return;
  S.cards.push(id);
  openOv(`<p class="kicker">身體圖鑑 +1</p>${cardHTML(id, true)}<button class="btn go">收進圖鑑</button>`);
  await waitClick('.go'); closeOv();
}

/* ---------- 小遊戲：冷熱水 ---------- */
async function miniWater() {
  const bowls = [['A', '熱水', '35～40℃', 'hot'], ['B', '室溫水', '20～25℃', 'room'], ['C', '冰水', '10～15℃', 'cold']];
  openOv(`<p class="kicker">實驗 4‧1-2 人體的感覺作用</p><h2 class="q" id="w-ins">把<b>右手</b>放進 A 盆（熱水）</h2>
    <div class="bowls">${bowls.map(b => `<button class="bowl ${b[3]}" data-b="${b[0]}"><span class="water"></span><b>${b[0]} 盆</b><small>${b[1]}・${b[2]}</small><em class="hands"></em></button>`).join('')}</div>
    <p class="muted" id="w-note">水溫勿過高或過低，以免燙傷或凍傷。</p><button class="btn go" hidden>繼續</button>`, 'mini');
  const ins = $('#w-ins', card);
  const tapB = want => new Promise(res => {
    const h = e => { const b = e.target.closest('.bowl'); if (!b) return; if (b.dataset.b !== want) { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 400); return; } card.removeEventListener('click', h); res(b); };
    card.addEventListener('click', h);
  });
  (await tapB('A')).querySelector('.hands').textContent = '右手';
  ins.innerHTML = '把<b>左手</b>放進 C 盆（冰水）';
  (await tapB('C')).querySelector('.hands').textContent = '左手';
  ins.innerHTML = '泡著等一下……（真正的實驗要等 3 分鐘）';
  for (let i = 3; i > 0; i--) { $('#w-note', card).textContent = `倒數 ${i}`; await sleep(800); }
  ins.innerHTML = '現在把<b>兩手</b>一起放進 B 盆（室溫水）';
  $('#w-note', card).textContent = '';
  const b = await tapB('B');
  card.querySelectorAll('.hands').forEach(h => h.textContent = '');
  b.querySelector('.hands').textContent = '右手＋左手';
  ins.innerHTML = '兩手都放進 B 盆了。B 盆的溫度計顯示 23℃。';
  $('#w-note', card).textContent = '猜猜看，左右手的感覺一樣嗎？';
  $('.go', card).hidden = false;
  await waitClick('.go'); closeOv();
}

/* ---------- 小遊戲：接尺 ---------- */
async function miniRuler() {
  const PX = 4.2, G = 980, LEN = 45;
  const tr = [];
  openOv(`<p class="kicker">實驗 4‧1-1 反應時間的測定</p><h2 class="q">看到直尺一掉下來，就立刻按「抓！」</h2>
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
async function miniTable() {
  const rows = D.TABLE_ROWS;
  openOv(`<p class="kicker">比較表</p><h2 class="q">幫「神經系統」選出正確的特性，內分泌系統會自動填入另一個。</h2>
    <div class="scroll"><table class="data cmp"><thead><tr><th>比較</th><th class="neuro-t">神經系統</th><th class="endo-t">內分泌系統</th></tr></thead>
    <tbody>${rows.map((r, i) => { const sw = Math.random() < .5; const a = sw ? [r.e, r.n] : [r.n, r.e]; return `<tr data-i="${i}"><th>${esc(r.k)}</th><td><div class="sbtn">${a.map(v => `<button class="pill" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div></td><td class="ans"></td></tr>`; }).join('')}</tbody></table></div>
    <button class="btn go" hidden>完成</button>`, 'mini');
  let left = rows.length;
  card.querySelectorAll('tbody tr').forEach(tr => {
    const r = rows[+tr.dataset.i];
    tr.querySelectorAll('.pill').forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.v === r.n;
      record('compare', ok);
      tr.children[1].innerHTML = `<span class="filled ${ok ? '' : 'fix'}">${esc(r.n)}</span>`;
      tr.querySelector('.ans').innerHTML = `<span class="filled">${esc(r.e)}</span>`;
      if (!ok) toast(`正確是：神經系統「${r.n}」`);
      if (!--left) { $('.go', card).hidden = false; }
    }, { once: true }));
  });
  await waitClick('.go'); closeOv();
  await getCard('compare');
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
function sugarConfig(kind) {
  const bs = S.bs || 90;
  if (kind === 'watch') return { mode: 'watch', title: '看看身體怎麼管血糖', goal: '吃完午餐，身體會自己調節血糖。仔細看胰島怎麼做。', dur: 14, start: 90,
    events: [{ at: 1.2, k: 'meal', amt: Math.max(35, bs - 90), dur: 3, label: '午餐的醣類被消化成葡萄糖，由小腸吸收進血液。' }] };
  if (kind === 'race') return { title: '八百公尺的血糖', goal: '跑步時肌肉一直用掉葡萄糖。別讓血糖掉出綠色區間！', dur: 18, start: Math.max(85, Math.min(bs, 110)), btns: ['insulin', 'glucagon', 'epi'],
    events: [{ at: 1.5, k: 'drain', rate: -6, dur: 11, ctx: 'ex', label: '開跑！腿部肌肉大量使用葡萄糖。' }] };
  if (kind === 'drink') return { title: '飲料後的血糖', goal: '看看剛剛的飲料讓血糖怎麼變化。需要派激素就派，不需要就不要亂派！', dur: 14, start: 90, btns: ['insulin', 'glucagon', 'epi'],
    events: [{ at: 1, k: 'meal', amt: Math.max(0, bs - 90), dur: 3, label: bs - 90 > 40 ? '一大杯含糖飲料，葡萄糖快速進入血液！' : bs - 90 > 5 ? '喝了一點含糖的飲料。' : '喝白開水，沒有糖。' }] };
  if (kind === 'exam') {
    const skip = (S.breakfast === 'skip');
    return { title: '會考早上的血糖', goal: skip ? '沒吃早餐就來考試……撐住血糖，大腦才有葡萄糖可以用！' : '有吃早餐。考試時大腦一直在用葡萄糖，注意血糖的變化。', dur: 16, start: skip ? 80 : 105, btns: ['insulin', 'glucagon', 'epi'],
      events: [{ at: 1, k: 'drain', rate: skip ? -3.2 : -1.6, dur: 12, label: '第一節、第二節、第三節……大腦一直使用葡萄糖。' }] };
  }
  return { title: '夜市到隔天：血糖總挑戰', goal: '三件事接連發生，派出對的激素，讓血糖留在綠色區間。', dur: 30, start: 90, btns: ['insulin', 'glucagon', 'epi'], final: true,
    events: [
      { at: 1.5, k: 'meal', amt: Math.max(45, bs - 90), dur: 3.5, label: '① 夜市大餐！大量醣類消化吸收進血液。' },
      { at: 11, k: 'drain', rate: -3.4, dur: 7, label: '② 隔天睡過頭沒吃早餐，到了第三節……' },
      { at: 21, k: 'drain', rate: -6, dur: 6, ctx: 'em', label: '③ 放學路上被大狗追，拔腿就跑！' },
    ] };
}
async function miniSugar(s) {
  const c = sugarConfig(s.cfg);
  const watch = c.mode === 'watch';
  const btns = (c.btns || []).filter(id => S.skills.includes(id));
  openOv(`<p class="kicker">血糖關卡</p><h2 class="q">${esc(c.title)}</h2>
    <div class="sugar">
      <div class="gauge"><div class="gz" style="bottom:${(BS_LO - 40) / 1.6}%;height:${(BS_HI - BS_LO) / 1.6}%"><span>正常</span></div><div class="gv" id="gv"></div><b id="gnum">90</b></div>
      <div class="sside"><p class="goal">${esc(c.goal)}</p><div class="cap" id="cap">準備好了就開始。</div>
        <div class="tbar"><i id="tbar"></i></div>
        ${watch ? '' : `<div class="hbtns">${btns.map(id => `<button class="skill endo hb" data-id="${id}" disabled><span>${HORM[id].n}</span><small>${HORM[id].d}</small></button>`).join('')}</div>`}
        <p class="sfb" id="sfb"></p>
        <button class="btn" id="sgo">開始</button></div>
    </div>`, 'mini sugarwin');
  const gv = $('#gv', card), gnum = $('#gnum', card), cap = $('#cap', card), sfb = $('#sfb', card);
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
    if (id === 'insulin') { ok = v > 120 || (v > 105 && active().some(e => e.k === 'meal')); msg = ok ? '胰島素讓葡萄糖進入細胞、合成肝糖，血糖下降。' : '血糖沒有偏高，派胰島素會讓血糖掉太低！'; }
    else if (id === 'glucagon') { ok = v < 85; msg = ok ? (ctx.includes('ex') || ctx.includes('em') ? '升糖素也能讓肝糖分解。不過運動和緊急時，主要是腎上腺素在作用。' : '升糖素讓肝臟的肝糖分解成葡萄糖，血糖回升。') : '血糖沒有偏低，不需要升糖素。'; }
    else { ok = ctx.includes('ex') || ctx.includes('em'); msg = ok ? '腎上腺素讓肝糖分解，提供運動或緊急時需要的能量。' : '腎上腺素在運動或緊急狀況時分泌。現在不是這種情況。'; }
    ok ? good++ : bad++;
    say(msg, ok ? 'ok' : 'no');
    fx.push({ id, t0: t, amt: h.amt, dur: h.dur });
    marks.push({ t, id });
    cool = 1.2;
  }));
  const shown = new Set();
  await new Promise(done => {
    const iv = setInterval(() => {
      const dt = 0.1; t += dt; cool = Math.max(0, cool - dt);
      for (const e of c.events) {
        if (t >= e.at && !shown.has(e)) { shown.add(e); cap.textContent = e.label; cap.classList.remove('flash'); void cap.offsetWidth; cap.classList.add('flash'); }
        if (t >= e.at && t < e.at + e.dur) v += e.k === 'meal' ? e.amt / e.dur * dt : e.rate * dt;
      }
      for (const f of fx) if (t >= f.t0 && t < f.t0 + f.dur) v += f.amt / f.dur * dt;
      if (watch) {
        if (v > 115 && !autoIns) { autoIns = 1; fx.push({ id: 'insulin', t0: t, amt: -(v - 92), dur: 4 }); cap.textContent = '血糖上升了！胰島偵測到變化，分泌胰島素。'; }
        if (autoIns === 1 && v < 112) { autoIns = 2; cap.textContent = '胰島素讓葡萄糖進入細胞利用，也在肝臟和肌肉合成肝糖。血糖慢慢回到正常範圍。'; }
      }
      v = Math.max(40, Math.min(200, v));
      n++; if (v >= BS_LO && v <= BS_HI) inZ++;
      if (n % 5 === 0) hist.push([t, v]);
      gv.style.bottom = (v - 40) / 1.6 + '%'; gnum.textContent = Math.round(v);
      gnum.parentElement.className = 'gauge ' + (v > BS_HI ? 'hi' : v < BS_LO ? 'lo' : 'ok');
      $('#tbar', card).style.width = Math.min(100, t / c.dur * 100) + '%';
      if (t >= c.dur) { clearInterval(iv); done(); }
    }, 100);
  });
  S.bs = Math.round(v); bsHud();
  const pct = Math.round(inZ / n * 100);
  const okAll = watch || (pct >= 70 && bad <= 1);
  if (!watch) record('sugar', okAll);
  // 結果頁：自己的血糖曲線
  const W = 600, H = 240, L = 46, B = 30, T = 12, X = x => L + x / c.dur * (W - L - 10), Y = y => T + (1 - (y - 40) / 160) * (H - T - B);
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="這一關的血糖曲線">
    <rect x="${L}" y="${Y(BS_HI)}" width="${W - L - 10}" height="${Y(BS_LO) - Y(BS_HI)}" fill="#2fae7f" opacity=".15"/>
    ${[40, 70, 140, 200].map(y => `<text x="${L - 6}" y="${Y(y) + 5}" text-anchor="end" class="ct">${y}</text>`).join('')}
    <line x1="${L}" x2="${W - 10}" y1="${H - B}" y2="${H - B}" stroke="#2a2238" stroke-width="2"/><line x1="${L}" x2="${L}" y1="${T}" y2="${H - B}" stroke="#2a2238" stroke-width="2"/>
    ${c.events.map((e, i) => `<line x1="${X(e.at)}" x2="${X(e.at)}" y1="${T}" y2="${H - B}" stroke="#2a2238" stroke-dasharray="4 4" opacity=".45"/><text x="${X(e.at) + 4}" y="${H - B + 20}" class="ct">${c.events.length > 1 ? '①②③'[i] : '開始'}</text>`).join('')}
    <polyline fill="none" stroke="#d1782f" stroke-width="4" stroke-linejoin="round" points="${hist.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>
    ${marks.map(m => { const p = hist.reduce((a, b) => Math.abs(b[0] - m.t) < Math.abs(a[0] - m.t) ? b : a, hist[0] || [0, 90]); return `<circle cx="${X(m.t)}" cy="${Y(p[1])}" r="6" fill="${m.id === 'insulin' ? '#3b7ddd' : m.id === 'epi' ? '#c94f4f' : '#e0912f'}" stroke="#fff" stroke-width="2"/>`; }).join('')}
  </svg>`;
  const legend = watch ? '' : `<p class="legend"><i style="background:#3b7ddd"></i>胰島素 <i style="background:#e0912f"></i>升糖素 <i style="background:#c94f4f"></i>腎上腺素（圓點是你派出激素的時間）</p>`;
  card.innerHTML = `<p class="kicker">血糖關卡・結果</p><h2 class="q">${watch ? '身體自己把血糖調回來了！' : okAll ? `漂亮！血糖有 ${pct}% 的時間在正常範圍` : `血糖只有 ${pct}% 的時間在正常範圍`}</h2>
    <div class="chart">${svg}</div>${legend}
    <p>${watch ? '進食後血糖上升 → 胰島分泌胰島素 → 血糖下降回到正常。之後的關卡，要換你來派激素！' : c.final ? '這條曲線和課本圖 5-19 很像：進食後上升、胰島素讓它下降、太久沒吃會下降、運動或緊急時腎上腺素讓它上升。' : okAll ? '你在對的時機派出了對的激素。' : bad > 1 ? `有 ${bad} 次派錯激素。記得：血糖高用胰島素，血糖低用升糖素，運動和緊急時是腎上腺素。` : '血糖離開綠色區間太久了，下次早一點派激素。'}</p>
    <button class="btn go">繼續</button>`;
  await waitClick('.go'); closeOv();
}

/* ---------- 小遊戲：人體腺體拼圖 ---------- */
const SPOTS = {
  brain: [140, 60, '這裡是大腦'], head: [177, 115, '腦垂腺的位置'], neck: [178, 268, '喉部（甲狀腺）'], heart: [192, 425, '這裡是心臟'],
  liver: [110, 510, '這裡是肝臟'], stomach: [225, 505, '這裡是胃'], adrenal: [117, 574, '腎臟上方'],
  pancreas: [195, 580, '這裡是胰臟'], gut: [170, 690, '這裡是小腸'], gonadF: [128, 762, '骨盆腔（卵巢）'], gonadM: [178, 828, '陰囊（睪丸）'],
};
const GLAND_SPOT = { pituitary: 'head', thyroid: 'neck', parathyroid: 'neck', adrenal: 'adrenal', islet: 'pancreas', gonad: null };
const GLAND_NAME = { pituitary: '腦垂腺', thyroid: '甲狀腺', parathyroid: '副甲狀腺', adrenal: '腎上腺', islet: '胰島', gonad: '性腺' };
function bodySVG(placed, spots, sel) {
  const gonad = S.g === 'f' ? 'gonadF' : 'gonadM';
  const lab = id => GLAND_NAME[id] + (id === 'gonad' ? (S.g === 'f' ? '（卵巢）' : '（睪丸）') : '');
  return `<svg viewBox="0 0 360 880" class="body" role="img" aria-label="人體器官圖">
    <image href="img/body-${S.g === 'f' ? 'f' : 'm'}.jpg" x="0" y="0" width="360" height="880"/>
    ${spots.map(k => { const [x, y] = SPOTS[k === 'gonad' ? gonad : k]; const pl = placed.find(g => (GLAND_SPOT[g] || gonad) === (k === 'gonad' ? gonad : k)); return `<g class="spot${pl ? ' done' : ''}${sel === k ? ' sel' : ''}" data-k="${k}"><circle cx="${x}" cy="${y}" r="${pl ? 15 : 18}"/>${pl ? `<text x="${x >= 170 ? x + 24 : x - 24}" y="${y + 9}" text-anchor="${x >= 170 ? 'start' : 'end'}">${esc(placed.filter(g => (GLAND_SPOT[g] || gonad) === (k === 'gonad' ? gonad : k)).map(lab).join('、'))}</text>` : ''}</g>`; }).join('')}
  </svg>`;
}
async function miniGland(s) {
  const id = s.id; S.glands = S.glands || [];
  if (S.glands.includes(id)) return;
  const spots = ['brain', 'head', 'neck', 'heart', 'liver', 'stomach', 'adrenal', 'pancreas', 'gut', 'gonad'];
  const target = GLAND_SPOT[id] || 'gonad';
  let first = true;
  const hint = { parathyroid: '提示：它就在另一個腺體的背面。' }[id] || '';
  while (true) {
    openOv(`<p class="kicker">人體腺體拼圖 ${S.glands.length}／6</p>
      <div class="gpz">${bodySVG(S.glands, spots)}<div class="gside"><div class="gchip">${esc(GLAND_NAME[id])}</div>
      <p>把<b>${esc(GLAND_NAME[id])}</b>放到人體正確的位置：點一個圓點。</p><p class="muted">${esc(hint)}</p><p class="sfb" id="gfb"></p><button class="btn go" hidden>繼續</button></div></div>`, 'mini');
    const k = await new Promise(r => card.querySelectorAll('.spot:not(.done), .spot.done').forEach(g => g.addEventListener('click', () => r(g.dataset.k))));
    const ok = k === target;
    if (ok) {
      S.glands.push(id); record('gland', first); save();
      card.querySelector('.gpz').innerHTML = `${bodySVG(S.glands, spots)}<div class="gside"><div class="gchip ok">${esc(GLAND_NAME[id])}</div><p class="sfb ok">${first ? '放對了！+10 XP' : '放對了！'}</p><p>${esc(D.CARDS[{ pituitary: 'pituitary', thyroid: 'thyroid', parathyroid: 'parathyroid', adrenal: 'adrenal', islet: 'islet', gonad: 'gonad' }[id]].text)}</p><button class="btn go">繼續</button></div>`;
      await waitClick('.go'); closeOv(); return;
    }
    first = false;
    const sp = SPOTS[k === 'gonad' ? (S.g === 'f' ? 'gonadF' : 'gonadM') : k];
    const fbx = $('#gfb', card); fbx.className = 'sfb no'; fbx.textContent = `不對喔，${sp[2]}。再找找看！`;
    $('.go', card).hidden = false; $('.go', card).textContent = '再試一次';
    await waitClick('.go');
  }
}

/* ---------- 小遊戲：預測曲線 ---------- */
const PREDICT = {
  race: { chart: 'race', q: '先預測：跑步時和跑完後，心跳會怎麼變化？拖曳圓點畫出你的預測。', fixed: [0, 1], start: 100,
    rules: [
      { i: 3, gt: 150, ok: '跑步時心跳大幅上升，你畫對了。', no: '跑步時心跳會大幅上升，比你畫的更高。' },
      { i: 5, gt: 105, ok: '跑完後心跳不會馬上恢復，你注意到了！', no: '跑完後心跳不會立刻回到原本，要慢慢下降。' },
      { i: 8, lt: 120, ok: '最後慢慢恢復接近平常。', no: '休息十分鐘後，心跳會慢慢恢復接近平常。' },
    ], why: '跑完後身體還要補充氧氣，而且腎上腺素隨血液運送，作用比神經訊號持久，所以心跳是慢慢降下來的。' },
  signal: { chart: 'signal', q: '甲是神經系統的作用。換你畫出乙：內分泌系統（激素）的作用強度，會怎麼隨時間變化？', fixed: [0], start: 0, draw: 1, show: [0],
    rules: [
      { i: 1, lt: 5, ok: '激素作用出現得比較慢，你畫對了。', no: '激素要隨血液運送，作用出現得比神經慢。' },
      { i: 8, gt: 3, ok: '激素作用維持得比較久，你畫對了。', no: '激素的作用比較持久，過了一段時間還在。' },
    ], why: '神經系統由神經纖維傳導，迅速而短暫；內分泌系統的激素由血液運送，緩慢而持久。' },
};
async function miniPredict(s) {
  const p = PREDICT[s.id], c = D.CHARTS[p.chart], si = p.draw || 0, real = c.series[si].ys;
  const vals = real.map((y, i) => p.fixed.includes(i) ? y : p.start);
  const VW = 600, VH = 300, L = 56, Rm = 16, T = 18, B = 44, xs = c.xs, x0 = xs[0], x1 = xs[xs.length - 1];
  const X = v => L + (v - x0) / (x1 - x0) * (VW - L - Rm), Y = v => T + (1 - (v - c.ymin) / (c.ymax - c.ymin)) * (VH - T - B);
  const inv = py => c.ymin + (1 - (py - T) / (VH - T - B)) * (c.ymax - c.ymin);
  const render = reveal => {
    const base = chartSVG({ ...c, series: (p.show || []).map(k => c.series[k]) }).replace('</svg>', '');
    const mine = `<polyline fill="none" stroke="#2a2238" stroke-width="4" stroke-dasharray="${reveal ? '8 6' : '0'}" points="${xs.map((x, i) => X(x) + ',' + Y(vals[i])).join(' ')}"/>`
      + xs.map((x, i) => p.fixed.includes(i) ? '' : `<circle class="hd" data-i="${i}" cx="${X(x)}" cy="${Y(vals[i])}" r="13" fill="#ffd27a" stroke="#2a2238" stroke-width="3"/>`).join('');
    const rl = reveal ? `<polyline fill="none" stroke="${c.series[si].c}" stroke-width="5" points="${xs.map((x, i) => X(x) + ',' + Y(real[i])).join(' ')}"/>` : '';
    return base + mine + rl + '</svg>';
  };
  openOv(`<p class="kicker">預測曲線・圖表判讀</p><h2 class="q">${esc(p.q)}</h2><div class="chart pred" id="pc">${render(false)}</div>
    <p class="legend"><i style="background:#2a2238"></i>你的預測${p.show ? ` <i style="background:${c.series[0].c}"></i>${esc(c.series[0].n)}` : ''}</p>
    <div class="fb" hidden></div><div class="row"><button class="btn" id="reveal">揭曉答案</button></div>`, 'mini');
  const pc = $('#pc', card);
  let drag = null;
  const pt = e => { const svg = pc.querySelector('svg'), r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * VW, (e.clientY - r.top) / r.height * VH]; };
  pc.addEventListener('pointerdown', e => {
    const [px] = pt(e);
    let best = null, bd = 1e9;
    xs.forEach((x, i) => { if (p.fixed.includes(i)) return; const d = Math.abs(X(x) - px); if (d < bd) { bd = d; best = i; } });
    if (best == null || bd > 40) return;
    drag = best; pc.setPointerCapture(e.pointerId); move(e); e.preventDefault();
  });
  const move = e => { if (drag == null) return; const [, py] = pt(e); vals[drag] = Math.max(c.ymin, Math.min(c.ymax, inv(py))); pc.innerHTML = render(false); };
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
    openOv(`<p class="kicker">實驗 4‧1-2 乙・視覺暫留</p><h2 class="q" id="ai">盯著圖中央的黑點，不要移開視線。</h2>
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
  busy = true;
  try {
    for (const s of D.EV[n.ev]) {
      if (s.skip) continue;
      if (s.t === 'say') await say(fill(s.who), s[S.g] ? s.text + s[S.g] : s.text);
      else if (s.t === 'quiz') await quiz(s);
      else if (s.t === 'battle') await battle(s);
      else if (s.t === 'life') await life(s);
      else if (s.t === 'skill') await learnSkills(s.ids, s.title, s.why);
      else if (s.t === 'card') await getCard(s.id);
      else if (s.t === 'mini') await ({ water: miniWater, ruler: miniRuler, sort: miniSort, table: miniTable, sugar: miniSugar, gland: miniGland, predict: miniPredict, gh: miniGH, after: miniAfter }[s.kind])(s);
    }
    S.done[key] = true;
    S.pos = [player.x, player.y];
    save(); hud();
    if (n.ev === 'e_final') { busy = false; return finish(); }
    if (exitOpen()) toast(stage().noWalk ? '這一站完成了！點下方發光的出口，長大到下一站。' : '這一站完成了！往下方發光的出口走。');
  } finally { busy = false; }
}

/* ---------- 站與站之間 ---------- */
async function stageIntro() {
  const st = stage();
  busy = true;
  openOv(`<p class="kicker">第 ${S.stage + 1} 站・${st.age} 歲</p><h2 class="big-t">${esc(st.title)}</h2><p class="place">${esc(st.place)}</p>
    <p>${esc(fill(st.intro))}</p><p class="muted">${st.noWalk ? '點' : '點地面走路，點'}有 <b class="bang">!</b> 的人或物品觸發事件，<b class="bang q">?</b> 是生活選擇。全部完成後，下方的出口會打開。</p>${innerHeight > innerWidth && !S.tipRot ? '<p class="muted">小提醒：把平板橫放，地圖會更大、更好點。</p>' : ''}
    <button class="btn go">出發</button>`, 'intro');
  await waitClick('.go'); closeOv(); busy = false;
}
async function nextStage() {
  if (busy) return;
  busy = true;
  const a = stage(), h0 = heightAt(a.age);
  S.stage++; S.pos = null; save();
  const b = stage(), h1 = heightAt(b.age);
  const ph0 = SPRITES.phase(a.age), ph1 = SPRITES.phase(b.age);
  openOv(`<p class="kicker">成長紀錄</p><h2 class="q">${esc(S.name)}從 ${a.age} 歲長到 ${b.age} 歲</h2>
    <div class="grow"><canvas id="gcv" width="220" height="200"></canvas><div class="gnum"><span>${h0}</span><b>→</b><strong>${h1}</strong><small>cm</small></div></div>
    <p class="evolve" id="evo" hidden>長大了！從${SPRITES.PH_NAME[ph0]}變成${SPRITES.PH_NAME[ph1]}</p>
    ${statsHTML()}<button class="btn go">繼續</button>`, 'intro');
  growAnim($('#gcv', card), a.age, b.age).then(ch => { const e = $('#evo', card); if (ch && e) e.hidden = false; });
  await waitClick('.go'); closeOv();
  busy = false;
  enterStage();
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
  return ['人體腺體圖', () => `<div class="gpz">${bodySVG(S.glands || [], ['head', 'neck', 'adrenal', 'pancreas', 'gonad'])}<div class="gside"><p>已放好 <b>${(S.glands || []).length}</b>／6 個內分泌腺。</p><p class="muted">每認識一個腺體，就會在冒險中把它放到人體上。</p></div></div>`];
}
$('#b-stats').addEventListener('click', () => {
  if (busy) return;
  const st = stage();
  tabbed(`${S.name}・${st.age} 歲・${heightAt(st.age)} cm`, [
    ['能力值', () => `<div class="grow"><canvas id="gcv" width="220" height="200"></canvas><div class="gnum"><span>Lv</span><strong>${level()}</strong><small>${S.xp} XP</small></div></div>${statsHTML()}<p class="muted">能力值由生活選擇決定；答題得到經驗值，提升等級。</p>`, () => drawPortrait($('#gcv', card), st.age)],
    ['身體能力', () => `<div class="learn">${S.skills.map(id => `<div class="skill ${D.SKILLS[id].sys}"><span>${esc(skillName(id))}</span><small>${esc(glandName(id))}</small></div>`).join('') || '<p class="muted">還沒有解鎖任何能力。</p>'}</div>`],
  ]);
});
$('#b-book').addEventListener('click', () => {
  if (busy) return;
  tabbed(`身體圖鑑 ${S.cards.length}／${Object.keys(D.CARDS).length}`, [...dexPages(false), glandMapTab()], 'wide');
});
$('#b-menu').addEventListener('click', () => {
  if (busy) return;
  openOv(`<p class="kicker">選單</p><h2 class="q">${CLOUD && CLOUD.who() ? '進度會自動存到雲端，換平板登入後可以接著玩。' : '進度會自動存在這台裝置上。'}</h2>
    <div class="opts"><button class="opt" id="m-close"><span>回到遊戲</span></button><button class="opt" id="m-reset"><span>重新開始（刪除目前進度）</span></button></div>`);
  $('#m-close', card).onclick = closeOv;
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
  const pages = [
    () => `<header class="rep-h"><canvas id="rcv" width="220" height="220"></canvas>
      <div><p class="kicker">人生成績單</p><h1>${esc(S.name)}的成長人生</h1>
      <p class="type">${esc(ty.n)}</p><p>${esc(ty.d)}</p>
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
  [0, 2, 9, 13, 20].forEach((a, i) => drawPersonOn(cx, 24 + i * 38, c.height - 12, lk, a, gen, true, 4));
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
  CLOUD.start({ title: '登入成長人生', local: saved }).then(r => {
    if (r.who) {
      saved = r.data && r.data.v === 2 ? r.data : null;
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

window.__game = { mini: (k, s) => ({ sugar: miniSugar, gland: miniGland, predict: miniPredict, gh: miniGH, after: miniAfter, sort: miniSort })[k](s || {}), get S() { return S; }, talk: id => talk(stage().npcs.find(n => n.id === id)), goTo, nextStage };
}
