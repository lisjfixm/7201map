# 執行期審計報告 — `src/three/`（Three.js / Runtime Audit）

- 專案：React 19 + Vite + Three.js 0.187 低模恐怖第一人稱遊戲「第7201面・迴廊實驗室」
- 審計日期：2026-11-30
- 審計範圍：`src/three/` 下列檔案（`src/three/builders/` 全部）
- 審計方式：靜態閱讀原始碼＋交叉比對；**未執行** `tsc` / test / `vite build`，**未修改任何原始碼**
- 既有基線（未重跑，僅引用背景）：`npx tsc --noEmit` 通過；`npx tsx --test "src/**/*.test.ts"` 53 項全綠（審計當時數；vdb 0.15 基線已增至 217 項，vdb 0.16 整合時以 `npx tsx --test "src/**/*.test.ts"` 實跑數為準）；`VITE_BASE=/7201map/ npx vite build` 成功。

## 0. 審計檔案清單

| 目錄 | 檔案 |
|---|---|
| `src/three/` | SceneEngine.ts、firstPersonController.ts、footstepSystem.ts、soundEffects.ts、props.ts、enhancements.ts、cassettePlayers.ts、archiveCabinets.ts、detailDressing.ts、portalConnector.ts、portalAlignment.ts、minimapModel.ts、qualityConfig.ts、scaleExpander.ts、zoneRegistry.ts、materials.ts |
| `src/three/builders/` | blueprintBuilder.ts、types.ts、zonesB0B1.ts、zonesB2B3.ts、zonesB4B5.ts、zonesHorrorPack.ts、zonesModelPack.ts、zonesPuzzle.ts |

> 背景鎖定事實已核對：開場狀態機 `menu → loading → wake → play`、退出 `studio`；環境光 0x1a1a22 / 0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；四畸變體與本體/鏡體/林雙台詞未動。bgm 14 首預載計數與 `LabSaveState` schema 不在本次改動範圍。

---

## 1. 總覽

| 嚴重度 | 數量 | 說明 |
|---|---:|---|
| **P0 阻塞** | 0 | 未發現導致啟動崩潰、核心迴圈無法執行或存檔毀損的問題。 |
| **P1 明確 bug** | 3 | 確定性可重現的狀態洩漏 / 跨區狀態不一致 / 資源狀態雙寫衝突。 |
| **P2 體驗** | 9 | 移動手感、過渡時序、互動回饋、執行緒卡頓風險等可感知問題。 |
| **P3 打磨 / 效能** | 13 | 死碼、快取未釋放、可合併材質、邊界斷言風險與文件常數對齊。 |

| 分類 | 條目編號 |
|---|---|
| bug 修復 | F-01、F-02、F-03、F-04、F-08、F-12、F-13、F-16、F-17、F-24 |
| 體驗優化 | F-05、F-06、F-07、F-09、F-10、F-11、F-18、F-20、F-23、F-25 |
| 小玩法 / 打磨 | F-14、F-15、F-19、F-21、F-22 |

### 授權邊界

- **授權範圍內可直接做**：修 bug、小/中體驗調校（速度/阻尼/回饋/時序）、小幅度效能清理、死碼移除。
- **超出授權、僅記錄**：換渲染管線（後處理/光照模型）、大改狀態機、重寫碰撞/物理系統、刪減既有關卡內容、變更 BGM 預載計數、改動存檔 schema。

---

## 2. 分類清單表格

