<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/6766beb6-0611-4db1-94be-ab65fed52cbf

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## 線上把玩

**https://lisjfixm.github.io/7201map/**

部署方式：`gh-pages` 分支存放 `vite build` 產出的靜態檔，Pages 從該分支根目錄發布。本地 build 用 `VITE_BASE=/7201map/` 產生子路徑基底；未設此變數時本機 dev 預設根路徑。

## vdb 版本說明（豆包階段）

- **vdb 0.5**：全模組 bug 排查與體驗優化——修復卡鍵（切窗/失焦殘留按鍵）、跨門眼高懸空/下沉、積水法線貼圖雙寫抖動、退出模式後 E1 倒數與門洞過場計時器殘留、BGM 快速切換誤停床曲、卡帶 ended 閉包與計時器洩漏；移動加速度/摩擦平滑、輸入幅度口徑統一；補 12 份卷宗英文摘要、Z32 寬深規格對齊、存檔損毀容錯、對話框焦點管理與鍵盤無障礙支援、重置存檔兩段確認、小地圖載入占位、popover 外部點擊關閉等 UI 打磨。
- **vdb 0.3**：四間恐怖設施新房落地——Z35 磁帶存放庫、Z38 監視器機房、Z40 標本處理室、Z43 單向玻璃觀察廊；補上對應 BGM 主題對照、雙語內白台詞與路線順序；修復 GLB 匯出 DataTexture 失敗；補齊 Z30 值班表/天花風扇、Z32 地面毛巾牙刷/鏽痕/排氣柵/霧面門板/閃爍燈管。
- **已知待補**：07_eye_zone 迴圈接縫偏短；除死亡/真結局外其餘結局短音未補；解謎房專用氣氛音仍落預設探索主題；鼻區 B/C 候選音檔未定案；醒來 TTS 維持純字幕。
- 驗證：`npx tsc --noEmit`、`npx tsx --test "src/**/*.test.ts"`、`npx vite build`。
