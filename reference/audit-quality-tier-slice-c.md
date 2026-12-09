# 切片 C（vdb 0.23）— 雜物品質分層驗證、純模組續拆與回收複掃

日期：2026-12-01　範圍：`src/three/qualityConfig.ts`、`src/three/detailDressing.ts`、`src/three/builders/*`、`src/three/SceneEngine.ts`（監聽器／dispose 複掃）、既有 three-free 模組。
邊界遵守：未改 App.tsx 狀態機、未改 monologue／inspection 資料、未改音訊（16 檔、14 預載斷言不變）、未碰 `.github/workflows`；未換渲染管線、未重寫狀態機、未動怪物座標與門寬；未 rsync／commit／部署；存檔 schema 向後相容。

## 1. 分層倍率表（`scaleInstancedClutterCount`）

`CLUTTER_TIER_MULTIPLIER` 純函式守門；base 經 `Math.floor`，非有限／負數／0 回 0；非法 tier 退預設 tier 2；結果為非負整數。

| detail tier | 對應 preset | 倍率 | base 100 結果 | 行為 |
| ---: | --- | ---: | ---: | --- |
| 1 | standard | 0.55 | 55 | 最稀疏可讀散落 |
| 2 | high | 0.80 | 80 | 趨近編輯密度 |
| 3 | ultra | 1.00 | 100 | 還原 authored base |

- **單調性**：tier1 ≤ tier2 ≤ tier3（base 1／3／7／12／24／36／48／64／75／96／120／160 全掃，無反向）。
- **非法輸入守門**：base 0／負／±0.25／NaN／±Infinity／<1 小數 → 0；tier 0／4／−1／NaN／undefined／`'foo'` → 退 tier 2 分支（base 100 → 80）；garbage base 配 garbage tier 仍回 0。
- **preset 映射**：`'standard'|'high'|'ultra'` 正確對應各自 `detailTier`，走同一組倍率。
- **整數守門**：所有回傳值 `Number.isInteger` 且 ≥ 0。

## 2. 預算分層一致性（`getZoneDetailBudget`）

### 2.1 跨 tier 單調結論

對全部 37 區（Z00–Z43）× 4 scale（F0／A／B／C）× 17 個數值欄位，比對 standard／high／ultra：

- **嚴格反向（high < standard 或 ultra < high）：0 筆。** 每欄 std ≤ high ≤ ultra 成立。
- **被上限掐平的欄位（容許跨 tier 持平，不算反向）**：`overturnedFurniture`（上限 `maxOverturned` 4／1／0）、`pushCarts`（上限 `maxPushCarts` 3／1／0）、`extraPapers`（≤160）、`extraRubble`（≤140）、`valveManifolds`（≤5）、`breakerBoxes`（≤4）、`ventGrilles`（≤7）、`glasswareSets`（≤7）、`serverCabinets`（≤4）、`fireStations`（≤4）、`danglingCableBundles`（≤7）、`puddles`（≤7）、`practicalBulkheads`（≤5）、`volumetricShafts`（≤4）。上限內持平屬預期；只有嚴格遞減才記為回歸，本輪未發現。
- 示例：Z02 C／ultra `overturnedFurniture=4`（觸及 `maxOverturned=4` 上限持平）、`pushCarts=2`（未達上限 3）；該欄持平來自上限掐平，非分層倒退。

### 2.2 compact／puzzle／ceremonial 房間上限規則

| 群組 | 區域 | 規則（資料層守門） |
| --- | --- | --- |
| ceremonial（禮鏡廳） | Z20、Z21、Z29 | `overturnedFurniture=0`、`pushCarts=0`，三 tier 全 scale 全清 |
| compact F0 | Z01、Z06、Z08、Z10、Z12、Z14、Z16、Z23、Z24、Z26、Z28 | `overturnedFurniture ≤ 1`、`pushCarts ≤ 1` |
| puzzle F0 | Z22、Z23、Z24、Z25、Z26、Z27、Z28、Z29 | `overturnedFurniture ≤ 1`、`pushCarts ≤ 1` |
| 特殊清零 | Z01、Z28 | `overturnedFurniture=0`；Z28 `pushCarts=0`；Z01 僅 F0 `pushCarts=0`（A／B／C 才受預設上限約束） |

### 2.3 怪物落點與門洞區阻塞核對（F0 編輯足跡）

四個鎖定怪物落點（座標／朝向未動）：muwen Z07（archive）、gongzhan Z11（corridor）、qixun Z15（lab）、luoyu Z18（core）；門洞走廊 Z02、Z11、Z14。

