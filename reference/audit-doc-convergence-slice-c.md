# 切片 C（vdb 0.25）— 文檔／審計收斂、純模組續拆與回收複掃

日期：2026-12-01（PST）　範圍：`README.md`、`reference/sprint-vdb0.24.md`、`reference/audit-*.md` 對齊；`src/three/zoneLighting.ts`、`src/three/detailDressing.ts`、`src/three/SceneEngine.ts`、`src/three/firstPersonController.ts`、`src/three/builders/*`（唯讀掃描）；既有 three-free 模組。

邊界遵守：未碰 App 狀態機、lifecycle／BGM 接線（切片 A）、存檔槽（切片 B）、monologue／inspection 資料、音訊、`.github/workflows`；未換渲染管線、未重寫狀態機、未動燈色／眼高／門寬；存檔 schema 向後相容；未 rsync／commit／部署。

## 1. 文檔對齊清單

以親跑 `npx tsc --noEmit`、`npx tsx --test "src/**/*.test.ts"`、雙 base `vite build` 輸出為準，核對 README／sprint／audit 與程式實際一致。

### 1.1 已修正的過時／矛盾條目（README「已知待辦」）

| # | 原條目（過時處） | 核對結果 | 修正 |
| --- | --- | --- | --- |
| 1 | 「`clampToWalkBounds` 內障礙物 filter 每幀產生新陣列」 | `firstPersonController.resolveObstacleCollisions`／`clampToWalkBounds` 已於 vdb 0.24 改迴圈內聯守門（`isFiniteObstacle` continue），無每呼叫 `.filter()` 配置；`resolveObstacleCollisions` 內無 `.filter`／`.map`。 | 改述：障礙物過濾已消除每呼叫陣列配置；殘留 `.map` 僅迷你圖快照、hover 材質 clone 等冷路徑。 |
| 2 | 「click 處理器 4 處 `.map`（點擊一次冷路徑）」 | pointerup puzzle／卡帶／道具／怪物四組候選已於 vdb 0.24 改 scratch 陣列（`scratchNodeMeshes`／`scratchCassetteTargets`／`scratchPropTargets`／`scratchCreatureTargets`，`length=0` 後 push）。 | 改述：四組候選已改 scratch 複用；殘留 GC 觀察項為迷你圖快照／pose／每幀 motion 純量／hover clone。 |
| 3 | 「crosshair／hover raycast 目標 `.map`／`.filter` 中間陣列（75ms／48ms 節流）」 | 高頻 raycast 收集已走 scratch；現存 `.map` 為迷你圖快照（`getMinimapSnapshot` doors／puzzles）與 hover 材質 clone 冷路徑；控制器無每幀 `.filter`。 | 改述為冷路徑 `.map` 與 instanced 雜物 GPU 壓力，待實機量測。 |
| 4 | 「pointerup 四組候選與控制器碰撞過濾已消除每呼叫陣列配置」列在回收待辦段 | 屬已完成事實，不應與待辦混列。 | 完成句自回收待辦段移除；BGM once 監聽器解除、每幀輸入物件、迷你圖 pose 生命週期等其餘觀察項保留。 |
| 5 | 「OS `prefers-reduced-motion` 尚未強制壓制頭部 bob（現僅跟隨 App 內頭晃動開關）」 | `resolveHeadBobEnabled(headBob, reducedMotion)` 在 reducedMotion 為真時強制關閉 bob；引擎 tick 傳入 `reducedMotion`，已接線。 | 從 a11y 待辦移除該條；保留 dialog `aria-hidden`、`aria-labelledby`、顯式 `aria-label` 等其餘 a11y 項；註記 bob／怪物擺幅／無限 UI 動畫壓制已接線。 |
| 6 | 「59 個測試檔」 | 現 60 個 `.test.ts`（切片 A 落地 `lifecycleGuards.test.ts`）。 | 檔案數更新為 60。 |
| 7 | 模組續拆條目未列本輪色盤 resolver | `zoneLighting.ts` 新增 `resolveBulkheadPalette(tone)`。 | 補入模組續拆條目；`materialCardCanvas.ts` 自有 `makeRng` 待去重子項保留。 |

### 1.2 核對後保留（非過時，屬活躍 backlog）

