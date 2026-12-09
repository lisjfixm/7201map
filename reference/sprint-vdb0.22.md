# Sprint vdb 0.22 — 計畫 / 契約 / 計時表

基線（2026-12-01 23:39:57 HKT）：tsc 0；433 tests pass；雙 base build 成功（vdb 0.21）。
終局（2026-12-01 23:52:49 HKT）：tsc 0；468 tests pass / 0 fail；雙 base build 成功；vdb 0.22。

## 切片實作結果

### A 狀態機轉移守門（s_000Xpcqf8KK）
- `src/components/phaseFlow.ts`：BootPhase 五階段、轉移矩陣（menu→loading→wake→play、play↔studio）、`canTransition`／`nextPhase`／`isBootPhase`；非法/未知/nullish 保留當前態不爆。
- 焦點/暫停純判定：`phaseHoldsPointerLock`／`phaseAcceptsKeyboardInput`／`phaseIsCutsceneOrBoot`。
- App 五個 setScreen 改走 `transitionScreen` 守門，合法流程等價。
- 測試 +13（5×5 全表、walkthrough、非法保留、守門邊界、焦點判定）。

### B 成就結局資料審查（s_000XpcqHDeg）
- 9 PuzzleId、13 線索、卷宗 zoneId／linksToPuzzle 全解析無懸空、無重複；先決圖 DFS 無環；冪等收集。
- 五週目真結局鏈資料層可追溯；補 `normalizeLoopLevel`（1..5 整數守門）；E1 線索表由定義表派生。
- 測試 +12（資料 5、引擎 7）。

### C 互動尾巴＋回收複掃（s_000XpcqsGhn）
- 互動純函式補角度/不可見/破斷/非有限/owner 穿透/空候選案例；`resolveRayHitTarget` 補負距離守門。
- 回收：三層 composer/bloomPass 失敗退路補 `bloomPass.dispose()`；監聽器對稱、釋放對稱複掃無新缺口。
- `zoneLighting.ts` 補 `resolveLoopAtmosphereScalars`，併回 zone-lighting chunk。
- 測試 +8（interactionTargets 7、rayHitTarget 1）。

## 基線 → 終局 chunk（min／gzip kB，subpath base）
| chunk | 基線 | 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 360.62／105.71 | 360.71／105.71 |
| index | 380.26／119.99 | 380.73／120.17 |
| zone-lighting | 0.25／0.19 | 0.41／0.28 |
| ray-hit-target | 0.24／0.19 | 0.26／0.19 |
| CSS | 61.35／12.03 | 61.35／12.03（不變） |

## 測試
433 → 468（+35：A 13、B 12、C 8）；0 fail／0 skipped。

## 邊界核對
- 16 m4a 完整；14 預載斷言未動；無 GLTFLoader；四怪物落點/朝向未動；settings/bgmManager/monologue mtime 早於基線；存檔 schema 向後相容。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署；node_modules symlink 未動。
- 版本三處同步：version.ts vdb 0.22／0.22.0、package.json 0.22.0、metadata.json vdb 0.22。

## 留待辦（已寫入 README）
- Z29 第五週目資料層 predicate 待流程切片協調；Z23 反向連結不閉合；filesCollected 嚴格驗證待評估存檔相容。
- 怪物 rig dispose 接線、BGM once 監聽器解除；click 陣列/每幀輸入物件/迷你圖 pose 待實機 GC profiling。
- 狀態機待補 play/結局→menu 邊；跨切片 chunk 位元組 attribution 待版本快照重建。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線/盤點 | 23:39:57 | 23:40:25 | 約 1 min |
| A／B／C 平行實作 | 23:40 | 23:51 | 約 11 min（平行） |
| 整合覆核＋驗收 | 23:51 | 23:52:49 | 約 2 min |
| **總牆鐘** | 23:39:57 | 23:52:49 | **約 12.9 min** |
