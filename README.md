# GRAND CONQUEST 世界領土爭霸

瀏覽器遊戲。`server.js` 同時提供遊戲頁面和 `/ws` WebSocket 房間連線，玩家可用房號或邀請連結跨裝置加入多人自訂對戰。

## 本機執行

需要 Node.js 22 以上。執行 `npm start`，開啟 `http://localhost:3000`。執行 `npm test` 驗證建房、加入、重連寬限期、靜態白名單安全與訊息轉送。

## 公開部署

修改介面上的 Tailwind 樣式後，執行 `npm ci` 和 `npm run styles`，將更新的 `game.css` 一起提交。遊戲直接載入編譯好的 CSS，啟動伺服器不需要安裝 Tailwind。

將此倉庫作為 Render Web Service 部署，Runtime 選 Node，Start Command 設為 `npm start`。同一個公開 `https://` 網址提供網頁及 `wss://` 連線，前端會自動偵測 `/api/health` 並使用同來源 WebSocket。

多人房間只保存在目前執行中的伺服器記憶體。重啟或休眠會關閉房間，因此正式長時間對戰應使用不會休眠、單一實例的服務方案。瀏覽器突然消失時，伺服器會清理超過 90 秒無訊息的連線；手機短暫切到背景（例如分享邀請連結）時提供 20 秒房主重連寬限期並自動重連。遊戲操作即時轉送，房主每秒送一次戰局校準；實際延遲仍由玩家網路及部署區域決定。