| 編號 | 嚴重度 | 分類 | 檔案:行號 | 問題一句話 | 授權 |
|---|---|---|---|---|---|
| F-01 | P1 | bug 修復 | SceneEngine.ts:306, 468-475, 1706-1781, 2469-2500 | WASD/Shift 按鍵狀態無 blur/visibilitychange 清理，切窗/解鎖後卡鍵 | 授權內 |
| F-02 | P1 | bug 修復 | SceneEngine.ts:1213-1288, portalAlignment.ts:196-213 | 跨門推進新區後眼高未按新樓層地面重取樣，樓層落差時眼高懸空/下沉 | 授權內 |
| F-03 | P1 | bug 修復 | SceneEngine.ts:2414-2416, detailDressing.ts:1131-1157, materials.ts:2118-2121 | 積水法線貼圖 offset 被引擎 tick 與區域動畫兩個寫者同時覆蓋 | 授權內 |
| F-04 | P2 | bug 修復 | SceneEngine.ts:1049-1056, 2427-2444 | 相鄰房間被逐出時門視覺（門葉/遮光板）未即時還原，短暫空門洞 | 授權內 |
| F-05 | P2 | 體驗優化 | firstPersonController.ts:693-731 | 移動為瞬間滿速，無加速度/減速度/摩擦阻尼 | 授權內（小/中調校） |
| F-06 | P2 | 體驗優化 | firstPersonController.ts:705-727 | 輸入幅度 `mag` 未縮放位移，部分推動類比/虛擬輸入速度偏高 | 授權內 |
| F-07 | P2 | 體驗優化 | SceneEngine.ts:1213-1288, 2361-2383 | playMode 跨門推進無淡入淡出，鏡頭隨區域切換瞬切 | 授權內 |
| F-08 | P2 | bug 修復 | SceneEngine.ts:1168, 1878-1984 | 開關檔案櫃與切區皆全場 traverse 重建空間快取，主執行緒卡頓風險 | 授權內 |
| F-09 | P2 | 體驗優化 | SceneEngine.ts:1492-1493, 1878-1937 | 切區後地面快取重建前第一幀表面判定可能誤判（步聲材質） | 授權內 |
| F-10 | P2 | 體驗優化 | SceneEngine.ts:1747-1749, 1575-1598 | 手電筒初始化位置直接 copy 相機，但收斂走 lerp，首幀燈位可能脫離視線 | 授權內 |
| F-11 | P2 | 體驗優化 | portalConnector.ts:503-515 | 滑動門掃向 clearance 依賴牆面 span，縮放預設下門軸下限保守，可能貼牆 | 授權內（微調） |
| F-12 | P2 | bug 修復 | cassettePlayers.ts:19-41, SceneEngine.ts:1182-1188 | 卡帶 `ended` 閉包持有舊 target/引擎引用，舊房間卸載後重播觸發過期回調 | 授權內 |
| F-13 | P3 | bug 修復 | blueprintBuilder.ts:154, 212 | `pulseMeshes` 收集後從未使用，呼吸高亮死碼 | 授權內 |
| F-14 | P3 | 打磨 | cassettePlayers.ts:19-41, soundEffects.ts:7-24 | 模組級 AudioElement / AudioContext 永久快取，dispose 不釋放 | 授權內 |
| F-15 | P3 | 打磨 | SceneEngine.ts:956-969 | InstancedMesh.instanceColor 與非共享材質貼圖未顯式釋放 | 授權內 |
| F-16 | P3 | bug 修復 | SceneEngine.ts:2072-2078, 2469-2500 | `minimapPoseListeners` 於 dispose 未清空，閉包引用殘留 | 授權內 |
| F-17 | P3 | bug 修復 | SceneEngine.ts:985-998 | `disposeCurrentZone` 未清空 crosshair/地面/小地圖快取引用，依賴後續 loadZone 補救 | 授權內 |
| F-18 | P3 | 體驗優化 | props.ts:23-36, 1363-1395 | 接觸陰影/碎屑/燈泡各自新建 MeshBasicMaterial，同質材質可共用 | 授權內 |
| F-19 | P3 | 打磨 | soundEffects.ts:135-145 | 每個腳步 cue 重新合成 noise buffer，可共用快取 | 授權內 |
| F-20 | P3 | 體驗優化 | SceneEngine.ts:2145-2148 | `captureSnapshot` 未設 `preserveDrawingBuffer`，部分瀏覽器截圖可能空白 | 授權內 |
| F-21 | P3 | 打磨 | SceneEngine.ts:2246-2261 | afterDraw fenceSync 假設 WebGL2，WebGL1 下 `fenceSync` 未定義 | 授權內 |
| F-22 | P3 | 打磨 | SceneEngine.ts:323 | `WAKE_DURATION=6.0` 以程式現況為準，文件已對齊（無待確認不一致） | 授權內 |
| F-23 | P3 | 體驗優化 | portalConnector.ts:438-458 | 顯式 occluder 距離 3.5m 內可被多門共用，開其一全隱 | 授權內 |
| F-24 | P3 | bug 修復 | SceneEngine.ts:468-475 | `handleKeyDown` 忽略 input/textarea，`handleKeyUp` 未對稱忽略 | 授權內 |
| F-25 | P3 | 體驗優化 | SceneEngine.ts:2385-2409 | studio 自由漫游相機無碰撞/邊界約束，可穿出房間（設計自由視角，僅記錄） | 授權內（可選加邊界） |

