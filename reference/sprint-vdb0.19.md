# Sprint vdb 0.19 — 計畫 / 契約 / 計時表

基線（2026-12-01 22:27:28 HKT）：tsc 0；313 tests pass；雙 base build 成功（vdb 0.18）。
終局（2026-12-01 22:49:41 HKT）：tsc 0；361 tests pass / 0 fail；雙 base build 成功；vdb 0.19。

## 切片實作結果

### A GPU 資源回收審計（s_000XcXyie5w）
- 新 `src/three/resourceOwnership.ts`（three-free）：`isSharedMaterial`／`isSharedTexture`／`collectDisposableTextures`；共用桶不誤釋。
- 新 `src/three/instanceDisposal.ts`：`releaseInstancedMeshBuffers(mesh)`，釋 instanceMatrix／instanceColor／morphTexture。
- 修復 1：InstancedMesh 自建 GPU buffer 未隨換區釋放（原只釋 geometry＋instanceColor 引用）。
- 修復 2：restore 失敗路徑保留已 dispose 的 envTexture 引用；改 null 引用＋卸載 `scene.environment`；欄位放寬 `Texture | null`。
- 確認非缺口：客製材質不擁有獨占貼圖；無 Sprite／SkinnedMesh／CubeCamera／額外 RT；選單背景燈未開 castShadow。
- 測試 +8（resourceOwnership 6、instanceDisposal 2）。

### B 降級與 restore headless 覆蓋（s_000XcXyK6iw）
- `qualityConfig.ts` 純函式：`shouldAttemptComposer`、`resolveRenderPath`、`resolveRestoreExposure`＋`SAFE_FALLBACK_EXPOSURE=0.8`、`planContextRestore`、`resolveComposerFailureFallback`。
- SceneEngine 接線：建構子 composer 區塊、renderFrame 路徑、restore 內外層 catch 改走純函式；例外不逃出復原路徑。
- 測試 +14（軟體 GL 辨識、開關關閉、pixelRatio 鉗制、尺寸後備 1280×720、composer 真值表、路徑四態、曝光守門、失敗退路等）。

### C 文案一致性與續拆 polish（s_000XcXyXbMG）
- 腳本複查 20 內白／14 房／4 生體／12 道具／13 卷宗／37 區域：0 懸空、0 混字、0 佔位符、0 重複 trigger+zone；資料原文零變更。
- 新 `src/data/auditPrompt.ts`（提示詞組裝）、`src/components/inspectLabels.ts`（檢視卡標籤）；`localizedText.ts` 補 `pickMaterialPrompt`；LoadingScreen 複用 `computeProgressPercent`。
- 測試 +26（新測試檔 puzzleData／auditPrompt／scaleExpansionData／laboratoryData／inspectLabels＋既有守門強化）。

## 基線 → 終局 chunk（min／gzip kB，subpath base）
| chunk | 基線 | 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 358.24／104.96 | 358.80／105.19 |
| index | 378.92／119.57 | 380.14／119.91 |

## 測試
313 → 361（+48：A 8、B 14、C 26）；0 fail／0 skipped；50 個測試檔（原 38）。

## 邊界核對
- 16 m4a 完整；14 預載計斷言未動；無 GLTFLoader；puzzleEngine／settings／bgmManager／creatures／creatureParams／monologue／inspections mtime 皆早於基線。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署；node_modules symlink 未動。
- 版本三處同步：`version.ts` vdb 0.19／0.19.0、`package.json` 0.19.0、`metadata.json` vdb 0.19。

## 留待辦（已寫入 README 已知待辦）
- 舊裝置 WebGL1（無 WebGL2）context 建立／擴充支援／降級鏈路需真舊機或 GL 模擬器；headless 只覆蓋純函式決策。
- composer／PMREM／陰影 map 實際 GPU 重建需真實 WebGL 上下文驗證。
- InstancedMesh buffer 釋放的實際 GPU 記憶體回落需實機觀察 `renderer.info`。
- 完整 UI i18n（按鈕／標題僅中文）；mechanismNote／rewardLabel／卷宗 title 無 EN 欄位；`霉斑` 用字、Audit 材質開關不對稱、卡帶 toast 措辞為設計取捨。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線/盤點 | 22:27:28 | 22:33 | 約 6 min |
| A／B／C 平行實作 | 22:33 | 22:46 | 約 13 min（平行） |
| 整合覆核＋驗收 | 22:46 | 22:49:41 | 約 4 min |
| 升版 0.19 | 22:49:41 | 22:49:41 | — |
| **總牆鐘** | 22:27:28 | 22:49:41 | **約 22 min** |
