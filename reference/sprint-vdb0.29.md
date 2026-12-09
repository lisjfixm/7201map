# Sprint vdb 0.29 — 計畫 / 契約 / 計時表（收尾收斂）

基線（2026-12-02 01:38:21 HKT）：tsc 0；563 tests pass／0 fail（連跑兩次）；雙 base build 成功（vdb 0.28 終局）。
終局（2026-12-02 01:41:30 HKT）：tsc 0；565 tests pass / 0 fail / 0 skipped；雙 base build 成功；vdb 0.29。全量連跑兩次穩態無 flake。

## 全回歸複掃結果（八域）

| 域 | 結論 |
|---|---|
| 狀態機 | 五階段矩陣與 App 五轉移點對齊；無 play／結局→menu 邊（0.28 已文件化） |
| 存檔／設定 | schema 金鑰 save v3／slots v1／settings v1 不變；未知 schemaVersion 退化空 store；設定逐欄守門 |
| 解謎／線索／成就 | 9 PuzzleId、13 線索無懸空／重複；先決圖無環形死鎖；檢視池前綴不交集 |
| 四怪物＋六道具檢視 | id 前綴 `creature-`／`prop-` 不交集；zoneId 合法；雙語文案非空 |
| 音訊 | 16 m4a、14 預載斷言不變；孤兒鼻區 B/C 未接線未刪；bed/sting/tape 清單未動 |
| 資源回收 | 幾何／材質／貼圖／陰影 RT／PMREM／共用桶釋放對稱；InstancedMesh buffer 覆蓋 |
| lifecycle 守門 | hidden 暫停 BGM、blur 清輸入、reduced-motion 監聽成對；純守門模組測試覆蓋 |
| 品質預算 | tier 倍率單調、37 區 × scale × 欄位預算無反向；怪物區站位不阻塞走道 |

監聽器 add／remove 20:20 成對；全 src 無 TODO／FIXME／TBD／佔位；無鬆散相等；無 console 殘留。本輪複掃未發現新確定缺口。

## 低風險修復：存檔字串欄位去重收斂（`puzzleEngine.ts`）

- 抽出共享 `normalizeStringList(raw: unknown): string[]`：非字串過濾＋`Set` 穩定順序去重（首次出現優先）。
- 適用範圍由 `filesCollected` 擴到 `heardMonologues`、`inspectedPropIds`、`inspectedCreatureIds`；未知／退役純字串向前相容保留。
- 退化語義不變：必要欄位（filesCollected／heardMonologues）非陣列回 `[]`；選用檢視欄位非陣列不合成欄位。
- 修正舊檔或手改存檔重複檢視 id 讓道具 n/6 計數膨脹的邊界；App 寫入路徑既有 `includes` 守門不變。
- 補測試 2 例：四類字串欄位去重＋非字串過濾；`heardMonologues` 非陣列退化空陣列。既有 creature 重複 id 斷言改為去重語義。

## 基線 → 終局 chunk（min／gzip KB，subpath base `/7201map/`）
| chunk | 0.28 終局 | 0.29 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 361.73／105.68 | 361.73／105.68（不變） |
| index | 381.62／120.42 | 381.52／120.42 |
| material-canvas-builders | 22.43／6.48 | 22.43／6.48（不變） |
| zone-lighting | 0.99／0.53 | 0.99／0.53（不變） |
| CSS | 61.35／12.03 | 61.35／12.03（不變） |
| react-vendor | 218.22／68.14 | 218.22／68.14（不變） |
| ray-hit-target | 0.26／0.19 | 0.26／0.19（不變） |

root base：SceneEngine 361.72／105.67、index 381.50／120.41、three-vendor 668.63／166.90。index 微降屬打包切片邊界浮動；無 vendor 變動。

## 測試
563 → 565；0 fail／0 skipped；全量連跑兩次皆 565／0 fail。新增 2（存檔字串欄位去重 1、heardMonologues 退化 1）。測試檔 63（無新增檔）。既有回歸全保留。

## 邊界核對
- 16 m4a 完整、14 預載斷言不變；孤兒鼻區 B/C 未接線未刪；存檔 schema v1 向後相容，未新增不相容欄位；未碰 `.github/workflows`、狀態機架構、渲染管線、關卡／台詞／線索／成就。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署 gh-pages；node_modules symlink 未動；線上維持 vdb 0.9。
- 版本三處同步：version.ts vdb 0.29／0.29.0、package.json 0.29.0、metadata.json vdb 0.29。

## 留待辦（收斂分類見 `reference/backlog-classified-vdb0.26.md`，內容已更新至 0.29）
- 代碼待修 6 項：filesCollected 嚴格 CLUE_MAP 驗證（相容政策前置）、三個 lifecycle 守門接線（手勢旗標前置）、legacy 寫前正規化、detailDressing tier 倍率、Z29 第五週目 predicate、跨切片 attribution。
- 實機待驗 8 組、設計待案 10 類，分類同前輪清單，本輪未擴增。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線／八域複掃 | 01:38:21 | 01:39:10 | 約 0.8 min |
| 低風險修補＋補測 | 01:39:10 | 01:40:58 | 約 1.8 min |
| 整合覆核＋驗收＋升版＋文檔 | 01:40:58 | 01:41:30 | 約 0.5 min |
| **總牆鐘** | 01:38:21 | 01:41:30 | **約 3.2 min** |
