# trips：旅遊行程網站

GitHub Pages 靜態網站（repo `HugoYeh/trips`，網址 https://hugoyeh.github.io/trips/）。使用者用它規劃和分享每次旅行，同行朋友用手機看。

## 結構

- `index.html` + `trips.js`：首頁行程列表。
- `<年份-地點>/index.html`：固定的空殼，只載入 `data.js` 和共用程式；不要在這裡寫內容。
- `<年份-地點>/data.js`：該次行程全部內容（`window.TRIP`），欄位見 README.md。
- `assets/app.js`：把 `window.TRIP` 畫成頁面，並處理分頁、現在／下一站、Open-Meteo 天氣與每小時降雨。
- `assets/ticket.js`：已使用車票的撕票根、蓋「使用済」章效果，首頁和行程頁共用。
- `assets/trip.css`：共用樣式。城市色、路線色由 app.js 依 data.js 動態產生，不寫死在 CSS。

## 規劃新行程時

- 複製最近的行程資料夾再改 `data.js`，並在 `trips.js` 最上面加一筆。舊行程保留不刪。
- 營業時間、班表、票價這類事實要查證過再寫，查不到就在文字裡註明需要出發前確認。
- 共用功能改在 `assets/`，改完要用每個舊行程檢查一次，避免弄壞已封存的頁面。

## 預覽與發布

- 本機預覽：`.\tools\serve.ps1`（PowerShell），開 http://localhost:8765/
- 發布：commit 後 `git push`，GitHub Pages 約 1 分鐘更新。
- GitHub CLI 路徑：`C:\Program Files\GitHub CLI\gh.exe`（不在 bash 的 PATH 裡）。