| 區域 | 設定 | standard overturned／carts | high overturned／carts | ultra overturned／carts |
| --- | --- | --- | --- | --- |
| Z07 | archive | 0／0 | 2／1 | 3／1 |
| Z11 | corridor | 0／0 | 1／1 | 2／1 |
| Z15 | lab | 0／0 | 2／1 | 3／1 |
| Z18 | core | 0／0 | 2／1 | 3／1 |
| Z02 | corridor | 0／0 | 1／1 | 2／1 |
| Z14 | corridor | 0／0 | 1／1 | 1／1 |

- **結論**：F0 足跡上 standard 全清站位；high／ultra 翻倒家具 ≤ 3、推車 ≤ 1，未頂到阻塞站位。文件化上限 `maxOverturned=4`／`maxPushCarts=3` 僅在大 scale（C）才被觸及；怪物區與門洞區在可玩足跡上不被傢俱／推車頂滿。
- 資料層保證：compact／puzzle F0 上限已被 `maxOverturned=1`／`maxPushCarts=1` 守門；ceremonial 與 Z01／Z28 由資料層直接歸 0。

### 2.4 Builder 呼叫點審查

- 全倉庫 `scaleInstancedClutterCount` 呼叫共 66 處（`zonesB0B1.ts`、`zonesB2B3.ts`、`zonesB4B5.ts`、`zonesPuzzle.ts`），**全部經 resolver**，未發現 builder 繞過 resolver 直接給固定 tier 數。
- 兩層預算對應：builder 內 papers／rubble／scuffs 走 `scaleInstancedClutterCount`（authored base × tier 倍率）；房間級敘事傢俱／機電欄位走 `getZoneDetailBudget`（profile／scale／tier 綜合預算）。兩層欄位分離，未發現錯配。
- **觀察（非繞過、本輪未改）**：`detailDressing.ts` 實例化碎屑群組的 `scuffs` 欄位用平行公式 `Math.round(14 * qp.clutterMultiplier)`，未走 tier resolver；`papers`／`rubble` 取自 budget 解析結果。此為既有平行公式，budget resolver 未暴露 scuffs 欄位；列入待辦評估是否統一到單一解析路徑。

## 3. 純模組續拆

### 3.1 抽出：`qualityConfig.ts` → `selectDetailTierCount<T>(tier, t1, t2, t3)`

- **候選來源**：`detailDressing.ts` 內閉包 `tierCount(t1,t2,t3)`，僅依 `qp.detailTier` 做三向選擇，5 處複用；不碰 THREE 建構、DOM、renderer，是乾淨 three-free 決策小塊。
- **抽出內容**：`selectDetailTierCount(tier: QualityPreset|1|2|3, t1, t2, t3)`；preset 名稱映射到 `detailTier`，非法／非有限 tier 退預設 tier 2 分支；泛型 authored 值原樣攜帶。`detailDressing` 的 `tierCount` 閉包改委派此 resolver，行為等價。
- **分包決策**：併回既有 `qualityConfig`（隨 SceneEngine／index chunk，未新增 chunk）；three-vendor 不變大。
- **headless 測試**：見第 5 節 `selectDetailTierCount` 案例（preset 映射、非法 tier 退 tier 2、泛型值透傳）。

### 3.2 其餘判斷（不硬拆）

- `SceneEngine.ts` 兩處內聯 tier 三元（`maxShadowLights` tier3?3:tier2?2:1、`rakeIntensity` tier3?0.92:tier2?0.72:0.54）為單次 light 設定決策，緊耦合燈光配置，抽出復用價值低，保留原處。
- `detailDressing.ts` 其餘函式為 THREE 群組／網格／材質建構（Box／Cylinder／Sphere／PlaneGeometry），非純決策；`props.ts` 的 RNG 與座標散布已在既有 three-free 模組。
- `firstPersonController`／`footstepSystem`／`soundEffects`／`minimapModel` 等 three-free 模組仍隨引擎 chunk，屬配置層分包，待實機首屏／載入量測後再獨立（沿用既有待辦）。

## 4. 回收／熱路徑複掃

### 4.1 監聽器 add／remove 對稱（無缺口）

`SceneEngine.ts`：add 13／remove 13，逐項成對。window（resize／keydown／keyup／blur）、document（visibilitychange／pointerlockchange）、renderer.domElement（pointermove／pointerdown／pointerup／pointercancel／webglcontextlost／webglcontextrestored）、controls（start）；`dispose()` 路徑逐項 `removeEventListener`。`menuBackdrop.ts`、`detailDressing.ts` 無監聽器註冊。

