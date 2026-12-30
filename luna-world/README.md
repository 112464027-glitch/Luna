# Luna World（測試版）

3D 互動介面，獨立於正式的 Luna 網站。

- 建置時只讀取兩個正式網頁的檢索程式與開場白（`scripts/sync-luna.mjs`），不修改它們。
- `api/chat.js` 讀取知識庫、執行原本的檢索，再轉送到該版本正式 Luna 的 `/api/chat`。Gemini 金鑰與模型設定留在原站。
- 會寫入 Supabase 的只有角色設定（`avatar_profiles`）和有研究編號的對話（`chat_log`）。症狀記錄只留在瀏覽器記憶體，關掉頁面就消失。
- 受試者連結：`?p=研究編號`。組別存在 `participants`，由伺服器依編號決定（A = 版本 1，B = 版本 2），網頁收不到組別。
- 研究者測試：`?test=1`，可選版本，不需要編號，對話不存檔。
- 公開版：Vercel 專案 `luna-world`，根目錄 `luna-world`，只從 `luna-world-live` 分支部署，沒有測試模式與檢查頁。實驗期間不要更新這個分支。
- 編號與組別不可放進這個公開的程式庫。
- 場景在 `src/world/`，五區文字在 `src/content.js`。

## 在 Luna repo 的 `luna-world` 分支

- 原本的 Luna 檔案（`api/chat.js`、`public/index.html`）沒有修改；3D 介面建置到 `/world/`，API 在 `/api/world/`。
- 只用 Vercel 預覽部署。**不要合併到 main**：main 比正式 B 組網站舊，合併會蓋掉線上版本。

## 角色與走路模式

- 流程：輸入匿名研究編號（或用連結 `?p=` 帶入）→ 沒有角色就先到角色創建中心 → 進入樂園。同一編號會恢復角色。
- `src/avatar/options.js`：所有選項與檢查規則，前端和 API 共用。新增髮型或服裝時，在這裡加選項、在 `body.js` 加零件。
- `src/avatar/rig.js`：骨架、零件、`AnimationMixer`。骨架名稱與 Mixamo 相同；換成 GLB 模型時，提供同樣的 `root`、`apply()`、`play()`、`update()`、`dispose()` 即可。
- `src/world/layout.js`：碰撞、高度、互動點、NPC 位置。`src/world/physics.js`：移動計算。
- 實驗一致性：角色資料不會進入 `/api/chat`，實驗版本不會進入 `/api/avatar`，場景與動畫程式都讀不到版本。NPC 只說明場地操作，不談健康內容。
- 資料表：`supabase/migrations/20261230130000_avatar_profiles.sql`。尚未建立時，角色只存在該裝置，畫面會提示。
