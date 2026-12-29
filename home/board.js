/* 入口網頁的留言板與問題回饋。
 * - 要用 Google 帳號登入才能留言、按愛心、送回饋；看留言不用登入。
 * - notes：學生送來的留言（只有老師看得到）→ 老師在老師頁按「公開」後，才會複製到 board。
 * - board：公開的留言，不含 Email 和帳號代號。likes 是愛心數，board/{id}/likes/{uid} 用來確定一人一次。
 * - feedback：問題回饋，只有老師看得到。
 */
window.Board = (() => {
  const C = window.BioCloud.config, PAGE = 3;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let fb = null, loading = null, user = null, claims = {}, box = null, tab = '', games = [], notes = null, page = 0, liked = {}, tip = '';

  // 用獨立的連線名稱，不影響遊戲的登入；關掉分頁就會自動登出，適合共用平板
  const connect = () => loading ||= Promise.all(['app', 'auth', 'firestore'].map(m => import(C.sdk + 'firebase-' + m + '.js'))).then(async ([A, U, F]) => {
    const app = A.initializeApp(C.firebase, 'portal'), auth = U.getAuth(app);
    await U.setPersistence(auth, U.browserSessionPersistence);
    fb = { U, F, auth, db: F.getFirestore(app) };
    await new Promise(ready => U.onAuthStateChanged(auth, async u => {
      user = u; claims = u ? (await u.getIdTokenResult()).claims : {}; liked = {};
      ready(); if (box) draw();
    }));
  }).catch(e => { loading = null; throw e; });

  const signIn = () => fb.U.signInWithPopup(fb.auth, new fb.U.GoogleAuthProvider()).catch(e => {
    tip = { 'auth/popup-closed-by-user': '登入視窗關掉了，再按一次就能登入。', 'auth/cancelled-popup-request': '', 'auth/popup-blocked': '瀏覽器擋住了登入視窗，請允許彈出視窗後再試一次。', 'auth/network-request-failed': '網路好像斷了，請檢查網路後再試一次。' }[e.code] ?? '沒有登入成功。如果你是從 LINE 打開這個網頁，請改用 Safari 或 Chrome。';
    draw();
  });

  const loginBox = why => `<div class="login"><p>${why}</p><button class="play" data-do="in">使用 Google 帳號登入</button>${tip ? `<p class="warn" role="alert">${tip}</p>` : ''}<small>老師看得到你的 Google 姓名和 Email，其他同學看不到。</small></div>`;
  const me = () => `<div class="me"><span>已登入：${esc(claims.name || claims.email)}</span><button class="link" type="button" data-do="out">登出</button></div>`;

  const drawFeedback = () => box.innerHTML = user ? `<form>${me()}<label for="fg">哪一個遊戲？</label><select id="fg">${games.map(g => `<option value="${g[0]}">${g[1]}</option>`).join('')}</select><label for="ft">發生了什麼事？</label><textarea id="ft" rows="4" maxlength="300" required placeholder="例如：第二關按「下一步」沒有反應"></textarea><button class="play">送出回饋</button><output></output></form>`
    : loginBox('遊戲卡住了，或發現哪裡怪怪的嗎？登入後就能告訴老師，只有老師看得到。');

  const note = n => `<blockquote><cite>${esc(n.name)}</cite><p>${esc(n.text)}</p>${n.reply ? `<div class="reply"><b>Emma老師回覆</b><p>${esc(n.reply)}</p></div>` : ''}<button class="like" type="button" data-like="${n.id}" aria-pressed="${!!liked[n.id]}" aria-label="愛心，目前 ${n.likes} 個"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg><span>${n.likes}</span></button></blockquote>`;
  const drawList = () => { const el = box.querySelector('.notes'); if (!el) return;
    const max = Math.ceil(notes.length / PAGE); page = Math.max(0, Math.min(page, max - 1));
    el.innerHTML = notes.length ? notes.slice(page * PAGE, page * PAGE + PAGE).map(note).join('') + (max > 1 ? `<div class="pager"><button type="button" data-page="-1" ${page ? '' : 'disabled'}>較新的</button><span>${page + 1} / ${max}</span><button type="button" data-page="1" ${page < max - 1 ? '' : 'disabled'}>較舊的</button></div>` : '') : '<p>還沒有留言，來當第一個吧！</p>'; };
  const drawBoard = () => {
    box.innerHTML = `<div class="board"><div class="notes"><p>讀取留言中…</p></div>${user ? `<form>${me()}<label for="bt">想說的話</label><textarea id="bt" rows="3" maxlength="100" required placeholder="最多 100 個字，請不要寫出同學的名字"></textarea><fieldset><legend>公開時要顯示名字嗎？</legend><label class="pick"><input type="radio" name="who" value="hide" checked>不顯示，寫成「一位同學」</label><label class="pick"><input type="radio" name="who" value="show">顯示「${esc(claims.name)}」</label></fieldset><button class="play">送出留言</button><output></output><p>不管選哪一個，老師都看得到你的名字。老師看過之後，留言才會公開。</p></form>` : loginBox('登入後就能留言和按愛心。')}</div>`;
    if (notes) drawList();
  };
  const loadNotes = async () => { const { F, db } = fb;
    const s = await F.getDocs(F.query(F.collection(db, 'board'), F.orderBy('at', 'desc'), F.limit(60)));
    notes = s.docs.map(d => ({ id: d.id, ...d.data() })); };
  const loadLikes = async () => { if (!user || !notes) return; const { F, db } = fb, uid = user.uid;
    const show = notes.slice(page * PAGE, page * PAGE + PAGE).filter(n => !(n.id in liked));
    await Promise.all(show.map(async n => { const on = (await F.getDoc(F.doc(db, 'board', n.id, 'likes', uid))).exists(); if (user?.uid === uid) liked[n.id] = on; }));
    if (show.length && tab === 'board') drawList(); };
  const draw = () => { if (tab === 'feedback') drawFeedback(); else { drawBoard(); loadLikes().catch(() => {}); } };

  const like = async id => { const { F, db } = fb;
    if (!user) { tip = '要先登入，才能按愛心喔！'; return draw(); }
    const b = F.doc(db, 'board', id), l = F.doc(db, 'board', id, 'likes', user.uid);
    const r = await F.runTransaction(db, async t => { const [n, mine] = [await t.get(b), await t.get(l)], on = !mine.exists(), likes = n.data().likes + (on ? 1 : -1);
      on ? t.set(l, { at: F.serverTimestamp() }) : t.delete(l); t.update(b, { likes }); return { on, likes }; });
    liked[id] = r.on; notes.find(n => n.id === id).likes = r.likes; drawList(); };

  const send = async f => { const { F, db } = fb, out = f.querySelector('output'), area = f.querySelector('textarea'), btn = f.querySelector('.play'), text = area.value.trim();
    if (!text) { out.textContent = '還沒有寫內容喔！'; return; }
    btn.disabled = true; out.textContent = '送出中…';
    const who = { uid: user.uid, name: claims.name || '', email: claims.email, text, at: F.serverTimestamp() };
    try {
      if (tab === 'feedback') await F.addDoc(F.collection(db, 'feedback'), { ...who, game: f.querySelector('#fg').value });
      else await F.addDoc(F.collection(db, 'notes'), { ...who, show: f.elements.who.value === 'show' });
      area.value = ''; out.textContent = tab === 'feedback' ? '收到了，謝謝你告訴老師！' : '收到了！老師看過之後就會公開。';
    } catch (e) { console.warn(e); out.textContent = '沒有送出成功，請檢查網路後再試一次。你寫的內容還在。'; }
    btn.disabled = false; };

  addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !box?.contains(b)) return;
    if (b.dataset.do === 'in') { tip = ''; signIn(); }
    if (b.dataset.do === 'out') fb.U.signOut(fb.auth);
    if (b.dataset.page) { page += +b.dataset.page; drawList(); loadLikes().catch(() => {}); }
    if (b.dataset.like) { b.disabled = true; like(b.dataset.like).catch(e => { console.warn(e); b.disabled = false; }); } });
  addEventListener('submit', e => { if (box?.contains(e.target)) { e.preventDefault(); send(e.target); } });

  return { async open(t, el, list) {
    tab = t; box = el; games = list; tip = ''; page = 0; notes = null; box.innerHTML = '<p>連線中…</p>';
    try { await connect(); if (box !== el) return; draw();
      if (t === 'board') { await loadNotes(); if (box === el) { drawList(); loadLikes().catch(() => {}); } }
    } catch (e) { console.warn(e); if (box === el) (el.querySelector('.notes') || el).innerHTML = '<p>現在連不上，請檢查網路，再重新整理頁面。</p>'; }
  } };
})();
