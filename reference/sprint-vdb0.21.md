# Sprint vdb 0.21 — 計畫 / 契約 / 計時表

基線（2026-12-01 23:17:15 HKT）：tsc 0；393 tests pass；雙 base build 成功（vdb 0.20）。
終局（2026-12-01 23:33:53 HKT）：tsc 0；433 tests pass / 0 fail；雙 base build 成功；vdb 0.21。

## 切片實作結果

### A reduced-motion 壓制接線（s_000XEOCrp1g）
- 引擎快取 OS `prefers-reduced-motion`；新純函式 `resolveHeadBobEnabled(headBob, reducedMotion)`：reducedMotion 真強制關 bob、不覆寫玩家設定；bobOffset 歸零、phase 保留。
- 怪物 builder 第 5 參數轉發 reducedMotion 至 createCreature；既有守門下呼吸/擺幅/迷霧歸零。
- UI 無限動畫收斂；dock 滑動/門簾淡入 transition 移至 CSS 類別。
- 測試 +6（controller 4、creatureParams 1、creatures 1）。

### B portal 一致性＋互動純函式（s_000XEOCTg0j）
- 40 筆可通行 target 全合法、無懸空；12 條單向邊為設計 intentional；法線/寬高信封/接地/無重疊全過。
- `interactionTargets.ts`：距離門檻常數表、優先級表、`isWithinReach`/`isCandidatePickable`/`resolveInteractionTarget`；引擎六段掃描複用，行為等價。
- `portalConsistency.ts`：邊蒐集、懸空/單向偵測、幾何守門、重疊偵測。
- 測試 +21（interactionTargets 11、portalConsistency 10）。

### C 熱迴圈配置＋bundle（s_000XEOC5vqf）
- 8 條模組層 scratch 列表覆蓋 75ms 準星、48ms pointermove 兩條高頻路徑；清空重填、不跨幀留存。
- `portalAnimation.ts`（damping/開合門檻/縫隙能見度，dampProgress 不 import three）、`crosshairLabels.ts`（標籤組裝去重複），各獨立 chunk。
- 測試 +13（animation 9、labels 4）。

## 基線 → 終局 chunk（min／gzip kB，subpath base）
| chunk | 基線 | 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 358.85／105.19 | 360.62／105.71 |
| index | 380.22／119.97 | 380.26／119.99 |
| CSS | 61.11／11.96 | 61.35／12.03 |
| crosshair-labels | — | 0.32／0.21（新） |
| portal-animation | — | 0.33／0.19（新） |

## 測試
393 → 433（+40：A 6、B 21、C 13）；0 fail／0 skipped。

## 邊界核對
- 16 m4a 完整；14 預載斷言未動；無 GLTFLoader；四怪物落點座標/朝向未動；puzzleEngine/settings/bgmManager/monologue mtime 早於基線。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署；node_modules symlink 未動。
- 版本三處同步：version.ts vdb 0.21／0.21.0、package.json 0.21.0、metadata.json vdb 0.21。

## 留待辦（已寫入 README）
- Wake 過場呼吸起伏、手電筒肩腰微晃未收斂；matchMedia 無 change 監聽，中途切偏好待重進重建。
- 熱迴圈 click 陣列/每幀輸入物件/迷你圖物件待實機 GC profiling；統一排序解析器重構待後續。
- portal 門檻高程/返場門 flush 對齊待實機走查；跨切片 chunk 位元組 attribution 待版本快照重建。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線/盤點 | 23:17:15 | 23:17:47 | 約 1 min |
| A／B／C 平行實作 | 23:17 | 23:31 | 約 14 min（平行） |
| 整合覆核＋驗收 | 23:31 | 23:33:53 | 約 3 min |
| **總牆鐘** | 23:17:15 | 23:33:53 | **約 16.6 min** |
