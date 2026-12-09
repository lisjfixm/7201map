# vdb 0.10 補救輪 — 工作包計畫與真實牆鐘計時記錄

- 專案：`/home/user/Doubao/chats/38456889846022658/7201map-v5/`
- 起點版本：vdb 0.9 / 0.9.0（基線 tsc 0、145 測試全綠、兩種 base build 成功）
- 目標版本：vdb 0.10 / 0.10.0
- 計時起點：2026-11-30 17:42 CST（America/Chicago）；收尾 18:03 CST
- 本輪導向：**內容成品優先**——每包必須有可驗收的看得見產出（畫面/互動/文案/資料）；程式衛生與測試只在服務成品時一併做。
- 計時規則：串行為主（平行只用於真正無關聯的切片）；每包記真實牆鐘開始/結束時間與實際分鐘；**禁止用 effort 估算充工時、禁止灌水分鐘數**；提前做完接下一待辦，不空等。最終摘要分開列「真實牆鐘總時長」與「計畫額度」。

## 鎖定邊界（不可違反）
- 環境光 0x1a1a22/0.35；主光 0xff3b30；輔光 0x3a6b5f；眼高 1.7m；門 0.95×2.1m。
- 四畸變體耳穆聞/眼龔瞻/鼻祁薰/口駱飫；本體林嶠、鏡體主角、林雙；五週目真結局設定不動；台詞與角色關係不臆造改寫。
- 低模恐怖設施與霓虹/正常版建築完全獨立，場景/建築/提示詞不可混用。
- 不增刪 public 音訊檔、不改 14 件預載計數與斷言；孤兒鼻區 B/C 維持未接線未刪；不碰 `.github/workflows`；禁止 `git clean -fdq`。
- 保持架構完整：不重寫狀態機、不換渲染管線、存檔 schema 向後相容；不刪減既有關卡／台詞／線索／成就內容。
- 改動留 v5；不 rsync staging、不 commit/push、不部署 gh-pages；線上維持 vdb 0.9，待指示再發布。
- 需實機或外部音訊資產定案的記入待辦，不硬做。

## 凍結跨切片契約（兩切片共用，不得漂移）

### 互動道具 id（六件既有低模小道具）
| id | zone | 懸浮/檢視名稱 | 工廠 | 落點 |
|---|---|---|---|---|
| `prop-watch-z01` | Z01 | 舊懷錶 | `createPocketWatch` | 床頭櫃（zonesB0B1.buildZ01） |
| `prop-notebook-z01` | Z01 | 皮面筆記本 | `createNotebook` | 床頭櫃（zonesB0B1.buildZ01） |
| `prop-keys-z30` | Z30 | 鏽鑰匙串 | `createKeyRing` | 值班枱（zonesModelPack.buildZ30） |
| `prop-flashlight-z30` | Z30 | 舊手電筒 | `createFlashlightProp` | 值班枱（zonesModelPack.buildZ30） |
| `prop-pen-z23` | Z23 | 鋼筆 | `createFountainPen` | 工作台（zonesPuzzle.buildZ23） |
| `prop-lighter-z23` | Z23 | 黃銅打火機 | `createLighter` | 工作台（zonesPuzzle.buildZ23） |

### 型別（`src/three/builders/types.ts`）
```ts
export interface InspectablePropTarget {
  id: string;
  zoneId: ZoneId;
  label: string;
  group: THREE.Group;
}
// BuiltZoneResult 增加選用：inspectableProps?: InspectablePropTarget[];
```

### 引擎回呼（`SceneEngineCallbacks`）
- 新增選用 `onInspectProp?: (target: InspectablePropTarget) => void`。
- 懸浮提示沿用既有 `onHoverBlueprintLabel`；互動優先序：puzzle node → door portal → cabinet → cassette → **inspectable prop**。
- 懸浮視覺回應：可拾取材質 clone 後高光提亮（不寫共用材質）；點擊後短促檢視動作（小幅度抬起/傾斜/燈或鏡片短亮）；切房/dispose 時清除懸浮態與動態參考。

