# 切片 C — 熱迴圈配置複掃、three-free 純模組續拆與 bundle 對照

日期：2026-12-01　範圍：`src/three/SceneEngine.ts` 每幀 tick / raycast 收集迴圈、aperture 收集、待機動畫更新；既有 scratch 模組（`portalApertures.ts`、`rayHitTarget.ts`）；新抽出 three-free 模組。
邊界遵守：未動 reduced-motion 旗標（切片 A）、未動互動優先級規則（切片 B）、未換渲染管線、未重寫狀態機、未動燈色／眼高／門寬、未動音訊／存檔 schema、版本號未升。

## 1. 熱迴圈配置點清單

### 1.1 已重用 scratch（本輪落地，零每幀／每次掃描陣列配置）

Raycaster 收集迴圈原先在高頻路徑上用 `.map(...)`／`.filter(...)` 每次複製一份中間陣列。沿用 `portalApertures.ts` 先例：模組／實例層 scratch 列表，進迴圈前 `length = 0` 清空，同步填回，`intersectObjects` 讀取後不留存引用。

新增實例 scratch（`SceneEngine.ts`）：

| scratch 列表 | 服務的收集路徑 | 取代的舊配置 |
| --- | --- | --- |
| `scratchPickableMeshes` | pointermove 藍圖可選區 | `pickables.map(p => p.mesh)` |
| `scratchNodeMeshes` | 中心準星掃描 + pointermove 謎題節點 | `puzzleNodes.map(n => n.mesh)` |
| `scratchPortalTargets` | 三條門洞 raycast（掃描／hover／click） | `getDoorPortalRaycastTargets()` 內部新陣列 |
| `scratchCabinetTargets` | 三條檔案櫃 raycast | `getArchiveCabinetRaycastTargets()` 內部新陣列 |
| `scratchCassetteTargets` | 卡帶錄影機 raycast | `cassettePlayers.map(c => c.group)` |
| `scratchPropTargets` | 口袋道具 raycast | `inspectableProps.map(p => p.group)` |
| `scratchCreatureTargets` | 生體畸變體 raycast | `creatureTargets.map(c => c.group)` |
| `scratchClosedPortals` | 關門 proximity 面向備選判定 | `portals.filter(p => !p.isOpen)` |

兩個目標建構子改為接受呼叫端傳入的 `out` 陣列並清空重填（向後相容語意，回傳同一陣列）：
- `getDoorPortalRaycastTargets(portals, out)`
- `getArchiveCabinetRaycastTargets(cabinets, out)`

高頻路徑：
- `scanCrosshairTarget()` — 每 75ms 一次；上述六類目標收集全部改走 scratch。
- pointermove raycast — 每 48ms 一次；pickable／節點／門／櫃／卡帶／道具／生體全部改走 scratch。
- 每幀 tick 的 aperture 收集沿用既有 `scratchApertures`、碰撞盒沿用 `scratchObstacles`（基線已重用，本輪未改）。

### 1.2 留待 profiling（冷路徑／需實機 GC·幀數量測，未硬改）

| 位置 | 配置點 | 為何暫不動 |
| --- | --- | --- |
| click 處理器（謎題／卡帶／道具／生體） | 4 處 `.map(...)` 目標陣列 | 冷路徑：每次點擊一次，非每幀；已透過門／櫃兩個建構子改用 scratch，其餘 `.map` 待實機確認點擊頻率後再收斂 |
| 迷你圖快照（`getMinimapSnapshot` 等） | `.map(...)` 組裝 doors／puzzles 物件 | 節流 60ms／資料變更時觸發，非每幀；物件供監聽器留存，不能用單一 scratch 覆寫 |
| hover 材質 clone | `source.map(m => m.clone())` | 依設計配置：進入高光時 clone、離開時 dispose，克隆材質須各自留存，不可重用 |
| `stepFirstPersonMotion` 輸入物件 | 每幀一個 `{ forward, right, sprint, crouch, headBob, reducedMotion }` 純量物件 | 僅同步讀取、不留存；單一小物件每幀一次，GC 壓力需實機 profiling 確認後再改 scratch（`reducedMotion` 屬切片 A 欄位，避免跨境改動） |
| `emitMinimapPose` | 每次節流輸出一份 pose 物件 | 經監聽器列表散發，可能被 React 側留存，重用前需確認引用生命週期 |

## 2. 抽出的 three-free 純模組

兩個新模組均無 `THREE`／DOM／renderer／canvas 執行期依賴（僅註解提及 three），可 headless 測試；未引入 jsdom、未造假 WebGL。

### 2.1 `src/three/portalAnimation.ts`（新 chunk：`portal-animation`）

門洞開合的閾值與 damping 決策，從每幀迴圈抽到純模組；引擎只負責後續 mesh 寫入。

匯出：
- 常數：`PORTAL_DAMPING=9.5`、`PORTAL_MOVE_THRESHOLD=0.002`、`PORTAL_SNAP_THRESHOLD=0.005`、`PORTAL_SLIT_VISIBLE_BELOW=0.06`、`PORTAL_OCCLUDER_VISIBLE_BELOW=0.04`
- `dampProgress(current, target, lambda, dt)` — 逐字複刻 `THREE.MathUtils.damp`：`current + (target-current)*(1-exp(-lambda*dt))`，不 import three
- `portalTarget(open)`、`needsDamp(progress, target)`、`snapToTarget(progress, target)`
- `slitVisible(progress)`、`occluderVisible(progress)`
- `shouldReleaseMounted(open, progress, mounted)` — 對應原「關門且收斂且已掛載才釋出相鄰房」條件

