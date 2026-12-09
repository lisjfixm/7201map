# Sprint vdb 0.16 — 計畫 / 契約 / 計時表

基線（2026-12-01 21:09:02 HKT）：tsc 0；217 tests pass；雙 base build 成功（vdb 0.15）。

## 切片
- **A BGM 迴圈代碼層**：bgmManager 軟迴圈淡接排程（純函式可測），不重製音檔；限制定入待辦。
- **B 熱路徑 + 純模組續拆 + 怪物/raycast 邊界**：aperture 收集抽純函式、每幀 scratch 複用；creature ray target 解析抽純函式；守門測試；creatureParams 節奏微調（守門不變）；續 three-free 模組。
- **C 設定/存檔審查 + 文檔**：settings 邊界補測；存檔遷移回歸再掃；README/backlog 更新。

## 鎖定
- 環境光 0x1a1a22/0.35；主光 0xff3b30；輔光 0x3a6b5f；眼高 1.7m；門 0.95×2.1m。
- 存檔 schema 向後相容；不新增 PuzzleId/CLUE/成就/結局旗標；14 件音訊不動；不 rsync、不 commit/push、不部署。

## 基線 chunk（min/gzip kB，subpath base）
index 376.66/118.73；SceneEngine 358.06/104.99；three-vendor 668.63/166.90；wake-pose 0.30/0.20；material-canvas-builders 22.37/6.43；cassettePlayers 2.19/1.01；react-vendor 218.22/68.14；CSS 61.11/11.96。

## 計時表（HKT，真實牆鐘）
- 基線起：21:09:02；整合完成：21:30:53。**總牆鐘約 22 min**（三切片並行；非時段工時加總）。
- 切片執行時長（子 Agent 回報 duration，僅供參考）：A 約 6.3 min、C 約 6.2 min、B 約 16.5 min；整合覆核由組織者親自複跑 tsc／測試／雙 build。

## 整合驗收結果（21:30 複跑）
- `npx tsc --noEmit`：0 錯。
- `npx tsx --test "src/**/*.test.ts"`：**247 tests / 247 pass / 0 fail**（基線 217；案例涵蓋 BGM 排程、aperture/ray 邊界、設定/存檔回歸；既有回歸全保留）。
- 雙 base build 成功：`VITE_BASE=/7201map/ npx vite build`、`npx vite build`。
- 邊界：16 m4a（14 預載＋2 孤兒）；無 GLTFLoader 引入（僅註記）；staging 鏡像零更動；未 commit/push/部署。

## 最終 chunk（min/gzip kB，subpath base）
- index 377.73/119.10；SceneEngine 357.67/105.07；three-vendor 668.63/166.90（未變大）；portal-apertures 0.24/0.18；ray-hit-target 0.24/0.19；wake-pose 0.30/0.20；material-canvas-builders 22.37/6.43；cassettePlayers 2.19/1.01；react-vendor 218.22/68.14；CSS 61.11/11.96。

## A 切片：BGM 軟迴圈（交付）
- 純函式 `loopFadeState({duration, currentTime, tailWindow, baseRatio}) → {ratio, inTailWindow, secondsToLoop}`；尾段 1.5s 線性淡出、迴圈重置後頭段淡入；非法 metadata 中性退化。
- 接線：`applyLoopFade` 守門 duration 有限且 >0；`loopFadeTimers` 100ms poller，對照既有 elementTimers/bedPauseTimers；crossfade 進行中讓出音量；`stopAllBgm` 統一 clearInterval。
- 限制：HTMLAudioElement 無取樣級位置，無法精準 gapless crossfade；軟淡化僅音量層遮蔽接縫 click/dip。精準迴圈待辦：WebAudio `AudioBufferSourceNode` 排程兩段 buffer 銜接（需評估解碼記憶體與既有 `<audio>` 退路相容）。