- **實機 profiling 項**：門軸 clearance、門洞走查對位、InstancedMesh buffer GPU 回落觀察、WebGL1 舊機降級、composer／PMREM／陰影 map 實際重建、BGM once 顯式解除、每幀輸入物件與迷你圖 pose 生命週期、冷路徑 `.map`／instanced 雜物 GC 壓力。
- **設計取捨項**：結局短音、解謎房氣氛音與鼻區 B/C、醒來 TTS、怪物待機頻率分檔、lighter 姿態、muwen／qixun 剪影細部、解謎／檢視文案、完整 i18n、用字與 BGM 歸類、擴展區雜物倍率、scuffs 平行公式、無障礙其餘項、存檔兩段確認、內白 entry 回退線、卡帶落點覆核。
- **資料層 predicate 項**：Z29 第五週目資料層 predicate、Z23 反向連結、`filesCollected` 嚴格驗證、`e5BackupCable` 嚴格布林、謎題／卷宗 EN 欄位。
- **分包項**：其餘 three-free 控制器／參數模組待實機量測後獨立分包；registry builder `any[]` 簽名；姿態／空間快取耦合；`materialCardCanvas` RNG 去重；跨切片位元組 attribution；狀態機 play→menu 邊。

### 1.3 歷史審計快照處理

- `audit-runtime.md`、`audit-frontend.md`、`audit-audio-data.md` 為早期輪次（vdb 0.4–0.9 區間）的靜態審計快照，檔內已註明「以實跑為準」，本切片不回溯改寫歷史結論。
- 其中 `audit-runtime.md` F-17（`disposeCurrentZone` 未清空 crosshair／地面／迷你圖快取引用）經複核**已於後續輪次解決**：`disposeCurrentZone` 現呼叫 `clearCrosshairTarget()`、清空全部 hover 引用、`floorSurfaceMeshes=[]`、`cachedMinimapObstacles=[]`、重置 `currentSurface`，並釋放道具高亮 clone。該早期發現視為已收斂，不重列待辦。
- `audit-frontend.md` F-09（迷你圖空狀態提示）、F-18（載入 0/0 過渡文案）、搖桿第二指覆寫等 P2/P3 打磨項，本切片未重驗證，維持歷史快照紀錄；是否列入新 backlog 留待前端打磨切片。

### 1.4 版本／計數核對

- 區域數：`ZONE_MAP` 註冊 **37** 區（Z00、Z01–Z32、Z35、Z38、Z40、Z43），與 README 一致。
- 材質卡：M01–M12 共 **12** 張，與 metadata 一致。
- 音訊：**16** 個 m4a；預載清單 **14** 件（10 bed＋2 sting＋2 tape），`bgmManager.test.ts` 斷言 14，未增刪音訊。
- 版本三處：整合階段已統一升為 `version.ts` `vdb 0.25`／`0.25.0`、`package.json` `0.25.0`、`metadata.json` `vdb 0.25`。

## 2. 純模組續拆

### 2.1 已抽取（乾淨候選）

| 新純函式 | 位置 | 說明 | headless 測試 |
| --- | --- | --- | --- |
| `resolveBulkheadPalette(tone: string \| undefined \| null): BulkheadPalette` | `src/three/zoneLighting.ts` | 色盤決策：回傳 `coneHex`／`lightHex`／`glintHex`／`lightIntensity`。red：`0xd94436`／`0xd94436`／`0xff988c`／1.45；cold：`0x9ccae8`／`0x9cd0f2`／`0xbde4ff`／1.75；warm：`0xf5c87a`／`0xffbe66`／`0xf5d7a4`／1.75。未知／nullish／非字串退化 warm 基線；無 renderer／material／DOM 依賴。 | `zoneLighting.test.ts` 補 4 例：red／cold／warm 三盤斷言、未知與 nullish／非字串退化 warm。 |

委派點（`detailDressing.ts`，色值與光強逐字保留，行為等價）：

- 護罩燈錐體色 `coneColor` → `palette.coneHex`。
- 額外補光 `PointLight` 顏色與強度 → `accentPalette.lightHex`／`accentPalette.lightIntensity`。
- 積水反光 glint → `resolveBulkheadPalette(bulkheadTone).glintHex`。

### 2.2 既有 tier 三元改委派

`detailDressing.ts` 四處內聯 detailTier 三元改走既有 three-free `selectDetailTierCount(tier, t1, t2, t3)`，行為等價：

| 位置 | 原三元 | 委派後 |
| --- | --- | --- |
| 牆裂數 | tier1→1／tier2→2／tier3→3 | `selectDetailTierCount(qp.detailTier, 1, 2, 3)` |
| 塵粒數 | 16／28／40 | `selectDetailTierCount(qp.detailTier, 16, 28, 40)` |
| 迷霧片數 | tier≥2 ? 14 : 8 | `selectDetailTierCount(qp.detailTier, 8, 14, 14)` |
| 冷凝水滴數 | 10／16／22 | `selectDetailTierCount(qp.detailTier, 10, 16, 22)` |

### 2.3 評估後未拆（不硬拆）