---

## 3. 詳情

### F-01〔P1 / bug 修復 / 授權內〕按鍵狀態洩漏（卡鍵）

**位置**
- `SceneEngine.ts:306` `private keys = new Set<string>();`
- `SceneEngine.ts:468-475` keydown/keyup 處理
- `SceneEngine.ts:1706-1781` `setPlayMode` 未清空 `keys` / `virtualMove`
- `SceneEngine.ts:2469-2500` `dispose` 未清空按鍵集合

**證據**

```ts
// 468-475
private handleKeyDown = (e: KeyboardEvent) => {
  const target = e.target as HTMLElement | null;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
  if (e.repeat) return;
  this.keys.add(e.key.toLowerCase());
  ...
};
private handleKeyUp = (e: KeyboardEvent) => {
  this.keys.delete(e.key.toLowerCase());
};
```

全專案 grep 確認**沒有** `blur` / `visibilitychange` / `keys.clear()` 路徑（`App.tsx` 亦無）。

**問題**
- 玩家按住 WASD / Shift 時切換分頁（alt-tab）、視窗失焦、或 Esc 退出 pointer lock，對應 `keyup` 不會送達 → `keys` 內殘留按鍵。
- 回到遊戲後角色繼續朝殘留方向移動/持續奔跑，直到再按一次該鍵才解除。
- `setPlayMode(false)`（退出到 studio）與 `setPlayMode(true)` 之間也未重置 `keys`、`virtualMove`、`virtualSprint`，舊狀態帶回新會話。

**建議修法**
1. 新增 `window.addEventListener('blur', ...)` 與 `document.addEventListener('visibilitychange', ...)`，失焦時 `this.keys.clear(); this.virtualMove = { forward: 0, strafe: 0 }; this.virtualSprint = false;`。
2. `setPlayMode` 進入/離開時統一重置上述狀態。
3. dispose 時同樣清空。

**分類**：bug 修復。

---

### F-02〔P1 / bug 修復 / 授權內〕跨門推進後眼高未按新樓層取樣

**位置**
- `SceneEngine.ts:1213-1288` `promoteAdjacentZone`
- `portalAlignment.ts:196-213` `transformPlayerAcrossPortal`

**證明碼**

```ts
// portalAlignment.ts:196-213
export function transformPlayerAcrossPortal(
  fpState: FirstPersonState,
  offset: readonly [number, number, number],
  rotationY: number,
): FirstPersonState {
  const [nx, ny, nz] = transformPointToAdjacentLocal(
    [fpState.x, fpState.y, fpState.z], offset, rotationY,
  );
  return { ...fpState, x: nx, y: ny, z: nz, yaw: normalizeAngle(fpState.yaw - rotationY) };
}
```

```ts
// SceneEngine.ts:1222
this.fpState = transformPlayerAcrossPortal(this.fpState, adj.offset, adj.rotationY);
// 1282 直接套用，未對新區地面高程重新取樣
this.applyFirstPersonCameraTransform();
```

`promoteAdjacentZone` 之後直接 `applyFirstPersonCameraTransform`，y 透過 wrapper offset 變換保留舊眼高；新區地面高程由 `sampleFloorElevation` 計算，但要到下一幀 `stepFirstPersonMotion` 才以 `1-exp(-11dt)` 指數平滑過渡到新 `targetEyeH`。

**問題**
- 樓層有落差的門洞（如 Z03 樓梯井 floorY 2.16m → 平地區）穿越瞬間眼高懸空約 2.16m，之後用約 0.4s 下沉，畫面可見「掉落一下」。
- 反方向（平地 → 高樓層）則先穿入地板再抬升。

**建議修法**
- `promoteAdjacentZone` 在推進後立刻以新區 `sampleFloorElevation(x, z)` 重取 `fpState.y = floorY + 1.7`（蹲姿沿用當前 crouch 眼高），不要等動畫平滑。
- 可保留小幅度平滑，但起始值必須對齊新地面。

