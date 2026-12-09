# Sprint vdb 0.17 — 計畫 / 契約 / 計時表

基線（2026-12-01 21:33:08 HKT）：tsc 0；247 tests pass；雙 base build 成功（vdb 0.16）。

## 切片
- **A 雜物品質預算**：instanced 雜物/陳設數量接入 detailTier/qualityConfig；低 tier 遞減、高 tier 還原；純函式測試；不遮擋怪物站位與走道門洞。
- **B 解謎資料一致性**：puzzleEngine／puzzleData 前置、線索引用、檢視分流複查；懸空引用／不可達條件／矛盾補測；代碼層小修，設計定案記待辦。
- **C UI 焦點無障礙＋純模組續拆**：dialog focus 純邏輯抽出測試；走查 MainMenu／SettingsDrawer／SaveProgressDrawer／InspectCard；polish 限既有設計鎖。

## 鎖定
- 環境光 0x1a1a22/0.35；主光 0xff3b30；輔光 0x3a6b5f；眼高 1.7m；門 0.95×2.1m。
- 存檔 schema 向後相容；不新增 PuzzleId/CLUE/成就/結局旗標；14 件音訊不動；不 rsync、不 commit/push、不部署。

## 基線 chunk（min/gzip kB，subpath base）
index 377.73/119.10；SceneEngine 357.67/105.07；three-vendor 668.63/166.90；portal-apertures 0.24/0.18；ray-hit-target 0.24/0.19；wake-pose 0.30/0.20；material-canvas-builders 22.37/6.43；cassettePlayers 2.19/1.01；react-vendor 218.22/68.14；CSS 61.11/11.96。

## 計時表（HKT，真實牆鐘）
- 基線起：21:33:08；整合完成：21:53:28。**總牆鐘約 20 min**（三切片並行；非時段工時加總）。
- 切片執行時長（子 Agent 回報 duration，僅供參考）：A 約 9.1 min、B 約 8.1 min、C 約 15.8 min；整合覆核由組織者親自複跑 tsc／測試／雙 build。

## 整合驗收結果（21:53 複跑）
- `npx tsc --noEmit`：0 錯。
- `npx tsx --test "src/**/*.test.ts"`：**275 tests / 275 pass / 0 fail**（基線 247；雜物預算 4、解謎一致性 7、焦點純邏輯 12、時間戳 5；既有回歸全保留）。
- 雙 base build 成功：`VITE_BASE=/7201map/ npx vite build`、`npx vite build`。
- 邊界：16 m4a（14 預載＋2 孤兒）；無 GLTFLoader 引入；staging 鏡像零更動；未 commit/push/部署。

## 最終 chunk（min/gzip kB，subpath base）
- index 378.27/119.28；SceneEngine 358.25/105.07；three-vendor 668.63/166.90（未變大）；portal-apertures 0.24/0.18；ray-hit-target 0.24/0.19；wake-pose 0.30/0.20；material-canvas-builders 22.37/6.43；cassettePlayers 2.19/1.01；react-vendor 218.22/68.14；CSS 61.11/11.96。

## A 切片：雜物品質預算（交付）
- 純函式 `scaleInstancedClutterCount(base, qualityOrTier)`：倍率 tier1 ×0.55、tier2 ×0.80、tier3 ×1.00；base 0／負／非有限 → 0；非法 tier 退化 tier2；結果非負整數。
- 接線：zoneRegistry 傳 qualityPreset 至一般 builder；4 個 builder 檔 22 處 instanced 雜物計數接入；bounds／怪物站位／targets 未動。
- 待辦：scaleExpander A/B/C 擴展區雜物仍只按 scale 分檔，未疊 quality tier；小基數 tier1 密度可再調。

## B 切片：解謎資料一致性（交付）
- 結論：9 謎題前置鏈 DAG，12 線索全數可解析 CLUE_MAP，無懸空／不可達／環形／重複；檢視兩池 id 不交集。
- 代碼小修：`interactWithPuzzleNode` 未知定義守門回 `error`，不存取 `def.nodes`。
- 設計待辦：DOC-28 手稿「觸」與口雕像用字不符；獎勵卷宗自我列舉 clueIds；跨室 lore 重疊（Z23 列 DOC-08-NOTE）。

## C 切片：UI 焦點無障礙與續拆（交付）
- 新模組 `dialogFocus.ts`：`isDialogFocusable`／`filterDialogFocusables`／`resolveDialogTabTarget`／`indexOfFocusable`；hook 委託純函式。
- 新模組 `saveFormat.ts`：`formatSaveTimestamp` 非有限值回 `—`。
- 修復：ControlDock 四顆窄螢幕純圖示按鈕補 aria-label。
- 待辦：背景 aria-hidden 完整 focus-trap；OS reduced-motion 壓制 bob；SettingsDrawer label 關聯；顯式 aria-label；registry `any[]` rest 待顯式簽名取代。
