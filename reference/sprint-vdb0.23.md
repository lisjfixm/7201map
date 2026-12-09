# Sprint vdb 0.23 — 計畫 / 契約 / 計時表

基線（2026-12-01 23:58:27 HKT）：tsc 0；468 tests pass；雙 base build 成功（vdb 0.22）。
終局（2026-12-02 00:10:22 HKT）：tsc 0；492 tests pass / 0 fail / 0 skipped；雙 base build 成功；vdb 0.23。

## 切片實作結果

### A 大氣標量續抽離（s_000XpX6cEfk）
- `zoneLighting.ts` 新增 `resolveLoopFogTintDrift(loopLevel)`：回傳 `{ tintHex: number|null, tintLerp: number }`；loop 1/2 不漂移，3/4 → 0x0b121c × 0.16*(level-2)，5 → 0x1c1710 × 0.24；非數字/NaN/非有限/越界守門不爆。
- `SceneEngine.applyLoopAtmosphere` 改複用助手，引擎只建構 Color/FogExp2 與賦值；色值係數逐字保留。
- 測試 +4（zoneLighting.test.ts）。

### B 內白／檢視卡審查（s_000XpX6cvdg）
- 內白：20 條線 id 唯一、trigger 9 值聯集、zone 合法、cn/en 非空無佔位、durationSec 有限正數、once 布林；10 處派發呼叫點 zone 與資料一致；resolver 同 zone 優先於 any、unknown 回 null。
- 檢視卡：4 怪物＋6 道具欄位齊全、無空字串/佔位、zoneId 合法、kind 聯集與 id 後綴對應、總數常數 n/4、n/6 對應；resolver 空字串/未知/跨池回 null。
- 資料 `.ts` 未改，僅補測試：monologue +8、creatureInspections +4、propInspections +2。

### C 分層驗證與續拆（s_000XpX6cQro）
- 倍率 0.55/0.80/1.00 單調；base 0/負/非有限回 0；非法 tier 退預設 2；preset 正確映射 detailTier。
- 37 區 × 4 scale × 17 欄位預算三級無反向（上限掐平持平除外）；怪物區 Z07/Z11/Z15/Z18 與門洞走廊未被翻倒家具/推車阻塞；66 處 builder 呼叫全走 resolver。
- 續拆 `qualityConfig.ts` 泛型 `selectDetailTierCount(tier, t1, t2, t3)`；`detailDressing` 內聯三元閉包改委派。
- 回收複掃：監聽器 13:13 成對、資源釋放對稱、三處 bloomPass dispose 仍在，無新低懸果。
- 測試 +6（qualityConfig.test.ts）；報告 `reference/audit-quality-tier-slice-c.md`。

## 基線 → 終局 chunk（min／gzip kB，subpath base）
| chunk | 基線 | 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 360.71／105.71 | 360.66／105.70 |
| index | 380.73／120.17 | 380.87／120.23 |
| zone-lighting | 0.41／0.28 | 0.69／0.41 |
| ray-hit-target | 0.26／0.19 | 0.26／0.19（不變） |
| CSS | 61.35／12.03 | 61.35／12.03（不變） |

## 測試
468 → 492（+24：A 4、B 18、C 6）；0 fail／0 skipped。全量連跑兩次穩態，無 flake。

## 邊界核對
- 16 m4a 完整；14 預載斷言未動；無 GLTFLoader；四怪物落點/朝向未動；settings/bgmManager/monologue mtime 早於基線；存檔 schema 向後相容。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署；node_modules symlink 未動。
- 版本三處同步：version.ts vdb 0.23／0.23.0、package.json 0.23.0、metadata.json vdb 0.23。

## 留待辦（已寫入 README）
- `enter_zone` 無 any 回退線，未掛線區域靜默屬設計；卡帶實體機 3D 落點未覆核。
- `detailDressing` scuffs 平行公式待評估統一走 resolver；zoneLighting 測試並行 flake 待觀察。
- 既有 backlog 延續：click 陣列 GC、每幀輸入物件、迷你圖 pose、怪物 rig dispose 接線、BGM once 解除、跨切片位元組 attribution、three-free 模組獨立分包待實機量測。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線/盤點 | 23:58:27 | 23:59:14 | 約 0.8 min |
| A／B／C 平行實作 | 23:59 | 00:08 | 約 9 min（平行） |
| 整合覆核＋驗收 | 00:08 | 00:10:22 | 約 2.2 min |
| **總牆鐘** | 23:58:27 | 00:10:22 | **約 11.9 min** |
