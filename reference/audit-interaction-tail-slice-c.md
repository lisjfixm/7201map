# 切片 C（本輪）— 互動純函式尾巴、熱路徑／資源回收複掃、three-free 續拆與 bundle 對照

日期：2026-12-01　範圍：`src/three/interactionTargets.ts`、`portalConsistency.ts`、`portalAnimation.ts`、`SceneEngine.ts`（每幀迴圈／監聽器／dispose）、既有 scratch 模組、新抽出 three-free 助手。
邊界遵守：未改 App.tsx 狀態機（切片 A）、未改 puzzleData／puzzleEngine（切片 B）；未換渲染管線、未重寫狀態機；未動燈色／眼高／門寬；未動音訊／存檔 schema；版本號未升。

## 1. 互動純函式尾巴（補齊案例缺口）

`interactionTargets.test.ts` 新增 7 例；`rayHitTarget.test.ts` 補 1 例；`zoneLighting.test.ts` 補 4 例（新助手，見第 3 節）。

覆蓋的缺口：

- **角度偏離視角錐**：邊界包含（`|angle| === maxAngle` 通過）、正負角越界拒絕、負角在錐內通過、非有限角（NaN／±Infinity）守門；未定義角在有 `maxAngle` 時仍通過。
- **障礙／不可見過濾**：`visible === false` 即使近距離高優先級也被過濾；省略 `visible` 視為可見。
- **同優先級最近破斷**：同優先級取最近；同優先級且同距離時保留列表首位；高優先級離錐候選被過濾後退回低優先級在錐候選。
- **非有限距離／角度守門**：NaN／±Infinity／負距離一律不得被優先級救援；顯性 priority 覆蓋仍受距離／可見性守門。
- **owner 穿透**：勝出候選的 `owner` 原樣保留，回傳同一物件參考（identity）。
- **空候選**：空列表與全過濾列表回 `null`（既有案例保留）。

引擎端複掃：play 模式準星掃描六類目標全部複用 `isWithinReach` 常數守門；門洞 proximity 備選走 `DOOR_PROXIMITY_REACH`；生體走 `resolveRayHitTarget`＋`INTERACTION_REACH.creature`。studio 藍圖 hover／click 路徑依設計不設距離門檻（編輯器模式可取遠距物件），本輪未改以保持行為等價。

### 防禦性守門一致性修復

- `rayHitTarget.resolveRayHitTarget`：距離守門補 `< 0` 拒絕（原本只擋非有限與超限），與 `isWithinReach` 的非負守門對齊；真實 raycast 距離不為負，行為等價。

## 2. 熱路徑與資源回收複掃

### 2.1 已修（低懸果，對稱性補齊）

| 位置 | 問題 | 修復 |
| --- | --- | --- |
| `renderFrame` catch、建構子 composer catch、`recoverFromContextRestored` 三層 catch | composer／bloomPass 失敗退路只 `composer.dispose()`，舊 `UnrealBloomPass` 內部 RT 未釋放就被覆寫參考（`composer.dispose()` 不擁有 pass GPU 資源） | 退路覆寫前先 `bloomPass.dispose()`（型別窄化處以 `UnrealBloomPass \| null` 顯式斷言） |
| `rayHitTarget` 距離守門 | 負距離未擋 | 補 `< 0` 守門（見第 1 節） |

### 2.2 監聽器 add／remove 對稱複掃（無缺口）

- window：`resize`／`keydown`／`keyup`／`blur`；document：`visibilitychange`／`pointerlockchange`；`renderer.domElement`：pointermove／pointerdown／pointerup／pointercancel／`webglcontextlost`／`webglcontextrestored`；controls：`start`；`ResizeObserver` `disconnect()`。add（bindEvents／建構子）與 remove（`dispose()`）逐項成對。
- 卡帶 `ended` 監聽器：註冊於 `playCassetteUrl`，解除於 `releaseAllCassettes`（engine dispose 路徑）；`stopAllCassettes` 依設計僅 pause、保留溫暖元素與監聽器供重播。
- 迷你圖 pose 監聽器：`Set.add`／`delete`，engine dispose 時 `clear()`。

