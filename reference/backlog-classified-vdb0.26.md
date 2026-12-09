# 收斂後 backlog 清單 — vdb 0.29（更新自 vdb 0.28 分類輪）

日期：2026-12-02 HKT　基線：vdb 0.28（563 tests）；終局：vdb 0.29（565 tests）。
分類口径：
- **已完成**：本輪或前輪已收斂，僅留檔案紀念，不重列待辦。
- **代碼待修**：代碼層可確定處理，屬守門／型別／重複配置／接線；本輪評估後因風險、相容性或前置件未動，留待後續切片。
- **實機待驗**：headless／純函式無法判定，需真機 WebGL、GC／幀數／記憶體曲線、真瀏覽器音訊行為或場景走查。
- **設計待案**：文案／外觀／歸類／素材政策定案，非缺陷；改動需先有設計取捨。

## 1. 已完成（不再列待辦）

- 終態 `dispose()` bloomPass 拆卸遺漏（vdb 0.26 補 `bloomPass?.dispose()` 先於 `composer?.dispose()`，6 條拆卸路徑成對）。
- `stripDataTextureMaps` 九貼圖槽位內聯重複清單 → 複用 `resourceOwnership.MATERIAL_MAP_FIELDS`（vdb 0.26）。
- 狀態機邊矩陣、存檔／設定正規化與壞檔隔離、解謎前置鏈／線索懸空與環檢、檢視池 id／zone／文案守門、37 區 BGM 主題覆蓋、14 預載斷言、監聽器成對、InstancedMesh buffer 釋放：既有測試覆蓋，vdb 0.26 複查無缺口。
- vdb 0.25 已落地：lifecycle hidden 暫停 BGM、未知 schemaVersion 退化守門、純守門模組、色盤 resolver。
- **vdb 0.27 收尾**：`getZoneNarrativeProfile` 顯式 default 與 `typeof` 守門（未知退化 `'dorm'`，37 區回傳不變）；`e5BackupCable` 嚴格布林歸一；`filesCollected` 穩定順序去重（非字串過濾保留、未知 id 相容）；`touchHandedness` 收進 `DEFAULT_TOUCH_HANDEDNESS` 常數；`materialCardCanvas` RNG 去重至共享 `seedRng.makeRng`（唯一 LCG 來源）；`prefers-reduced-motion` matchMedia change 監聽接線，dispose 成對解除。
- **vdb 0.28 收尾**：BGM 預載 once 監聽改具名 handler 並在 settle 路徑顯式對稱 `removeEventListener`（重複呼叫建新元素不疊掛，error 退路照樣 settle）；registry `ZoneBuilder` 槽位 `any[]` 收斂為顯式簽名 `(mats, quality?, reducedMotion?)`，scalePreset 直呼的 Z00/Z03/Z04 移出記錄槽位（`SlotZoneId` 排除），純型別重構。狀態機 play／結局→menu 邊經核對**現流程不存在**（死亡／真結局皆留 play/studio，唯一 reload 為 WebGL 失敗退路）；矩陣與程式對齊、不臆造邊，已在 `phaseFlow.ts` 註解與測試文件化。
- **vdb 0.29 收尾**：八域全回歸複掃無新缺口（監聽器 20:20 成對、schema 金鑰與 14 預載不變）；`normalizeSaveState` 抽出共享 `normalizeStringList`，`heardMonologues`／`inspectedPropIds`／`inspectedCreatureIds` 與 `filesCollected` 統一非字串過濾＋穩定去重，舊檔重複檢視 id 不再膨脹 n/6 計數；未知純字串相容保留，非陣列退化語義不變。

## 2. 代碼待修（code-fixable，未動）

