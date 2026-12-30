# Luna World（測試版）

3D 互動介面，獨立於正式的 Luna 網站。

- 建置時只讀取兩個正式網頁的檢索程式與開場白（`scripts/sync-luna.mjs`），不修改它們。
- `api/chat.js` 讀取知識庫、執行原本的檢索，再轉送到該版本正式 Luna 的 `/api/chat`。Gemini 金鑰與模型設定留在原站。
- 不寫入 Supabase。症狀記錄與對話只留在瀏覽器記憶體，關掉頁面就消失。
- 受試者連結：`?v=1` 或 `?v=2`（畫面不顯示組別）；不加參數是測試模式。
- 場景在 `src/world/`，五區文字在 `src/content.js`。

## 在 Luna repo 的 `luna-world` 分支

- 原本的 Luna 檔案（`api/chat.js`、`public/index.html`）沒有修改；3D 介面建置到 `/world/`，API 在 `/api/world/`。
- 只用 Vercel 預覽部署。**不要合併到 main**：main 比正式 B 組網站舊，合併會蓋掉線上版本。
