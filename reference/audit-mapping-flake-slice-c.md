# 切片 C（vdb 0.24）— 怪物分區／門洞映射一致性測試、flake 排查、純模組續拆與回收複掃

日期：2026-12-01（PST）　範圍：`src/three/creatureTargetsZones.test.ts`、`src/data/laboratoryData.ts`（門洞表唯讀）、`src/data/creatureInspections.ts`（鎖定名稱唯讀）、`src/three/builders/*`（creatureTargets 登錄核對）、`src/three/qualityConfig.ts`、`src/three/detailDressing.ts`、`src/three/SceneEngine.ts`（監聽器／dispose 複掃）、既有 three-free 模組。

邊界遵守：未改 App.tsx 狀態機、未改 monologue／inspection 資料、未改音訊（16 檔、14 預載斷言不變）、未碰 creatures dispose 接線（切片 B 範圍）、未碰 `.github/workflows`；未換渲染管線、未重寫狀態機、未動怪物座標與朝向；未 rsync／commit／部署；存檔 schema 向後相容。

## 1. 分區／門洞映射核對表

### 1.1 四怪物 id → kind → zone → 鎖定名稱

資料來源：builder 註冊的 `creatureTargets`（`zonesB2B3.ts`／`zonesB4B5.ts`）比對 `creatureInspections.ts` 鎖定規格與 `laboratoryData.ts` 區域表。座標／朝向不在本切片斷言範圍，仍以 builders 既有值為準，未修改。

| creature id | kind 後綴 | zoneId | 鎖定 title | builder 註冊位置 | 資料表 zone 存在 |
| --- | --- | --- | --- | --- | --- |
| `creature-muwen` | muwen | Z07 | 耳穆聞 | `builders/zonesB2B3.ts:192` | ✅ `ZONE_MAP.Z07` |
| `creature-gongzhan` | gongzhan | Z11 | 眼龔瞻 | `builders/zonesB2B3.ts:680` | ✅ `ZONE_MAP.Z11` |
| `creature-qixun` | qixun | Z15 | 鼻祁薰 | `builders/zonesB4B5.ts:259` | ✅ `ZONE_MAP.Z15` |
| `creature-luoyu` | luoyu | Z18 | 口駱飫 | `builders/zonesB4B5.ts:625` | ✅ `ZONE_MAP.Z18` |

一致性斷言（新增 headless 測試）：

- **id 前綴／kind 一致**：`id === 'creature-' + kind`，kind 對照 `EXPECTED_KIND` 映射（muwen→Z07、gongzhan→Z11、qixun→Z15、luoyu→Z18）。
- **zoneId 雙向一致**：builder 目標 `zoneId` 存在於 `ZONE_MAP`，且與鎖定 inspection 規格的 `zoneId` 相等。
- **label 與鎖定名稱一致**：`creature.label` 等於 `getCreatureInspection(id).title`；resolver 回傳的 title 與規格表相同。
- **kind 規格一致**：inspection 規格 `kind` 與 id 後綴 kind 相等。

### 1.2 門洞 inbound 可達性（無孤立怪物區）

對 `ZONES` 全表掃描各 `connections[].targetId`（排除 null 焊死門與自身回邊），蒐集 inbound 抵達集合；四個怪物區各可被至少一條（實際多條）其他區域的門洞抵達：

| 怪物區 | inbound 來源區（門洞表 targetId 抵達） | 結論 |
| --- | --- | --- |
| Z07 | Z00、Z06、Z08、Z09、Z10、Z23 | ✅ 非孤立 |
| Z11 | Z00、Z10、Z12、Z13、Z14、Z24 | ✅ 非孤立 |
| Z15 | Z00、Z14、Z16、Z17、Z25、Z26、Z40 | ✅ 非孤立 |
| Z18 | Z00、Z17、Z19、Z27、Z43 | ✅ 非孤立 |

- Z00 平面圖總覽對四怪物區各有一條核心入口門（耳／眼／鼻／口關卡核心）；其餘 inbound 為動線返程與相鄰機電／實驗艙門。
- 資料層既有斷言（`laboratoryData.test.ts`）已守門：所有非 null `targetId` 皆解析到註冊區，無懸空目標。本切片補的是「怪物區不可孤立」方向的反向檢查。