| 項 | 現況 | 前置／風險 |
|---|---|---|
| `filesCollected` 嚴格 CLUE_MAP 驗證 | 已去重＋非字串過濾；仍不對 CLUE_MAP 驗證，未知／退役 id 保留 | 未知 id 向前相容政策需先定案；嚴格過濾可能丟舊檔未知 id |
| 三個 lifecycle 純守門接線 | `shouldClearInputOnBlur`／`autoplayGestureGate`／`shouldResumePlaybackOnVisible` 僅單元測試覆蓋，事件站用真實訊號 | 需先引入 explicit 手勢旗標；屬架構接線 |
| legacy `persistSaveState` 寫前正規化 | 寫入直寫未正規化，靠讀路徑過濾 | 存檔政策定案；改寫前正規化需守住 schema 相容 |
| detailDressing papers／rubble／scuffs 未套 tier 倍率 | 密度平行公式（scuffs `14×clutterMultiplier`）未走 `scaleInstancedClutterCount`／`selectDetailTierCount` | 改動影響場景密度平衡，需對照 tier 預算（偏設計取捨） |
| Z29 第五週目資料層 predicate | 現由手稿台詞＋流程場景控制，引擎無 predicate | 需流程切片協調，屬資料層加守門 |
| 跨切片 chunk 位元組 attribution | 無 git 倉庫，SceneEngine 增量無法乾淨拆到單切片 | 需版本快照後重建隔離基線 |

## 3. 實機待驗（needs-real-machine）

- InstancedMesh／幾何／材質／貼圖在真機 WebGL 的 GC 與 VRAM 回收實際時機、幀數與記憶體曲線（headless 僅覆蓋決策與釋放邏輯）。
- 真瀏覽器 autoplay 手勢解鎖、分頁回到可見時 audio context 恢復；context-restore 後 bloom render target 在真裝置的 VRAM 釋放。
- 夜景場景 bloom 強度／衰減在不同 GPU 的實際表現；舊裝置 WebGL1（無 WebGL2）context 建立、擴充支援與降級鏈路。
- 怪物／道具站位比例、拾取手感、懸浮高光與脈衝動作節奏；解謎節奏與節點視覺可辨識度。
- BGM／sting／卡帶真機播放解鎖、跨區淡入淡出、迴圈接縫與音量平衡；鼻區 B／C 候選音檔試聽。
- 門軸 clearance、門洞門檻高程與框口吻合度、五條單向邊返場門 flush 對位，需進場景視覺走查。
- 冷路徑 `.map`（迷你圖快照、hover 材質 clone）、每幀 motion 輸入純量物件、迷你圖 pose 生命週期的 GC 壓力待手機實機量測。
- composer／PMREM／陰影 map 實際重建仍與 renderer 耦合；headless 僅覆蓋決策純函式。

## 4. 設計待案（design-decision）

- 完整 i18n：MainMenu／Settings／Save／Puzzle／Material／Minimap／ControlDock 與部分 UI chrome（存檔進度面板標題、結局旗標）無 EN 欄位；謎題／卷宗中文字段 EN 補充屬另一切片。
- 結局短音素材：死亡／真結局外其餘結局短音未補；解謎房專用氣氛音未定案；醒來 TTS 維持純字幕。
- 孤兒 `08_nose_zone_B.m4a`／`08_nose_zone_C.m4a` 保留未接線未刪，候選取捨待案。
- Z25／Z26 同掛 E3 標註（引擎 E3 旗標由 Z26 解開，Z25 為前置支援）；三筆非節點線索（DOC-23／DOC-28／DOC-30）鏈路設計。
- 怪物待機共用呼吸／搖擺頻率（分 kind 相位／分檔屬外觀調校，待手感確認）；道具透明度分桶、studio 自由漫遊邊界；lighter 姿態、muwen／qixun 剪影細部與概念圖差距。
- 解謎／檢視文案取捨：DOC-28-MANUSCRIPT 「觸／口」用字、Z23／Z28 獎勵卷宗自我列舉、檢視文案方位含糊、`霉斑`／`黴斑` 用字、Audit modal 材質開關不對稱、卡帶 toast 措辞寬鬆、BGM 歸類邊界。
- 擴展區 A/B/C scale 雜物只按 scale 分檔、未疊 quality tier；小基數密度倍率可再微調。
- 存檔 UX：覆蓋／刪除尚無兩段式 inline 確認。
- 內白：`enter_zone` 無 any 回退線（未掛 entry 線區域進入靜默屬設計沉默）；卡帶實體機 3D 場景落點未覆核。
- 其餘 three-free 控制器／參數模組（firstPersonController、qualityConfig、footstepSystem、soundEffects、portalAlignment、minimapModel、creatureParams 等）獨立分包，待實機首屏／載入量測後再切。

## 5. 邊界狀態（本輪核對）

- 16 m4a 完整、14 預載斷言不變；無 GLTFLoader／GLB；四怪物落點／朝向未動；存檔 schema 向後相容；未碰 `.github/workflows`。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署 gh-pages；線上維持 vdb 0.9。
