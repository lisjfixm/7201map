# Sprint vdb 0.18 — 計畫 / 契約 / 計時表

基線（2026-12-01 22:02:28 HKT）：tsc 0；275 tests pass；雙 base build 成功（vdb 0.17）。

## 盤點備註
- 雜物預算：27 處 `addInstancedZoneClutter`（B0B1 8／B2B3 8／B4B5 6／puzzle 5）經 grep 確認計數已接 `scaleInstancedClutterCount`；Z21／Z25／Z26／Z27／Z29 五個 builder 尚未收 `quality` 參數（無雜物呼叫，僅簽名一致性收尾）。
- 檢視資料：creatureInspections 4 筆（Z07/Z11/Z15/Z18）；propInspections 6 筆（Z01×2／Z30×2／Z23×2），無 prop 測試檔。
- 監聽器 add 436–476、remove 3091–3109，待複掃對稱性。

## 切片
- **A 雜物預算收尾**：補齊未接 quality 的 builder 簽名；對照測試；確認低 tier 不遮怪物站位/門洞。
- **B 檢視資料一致性**：id/分區/文案/計數/kind 分流複查；懸空/重複/錯置；補 prop 檢視測試。
- **C 純模組續拆＋polish／回收複掃**：three-free 抽取、監聽器/dispose/熱路徑複掃；低風險 polish。

## 鎖定
- 環境光 0x1a1a22/0.35；主光 0xff3b30；輔光 0x3a6b5f；眼高 1.7m；門 0.95×2.1m。
- 存檔 schema 向後相容；不新增 PuzzleId/CLUE/成就/結局旗標；14 件音訊不動；不 rsync、不 commit/push、不部署。

## 基線 chunk（min/gzip kB，subpath base）
index 378.27/119.28；SceneEngine 358.25/105.07；three-vendor 668.63/166.90；portal-apertures 0.24/0.18；ray-hit-target 0.24/0.19；wake-pose 0.30/0.20；material-canvas-builders 22.37/6.43；cassettePlayers 2.19/1.01；react-vendor 218.22/68.14；CSS 61.11/11.96。

## 計時表（HKT，真實牆鐘）
- 基線起：22:02:28；整合完成：22:25:00。**總牆鐘約 23 min**（三切片並行；非時段工時加總）。
- 切片執行時長（子 Agent 回報 duration，僅供參考）：A 約 7.8 min、B 約 14.0 min、C 約 18.0 min；整合覆核由組織者親自複跑 tsc／測試／雙 build。

## 整合驗收結果（22:25 複跑）
- `npx tsc --noEmit`：0 錯。
- `npx tsx --test "src/**/*.test.ts"`：**313 tests / 313 pass / 0 fail**（基線 275；搖桿 9、導航 5、燈光對照 6、雙語 4、檢視守門 8、預算建構 6；既有回歸全保留）。
- 雙 base build 成功：`VITE_BASE=/7201map/ npx vite build`、`npx vite build`。
- 邊界：16 m4a（14 預載＋2 孤兒）；無 GLTFLoader 引入；staging 鏡像零更動；未 commit/push/部署。

## 最終 chunk（min/gzip kB，subpath base）
- index 378.92/119.57；SceneEngine 358.24/104.96；three-vendor 668.63/166.90（未變大）；zone-lighting 0.25/0.19；portal-apertures 0.24/0.18；ray-hit-target 0.24/0.19；wake-pose 0.30/0.20；material-canvas-builders 22.37/6.43；cassettePlayers 2.19/1.01；react-vendor 218.22/68.14；CSS 61.11/11.96。

## A 切片：雜物預算收尾（交付）
- 9 處 B4B5／puzzle 雜物呼叫核對全部已接 `scaleInstancedClutterCount`，0 處補接；五個 builder（Z21/Z25/Z26/Z27/Z29）補 `quality` 第二參數。
- 待辦：ModelPack／HorrorPack builder 仍僅 `(mats)` 簽名；`createFloatingDust` 大氣粒子未走 tier 預算。

## B 切片：檢視資料一致性（交付）
- 10 筆 spec（道具 6／怪物 4）對照落點一致：id 不交集無重複、zoneId 合法、kind 對應、文案非空不牽涉具名角色；resolver 未知/空 id 回 null。
- 待辦：兩處文案方位／用詞與建模微差（鍋爐室方位、「儀表」→操作台）待設計定案；ZoneId 型別與 ZONE_MAP 收斂另開切片。

## C 切片：純模組續拆與回收複掃（交付）
- 新模組：`joystickInput.ts`、`dockNavigation.ts`、`zoneLighting.ts`（獨立 chunk）、`localizedText.ts`，皆零 three 引用。
- 真實修復：`disposeBuiltZone` 補燈光陰影 render target 釋放（`shadow.map` dispose 後置 null）；監聽器 add/remove 對稱複掃無懸掛。
- 待辦：喚醒姿態眼高／座標表與控制器緊耦合；spatial caches 相依 three Object3D；PromptAuditModal 文案待資料切片；hover `.map`／`.filter` 中間陣列與 instanced GPU 壓力待實機 profiling。
