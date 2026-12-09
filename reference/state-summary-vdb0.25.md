# 狀態摘要 — vdb 0.25 切片 C（文檔／審計收斂＋純模組續拆與回收複掃）

> 歷史快照（vdb 0.25）；後續待辦分類以 `reference/backlog-classified-vdb0.26.md` 為準。


日期：2026-12-01（PST）　基線：vdb 0.24 終局。本摘要只記錄截至本切片 C 的程式實況；歷史輪次數字以各 `sprint-vdb0.*.md` 與 `audit-*.md` 為準。

## 1. 目前版本

- 程式版本標記三處同步：`src/data/version.ts`（`APP_VERSION = 'vdb 0.25'`、`APP_VERSION_SEMVER = '0.25.0'`）、`package.json`（`0.25.0`）、`metadata.json`（`vdb 0.25`）。
- 本輪屬 vdb 0.25 三切片整合終局；線上維持 vdb 0.9，未 rsync／commit／部署。
- 線上部署位址與 build 方式見 README「線上把玩」「開發」段；未 rsync／commit／部署。

## 2. 測試數（親跑 `npx tsx --test "src/**/*.test.ts"`）

- 測試檔：**60** 個 `.test.ts`。
- 穩態全量：**533 tests pass／0 fail／0 skipped**（連跑三次皆 0 fail；≥510 基線，只增不減）。
- 範式：node:test + node:assert/strict，import 帶 `.ts` 副檔名，headless stub，不引入 jsdom；純 THREE 不碰 renderer。
- 既有回歸全保留；本切片 C 新增 4 例（bulkhead 色盤 resolver 斷言）。

## 3. chunk 概覽（min／gzip KB，subpath base `/7201map/`）

| chunk | min | gzip | 備註 |
| --- | ---: | ---: | --- |
| three-vendor | 668.63 | 166.90 | 不變（基線守門） |
| SceneEngine | 360.86–360.90 | 105.58–105.59 | 引擎耦合層；模組層純決策續抽後微幅浮動 |
| index | 381.32 | 120.31 | 前端／App 入口 |
| zone-lighting | 0.99 | 0.53 | 既有 three-free chunk；本輪補色盤 resolver |
| material-canvas-builders | 22.37 | 6.43 | DOM-only canvas wrapper |
| react-vendor | 218.22 | 68.14 | 不變 |
| cassettePlayers | 2.19 | 1.01 | 卡帶音訊接線 |
| creature-shape | 0.81 | 0.37 | three-free 剪影守門 |
| portal-animation | 0.33 | 0.19 | three-free 門洞動畫決策 |
| crosshair-labels | 0.32 | 0.21 | three-free 標籤組裝 |
| wake-pose | 0.30 | 0.20 | three-free 醒來姿態數學 |
| portal-apertures | 0.24 | 0.18 | three-free 開口收集 |
| ray-hit-target | 0.26 | 0.19 | three-free 命中 owner／距離守門 |
| seed-rng | 0.13 | 0.13 | three-free 種子 LCG＋維度 clamp |
| rolldown-runtime | 0.77 | 0.44 | 打包器 runtime |
| CSS | 61.35 | 12.03 | 不變 |

雙 base build：root `/` 與 subpath `/7201map/` 皆成功；兩次產出 three-vendor 同為 668.63／166.90 KB。

## 4. 主要模組清單

### 4.1 three-free 純模組（零 THREE／renderer／DOM 建構，可 headless 測試）

- `three/seedRng.ts`：種子 LCG `makeRng`、`clampDimension`。
- `three/creatureShape.ts`：四怪物材質鍵表＋剪影尺寸／頭徑守門。
- `three/zoneLighting.ts`：rake 打光色、環境反射基準、loop 大氣標量與霧色漂移；本輪新增 `resolveBulkheadPalette(tone)`（cone／light／glint hex＋光強）。
- `three/qualityConfig.ts`：畫質剖面、降級／composer／restore 決策、雜物 tier 倍率、細節預算、`resolveBulkheadTone`、`selectDetailTierCount`。
- `three/portalApertures.ts`：開放門洞收集（out 陣列複用）。
- `three/rayHitTarget.ts`：命中 owner 反查、距離閘門。
- `three/portalConsistency.ts`：邊蒐集、懸空／單向／幾何守門、同牆重疊偵測。
- `three/interactionTargets.ts`：距離門檻、優先級、可見性／視角錐過濾、統一解析。
- `three/portalAnimation.ts`：門洞 damping／開合門檻／縫隙能見度決策。
- `three/crosshairLabels.ts`：門／櫃／卡帶／檢視標籤組裝。
- `three/wakePose.ts`：醒來剪接姿態 smoothstep／lerp 與姿態型別。
- `three/resourceOwnership.ts`：共用桶材質／貼圖分類守門、可釋放貼圖收集、分桶。
- `three/instanceDisposal.ts`：InstancedMesh 自有 buffer 釋放（instanceMatrix／instanceColor／morphTexture）。
- `three/lifecycleGuards.ts`：切焦／失焦／可見性切換的播放與輸入守門（切片 A 落地）。
- 元件層純模組：`phaseFlow.ts`（狀態機邊矩陣）、`dialogFocus.ts`、`dockNavigation.ts`、`joystickInput.ts`、`localizedText.ts`、`menuPanels.ts`、`progress.ts`、`saveFormat.ts`、`saveZone.ts`、`touchLayout.ts`、`inspectLabels.ts`；資料層：`auditPrompt.ts`。

### 4.2 引擎耦合層（保留在 SceneEngine chunk，不抽純）

