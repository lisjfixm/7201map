# Sprint vdb 0.28 — 計畫 / 契約 / 計時表（最後一輪收斂）

基線（2026-12-02 01:26:07 HKT）：tsc 0；559 tests pass／0 fail（連跑兩次）；雙 base build 成功（vdb 0.27 終局）。
終局（2026-12-02 01:32:42 HKT）：tsc 0；563 tests pass / 0 fail / 0 skipped；雙 base build 成功；vdb 0.28。全量連跑兩次穩態無 flake。

## 切片實作結果

### C1 狀態機流程對齊＋registry builder 簽名（s_000XRb6ZheF）
- **phaseFlow 對齊文件化（不補邊）**：親核 App.tsx 五個 `transitionScreen` 轉移點（589 play／608 studio／632 wake／656 loading／702 play），無一指向 menu；死亡 sting 是 E1 計時逾時重置轉盤、真結局 sting 是 Z29 solved 短音，兩者皆留 play/studio；唯一 `location.reload()` 為 WebGL 初始化失敗退路。矩陣刻意不補 play／結局／studio／wake／loading→menu 邊，禁止臆造流程；`phaseFlow.ts` 檔頭補註解記明現況與未來接線條件。`phaseFlow.test.ts` 補 1 例：四條回選單邊 `canTransition` 回 false、`nextPhase` 保留當前階段。
- **registry 槽位型別收斂**：`ZoneBuilder = (mats, ...args: any[]) => BuiltZoneResult` → `(mats: LabMaterialLibrary, quality?: QualityPreset, reducedMotion?: boolean) => BuiltZoneResult`；移除 eslint-disable any，全檔無 `any`。Z00 blueprint／Z03／Z04 走 scalePreset 路徑、在 `buildZoneScene` 內直接按名呼叫，不經記錄槽位，故以 `type SlotZoneId = Exclude<ZoneId, 'Z00' | 'Z03' | 'Z04'>` 移出 `BUILDERS` 記錄（槽位 37→34）；呼叫邏輯、builders 檔案、執行期參數傳遞皆未動。純型別重構。

### C2 BGM 預載 once 監聽對稱解除（s_000XRb6Bm0S）
- **具名 handler＋對稱 detach**：`preloadAllAudio` 三個 `{ once: true }` 監聽（canplaythrough／loadeddata／error）改具名 `onReady`／`onError`；`preloadListeners` 陣列登記每元素 handler 參考；`settle` 在 `done.add(index)` 後呼叫 `detachPreloadListeners`，對三事件以同一參考 `removeEventListener`。once 已自拆者再 remove 為無操作；保留防重 Set、total===0 早退、無 window 退化 Promise.resolve。
- **測試 3 例**：settle 後三事件監聽歸零（ready／error 混合）；連續兩輪呼叫建新元素（28 件）不疊掛、無殘留舊監聽、`getAudioAssetCount()` 仍 14；全 error 退路照樣 settle、promise resolve 不 hang。bed／sting 單例元素、fading、`pauseAllBgm`／`stopAllBgm`／`playSting`／`setZoneBgm`／`setStateBgm` 未動。

## 基線 → 終局 chunk（min／gzip KB，subpath base `/7201map/`）
| chunk | 0.27 終局 | 0.28 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 361.75／105.69 | 361.73／105.68 |
| index | 381.42／120.37 | 381.62／120.42 |
| material-canvas-builders | 22.43／6.48 | 22.43／6.48（不變） |
| zone-lighting | 0.99／0.53 | 0.99／0.53（不變） |
| CSS | 61.35／12.03 | 61.35／12.03（不變） |
| react-vendor | 218.22／68.14 | 218.22／68.14（不變） |
| ray-hit-target | 0.26／0.19 | 0.26／0.19（不變） |

root base：SceneEngine 361.72／105.67、index 381.60／120.41、three-vendor 668.63／166.90。index 微增來自 BGM 預載 detach 步驟與槽位型別註解；SceneEngine 微降屬打包 hash 與切片邊界浮動，無 vendor 變動。

## 測試
559 → 563；0 fail／0 skipped；全量連跑兩次皆 563／0 fail。新增 4：狀態機回選單邊 1、BGM 預載對稱解除 3。測試檔 63（無新增檔，案例補入既有檔）。既有回歸全保留。

## 邊界核對
- 16 m4a 完整、14 預載斷言不變；孤兒鼻區 B/C 未接線未刪；存檔 schema v1 向後相容，未新增不相容欄位；未碰 `.github/workflows`、狀態機架構、渲染管線、關卡／台詞／線索／成就。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署 gh-pages；node_modules symlink 未動；線上維持 vdb 0.9。
- 版本三處同步：version.ts vdb 0.28／0.28.0、package.json 0.28.0、metadata.json vdb 0.28。

## 留待辦（收斂分類見 `reference/backlog-classified-vdb0.26.md`，內容已更新至 0.28）
- 代碼待修 6 項：filesCollected 嚴格 CLUE_MAP 驗證（相容政策前置）、三個 lifecycle 守門接線（手勢旗標前置）、legacy 寫前正規化、detailDressing tier 倍率、Z29 第五週目 predicate、跨切片 attribution。
- 實機待驗 8 組、設計待案 10 類，分類同前輪清單，本輪未擴增。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線／盤點 | 01:26:07 | 01:28 | 約 2 min（含三項目標親讀核對） |
| C1／C2 平行實作 | 01:28 | 01:31 | 約 3 min（平行；C1 約 3.0、C2 約 3.1 min） |
| 整合覆核＋驗收＋升版＋文檔 | 01:31 | 01:32:42 | 約 1.7 min |
| **總牆鐘** | 01:26:07 | 01:32:42 | **約 6.6 min** |
