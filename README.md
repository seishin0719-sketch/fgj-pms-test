# 房管家興業有限公司｜包租代管營運平台

高雄市場導向的包租代管作業系統雛形，涵蓋總部、夥伴、房東／股東與租客四個入口。

## 啟動

```bash
npm install
npm run dev
```

正式環境：

```bash
npm run build
npm start
```

資料庫為本機 SQLite（`data/fangguanjia.db`），啟動時若無資料會自動載入高雄示範資料。設定頁可「重置示範資料」。

## Render

- Node：`>=22 <25`（`.node-version` 為 `22`）
- Build Command：`npm ci --include=dev && npm run build`
- Start Command：`npm start`
- 不需額外環境變數。服務會監聽 `0.0.0.0:$PORT`。
- SQLite 寫在本機磁碟；Render 檔案系統在重新部署後會清空，首次啟動會自動重建並載入示範資料。

## 示範入口

頂部角色快速切換器可進入：

- 總部管理端
- 夥伴：陳志豪、林佳穎
- 房東／股東：閱覽碼 `LIN-VIEW-2026`、`WANG-VIEW-2026`、`ZHAO-VIEW-2026`，或一鍵測試
- 租客：40 碼專屬登入碼或一鍵測試；支援繁中／English／Tiếng Việt／ภาษาไทย／Bahasa Indonesia
