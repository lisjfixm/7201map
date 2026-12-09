# 音訊管理器 × 遊戲資料層 審計報告

- 專案：React 19 + Vite + Three.js 低模恐怖第一人稱《第7201面・迴廊實驗室》
- 審計範圍：`src/three/bgmManager.ts`、`src/three/cassettePlayers.ts`、`src/data/` 全部資料檔與對應 `.test.ts`，以及 `public/assets/audio/` 資產清單比對
- 審計方式：唯讀靜態排查，**未修改任何原始碼、未執行 build / test**
- 背景鎖定：存檔 schema（`LabSaveState`）不可動結構；台詞／謎題步驟／線索 ID 不可改寫；preload 清單基線 14 件、`bgmManager.test.ts` 斷言 14，不可隨意增刪音訊計數

---

## 1. 總覽

| 嚴重度 | 數量 | 說明 |
|---|---:|---|
| P0 阻塞 | 0 | 無啟動崩潰、無斷鏈導致的死關卡 |
| P1 明確 bug | 1 | BGM 淡入淡出殘留計時器，快速切換時可能把正在播放的床曲暫停歸零 |
| P2 體驗 | 4 | 孤兒音訊資產、英文卷宗文案缺漏、卡帶 ended 回調未清、淡入淡出計時器累積 |
| P3 打磨 | 10 | 存檔容錯、詮釋資料文案、跨尺寸規格不一致、註解過時、取得路徑鬆綁等 |
| **合計** | **15** | |

### 分類清單表格

| 編號 | 嚴重度 | 分類 | 檔案:行號 | 問題摘要 | 授權 |
|---|---|---|---|---|---|
| A1 | P1 | 音訊狀態機 | `src/three/bgmManager.ts:202-208` | 快速往返切換床曲時，舊元素的延遲 `pause()/currentTime=0` 計時器會把新當前床曲誤停 | 授權內可修 |
| B1 | P2 | 音訊資產 | `src/three/bgmManager.ts:46,60`；`public/assets/audio/bgm/08_nose_zone_B.m4a`、`08_nose_zone_C.m4a` | 磁帶 B/C 兩個檔案在磁碟與 dist 中存在，但程式完全未引用、未納 preload | 決策項（接線或移除，動計數須同步測試） |
| B2 | P2 | 本地化 | `src/data/puzzleData.ts:67-186`；`src/components/PuzzleHudDrawer.tsx:44` | 13 份卷宗僅 `DOC-30-TAPE` 有 `excerptEn`，其餘 12 份 EN 界面退回中文摘要 | 授權內可補文案（不可改寫中文台義） |
| B3 | P2 | 卡帶 | `src/three/cassettePlayers.ts:20,35-41,54-67` | `endedHandlers` 對應表在停止／離開區域時未清除，殘留舊卡帶閉包 | 授權內可修 |
| B4 | P2 | 音訊狀態機 | `src/three/bgmManager.ts:144,180-190,204-207` | `fadeTimers` 只在 `stopAllBgm()` 清空，長遊戲階段累積；殘留 timer 可覆寫元素音量 | 授權內可修 |
| C1 | P3 | 存檔穩健性 | `src/data/puzzleEngine.ts:82-89` | `puzzleStepProgress` 屬下值未驗證為陣列；`puzzlesSolved` 條目未驗證合法性，損毀存檔可能在展開時拋錯 | 授權內可加容錯（不動 schema 結構） |
| C2 | P3 | 存檔穩健性 | `src/data/puzzleEngine.ts:57,75-94` | 無 schema 版本遷移路徑；`STORAGE_KEY='lab7201_save_v3'`，未來欄位變更只會預設補空 | 僅記錄（schema 結構鎖定） |
| C3 | P3 | 資料語義 | `src/data/puzzleEngine.ts:107-116` | 找不到線索時回傳 `outcome:'already_solved'`，語義應為 `'error'` | 授權內可修 |
| C4 | P3 | 詮釋資料 | `metadata.json`（description 段） | 描述寫「完整 33 區（Z00 平面圖與 Z01–Z32）」，實際 `ZONES` 共 **37** 區（另含 Z35/Z38/Z40/Z43） | 授權內可改文案 |
| C5 | P3 | 資料一致性 | `src/data/horrorRoomSpecs.ts:82-83` ↔ `src/data/scaleExpansionData.ts:358` | Z32 寬深互為顛倒：規格檔 3.5×6.0，基底幾何 6.0×3.5 | 授權內可對齊（不改關卡設計） |
| C6 | P3 | 註解 | `src/data/scaleExpansionData.ts:168` | 註解寫「Z00–Z21」，實際 `ZONE_PROMPTS_EN` 覆蓋到 Z43 | 授權內可改註解 |
| C7 | P3 | 數值耦合 | `src/data/scaleExpansionData.ts:677` ↔ `737-741` | Z00 道具倍率 B 1.8 / C 3.8，一般區用 1.82 / 3.75，口徑不一 | 授權內可對齊 |
| C8 | P3 | 取得路徑 | `src/components/PuzzleHudDrawer.tsx:425-438` | 卷宗分頁「快速登錄」可繞過實體拾取／卡帶路徑，直接取得獎勵專屬／錄音帶卷宗 | 僅記錄（屬玩法鬆緊度） |
| C9 | P3 | 音訊暖機 | `src/three/bgmManager.ts:85-117,146-157` | preload 用丟棄型 `Audio`，與播放用 singleton 非同物件，暖機依賴 HTTP 快取 | 僅記錄（設計取捨） |
| C10 | P3 | 資料文案 | `src/data/puzzleData.ts:105-110` | `DOC-30-TAPE` `zoneId='Z30'` 正確，但 `locationHint` 寫「B3 監控中心值班枱上」，實際錄音機在 Z30 保安值班崗（B0） | 授權內可改提示文字 |

