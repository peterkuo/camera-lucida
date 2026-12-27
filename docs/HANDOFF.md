# camera-lucida 接手紀錄

## 目標與使用情境
- 產品：光學描圖鏡（Camera Lucida，`camera-lucida`）`v002 · Beta`。
- 情境：使用者把手機平放在透明杯、支架或書疊上方，後鏡頭照著桌上真紙與畫筆，Canvas 疊加半透明參考圖（本機選圖＋5 張內建幾何練習圖）與一鍵 Sobel 邊緣抽線稿濾鏡，調透明度／縮放／旋轉／鏡像後鎖定畫面防誤觸描圖。
- 裝置優先順序：偏行動裝置（後置鏡頭＋單手拇指操作＋雙指捏合），桌面保留滑鼠拖曳、滾輪縮放、`Shift`+滾輪旋轉、拖放選圖與鍵盤快捷鍵完整支援。

## 施工前查核與適用條件
- 查核日期：2026-12-25。已完整閱讀 `webapp-kit/AGENTS.md`、`START.md`、`docs/TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`。
- 裝置與硬體：需 `getUserMedia`（HTTPS / `localhost`）；無鏡頭或 HTTP / `file://` 環境降級為素描紙預覽模式（暖米／亮白／深灰底色切換）。
- 防休眠（R020）：僅用原生 Screen Wake Lock API，未採用任何無聲音訊。
- 分享按鈕（R053）：純個人即時工具，收進「？」說明頁頂端顯眼處，不增加主頁按鈕。
- 署名與意見箱（R042）：頂部純文字 `v001 · Beta by TaiOne`（`dir="ltr"`，不可點擊）；「？」底部含低調 `#feedback` 連結、`#otherApps` 連結與 MIT 授權連結。
- Siri 捷徑／多份安裝／URL 參數：首版不適用（純即時光學輔助工具，照片不留網址參數、無需多份隔離安裝）。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css`：主介面、全螢幕疊層舞台、底部 5 顆主按鈕 + 透明度快捷條、說明對話框與 Darkroom 炭灰黃銅配色 tokens。
- `sobel.js`：純 JS 3×3 高斯平滑＋Sobel 捲積與快取梯度圖，支援 `dark`（透明底深炭墨線）、`light`（透明底暖白反白線）、`paper`（白底黑線稿）。
- `presets.js`：5 張純 Canvas 程式繪製練習圖（靜物球體與立方體、古典雙耳花瓶、單點透視拱門、Loomis 頭型比例、構圖與透視格線）。
- `app.js`：狀態管理、手勢（拖曳／雙指縮放旋轉／滾輪／鍵盤）、鏡頭啟停與前後切換、Wake Lock、18 語系切換、分享與全域錯誤自救。
- `locales.js`：完整 18 語系介面文案（含 RTL `ar` 與 `de` 長字串排版檢查）。
- `site.js` / `sw.js` / `download.js` / `versions.js` / `version.js`：對齊 `webapp-kit` 標準 SW 雙軌快取（瀏覽器自動查版、安裝版手動更新）、單檔離線下載（`Ctrl/⌘+S`）、按需歷史版本與固定路徑 GoatCounter 統計。
- 資料保存：僅使用 `localStorage.getItem/setItem/removeItem`（皆包 `try/catch`）保存 `camera-lucida.language` 與 `camera-lucida.prefs`（含 `schemaVersion: 1`），損毀 JSON 自動降級預設值；使用者選取的照片只留記憶體，不落地儲存、不上傳。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/icons.mjs` 產生純程式繪製的黃銅光學稜鏡圖示（180/192/512 PNG）。
- `node tools/prepare-preview.mjs` 呼叫 `tools/offline.mjs` 重建 `offline.html`，將 `style.css`、`version.js`、`locales.js`、`sobel.js`、`presets.js`、`app.js` 內嵌為單檔。
- 離線白名單：僅放行 `#feedback` 與 `#otherApps` 兩條 `https://peterkuo.github.io/webApps/` 原生連結，其餘外部資源全禁。
- 詳見 `docs/RIGHTS.md`：全數程式碼、圖示、練習圖皆為原創自製，零外部 CDN，MIT 授權（TaiOne）。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node ../webapp-kit/tools/stability-lint.mjs camera-lucida
node ../webapp-kit/tools/stability-smoke.mjs camera-lucida
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/camera-lucida`（公開，`main` 根目錄部署 Pages）
- 正式網址：`https://peterkuo.github.io/camera-lucida/`
- 發布狀態：待於本機驗收與 `gh-throttle` 冷卻完成後建立儲存庫與啟用 Pages。

