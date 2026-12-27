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
