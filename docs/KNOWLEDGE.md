# sg-tenancy-stamp 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `sg-tenancy-stamp` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓新加坡租客與房東在簽約及退租時，1 秒算清 IRAS 租約印花稅（0.4% 向下取整）、入住首期押金與現金、外交條款（12+2 / 10+2）最早通知與解約日期，以及小額維修上限與退租檢核。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定 (`SG`)**：僅針對新加坡（SG）IRAS 印花稅與租賃慣例設計，公開清單標記 `data-region="SG"`。
- **語系規則**：Beta 期產品內文 UI 支援 `en`（英文）＋ `zh-CN`（簡體中文），其餘語言（含 `zh-TW`）依規範回退 `en`；公開清單 `tools/directory-names.json` 維持全 18 語系。
- **雙導流與極簡底線**：`#moreApps` 放「？」底部（不放主頁）；純個人／家庭試算工具依 R053 將 `#share` 放「？」頂端。
- **100% 本機試算＋明確免責**：所有租約數字與檢核狀態只存本機 `localStorage`，零上傳、零外部 CDN，並在結果區與「？」頁面明示「僅供本機試算參考，非正式法律／稅務／財務意見」及 2025–2026 官方常數來源。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「IRAS Lease Duty (0.4% of total rent for <=4 yrs), diplomatic clause timeline, security deposit (1-2 months), and minor repair cap checklist」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-27`｜IRAS 印花稅取整與超過 4 年租期上限｜IRAS 計算為「總租金 × 0.4% 向下取整至整新元（最低 S$1；年均租金 ≤ S$1,000 免税）」，但若直接用浮點數 `base * 0.004` 在部分金額可能產生 `119.99999999999999` 誤向下取整 1 元；實作改採整數縮放 `(Math.round(dutyBase * 100) * 4) / 100000` 再 `Math.floor`，超過 48 個月則依 Stamp Duties Act 改以 4 倍年均租金計算。
- `2026-12-27`｜外交條款兩種常見寫法（12+2 vs 10+2）｜新加坡實務上常見「住滿 12 個月後才可給 2 個月通知（第 14 個月退租）」與「第 10 個月給 2 個月通知（滿 12 個月退租）」兩種解讀，且常附帶按剩餘租期比例退還房東中介費條款；介面並排提供兩種選項並自動算出剩餘比例提示。
- `2026-12-27`｜離線封存白名單與 `localStorage` 隔離｜`tools/history.mjs` 會驗證 `offline.html` 除了 `#moreApps` 與 `#feedback` 外不得有任何 `href`/`src`，且 App JS 僅能呼叫 `localStorage.getItem/setItem/removeItem`。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-27`｜純內聯 SVG 租約里程碑時間軸｜不依賴外部圖表庫，離線單檔與 `file://` 零故障，即時標示起租日、30 天瑕疵保修期、最早通知日、外交條款解約日與租約到期日。
- `2027-01-01`｜A 軌 `calculator-kit` 同位取代與法規 Bug 修正｜以 `calc-kit.js` + `calc-descriptor.js` + `tools/calculator-kit/descriptor.json` 單倉自包含接管所有核心數值與邏輯運算，`calc.js` 轉為薄轉接層；修正舊版在 `leaseMonths < 12` 未年化 `AAR` 之 Stamp Duties Act Bug（依 First Schedule 改為 `monthlyRent × 12`；真實免稅邊界為 `S$83` 免稅 vs `S$84` 應稅，且短租應稅值 `< S$1` 適用 IRAS 最低 S$1 印花稅）；`LAW_META.reviewDue` 對齊 `docs/LAW-SPEC.md` `2027-01-15`，預設以核定制度快照日 `2026-12-31` 評估以免跨年後靜默報錯並由 `#lawReview` 屆期提醒。
- `2027-01-01`｜日期加減暫留 `calc.js` adapter｜`calculator-kit` v1.1.0 DAG 目前無原生 `date.addDays` / `date.addMonths` 節點 op，故保留純 UTC 日期加減於 `calc.js` 以承接原 SVG 租約時間軸，絕不閹割原功能。

### 🚫 故意不做／已否決方案
- 不內建各樓盤／物業管理細則或 HDB 轉租資格審查流程（屬政府個案審批，不以純試算取代）。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