**分類**：bug 修復。

---

### F-03〔P1 / bug 修復 / 授權內〕積水法線貼圖 offset 雙寫衝突

**位置**
- `SceneEngine.ts:2414-2416`
- `detailDressing.ts:1131-1157`（1133-1134）
- `materials.ts:2118-2121`

**證明碼**

```ts
// materials.ts:2118-2121 — 同一张 DataTexture 被 puddleWater 引用
puddleWater: trackMat(
  new THREE.MeshPhysicalMaterial({
    normalMap: puddleRippleNormal,
    ...
```

```ts
// SceneEngine.ts:2414-2416 — 引擎 tick 每幀寫
const normal = this.materials?.puddleWater.normalMap;
if (normal) { normal.offset.set(this.elapsed * 0.015, this.elapsed * 0.015); }
```

```ts
// detailDressing.ts:1133-1134 — 區域 dressing animate 每幀也寫同一張
mats.puddleRippleNormal.offset.x = Math.sin(elapsed * 0.28) * 0.04;
mats.puddleRippleNormal.offset.y = Math.cos(elapsed * 0.22) * 0.04;
```

**問題**
兩個寫者每一幀互相覆蓋同一張貼圖的 `offset`，引擎的勻速流紋被 dressing 的正弦偏移蓋掉（反之亦然），水面波動呈不規則抖動、兩套動畫都未正確呈現。

**建議修法**
- 單一所有權：由引擎 tick 統一驅動 offset，dressing animate 移除對 `puddleRippleNormal.offset` 的寫入；或反過來交由區域 animate，引擎移除該段。
- 若要兩種效果疊加，應改寫法線位移疊加（兩張貼圖或 shader），而非共用同一 offset。

**分類**：bug 修復。

---

### F-04〔P2 / bug 修復 / 授權內〕相鄰房間逐出後門視覺短暫未還原

**位置**
- `SceneEngine.ts:1049-1056` 超出 2 間上限逐出最舊相鄰區
- `SceneEngine.ts:2427-2444` 門動畫迴圈

**證明碼**

```ts
// 1049-1056
if (this.mountedAdjacents.size >= 2) {
  const [oldId] = this.mountedAdjacents.keys();
  const oldPortal = this.currentZone?.doorPortals.find((p) => p.id === oldId);
  if (oldPortal) oldPortal.isOpen = false;
  this.disposeMountedAdjacent(oldId);
}
```

逐出時只把 `isOpen` 設 false；`openProgress` 仍為 1，門葉 `visible`、遮光板 `visible` 狀態未即時還原。後續迴圈靠 `openProgress` 衰減才把門葉關回、遮光板恢復，過渡期間門洞後方已無房間（場景被卸載），形成空門洞透視背景色。

**建議修法**
- 逐出時呼叫與 `setPortalVisualOpenImmediate` 對應的關閉還原：門葉 visible、遮光板 visible、開縫可見性立即歸位，`openProgress=0`。
- 補一條評論：逐出策略只保留最近 2 間，門洞回收順序需與動畫迴圈一致。

**分類**：bug 修復。

---

### F-05〔P2 / 體驗優化 / 授權內〕移動無加速度/減速度

**位置**：`firstPersonController.ts:693-731`

**證明碼**

```ts
// 718-727
const rawX = right.x * speedLimit * safeDt;
const rawZ = right.z * speedLimit * safeDt;
const moveDist = speedLimit * Math.min(1, mag) * safeDt;
```

速度直接取 `speedLimit` 瞬間套用，沒有速度向量的插值/摩擦；開始移動與鬆開按鍵都是瞬停瞬走，手感偏生硬，碰撞回彈也沒有緩衝。

**建議修法**（小/中調校，不重寫物理）
- 維持當前 `state` 結構，加入「當前水平速度」欄位，每幀以 `accel` 逼近目標速度、`friction` 衰減；奔跑/走路切換用平滑過渡。
- 不變更碰撞解析流程與邊界常數。

**分類**：體驗優化。

---

### F-06〔P2 / 體驗優化 / 授權內〕輸入幅度未縮放位移

**位置**：`firstPersonController.ts:705-727`