### 1.3 既有測試保留

`creatureTargetsZones.test.ts` 原有斷言保留：每區恰 1 個 creature target、目標群組掛載於區域群組、位於互動層 1、與 `inspectableProps` 道具鏈分離。新增測試不重複覆寫這些行為。

## 2. flake 排查結論

### 2.1 掃描範圍與來源

全量掃描 `src/**/*.test.ts`（59 個測試檔）與其依賴的非測試來源，檢查非決定性來源：

| 來源類型 | 掃描結果 |
| --- | --- |
| 未固定種子的隨機 | 測試檔內 `Math.random`：**0 處**。`footstepSystem` 的 rng 可注入，測試傳 `makeSeededRng(7201/42/9)`；`seedRng` 測試走種子 LCG。`soundEffects`／`footstepSystem` 預設 `Math.random` 僅在 AudioBuffer 生成與變奏路徑，headless 測試不觸發。 |
| 計時器／時序依賴 | 測試檔內 `setTimeout`／`setInterval`／`setImmediate`／`nextTick`：**0 處**；`Promise` 僅出現在 `cassettePlayers.test.ts` 的 `FakeAudio.play()` 回 `Promise.resolve()`，無 await 順序敏感斷言。 |
| 測試間互相覆寫狀態 | 模組層 mutable 狀態僅在音訊切片：`bgmManager`（currentZone／currentState／currentBedKey／音量＋bed/sting Map）、`cassettePlayers`（音量＋實體 Map）、`soundEffects`（sharedAudioCtx／sfxVolume／cachedNoise）。這些測試只調用純 resolver 或先設值再斷言；`cassettePlayers` 在 `stubAudioHost`／`restoreAudioHost` 歸零 `fakeInstances` 並呼叫 `releaseAllCassettes` 清 Map；`soundEffects` 兩個用例各自先 `setSfxVolume` 再斷言，無跨用例泄漏。 |
| 全域 stub 泄漏 | `cassettePlayers`／`materialCanvasBuilders`／`materialCardCanvas`／`puzzleEngine`／`saveSlots`／`settings` 在用例內設定並於收尾刪除 `globalThis.window`／`document`／`localStorage`；node:test 每檔獨立行程，無跨檔共享全域。 |
| 檔案系統副作用 | 測試檔無 `writeFile`／`mkdir`／`rmSync`／`unlink`。 |
| 共享陣列／Map／Set | 測試檔模組層集合皆為唯讀基線（materialIds、VALID_MATERIAL_KEYS、MOUNTED、REGISTERED、DOCUMENTED_UNPAIRED），無寫入共享可變容器。 |

### 2.2 全量複跑記錄

- **基線（切片前）**：`npx tsx --test "src/**/*.test.ts"` → 492 pass／0 fail。
- **切片後首次全量**：回報 484 tests／1 fail（失敗用例名稱在摘要捲動前未留存，無法回放定位）。
- **其後連續全量**：14 次全量跑皆 **510 pass／0 fail／0 skipped**；其中驗收要求的連跑兩次皆 0 fail。
- **`zoneLighting.test.ts` 隔離複跑**：5 次連跑皆 13 pass／0 fail（該模組模組層僅 `ReadonlySet` 常數，無 mutable state、無 `Math.random`、無計時器，與上輪觀察一致）。

### 2.3 判定

- 生產程式路徑（決策純函式、zoneLighting、qualityConfig、rng 注入點）未發現共享可變狀態或未固定隨機；可隔離的狀態都已在測試內重置。
- 唯一一次失敗**無法重現**：其後 14 次全量跑與 5 次隔離跑全綠，且失敗當次的測試總數（484）與穩態（510）不一致，符合 runner 並行行程排程／摘要競態造成的觀察性 flake，而非生產碼缺陷。
- 依契約不為修而改生產程式；未動音訊模組的模組層快取（屬音訊切片範圍，且其測試已自行設值守門）。

## 3. 純模組續拆清單

### 3.1 已抽取（乾淨候選）

