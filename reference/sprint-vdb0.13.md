# vdb 0.13 怪物檢視鏈／運行期衛生／分包收斂 — 工作包計畫與真實牆鐘計時記錄

- 專案：`/home/user/Doubao/chats/38456889846022658/7201map-v5/`
- 起點版本：vdb 0.12 / 0.12.0（基線 tsc 0、183 測試全綠、兩種 base build 成功）
- 目標版本：vdb 0.13 / 0.13.0
- 計時起點：2026-12-01 15:11 HKT（Asia/Hong_Kong）；收尾 15:49 HKT，總計約 38 分鐘
- 本輪導向：消化技術債——怪物檢視卡獨立分流、PMREM restore 防禦、材質 DOM 助手拆 chunk、metadata 收斂、文件常數一致性、氛圍細節補強、程式衛生與回歸測試。

## 鎖定邊界（不可違反）
- 環境光 0x1a1a22/0.35；主光 0xff3b30；輔光 0x3a6b5f；眼高 1.7m；門 0.95×2.1m。
- 四畸變體耳穆聞/眼龔瞻/鼻祁薰/口駱飫；本體林嶠、鏡體主角、林雙；五週目真結局設定不動；不臆造角色關係／台詞。
- 低模恐怖設施與霓虹/正常版建築完全獨立，不可混用。
- 不增刪 public 音訊檔、不改 14 件預載計數與斷言；孤兒鼻區 B/C 維持未接線未刪；不碰 `.github/workflows`；禁止 `git clean -fdq`。
- 存檔 schema 向後相容；本輪不新增存檔欄位；不新增 PuzzleId／CLUE id／成就／結局旗標；不刪減既有關卡／台詞／線索／成就。
- 不重寫狀態機、不換渲染管線。

## 凍結契約

### A 切片：怪物檢視鏈（資料／引擎／前端）
- 新資料模組 `src/data/creatureInspections.ts`：
  - `CreatureInspectionSpec { id: string; zoneId: ZoneId; title: string; excerpt: string; excerptEn: string; kind: CreatureKind }`
  - `CREATURE_INSPECTIONS` 四筆：`creature-muwen`（Z07 耳穆聞）、`creature-gongzhan`（Z11 眼龔瞻）、`creature-qixun`（Z15 鼻祁薰）、`creature-luoyu`（Z18 口駱飫）；excerpt 為氛圍向 2–3 句，中英語義對齊，不斷言角色關係、不重述鎖定台詞。
  - `INSPECTION_CREATURE_TOTAL = CREATURE_INSPECTIONS.length`；`getCreatureInspection(id): CreatureInspectionSpec | null`。
- 型別：`BuiltZoneResult` 新增選用 `creatureTargets?: InspectablePropTarget[]`（沿用既有 `{ id, zoneId, label, group }` 形狀）。
- 四區 builder（Z07/Z11 `zonesB2B3.ts`；Z15/Z18 `zonesB4B5.ts`）把已建構的 creature group 登錄進 `creatureTargets`。
- SceneEngine：
  - 回呼介面新增 `onInspectCreature?: (target: InspectablePropTarget) => void`。
  - 新增 creature 偵測路徑：raycast `creatureTargets`，距離 ≤2.8m，crosshair `kind: 'creature'`，label `檢視：${label}`；優先序排在 props 之後（最低）。
  - 怪物不走道具金色材質 clone 高亮、不走道具 pulse 動作；僅懸浮標籤＋點擊開卡。
  - 點擊觸發 `onInspectCreature`；切區／dispose 時清除懸浮狀態，不新增長命狀態桶。
- App：
  - 新增 `creatureSpec` state 與 session-only（記憶體）已檢視 creature id 集合；**不寫入** `inspectedPropIds`、不新增存檔欄位。
  - `handleInspectCreature` 解析 `getCreatureInspection` 後開卡；既有 `inspectSpec` 重置點同步清 `creatureSpec`。
- `InspectCard`：泛化為吃通用 `{ title, excerpt, excerptEn }` 形狀；既有道具卡行為與 n/6 計數不變。
- 測試：`creatureInspections.test.ts`（四筆可解析、未知 null、id 唯一、zoneId 對應）；既有檢視鏈測試回歸。