**問題**：`moveDist` 有乘 `Math.min(1, mag)`，但 `rawX/rawZ` 只乘 `speedLimit * safeDt`，未乘 `min(1, mag)`。當來源是部分推動的類比/虛擬搖桿（0<mag<1），碰撞推進與實際位移口徑不一致，輕推時速度偏高。

**建議修法**：`rawX/rawZ` 同乘 `Math.min(1, mag)`，與 `moveDist` 口徑一致。

**分類**：體驗優化。

---

### F-07〔P2 / 體驗優化 / 授權內〕跨區無淡入淡出

**位置**：`SceneEngine.ts:1213-1288`、`2361-2383`

**問題**：`transitionActive` 旗標目前只服務 Orbit 相機預設位姿切換；playMode 下跨門 `promoteAdjacentZone` 直接換 group、換環境參數，畫面瞬切。背景中提到的「切區淡入淡出時序」在執行期未見對應的遮罩/漸層幀。

**建議修法**（小/中）
- 跨門推進前後各插一幀不透明遮罩（或既有的 HUD 淡入層），新區 `loadZone` 完成後再淡出；不變更狀態機骨架與區域內容。

**分類**：體驗優化。

---

### F-08〔P2 / bug 修復 / 授權內〕空間快取全場重建卡頓風險

**位置**：`SceneEngine.ts:1168`（開關櫃呼叫）、`1878-1984` `rebuildZoneSpatialCaches`

**問題**：每次開/關檔案櫃、每次 `loadZone` 都對整個區域 `traverse`，對每個障礙/櫃/卡帶 `Box3.setFromObject`（世界矩陣求值），再重建 `floorSurfaceMeshes` 與小地圖障礙清單。道具密集區（如 Z15 試劑倉、Z31 信箱走廊）單次重建可能造成可感知幀頓。

**建議修法**
- 開關櫃只更新該櫃對應的 collider/可見模型，不重跑全場 traverse。
- 靜態道具在 `buildZoneScene` 時一次性計算 world footprint；動態開關件才局部更新。

**分類**：bug 修復（效能）。

---

### F-09〔P2 / 體驗優化 / 授權內〕切區首幀表面判定誤判

**位置**：`SceneEngine.ts:1492-1493`、`1878-1937`

**問題**：`loadZone` 重置 `footstepTracker` 與 `currentSurface`，但 `floorSurfaceMeshes` 快取在 `rebuildZoneSpatialCaches` 內才重建；新區加入場景後到快取完成之間，`detectSurfaceUnderPlayer` 可能落到空陣列，首幾幀步聲材質回退預設 concrete。

**建議修法**：`loadZone` 在 `group.add` 後同步先建一次地面快取再回復 tick；或首幀依 `currentZone.surfaceType` 給預設值。

**分類**：體驗優化。

---

### F-10〔P2 / 體驗優化 / 授權內〕手電筒首幀位置收斂

**位置**：`SceneEngine.ts:1747-1749`、`1575-1598`

**問題**：`setPlayMode(true)` 時 `flashlight.position.copy(camera.position)`，但 `updateFlashlightTransform` 每幀用 `lerp` 收斂到相機；初始化與收斂口徑不一致，开灯/進入 playMode 第一幀燈錐可能偏離視線。

**建議修法**：初始化時同時把 flashlight 座標/朝向 snap 到相機，之後才進 lerp。

**分類**：體驗優化。

---

### F-11〔P2 / 體驗優化 / 授權內〕滑動門掃向 clearance 保守

**位置**：`portalConnector.ts:503-515`

**問題**：滑動門可動軌 `maxSlide` 下限 `doorW * 0.72`，clearance 以牆面 span 計算；縮放預設（F0/M1）下門軌可能貼牆或與牆面開口邊緣重疊。目前未見實機驗證，屬風險提示。

**建議修法**：以開口實際淨寬為準回算 `maxSlide`，保留 2cm 邊距。

**分類**：體驗優化。

---

### F-12〔P2 / bug 修復 / 授權內〕卡帶 ended 閉包持有舊引用

**位置**：`cassettePlayers.ts:19-41`、`SceneEngine.ts:1182-1188`

**證明碼**

