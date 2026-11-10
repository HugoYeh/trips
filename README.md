# 旅行票夾

每次旅行的行程網站，放在 GitHub Pages：https://hugoyeh.github.io/trips/

- 首頁列出所有行程，每個行程一個資料夾，例如 `2026-kansai/`。
- 版面和功能（分頁、現在／下一站、天氣預報、每小時降雨）是所有行程共用的，寫在 `assets/`。
- 每個行程只需要改自己的 `data.js`。

## 規劃新行程

1. 複製最近一次的行程資料夾，改成新名稱，例如 `2027-tokyo/`。
2. 改 `2027-tokyo/data.js` 的內容（欄位見下方）。
3. 在 `trips.js` 最上面加一筆，首頁才會出現。`end` 填回到家的時間（例如 `"2027-03-05T18:00:00+08:00"`），過了這個時間，首頁車票會變成撕掉票根、蓋「使用済」章的樣子；行程頁封面則在最後一天的最後一個時間點過後自動變成已使用（也可以在 `ticket.end` 自己指定）。
4. 本機預覽：在 repo 根目錄執行 `.\tools\serve.ps1`，打開 http://localhost:8765/2027-tokyo/
5. `git push` 後約 1 分鐘，網站就會更新。

## data.js 欄位

| 欄位 | 說明 |
|---|---|
| `title` | 瀏覽器分頁標題 |
| `tz` / `homeTz` | 目的地、出發地的 UTC 時差（日本 9、台灣 8）。「現在／下一站」用它算時間 |
| `ticket` | 封面車票：`kind`（票種字樣）、`party`、`name`、`via`（路線陣列）、`valid`、`nights` |
| `cities` | 城市色：`{ key: { light, dark } }`，每天用 `city` 指定 |
| `lines` | 交通路線：`{ key: { label, light, dark } }`，時間軸交通段用 `move` 指定 |
| `flights` | 航班：`dir`、`date`、`from`、`to`、`dep`、`arr`、`airline`、`no` |
| `stays` | 住宿：`city`、`label`、`name`、`addr`、`tel`、`map`（Google 地圖搜尋字） |
| `weather` | 天氣地點：`{ key: { name, lat, lon, official: { label, url } } }`；`weatherTimezone` 預設 `Asia/Tokyo` |
| `days` | 每一天，見下表 |
| `checklist` | 出發前待辦（字串陣列） |
| `info` | 行前資訊區塊：`{ title, html }` |
| `footer` | 頁尾說明 |

每一天（`days[]`）：

| 欄位 | 說明 |
|---|---|
| `date`、`weekday` | `"2026-11-05"`、`"四"` |
| `city` | 對應 `cities` 的 key |
| `title`、`kana`、`short` | 站名標的大字、上方小字、前後天色帶上顯示的短名 |
| `stay`、`wear` | 今晚住哪、穿著建議（可放 HTML） |
| `weather` | 要顯示天氣的地點 key 陣列，第一個是首頁天氣格用的主要城市 |
| `rainTip` | 降雨機率高時附加的提醒（選填） |
| `items` | 時間軸，見下方 |
| `notes` | 提醒：`{ lead, text, warn }` |
| `food` | 餐廳：`{ items: [{ when, name, what, desc, hrs, alert, map }], fine }` |

時間軸項目（`items[]`）：

- 一般項目：`{ t: "16:00", title, desc, tags: ["booked" | "flex"], map, link: { label, url }, fixed: true, tz: "home" }`
  - `fixed`：固定時間（集合、航班、預約），圓點會塗滿。
  - `tz: "home"`：這個時間是出發地時間（例如在桃園機場的時間）。
  - `t` 不是時間（例如 `"加碼"`）時，不參與「現在／下一站」。
- 交通段：`{ t: "13:15", move: "jr", desc }`