- `three/SceneEngine.ts`：renderer／composer／PMREM／燈光／陰影 RT／控制器接線／換區 dispose。
- `three/firstPersonController.ts`：僅型別 import 資料層，移動／碰撞／視角守門已純化；門洞錨點座標與幾何建構耦合。
- `three/builders/*`：各區域幾何／陳設建構，直接 `import * as THREE`。
- `three/detailDressing.ts`：陳設組裝；色值／tier 決策委派純模組，THREE 建構留在本檔。
- `three/creatures.ts`、`creatureParams.ts`、`menuBackdrop.ts`、`materials.ts`、`archiveCabinets.ts`、`cassettePlayers.ts`、`bgmManager.ts`、`footstepSystem.ts`、`soundEffects.ts`、`minimapModel.ts`、`portalConnector.ts`、`portalAlignment.ts`、`scaleExpander.ts`、`enhancements.ts`。

## 5. 活躍 backlog 分類

### 5.1 實機 profiling（需真機 WebGL／GC／幀數量測，headless 不取代）

- crosshair／hover 冷路徑 `.map` 中間陣列、instanced 雜物 GPU 壓力；迷你圖快照／pose 物件、每幀 motion 輸入純量物件、hover 材質 clone 的 GC 壓力。
- 門軸 clearance、門洞門檻高程與框口吻合度、五條單向邊返場門 flush 對位，需進場景視覺走查。
- InstancedMesh buffer 已在換區 traverse 釋放；實際 GPU 記憶體回落需真實 WebGL（非 SwiftShader／headless）觀察 `renderer.info`／記憶體曲線。
- 舊裝置 WebGL1（無 WebGL2）context 建立、擴充支援與降級鏈路待真舊機或 headless GL 模擬器補測。
- composer／PMREM／陰影 map 實際重建仍與 renderer 耦合；headless 僅覆蓋決策純函式。
- BGM once 監聽器解除（目前 `{ once: true }` 觸發後自拆，未接顯式移除）；每幀輸入物件、迷你圖 pose 生命週期。

### 5.2 設計取捨（文案／外觀／歸類定案，非缺陷）

- 07_eye_zone 迴圈接縫偏短；死亡／真結局外其餘結局短音未補；解謎房專用氣氛音與鼻區 B/C 候選音檔未定案；醒來 TTS 維持純字幕。
- 道具透明度分桶共用材質、studio 自由漫遊邊界；四怪物待機共用呼吸／搖擺頻率（分 kind 相位／分檔屬外觀調校，待手感確認）。
- `prop-lighter-z23` 直立／平躺姿態；muwen 扇耳瓣長、qixun 氣囊垂覆範圍與概念圖細部差距。
- 解謎文案：`DOC-28-MANUSCRIPT` 「觸／口」用字、Z23／Z28 獎勵卷宗自我列舉於 `clueIds`；檢視文案方位含糊（`prop-notebook-z01` 鍋爐間、`creature-luoyu` 儀表）。
- 完整 i18n：MainMenu／Settings／Save／Puzzle／Material／Minimap／ControlDock 仍僅中文；謎題／卷宗中文字段無 EN 欄位。
- 用字取捨：Z32 `霉斑`／`黴斑`、Audit modal 材質開關不對稱、卡帶 toast 措辞寬鬆；BGM 歸類（Z43／Z24／Z35  stealth 床、Z25／Z26／Z40／Z27 exploration 床）。
- 擴展區 A/B/C scale 雜物只按 scale 分檔、未疊 quality tier；小基數密度倍率可再微調。
- `detailDressing` scuffs 平行公式 `14×clutterMultiplier` 尚未統一走 tier resolver。
- 無障礙：dialog 背景控制列 `aria-hidden`、OS reduced-motion 強制壓制 Wake 過場呼吸起伏與手電筒肩腰微晃、SettingsDrawer `aria-labelledby`、準星／行動版按鈕顯式 `aria-label`；尚無 matchMedia `change` 監聽。
- 存檔 UX：覆蓋／刪除尚無兩段式 inline 確認。
- 內白：`enter_zone` 無 any 回退線（未掛 entry 線區域進入靜默屬設計沉默）；卡帶實體機 3D 落點未覆核。

### 5.3 資料層 predicate（存檔 schema 向後相容前提下評估）

- Z29 尚未在資料層鎖定第五週目（現由手稿台詞＋流程場景控制）；`linksToPuzzle` 反向連結不閉合屬劇情註記；`filesCollected` 歸一化只校字串、不對 CLUE_MAP 驗證。
- `normalizeSaveState` 的 `e5BackupCable` 現用 `Boolean()` 真值轉換，字串 `'false'` 類混雜型別會還原為 true；日後可在向後相容前提下改嚴格布林守門。
- 解謎／卷宗 schema 補 EN 欄位屬另一切片。

### 5.4 分包／工程項

- 其餘 three-free 控制器／參數模組（firstPersonController、qualityConfig、footstepSystem、soundEffects、portalAlignment、minimapModel、creatureParams 等）仍併引擎 chunk，屬配置層分包，待實機首屏／載入量測後再獨立。
- registry builder 槽位型別現以 `any[]` rest 放寬，日後補顯式簽名。
- 喚醒剪接姿態眼高／座標表與控制器眼高、引擎 `fpState` 緊耦合，未強拆；`rebuildZoneSpatialCaches` 相依 Object3D 與 matrixWorld，未抽純。
- `materialCardCanvas.ts` 仍保留自有 `makeRng`，日後可改引用共享 `seedRng.ts` 消除重複。
- 跨切片 chunk 位元組 attribution：本專案無 git 倉庫，SceneEngine 增量無法乾淨拆到單一切片；日後有版本快照後重建隔離基線。
- 狀態機目前無「play／結局 → menu」回選單邊；日後加入需在 `phaseFlow` 矩陣補邊並同步純函式測試。