```ts
// cassettePlayers.ts:35-41
el.addEventListener('ended', () => {
  releaseOnEnded(url);
  engine?.handleCassetteStopped(cassette);
});
```

**問題**：`ended` 閉包捕獲舊區域的 `cassette` 物件與引擎；舊區卸載後若同一 URL 的元素重播（模組級快取保留），停止回調仍對已卸載物件跑 `handleCassetteStopped`，可能操作過期 crosshair 狀態。目前 `stopAllCassettes` 只 pause，未移除監聽器。

**建議修法**
- 區域卸載時對該區卡帶元素 `onended = null` 並移除閉包引用。
- 回調內先判斷 `cassette` 是否仍在 `this.currentZone` 場景內。

**分類**：bug 修復。

---

### F-13〔P3 / bug 修復 / 授權內〕blueprint 呼吸高亮死碼

**位置**：`blueprintBuilder.ts:154`、`212`

**問題**：`pulseMeshes` 陣列被收集，但 `animate` 內未讀取/未改變其 emissive；收集邏輯為死碼，呼吸高亮效果未生效。

**建議修法**：要麼在 animate 中對 `pulseMeshes` 套用 emissive 脈動，要麼移除該陣列與收集迴圈。

**分類**：bug 修復。

---

### F-14〔P3 / 打磨 / 授權內〕音訊元素與 AudioContext 未釋放

**位置**：`cassettePlayers.ts:19-41`、`soundEffects.ts:7-24`

**問題**：`audioElements` / `endedHandlers` 為模組級 Map，引擎 dispose 時未清空；共享 `AudioContext` 未 `close()`。長時間往返多區後元素與解碼緩衝累積。

**建議修法**：dispose 路徑上 `stopAllCassettes` 後清空 Map；`AudioContext` 依生命週期在最終 dispose 關閉（或確認應用全域單例後註記）。

**分類**：打磨。

---

### F-15〔P3 / 打磨 / 授權內〕InstancedMesh instanceColor 與材質貼圖未顯式釋放

**位置**：`SceneEngine.ts:956-969` `disposeBuiltZone`

**問題**：geometry 有 `dispose()`，非共享材質有 `dispose()`；但 `InstancedMesh.instanceColor`（InstancedBufferAttribute）未單獨釋放，材質上的 map/normalMap 若為該區自建（非 library 追蹤）也未跟著釋放。

**建議修法**：遍歷時補 `mesh.instanceColor = null`（釋放 attribute）；非共享材質 dispose 前先取其貼圖陣列逐一 `dispose()`。library 共享貼圖不動。

**分類**：打磨。

---

### F-16〔P3 / bug 修復 / 授權內〕小地圖姿態監聽器未於 dispose 清空

**位置**：`SceneEngine.ts:2072-2078`、`2469-2500`

**問題**：`minimapPoseListeners` Set 儲存回調閉包；dispose 只移除 DOM 監聽器，未清空此 Set，閉包間接保留引擎狀態引用。

**建議修法**：dispose 內 `this.minimapPoseListeners.clear()`。

**分類**：bug 修復。

---

### F-17〔P3 / bug 修復 / 授權內〕disposeCurrentZone 殘留快取引用

**位置**：`SceneEngine.ts:985-998`

**問題**：卸載舊區時只清空 `hoveredPick / hoveredPuzzleNode / hoveredDoorPortal / hoveredCabinet / hoveredCassette`，未清空 `activeCrosshairTarget/Node/Portal/Cabinet/Cassette`、`floorSurfaceMeshes`、`cachedMinimapObstacles`、`currentSurface`；目前依賴後續 `loadZone` 補救。若 dispose 路徑直接收尾（Studio 切換/元件卸載），這些引用會拉住已卸載物件。

**建議修法**：`disposeCurrentZone` 內一併歸零上述欄位。

**分類**：bug 修復。

---

### F-18〔P3 / 體驗優化 / 授權內〕同質材質重複建立

**位置**：`props.ts:23-36`（接觸陰影）、`1363-1395`（碎屑/划痕 InstancedMesh 材質）

**問題**：接觸陰影每個道具一塊 `MeshBasicMaterial`（透明度固定 0.5）；碎屑/划痕每區各建一塊標準/基本材質。低模場景道具量大，重複材質增加 GPU 程式與 draw call 負擔。