### 4.2 GPU 資源釋放對稱（無新缺口）

- **geometry／material／texture**：`disposeBuiltZone` traverse 釋自建 geometry；非共用材質 dispose，並經 `collectDisposableTextures` 釋放非共用貼圖；共用桶（`mats.materials`／`mats.textures`）不誤釋。InstancedMesh 自有 `instanceMatrix`／`instanceColor` buffer 經 `releaseInstancedMeshBuffers` 釋放，`instanceColor` 置 null。
- **陰影 RT**：區域卸載時 PointLight／SpotLight／DirectionalLight 的 `shadow.map` dispose 後置 null；context restore 後 `refreshShadowMapsAfterRestore` 清舊 RT 觸發重建。
- **PMREM／envTexture**：`createLabEnvironmentTexture` 內 PMREM bake 後 traverse 釋放內聯網格 geometry／材質，`envScene.dispose()`＋`pmrem.dispose()`；envTexture 在 engine dispose 與 context restore 退路釋放，失敗退路斷開 `scene.environment` 並置 null。
- **bloomPass dispose（上輪三處修復仍在）**：建構子 composer catch（494）、zone rebuild catch（1290）、context restore 兩層 catch（1345／1355）、dispose／退路（2828）；各處 dispose 後皆把 `bloomPass` 參考置 null，無懸留 pass GPU 資源。
- 本模組未自建 RenderTarget／CanvasTexture／VideoTexture；composer RT 隨 `composer.dispose()`，bloom 內部 RT 隨 `bloomPass.dispose()`。

### 4.3 留待 profiling（冷路徑／需實機 GC·幀數量測，未硬改）

| 位置 | 事項 | 為何暫不動 |
| --- | --- | --- |
| click 處理器 4 處 `.map` 目標陣列 | 冷路徑：每次點擊一次，非每幀；待實機確認點擊頻率後再收斂 scratch | 沿用切片 C 待辦 |
| 每幀 `stepFirstPersonMotion` 輸入純量物件 | 每幀一個 `{ forward, right, sprint, crouch, headBob, reducedMotion }`；僅同步讀取不留存 | GC 壓力需實機 profiling；`reducedMotion` 屬狀態機欄位，避免跨境改動 |
| 迷你圖 pose／快照物件 | 經監聽器列表散發，可能被 React 側留存 | 重用前需確認引用生命週期 |
| 怪物 rig `dispose` 接線 | 生成端 handle 的 `dispose` 未在區域卸載路徑顯式呼叫；generic traverse 已覆蓋 geometry／材質 GPU buffer | 參考保留（`group.clear()`）需 profiling 確認；本輪不接線避免改 builder 生命週期 |
| BGM `once` 監聽器 | `canplaythrough`／`loadeddata`／`error` 以 `once:true` 掛載，`stopAllBgm` 未主動解除；播放前暫停時監聽器留至事件觸發 | once 觸發後自拆；懸掛壽命需實機記憶體採樣確認 |
| `detailDressing` scuffs 平行公式 | 未走 tier resolver，與 papers／rubble 路徑分離 | 待評估是否統一解析路徑；本輪最小純函式修復範圍內不動場景 |

### 4.4 潛在並行 flake（記錄）

全量測試曾出現一次 `zoneLighting.test.ts`「invalid／out-of-range loop level」案例在並行執行下短暫失敗（隔離執行通過，其後兩次全量皆 0 fail）；推測為跨測試模組級狀態並行干擾，非本輪改動引入。列入待辦：後續觀察是否需把該模組守門狀態改為純函式無共享可變狀態。

## 5. 測試與驗證

- **守門**：`npx tsc --noEmit` → **0 錯誤**。
- **測試**：`npx tsx --test "src/**/*.test.ts"` → **492 通過／0 失敗**（基線 468；只增不減）。
- **本輪新增 headless 案例（6，皆在 `qualityConfig.test.ts`）**：
  1. `scaleInstancedClutterCount` 0.55／0.8／1.0 倍率精確邊界＋整數／非負守門。
  2. zero／negative／non-finite base 守門（含非法 tier 不漏底）。
  3. `getZoneDetailBudget` 全區×scale×欄位跨 tier 單調掃描。
  4. compact／puzzle 上限 1、ceremonial 全清規則。
  5. 怪物落點＋門洞走廊站位阻塞守門。
  6. `selectDetailTierCount` preset 映射／非法 tier 退 tier 2／泛型透傳。