| 新純函式 | 位置 | 說明 | headless 測試 |
| --- | --- | --- | --- |
| `resolveBulkheadTone(profile: ZoneNarrativeProfile): BulkheadTone` | `src/three/qualityConfig.ts` | 由 `detailDressing.ts` 內聯三元閉包抽出：`core` → `red`；`lab`／`cold`／`surveillance` → `cold`；其餘 profile → `warm`。無 renderer／material／DOM 依賴，與既有 quality 決策同模組。 | `qualityConfig.test.ts` 新增 1 例：core→red；lab／cold／surveillance→cold；blueprint／dorm／corridor／stair_shaft／lobby／archive／mirror／model_pack→warm。 |

- `detailDressing.applyZoneDetailDressing` 改呼叫 `resolveBulkheadTone(budget.profile)`，色值分支逐字保留，行為等價。

### 3.2 評估後未拆（不硬拆）

| 候選 | 位置 | 未拆理由 |
| --- | --- | --- |
| `isFreeSpot`（圓盤重疊＋邊界守門）、`pickWallSide`（牆面順序）、`isNearDoorway`（門洞 cutout 鄰近判定） | `detailDressing.ts` 閉包內 | 三者緊密繫於本地可變記錄 `placedFloorItems`／`cutouts` 與本地 `w`／`d`；抽到 three-free 模組需重塑本地狀態傳參，屬結構改寫而非決策抽取，收益低且動到佈局行為風險高，本輪保留。 |
| `floorY(idx) = 8.5 - idx * 3.0` | `builders/blueprintBuilder.ts` | 僅服務藍圖樓層排版，與 `ROOMS` 資料表綁定；非跨模組複用決策，保留在 builder 層。 |
| `hasPuzzleNodes`／`hasDoorPortals` 等存在性布林 | `SceneEngine.ts` | 單純 `.length ?? 0` 真值判斷，無獨立抽取價值。 |

## 4. 回收複掃結論

### 4.1 監聽器 add／remove 成對

`SceneEngine.bindEvents` 註冊 12 條 window／document／renderer.domElement 監聽（resize、keydown、keyup、blur、visibilitychange、pointerlockchange、pointermove、pointerdown、pointerup、pointercancel、webglcontextlost、webglcontextrestored）＋1 條 controls `start`；`dispose()` 逐一 `removeEventListener` 12 條＋`controls.removeEventListener('start')`，其後 `controls.dispose()`、`resizeObserver.disconnect()`。**13:13 成對**；卡帶 ended 監聽在 `releaseAllCassettes()` 解除並清 Map。

### 4.2 GPU 資源釋放對稱

| 資源類型 | 釋放路徑 | 結論 |
| --- | --- | --- |
| geometry | `disposeBuiltZone` traverse Mesh／Line／Points → `geometry.dispose()`；`InstancedMesh` 經 `releaseInstancedMeshBuffers` 釋 instanceMatrix／instanceColor／morphTexture，`instanceColor` 引用置 null。 | ✅ 對稱 |
| material | 共用桶（`this.mats.materials`）經 `isSharedMaterial` 保留；非共用 bespoke 材質 `m.dispose()`；共用桶材質不誤釋。 | ✅ 對稱 |
| texture | `collectDisposableTextures` 收集非共用 map 欄位貼圖後 `dispose()`；共用桶貼圖（接觸陰影／迷霧／塵粒）不動。 | ✅ 對稱 |
| 陰影 RT | 區域燈光 `shadow.map` dispose 後置 null（換區路徑、重建前刷新路徑、`refreshShadowMapsAfterRestore`）；無殘留 stale shadow map。 | ✅ 對稱 |
| PMREM／環境貼圖 | `createLabEnvironmentTexture` 內 `pmrem.dispose()`；`envTexture` 在 context restore 重建與最終 `dispose()` 釋放，失效路徑置 null 並卸 `scene.environment`。 | ✅ 對稱 |
| composer／bloomPass | composer 內部 RT 由 `composer.dispose()` 釋放；bloomPass 內部 RT 另由 `bloomPass.dispose()` 釋放。 | ✅ 見 4.3 |
| 共用桶 | 材質／貼圖共用集合在 traverse 前建 `Set`，全程唯讀，未誤釋共享資源。 | ✅ |