### 2.3 GPU 資源回收複掃（無新缺口）

- geometry／material／texture：`disposeBuiltZone` traverse 釋自建 geometry；非共用材質 dispose，並經 `collectDisposableTextures` 釋放非共用貼圖；共用桶（`mats.materials`／`mats.textures`）不誤釋。InstancedMesh 自有 `instanceMatrix`／`instanceColor` buffer 經 `releaseInstancedMeshBuffers` 釋放。
- 燈光陰影 RT：區域卸載時 PointLight／SpotLight／DirectionalLight 的 `shadow.map` dispose 後置 null；context restore 後 `refreshShadowMapsAfterRestore` 清空舊陰影 RT 觸發重建。
- PMREM envTexture：engine dispose 釋放；context restore 失敗退路卸載失效引用並斷開 `scene.environment`。
- 本模組未自建 RenderTarget／CanvasTexture／VideoTexture；composer RT 隨 `composer.dispose()`，bloom 內部 RT 隨本輪補上的 `bloomPass.dispose()`。
- 材質貼圖欄位盤點：全倉庫實際只使用 `map`／`normalMap`／`roughnessMap`／`aoMap`，皆在 `MATERIAL_MAP_FIELDS` 清單內；無 `envMap`／`lightMap`／`specularMap` 等未追蹤欄位。

### 2.4 留待 profiling（冷路徑／需實機 GC·幀數量測，未硬改）

| 位置 | 事項 | 為何暫不動 |
| --- | --- | --- |
| click 處理器 4 處 `.map` 目標陣列 | 冷路徑：每次點擊一次，非每幀；待實機確認點擊頻率後再收斂到 scratch | 沿用切片 C 待辦 |
| 每幀 `stepFirstPersonMotion` 輸入純量物件 | 每幀一個 `{ forward, right, sprint, crouch, headBob, reducedMotion }`；僅同步讀取不留存 | GC 壓力需實機 profiling；`reducedMotion` 屬切片 A 欄位，避免跨境改動 |
| 迷你圖 pose／快照物件 | 經監聽器列表散發，可能被 React 側留存 | 重用前需確認引用生命週期 |
| 怪物 rig `dispose` | 生成端回傳 handle 的 `dispose` 未在區域卸載路徑顯式呼叫；generic traverse 已覆蓋 geometry／材質 GPU buffer | 參考保留（`group.clear()`）需 profiling 確認；本輪不接線避免改 builder 生命週期 |
| BGM `once` 監聽器 | `canplaythrough`／`loadeddata`／`error` 以 `once:true` 掛載，`stopAllBgm` 未主動解除；播放前暫停時監聽器留至事件觸發 |  once 觸發後自拆；懸掛壽命需實機記憶體採樣確認 |

## 3. 抽出的 three-free 助手

### 3.1 `zoneLighting.ts`：`resolveLoopAtmosphereScalars`（沿用既有 `zone-lighting` chunk）

把 `applyLoopAtmosphere` 內聯的純標量決策抽到 three-free 模組；引擎只保留 `THREE.Color` 色偏 lerp 與 FogExp2 建構。

- 匯出：`LOOP_FOG_PER_LEVEL=0.0085`、`LOOP_AMBIENT_PER_LEVEL=0.018`、`LOOP_AMBIENT_FLOOR=0.06`、`resolveLoopAtmosphereScalars(baseFogDensity, ambientIntensity, loopLevel)` → `{ fogDensity, ambientIntensity }`。
- 行為對照：霧密度＝基礎值＋(level−1)×0.0085；環境光＝`ambient×0.42 − (level−1)×0.018`，下限 0.06；loopLevel 守門鉗制 1..5。數值與原內聯公式逐字一致，未動平衡。
- 分包決策：`zoneLighting` 先例即獨立 chunk，新助手併回既有 `zone-lighting` chunk，未新增 chunk。

### 3.2 其餘判斷

