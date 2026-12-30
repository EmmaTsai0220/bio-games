// 網站內容都在這裡：網站名稱、標籤、遊戲、章節。新增遊戲時，在 GAMES 加一筆，再把代號放進 CHAPTERS。
const SITE = 'Emma老師的玩物生智';
const TAGS = {
  self:   { name: '自學', tip: '第一次學也能自己玩，有說明和提示' },
  review: { name: '單章複習', tip: '學完一章，檢查這一章懂了沒' },
  cross:  { name: '跨章節', tip: '把好幾章的概念串在一起' },
  class:  { name: '全班一起玩', tip: '需要老師帶領，或和同學一起玩' },
  inquiry:{ name: '探究與實作', tip: '像科學家一樣做實驗、分析數據' }
};
const OLD = 'https://emma-tsai-bio.github.io/', NEW = 'https://emmatsai0220.github.io/';
const GAMES = {
  cell:    { name: '細胞探險家', desc: '認識細胞的構造，再組裝出不同的細胞', url: NEW + 'Cell-Structure/', img: 'cell.jpg', tags: ['self', 'review'] },
  digest:  { name: '黃金地下城', sub: '魔法屎的考驗', desc: '闖過消化道的每一站，認識消化作用', url: OLD + 'digestive-system/', img: 'digest.jpg', tags: ['self', 'review', 'inquiry'] },
  neuro:   { name: '神經遊樂園', desc: '逛攤位、玩小遊戲，認識神經系統', url: NEW + 'bio-games/neuro/', img: 'neuro.jpg', tags: ['self', 'review'] },
  clinic:  { name: '怪病診療室', desc: '當院長幫病人檢查，找出生病的原因', url: NEW + 'bio-games/clinic/', img: 'clinic.jpg', tags: ['self', 'review'] },
  growth:  { name: '轉大人任務', desc: '從出生到成年，闖過人生的每一關', url: NEW + 'bio-games/growth/', img: 'growth.jpg', tags: ['self', 'cross'] },
  division:{ name: '生殖與遺傳大挑戰', desc: '環境一直改變，讓你的族群活下去', url: OLD + 'cell-division-and-reproduction/', img: 'division.jpg', tags: ['class', 'cross'] },
  pods:    { name: '孟德爾豆莢顏色實驗室', desc: '下一代的豆莢會是什麼顏色？', url: OLD + 'Mendel-Pod-Color-Lab/', img: 'pods.jpg', tags: ['self'] },
  peas:    { name: '孟德爾的豌豆之謎', desc: '種豌豆，解開高莖和矮莖的祕密', url: OLD + 'mendel-peas/', img: 'peas.jpg', tags: ['self', 'inquiry'] },
  mutation:{ name: '突變危機', sub: '皮皮生存戰', desc: '這個突變，會不會傳給下一代？', url: OLD + 'Mutation-Island-Survival/', img: 'mutation.jpg', tags: ['class'] },
  taxonomy:{ name: '猜猜我是誰', sub: '五界大探索', desc: '看線索，猜出是哪一種生物', url: OLD + 'Taxonomic-Detectives/', img: 'taxonomy.jpg', tags: ['review', 'class'] },
  eco:     { name: '台灣生態調查員', desc: '用三種方法，估算野生生物的數量', url: OLD + 'taiwan-eco-survey/', img: 'eco.jpg', tags: ['self', 'inquiry'] },
  ocean:   { name: '海洋生態食物鏈', desc: '連出食物網，再和同學對戰', url: OLD + 'ocean-foodweb/', img: 'ocean.jpg', tags: ['class'] }
};
// c：章節主色；每章的粉筆畫是 home/img/chalk/ 裡的 章節代號-main、-side、-top
const CHAPTERS = [
  { id: 'v1ch1', vol: '第一冊', no: 'CH1', name: '細胞的構造', c: '#2f7d5b', games: ['cell'] },
  { id: 'v1ch2', vol: '第一冊', no: 'CH2', name: '生物獲得養分的方式', c: '#a35a12', games: ['digest'] },
  { id: 'v1ch3', vol: '第一冊', no: 'CH3', name: '生物的運輸與防禦', c: '#b8404a', games: [] },
  { id: 'v1ch4', vol: '第一冊', no: 'CH4', name: '生物的協調作用', c: '#5b4bb0', games: ['neuro', 'clinic', 'growth'] },
  { id: 'v1ch5', vol: '第一冊', no: 'CH5', name: '生物的恆定性', c: '#26709c', games: ['growth'] },
  { id: 'v2ch1', vol: '第二冊', no: 'CH1', name: '細胞分裂與生殖', c: '#b03a70', games: ['division'] },
  { id: 'v2ch2', vol: '第二冊', no: 'CH2', name: '遺傳', c: '#4b7a1f', games: ['pods', 'peas', 'mutation'] },
  { id: 'v2ch3', vol: '第二冊', no: 'CH3', name: '演化與分類', c: '#8a5a24', games: ['taxonomy'] },
  { id: 'v2ch4', vol: '第二冊', no: 'CH4', name: '生物與環境', c: '#1f7486', games: ['eco', 'ocean'] }
];
// 從 Google 姓名猜姓氏；猜不出來（英文名、帶學校名的帳號）就回傳空字串，老師頁會改用「匿名＋編號」
const TWO = ['歐陽', '司馬', '上官', '諸葛', '東方', '皇甫', '尉遲', '公孫', '令狐', '司徒', '夏侯', '張簡', '范姜'];
const surname = n => { const p = String(n || '').match(/[\u4e00-\u9fff]+/g) || [], one = p.length === 2 && (p[1].length === 1 || TWO.includes(p[1])) ? p[1] : p[0];
  if (!one || p.length > 2 || one.length > 4) return '';
  return (TWO.includes(one.slice(0, 2)) ? one.slice(0, 2) : one[0]) + '同學'; };
// 送出時間，一律用台灣時間，例如 2026/12/30 22:47
const when = t => t ? new Date(t.toMillis()).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : '';