## B 切片：熱路徑與純模組（交付）
- 新模組：`src/three/portalApertures.ts`（`collectOpenApertures`，門檻 `APERTURE_OPEN_PROGRESS=0.55`，out 陣列複用）；`src/three/rayHitTarget.ts`（`findTargetOwner`／`resolveRayHitTarget`，maxDistance 2.8，非有限距離排除）。
- 熱路徑：tick 每幀與 cabinet toggle 複用 `scratchApertures`／`scratchObstacles`；`getActiveZoneColliders(zone, out?)` 向後相容；owner 反查三處（cassette/prop/creature）委託泛型。
- 怪物待機節奏：**不改**（見 README 條目；守門上限不變）。
- 待辦：aperture 記錄本輪仍每幀新建（記錄同步讀取不跨幀，逐 portal 記錄複用需處理換區 tuple 引用失效）；`clampToWalkBounds` 內障礙物 filter 每呼叫新陣列；crosshair/hover `.map` 陣列（75ms 節流冷路徑）；其餘 three-free 模組仍併引擎 chunk，待實機首屏量測。

## C 切片：設定/存檔審查（結論與 backlog，供整合撰寫 README v0.16 條目）

### 審查結論
- **settings（`src/data/settings.ts`）**：預設值、持久化鍵 `lab7201_settings_v1`、布林嚴格型別（字串 `"true"`/`"false"`/數字不強轉真值）、數值非有限守門、volume 0..1 與滑鼠/觸控靈敏度 0.2..2 clamp、`quality`/`touchHandedness` 列舉守門、unknown 鍵不洩出、persist→load round-trip 後型別正確，均核對通過。**未發現真實守門缺口，本輪未改 settings.ts。**
- **存檔（`puzzleEngine.ts` / `saveSlots.ts`）**：多槽與單槽路徑對 legacy 完全空物件、`null`、陣列根、混雜型別欄位皆不爆；新欄位缺省正確、非法值丟棄；`inspectedPropIds`/`inspectedCreatureIds` 反向錯掛不遷欄。`STORAGE_KEY=lab7201_save_v3` 與 schema 版本未升，向後相容成立；未新增 PuzzleId/CLUE/成就/結局旗標，未動音訊檔與 14 件計數斷言。

### 本輪補測（13 個 top-level test，整合時計入 README 測試增減）
- **settings 6**：字串布林拒絕並回預設；clamp 貼邊值精確保留、越界鉗制；有限越界 clamp vs 非有限/非數值回預設 1；unknown 鍵不洩出；非純量欄位回預設；persist→load 型別正確且丟雜鍵。
- **puzzleEngine 4**：空物件/null/undefined/陣列/純量根容錯；混雜型別欄位降預設；modern 存檔 round-trip 再過濾非法條目；檢視 id 錯掛不遷欄。
- **saveSlots 3**：store 根 null/陣列/字串/數字/非陣列 slots 降空列表；legacy 空物件/null/陣列根遷入槽 0 為無選用欄位的新檔；malformed 條目過濾（既有案例保留）。

### 留待辦（供整合）
- **存檔布林守門一致性（觀察項，非阻塞）**：`normalizeSaveState` 的 `e5BackupCable` 目前用 `Boolean(source.e5BackupCable)` 真值轉換，字串 `'false'` 這類混雜型別會被還原為 `true`，與 settings 的嚴格布林守門不一致。向後相容前提下，日後可改為僅認真布林（非布林 → `false`）。
- 引擎耦合路徑（composer 鏈重建、PMREM 環境貼圖重建、陰影 map 刷新、動畫循環重啟）仍無 headless 覆蓋，需實機或模擬 WebGL context 測試（沿用 v0.15 留待辦）。
- 既有 backlog 延續：07 眼區 BGM 迴圈接縫、其餘結局短音未補、解謎房氣氛音落預設主題、鼻區 B/C 候選音檔未定案、醒來 TTS 純字幕、bun.lock 同步、12 寵物 AI 數值化、技級成長模擬器。
