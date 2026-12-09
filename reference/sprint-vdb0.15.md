# Sprint vdb 0.15 — 計畫 / 契約 / 計時表

基線（2026-12-01 20:52:48 HKT）：tsc 0；195 tests pass；雙 base build 成功（vdb 0.14）。

## 切片
- **A 控制器邊界守門**：firstPersonController 非有限值守門、退化 bounds 守門、門洞 312 portal 寬高一致性；補 5 例單測。
- **B 測試覆蓋補齊**：存檔遷移邊界、降級純函式、檢視分流、BGM 歸類；抽出 `resolveRestoreDimensions` 純函式；補 17 個 top-level test block。
- **C polish + chunk 續拆**：抽 `wakePose.ts` 純模組；檢視卡註記更正；Z07/Z15/Z18 霧密度收斂；回收熱路徑複掃；chunk 量測。

## 鎖定
- 環境光 0x1a1a22/0.35；主光 0xff3b30；輔光 0x3a6b5f；眼高 1.7m；門 0.95×2.1m。
- 存檔 schema 向後相容；不新增 PuzzleId/CLUE/成就/結局旗標；14 件音訊不動；不 rsync、不 commit/push、不部署。

## 基線 chunk（min/gzip kB，subpath base）
index 376.38/118.62；SceneEngine 356.81/104.58；three-vendor 668.63/166.90；material-canvas-builders 22.37/6.43；cassettePlayers 2.19/1.01；react-vendor 218.22/68.14；CSS 61.11/11.96。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線/盤點 | 20:52:48 | 20:56 | 約 3 min |
| A/B/C 平行實作 | 20:56 | 21:04 | 平行 |
| 整合驗收 | 21:04 | 21:05:47 | 約 2 min |
| 升版 0.15 | 21:05:47 | 21:07 | 約 1 min |
| **全輪牆鐘** | **20:52:48** | **21:05:47** | **約 13 min** |

## 結果
- 測試 195 → **217**（控制器守門 5、存檔/降級/檢視/BGM 17；含既有回歸）。
- Chunk（min/gzip kB，subpath base）：SceneEngine 356.81/104.58 → **358.06/104.99**；新 `wake-pose` 0.30/0.20；three-vendor 668.63/166.90 **不變**；index 376.66/118.72；material-canvas-builders 22.37/6.43。
- 門洞：312 portal 寬 0.82–1.04、高 1.85–2.15，全在區間。
- 氛圍：Z07 0.055→0.050、Z15 0.058→0.050、Z18 0.056→0.050；Z11 廊道 0.06 保留。

## 留待辦
- **07 眼區 BGM 迴圈接縫**：`07_eye_zone.m4a` 長 32.56s；manager 僅設 `el.loop=true`，無 loop-point／軌道內淡入淡出；接縫偏短屬音檔本身，本輪未重製。後續選項：重製循環點，或加 WebAudio 迴圈交叉淡化。
- composer 鏈重建／PMREM 環境貼圖重建／陰影 map 刷新／動畫循環重啟為引擎耦合私有方法，無 headless 覆蓋，需實機或模擬 WebGL context 測試。
- 門洞 funnel/pass 半寬與實際門框吻合度、Z03→Z04 門檻高程差、Z20 八角門位對齊，須實機走查。
- play-mode 每幀重建 `openApertures` 陣列（小型 GC 抖動，非洩漏）；可改複用 scratch 陣列。
- `isSoftwareGlContext` 日後 chunk 壓力增大可再移 three-free 模組。
- 既有 backlog：07 之外結局短音未補、解謎房氣氛音落預設主題、鼻區 B/C 候選音檔未定案、醒來 TTS 純字幕、bun.lock 同步、12 寵物 AI 數值化、技級成長模擬器。
