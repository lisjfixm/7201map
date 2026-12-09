# Sprint vdb 0.24 — 計畫 / 契約 / 計時表

基線（2026-12-02 00:13:56 HKT）：tsc 0；492 tests pass；雙 base build 成功（vdb 0.23）。
終局（2026-12-02 00:27:34 HKT）：tsc 0；510 tests pass / 0 fail / 0 skipped；雙 base build 成功；vdb 0.24。全量連跑兩次穩態無 flake。

## 切片實作結果

### A 陣列 GC 與 once 規則（s_000Xp26V9W3）
- pointerup 點擊路徑 puzzle／卡帶／道具／怪物四組候選由 `.map()` 複製改走既有 scratch 陣列（`length=0` 後 push）。
- 控制器 `resolveObstacleCollisions`／`clampToWalkBounds` 移除每呼叫 `.filter()` 配置，改迴圈內聯守門（非有限／倒置障礙箱 continue），行為等價。
- `monologue.ts` 抽 `shouldPlayMonologue(line, heardIds)`／`recordedMonologueIds(lines)` 純函式；App `triggerMonologue` 改複用。once 規則核對一致：once 聽過不重播、可重複線每次觸發、heard 清單只記 once id。
- 冷路徑保留：hover 材質 clone、迷你圖快照、存檔 Set 重建、zone 組裝期陣列。
- 新增測試：once 守門／resolver 跨呼叫獨立／aperture out 陣列清空／障礙箱跨呼叫守門。

### B 怪物 rig dispose 對稱（s_000Xp2679nS）
- 逐項核對四怪物 rig：自有 geometry、客製材質、共用桶材質、共用貼圖在 handle dispose 與引擎 traverse 兩路徑釋放對稱；traverse 已全覆蓋，共用材質與接觸陰影／迷霧貼圖不誤釋。
- 採方向 (b)：不擴張 `BuiltZoneResult` 介面；`resourceOwnership.ts` 補 `splitDisposableMaterials(material, sharedMaterials)` 分桶守門（不變更輸入）。
- 新增 `creatureDisposal.test.ts`：自有資源釋放、共用桶保留、`group.children` 清乾淨；`resourceOwnership.test.ts` 補分類守門。

### C 映射／flake／續拆回收（s_000Xp26ix50）
- 映射測試：四怪物 id 前綴／kind／zoneId／鎖定名稱雙向一致；Z07/Z11/Z15/Z18 各有 inbound 門洞抵達、無孤立怪物區。
- flake 排查：59 個測試檔無未固定隨機、無時序依賴、無跨檔共享可變狀態；單次失敗屬 runner 並行競態不可重現，未為修改生產碼。
- 續拆：`qualityConfig.ts` 補 `resolveBulkheadTone(profile)`（core→red、lab/cold/surveillance→cold、其餘→warm），`detailDressing` 改委派。
- 回收複掃：監聽器 13:13 成對，資源釋放對稱，bloomPass dispose 仍在。
- 報告 `reference/audit-mapping-flake-slice-c.md`。

## 基線 → 終局 chunk（min／gzip kB，subpath base）
| chunk | 基線 | 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 360.66／105.70 | 360.91／105.60 |
| index | 380.87／120.23 | 381.00／120.29 |
| zone-lighting | 0.69／0.41 | 0.69／0.41（不變） |
| ray-hit-target | 0.26／0.19 | 0.26／0.19（不變） |
| CSS | 61.35／12.03 | 61.35／12.03（不變） |

## 測試
492 → 510；0 fail／0 skipped；全量連跑兩次皆 510／0 fail。

## 邊界核對
- 16 m4a 完整；14 預載斷言未動；無 GLTFLoader；四怪物落點/朝向未動；settings/bgmManager/creatures.ts mtime 早於基線；存檔 schema 向後相容。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署；node_modules symlink 未動。
- 版本三處同步：version.ts vdb 0.24／0.24.0、package.json 0.24.0、metadata.json vdb 0.24。

## 留待辦（已寫入 README）
- BGM once 監聽器解除；每幀移動輸入物件、迷你圖 pose 生命週期待實機 GC／幀數 profiling。
- scuffs 平行公式待評估統一走 resolver；keep-out／門洞閉包日後若抽離需先重塑傳參記錄。
- 既有 backlog 延續：Z29 第五週目資料層 predicate、Z23 反向連結、filesCollected 嚴格驗證、enter_zone 無 any 回退、跨切片位元組 attribution、three-free 模組獨立分包待實機量測。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線/盤點 | 00:13:56 | 00:15:03 | 約 1.1 min |
| A／B／C 平行實作 | 00:15 | 00:25 | 約 10 min（平行） |
| 整合覆核＋驗收 | 00:25 | 00:27:34 | 約 2.6 min |
| **總牆鐘** | 00:13:56 | 00:27:34 | **約 13.6 min** |