**建議修法**：固定透明度的陰影材質可全域共用一塊（透明度差異用 mesh 級別或貼圖 alpha 處理）；碎屑色板收進 material library。

**分類**：體驗優化（效能）。

---

### F-19〔P3 / 打磨 / 授權內〕腳步 noise buffer 每次重建

**位置**：`soundEffects.ts:135-145`

**問題**：每個腳步 cue 都新 `AudioBuffer` 填隨機 noise；走路持續觸發時 GC 壓力。

**建議修法**：依取樣率/長度快取 1-2 條共用 noise buffer，播放時複用。

**分類**：打磨。

---

### F-20〔P3 / 體驗優化 / 授權內〕截圖 buffer 保留旗標

**位置**：`SceneEngine.ts:2145-2148` `captureSnapshot`

**問題**：`renderer` 未設 `preserveDrawingBuffer: true`；緊接 `renderFrame` 後 `toDataURL` 在多數瀏覽器可取得，但部分驅動/幀調度下 buffer 已清空，截圖回傳空白。

**建議修法**：評估啟用 `preserveDrawingBuffer`（有少量效能成本），或截圖路徑改走 `renderer.domElement.toBlob` 同步緊抓。

**分類**：體驗優化。

---

### F-21〔P3 / 打磨 / 授權內〕fenceSync 假設 WebGL2

**位置**：`SceneEngine.ts:2246-2261` afterDraw 軟體 GL 路徑

**問題**：`gl.fenceSync` / `getSyncParameter` / `waitSync` / `deleteSync` 為 WebGL2 介面；若驅動降到 WebGL1，`fenceSync` 為 undefined，同步輪詢路徑會丟例外。

**建議修法**：先檢查 `typeof gl.fenceSync === 'function'`，不支援時直接用下一幀 render 或退回 `requestAnimationFrame`。

**分類**：打磨。

---

### F-22〔P3 / 打磨 / 已對齊〕WAKE_DURATION 常數以程式現況為準

**位置**：`SceneEngine.ts:323`

**問題**：先前文件記錄背景鎖定常數為 5.0，與程式 `WAKE_DURATION = 6.0` 不一致；經核對，以程式現況 `WAKE_DURATION = 6.0` 為準，文件已對齊，不存在待設計確認的數值分歧。程式常數維持 6.0 不變。

**建議修法**：無需改值；後續若調整起床淡入時長，同步更新本文件記錄。

**分類**：打磨。

---

### F-23〔P3 / 體驗優化 / 授權內〕共用 occluder 跨門隱藏

**位置**：`portalConnector.ts:438-458`

**問題**：顯式 occluder 對距離 3.5m 內的門洞都做匹配並推入各自 `occluderMeshes`；若兩門共用同一遮光板，開啟其中一門會把共用板隱藏，影響另一門的牆面遮擋。

**建議修法**：匹配加方向/位置歸屬判斷，一塊 occluder 只歸屬最近且法線相符的門。

**分類**：體驗優化。

---

### F-24〔P3 / bug 修復 / 授權內〕keyup 未對稱忽略表單欄位

**位置**：`SceneEngine.ts:468-475`

**問題**：`handleKeyDown` 在 target 為 INPUT/TEXTAREA 時直接 return（不加入 `keys`）；`handleKeyUp` 沒有同樣判斷。邊境場景下表單聚焦內放開按鍵會觸發 `delete`（無害但口徑不一致），反過來的狀態組合也較難推導。

**建議修法**：keyup 加上相同 target 判斷。

**分類**：bug 修復。

---

### F-25〔P3 / 體驗優化 / 授權內〕Studio 自由漫游無邊界

**位置**：`SceneEngine.ts:2385-2409`

**問題**：非 playMode 的鍵盤自由漫游（studio/預覽相機）直接平移 `fpState`，未套用房間 walkBounds 與障礙碰撞，可穿出牆外。此為預覽自由視角，屬設計取捨；若要給測試者固定在區域內，可加軟邊界。

**建議修法**：可選：自由漫游沿用 `computeRoomWalkBounds` 做軟限制，不影響 playMode 碰撞流程。

**分類**：體驗優化。

---

## 4. 已核查且未發現問題的重點