其餘引擎私有方法皆耦合 THREE 場景／DOM（相機 transform、手電筒 Vector3 運算、matchMedia 解析、色偏 lerp、陰影配置），無適合 headless 抽出的純助手；`firstPersonController`／`qualityConfig`／`footstepSystem`／`soundEffects`／`portalAlignment`／`minimapModel` 等 three-free 模組仍併引擎 chunk，屬配置層分包，待實機首屏／載入量測後再獨立（沿用既有待辦）。

## 4. Bundle 對照（min／gzip，KB；vite reporter 口徑）

基線：three-vendor **668.63／166.90**（必須一致）。雙 base：預設 `/` 與 `VITE_BASE=/7201map/` 皆建構成功。

| chunk | 基線 min | 本輪 min | 基線 gzip | 本輪 gzip | 備註 |
| --- | ---: | ---: | ---: | ---: | --- |
| three-vendor | 668.63 | **668.63** | 166.90 | **166.90** | **與基線完全一致，未變大** ✓ |
| SceneEngine | 360.61 | 360.70 | 105.70 | 105.71 | 見 attribution |
| index (app) | 380.24 | 380.70 | 119.97 | 120.16 | 見 attribution |
| react-vendor | 218.22 | 218.22 | 68.14 | 68.14 | 未動 |
| material-canvas-builders | 22.37 | 22.37 | 6.43 | 6.43 | 未動 |
| cassettePlayers | 2.19 | 2.19 | 1.01 | 1.01 | 未動 |
| seed-rng | 0.13 | 0.13 | 0.13 | 0.13 | 未動 |
| creature-shape | 0.81 | 0.81 | 0.37 | 0.37 | 未動 |
| portal-apertures | 0.24 | 0.24 | 0.18 | 0.18 | 未動 |
| ray-hit-target | 0.24 | 0.26 | 0.19 | 0.19 | 負距離守門分支 |
| wake-pose | 0.30 | 0.30 | 0.20 | 0.20 | 未動 |
| crosshair-labels | 0.32 | 0.32 | 0.21 | 0.21 | 未動 |
| portal-animation | 0.33 | 0.33 | 0.19 | 0.19 | 未動 |
| zone-lighting | 0.25 | 0.41 | 0.19 | 0.28 | 新 loop 氛圍標量助手移入 |
| CSS (index.css) | 61.35 | 61.35 | 12.03 | 12.03 | 未動樣式規則 |

雙 base 各 chunk 位元組在捨入誤差內相同；three-vendor 兩個 base 皆 668.63／166.90，檔名雜湊一致（內容相同）。

**SceneEngine／index 位元組 attribution**：本輪把 loop 氛圍標量助手從引擎 chunk 移到 `zone-lighting`；SceneEngine 較切片 C 收尾快照 +0.09 KB min、index +0.46 KB min。本專案無 git 倉庫，跨切片位元組增量無法乾淨拆分，需乾淨基線快照才能逐切片 attribution（沿用既有待辦）。

## 5. 測試

- 守門：`npx tsc --noEmit` → **0 錯誤**。
- 測試：`npx tsx --test "src/**/*.test.ts"` → **468 通過 / 0 失敗**（基線 433；只增不減；本輪新增 interaction 7、rayHit 1、zoneLighting 4，其餘增量來自並行切片既有落地）。
- 測試範式：`node:test`＋`node:assert/strict`；import 帶 `.ts`；headless stub window／document；不碰 renderer、不造假 WebGL。

## 6. 留待辦（彙整）

1. click 處理器 4 處 `.map` 目標陣列：點擊頻率實機 profiling 後再收斂 scratch。
2. 每幀 `stepFirstPersonMotion` 輸入純量物件：GC 壓力量測後考慮 scratch 重用（先與切片 A 確認 `reducedMotion` 生命週期）。
3. 迷你圖 pose／快照物件：確認 React 側引用生命週期後再評估重用。
4. 怪物 rig `dispose` 接線：profiling 確認參考保留情形後，決定是否在區域卸載路徑顯式呼叫。
5. BGM `once` 監聽器主動解除：記憶體採樣確認懸掛壽命後再決定。
6. 無 git 倉庫環境下，跨切片 chunk 位元組 attribution 需乾淨基線重建。
7. `firstPersonController` 等 three-free 模組獨立分包：待實機首屏／載入量測。
