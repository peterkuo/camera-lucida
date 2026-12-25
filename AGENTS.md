# camera-lucida 專案規則

此為獨立的 GitHub Pages 純靜態 Web App（光學描圖鏡）。開工前先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節（`design.md`、`languages.md`、`legal.md`、`publishing.md`、`docs/TASTE.md`）。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案具體例外與定位列於下方。

- 每次開工依固定順序讀取：`README.md` → `docs/HANDOFF.md` → `docs/KNOWLEDGE.md`（必先讀完第一、二層，絕不擅改真人原話與憲法）→ `docs/RIGHTS.md` 與 Git 工作區。
- 使用繁體中文（台灣）溝通，網頁原文／預設 HTML／公開 README 使用英文，支援完整 18 語系。
- 動手寫入前先向 `webapp-kit/tools/lock.mjs` 取得 `camera-lucida` 鎖；多 App 同步公開目錄一律走投遞箱（`directory-queue.mjs` 或 `publish-app.mjs --queue`），不搶 `webApps` 鎖。
- 修改 App 交付內容後先執行 `node tools/prepare-preview.mjs` 重建 `offline.html`，並通過 `node --test tools/verify.mjs`、共用庫 `stability-lint.mjs` 與 `stability-smoke.mjs`。

## 本專案特有規格與邊界

- **產品定位**：文藝復興光學描圖鏡（Camera Lucida）數位版。手機架在杯子／支架上方，後鏡頭即時照真紙與畫筆，Canvas 疊加半透明參考圖（本機選圖＋5 張內建幾何練習圖）與一鍵 Sobel 邊緣抽線稿濾鏡。
- **零上傳隱私底線**：影像解碼、Sobel 邊緣計算與預覽 100% 在本機瀏覽器執行，絕不上傳、絕不依賴外部 CDN。
- **硬體降級與預覽**：`getUserMedia` 在 HTTPS 正式站與 `localhost` 啟用後置鏡頭；HTTP 區網或 `file://` 離線單檔自動提供「素描紙預覽模式」，完整支援練習圖、選圖、Sobel 濾鏡、縮放旋轉與鎖定防誤觸。
- **Beta 標記**：`version.js` 維持標準三位數 `const RELEASE = 'v001';`，介面頁首版號顯示 `v001 · Beta`，轉正前須通過 Persona QA（5 角色黑盒假人驗貨）。
- **分享二分（R053）**：本工具屬純個人即時實體輔助工具，參考圖不離本機、無網址狀態參數，分享按鈕收進「？」說明頁頂端。
- **防休眠合規（R020）**：僅使用原生 Screen Wake Lock API（可在「？」偏好設定關閉），嚴禁無聲音訊防休眠。
- **離線單檔白名單**：`offline.html` 與歷史版本僅精確放行 `#feedback`（`https://peterkuo.github.io/webApps/feedback/?...`）與 `#otherApps`（`https://peterkuo.github.io/webApps/`）兩條原生外部連結，其餘外部 `href`/`src` 一律禁止。