- **事件監聽器生命週期**：`SceneEngine` 註冊的 resize / keydown / keyup / pointerlockchange / pointermove / pointerdown / pointerup / pointercancel / contextlost / contextrestored / controls `start`，在 `dispose` 中皆有對應 `removeEventListener`（2475-2490），無懸掛監聽器。
- **rAF / 超時迴圈**：`startLoop`/`stopLoop` 同時管理 `requestAnimationFrame` 與軟體路徑 `setTimeout`；context lost/restored 有對應取消與重啟。
- **幾何/材質卸載主流程**：`disposeBuiltZone` 遞迴釋放幾何，非共享材質 `dispose()`；material library 追蹤的共享材質/貼圖有 `dispose()` 統一回收。
- **碰撞解析**：`resolveObstacleCollisions` 三輪推離＋二次牆面夾取，障礙盒與櫃體 footprint 以世界矩陣求值；控制器邊界 clamp 齊全。
- **互動圖層**：卡帶/檔案櫃/可點擊件統一 `enableInteractiveLayerRecursive`，主 raycaster `layers.set(1)`；地面 raycaster 獨立 instance、`layers.set(0)`，口徑分離正確。
- **builder 回傳型別**：8 個 builder 的 `BuiltZoneResult` 欄位（backgroundColor/fogColor/baseFogDensity/ambientColor/ambientIntensity/pickables/animate）皆齊全；`tsc` 基線通過，未見缺欄位。
- **存檔/謎題橋接**：`onPuzzleStateSync` / `onVisualTrigger` 閉包皆為區域建構時捕取，重開區域生成新閉包；未見對 schema 欄位的直接寫入。
- **角色/台詞**：本次審計未觸及四畸變體、林嶠、鏡體主角、林雙之台詞與關係定義。

## 5. 授權內可實施清單（依優先序）

1. **F-01** 按鍵集合 blur/visibilitychange 清空＋playMode 進出重置（P1，風險低，收益高）。
2. **F-03** 積水法線 offset 單一寫者（P1，改兩處 animate 之一即可）。
3. **F-02** 跨門推進後立即依新地面重取眼高（P1，局部改 `promoteAdjacentZone`）。
4. **F-12** 卡帶 ended 回調引用防過期（P2）。
5. **F-04** 逐出相鄰區時門視覺立即還原（P2）。
6. **F-08** 開關櫃局部更新 collider，不全場重建（P2）。
7. **F-05 / F-06** 移動加速度/摩擦與輸入幅度口徑統一（P2 手感，小/中調校）。
8. **F-07** 跨門淡入淡出遮罩（P2，HUD 層接入，不動狀態機骨架）。
9. **F-09 / F-10 / F-11 / F-23** 切區首幀表面、手電筒 snap、門軸邊距、occluder 歸屬（P2/P3）。
10. **F-13 / F-14 / F-15 / F-16 / F-17 / F-18 / F-19 / F-20 / F-21 / F-22 / F-24 / F-25** 死碼、釋放補全、材質共用、常數對齊等打磨項。

## 6. 僅記錄清單（授權外，未動手）

- **渲染管線變更**：後處理 Bloom/色調映射/陰影等級重寫、更換光照模型或渲染器 — 屬大改，不在本輪授權。
- **狀態機大改**：`menu → loading → wake → play → studio` 骨架、起床 cutscene 五姿態時序重構 — 僅記錄 F-22 常數對齊。
- **碰撞/物理重寫**：現有障礙盒＋三輪推離流程不替換為物理引擎；F-05 僅做速度平滑。
- **關卡內容增刪**：不增減/搬移既有區域、道具、台詞、四畸變體與本體設定。
- **BGM 預載計數**：14 首 bgm 計數不可變。
- **存檔 schema**：`LabSaveState` 欄位與正規化規則不動。

## 7. 附註

- 本報告所有行號以本次審計時的工作區快照為準；後續若原始碼變動，行號可能偏移。
- 未執行實機/瀏覽器執行期驗證；標註「風險」「可能」的條目（F-11、F-20、F-21）需在統一 build/test 階段或實機上複核。
- 未審計範圍：`src/` 下 React 元件、資料層（`src/data/`）、謎題引擎、BGM 管理器內部實作、測試檔。