- 測試範式：`node:test`＋`node:assert/strict`；import 帶 `.ts` 副檔名；headless stub；不引入 jsdom；純 THREE 不碰 renderer。

## 6. Bundle 對照（min／gzip，KB；subpath base `VITE_BASE=/7201map/`，vite reporter 口徑）

基線 three-vendor **668.63／166.90**（必須一致）。雙 base（預設 `/` 與 `VITE_BASE=/7201map/`）皆建構成功。

| chunk | 基線 min | 本輪 min | 基線 gzip | 本輪 gzip | 備註 |
| --- | ---: | ---: | ---: | ---: | --- |
| three-vendor | 668.63 | **668.63** | 166.90 | **166.90** | **與基線完全一致，未變大** ✓ |
| SceneEngine | 360.71 | 360.66 | 105.71 | 105.71 | `selectDetailTierCount` 併入既有 qualityConfig，未新增 chunk |
| index (app) | 380.73 | 380.87 | 120.17 | 120.23 | 見 attribution |
| react-vendor | 218.22 | 218.22 | 68.14 | 68.14 | 未動 |
| material-canvas-builders | 22.37 | 22.37 | 6.43 | 6.43 | 未動 |
| cassettePlayers | 2.19 | 2.19 | 1.01 | 1.01 | 未動 |
| seed-rng | 0.13 | 0.13 | 0.13 | 0.13 | 未動 |
| creature-shape | 0.81 | 0.81 | 0.37 | 0.37 | 未動 |
| portal-apertures | 0.24 | 0.24 | 0.18 | 0.18 | 未動 |
| ray-hit-target | 0.26 | 0.26 | 0.19 | 0.19 | 未動 |
| wake-pose | 0.30 | 0.30 | 0.20 | 0.20 | 未動 |
| crosshair-labels | 0.32 | 0.32 | 0.21 | 0.21 | 未動 |
| portal-animation | 0.33 | 0.33 | 0.19 | 0.19 | 未動 |
| zone-lighting | 0.41 | 0.69 | 0.28 | 0.41 | 非本輪改動；增量來自並行切片既有落地 |
| CSS (index.css) | 61.35 | 61.35 | 12.03 | 12.03 | 未動樣式規則 |

Root base 對照：SceneEngine 360.65／105.70、index 380.84／120.21、three-vendor 668.63／166.90；雙 base 各 chunk 位元組在捨入誤差內相同，three-vendor 兩 base 檔名雜湊一致（內容相同）。

**attribution**：本專案無 git 倉庫，跨切片位元組增量無法乾淨拆分；`zone-lighting` 增長與本輪無關（未改 `zoneLighting.ts`），需乾淨基線快照才能逐切片 attribution（沿用既有待辦）。

## 7. 改動檔案清單

| 檔案 | 變更 |
| --- | --- |
| `src/three/qualityConfig.ts` | 新增 three-free 助手 `selectDetailTierCount`（泛型三向 tier 選擇＋非法 tier 退預設 2） |
| `src/three/detailDressing.ts` | `tierCount` 閉包改委派 `selectDetailTierCount`；匯入 resolver |
| `src/three/qualityConfig.test.ts` | ＋6 headless 案例（倍率邊界、base 守門、預算單調、房間上限、怪物／門洞守門、selector） |
| `src/data/version.ts` | 版本同步 vdb 0.23／0.23.0 |
| `package.json` | semver 0.23.0 |
| `metadata.json` | version vdb 0.23 |

## 8. 留待辦（彙整）

1. click 處理器 4 處 `.map` 目標陣列：點擊頻率實機 profiling 後再收斂 scratch。
2. 每幀 `stepFirstPersonMotion` 輸入純量物件：GC 壓力量測後考慮 scratch 重用（先與狀態機切片確認 `reducedMotion` 生命週期）。
3. 迷你圖 pose／快照物件：確認 React 側引用生命週期後再評估重用。
4. 怪物 rig `dispose` 接線：profiling 確認參考保留情形後，決定是否在區域卸載路徑顯式呼叫。
5. BGM `once` 監聽器主動解除：記憶體採樣確認懸掛壽命後再決定。
6. `detailDressing` scuffs 是否統一到 tier resolver 單一解析路徑。
7. `zoneLighting` 守門案例並行 flake 觀察：確認是否需移除模組級共享可變狀態。
8. 無 git 倉庫環境下，跨切片 chunk 位元組 attribution 需乾淨基線重建。
9. `firstPersonController` 等 three-free 模組獨立分包：待實機首屏／載入量測。
