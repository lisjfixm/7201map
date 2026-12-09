# Sprint vdb 0.26 — 計畫 / 契約 / 計時表（收尾分類輪）

基線（2026-12-02 00:55:47 HKT）：tsc 0；533 tests pass／0 fail（連跑兩次）；雙 base build 成功（vdb 0.25）。
終局（2026-12-02 01:07:42 HKT）：tsc 0；540 tests pass / 0 fail / 0 skipped；雙 base build 成功；vdb 0.26。全量連跑兩次穩態無 flake。

## 回歸掃描結果（域｜分類）

| 域 | 結論 | 分類 |
|---|---|---|
| 狀態機 `phaseFlow`＋App 轉移點 | 邊矩陣覆蓋 menu→loading→wake→play↔studio；五個 `transitionScreen` 守門無繞過直寫；鍵盤門禁一致 | 無缺口 |
| 存檔／設定 `saveSlots`／`puzzleEngine`／`settings` | 向後相容、型別收斂、壞檔隔離、同步 flush、冪等；legacy 寫入政策差異留待辦 | 無缺口（1 設計項留待辦） |
| lifecycle 守門 `lifecycleGuards`／`bgmManager`／SceneEngine | 7 監聽器 add/remove 成對；pause/stop 清計時器；play catch 不退例外 | 無缺口（3 純守門未接線留待辦） |
| 品質預算 `qualityConfig`／`detailDressing` | tier 倍率／預算接入完整，37 區預算無 NaN／負值；papers／rubble／scuffs 密度平衡留待辦 | 無缺口（1 設計項留待辦） |
| 資源回收 `resourceOwnership`／`instanceDisposal`／`creatureDisposal`／disposeBuiltZone | traverse 覆蓋幾何／buffer／材質閘門／貼圖／陰影 RT；終態拆卸補齊 bloomPass | **2 處 code-fixable，已修** |
| 解謎／線索／成就 `puzzleData`／`puzzleEngine`／`laboratoryData` | 9 謎題前置鏈、13 線索無懸空、無環死鎖、無重複 id；zoneId／linkedTargetZone 合法 | 無缺口（測試層缺口已補） |
| 檢視池 `creatureInspections`／`propInspections`／`inspectProps` | 4＋6 id 前綴不交集、zoneId 合法、kind 對應、中英文案非空無佔位 | 無缺口（測試層缺口已補） |
| 音訊主題 `bgmManager` | 37 區全覆蓋；14 預載斷言不變；death／trueEnding sting、兩卡帶接線；B/C orphan 保留 | 無缺口（候選取捨設計待案） |
| 文案佔位 全 src | 無 TODO／TBD／XXX／佔位／lorem；20 內白、37 區 prompt、12 材料卡、6 恐怖房雙語齊全 | 無缺口（UI chrome EN 欄位設計待案） |

## 切片實作結果

### A 狀態機／存檔／lifecycle／品質／回收（s_000XRxtipIw）
- 修復 1：終態 `dispose()` 補 `bloomPass?.dispose()`（先於 `composer?.dispose()`）並置 null。three r187 `EffectComposer.dispose()` 不釋放 pass 內部 render target；其餘 5 條拆卸路徑原本已成對。
- 修復 2：`stripDataTextureMaps` 九貼圖槽位清單改複用 `resourceOwnership.MATERIAL_MAP_FIELDS`，消除內聯雙份漂移。
- 新增 `src/three/sceneEngineDisposal.test.ts`（3 例）：composer／bloomPass 1:1 成對、終態先放 bloom 再放 composer、strip 路徑引用共享欄位清單且不再內聯重抄。

### B 解謎線索／檢視／音訊／文案（s_000XRxtikXa）
- 源碼 0 處改動；補 headless 測試 4 例：
  - `puzzleData.test.ts`：前置線索 ⊆ 線索清單；`getZonePuzzleId` 往返／Z07 特例／非謎題區回 null。
  - `inspectPropsZones.test.ts`：built prop 與 spec 的 zone／title／kind 對照、id 詞幹對 handle kind。
  - 新增 `src/three/docWiring.test.ts`：世界線索掛載所屬區；DOC-23／DOC-28／DOC-30 三筆非實體節點。

## 基線 → 終局 chunk（min／gzip KB，subpath base `/7201map/`）
| chunk | 0.25 終局 | 0.26 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 360.86／105.58 | 360.80／105.53 |
| index | 381.32／120.31 | 381.32／120.31（不變） |
| zone-lighting | 0.99／0.53 | 0.99／0.53（不變） |
| ray-hit-target | 0.26／0.19 | 0.26／0.19（不變） |
| CSS | 61.35／12.03 | 61.35／12.03（不變） |
| react-vendor | 218.22／68.14 | 218.22／68.14（不變） |

root base：SceneEngine 360.79／105.52、index 381.30／120.30、three-vendor 668.63／166.90。SceneEngine 因移除內聯重複陣列略縮。

## 測試
533 → 540；0 fail／0 skipped；全量連跑兩次皆 540／0 fail。新增 7：A 3、B 4。測試檔 60 → 62。既有回歸全保留。

## 邊界核對
- 16 m4a 完整、14 預載斷言不變；孤兒鼻區 B/C 未接線未刪；無 GLTFLoader／GLB；四怪物落點／朝向未動；存檔 schema v1 向後相容，未新增不相容欄位；未碰 `.github/workflows`。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署 gh-pages；node_modules symlink 未動；線上維持 vdb 0.9。
- 版本三處同步：version.ts vdb 0.26／0.26.0、package.json 0.26.0、metadata.json vdb 0.26。

## 留待辦
收斂分類見 `reference/backlog-classified-vdb0.26.md`：代碼待修 14 項（e5BackupCable 嚴格布林、filesCollected 嚴格驗證、BGM once 顯式解除、RNG 去重、守門接線、寫前正規化、narrative default、tier 倍率、matchMedia change、狀態機 play→menu 邊、Z29 predicate、觸控慣手常數、builder 簽名、跨切片 attribution）；實機待驗 8 組；設計待案 10 類。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線／盤點 | 00:55:47 | 00:56 | 約 0.2 min |
| A／B 平行掃描修復 | 00:56 | 01:05 | 約 9 min（平行；A 約 8.0、B 約 9.9 min） |
| 整合覆核＋驗收＋升版＋文檔 | 01:05 | 01:07:42 | 約 2.7 min |
| **總牆鐘** | 00:55:47 | 01:07:42 | **約 11.9 min** |
