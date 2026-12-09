# Sprint vdb 0.20 — 計畫 / 契約 / 計時表

基線（2026-12-01 22:50:25 HKT）：tsc 0；361 tests pass；雙 base build 成功（vdb 0.19）。
終局（2026-12-01 23:07:57 HKT）：tsc 0；393 tests pass / 0 fail；雙 base build 成功；vdb 0.20。

## 切片實作結果

### A BGM 對照審查（s_000XckINsd7）
- 37 註冊 zoneId 全覆蓋；themeForZone／resolveBedKey 回傳 key 皆有曲目；sting／tape 檔名非空唯一。
- 預載維持 14 件（10 bed＋2 sting＋2 tape）；孤兒鼻區 B/C 未接線未刪；未增刪音訊檔。
- 設計取捨記待辦：Z43／Z24／Z35 stealth；Z25／Z26／Z40／Z27 exploration。
- 測試 +7（bgmManager.test.ts 13→20）。

### B 設定接線＋存檔槽 UX（s_000XckIaOPg）
- `updateSettings` 先 normalizeSettings 再 setState／persist／applyEngine；持久值／生效值／UI state 對齊。
- 存檔槽 readStore：同 id 後者覆蓋、slotId 升冪排序；壞檔逐 entry 校驗不污染好槽；zoneId 註冊表守門、loopLevel 1..5、雙檢視欄分流；legacy 冪等遷入。
- 逐欄核對 quality／bgmVolume／sfxVolume／headBob／filmFilter／subtitles／靈敏度／handedness 無錯接。
- 測試 +14（settings +3、saveSlots +11）。

### C 視覺一致性＋續拆 polish（s_000XckIneA2）
- gongzhan 眼柄上揚、身寬 0.72→0.65、高 1.68→1.80；qixun 氣囊放大上提；flashlight／pen／keys 歸位貼地；muwen／luoyu 不硬改。
- 落點座標／朝向／creatureTargets／待機擺幅上限未動；未引入 GLTF／模型檔；未新增材質色。
- 新模組：`seedRng.ts`（makeRng／clampDimension）、`creatureShape.ts`（材質鍵表＋剪影／頭徑守門）；`creatureParams.ts` 補 resolveReducedMotionFlag。
- 測試 +13（seedRng 4、creatureShape 5、propBuilders 2、creatures 1、creatureParams 1）。

## 基線 → 終局 chunk（min／gzip kB，subpath base）
| chunk | 基線 | 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 358.80／105.19 | 358.85／105.19 |
| index | 380.14／119.91 | 380.22／119.97 |
| seed-rng | — | 0.13／0.13（新） |
| creature-shape | — | 0.81／0.37（新） |

## 測試
361 → 393（+32：A 7、B 14、C 13）；0 fail／0 skipped。

## 邊界核對
- 16 m4a 完整；14 預載斷言未動；無 GLTFLoader；puzzleEngine／monologue／prop·creatureInspections mtime 早於基線；settings.ts 未改 schema。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署；node_modules symlink 未動。
- 版本三處同步：version.ts vdb 0.20／0.20.0、package.json 0.20.0、metadata.json vdb 0.20。

## 留待辦（已寫入 README）
- 存檔覆蓋／刪除待兩段式 inline 確認；OS reduced-motion 未強制壓制 bob（既有 a11y）。
- BGM 分區歸類設計取捨可再分檔；lighter 直立姿態、muwen 扇耳瓣長、qixun 氣囊飽滿度待實機光影覆核。
- materialCardCanvas 自有 makeRng 日後可複用共享 seedRng；其餘 three-free 控制器／參數模組待首屏 profiling 再拆。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線/盤點 | 22:50:25 | 22:51:12 | 約 1 min |
| A／B／C 平行實作 | 22:51 | 23:04 | 約 13 min（平行） |
| 整合覆核＋驗收 | 23:04 | 23:07:57 | 約 4 min |
| **總牆鐘** | 22:50:25 | 23:07:57 | **約 17.5 min** |