---

## 2. 音訊清單比對表

### 2.1 磁碟實際檔案（`public/assets/audio/`，共 16 個）

| # | 檔案 | 所屬 | 程式是否引用 | 對應程式常數 |
|---:|---|---|---|---|
| 1 | `bgm/01_title.m4a` | 床曲 | ✅ | `THEME_FILE.title` |
| 2 | `bgm/02_exploration.m4a` | 床曲 | ✅ | `THEME_FILE.exploration` |
| 3 | `bgm/03_stealth.m4a` | 床曲/狀態 | ✅ | `THEME_FILE.stealth` |
| 4 | `bgm/04_suspicion.m4a` | 床曲/狀態 | ✅ | `THEME_FILE.suspicion` |
| 5 | `bgm/05_chase.m4a` | 床曲/狀態 | ✅ | `THEME_FILE.chase` |
| 6 | `bgm/06_ear_zone.m4a` | 床曲 | ✅ | `THEME_FILE.ear` |
| 7 | `bgm/07_eye_zone.m4a` | 床曲 | ✅ | `THEME_FILE.eye` |
| 8 | `bgm/08_nose_zone_A.m4a` | 床曲 | ✅ | `THEME_FILE.nose` |
| 9 | `bgm/08_nose_zone_B.m4a` | 床曲 | ❌ 孤兒 | — |
| 10 | `bgm/08_nose_zone_C.m4a` | 床曲 | ❌ 孤兒 | — |
| 11 | `bgm/09_mouth_zone.m4a` | 床曲 | ✅ | `THEME_FILE.mouth` |
| 12 | `bgm/11_Z30_security_post.m4a` | 床曲 | ✅ | `THEME_FILE.security` |
| 13 | `bgm/14_death_sting.m4a` | 一次音效 | ✅ | `STING_FILE.death` |
| 14 | `bgm/19_true_ending.m4a` | 一次音效 | ✅ | `STING_FILE.trueEnding` |
| 15 | `tape_01_copy.m4a` | 卡帶（中） | ✅ | `TAPE_FILES[0]`；`zonesModelPack.ts:89` |
| 16 | `tape_01_en_project_mirror.m4a` | 卡帶（英） | ✅ | `TAPE_FILES[1]`；`zonesModelPack.ts:90` |