| 候選 | 位置 | 未拆理由 |
| --- | --- | --- |
| 門洞側別解析（`resolveDoorSide`／`inferDoorSide`）與錨點座標 | `firstPersonController.ts` | 緊密繫於區域幾何佈局與 `effHalfW`／`effHalfD` 計算；控制器本身僅型別 import 資料層，再拆需重塑傳參，屬結構改寫。 |
| `isFreeSpot`／`pickWallSide`／`isNearDoorway` 閉包 | `detailDressing.ts` | 繫於本地可變記錄（`placedFloorItems`／`cutouts`）與本地 `w`／`d`；同 0.24 結論，保留。 |
| builders 內聯色／數值選擇 | `builders/zones*.ts` | 各檔直接 `import * as THREE`，決策與幾何建構耦合；無跨模組複用的乾淨三純塊。 |
| SceneEngine 命中分類／表面標籤 | `SceneEngine.ts` | 操作 Object3D／material 實例，屬引擎耦合；純判定已在 `interactionTargets`／`rayHitTarget`。 |

## 3. 回收／監聽器複掃結論

### 3.1 監聽器 add／remove 成對

| 檔案 | add | remove | 結論 |
| --- | ---: | ---: | --- |
| `SceneEngine.ts` | 13 | 13 | ✅ 成對：window／document／renderer.domElement 12 條＋controls `start` 1 條；`dispose()` 逐一移除，其後 `controls.dispose()`、`resizeObserver.disconnect()`。 |
| `App.tsx` | 1 | 1 | ✅ effect add／cleanup remove。 |
| `ControlDock.tsx` | 2 | 2 | ✅ 成對。 |
| `FirstPersonHud.tsx` | 2 | 2 | ✅ 成對。 |
| `useDialogFocus.ts` | 1 | 1 | ✅ 成對。 |
| `cassettePlayers.ts` | 1 | 1 | ✅ `ended` 監聽在 `releaseAllCassettes()` 解除並清 Map；`stopAllCassettes()` 保留溫快取（既有語義）。 |
| `bgmManager.ts` | 3 | 0 | once 聽者：`canplaythrough`／`loadeddata`／`error` 皆 `{ once: true }`，觸發後自拆；未接顯式 `removeEventListener`，列既有 backlog（見 §5.1）。 |

### 3.2 GPU 資源釋放對稱

| 資源類型 | 釋放路徑 | 結論 |
| --- | --- | --- |
| geometry | `disposeBuiltZone` traverse Mesh／Line／Points → `geometry.dispose()`。 | ✅ 對稱 |
| InstancedMesh buffer | `releaseInstancedMeshBuffers`（`mesh.dispose()`）釋 instanceMatrix／instanceColor／morphTexture；`instanceColor` 引用置 null。 | ✅ 對稱 |
| material | 共用桶（`this.mats.materials`）經 `isSharedMaterial` 保留；非共用 bespoke `m.dispose()`；共用桶不誤釋。 | ✅ 對稱 |
| texture | `collectDisposableTextures` 收集非共用 map 欄位貼圖後 dispose；共用桶貼圖（接觸陰影／迷霧／塵粒）不動。 | ✅ 對稱 |
| 陰影 RT | 區域燈光 `shadow.map` dispose 後置 null（換區、重建前刷新、restore 後刷新路徑）。 | ✅ 對稱 |
| PMREM／環境貼圖 | `createLabEnvironmentTexture` 內 `pmrem.dispose()`；`envTexture` restore 重建與最終 dispose 釋放，失效路徑置 null 並卸 `scene.environment`。 | ✅ 對稱 |
| composer／bloomPass | composer 內部 RT 由 `composer.dispose()`；bloomPass 內部 RT 另由 `bloomPass.dispose()`。本輪複掃 dispose 呼叫點：建構子 fallback、context restored 開場、環境貼圖重建 catch、復原外層 catch、renderFrame 例外退路、最終 `dispose()`。 | ✅ 仍在 |
| 共用桶 | 材質／貼圖共用集合 traverse 前建 `Set`，全程唯讀。 | ✅ |
| 怪物 rig dispose | traverse 釋自有 geometry／客製材質，共用材質與貼圖存活，`group.clear()` 斷引用；`creatureDisposal.test.ts` 斷言守門。 | ✅ 對稱 |
| 計時器 | BGM `elementTimers`／`bedPauseTimers`／`loopFadeTimers` 在 reset 與 `stopAllBgm` 全清；SceneEngine `frameId` 於 `dispose()` 同時 `cancelAnimationFrame`／`clearTimeout`；迷你圖 pose 監聽 Set 於 dispose 清空。 | ✅ 對稱 |

### 3.3 低懸果判定

