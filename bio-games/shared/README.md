# 排行榜與跨平板存檔：設定說明

## repo 結構（三個遊戲要放在同一層）
```
bio-games/
  shared/cloud.js        ← 三個遊戲共用的登入、存檔、排行榜（Firebase 設定與學校清單在最上面）
  shared/firestore.rules ← 資料庫安全規則（貼到 Firebase 主控台）
  teacher/index.html     ← 老師頁
  neuro/  clinic/  growth/
```
遊戲用 `../shared/cloud.js` 載入共用模組，所以 growth 也要放在 bio-games 裡面。

## Firebase 主控台要做的事（只要一次）
1. **安全規則**：Firestore →「規則」，把 `firestore.rules` 全部貼上，老師信箱已經填好，按「發布」。
2. **全年級排行榜索引**：Firestore →「索引」→「複合」→「建立索引」
   - 集合 ID：`scores`
   - 欄位：`game` 遞增、`school` 遞增、`grade` 遞增、`score` 遞減
   - 查詢範圍：集合
3. **授權網域**：Authentication →「設定」→「授權網域」加入 `<帳號>.github.io`。

## 新增學校
改 `cloud.js` 最上面的 `schools`，例如 `{ id: 'xyjhs', name: '某某國中' }`。id 只能用英文小寫與數字，設定後不要再改。只有一所學校時，登入畫面不會出現學校選單。

## 以後加新遊戲
```html
<script src="../shared/cloud.js"></script>
```
```js
BioCloud.init('新遊戲代號');
BioCloud.start({ local: 本機存檔, title: '登入○○' }).then(r => { /* r.data 是要用的存檔 */ });
BioCloud.save(存檔物件);              // 每次存檔時呼叫
BioCloud.submitScore(分數, 同分比較值); // 要排行榜才需要
BioCloud.showBoard({ title: '○○排行榜', unit: '分' });
```
老師頁的遊戲清單在 `teacher/index.html` 的 `GAMES`。

## 存了什麼
- `students/{學校_班級_座號}`：學校、班級、年級、座號、姓氏
- `students/{…}/saves/{遊戲}`：遊戲進度
- `scores/{遊戲}__{學校_班級_座號}`：排行榜分數，顯示為「班級 - 姓氏同學」

不收姓名、生日、Email。學年結束時可在老師頁按班級一鍵刪除。