### 2.2 Preload 清單計數核對

- `allAudioUrls()`（`bgmManager.ts:63-68`）：主題床曲 **10** + 一次音效 **2** + 卡帶 **2** = **14**
- `getAudioAssetCount()` 回傳 14；`bgmManager.test.ts:7` 斷言 14 → **基線一致**
- 磁碟 bgm 目錄 14 檔中，B/C 兩個鼻區變體未進 manifest；目前 manifest 的 14 是「12 個 bgm 檔 + 2 個卡帶」，不是「14 個 bgm 檔」。若日後把 B/C 接線進輪播，manifest 會變 16，**必須同步更新 `bgmManager.test.ts` 斷言**（屬本輪授權邊界，見第 5 節）。

### 2.3 音訊區域對應（`themeForZone`，`bgmManager.ts:119-136`）

| 主題 | 區域集合 | 核對 |
|---|---|---|
| title | `Z00` | ✅ 與平面圖區一致 |
| ear | `Z07,Z08,Z09,Z10` | ✅ 對應 B2 耳關卡 |
| eye | `Z11,Z12,Z13,Z14` | ✅ 對應 B3 眼關卡 |
| nose | `Z15,Z16,Z17` | ✅ 對應 B4 鼻關卡（僅用 A 變體） |
| mouth | `Z18,Z19,Z20` | ✅ 對應 B5 口關卡 |
| security | `Z30,Z38` | ✅ 保安崗／機房 |
| stealth | `Z23,Z24,Z35,Z43` | ✅ 潛行區 |
| exploration | 其餘 | ✅ 預設氛圍 |

狀態覆蓋順序（App 端 `App.tsx:285-290`）：`chase > stealth > suspicion > exploration`，與背景鎖定一致；`targetBedKey()`（`bgmManager.ts:172-178`）在非 exploration 時回傳狀態鍵，床曲回退主題鍵，邏輯正確。

---

## 3. 逐條詳情

### A1 ｜ P1 ｜ BGM 跨曲淡入淡出殘留計時器，可把當前床曲誤停

- **分類**：音訊狀態機
- **位置**：`src/three/bgmManager.ts:192-217`（`crossfadeToBed`），計時器型別 `:144`
- **證據**：

```ts
if (oldEl && oldEl !== newEl) {
  fadeTo(oldEl, 0, FADE_SECONDS);
  setTimeout(() => {
    oldEl.pause();
    oldEl.currentTime = 0;
  }, FADE_SECONDS * 1000);
}
```

- **問題**：`setTimeout` 閉包只捕獲 `oldEl`，不記錄它當時是哪個主題鍵。若在 0.8 秒淡入淡出窗口內快速往返切換（例如潛行／追逐狀態反覆切換，或連進相鄰區域），舊元素稍後又成為新當前床曲；殘留的暫停計時器觸發時，會把這條正在播放的床曲 `pause()` 並把 `currentTime` 歸零，且後續淡入音量 timer 仍在跑，結果是**床曲靜音、畫面有聲音狀態但無 BGM**。
- **觸發條件**：兩次切換間隔 < `FADE_SECONDS`（0.8s），且方向往返。
- **建議修法（授權內）**：
  1. 暫停計時器帶上主題鍵，回呼時先比對 `bedElements.get(currentBedKey) === oldEl`，若已不是當前床曲就不暫停；或
  2. 元素重新成為目標時，清掉它身上尚未觸發的淡出／暫停 timer；
  3. 把每條 bed 的 timer 記到該元素的關聯清單，切出時一併撤銷。
- **分類**：音訊狀態機 / 資源生命週期

### B1 ｜ P2 ｜ 鼻區 B/C 音訊為孤兒資產