## 公開目錄與 Local 清單狀態
- `tools/directory-names.json`：已填妥 18 語系自然顯示名稱（zh-TW: `光學描圖鏡`、en: `Camera Lucida` 等）。
- 同步方式：發布後採投遞箱排入 `webApps` 佇列（`directory-queue.mjs` / `publish-app.mjs --queue`），不搶 `webApps` 鎖。

## 已測項目與結果、實機待測項目
- **2026-12-26 `v002 · Beta`（依 `docs/REVIEW.md` 完成關鍵 Bug 與 Top 3 修繕）**：
  - **P0 鎖定零跳動與準心對齊**：固定 `render()` 舞台座標基準（`safeTop = 74`、`safeBot = 148`，不再依 `locked` 變動），根除鎖定瞬間 54px 位移與縮放跳動；中央準心對齊參考圖基準原點；`offsetX`/`offsetY` 納入 `localStorage` 持久化。
  - **P1 描圖手感與首屏焦點**：`#opacityRange` 下限放寬至 `0%`；鎖定態新增 `#peekBtn`（按住偷看原紙、放開恢復）與 `#unlockBtn` 並排於 `#lockBar`；待機未開鏡頭時賦予 `#cameraBtn` 低調琥珀主焦點。
  - **P2 資訊歸位與防呆（含 R098/R099/R100）**：將閾值與線色移入 `#edgeBtn` 專屬 `#edgeSheet`，`#adjustSheet` 專注縮放／旋轉／鏡像／重置；`#resetAllBtn` 新增 4 秒二段確認防誤觸；`#toast` 升為原生 `popover="manual"` Top Layer 置頂不遮面板；`input[type="range"]` 熱區提升至 `44px`；修復拖完滑桿後焦點卡住 `Esc`/`L`/`E`/`R` 快捷鍵；補齊 18 語系 `camFront`/`camRear`/`peek`/`resetAllConfirm` 並消除 UI 說明中的「Sobel」工程術語；同步 `#switchCamBtn` `aria-pressed`；重建 `offline.html`。
  - 驗證結果：`node --test tools/verify.mjs` 16/16 PASS、`stability-lint.mjs camera-lucida` 0 error / 0 warn、`stability-smoke.mjs camera-lucida` 5/5 gates PASS。
- `v001 · Beta` 無頭瀏覽器核心互動 CDP 驗證（Edge headless）：桌機 `1280×800` 與手機 `390×844` 無水平溢位、0 `console.error`、0 `pageerror`、0 失敗網路請求；實測 5 張練習圖切換、Sobel 濾鏡切換與閾值調整、線色切換（深墨／反白／白底稿）、水平鏡像、透明度／縮放／旋轉讀數、`localStorage` 持久化與損毀 JSON 自癒、鎖定／解鎖防誤觸、R053 分享鈕與 `#feedback`/`#otherApps` 連結、`de`/`ar` RTL 排版及 `file://` 開啟 `offline.html`。
- 實機待測：iOS Safari / Android Chrome 後置鏡頭實物架杯對焦與描圖舒適度、鎖定態「按住看原紙」實機握筆手感、主畫面獨立安裝與手動更新、雙指同時縮放旋轉實機手感、Wake Lock 實機長時間描圖表現。

## 已知限制與下一步
- 目前為 `v003 · Beta` 試作版，HTTP 區網與 `file://` 無法開啟後置鏡頭，僅能使用紙張預覽模式。
- 未來轉正式版前須先通過 5 角色黑盒假人驗貨（Persona QA），再移除 `Beta` 標記升版。

## Wave 3 回補（v003）
- 2026-12-27：補齊全域 `[hidden] { display: none !important; }`（R105/R143），升版至 `v003`、重建 `offline.html` 並封存 `history/v002.html`。
- 驗收：`tools/verify.mjs` 16/16 PASS、`stability-lint` 0 error、`stability-smoke` 8/8 PASS（R182 修正後複驗通過）。
