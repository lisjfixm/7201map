# Sprint vdb 0.14 — 計畫 / 契約 / 計時表

基線：tsc 0；192 tests pass；雙 base build 成功（vdb 0.13）。

## 切片
- **A 怪物 v2 剪影對齊**：creatures.ts 四隻程序化幾何/姿態對齊 `reference/monsters/*-v2.png`；creatureParams 守門不變；測試同步。
- **B 檢視持久化＋進度列**：存檔選用欄位 `inspectedCreatureIds?: string[]`（向後相容、非法過濾）；App 寫入存檔槽；進度面板「怪物觀察 n/4」；測試。
- **C 材質 wrapper 拆 chunk＋polish**：three-free 貼圖 wrapper 拆純模組並 manualChunks 獨立 chunk；測 chunk 變化；站位/能見度/節奏複掃、detailTier 氛圍、回歸與回收掃描。

## 鎖定
- 身高 1.45–2.05m；低面數程序化幾何；無 GLTFLoader/GLB；既有材質鍵優先；creatureParams 幅度守門；reduced-motion / detailTier / dispose 守門不破。
- 存檔 schema 向後相容；不新增 PuzzleId/CLUE/成就/結局旗標；14 件音訊不動；不 rsync、不 commit/push、不部署。
- 驗證：`npx tsc --noEmit`；`npx tsx --test "src/**/*.test.ts"`；`VITE_BASE=/7201map/ npx vite build`；root base build。

## 計時表（HKT）
| 階段 | 起 | 訖 | 備註 |
|---|---|---|---|
| 基線/盤點 | 15:31 | 15:35 | tsc 0、192 綠；四張 v2 圖核對 |
| A 實作 | 15:35 | 16:04 | creatures.ts 重構＋測試同步 |
| B 實作 | 15:35 | 16:00 | schema/ App/ 進度列＋測試 |
| C 實作 | 15:35 | 16:14 | builders 模組拆出＋manualChunks＋polish 複掃 |
| 整合驗收 | 16:14 | 16:18 | tsc 0、195 綠、雙 build 成功 |
| 升版 0.14 | 16:18 | 16:20 | version.ts / package.json / metadata.json / README |

## 結果
- 測試 192 → 195（持久化正規化 1、canvas builders 2；含既有回歸）。
- Chunk（min/gzip kB，subpath base）：SceneEngine 366.10/107.22 → 356.81/104.58；新增 material-canvas-builders 22.37/6.43；three-vendor 668.63/166.90 不變；index 376.38/118.62。
- 怪物身高（standard/high/ultra）：muwen 1.877–1.881、gongzhan 1.673–1.679、qixun 1.510–1.518、luoyu 1.515–1.523。

## 留待辦
- 表面刻面/風化/潮濕光澤無法以純圖元重現；muwen 胸腔僅脊盒示意肋骨、無臉頰凹陷腔體；gongzhan 肩頸為靜態姿態、眼為單一球體；qixun 受身高下限約束蹲姿偏高；luoyu 牙齒為小圓錐、無龜裂紋。
- 四區 instanced 雜物數量未套 qualityProfile.clutterMultiplier / getZoneDetailBudget 預算系統（與現有 builder 體系一致）。
- 既有 backlog：07_eye_zone 迴圈接縫偏短；除死亡/真結局外結局短音未補；解謎房氣氛音落預設主題；鼻區 B/C 候選音檔未定案；醒來 TTS 純字幕；bun.lock 待同步；PMREM 之外舊裝置/WebGL1 降級幀數與 composer restore 路徑無 headless 覆蓋；12 寵物自動戰鬥 AI 數值化；技級成長模擬器。