- **分類**：音訊資產
- **位置**：`bgmManager.ts:46`；磁碟 `public/assets/audio/bgm/08_nose_zone_B.m4a`、`08_nose_zone_C.m4a`（`dist` 已一併拷貝）
- **證據**：全 `src/` 僅引用 `08_nose_zone_A.m4a`；B/C 沒有任何字串參照、未進 `TAPE_FILES` / `THEME_FILE` / `STING_FILE`。
- **問題**：兩個檔案佔用打包產物與磁碟空間；若原意是鼻區三子區輪播 A/B/C，則功能未接上；若為棄用素材，應移除。
- **建議修法（需決策）**：
  - 若要接輪播：在 `themeForZone` 或床曲選擇處按 Z15/Z16/Z17 分配 A/B/C，並把 B/C 納入 `allAudioUrls()`；**此舉會讓 preload 計數變 16，必須同步改 `bgmManager.test.ts:7` 斷言**。
  - 若不使用：從 `public/` 刪除（與 `dist` 重新 build 後自然清除）。
- **分類**：音訊資產／打包體積

### B2 ｜ P2 ｜ 12 份卷宗缺英文摘要，EN 界面退回中文

- **分類**：本地化
- **位置**：`src/data/puzzleData.ts:67-186`；退回邏輯 `src/components/PuzzleHudDrawer.tsx:43-44`
- **證據**：

```ts
const excerptFor = (doc) =>
  saveState.gameLang === 'en' ? (doc.excerptEn ?? doc.excerpt) : doc.excerpt;
```

- **問題**：13 份卷宗中僅 `DOC-30-TAPE`（`:111-112`）有 `excerptEn`；其餘 12 份在 EN 界面顯示中文摘要。兜底本身安全（不會空白），但英文玩家看到混雜中文。
- **建議修法（授權內補文案）**：為其餘 12 份補 `excerptEn`；**不可改寫中文 `excerpt` 原意與線索編號**。
- **分類**：本地化／文案完整度

### B3 ｜ P2 ｜ 卡帶 ended 回調對應表未清除

- **分類**：卡帶
- **位置**：`src/three/cassettePlayers.ts:20,35-41,54-67`
- **證據**：

```ts
const endedHandlers = new Map<string, () => void>();
// ...
el.addEventListener('ended', () => { endedHandlers.get(url)?.(); });
// stopCassetteUrl / stopAllCassettes 只 pause、歸零，不 delete endedHandlers
```

- **問題**：停止卡帶或離開區域時，對應表條目與閉包（引用舊 `CassetteTapeTarget`）殘留。目前同 URL 重播時會覆蓋回調，故無立即錯誤；但長階段運行下閉包無法回收，且若未來出現同 URL 不同目標，會誤觸發舊回調。
- **建議修法（授權內）**：`stopCassetteUrl(url)` 一併 `endedHandlers.delete(url)`；`stopAllCassettes()` 清空整個 Map。
- **分類**：卡帶／資源生命週期

### B4 ｜ P2 ｜ BGM 淡入淡出 timer 累積、殘留可覆寫音量

- **分類**：音訊狀態機
- **位置**：`bgmManager.ts:144,180-190,204-207`
- **證據**：`fadeTimers` 只在 `stopAllBgm()`（`:251`）`clearTimeout`；一般跨區／狀態切換不清。每次 `fadeTo` 按 0.08s 步長推一組 timer。
- **問題**：長遊戲階段 timer 陣列持續增長；舊淡出 timer 可能在元素已重新淡入後才執行，把音量往下壓。與 A1 同源但層級較輕。
- **建議修法（授權內）**：切換床曲前撤銷舊元素尚未觸發的 fade timer；或 timer 回呼內檢查元素當前目標音量再決定是否寫入。
- **分類**：音訊狀態機

### C1 ｜ P3 ｜ 存檔讀取深層容錯不足

- **分類**：存檔穩健性
- **位置**：`src/data/puzzleEngine.ts:75-94`
- **證據**：

```ts
puzzleStepProgress: parsed.puzzleStepProgress && typeof parsed.puzzleStepProgress === 'object'
  ? parsed.puzzleStepProgress
  : {},
```