### 資料（`src/data/propInspections.ts`，新檔）
- `PropInspectionSpec { id, zoneId, title, excerpt, excerptEn }`；`PROP_INSPECTIONS` 六筆；`getPropInspection(id): PropInspectionSpec | null`。
- 文案：氛圍向、貼合既有卷宗/獨白語義；**不臆造角色關係、不新增鎖定台詞**；英文 excerpt 對齊中文語義。
- 存檔 schema 新增選用 `inspectedPropIds?: string[]`（normalize 過濾純字串；舊檔缺欄位補預設；向後相容）。

### 檢視卡 UI（App + 元件）
- 點擊道具 → 彈出檢視卡：標題＋依語言顯示摘要；關閉鈕／Esc／切房時關閉；鍵盤可達、`role="dialog"` 語意參考既有抽屜。
- 首次檢視記入 `inspectedPropIds`；進度顯示檢視件數（只計數，不進入既有謎題/卷宗成就鏈）。
- 不做通用背包系統。

## 工作包與計畫額度

| 包 | 工作包 | 計畫分鐘 | 範圍 | 看得見產出/驗收 |
|---|---|---|---|---|
| P1 | 基線複查與計畫定稿 | 15 | tsc／測試／兩種 build 基線；契約與 id 凍結；本檔建立 | 基線全綠；計畫表與契約定稿 |
| P2 | 可檢視陳設系統（3D 執行期） | 70 | types 擴充；六件道具工廠補檢視狀態/動作；Z01/Z23/Z30 註冊；引擎 raycast/懸浮/高光/檢視動畫/回收 | 六件道具靠近有懸浮提示、點擊有視覺回應與短促動作；切房乾淨釋放 |
| P3 | 檢視文案資料＋UI 檢視卡＋存檔欄位 | 60 | propInspections.ts＋resolver＋測試；schema `inspectedPropIds`＋normalize 測試；App 接線、檢視卡元件、Esc/無障礙、計數顯示 | 六段中英檢視文案；遊戲內檢視卡可開/關；進度計數；純函式與 schema 測試 |
| P4 | 場景氣氛與可見細節密度 | 60 | 感官區可見陳設（耳區紙疊/管線、眼區冷光條、鼻區試劑/潮痕、口區濕光/滴水、走廊裂紋/牆皮/灰塵）；detailBudget/畫質節制；既有材質複用 | 分區畫面可見差異與陳設密度提升；不爆預算、不換管線 |
| P5 | 謎題/線索鏈對接（保守） | 30 | 檢視卡文案對接既有 CLUE_DOCUMENTS 語義；先決條件/獎勵冊/結局旗標逐項核對未動；不新增 PuzzleId/expectedSequence | 既有謎題區檢視描述與卷宗對應；鏈狀態零變更 |
| P6 | 整合驗收、版本 vdb 0.10、摘要 | 45 | 跨切片對齊；tsc／測試（≥145）／兩種 build 連跑穩態；三處版本＋README；計時表實際回填；待辦整理 | vdb 0.10；最終全綠；真實牆鐘工時表與留待辦 |

**計畫額度合計：15 + 70 + 60 + 60 + 30 + 45 = 280 分鐘（額度上限，非實際工時）。**

## 實際計時記錄（真實牆鐘；平行窗口不平行相加）

