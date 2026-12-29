/* 怪病診療室 改版：經營玩法用的資料（老師可以改這裡的數字） */
window.V2 = {
  dayLength: 300,          // 一天幾秒
  arriveFirst: 40,         // 第一天最多幾秒來一位
  arriveMin: 25,           // 最快幾秒來一位
  arriveStep: 3,           // 每過一天少幾秒
  maxInClinic: 5,          // 診所裡最多同時幾位病人
  patienceTime: 120,       // 耐心從滿到空要幾秒（一直等的情況）
  stepBonus: 10,           // 每走到一個站點，耐心回復多少
  mistakeCost: 25,         // 做錯扣多少耐心（滿分 100）
  treatTime: 40,
  pharmTime: 15,
  regTime: 5,              // 服務台掛號要幾秒
  payTime: 3,              // 服務台繳費要幾秒           // 藥師給一個人藥要幾秒           // 治療幾秒
  fee: 300, precisionTip: 100, treatTip: 100, testCost: 50, quizBonus: 50,
  startMoney: 500,
  hints: 0,                // 前幾位病人有答案提示（Emma：不要給答案提示）

  depts: { neuro: "神經科", endo: "內分泌科" },

  rooms: { neuroLab: "神經檢查室", bloodLab: "抽血檢驗室" },
  tests: {
    pupil:   { name: "瞳孔照光", room: "neuroLab", basic: true },
    ruler:   { name: "反應測驗（接尺）", room: "neuroLab", basic: true },
    breath:  { name: "酒測", room: "neuroLab", basic: true },
    sense:   { name: "感覺與動作測試", room: "neuroLab", basic: true },
    memory:  { name: "記憶與定向力測驗", room: "neuroLab", basic: true },
    hearing: { name: "聽力檢查", room: "neuroLab", basic: true },
    emg:     { name: "神經與肌肉電訊號檢查", room: "neuroLab", basic: true },
    xray:    { name: "X 光", room: "neuroLab", price: 3000 },
    scan:    { name: "腦部掃描", room: "neuroLab", price: 5000 },
    glucose: { name: "血糖檢驗", room: "bloodLab", basic: true },
    height:  { name: "身高成長曲線", room: "bloodLab", basic: true },
    hormone: { name: "激素檢驗", room: "bloodLab", price: 5000 },
    calcium: { name: "血鈣檢驗", room: "bloodLab", price: 3000 },
    heart:   { name: "心跳監測", room: "bloodLab", price: 3000 },
    puberty: { name: "青春期發育檢查", room: "bloodLab", price: 4000 }
  },


  /* 沒有特別設定的病人做這項檢查，就顯示「正常」的結果（正常也是線索，可以用來排除） */
  normal: {
    pupil:   { type: "pupil", patient: "normal", title: "瞳孔照光檢查", say: "照光時瞳孔正常縮小：腦幹的反射正常。" },
    ruler:   { type: "table", title: "反應測驗（接尺）", head: ["項目", "病人", "一般人"], rows: [["接住尺的平均位置", "約 15 公分", "約 15 公分", true]], say: "反應時間正常。" },
    breath:  { type: "table", title: "酒測（呼氣酒精濃度）", head: ["項目", "病人", "一般人"], rows: [["呼氣酒精濃度", "0.00 mg/L", "0.00 mg/L", true]], say: "沒有喝酒。" },
    sense:   { type: "table", title: "感覺與動作測試", head: ["檢查項目", "病人", "一般人"],
      rows: [["手腳被輕碰、被針刺", "感覺得到、會痛", "感覺得到、會痛", true], ["手腳的力氣", "正常", "正常", true], ["走直線", "走得很穩", "走得很穩", true], ["閉眼用手指碰鼻子", "對得準", "對得準", true]],
      say: "感覺、力氣、平衡和協調都正常。" },
    memory:  { type: "table", title: "記憶與定向力測驗", head: ["題目", "病人", "一般人"],
      rows: [["今天是幾月幾日？", "答對", "答對", true], ["這裡是哪裡？", "答對", "答對", true], ["記住 3 個詞，5 分鐘後再說一次", "3 個都記得", "3 個都記得", true]],
      say: "記憶和定向力都正常。" },
    hearing: { type: "table", title: "聽力檢查", head: ["項目", "病人", "一般人"],
      rows: [["耳道和鼓膜（用耳鏡看）", "正常", "正常", true], ["低音（像打鼓聲）", "小聲就聽得到", "小聲就聽得到", true], ["高音（像鳥叫聲）", "小聲就聽得到", "小聲就聽得到", true]],
      say: "兩耳聽力都正常。" },
    emg:     { type: "table", title: "神經與肌肉電訊號檢查", head: ["項目", "病人", "一般人"],
      rows: [["電刺激運動神經，訊號傳到肌肉", "正常傳到", "正常傳到", true], ["肌肉收到訊號後的收縮", "有力", "有力", true]],
      say: "運動神經能把訊號傳到肌肉，肌肉也能正常收縮。" },
    xray:    { type: "xray", normal: true, title: "X 光", say: "骨頭沒有骨折或裂開。" },
    scan:    { type: "scan", spot: "normal", title: "腦部掃描", say: "大腦沒有看到明顯受損的地方。" },
    glucose: { type: "glucose", curve: "normal", title: "餐後血糖曲線", say: "吃飯後血糖上升，2 小時內回到正常範圍。" },
    height:  { type: "table", title: "身高成長曲線", head: ["項目", "病人", "同年齡的人"], rows: [["身高", "在正常範圍內", "—", true], ["每年長高", "和同學差不多", "—", true]], say: "身高在同年齡的正常範圍內。" },
    hormone: { type: "table", title: "激素檢驗", head: ["項目", "病人", "正常範圍"], rows: [["生長激素", "正常", "正常", true], ["甲狀腺素", "正常", "正常", true], ["胰島素", "正常", "正常", true]], say: "檢驗的激素都在正常範圍。" },
    calcium: { type: "calcium", value: 9.5, lo: 8.5, hi: 10.5, title: "血鈣檢驗", say: "血鈣 9.5 mg/dL，在正常範圍。" },
    heart:   { type: "table", title: "心跳監測", head: ["項目", "病人", "一般人"], rows: [["休息時心跳", "每分鐘約 75 次、平穩", "每分鐘 60～100 次", true]], say: "心跳正常、平穩。" },
    puberty: { type: "table", title: "青春期發育檢查", head: ["項目", "病人", "說明"], rows: [["第二性徵", "{PUB}", "每個人開始的時間不太一樣", true]], say: "{PUB}" }
  },
  organs: {
    neuro: [["cerebrum", "大腦"], ["cerebellum", "小腦"], ["brainstem", "腦幹"], ["cord", "脊髓"], ["sensory", "受器或感覺神經元"], ["motor", "運動神經元"], ["muscle", "動器（肌肉）"]],
    endo: [["pituitary", "腦垂腺"], ["thyroid", "甲狀腺"], ["parathyroid", "副甲狀腺"], ["adrenal", "腎上腺"], ["islet", "胰島"], ["gonad", "性腺"]]
  },
  hormoneOf: { pituitary: "生長激素", thyroid: "甲狀腺素", parathyroid: "副甲狀腺素", adrenal: "腎上腺素", islet: "胰島素", gonad: "性激素" },
  unlocks: [[2, "scan"], [3, "xray"], [4, "hormone"], [5, "calcium"], [6, "heart"], [7, "puberty"]],   // 診所升到第幾級時免費開放哪一項檢查
  levels: [["more", "分泌過多"], ["less", "分泌過少"], ["temp", "一時增加（正常反應）"], ["inject", "注射的激素相對過多"]],

  treatRooms: { rehab: "復健室", rest: "休息觀察室", icu: "加護病房", care: "照護病房", endo: "內分泌病床" },
  cures: [["ins", "補充胰島素"], ["gh", "補充生長激素"], ["thy", "補充甲狀腺素"], ["andro", "補充雄性激素"], ["pth", "補充副甲狀腺素"], ["iodine", "補充碘"], ["sugar", "吃糖"], ["reduce", "降低過多的激素"], ["none", "不用治療，放鬆就好"]],

  /* 每位病人：科別、要哪台儀器才會來、有用的檢查、答案、治療、人物圖 */
  cases: {
    N1: { dept: "neuro", coma: true, tests: ["pupil", "scan"], organ: "brainstem",
      results: { pupil: { type: "pupil", patient: "slow", title: "瞳孔照光與生命徵象",
          extra: { head: ["項目", "阿翔", "一般人"], rows: [["瞳孔照光", "反應很慢", "馬上縮小", false], ["呼吸", "不規則，每分鐘 8～30 次忽快忽慢", "每分鐘 12～20 次、規律", false], ["心跳", "忽快忽慢", "每分鐘 60～100 次、規律", false], ["叫他、碰他", "沒有反應", "會回應", false]] },
          quiz: { q: "用手電筒照病人的眼睛，瞳孔的變化是？", options: ["正常縮小", "反應很慢、幾乎不縮小", "變得更大"], answer: 1,
            explain: "照光時瞳孔縮小是頸部以上的反射，反射中樞在腦幹。反應變差、呼吸心跳也不規則，代表腦幹可能受影響。" } },
        scan: { type: "text", title: "腦部掃描", say: "後腦下方、腦幹附近有出血，大腦和小腦沒有明顯受損。" } }, room: "icu", sprite: "jh_boy", carer: ["阿翔", "stretcher"],
      note: "腦幹管呼吸和心跳，受損時要住加護病房密切觀察，靠儀器幫忙維持生命。" },
    N2: { dept: "neuro", tests: ["sense", "scan"], organ: "cerebrum", room: "rehab", sprite: "old_woman",
      results: { sense: { type: "table", title: "感覺與動作測試", head: ["項目", "陳奶奶", "一般人"], rows: [["{S}手、{S}腳的力氣", "明顯變小", "正常", false], ["另一邊手腳的力氣", "正常", "正常", true], ["{S}半身被輕碰", "感覺得到，但比較遲鈍", "感覺清楚", false], ["說話、記憶", "正常", "正常", true]], say: "只有{S}半身沒力氣、感覺變遲鈍，另一邊正常。" },
        scan: { type: "scan", spotBy: "{O}", title: "腦部掃描", say: "{O}側大腦有一塊受損的區域（深色的地方）。" } },
      note: "中風要先在醫院急救治療，病情穩定後再靠復健慢慢練習。" },
    N3: { dept: "neuro", tests: ["memory", "scan"], organ: "cerebrum", room: "care", sprite: "old_man",
      results: { memory: { type: "table", title: "記憶與定向力測驗", head: ["題目", "林爺爺", "一般人"],
          rows: [["今天是幾月幾日？", "答不出來", "答對", false], ["這裡是哪裡？", "說是自己家", "答對", false], ["記住 3 個詞，5 分鐘後再說一次", "1 個都不記得", "3 個都記得", false], ["說出家人的名字", "想不起孫子的名字", "說得出來", false]],
          say: "記憶和定向力（知道時間、地點）明顯變差。" }, scan: { type: "scan", spot: "shrink", title: "腦部掃描", say: "大腦明顯萎縮，和同年齡的人相比變小很多。" } },
      note: "阿茲海默症會越來越嚴重，需要長期照顧。" },
    N4: { dept: "neuro", tests: ["breath", "ruler", "sense"], organ: ["cerebellum", "cerebrum"], room: "rest", sprite: "adult_man",
      results: { breath: { type: "table", say: "呼氣酒精濃度 0.65 mg/L，遠超過酒駕標準", title: "酒測（呼氣酒精濃度）", head: ["項目", "張先生", "一般人"],
        rows: [["呼氣酒精濃度", "0.65 mg/L", "0.00 mg/L（酒駕標準是 0.15）", false], ["意識和反應", "反應變慢、說話含糊", "反應正常、說話清楚", false], ["走路", "歪歪斜斜", "走得很穩", false]] },
        sense: { type: "table", title: "感覺與動作測試", head: ["項目", "張先生", "一般人"], rows: [["手腳被輕碰、被針刺", "感覺得到、會痛", "感覺得到、會痛", true], ["手腳的力氣", "正常", "正常", true], ["走直線", "歪歪斜斜，走不成直線", "走得很穩", false], ["閉眼用手指碰鼻子", "對不準，碰到臉頰", "對得準", false]], say: "感覺和力氣正常，但平衡和協調變差。" } },
      note: "酒精會影響整個腦：大腦讓判斷和反應變慢，小腦讓走路不穩；喝太多還會抑制腦幹，危及生命。休息等酒精代謝掉就會慢慢恢復。" },
    N5: { dept: "neuro", need: "scan", tests: ["scan", "sense"], organ: "cerebrum", room: "rehab", sprite: "adult_woman",
      results: { sense: { type: "table", title: "感覺與動作測試", head: ["項目", "黃阿姨", "一般人"], rows: [["手腳的力氣", "正常", "正常", true], ["手腳被輕碰", "感覺得到", "感覺得到", true], ["聽懂指令（舉起右手）", "做得到", "做得到", true], ["說出完整的句子", "說不出來，斷斷續續", "說得出來", false]], say: "手腳和感覺都正常，聽得懂，只有說不出話。" }, scan: { type: "scan", spot: "lang", title: "腦部掃描", say: "左側大腦靠前方、負責說話的區域有一塊受損。" } },
      note: "中風要先急救治療，穩定後大腦的語言區受損要靠語言治療慢慢練習說話。" },
    N6: { dept: "neuro", coma: true, tests: ["pupil", "scan"], organ: "cerebrum", room: "care", sprite: "adult_man", carer: ["小凱", "stretcher"],
      results: { pupil: { type: "table", title: "瞳孔照光與生命徵象", head: ["項目", "小凱", "一般人"],
        rows: [["瞳孔照光", "會縮小", "會縮小", true], ["自己呼吸", "可以，不用呼吸器", "可以", true], ["叫他、碰他", "沒有反應", "會回應", false]] },
        scan: { type: "scan", spot: "shrink", title: "腦部掃描", say: "大腦大範圍受損、萎縮；腦幹的外觀還算完整。" } },
      note: "大腦受損、腦幹還在，需要長期照顧。" },
    N7: { dept: "neuro", coma: true, tests: ["pupil"], organ: "brainstem", room: null, leave: true,
      results: { pupil: { type: "pupil", patient: "none", title: "瞳孔照光與腦幹功能測試",
          extra: { head: ["項目", "阿德", "一般人"], rows: [["瞳孔照光", "完全沒有反應", "馬上縮小", false], ["拿掉呼吸器測試", "完全沒有自己呼吸", "會自己呼吸", false], ["叫他、用力捏手", "完全沒有反應", "會回應", false]] },
          quiz: { q: "用手電筒照病人的眼睛，瞳孔的變化是？", options: ["正常縮小", "完全沒有反應", "變得更小又放大"], answer: 1,
            explain: "瞳孔照光反射的中樞在腦幹。完全沒有反應、拿掉呼吸器也不會自己呼吸，表示腦幹失去功能。真正判定腦死還要由專科醫師依法規做好幾項測試。" } } }, sprite: "adult_man", carer: ["阿德", "stretcher"],
      note: "腦幹失去功能，醫師會向家屬說明病情，家屬陪他回到病房，不用領藥。" },
    N8: { dept: "neuro", need: "xray", tests: ["xray", "sense"], organ: "cord", room: "rehab", sprite: "adult_man", carer: ["志明", "wheelchair"],
      results: { xray: { type: "xray", title: "背部 X 光", say: "背部中段的脊椎骨裂開、移位。X 光只看得到骨頭；裂開的位置，剛好是脊髓經過的地方。" } },
      note: "脊髓受損很難完全恢復，要靠復健練習生活能力。" },
    N9: { dept: "neuro", tests: ["sense", "emg"], organ: "motor", room: "rehab", sprite: "adult_man",
      results: { sense: { type: "table", title: "感覺與動作測試", head: ["檢查項目", "吳老師", "一般人"],
        rows: [["手被輕碰、被針刺", "感覺得到、會痛", "感覺得到、會痛", true], ["摸冷水、熱水", "分得出冷熱", "分得出冷熱", true],
          ["手的握力", "12 公斤", "約 35 公斤", false], ["手臂和手掌的肌肉", "明顯變細", "正常", false],
          ["扣釦子、拿筷子", "很吃力、會抖", "很輕鬆", false], ["記憶、說話、思考", "正常", "正常", true]],
        quiz: { q: "吳老師哪一部分出了問題？", options: ["感覺傳不進來", "命令傳不到肌肉，肌肉越來越沒力", "記憶和思考變差"], answer: 1,
          explain: "感覺都正常，表示受器和感覺神經元沒問題；記憶思考正常，表示大腦沒問題。只有力氣變小、肌肉變細，表示把命令送到肌肉的路出了問題。" }  },
        emg: { type: "table", title: "神經與肌肉電訊號檢查", head: ["項目", "吳老師", "一般人"],
          rows: [["電刺激運動神經，訊號傳到肌肉", "很弱，能傳到的訊號變少", "正常傳到", false], ["收到訊號的那部分肌肉", "還能收縮", "有力", true]],
          say: "運動神經送到肌肉的訊號變得很弱；肌肉本身收到訊號還能收縮。" } },
      note: "漸凍症目前很難治好，要靠復健維持肌肉的力氣。" },
    N11: { dept: "neuro", tests: ["sense", "emg"], organ: "muscle", room: "rehab", sprite: "elem_boy",
      results: { sense: { type: "table", title: "感覺與動作測試", head: ["檢查項目", "小宏", "一般人"],
          rows: [["腳被輕碰、被針刺", "感覺得到、會痛", "感覺得到、會痛", true], ["大腿、肩膀的力氣", "明顯變小", "正常", false],
            ["從地上站起來", "要用手撐著膝蓋才站得起來", "很輕鬆", false], ["記憶、說話、思考", "正常", "正常", true]],
          say: "感覺正常，但大腿和肩膀的肌肉沒力。" },
        emg: { type: "table", title: "神經與肌肉電訊號檢查", head: ["項目", "小宏", "一般人"],
          rows: [["電刺激運動神經，訊號傳到肌肉", "正常傳到", "正常傳到", true], ["肌肉收到訊號後的收縮", "很弱", "有力", false], ["抽血：肌肉受損的指標", "比一般人高很多", "很低", false]],
          quiz: { q: "小宏哪一部分出了問題？", options: ["運動神經元送不出訊號", "訊號有送到，但肌肉本身沒辦法好好收縮", "感覺傳不進來"], answer: 1,
            explain: "運動神經能把訊號正常送到肌肉，肌肉卻收縮得很弱，抽血的肌肉受損指標也很高，表示是肌肉本身壞掉了。" } } },
      note: "肌肉萎縮症目前無法根治，要靠復健和適度活動，盡量維持肌肉的力氣。" },
    N12: { dept: "neuro", tests: ["hearing"], organ: "sensory", room: null, sprite: "jh_boy",
      results: { hearing: { type: "table", title: "聽力檢查", head: ["項目", "阿豪", "一般人"],
          rows: [["耳道和鼓膜（用耳鏡看）", "正常，沒有耳垢塞住或破洞", "正常", true], ["低音（像打鼓聲）", "小聲就聽得到", "小聲就聽得到", true],
            ["高音（像鳥叫聲）", "兩耳都要很大聲才聽得到", "小聲就聽得到", false], ["耳鳴", "常常有嗡嗡聲", "沒有", false]],
          quiz: { q: "阿豪的聽力是哪裡出了問題？", options: ["耳道被耳垢塞住", "耳朵裡接收聲音的受器受損", "大腦的聽覺區受損"], answer: 1,
            explain: "耳鏡看耳道和鼓膜都正常，所以不是塞住。長時間聽很大聲的聲音，會傷到耳朵深處（耳蝸）裡接收聲音的細胞，也就是聽覺的受器，通常高音先聽不清楚。" } } },
      note: "衛教：噪音傷到的受器很難恢復。戴耳機時音量不要超過最大的六成，聽 60 分鐘就休息一下。" },
    N10: { dept: "neuro", tests: ["sense"], organ: "sensory", room: null, sprite: "jh_girl",
      results: { sense: { type: "table", title: "感覺與動作測試", head: ["部位", "被針刺會痛嗎？", "能自己動嗎？"],
        rows: [["燙傷的那根手指", "不會痛", "可以", false], ["其他手指", "會痛", "可以", true]] } },
      note: "衛教：感覺不到痛很危險，要小心保護手，避免再受傷。" },

    E1: { dept: "endo", tests: ["height", "hormone"], results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "小宇", "正常的人"], rows: [["生長激素", "偏低", "正常", false], ["甲狀腺素", "正常", "正常", true]] } }, organ: "pituitary", level: "less", cure: "gh", sprite: "short_teen" },
    E2: { dept: "endo", tests: ["height", "hormone"], results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "阿哲", "正常的人"], rows: [["生長激素", "偏高很多", "正常", false], ["甲狀腺素", "正常", "正常", true]] } }, organ: "pituitary", level: "more", cure: "reduce", sprite: "elem_boy" },
    E3: { dept: "endo", need: "hormone", tests: ["hormone", "heart"], organ: "thyroid", level: "more", cure: "reduce", sprite: "adult_woman",
      results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "王小姐", "正常的人"],
        rows: [["甲狀腺素", "偏高", "正常", false], ["血糖", "正常", "正常", true]] },
        heart: { type: "table", title: "心跳監測", head: ["項目", "王小姐", "一般人"], rows: [["休息時心跳", "每分鐘 110 次以上", "每分鐘 60～100 次", false], ["一整天", "一直偏快，休息也降不下來", "活動時變快，休息後恢復", false]], say: "整天心跳都偏快，休息也降不下來（和緊張時「一下子就恢復」不一樣）。" } } },
    E4: { dept: "endo", need: "hormone", tests: ["hormone"], organ: "thyroid", level: "less", cure: "iodine", sprite: "old_woman",
      results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "阿嬤", "正常的人"],
        rows: [["甲狀腺素", "偏低", "正常", false], ["脖子前方的甲狀腺", "明顯變大", "不明顯", false]] } } },
    E5: { dept: "endo", tests: ["height", "hormone"], results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "小安", "正常的人"], rows: [["甲狀腺素", "偏低", "正常", false], ["生長激素", "正常", "正常", true]] } }, organ: "thyroid", level: "less", cure: "thy", sprite: "young_child" },
    E6: { dept: "endo", need: "calcium", tests: ["calcium", "hormone"], results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "李先生", "正常的人"], rows: [["副甲狀腺素", "偏低", "正常", false], ["甲狀腺素", "正常", "正常", true]] } }, organ: "parathyroid", level: "less", cure: "pth", sprite: "adult_man" },
    E7: { dept: "endo", tests: ["glucose", "hormone"], results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "陳伯伯", "正常的人"], rows: [["胰島素", "偏低", "正常", false], ["空腹血糖", "偏高", "正常", false]] } }, organ: "islet", level: "less", cure: "ins", sprite: "old_man" },
    E8: { dept: "endo", tests: ["glucose", "hormone"], results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "小涵", "正常的人"], rows: [["胰島素", "偏高（是早上注射的，不是她自己分泌的）", "正常", false], ["血糖", "偏低", "正常", false]] } }, organ: "islet", level: "inject", cure: "sugar", sprite: "jh_girl" },
    E9: { dept: "endo", need: "heart", tests: ["heart", "hormone"], results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "小傑", "正常的人"], rows: [["腎上腺素", "現在已經恢復正常（緊張時會暫時升高）", "正常", true], ["甲狀腺素", "正常", "正常", true]] } }, organ: "adrenal", level: "temp", cure: "none", room: "rest", note: "這是正常反應，在休息觀察室坐一下、放鬆，心跳就會慢慢恢復。", sprite: "jh_boy" },
    E10: { dept: "endo", need: "puberty", tests: ["puberty", "hormone"], results: { hormone: { type: "table", title: "激素檢驗", head: ["項目", "阿凱", "正常的人"], rows: [["雄性激素（睪固酮）", "偏低", "正常", false], ["生長激素", "正常", "正常", true]] } }, organ: "gonad", level: "less", cure: "andro", sprite: "jh_boy" }
  },

  /* 商店 */
  nurses: {
    rec: { name: "櫃台護理師", price: 2500, sprite: "nurse_reception", say: "在服務台幫忙掛號、收費：領完藥的病人會自己去繳費，還會幫你收金幣" },
    guide: { name: "帶位護理師", price: 2500, sprite: "nurse_guide", say: "陪病人走：進門→服務台、服務台→診間、檢查完→診間、治療完→藥局（要去哪間檢查室或治療室，還是由你判斷）" },
    pharm: { name: "藥師", price: 2000, sprite: "nurse_cashier", say: "在藥局自動給藥，每人約 15 秒，病人會排隊" }
  },
  chairs: [{ name: "普通候診椅", price: 800, sprite: "chair_basic" }, { name: "軟墊椅", price: 1500, sprite: "chair_cushion" }, { name: "按摩椅", price: 3000, sprite: "chair_massage" }],
  chairCalm: 10,
  decor: {
    plant: { name: "盆栽", price: 500, calm: 3 },
    water_dispenser: { name: "飲水機", price: 800, calm: 4 },
    fish_tank: { name: "魚缸", price: 1500, calm: 5 },
    tv: { name: "候診區電視", price: 2000, calm: 8 }
  },
  boosts: {
    rehab_tools: { name: "復健器材", price: 3000, say: "神經科病人治療時間少 20%" },
    iv_pump_stand: { name: "新型點滴架", price: 2000, say: "內分泌科病人治療時間少 20%" },
    guideline: { name: "走廊導引線", price: 1500, say: "走路快 15%" }
  },
  slotPrice: [0, 1500, 2500],   // 每間治療室第 2、3 個位置的價格
  nurseUp: [1500, 2500],        // 護理師升級第 1、2 級
  colors: {
    wall: { name: "壁紙", price: 1000, calm: 5, opts: [["白色", "#f6f7f8"], ["薄荷", "#e3f1ec"], ["天藍", "#e4eef6"], ["奶茶", "#f1ebe2"], ["淡粉", "#f6e9ea"]] },
    floor: { name: "地板", price: 1000, calm: 5, opts: [["淺灰", "#e7e9ec"], ["淺木", "#ead9c0"], ["薄荷", "#d7ebe3"], ["淡藍", "#dde7f1"]] },
    win: { name: "窗框", price: 800, calm: 3, opts: [["白色", "#ffffff"], ["木色", "#c9a77c"], ["薄荷", "#9fd3c1"], ["天藍", "#9cc3e4"]] }
  },
  calmCap: 50
};