- **問題**：只驗證頂層是物件，未逐欄位檢查值是否為陣列；`puzzlesSolved` 條目也未對 `PuzzleId` 校驗。若存檔被改壞（例如某謎題進度存成物件），`interactWithPuzzleNode` 內 `currentSteps.length` / 展開 `[...currentSteps]` 可能拋錯。
- **建議修法（授權內，不動 schema 結構）**：讀取時對每個 `puzzleStepProgress` 值過濾為陣列；對 `puzzlesSolved` 條目比對 `PUZZLE_DEFINITIONS` 鍵集合。
- **分類**：存檔穩健性

### C2 ｜ P3 ｜ 無 schema 版本遷移路徑

- **分類**：存檔穩健性
- **位置**：`src/data/puzzleEngine.ts:57,75-94`
- **問題**：`STORAGE_KEY='lab7201_save_v3'`；載入時缺欄位預設補空，但沒有版本號欄位或遷移函式。未來若 `LabSaveState` 增欄，舊存檔會靜默缺欄。
- **建議**：列入技術債；**schema 結構本身在本輪鎖定，不可動**。
- **分類**：存檔穩健性／相容性

### C3 ｜ P3 ｜ 未知線索的 outcome 列舉誤標

- **分類**：資料語義
- **位置**：`src/data/puzzleEngine.ts:107-116`
- **證據**：`CLUE_MAP[clueId]` 查無時回傳 `outcome:'already_solved'`，訊息「找不到對應線索檔案。」
- **問題**：`already_solved` 語義是「已完成」，查無檔案應為 `'error'`。
- **建議修法（授權內）**：改 `outcome:'error'`（訊息可保留）。
- **分類**：狀態機語義

### C4 ｜ P3 ｜ metadata 區數描述與實際不符

- **分類**：詮釋資料
- **位置**：`metadata.json`（`description`）
- **問題**：描述「完整 33 區（Z00 平面圖與 Z01–Z32）」；實際 `ZONES` 共 **37** 區，另含 Z35、Z38、Z40、Z43（腳本比對：區塊數 37，prompt／geometry 鍵無缺漏無多餘）。
- **建議修法（授權內改文案）**：更新描述為實際區數與清單。
- **分類**：詮釋資料／文案

### C5 ｜ P3 ｜ Z32 寬深跨規格顛倒

- **分類**：資料一致性
- **位置**：`horrorRoomSpecs.ts:82-83`（width 3.5, depth 6.0）↔ `scaleExpansionData.ts:358`（width 6.0, depth 3.5）；`ZONE_PROMPTS_EN` Z32 寫 `6.0 x 3.5`
- **問題**：兩份規格對 Z32 的寬／深互為鏡像；建模與縮放計算可能取用不一致的朝向。
- **建議修法（授權內對齊尺寸口徑，不更動關卡格局）**：確定實際朝向後統一兩處與英文 prompt。
- **分類**：資料一致性／尺寸規格

### C6 ｜ P3 ｜ ZONE_PROMPTS_EN 標頭註解過時

- **分類**：註解
- **位置**：`scaleExpansionData.ts:168`
- **問題**：註解「Complete English Zone Prompts Z00–Z21」，實際記錄覆蓋 Z00–Z32、Z35、Z38、Z40、Z43。
- **建議修法**：改註解為實際範圍。
- **分類**：程式碼可維護性

### C7 ｜ P3 ｜ Z00 道具倍率與一般區口徑不一

- **分類**：數值耦合
- **位置**：`scaleExpansionData.ts:677`（Z00：B ×1.8、C ×3.8）↔ `737-741`（一般區：B ×1.82、C ×3.75）
- **問題**：同為 B/C 擴版，道具倍率係數兩套口徑；雖 Z00 為藍圖、影響低，但易造成誤讀。
- **建議修法（授權內）**：統一係數或在註解說明 Z00 取捨理由。
- **分類**：數值平衡

### C8 ｜ P3 ｜ 卷宗分頁可繞過預定取得路徑