| 包 | 開始 | 結束 | 實際分鐘 | 計畫分鐘 | 看得見產出 | 結論 |
|---|---|---|---|---|---|---|
| P1 | 17:42 | 17:45 | 3 | 15 | 基線 tsc 0、145 測試全綠、兩種 base build 成功；契約與六件道具 id 凍結；本檔建立 | 完成（組織者本人） |
| P2 | 17:46 | 17:57 | 平行窗口內（見註） | 70 | `types.ts` 擴充 `InspectablePropTarget`；六件工廠補檢視句柄／命中代理／圖層 1；Z01/Z23/Z30 註冊 inspectableProps；`SceneEngine` 接入 raycast 拾取（優先序最後）、懸浮 `檢視：label`、clone 材質高光（不汙染共用材質）、點擊 1.2 秒衰減短促動作、切房/dispose 還原高光並釋放 clone | 完成（執行期切片） |
| P3 | 17:46 | 17:53 | 平行窗口內（見註） | 60 | `propInspections.ts` 六件道具中英文案＋resolver（未知 id 回 null）；schema `inspectedPropIds` 選用欄位＋normalize 過濾；`InspectCard` 檢視卡（dialog/雙語/n/6/Esc/切房關閉/焦點回收）；App `onInspectProp` 接線與去重寫檔；存檔面板補「陳設檢視 n/6」一列；新增 5 筆測試 | 完成（資料/UI 切片） |
| P4 | 17:51 | 17:57 | 平行窗口內（見註） | 60 | `detailDressing` 新增 8 個 cheap helper（牆裂 `createWallCrack`、冷屏溢光 `createCoolScreenSpill`、凝結水珠 `createCondensationDroplets`、牆皮剝落 `createPlasterPeel`、灰布團 `createDustCloth`、冷光燈條 `createColdLightStrip`、滴水痕 `createDripStreak`、文件堆 `createPaperStack`），按 archive/surveillance/lab/cold/core/corridor/mirror 分區掛載，detailTier 計數節制、低畫質降件數，不換管線、不長期重算 | 完成（執行期切片） |
| P5 | 17:58 | 18:02 | 4 | 30 | 整合核對：卷宗 13 筆、謎題 9 個計數與基線一致；無新增 PuzzleId／CLUE id；先決條件 `chainPrerequisitesMet`、獎勵冊、結局旗標（`getMainlineEnhancementState` 輸出）未改動；檢視文案語義呼應既有卷宗（如筆記本提及西側鍋爐閥門對應 DOC-01 手記） | 完成（組織者本人核對） |
| P6 | 17:57 | 18:03 | 6 | 45 | tsc 0 錯誤、測試 157/157 連跑兩次穩態、兩種 base build 成功；版本三處 0.10/0.10.0 一致；README 補 vdb 0.10 條目；本檔回填 | 完成（組織者本人整合） |

### 真實牆鐘工時（與計畫額度分開列）
- **Session 真實牆鐘：17:42 → 18:03，共 21 分鐘。**
- 平行切片窗口：17:46 → 17:57，共 11 分鐘牆鐘；P2/P3/P4 在此窗口內平行推進，投入工時**不平行相加**（子回報主動工時：執行期切片約 9 分鐘、資料/UI 切片約 7 分鐘，僅作參考，非牆鐘累加）。
- 串行階段：P1 3 分鐘、P5 4 分鐘、P6 6 分鐘。
- 計畫額度 280 分鐘為上限；本輪實際牆鐘遠低於額度，未灌水、未空等湊時數。

## 最終驗證結果（vdb 0.10 / 0.10.0）