### B 切片：運行期衛生／分包／metadata／文件
- PMREM：`recoverFromContextRestored()` 內防禦性重建環境貼圖（dispose 舊 `envTexture`、重跑 `createLabEnvironmentTexture`、重設 `scene.environment`），整段 try 包裹；失敗退回既有直渲降級路徑，不炸迴圈。
- 材質 DOM 助手拆 chunk：把 `drawMaterialCardCanvas`／`getMaterialCardPreviewUrl` 與其 canvas 輔助（makeRng／createCanvas／addNoise／previewCache）移至新模組 `src/three/materialCardCanvas.ts`（**不 import three**）；`materials.ts` 轉 re-export 維持向後相容；`MaterialDrawer` 動態 import 新模組而非 `../three/materials`。
- metadata：`majorCapabilities` 收斂為 `[]`（對應 `@google/genai` 依賴已移除；無程式讀取此欄位）；不誤刪其他平台欄位。
- 文件一致性：以程式現況 `WAKE_DURATION = 6.0` 為準，修正 `reference/audit-runtime.md` F-22 記錄（不再標記 5.0 不一致）；其餘區數（37 區）與版本紀錄文案對齊。

### C 切片：氛圍補強（與 A 同檔案，併入 A）
- 四隻怪物所在區在既有 detailTier 節制下補 cheap 陳設／光影／薄霧細節（複用 `detailDressing.ts` 既有 helper：牆裂／滴水痕／塵布／紙堆／積水等），貼牆與後角布置，避開走道、門洞、既有設施；低 tier 降件數。
- 怪物能見度／站位／待機節奏微調：不擋路、不加碰撞；動幅度沿用 `creatureParams.ts` 既有硬上限，不開新動畫系統。

## 驗證（v5 目錄，依序複跑穩態）
- `npx tsc --noEmit` → 0 錯誤
- `npx tsx --test "src/**/*.test.ts"` → 基線 183 只增不減
- `VITE_BASE=/7201map/ npx vite build`；root base `npx vite build` 不破
- 版本三處＋README：`src/data/version.ts`、`package.json`、`metadata.json`、`README.md`（vdb 0.13 置於 vdb 0.12 條目之上）

## 計時記錄（真實牆鐘，回填；HKT）
| 包 | 開始 | 結束 | 實際分鐘 | 產出 |
|---|---|---|---|---|
| 基線複查與盤點 | 15:11 | 15:15 | 4 | 基線 tsc 0、183 測試全綠、雙 build 成功；定位檢視鏈／PMREM restore／材質助手 chunk／metadata／WAKE_DURATION 七處位置 |
| A 切片（檢視鏈＋氛圍） | 15:15 | 15:36 | 21 | `creatureInspections.ts`＋test；`creatureTargets` 型別與四區登錄；引擎 creature 偵測／回呼／懸浮生命週期；App session-only 計數接線；InspectCard 泛化；四區 tier 節制陳設；188 測試全綠 |
| B 切片（衛生／分包／文件） | 15:37 | 15:46 | 9 | PMREM restore 防禦重建；`materialCardCanvas.ts` 純 DOM 拆 chunk＋test；metadata `majorCapabilities` 收斂 `[]`；audit F-22 對齊程式值 6.0；192 測試全綠 |
| 整合驗收 | 15:46 | 15:49 | 3 | tsc 0、192/192 全綠、雙 base build 成功；版本三處＋README 升 vdb 0.13；邊界複掃（無 loader、音訊 14、schema 未動） |

## 待辦（實機／外部定案）
- 怪物檢視記錄是否持久化（獨立存檔欄位）本輪不做；目前 session-only 計數。進度面板尚未加怪物觀察列。
- 分包：SceneEngine 靜態 bundle 吸收了前輪延遲的材質貼圖包裝碼；2D 卡繪圖已獨立為 `materialCardCanvas` 延遲 chunk（零 three 引用），後續可評估把材質貼圖 wrapper 再拆分。
- 四隻怪物實機幀數、低 tier 降級觀感、穿牆碰撞走查維持前輪待辦。
- 前輪既有待辦（音訊接縫、TTS、bun.lock、結局短音、鼻區 B/C 定案等）維持不變。

## 本輪已收斂項（對照七項優先消化清單）
1. 怪物檢視卡：獨立 n/4 分流完成，session-only，不綁 `inspectedPropIds`。
2. PMREM 環境貼圖：restore 路徑防禦性重建，try/catch 退回直渲。
3. 材質 DOM 助手：拆入 `materialCardCanvas.ts` 延遲 chunk，`materials.ts` re-export 相容。
4. metadata：`majorCapabilities` 收斂 `[]`。
5. 文件/常數：WAKE_DURATION 以程式 6.0 對齊文件；37 區數核對一致。
6. 氛圍補強：四區 tier 節制 cheap 陳設；怪物站位/能見度未加碰撞。
7. 程式衛生：新行為補 9 個測試（資料/掛載 5、canvas 助手 4），回歸 183 全保留。