- **分類**：取得路徑
- **位置**：`src/components/PuzzleHudDrawer.tsx:425-438`
- **問題**：「快速登錄」按鈕對所有卷宗生效，包含獎勵解鎖專屬（`DOC-23-DOSSIER`、`DOC-28-MANUSCRIPT`）與卡帶專屬（`DOC-30-TAPE`）；玩家可不经實體拾取或播放卡帶直接入冊。
- **建議**：屬玩法鬆緊度，**僅記錄**；若要收緊，可對這三類隱藏手動登錄入口。
- **分類**：玩法邊界／UI

### C9 ｜ P3 ｜ preload 暖機物件與播放 singleton 分離

- **分類**：音訊暖機
- **位置**：`bgmManager.ts:85-117`（預載丟棄 `Audio`）↔ `146-157`（播放用 `bedElements` singleton）
- **問題**：預載建立的是暫時 `Audio`，實際播放另建單例；暖機效果依賴瀏覽器 HTTP 快取。已做錯誤 settled 保護，不會卡死 loader。
- **建議**：設計取捨，僅記錄；如需更穩可讓預載填入 singleton 快取。
- **分類**：音訊載入

### C10 ｜ P3 ｜ DOC-30 地點提示樓層與實際區不符

- **分類**：資料文案
- **位置**：`src/data/puzzleData.ts:105-110`
- **問題**：`zoneId:'Z30'` 正確（錄音機確實在 Z30，見 `zonesModelPack.ts:176,538`），但 `locationHint` 寫「B3 監控中心值班枱上」；B3 監控中心是 Z13，Z30 是 B0 保安值班崗。提示樓層錯置。
- **建議修法（授權內改提示文字）**：改為 Z30 保安值班崗相關描述，**不改 `zoneId`、不改台詞本體**。
- **分類**：資料文案／一致性

---

## 4. 資料一致性核查結果（無斷鏈項目）

以下為本輪主動核查、**未發現問題**的項目，列出以備追溯：

### 4.1 區域 ID 連續性與引用

- `ZoneId` 聯集（`laboratoryData.ts:27-64`）：Z00、Z01–Z32、Z35、Z38、Z40、Z43，共 37 個。
- `ZONES` 宣告 37 筆；所有 `connections[].targetId` 皆可解析到已宣告區域，**無懸念引用**。
- `MAIN_ROUTE_ORDER` 37 筆，無重複、無指向不存在區域。
- 各區 `materials` 引用皆落在 M01–M12；`MATERIAL_CARDS` 與 `MATERIAL_PROMPTS_EN` 各 12 張，對齊。
- `ZONE_PROMPTS_EN`、`ZONE_BASE_GEOMETRY` 對 37 個區域**無缺鍵、無多餘鍵**（腳本 diff 雙向為空）。

### 4.2 謎題 / 線索 ID 對應

- `PUZZLE_DEFINITIONS` 9 個：Z22、Z23、Z24、Z25、Z26、Z27、Z28、Z29、Z07_E1；`PUZZLE_ORDER` 同 9 個，順序一致。
- 所有卷宗 `zoneId`、謎題 `zoneId`、`linkedTargetZone` 均為合法 `ZoneId`。
- 謎題 `clueIds` 引用的卷宗皆存在於 `CLUE_MAP`；反向 `linksToPuzzle` 皆指向已定義謎題。
- 未進 `DOC_PLACEMENT` 的三份卷宗均有替代取得路徑，**不會死鎖**：
  - `DOC-30-TAPE`：卡帶播放收集（`App.tsx:606-610`）
  - `DOC-23-DOSSIER`：解 Z23 自動給（`puzzleEngine.ts:210` rewardGrantMap）
  - `DOC-28-MANUSCRIPT`：解 Z28 自動給（`puzzleEngine.ts:212`）
- 建構層 `puzzleId` 引用（`three/`）與 `PUZZLE_DEFINITIONS` 完全對齊。

### 4.3 獨白（Monologue）