- `npx tsc --noEmit`：**0 錯誤**（本人整合複跑）。
- `npx tsx --test "src/**/*.test.ts"`：**157 tests / 157 pass / 0 fail**（基線 145；新增 12：資料層 5——`propInspections` 4＋normalize 1；執行期 7——`inspectProps.test.ts` 6＋`inspectPropsZones.test.ts` 1；既有測試未刪減）；連跑兩次穩態。
- `VITE_BASE=/7201map/ npx vite build`：成功，前綴 `/7201map/assets/`；root base `npx vite build`：成功，前綴 `/assets/`。
- 分包（VITE_BASE 構建）：index 370.78 kB(gzip 116.17)、react-vendor 218.22 kB(gzip 68.14)、three-vendor 668.63 kB(gzip 166.90)、SceneEngine 316.76 kB(gzip 92.99)、materials 41.44 kB(gzip 11.21) 延遲、cassettePlayers 2.19 kB(gzip 1.01) 延遲、CSS 60.23 kB(gzip 11.78)。對比 vdb 0.9 基線（index 364.60／SceneEngine 309.50），增量來自新增檢視互動與檢視卡資料/UI，three-vendor 與延遲 chunk 無回歸。
- 版本三處同步：`src/data/version.ts`（`vdb 0.10` / `0.10.0`）、`package.json`（`0.10.0`）、`metadata.json`（`vdb 0.10`）；README 補 vdb 0.10 條目（資料/UI 層＋執行期拾取/高光/動作＋分區陳設）。
- 契約對齊：六件道具 id／zone／label 與三層註冊（zonesB0B1 / zonesModelPack / zonesPuzzle）逐項比對一致；`InspectablePropTarget { id, zoneId, label, group }` 欄位名未漂移；存檔新欄位選用、舊檔 normalize 不報錯、非法值過濾。
- 邊界複查：public 音訊 14 件未增刪、預載斷言 14 未變；`.github/workflows` 未動（v5 無此目錄）；未 commit/push/rsync/部署；staging mirror 未觸碰；無新增謎題/卷宗/成就鏈條目。

## 改動檔案清單（v5 工作目錄）

**資料／存檔／UI**
- `src/data/propInspections.ts`（新）、`src/data/propInspections.test.ts`（新）
- `src/data/puzzleEngine.ts`（`inspectedPropIds` 選用欄位＋normalize）、`src/data/puzzleEngine.test.ts`（＋1）
- `src/components/InspectCard.tsx`（新）、`src/components/SaveProgressDrawer.tsx`（進度列）
- `src/App.tsx`（回呼接線、狀態、Esc 優先、切房關卡）
- `src/data/version.ts`、`package.json`、`metadata.json`、`README.md`

**3D 執行期／場景**
- `src/three/builders/types.ts`、`src/three/inspectProps.ts`（新）、`src/three/inspectProps.test.ts`（新）、`src/three/inspectPropsZones.test.ts`（新）
- `src/three/props.ts`、`src/three/SceneEngine.ts`、`src/three/detailDressing.ts`
- `src/three/builders/zonesB0B1.ts`、`src/three/builders/zonesModelPack.ts`、`src/three/builders/zonesPuzzle.ts`

## 留待辦（headless 無法驗證／外部定案，本輪未硬做）

1. **實機／瀏覽器手感**：六件道具在 play 與 studio 模式的實際命中手感、懸浮高光明度、點擊短促動作節奏；切房/dispose 後無殘留高亮與材質泄漏；檢視卡開／關、Esc 優先、焦點回收、雙語切換、切房關閉。
2. **分區陳設實機表現**：冷光燈條／潮痕／牆皮／灰布／文件堆的實際光影密度與低畫質件數、幀數；headless 僅驗證掛載、圖層 1 與型別正確。
3. **既有文案/音訊待補**（前輪記錄，本輪未動）：07_eye_zone 迴圈接縫偏短；除死亡/真結局外其餘結局短音未補；解謎房專用氣氛音落預設探索主題；鼻區 B/C 候選音檔未定案；醒來 TTS 維持純字幕；WAKE_DURATION 程式 6.0 與文件 5.0 差異待設計確認。
4. **孤兒鼻區 B/C 音檔**：`08_nose_zone_B.m4a`、`08_nose_zone_C.m4a` 維持未接線、未刪檔；接線會改 preload 計數（14→16），須同步改 `bgmManager.test.ts`。
5. **前輪技術債（仍未處理，僅列）**：行走穿牆/卡門實機碰撞走查；舊裝置/WebGL1 實機降級幀數；composer restore 後 PMREM 環境貼圖；materials DOM 預覽助手拆分；`bun.lock` 待下次 install 同步；metadata `majorCapabilities` 舊 `SERVER_SIDE_GEMINI_API` 欄位收斂待外部決策。
