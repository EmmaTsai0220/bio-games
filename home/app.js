{
const $ = s => document.querySelector(s);
const VOLS = [...new Set(CHAPTERS.map(c => c.vol))];
const chip = t => `<a class="chip ${t}" href="#tag-${t}">${TAGS[t].name}</a>`;
const count = t => Object.values(GAMES).filter(g => g.tags.includes(t)).length;
// 遊戲在哪一冊哪一章，例如「第一冊 CH3～CH5」
const where = id => { const c = CHAPTERS.filter(c => c.games.includes(id)); return c[0].vol + ' ' + c[0].no + (c.length > 1 ? '～' + c.at(-1).no : ''); };
const poster = id => { const g = GAMES[id];
  return `<article class="poster"><a class="go" href="${g.url}"><img src="home/img/${g.img}" alt="${g.name}的開頭畫面"><h3>${g.name}${g.sub ? `<small>${g.sub}</small>` : ''}</h3><p>${g.desc}</p></a><div class="tags">${g.tags.map(chip).join('')}</div><a class="play" href="${g.url}">開始玩</a></article>`; };

// 粉筆畫（裝飾用）：side 在左邊選單下面、top 在標題右邊、main 在海報右邊
const art = (id, at) => `<img class="art ${at}" src="home/img/chalk/${id}-${at}.webp" alt="">`;
const head = (text, id = 'home') => `<div class="head"><h2>${text}</h2>${art(id, 'top')}</div>`;
const home = () => `${head('想怎麼玩？')}<div class="ways">${Object.keys(TAGS).map(t => `<a class="way ${t}" href="#tag-${t}"><b>${TAGS[t].name}</b><span>${TAGS[t].tip}</span><i>${count(t)} 個遊戲</i></a>`).join('')}<p>也可以從左邊選章節，找這一章的遊戲。</p></div>`;
const chapter = c => `${head(c.no + ' ' + c.name, c.id)}<div class="posters n${c.games.length}">${c.games.map(poster).join('') || '<p class="soon">這一章的遊戲還在準備中。<br>先看看黑板上的重點吧！</p>'}${c.games.length < 3 ? art(c.id, 'main') : ''}</div>`;
const byTag = t => `${head(TAGS[t].name + `<small>${TAGS[t].tip}</small>`)}<div class="mini ${count(t) > 6 ? 'many' : ''}">${Object.keys(GAMES).filter(k => GAMES[k].tags.includes(t)).map(k => { const g = GAMES[k]; return `<a class="row" href="${g.url}"><img src="home/img/${g.img}" alt=""><div><small>${where(k)}</small><h3>${g.name}</h3><p>${g.sub || g.desc}</p></div></a>`; }).join('')}</div>`;

// ── 關於與留言（登入、留言、愛心、回饋在 board.js）
const TABS = { about: '簡介', feedback: '問題回饋', board: '留言板' };
const about = tab => `${head('關於與留言')}<div class="panel"><nav>${Object.keys(TABS).map(k => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${TABS[k]}</a>`).join('')}</nav><div id="tab">${tab === 'about' ? `<div class="intro"><p>我是 Emma老師，在國中教生物。</p><p>這裡的遊戲都是照課本章節設計的。你可以先玩再上課，也可以在考前用來複習。</p><p>選一個章節，挑一款遊戲，開始吧！</p></div>` : ''}</div></div>`;

let vol = VOLS[0];
const show = () => { const h = location.hash.slice(1) || 'home', c = CHAPTERS.find(x => x.id === h), t = h.startsWith('tag-') && TAGS[h.slice(4)] ? h.slice(4) : '';
  if (c) vol = c.vol;
  const isHome = !c && !t && !TABS[h], cur = on => on ? 'aria-current="page"' : '';
  $('#app').innerHTML = `<header><h1><a href="#home">${SITE}</a></h1><div class="vols">${VOLS.map(v => `<a href="#${CHAPTERS.find(x => x.vol === v).id}" ${cur(v === vol)}>${v}</a>`).join('')}</div></header>
<nav class="side"><a href="#home" ${cur(isHome || t)}>首頁</a>${CHAPTERS.filter(x => x.vol === vol).map(x => `<a href="#${x.id}" ${cur(x === c)}>${x.no}<small>${x.name}</small></a>`).join('')}${art(c ? c.id : 'home', 'side')}<a href="#about" ${cur(TABS[h])}>關於與留言</a></nav>
<main>${c ? chapter(c) : t ? byTag(t) : TABS[h] ? about(h) : home()}</main>`;
  document.body.style.setProperty('--c', c ? c.c : '#2f6b3f');
  if (h === 'feedback' || h === 'board') Board.open(h, $('#tab'), Object.keys(GAMES).map(k => [k, where(k) + '｜' + GAMES[k].name]));
  scrollTo(0, 0); };
addEventListener('hashchange', show);
show();
}