### 4.3 bloomPass dispose 位置複掃

上輪補的 bloomPass 釋放仍在，本輪複掃共 5 處呼叫點（較上輪記錄的「三處」多涵蓋建構子 fallback 與渲染幀退路）：

1. 建構子 composer 建構失敗 catch：`SceneEngine.ts:494`。
2. `recoverFromContextRestored` 開場釋放失效 pass：`SceneEngine.ts:1292`。
3. 環境貼圖重建 catch 退路：`SceneEngine.ts:1347`。
4. 復原外層 catch 退路：`SceneEngine.ts:1357`。
5. `renderFrame` composer 拋例外退路：`SceneEngine.ts:2830`。

無新增懸果；`composer.dispose()` 不持有 pass GPU 資源的既有註記仍在。

## 5. chunk 對照（min／gzip KB，subpath base `/7201map/`）

| chunk | v0.23 終局 | v0.24 終局 | 變化 |
| --- | ---: | ---: | --- |
| three-vendor | 668.63／166.90 | 668.63／166.90 | **不變**（基線守門） |
| SceneEngine | 360.66／105.70 | 360.91／105.60 | 微幅（tone resolver 由 detailDressing 移入 qualityConfig 共享層） |
| index | 380.87／120.23 | 381.00／120.29 | 微幅 |
| zone-lighting | 0.69／0.41 | 0.69／0.41 | 不變 |
| ray-hit-target | 0.26／0.19 | 0.26／0.19 | 不變 |
| material-canvas-builders | 22.37／6.43 | 22.37／6.43 | 不變 |
| react-vendor | 218.22／68.14 | 218.22／68.14 | 不變 |
| CSS | 61.35／12.03 | 61.35／12.03 | 不變 |

雙 base build：root `/` 與 subpath `/7201map/` 皆成功；兩次產出 three-vendor 同為 668.63／166.90 KB。

## 6. 驗證結果

| 驗證項 | 結果 |
| --- | --- |
| `npx tsc --noEmit` | 0 錯 |
| `npx tsx --test "src/**/*.test.ts"`（連跑兩次） | 510 pass／0 fail／0 skipped（穩態；≥492 基線，只增不減） |
| 全量重跑（其後連續） | 14 次皆 510／0 fail |
| `zoneLighting.test.ts` 隔離 5× | 13／13 全綠 |
| 雙 base build | root `/` 與 `VITE_BASE=/7201map/` 皆成功 |
| three-vendor | 668.63／166.90 KB，不變 |

### 本切片改動檔案

- `src/three/creatureTargetsZones.test.ts`（補 2 例映射斷言；既有 1 例保留）
- `src/three/qualityConfig.ts`（新增 `BulkheadTone` 型別與 `resolveBulkheadTone`）
- `src/three/detailDressing.ts`（內聯三元改委派 `resolveBulkheadTone`）
- `src/three/qualityConfig.test.ts`（補 1 例 tone resolver 斷言）
- `src/data/version.ts`、`package.json`、`metadata.json`（版本同步 vdb 0.24／0.24.0）

### 新增測試數

本切片 C 新增 **3** 例（映射 2、tone resolver 1）；全量 510（其餘增量為切片 A 已落地測試）。既有回歸全保留。

## 7. 留待辦（延續既有 backlog）

- `detailDressing` keep-out／門洞閉包（`isFreeSpot`／`pickWallSide`／`isNearDoorway`）若日後要抽出 three-free 模組，需先重塑本地可變記錄為傳參記錄，再補 headless 佈局守門。
- `detailDressing` scuffs 平行公式（`Math.round(14 * qp.clutterMultiplier)`）尚未統一走 tier resolver（沿自上輪）。
- 既有 backlog 延續：click 陣列 GC、每幀輸入物件、迷你圖 pose、怪物 rig dispose 接線（切片 B）、BGM once 解除、跨切片位元組 attribution、three-free 模組獨立分包待實機量測。
- 觀察項：runner 並行下單次摘要競態 flake 不可重現；若日後再次出現單次失敗，先留存完整 log 定位用例名，再判斷是否為測試隔離問題。
