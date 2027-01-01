# sg-tenancy-stamp 接手紀錄

## 專案定位與地區標記
- **產品名稱**：SG Tenancy Stamp & Deposit（新加坡租约印花税与退租检核）
- **Slug / Folder**：`sg-tenancy-stamp`
- **地區分類**：**(A) 類硬地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`SG`**（公開清單 `webApps` 標記 `data-region="SG"`）。
- **語系政策**：依派工規格與 `webapp-kit/languages.md`，Beta 期產品內文 UI 支援 `en` + `zh-CN`（其餘語系回退 `en`）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並附新加坡地區標示。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首顯示 `v001 · Beta by TaiOne`）。

## 預覽編號與離線單檔
- 執行 `node tools/icons.mjs` 產生圖示、`node tools/prepare-preview.mjs` 確認 `v001` 並建置 `offline.html`。
- `offline.html` 為單檔零 CDN 離線包，僅保留 `#moreApps` 與 `#feedback` 外部白名單連結，含完整 MIT License。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs sg-tenancy-stamp --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs sg-tenancy-stamp
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（本機開發對話依 GH 單線解耦規範已完成乾淨本機 `git commit` 並登記 Local 清單，未執行 `gh repo create` 或 `git push`）。
- **預定公開設定**：`peterkuo/sg-tenancy-stamp`（Public，分支 `main`，Pages `/` 根目錄，`https://peterkuo.github.io/sg-tenancy-stamp/`），`webApps` 公開清單標記 `data-region="SG"` 與 `Beta`。
- **Local 測試清單**：已透過 `catalog.mjs --add sg-tenancy-stamp "SG Tenancy Stamp & Deposit"` 登記至 `webapp-kit/catalog.local`。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（`v001`，同步建置零 CDN `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（涵蓋 IRAS 0.4% 印花稅與四捨五入邊界、`AAR <= S$1,000` 免稅、>4 年租期上限、外交條款 `12+2` 日期與月底對齊、小額維修分攤、`(A)` 類 `[en, zh-CN]` 語系回退、全 18 語系 `directory-names.json`、`#moreApps` 與 `#feedback` 離線白名單及擺放位置、SW 與離線快取一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs sg-tenancy-stamp --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs sg-tenancy-stamp`（含 `concurrency-gate` 槽位保護）：PASS（5/5 gates：`clean-load`、`corrupt-storage`、`viewports-overflow`、`offline-mode`、`rapid-clicks`）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／財務意見」。
- 模型依據：IRAS Stamp Duties Act 2025–2026（租期 ≤ 4 年按總租金 0.4%、> 4 年按 4 倍年均租金 0.4%、向下取整至整新元、最低 S$1、AAR ≤ S$1,000 免稅、境內 14 天／境外 30 天完稅期限），以及新加坡住宅租賃標準慣例（押金 1–2 個月、30 天瑕疵保修期、外交條款 12+2 / 10+2 與佣金按比例分攤、小額維修上限 S$150–S$250）。

## 已知限制與下一步
- 本 App 針對新加坡住宅租約標準條款試算，部分房東會將「30 天瑕疵期」縮短為 7–14 天或調整小額維修上限，實際以簽署的 Tenancy Agreement 為準。
- 下一步：由 GH 發布員建倉 `peterkuo/sg-tenancy-stamp`、推送 `main`、啟用 Pages、驗收正式網址並投遞 `directory-queue`；日後轉正移除 `Beta` 前再補齊全 18 語系 UI 與 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T20:20:06.783Z
- **GitHub 儲存庫**：https://github.com/peterkuo/sg-tenancy-stamp（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/sg-tenancy-stamp/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs sg-tenancy-stamp --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。

- 2026-12-29 v003 本機候選修正 SG-TENANCY-STAMP-P2-001 租期 1 至 120 月，空白或負值先停止。。原例、恢復、離線與工具檢查見 T3 wave5 回條。未提交、未發布，待獨立複驗。

- T3 wave5 lint warnings · v003，本機增量，處理既有靜態警告。網頁、離線與工具證據見 phase6/wave5/T3/lint-fix/sg-tenancy-stamp/warnings.json。未提交或發布，待獨立複驗。

## A 軌 `calculator-kit` 同位取代紀錄（v003，2027-01-01）
- **換代狀態**：完成 12 步 SOP，編譯產出 16 個單倉自包含 `calculator-kit` 檔案（`calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/*`、`tools/oracles/index.json`、`tools/batch-profile.json`、`tools/batch-probes.mjs`），`calc.js` 轉為薄轉接層驅動全部印花稅／AAR／免稅／4 年上限／最低 S$1／押金／現金／維修分攤／外交條款比例計算；日期里程碑維持純 UTC 加減於 `calc.js` 並保留純內聯 SVG 時間軸（零功能閹割）。
- **重要法規修正（`corrected`）**：依新加坡 Stamp Duties Act 1929 First Schedule 與 `docs/LAW-SPEC.md` 3.3 節，短於 12 個月租期之 `AAR` 亦須年化為 `monthlyRent × 12`（修正舊版 `calc.js` 誤用 `totalRent` 導致如 `S$100 × 10m` 誤判免稅之 Bug）；並保留 IRAS 官網「應稅且計算值 < S$1 時最低 S$1」規定。`LAW_META.reviewDue` 對齊 `docs/LAW-SPEC.md` 之 `2027-01-15`。
- **全欄位嚴格撤回（`improved`）**：`app.js` 改用 `evaluateTenancyStrict` 單一驗證管線，任一欄位（`monthlyRent` 50–100000、`leaseMonths` 1–120、`repairSample` 0–10000、`startDate` ISO）空白或非法即顯示 `#entryHint`、標記 `aria-invalid`、隱藏 `.hero-card` / `.timeline-card` 並停用 `#copySummary`，修正後自動恢復（不覆寫有效 `localStorage`）。
- **驗證全綠摘要**：
  - `check-law-spec.mjs sg-tenancy-stamp --require-r0-verified`：`R0-VERIFIED` PASS
  - 三方對拍（舊引擎 × 新引擎 × 獨立 Oracle，`2,000` 組 + `6,000` 次不變量 + `4` 突變 + `storageRollbackDrill`）：PASS（`oracleVerifiedCount: 2000`, `regressions: 0`, `bothWrong: 0`, `unresolved: 0`, `invariantFailures: 0`, `legacyBugsFixedCount: 241` 皆為短租 AAR 未年化修正、`unexpectedLegacyDiffs: 0`）
  - `node --test tools/verify.mjs`：21/21 PASS
  - `verify-calc-app.mjs sg-tenancy-stamp --require-law-spec --smoke`：PASS（`elapsedMs: 5615`, `oracleCount: 8`, `r230Checks: 10`, `stability-lint --strict` 0 error / 0 warn, `stability-smoke` 8/8 gates）
  - 雙端實機截圖與互動自評（`1280×800` / `390×844` / `?` 彈窗 / 撤回態 / `file:// offline.html`）：評審團 2.1 **94 / 100**（0 P0 / 0 P1、0 溢位、0 小按鈕、0 console error）
- **儲存鍵遷移與回退**：保留 `sg-tenancy-stamp.state.v1`（`schemaVersion: 1`）與 `sg-tenancy-stamp.language`，升級後編輯再退回舊版 `calc.js` 零資料遺失。
