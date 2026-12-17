/* 人體 RPG：轉大人任務：分年齡的像素角色（嬰兒、幼兒、兒童、青少年、成人） */
window.SPRITES = (() => {
const INK = '#2a2238', MOUTH = '#c9706a', BLUSH = '#f4a3a3', SHOE = '#3a2e2a', UNI = '#f5f6f8', UNI2 = '#d9dee8', NAVY = '#2f3f6a', PACK = '#e0912f', PACK2 = '#b86a12';

function phase(age) { return age < 1 ? 'baby' : age < 5 ? 'toddler' : age < 12 ? 'child' : age < 18 ? 'teen' : 'adult'; }
const PH_NAME = { baby: '嬰兒', toddler: '幼兒', child: '兒童', teen: '青少年', adult: '成人' };
const HEIGHT = { baby: 12, toddler: 15, child: 18, teen: 20, adult: 22 };

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

/* 回傳零件：{x,y,w,h,c,o}；o 表示要描外框。座標是 16 格寬、由上往下 */
function parts(ph, look, g, dir, step, mood) {
  const P = [], add = (x, y, w, h, c, o = true) => P.push({ x, y, w, h, c, o });
  const skin = look.skin, hair = look.hair, shirt = look.shirt, pants = look.pants || '#3d4f7a';
  const back = dir === 'up', side = dir === 'left' || dir === 'right';
  const hx = 4, hy = 0, hw = 8, hh = 7;
  const legA = step ? 1 : 0, legB = step ? 0 : 1;

  // ---------- 身體 ----------
  if (ph === 'baby') {
    add(5, 11, 2, 1, skin); add(9, 11, 2, 1, skin);
    add(4, 7, 8, 4, shirt); add(5, 7, 6, 1, shade(shirt, 1.12), false);
    add(3, 7, 1, 3, shirt); add(12, 7, 1, 3, shirt); add(3, 10, 1, 1, skin); add(12, 10, 1, 1, skin);
    if (!back) add(7, 9, 2, 1, '#ffffff', false);
  } else if (ph === 'toddler') {
    add(5, 11, 2, 3 - legA, pants); add(9, 11, 2, 3 - legB, pants);
    add(5, 14 - legA, 2, 1, SHOE); add(9, 14 - legB, 2, 1, SHOE);
    add(4, 7, 8, 4, shirt);
    add(5, 8, 6, 3, pants, false); if (!back) { add(5, 7, 1, 1, pants, false); add(10, 7, 1, 1, pants, false); add(7, 9, 2, 1, shade(pants, 1.25), false); }
    add(3, 7, 1, 3, shirt); add(12, 7, 1, 3, shirt); add(3, 10, 1, 1, skin); add(12, 10, 1, 1, skin);
  } else if (ph === 'child') {
    add(5, 13, 2, 2, pants); add(9, 13, 2, 2, pants);
    add(5, 15, 2, 2 - legA, skin); add(9, 15, 2, 2 - legB, skin);
    add(5, 17 - legA, 2, 1, SHOE); add(9, 17 - legB, 2, 1, SHOE);
    add(4, 7, 8, 6, shirt);
    add(3, 7, 1, 3, shirt); add(12, 7, 1, 3, shirt); add(3, 10, 1, 2, skin); add(12, 10, 1, 2, skin);
    if (back) { add(5, 8, 6, 5, PACK); add(5, 8, 6, 1, PACK2, false); add(6, 10, 4, 2, PACK2, false); }
    else { add(5, 7, 1, 5, PACK, false); add(10, 7, 1, 5, PACK, false); }
  } else if (ph === 'teen') {
    if (g === 'f') {
      add(5, 16, 2, 2 - legA, skin); add(9, 16, 2, 2 - legB, skin);
      add(5, 18 - legA, 2, 1, '#ffffff'); add(9, 18 - legB, 2, 1, '#ffffff');
      add(5, 19 - legA, 2, 1, SHOE); add(9, 19 - legB, 2, 1, SHOE);
      add(4, 13, 8, 3, NAVY); add(5, 14, 1, 2, shade(NAVY, 1.3), false); add(10, 14, 1, 2, shade(NAVY, 1.3), false);
    } else {
      add(5, 13, 2, 6 - legA, NAVY); add(9, 13, 2, 6 - legB, NAVY);
      add(5, 19 - legA, 2, 1, SHOE); add(9, 19 - legB, 2, 1, SHOE);
    }
    add(4, 7, 8, 6, UNI); add(4, 12, 8, 1, UNI2, false);
    add(3, 7, 1, 2, UNI); add(12, 7, 1, 2, UNI); add(3, 9, 1, 3, skin); add(12, 9, 1, 3, skin);
    if (!back) {
      add(6, 7, 1, 1, UNI2, false); add(9, 7, 1, 1, UNI2, false);
      if (g === 'f') { add(7, 7, 2, 2, shirt, false); } else { add(7, 7, 2, 1, shirt, false); add(7, 8, 2, 3, shirt, false); }
      add(10, 9, 1, 1, NAVY, false);
    }
  } else {
    if (g === 'm') {
      add(4, 14, 3, 7 - legA, pants); add(9, 14, 3, 7 - legB, pants);
      add(4, 21 - legA, 3, 1, SHOE); add(9, 21 - legB, 3, 1, SHOE);
      add(3, 7, 10, 7, shirt); add(3, 13, 10, 1, shade(shirt, .8), false);
      add(2, 7, 1, 5, shirt); add(13, 7, 1, 5, shirt); add(2, 12, 1, 2, skin); add(13, 12, 1, 2, skin);
      if (!back) { add(7, 7, 2, 1, skin, false); add(7, 8, 1, 1, shade(shirt, .75), false); }
    } else {
      add(5, 14, 2, 7 - legA, pants); add(9, 14, 2, 7 - legB, pants);
      add(5, 21 - legA, 2, 1, SHOE); add(9, 21 - legB, 2, 1, SHOE);
      add(4, 7, 8, 7, shirt); add(5, 11, 6, 1, shade(shirt, .8), false);
      add(3, 7, 1, 4, shirt); add(12, 7, 1, 4, shirt); add(3, 11, 1, 2, skin); add(12, 11, 1, 2, skin);
      if (!back) add(7, 7, 2, 1, skin, false);
    }
    if (look.coat) { add(ph === 'adult' && g === 'm' ? 3 : 4, 7, 2, 7, '#ffffff', false); add(ph === 'adult' && g === 'm' ? 11 : 10, 7, 2, 7, '#ffffff', false); }
    if (look.apron) add(5, 9, 6, 5, '#d9874a', false);
  }

  // ---------- 頭 ----------
  add(hx, hy, hw, hh, skin);
  const H = (x, y, w, h) => add(x, y, w, h, hair);
  const style = ph === 'baby' ? 9 : look.style;
  if (style === 9) {
    add(7, -1, 2, 1, hair); add(8, -2, 1, 1, hair);
  } else if (back) {
    H(hx, hy - 1, hw, hh);
    if (style === 1) H(hx, hy + hh - 1, hw, 3);
    if (style === 2) { H(hx + 3, hy + hh - 1, 2, 3); add(hx + 3, hy + 2, 2, 1, shade(hair, .7), false); }
    if (style === 3) H(hx + 2, hy - 2, 4, 2);
  } else {
    H(hx, hy - 1, hw, 2);
    if (side) {
      const away = dir === 'left' ? hx + hw - 3 : hx;
      H(away, hy, 3, 4);
    } else { H(hx, hy + 1, 1, 2); H(hx + hw - 1, hy + 1, 1, 2); H(hx + 1, hy + 1, 3, 1); }
    if (style === 1) { H(hx - 1, hy, 1, 8); H(hx + hw, hy, 1, 8); }
    if (style === 2) { const tx = dir === 'left' ? hx - 2 : hx + hw; H(tx, hy + 1, 2, 2); H(dir === 'left' ? hx - 2 : hx + hw + 1, hy + 3, 1, 3); }
    if (style === 3) H(hx + 2, hy - 2, 4, 2);
  }
  // ---------- 臉 ----------
  if (!back) {
    const ey = ph === 'baby' || ph === 'toddler' ? hy + 3 : hy + 3;
    const eh = ph === 'baby' ? 1 : 2;
    if (side) {
      const ex = dir === 'left' ? hx + 1 : hx + hw - 2;
      add(ex, ey, 1, eh, INK, false);
      add(dir === 'left' ? hx + 1 : hx + hw - 3, hy + 5, 2, 1, BLUSH, false);
    } else {
      if (mood === 'happy') { // 笑瞇瞇的 ^ ^ 眼睛
        add(hx + 1, ey + 1, 1, 1, INK, false); add(hx + 2, ey, 1, 1, INK, false); add(hx + 3, ey + 1, 1, 1, INK, false);
        add(hx + hw - 4, ey + 1, 1, 1, INK, false); add(hx + hw - 3, ey, 1, 1, INK, false); add(hx + hw - 2, ey + 1, 1, 1, INK, false);
      } else if (mood === 'sad') { // 垂下來的眼睛
        add(hx + 1, ey + 1, 1, 1, INK, false); add(hx + 2, ey, 1, 1, INK, false);
        add(hx + hw - 3, ey, 1, 1, INK, false); add(hx + hw - 2, ey + 1, 1, 1, INK, false);
      } else { add(hx + 2, ey, 1, eh, INK, false); add(hx + hw - 3, ey, 1, eh, INK, false); }
      if (ph === 'baby' || ph === 'toddler' || ph === 'child') { add(hx + 1, hy + 5, 1, 1, BLUSH, false); add(hx + hw - 2, hy + 5, 1, 1, BLUSH, false); }
      if (ph === 'baby') { add(hx + 3, hy + 5, 2, 1, '#7ec8e3', false); add(hx + 2, hy + 5, 1, 1, '#ffd27a', false); add(hx + 5, hy + 5, 1, 1, '#ffd27a', false); }
      else if (mood === 'happy') { add(hx + 2, hy + 5, 4, 1, MOUTH, false); add(hx + 3, hy + 6, 2, 1, '#8a3a3a', false); }
      else if (mood === 'sad') { add(hx + 3, hy + 5, 2, 1, MOUTH, false); add(hx + 2, hy + 6, 1, 1, MOUTH, false); add(hx + 5, hy + 6, 1, 1, MOUTH, false); }
      else add(hx + 3, hy + 5, 2, 1, MOUTH, false);
      if (mood === 'sad' && ph !== 'baby') add(hx + hw, hy + 1, 1, 2, '#7fd0ff', false); // 一滴汗
    }
  }
  // ---------- 配件（升級解鎖，每種 3 個樣式 v=0,1,2） ----------
  const acc = (look.acc || []).map(a => typeof a === 'string' ? { k: a, v: 0 } : a);
  if (acc.length) {
    const get = k => acc.find(a => a.k === k), GOLD = '#f2c94c', GOLD2 = '#b8891a';
    const cp = get('cape');
    if (cp) { // 披風：正面在身後，背面蓋在身上
      const col = ['#c94f4f', '#8b5fbf', '#3b7ddd'][cp.v] || '#c94f4f', ch = { baby: 4, toddler: 5, child: 7, teen: 8, adult: 9 }[ph], cape = { x: 2, y: 7, w: 12, h: ch, c: col, o: true };
      if (back) P.push(cape, { x: 3, y: 7, w: 10, h: 1, c: shade(col, 1.2), o: false }); else P.unshift(cape);
    }
    const sc = get('scarf');
    if (sc) { const col = ['#e0574a', '#3b7ddd', '#2fae7f'][sc.v] || '#e0574a'; add(hx, 7, hw, 1, col, false); if (!back) add(hx + hw - 3, 8, 1, 2, col, false); }
    const bd = get('badge');
    if (bd && !back) { const col = ['#e0912f', '#3b7ddd', '#2fae7f'][bd.v] || '#e0912f'; add(hx + 1, 9, 2, 2, col, false); add(hx + 1, 9, 1, 1, '#fff3a0', false); }
    const hat = get('mortar') || get('crown') || get('cap');
    if (hat && hat.k === 'cap') {
      if (hat.v === 1) { // 毛帽
        add(hx, hy - 2, hw, 3, '#e0574a'); add(hx, hy, hw, 1, '#f3e6cf', false); add(hx + 3, hy - 4, 2, 2, '#ffffff');
      } else if (hat.v === 2) { // 草帽
        add(hx + 1, hy - 3, hw - 2, 3, '#e8c86a'); add(hx - 2, hy - 1, hw + 4, 1, '#d9b45a'); add(hx + 1, hy - 1, hw - 2, 1, '#c94f4f', false);
      } else { // 探險帽
        add(hx, hy - 2, hw, 2, '#3b7ddd'); if (!back) add(side ? (dir === 'left' ? hx - 2 : hx + hw - 1) : hx - 1, hy, side ? 3 : hw + 2, 1, '#2a5aa8', false); add(hx + 3, hy - 2, 2, 1, '#ffffff', false);
      }
    }
    if (hat && hat.k === 'crown') {
      if (hat.v === 2) { // 花圈
        add(hx, hy - 1, hw, 1, '#5aa35e'); [[0, '#ff8fb1'], [2, '#ffd27a'], [4, '#ff8fb1'], [6, '#ffffff']].forEach(([dx, c]) => add(hx + dx, hy - 2, 2, 2, c, false));
      } else {
        const g = hat.v === 1 ? '#d9dee8' : GOLD, gem = hat.v === 1 ? '#3b7ddd' : '#c94f4f';
        add(hx + 1, hy - 2, hw - 2, 2, g); add(hx + 1, hy - 3, 1, 1, g, false); add(hx + 3, hy - 4, 2, 2, g, false); add(hx + hw - 2, hy - 3, 1, 1, g, false); add(hx + 3, hy - 1, 2, 1, gem, false);
      }
    }
    if (hat && hat.k === 'mortar') {
      const c = ['#2a2238', '#2a5aa8', '#a83a3a'][hat.v] || '#2a2238';
      add(hx, hy - 2, hw, 2, c); add(hx - 2, hy - 4, hw + 4, 2, shade(c, 1.35)); add(hx + 3, hy - 5, 2, 1, GOLD, false); add(hx + hw + 1, hy - 3, 1, 4, GOLD, false); add(hx + hw + 1, hy + 1, 1, 1, GOLD2, false);
    }
    const gl = get('glasses');
    if (gl && !back) { // 眼鏡（機會命運限定）
      const ey = hy + 3, eh = ph === 'baby' ? 1 : 2, fr = '#2a2238';
      const lens = x => {
        if (gl.v === 0) { add(x - 1, ey - 1, 3, 1, fr, false); add(x - 1, ey + eh, 3, 1, fr, false); add(x - 1, ey, 1, eh, fr, false); add(x + 1, ey, 1, eh, fr, false); }
        else add(x - 1, ey - (gl.v === 2 ? 1 : 0), 3, eh + (gl.v === 2 ? 1 : 0), gl.v === 1 ? '#2a2238' : '#ff8fb1', false);
      };
      if (side) lens(dir === 'left' ? hx + 1 : hx + hw - 2);
      else { lens(hx + 2); lens(hx + hw - 3); add(hx + 4, ey, Math.max(1, hw - 8), 1, fr, false); }
    }
    const cl = get('clip');
    if (cl && !hat) {
      const x0 = hx + hw - 3, y0 = hy - 1;
      if (cl.v === 0) { const hb = '#e0574a'; add(hx + 1, hy - 1, hw - 2, 1, hb); add(hx, hy, 1, 1, hb, false); add(hx + hw - 1, hy, 1, 1, hb, false); if (!back) add(hx + hw - 3, hy - 1, 1, 1, '#ffffff', false); } // 髮箍
      else if (cl.v === 1) { add(x0, y0, 1, 1, '#ff6b8a', false); add(x0 + 2, y0, 1, 1, '#ff6b8a', false); add(x0, y0 + 1, 3, 1, '#ff6b8a', false); add(x0 + 1, y0 + 2, 1, 1, '#ff6b8a', false); } // 愛心
      else if (cl.v === 2) { add(x0 - 1, y0, 2, 2, '#e0574a', false); add(x0 + 2, y0, 2, 2, '#e0574a', false); add(x0 + 1, y0 + 0.5, 1, 1, '#a83a3a', false); } // 蝴蝶結
    }
  }
  return P;
}

/* 畫在 ctx 上：cx 中心、by 腳底、u 每格像素 */
function draw(ctx, cx, by, u, look, age, g, dir = 'down', step = 0, shadow = true, mood = '') {
  const ph = phase(age), Hh = HEIGHT[ph];
  const P = parts(ph, look, g, dir, step, mood);
  const X = x => Math.round(cx + (x - 8) * u), Y = y => Math.round(by + (y - Hh) * u), S = v => Math.ceil(v * u);
  if (shadow) { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, by - u * .3, (ph === 'adult' ? 6 : 5) * u, 1.6 * u, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = INK;
  for (const p of P) if (p.o) ctx.fillRect(X(p.x - 1), Y(p.y - 1), S(p.w + 2), S(p.h + 2));
  for (const p of P) { ctx.fillStyle = p.c; ctx.fillRect(X(p.x), Y(p.y), S(p.w), S(p.h)); }
}

return { draw, phase, PH_NAME, HEIGHT };
})();