- 20 條；`trigger+zone` 無重複 slot；引用區域皆合法。
- once 旗標：可重複反應為 `chase / hide / pickup_clue / puzzle_fail / puzzle_solved`，其餘為 once；與 `monologue.test.ts:28-32` 斷言一致。
- App 端觸發點（`App.tsx:185,212,214,277-280,293,294,455,456,628`）覆蓋全部 9 種 `MonologueTrigger`；`cassette_ended` 帶 Z30，與 `mono_08` 一致。

### 4.4 版本號同步

- `version.ts`：`APP_VERSION='vdb 0.4'`、`APP_VERSION_SEMVER='0.4.0'`
- `package.json`：`version '0.4.0'`；`metadata.json`：`version 'vdb 0.4'` → **三處一致**。

### 4.5 測試覆蓋與斷言合理性

| 測試檔 | 案例數 | 覆蓋重點 | 缺口（觀察，非失敗） |
|---|---:|---|---|
| `bgmManager.test.ts` | 1 | 僅斷言 preload 計數 14 | 未覆蓋跨曲淡入淡出、`stopAllBgm`、sting 重疊、preload 進度回報、狀態覆蓋順序 |
| `puzzleEngine.test.ts` | 6 | Z22 順序/重置、Z24 E2/E5、Z26 重複計量、Z27 E4、Z07 E1 鎖序/限時、Z29 + 收集冪等 | 未覆蓋 Z23、Z25、Z28 流程；rewardGrantMap 自動給冊；存檔損毀容錯；語言兜底 |
| `monologue.test.ts` | 3 | 20 條、slot 唯一、解析、once 旗標 | 覆蓋適當 |
| `horrorRoomSpecs.test.ts` | 3 | 尺寸/色溫/FOV、全部 existing、雙語鎖定 | 覆蓋適當 |

> 本輪未執行測試；以上為靜態斷言合理性評估。基線回報「tsc 通過、53 項測試全綠、build 成功」（審計當時數；vdb 0.15 基線 217 項），未於本輪覆驗。

---

## 5. 可實施清單（授權內，不碰 schema／台詞／關卡／計數）

1. **A1**：為床曲暫停 timer 加主題鍵比對，回呼時確認仍是當前床曲才暫停歸零。
2. **B3**：`stopCassetteUrl` 刪除對應 `endedHandlers`；`stopAllCassettes` 清空 Map。
3. **B4**：切換床曲前撤銷舊元素未觸發的 fade timer。
4. **C1**：載入存檔時逐欄位校驗 `puzzleStepProgress` 值為陣列、`puzzlesSolved` 條目合法（不新增／刪減 schema 欄位）。
5. **C3**：未知線索 outcome 由 `already_solved` 改 `'error'`。
6. **C4**：更新 `metadata.json` 區數描述。
7. **C5**：對齊 Z32 兩份規格的寬深朝向。
8. **C6**：修正 `ZONE_PROMPTS_EN` 標頭註解範圍。
9. **C7**：統一或註明 Z00 道具倍率係數。
10. **C10**：修正 `DOC-30-TAPE` 地點提示樓層（Z30 保安崗，非 B3 監控中心）。
11. **B2（文案補齊）**：為 12 份卷宗補 `excerptEn`，保留中文原意與線索編號。

## 6. 僅記錄清單（授權外，需另行授權）

- **B1**：鼻區 B/C 孤兒資產——接線輪播會改變 preload 計數（14→16），須同步改 `bgmManager.test.ts`；刪除則影響打包。兩種方向皆需決策後執行。
- **C2**：存檔 schema 版本遷移機制——涉及存檔結構演進，本輪 schema 鎖定，僅列技術債。
- **C8**：收緊卷宗手動登錄入口屬玩法規則調整，不改程式邏輯前僅記錄。
- **C9**：預載物件與 singleton 合併屬音訊架構取捨，僅記錄。
- **不可動**：謎題步驟與順序、台詞／獨白本體、線索 ID 語義、關卡增刪、`LabSaveState` 欄位結構、localStorage 既有鍵名（`lab7201_save_v3`）與存檔相容性。

---

*審計結束：未修改原始碼，未執行 build/test。*