本輪複掃**未發現新的可修低懸果**：監聽器、geometry／material／texture／陰影 RT／PMREM／共用桶、bloomPass、InstancedMesh buffer 釋放皆對稱；既有觀察項（BGM once 顯式解除、每幀輸入物件、迷你圖 pose 生命週期）維持 backlog，待實機 profiling。

## 4. chunk 對照（min／gzip KB，subpath base `/7201map/`）

| chunk | v0.24 終局（基線） | v0.25 切片 C 終局 | 變化 |
| --- | ---: | ---: | --- |
| three-vendor | 668.63／166.90 | 668.63／166.90 | **不變**（基線守門） |
| SceneEngine | 360.91／105.60 | 360.86／105.58 | 持平微降（色盤／tier 決策移出至共享純模組） |
| index | 381.00／120.29 | 381.32／120.31 | 微幅浮動（共享 resolver 模組歸屬） |
| zone-lighting | 0.69／0.41 | 0.99／0.53 | 既有 chunk 承接色盤 resolver（+0.30／+0.12） |
| ray-hit-target | 0.26／0.19 | 0.26／0.19 | 不變 |
| material-canvas-builders | 22.37／6.43 | 22.37／6.43 | 不變 |
| react-vendor | 218.22／68.14 | 218.22／68.14 | 不變 |
| cassettePlayers | 2.19／1.01 | 2.19／1.01 | 不變 |
| creature-shape | 0.81／0.37 | 0.81／0.37 | 不變 |
| portal-animation | 0.33／0.19 | 0.33／0.19 | 不變 |
| crosshair-labels | 0.32／0.21 | 0.32／0.21 | 不變 |
| wake-pose | 0.30／0.20 | 0.30／0.20 | 不變 |
| portal-apertures | 0.24／0.18 | 0.24／0.18 | 不變 |
| seed-rng | 0.13／0.13 | 0.13／0.13 | 不變 |
| CSS | 61.35／12.03 | 61.35／12.03 | 不變 |

- 雙 base build：root `/` 與 subpath `/7201map/` 皆成功；兩次產出 three-vendor 同為 668.63／166.90 KB。
- 根路徑 build 複測：SceneEngine 360.85／105.57、index 381.30／120.30、zone-lighting 0.99／0.53，與 subpath 同級。

## 5. 驗證結果

| 驗證項 | 結果 |
| --- | --- |
| `npx tsc --noEmit` | 0 錯 |
| `npx tsx --test "src/**/*.test.ts"`（連跑兩次） | 533 pass／0 fail／0 skipped（穩態；≥510 基線，只增不減） |
| 其後連跑複測 | 3 次全量皆 533／0 fail |
| 雙 base build | root `/` 與 `VITE_BASE=/7201map/` 皆成功 |
| three-vendor | 668.63／166.90 KB，不變 |
| 測試檔 | 60 個 `.test.ts` |

### 5.1 本切片改動檔案

- `src/three/zoneLighting.ts`（新增 `BulkheadPaletteTone`／`BulkheadPalette`／`resolveBulkheadPalette`）。
- `src/three/zoneLighting.test.ts`（補 4 例色盤斷言）。
- `src/three/detailDressing.ts`（匯入色盤 resolver；護罩燈／補光／積水 glint 委派；四處 tier 三元改 `selectDetailTierCount`）。
- `README.md`（待辦收斂：7 條過時／矛盾條目修正，見 §1.1）。
- `reference/state-summary-vdb0.25.md`（新增：版本、測試數、chunk 概覽、模組清單、backlog 分類）。
- `reference/audit-doc-convergence-slice-c.md`（本報告）。

### 5.2 新增測試數

本切片 C 新增 **4** 例（red／cold／warm 色盤各 1、未知退化 1）；全量 533（其餘增量為切片 A／B 已落地測試）。既有回歸全保留。

## 6. 留待辦（延續既有 backlog，詳見 `state-summary-vdb0.25.md` §5）

- 實機 profiling：冷路徑 `.map`／instanced 雜物 GPU 壓力、迷你圖快照／pose、每幀 motion 純量、hover clone GC；門洞視覺走查；GPU 記憶體回落；WebGL1 舊機；composer／PMREM／陰影 map 重建；BGM once 顯式解除。
- 設計取捨：音訊補全、文案／剪影／姿態定案、i18n、a11y 其餘項、雜物倍率、scuffs 統一路徑、存檔兩段確認。
- 資料層 predicate：Z29 第五週目、反向連結、`filesCollected` 嚴格驗證、`e5BackupCable` 嚴格布林、EN 欄位。
- 分包／工程：three-free 模組獨立分包待實機量測、builder 簽名、姿態／空間快取耦合、RNG 去重、跨切片位元組 attribution、狀態機 play→menu 邊。
- 觀察項：runner 並行下單次摘要競態 flake 不可重現；若再現先留存完整 log 定位用例名。
