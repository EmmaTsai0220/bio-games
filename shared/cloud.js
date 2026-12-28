/* 生物教學遊戲：共用雲端模組（登入、存檔同步、排行榜）
 * 用法（一般 <script> 即可，不需 type="module"）：
 *   <script src="../shared/cloud.js"></script>
 *   BioCloud.init('neuro');                       // 遊戲代號：neuro / clinic / growth / 以後的新遊戲
 *   const r = await BioCloud.start({ local, merge }); // 沒登入就跳登入視窗，回傳 { who, data }（已合併本機與雲端）
 *   BioCloud.save(data);                          // 自動合併連續存檔，離線時會排隊稍後上傳
 *   BioCloud.submitScore(score, tie);             // 只有比雲端紀錄更好才更新
 *   BioCloud.showBoard();                         // 跳出排行榜（本班／全年級）
 * 所有函式在離線或 Firebase 載入失敗時都不會丟錯，遊戲照常用本機存檔。
 */
(function () {
  'use strict';

  /* ---------- 設定（老師可改） ---------- */
  var CONFIG = {
    firebase: {
      apiKey: 'AIzaSyBxdU9sa_5FAJPRnti0uh4fgcWZ5Azltt8',
      authDomain: 'bio-games-c2ebf.firebaseapp.com',
      projectId: 'bio-games-c2ebf',
      storageBucket: 'bio-games-c2ebf.firebasestorage.app',
      messagingSenderId: '912168259075',
      appId: '1:912168259075:web:8fe894143d04d35369c836'
    },
    sdk: 'https://www.gstatic.com/firebasejs/13.5.0/',
    // 學校清單：id 只能用英文小寫與數字，設定後不要再改
    schools: [
      { id: 'syjhs', name: '臺北市立雙園國中' }
    ],
    boardSize: 30
  };

  var WHO_KEY = 'biocloud.who';
  var game = null, fb = null, loading = null, saveTimer = null, pending = null;

  /* ---------- 小工具 ---------- */
  function readWho() { try { return JSON.parse(localStorage.getItem(WHO_KEY)) || null; } catch (e) { return null; } }
  function writeWho(w) { try { w ? localStorage.setItem(WHO_KEY, JSON.stringify(w)) : localStorage.removeItem(WHO_KEY); } catch (e) {} }
  function sidOf(w) { return w.school + '_' + w.cls + '_' + (w.seat < 10 ? '0' : '') + w.seat; }
  function labelOf(w) { return w.cls + ' - ' + w.surname + '同學'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function schoolName(id) { for (var i = 0; i < CONFIG.schools.length; i++) if (CONFIG.schools[i].id === id) return CONFIG.schools[i].name; return id; }

  /* ---------- 載入 Firebase（第一次用到時才載） ---------- */
  function connect() {
    if (fb) return Promise.resolve(fb);
    if (loading) return loading;
    loading = Promise.all([
      import(CONFIG.sdk + 'firebase-app.js'),
      import(CONFIG.sdk + 'firebase-auth.js'),
      import(CONFIG.sdk + 'firebase-firestore.js')
    ]).then(function (m) {
      var A = m[0], U = m[1], F = m[2];
      var app = A.initializeApp(CONFIG.firebase);
      var db;
      try {
        db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
      } catch (e) { db = F.getFirestore(app); }
      var auth = U.getAuth(app);
      return (auth.currentUser ? Promise.resolve() : U.signInAnonymously(auth)).then(function () {
        fb = { F: F, db: db, auth: auth };
        return fb;
      });
    }).catch(function (e) { loading = null; console.warn('[BioCloud] 無法連線', e); throw e; });
    return loading;
  }

  /* ---------- 登入 ---------- */
  // 回傳 { ok:true, who } 或 { ok:false, msg }
  function login(input) {
    var w = {
      school: String(input.school || ''),
      cls: String(input.cls || '').trim(),
      seat: parseInt(input.seat, 10),
      surname: String(input.surname || '').trim()
    };
    if (!/^[a-z0-9]{1,20}$/.test(w.school)) return Promise.resolve({ ok: false, msg: '請選擇學校' });
    if (!/^[1-9]\d{2}$/.test(w.cls)) return Promise.resolve({ ok: false, msg: '班級請輸入三位數字，例如 701' });
    if (!(w.seat >= 1 && w.seat <= 60)) return Promise.resolve({ ok: false, msg: '座號請輸入 1 到 60' });
    if (!/^[一-鿿]{1,2}$/.test(w.surname)) return Promise.resolve({ ok: false, msg: '姓氏請輸入一到兩個中文字' });
    var sid = sidOf(w);
    return connect().then(function (c) {
      var ref = c.F.doc(c.db, 'students', sid);
      return c.F.getDoc(ref).then(function (snap) {
        if (snap.exists()) {
          if (snap.data().surname !== w.surname) return { ok: false, msg: '這個班級座號已經有人用不同的姓氏登入過。請確認班級、座號有沒有打錯，或請老師協助。' };
          return { ok: true };
        }
        return c.F.setDoc(ref, { school: w.school, cls: w.cls, grade: w.cls.charAt(0), seat: w.seat, surname: w.surname, createdAt: c.F.serverTimestamp() })
          .then(function () { return { ok: true }; });
      });
    }).then(function (r) {
      if (r.ok) { writeWho(w); r.who = w; }
      return r;
    }).catch(function () { return { ok: false, msg: '連不上網路，請確認平板有連上網路再試一次。' }; });
  }

  /* ---------- 存檔 ---------- */
  function loadSave() {
    var w = readWho(); if (!w || !game) return Promise.resolve(null);
    return connect().then(function (c) {
      return c.F.getDoc(c.F.doc(c.db, 'students', sidOf(w), 'saves', game));
    }).then(function (snap) {
      if (!snap.exists()) return null;
      var d = snap.data();
      return { data: JSON.parse(d.json), updatedAt: d.clientAt || 0 };
    }).catch(function (e) { console.warn('[BioCloud] 讀取存檔失敗', e); return null; });
  }

  function flush() {
    saveTimer = null;
    var w = readWho(), data = pending; pending = null;
    if (!w || !game || data == null) return Promise.resolve(false);
    var json = JSON.stringify(data);
    if (json.length > 200000) { console.warn('[BioCloud] 存檔太大，略過'); return Promise.resolve(false); }
    return connect().then(function (c) {
      return c.F.setDoc(c.F.doc(c.db, 'students', sidOf(w), 'saves', game), {
        game: game, surname: w.surname, json: json, clientAt: Date.now(), updatedAt: c.F.serverTimestamp()
      });
    }).then(function () { return true; }).catch(function (e) { console.warn('[BioCloud] 上傳存檔失敗', e); return false; });
  }

  function save(data) {
    var w = readWho(); if (!w) return;
    if (data && typeof data === 'object') { data.__owner = sidOf(w); data.__t = Date.now(); }
    pending = data;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 1500);
  }
  window.addEventListener('pagehide', function () { if (saveTimer) { clearTimeout(saveTimer); flush(); } });

  /* ---------- 排行榜 ---------- */
  function submitScore(score, tie, force) {   // force：換了計分方式時，直接蓋掉舊紀錄
    var w = readWho(); if (!w || !game) return Promise.resolve(false);
    score = Math.max(0, Math.round(Number(score) || 0)); tie = Math.max(0, Math.round(Number(tie) || 0));
    var sid = sidOf(w);
    return connect().then(function (c) {
      var ref = c.F.doc(c.db, 'scores', game + '__' + sid);
      return c.F.getDoc(ref).then(function (snap) {
        var old = snap.exists() ? snap.data() : null;
        if (!force && old && (old.score > score || (old.score === score && old.tie >= tie))) return false;
        return c.F.setDoc(ref, {
          game: game, sid: sid, school: w.school, cls: w.cls, grade: w.cls.charAt(0),
          surname: w.surname, label: labelOf(w), score: score, tie: tie, at: Date.now()
        }).then(function () { return true; });
      });
    }).catch(function (e) { console.warn('[BioCloud] 上傳分數失敗', e); return false; });
  }

  // scope：'class' 本班、'grade' 全年級。回傳 [{ rank, label, score, tie, me }]
  function board(scope) {
    var w = readWho(); if (!w || !game) return Promise.resolve([]);
    return connect().then(function (c) {
      var F = c.F, col = F.collection(c.db, 'scores'), q;
      if (scope === 'grade') {
        q = F.query(col, F.where('game', '==', game), F.where('school', '==', w.school), F.where('grade', '==', w.cls.charAt(0)),
          F.orderBy('score', 'desc'), F.limit(CONFIG.boardSize * 2));
      } else {
        q = F.query(col, F.where('game', '==', game), F.where('school', '==', w.school), F.where('cls', '==', w.cls));
      }
      return F.getDocs(q);
    }).then(function (qs) {
      var me = sidOf(w), rows = [];
      qs.forEach(function (d) { var x = d.data(); rows.push({ label: x.label, score: x.score, tie: x.tie || 0, at: x.at || 0, me: x.sid === me }); });
      rows.sort(function (a, b) { return b.score - a.score || b.tie - a.tie || a.at - b.at; });
      rows.forEach(function (r, i) { r.rank = i + 1; }); // 同分同星時，先達成的排前面
      var top = rows.slice(0, CONFIG.boardSize), mine = rows.filter(function (r) { return r.me; })[0];
      if (mine && top.indexOf(mine) < 0) top.push(mine);
      return top;
    });
  }

  /* ---------- 介面（登入視窗、排行榜視窗） ---------- */
  // 顏色與字型用 CSS 變數，各遊戲在自己的 style.css 設定 --bc-* 就能換成遊戲風格（沒設定時是白底藍按鈕）
  var CSS = '.bc-ov{position:fixed;inset:0;background:var(--bc-scrim,rgba(10,15,30,.55));display:flex;align-items:center;justify-content:center;z-index:99999;font-family:var(--bc-font,"Noto Sans TC",system-ui,sans-serif);padding:16px}' +
    '.bc-card{background:var(--bc-bg,#fff);color:var(--bc-ink,#1d2433);border:var(--bc-border,0);border-radius:var(--bc-radius,18px);padding:24px;width:min(420px,100%);max-height:90vh;overflow:auto;box-shadow:var(--bc-shadow,0 12px 40px rgba(0,0,0,.25))}' +
    '.bc-card h2{margin:0 0 6px;font-size:22px;color:var(--bc-title,inherit)}.bc-card p{margin:0 0 14px;color:var(--bc-sub,#5b6475);font-size:15px;line-height:1.5}' +
    '.bc-card label{display:block;font-size:15px;font-weight:700;margin:12px 0 6px}' +
    '.bc-card input,.bc-card select{width:100%;box-sizing:border-box;font-size:20px;padding:10px 12px;border:2px solid var(--bc-line,#cfd6e4);border-radius:calc(var(--bc-radius,18px) * .55);background:var(--bc-input,#fff);color:inherit}' +
    '.bc-card input::placeholder{color:var(--bc-sub,#8a93a5);opacity:.7}' +
    '.bc-row{display:flex;gap:10px}.bc-row>div{flex:1}' +
    '.bc-btn{display:block;width:100%;margin-top:18px;font:inherit;font-size:19px;font-weight:700;padding:13px;border:0;border-radius:calc(var(--bc-radius,18px) * .66);background:var(--bc-btn-bg,var(--bc-accent,#2f6fed));color:var(--bc-accent-ink,#fff);cursor:pointer}' +
    '.bc-btn:disabled{opacity:.6}.bc-ghost{background:none;color:var(--bc-sub,#5b6475);font-weight:500;margin-top:8px;font-size:16px}' +
    '.bc-err{color:var(--bc-err,#c62828);font-size:15px;margin-top:10px;min-height:1em}' +
    '.bc-tabs{display:flex;gap:8px;margin:10px 0}.bc-tabs button{flex:1;font:inherit;font-size:16px;padding:9px;border-radius:10px;border:2px solid var(--bc-line,#cfd6e4);background:var(--bc-input,#fff);color:inherit;cursor:pointer}' +
    '.bc-tabs button.on{background:var(--bc-accent,#2f6fed);border-color:var(--bc-accent,#2f6fed);color:var(--bc-accent-ink,#fff)}' +
    '.bc-list{list-style:none;margin:0;padding:0}.bc-list li{display:flex;align-items:center;gap:10px;padding:9px 6px;border-bottom:1px solid var(--bc-line,#eef1f6);font-size:17px}' +
    '.bc-list li.me{background:var(--bc-me,#fff6d6);border-radius:8px;font-weight:700}.bc-rk{width:2.2em;text-align:center;font-weight:900;color:var(--bc-accent,#2f6fed)}' +
    '.bc-nm{flex:1}.bc-sc{font-weight:900}' +
    '.bc-badge{display:inline-flex;align-items:center;gap:8px;font-size:15px;font-weight:700}' +
    '.bc-chip{font:inherit;font-size:16px;font-weight:700;line-height:1.2;white-space:nowrap;min-height:44px;padding:8px 16px;border-radius:999px;border:2px solid currentColor;background:transparent;color:inherit;cursor:pointer}';
  function addCSS() { if (!document.getElementById('bc-css')) { var st = document.createElement('style'); st.id = 'bc-css'; st.textContent = CSS; document.head.appendChild(st); } }
  function overlay(html) {
    addCSS();
    var ov = document.createElement('div'); ov.className = 'bc-ov'; ov.innerHTML = '<div class="bc-card">' + html + '</div>';
    document.body.appendChild(ov); return ov;
  }

  // 顯示登入視窗。回傳 who，或按「先不登入」時回傳 null
  function showLogin(opts) {
    opts = opts || {};
    var last = readWho() || {};
    var schoolOpts = CONFIG.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === last.school ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('');
    var ov = overlay('<h2>' + esc(opts.title || '登入存檔') + '</h2>' +
      '<p>登入後，換平板也能接著玩' + (opts.board ? '，成績也會登上排行榜（只顯示「班級 - 姓氏同學」）' : '') + '。</p>' +
      (CONFIG.schools.length > 1 ? '<label>學校</label><select id="bc-school">' + schoolOpts + '</select>' : '') +
      '<div class="bc-row"><div><label>班級</label><input id="bc-cls" inputmode="numeric" maxlength="3" placeholder="701" value="' + esc(last.cls || '') + '"></div>' +
      '<div><label>座號</label><input id="bc-seat" inputmode="numeric" maxlength="2" placeholder="5" value="' + esc(last.seat || '') + '"></div></div>' +
      '<label>姓氏</label><input id="bc-sur" maxlength="2" placeholder="王" value="' + esc(last.surname || '') + '">' +
      '<div class="bc-err"></div><button class="bc-btn" id="bc-go">登入</button>' +
      (opts.allowSkip === false ? '' : '<button class="bc-btn bc-ghost" id="bc-skip">先不登入，只存在這台平板</button>'));
    return new Promise(function (resolve) {
      var $ = function (s) { return ov.querySelector(s); };
      var go = $('#bc-go');
      go.onclick = function () {
        go.disabled = true; go.textContent = '登入中…'; $('.bc-err').textContent = '';
        login({ school: $('#bc-school') ? $('#bc-school').value : CONFIG.schools[0].id, cls: $('#bc-cls').value, seat: $('#bc-seat').value, surname: $('#bc-sur').value })
          .then(function (r) {
            if (r.ok) { ov.remove(); resolve(r.who); return; }
            $('.bc-err').textContent = r.msg; go.disabled = false; go.textContent = '登入';
          });
      };
      var sk = $('#bc-skip'); if (sk) sk.onclick = function () { ov.remove(); resolve(null); };
    });
  }

  function ensureLogin(opts) {
    var w = readWho();
    return w ? Promise.resolve(w) : showLogin(opts);
  }

  function showBoard(opts) {
    opts = opts || {};
    var w = readWho();
    if (!w) return showLogin({ board: true }).then(function (x) { return x ? showBoard(opts) : null; });
    var unit = opts.unit || '分';
    var ov = overlay('<h2>' + esc(opts.title || '排行榜') + '</h2><p>' + esc(opts.note || '') + '</p>' +
      '<div class="bc-tabs"><button data-s="class" class="on">本班 ' + esc(w.cls) + '</button><button data-s="grade">全年級</button></div>' +
      '<ul class="bc-list"><li>載入中…</li></ul><button class="bc-btn" id="bc-close">關閉</button>');
    var list = ov.querySelector('.bc-list');
    function draw(scope) {
      list.innerHTML = '<li>載入中…</li>';
      board(scope).then(function (rows) {
        list.innerHTML = rows.length ? rows.map(function (r) {
          return '<li class="' + (r.me ? 'me' : '') + '"><span class="bc-rk">' + r.rank + '</span><span class="bc-nm">' + esc(r.label) + (r.me ? '（你）' : '') + '</span><span class="bc-sc">' + (opts.fmt ? esc(opts.fmt(r.score, r.tie)) : r.score + ' ' + esc(unit)) + '</span></li>';
        }).join('') : '<li>還沒有人上榜，快來搶第一！</li>';
      }).catch(function () { list.innerHTML = '<li>連不上網路，請稍後再試。</li>'; });
    }
    ov.querySelectorAll('.bc-tabs button').forEach(function (b) {
      b.onclick = function () { ov.querySelectorAll('.bc-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(b.dataset.s); };
    });
    ov.querySelector('#bc-close').onclick = function () { ov.remove(); };
    draw('class');
    return Promise.resolve(w);
  }

  function logout() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    pending = null; writeWho(null);
  }

  /* ---------- 開場：登入＋決定用本機還是雲端存檔 ----------
   * opts.local：這台平板目前的存檔物件（沒有就 null）
   * opts.merge(local, cloud)：兩邊都有時怎麼合併；沒給就取較新的一份
   * 回傳 { who, data }。data 會標上 __owner，換人登入時不會誤用前一位同學的本機存檔。 */
  function start(opts) {
    opts = opts || {};
    var local = opts.local || null;
    return ensureLogin(opts).then(function (w) {
      if (!w) return { who: null, data: local };
      var sid = sidOf(w);
      var mine = local && (!local.__owner || local.__owner === sid) ? local : null;
      return loadSave().then(function (cloud) {
        var data;
        if (cloud && mine) data = opts.merge ? opts.merge(mine, cloud.data) : ((cloud.updatedAt || 0) > (mine.__t || 0) ? cloud.data : mine);
        else data = cloud ? cloud.data : mine;
        if (data && typeof data === 'object') data.__owner = sid;
        return { who: w, data: data };
      });
    });
  }

  // 換人：登出、清掉這台平板上指定的本機存檔，重新整理頁面
  function switchUser(localKeys) {
    var go = function () {
      logout();
      (localKeys || []).forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      location.reload();
    };
    if (saveTimer) { clearTimeout(saveTimer); flush().then(go, go); } else go();
  }

  // 小標籤：「701 - 王同學・換人」，放在遊戲畫面角落
  function badge(localKeys) {
    addCSS();
    var w = readWho(); var b = document.createElement('span');
    b.className = 'bc-badge';
    if (w) {
      b.innerHTML = '<span>' + esc(labelOf(w)) + '</span>';
      var x = document.createElement('button'); x.type = 'button'; x.textContent = '換人';
      x.className = 'bc-chip';
      x.onclick = function () { if (confirm('要換另一位同學登入嗎？目前的進度已經存到雲端。')) switchUser(localKeys); };
      b.appendChild(x);
    } else {
      var y = document.createElement('button'); y.type = 'button'; y.textContent = '登入存檔';
      y.className = 'bc-chip';
      y.onclick = function () { switchUser([]); };
      b.appendChild(y);
    }
    return b;
  }

  window.BioCloud = {
    init: function (id) { game = String(id); },
    who: readWho,
    label: function () { var w = readWho(); return w ? labelOf(w) : ''; },
    schoolName: schoolName,
    login: login, logout: logout, ensureLogin: ensureLogin, showLogin: showLogin,
    start: start, switchUser: switchUser, badge: badge,
    loadSave: loadSave, save: save, flush: function () { if (saveTimer) clearTimeout(saveTimer); return flush(); },
    submitScore: submitScore, board: board, showBoard: showBoard,
    config: CONFIG
  };
})();