行為對照：原迴圈的 0.002 移動門檻、0.005 收斂吸附、0.06 門縫可見、0.04 遮擋板可見、9.5 damping 全部原樣保留。

### 2.2 `src/three/crosshairLabels.ts`（新 chunk：`crosshair-labels`）

準星／懸浮標籤的純字串組裝，消除掃描路徑與 hover 路徑間的重複模板。

匯出：`doorLabel`、`cabinetLabel`、`cassetteLabel`、`inspectLabel`。
- 掃描（play 模式準星）路徑：門／櫃／卡帶／道具／生體標籤全部改用助手。
- hover（studio 藍圖）路徑：門／卡帶／道具／生體標籤改用助手；**檔案櫃懸浮標籤沿用原有較短文案**（與準星路徑本就用詞不同，屬既有表面差異，本輪未統一，避免改動既有 UI 字串）。

### 2.3 分包決策

`vite.config.ts` 比照既有 three-free 模組先例，把兩個新模組各成獨立 chunk（`portal-animation`、`crosshair-labels`）；二者為靜態引用，但先例即為純模組獨立分包，故未併回 app chunk。

## 3. Bundle 對照（min / gzip，KB；gzip 取 vite reporter 口徑）

基線：vdb0.20 收尾狀態（23:17 dist 快照 + README 記錄）。終局：本輪預設 base `/` 建構。

| chunk | 基線 min | 終局 min | 基線 gzip | 終局 gzip | 備註 |
| --- | ---: | ---: | ---: | ---: | --- |
| three-vendor | 668.63 | 668.63 | 166.90 | 166.90 | **與基線完全一致，未變大** ✓ |
| SceneEngine | 358.85 | 360.61 | 105.19 | 105.70 | 見下方 attribution 說明 |
| index (app) | 380.22 | 380.24 | 119.97 | 119.97 | 近乎不變 |
| react-vendor | 218.23 | 218.22 | — | 68.14 | 未動 |
| material-canvas-builders | 22.38 | 22.37 | — | 6.43 | 未動 |
| cassettePlayers | 2.19 | 2.19 | — | 1.01 | 未動 |
| seed-rng | 0.13 | 0.13 | 0.13 | 0.13 | 未動 |
| creature-shape | 0.81 | 0.81 | 0.37 | 0.37 | 未動 |
| portal-apertures | 0.24 | 0.24 | 0.18 | 0.18 | 未動 |
| ray-hit-target | 0.24 | 0.24 | 0.19 | 0.19 | 未動 |
| zone-lighting | 0.25 | 0.25 | 0.19 | 0.19 | 未動 |
| wake-pose | 0.30 | 0.30 | 0.20 | 0.20 | 未動 |
| crosshair-labels | — | 0.32 | — | 0.21 | 新模組 |
| portal-animation | — | 0.33 | — | 0.19 | 新模組 |
| CSS (index.css) | 61.12 | 61.38 | — | 12.03 | 未動樣式規則 |

**雙 base 建構**：預設 `/` 與 `VITE_BASE=/7201map/` 皆成功；子路徑 base 只改寫資源 URL，各 chunk 位元組與預設 base 在捨入誤差內相同；three-vendor 兩個 base 皆 668.63／166.90。

**SceneEngine 位元組 attribution**：本輪把兩個模組（合計 min ≈0.65 KB）移出 SceneEngine chunk；終局 SceneEngine 較基線快照 +1.76 KB min。基線快照（23:17）早於切片 B 的 `interactionTargets.ts` 落地（23:22），該純模組未列入 manualChunks、併入 SceneEngine chunk，其淨新增位元組即 SceneEngine 增幅的主要來源。本專案無 git 倉庫可重建隔離基線，無法在本輪把切片 B 與切片 C 的位元組增量乾淨拆開；如需逐切片精確 attribution，須在乾淨基線上單獨建構對照。

## 4. 測試

- 守門：`npx tsc --noEmit` → **0 錯誤**。
- 測試：`npx tsx --test "src/**/*.test.ts"` → **433 通過 / 0 失敗**（基線 393；只增不減。本輪新增 13 例：`portalAnimation.test.ts` 9 例、`crosshairLabels.test.ts` 4 例；其餘增量來自並行切片）。
- 新測試範式：`node:test` + `node:assert/strict`；import 帶 `.ts`；headless stub，不碰 renderer、不造假 WebGL。
  - `portalAnimation.test.ts`：target 對應、移動／吸附門檻邊界、damp 零 dt 不變化、damp 不越過目標、damp 公式比對、門縫／遮擋板可見門檻、釋出掛載條件。
  - `crosshairLabels.test.ts`：門／櫃／卡帶開合動詞切換、檢視標籤包裝。

## 5. 留待辦（本輪未做）

1. click 處理器 4 處 `.map` 目標陣列：點擊頻率經實機 profiling 確認後再收斂到 scratch。
2. 每幀 `stepFirstPersonMotion` 輸入純量物件：GC 壓力量測後考慮 scratch 重用（需先與切片 A 確認 `reducedMotion` 欄位生命週期）。
3. 迷你圖 pose／快照物件：確認 React 側引用生命週期後再評估重用。
4. 檔案櫃 hover 與準星標籤用詞不一致：是否統一屬 UI 文案決策，留待後續切片判斷。
5. 無 git 倉庫環境下，跨切片 chunk 位元組 attribution 需乾淨基線重建才能逐切片拆分。
