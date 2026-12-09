# 前端審計報告 — 「第7201面・迴廊實驗室」（vdb 0.4）

- 審計範圍：`src/App.tsx`、`src/main.tsx`、`src/components/` 全部 `.tsx`、`src/index.css`
- 審計日期：2026-11-30
- 基線：`tsc --noEmit` 通過；`tsx --test` 53 項全綠（審計當時數；vdb 0.15 基線已增至 217 項，整合時以實跑為準）；`VITE_BASE=/7201map/ vite build` 成功（本輪未執行 build/test，未改任何原始碼）
- 版本三處同步已核對（審計當時紀錄）：`src/data/version.ts`、`package.json`、`metadata.json` 一致；其後版本已升至 `vdb 0.15` / `0.15.0`。

## 一、總覽

| 嚴重度 | 數量 | 說明 |
|---|---|---|
| P0 阻塞 | 0 | 無導致崩潰/無法進行遊戲的阻塞問題 |
| P1 明確 bug | 4 | 狀態/timer/訂閱層面的明確缺陷，建議優先修 |
| P2 體驗 | 8 | 無障礙、回饋、回饋狀態一致性、響應式問題 |
| P3 打磨 | 11 | 文案、死碼、邊緣交互、一致性打磨 |
| **合計** | **23** | |

分類計數：bug 修復 9（P1×4 + P2 中狀態類 5）／UI 打磨 11／小玩法 1／跨 slice 觀察 2（見僅記錄清單）。

### 發現清單總表

| 編號 | 嚴重度 | 分類 | 檔案:行號 | 摘要 | 授權 |
|---|---|---|---|---|---|
| F-01 | P1 | bug 修復 | App.tsx:418-432 | 退出第一人稱後 E1 20 秒倒數未清除，計時在 studio 繼續，歸零會在背景重置存檔並彈 toast | 授權內可修 |
| F-02 | P1 | bug 修復 | App.tsx:547-569, 418-432, 299-306 | 門洞過場 timer（load/fade）在退出 play mode、重置存檔時未清除，延遲回調可能在 studio 切換場景 | 授權內可修 |
| F-03 | P1 | bug 修復 | ZoneMinimapOverlay.tsx:35-52；App.tsx:367,442 | `initialPose` 由父層 inline 呼叫每次產生新物件，effect 依賴其身份，導致每次 render 重新訂閱/取消訂閱 pose listener | 授權內可修 |
| F-04 | P1 | bug 修復 | MaterialDrawer.tsx:39-41；PromptAuditModal.tsx:103-111 | 「已複製」timer 未隨關閉/解掛清除；連續複製兩項時舊 timer 會提早清掉新回饋（競態） | 授權內可修 |
| F-05 | P2 | UI 打磨（無障礙） | PromptAuditModal.tsx:456-465 | 總表 `<tr onClick>` 無 tabIndex/role/onKeyDown，鍵盤與讀屏無法跳區 | 授權內可修 |
| F-06 | P2 | UI 打磨（無障礙） | MaterialDrawer.tsx:46-52；PromptAuditModal.tsx:113-119；PuzzleHudDrawer.tsx:119-123 | Drawer/Modal 缺 focus trap、初始 focus 與內部 Esc 處理，焦點停留在背景 | 授權內可修 |
| F-07 | P2 | UI 打磨 | MaterialDrawer.tsx:41-43；PromptAuditModal.tsx:108-110 | 剪貼簿被瀏覽器/iframe 阻擋時靜默吞掉，無失敗回饋 | 授權內可修 |
| F-08 | P2 | UI 打磨（玩法體驗） | PuzzleHudDrawer.tsx:451-457 | 「重置解謎存檔」為破壞性操作，無確認彈窗，誤觸即清除全部進度 | 授權內可修 |
| F-09 | P2 | UI 打磨 | FirstPersonHud.tsx:364, 439-446 | 小地圖按鈕已顯示 pressed，但 snapshot 尚未到達時面板不渲染，無空狀態/提示 | 授權內可修 |
| F-10 | P2 | bug 修復 | PromptAuditModal.tsx:58-59, 234-244 | 子區連接句 checkbox 綁定 `effectiveSubConn`，auto 強制開啟時取消勾無效，畫面與操作不符 | 授權內可修 |
| F-11 | P2 | UI 打磨 | ControlDock.tsx:121-123, 142-331 | 控制台 popover 無外部點擊/Esc 關閉，只能再點同一按鈕收合 | 授權內可修 |
| F-12 | P2 | UI 打磨（響應式） | FirstPersonHud.tsx:46-50, 56-60 | 觸控判定含 `innerWidth < 1024`，窄視窗桌面會落入觸控 HUD，鍵盤圖例被隱藏、虛擬搖桿出現 | 授權內可修 |
| F-13 | P3 | UI 打磨 | ControlDock.tsx:224；PromptAuditModal.tsx:361,379,402,412 | 靜態列表使用 index 作為 key（門洞、牆面條目、清單項） | 授權內可修 |
| F-14 | P3 | UI 打磨（對比度） | App.tsx:908,923；index.css:270,277 | 次要文字 `text-white/25`、`#7e8792`、`#8a939e` 等在暗背景上對比偏弱（AA 邊緣） | 授權內可修 |
| F-15 | P3 | UI 打磨（無障礙） | MainMenu.tsx:73-81 | 開始按鈕無 `autoFocus`，鍵盤使用者需先 Tab 才能 Enter 啟動 | 授權內可修 |
| F-16 | P3 | UI 打磨（死碼） | Icons.tsx:15-20, 129-135 | `IconCamera`、`IconGauge` 匯出但全專案未使用 | 授權內可修 |
| F-17 | P3 | bug 修復 | main.tsx:43-47 | 未使用 React `StrictMode`，dev 下 Effect 雙次執行/資源重複建立不會被及早發現 | 授權內可修 |
| F-18 | P3 | UI 打磨 | LoadingScreen.tsx:13, 49-54 | `total=0`（preload 尚未回報）時進度顯示 0/0、0%，無「準備中」過渡文案 | 授權內可修 |
| F-19 | P3 | UI 打磨 | PuzzleHudDrawer.tsx:41, 150-175 | 分頁 tab 狀態跨開關保留，重開抽屜時可能停在非預設分頁 | 授權內可修 |
| F-20 | P3 | 小玩法 | PuzzleHudDrawer.tsx:295-305, 432-438 | 線索「快速登錄」可遠端拾取，繞過現場 3D 互動；建議確認是否為除錯便利保留 | 授權內可調 |
| F-21 | P3 | bug 修復 | FirstPersonHud.tsx:137-146 | 多觸控情境下第二指 pointerdown 會覆寫 `activePointerId`，第一指追蹤狀態失真 | 授權內可修 |
| F-22 | P3 | bug 修復 | App.tsx:440-448, 117 | 跳過載入後 preload promise 未取消、無 reject 分支；解掛時未中止 Audio 載入 | 授權內可修 |
| F-23 | P3 | UI 打磨（響應式） | App.tsx:895 | playMode 頂部標題 `max-w-[calc(100vw-172px)]` 硬編碼右側預留寬度，右條佈局變化時可能擠壓 | 授權內可修 |

---

## 二、詳情

### F-01〔P1〕退出第一人稱後 E1 倒數計時器未清除
- **檔案:行號**：`src/App.tsx:418-432`（`handleExitPlayMode`）；相關 effect `245-266`
- **分類**：bug 修復
- **證據**：
  ```ts
  const handleExitPlayMode = useCallback(() => {
    setPlayMode(false);
    setScreen('studio');
    setCrouching(false);
    setSprintLocked(false);
    setMinimapOpen(false);
    setCrosshairTarget(null);
    setCameraMode('main');
    engineRef.current?.setCrouching(false);
    engineRef.current?.setVirtualSprint(false);
    engineRef.current?.setPlayMode(false);
    stopAllBgm();
    if (monoTimerRef.current) window.clearTimeout(monoTimerRef.current);
    setMonoCaption(null);
    // 注意：未 setE1CountdownSec(null)
  }, []);
  ```
  倒數 effect 只在 `e1CountdownSec === null` 時 early return；退出 play mode 後計時仍每秒遞減，歸零會執行 `commitSaveState` 重置 Z07_E1 進度、播放 `death` sting 並在 studio 畫面彈出錯誤 toast。
- **建議修法**：`handleExitPlayMode` 內補 `setE1CountdownSec(null)`；並檢查退出時是否應一併清除倒數對應的引擎狀態（engine 端清除屬 three slice）。
- **授權**：授權內可直接做（狀態清除，不改狀態機 schema）。

### F-02〔P1〕門洞過場 timer 在退出/重置時未清除
- **檔案:行號**：`src/App.tsx:547-569`（`handleEnterDoorPortal`）、`418-432`（退出）、`299-306`（`handleResetSave`）
- **分類**：bug 修復
- **證據**：
  ```ts
  doorLoadTimerRef.current = window.setTimeout(() => {
    setZoneId(targetZone);
    setActiveSubArea(null);
    if (targetZone !== 'Z07') setE1CountdownSec(null);
    engineRef.current?.loadZone(targetZone, 'main', true);
    showToast(`已穿過「${label}」進入 ${targetZone} …`, 'info');
    doorFadeTimerRef.current = window.setTimeout(() => setDoorTransitionFade(false), 180);
  }, 150);
  ```
  150ms 過場窗口內若玩家退出 play mode（或觸發重置），這兩個 timer 未被 clear；延遲回調仍會 `engine.loadZone(...)`，導致在 studio 檢視模式下被切到別的區域，且 `doorTransitionFade` 可能卡在 opacity 狀態。解掛 cleanup（726-735）有清，但生命期內的退出/重置路徑沒有。
- **建議修法**：在 `handleExitPlayMode` 與 `handleResetSave` 開頭比照解掛 cleanup 清除 `doorLoadTimerRef`、`doorFadeTimerRef`；必要時補 `setDoorTransitionFade(false)`。
- **授權**：授權內可直接做。

### F-03〔P1〕小地圖訂閱因 `initialPose` 物件身份變化而重複掛載
- **檔案:行號**：`src/components/ZoneMinimapOverlay.tsx:35-52`；呼叫端 `src/App.tsx:367, 442`
- **分類**：bug 修復（效能/訂閱生命期）
- **證據**：
  ```ts
  useEffect(() => {
    const applyPose = (pose) => { … };
    applyPose(initialPose);
    return subscribePose(applyPose);
  }, [initialPose, proj, subscribePose]);
  ```
  父層傳參為 `initialPose={getInitialMinimapPose()}`，inline 呼叫每次 render 都產生新物件引用；effect 把 `initialPose` 列為依賴，因此父層任何狀態變更（指針鎖定、crosshair 目標、snapshot 更新等）都會觸發 cleanup → 重新 `subscribePose`，在 60Hz pose 路徑上多餘地反覆訂閱/退訂。
- **建議修法**：二選一 —（a）effect 改為只依賴 `proj`、`subscribePose`，初始姿態用 ref 讀取；（b）父層將初始 pose 快取為穩定參考（useMemo 或在 overlay 內部於 mount 時取一次）。
- **授權**：授權內可直接做（不動 `minimapModel` schema）。

### F-04〔P1〕「已複製」timer 競態，且未隨關閉清除
- **檔案:行號**：`src/components/MaterialDrawer.tsx:36-44`；`src/components/PromptAuditModal.tsx:103-111`
- **分類**：bug 修復
- **證據**：
  ```ts
  const handleCopy = async (id: MaterialId, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch { /* 靜默 */ }
  };
  ```
  問題：(1) timer 未存入 ref，抽屜/modal 關閉或元件解掛後仍會 fire；(2) 1.6 秒內連續複製兩張卡，第一個 timer 會把第二張的 `copiedId` 提早清成 `null`，第二張的「已複製」回饋提前消失；(3) 無 timer 重設機制，連續操作時回饋時間軸互相覆蓋。
- **建議修法**：用 ref 保存 timer id，複製前清除舊 timer；元件 `useEffect` cleanup 中清除；關閉 drawer 時一併重置 `copiedId`。
- **授權**：授權內可直接做。

### F-05〔P2〕總表列 `onClick` 無鍵盤/讀屏支援
- **檔案:行號**：`src/components/PromptAuditModal.tsx:456-465`
- **分類**：UI 打磨（無障礙）
- **證據**：
  ```tsx
  <tr onClick={() => { onJumpZone(z.id); onClose(); }} className="cursor-pointer …">
  ```
  `<tr>` 不可聚焦、無 `role="button"`、無 `tabIndex`、無 `onKeyDown`（Enter/Space 觸發），鍵盤與螢幕讀取器無法使用列跳區。
- **建議修法**：要麼把跳區動作改放列內明確的 `<button>`（復原無障礙語意）；要麼補 `tabIndex={0}`、`role="button"`、`onKeyDown` 處理 Enter/Space，並加 `aria-label`。
- **授權**：授權內可直接做。

### F-06〔P2〕Drawer/Modal 缺 focus trap 與初始 focus
- **檔案:行號**：`MaterialDrawer.tsx:46-52`、`PromptAuditModal.tsx:113-119`、`PuzzleHudDrawer.tsx:119-123`
- **分類**：UI 打磨（無障礙）
- **證據**：三個容器皆有 `role="dialog"` / `aria-modal`，但：打開時焦點未移入對話框、無 focus trap（Tab 可穿出到背景控制列）、無關閉後焦點還原；Esc 依賴 App 層 keydown（`App.tsx:764-768, 792-796`），modal 自身不處理。
- **建議修法**：開啟時 focus 關閉鈕或第一個互動項；限制 Tab 循環在對話框內；關閉時把焦點還原到觸發按鈕；可在 modal 內補 Esc listener 作為後備。
- **授權**：授權內可直接做。

### F-07〔P2〕剪貼簿失敗靜默吞掉，無使用者回饋
- **檔案:行號**：`MaterialDrawer.tsx:41-43`、`PromptAuditModal.tsx:108-110`
- **分類**：UI 打磨
- **證據**：`catch { }` 區塊空白；clipboard API 在非安全上下文/iframe 被擋時，介面沒有任何「複製失敗，請手動選取」提示，按鈕仍維持原狀態。
- **建議修法**：catch 內進入失敗狀態（例如短暫顯示「複製失敗」toast/按鈕文字變色），或退回 `textarea` 手動複製後備方案。
- **授權**：授權內可直接做。

### F-08〔P2〕重置存檔無確認彈窗
- **檔案:行號**：`src/components/PuzzleHudDrawer.tsx:451-457`
- **分類**：UI 打磨（玩法體驗）
- **證據**：
  ```tsx
  <button type="button" onClick={onResetSave} …>重置解謎存檔</button>
  ```
  破壞性操作（清除全部線索/解謎進度，`App.tsx:299-306`）點擊即生效，無二次確認；觸控誤觸風險高。
- **建議修法**：彈出確認框（確認/取消），或按鈕變為「再按一次確認重置」兩段式；確認後才呼叫 `onResetSave`。
- **授權**：授權內可直接做（不改存檔 schema）。

### F-09〔P2〕小地圖 pressed 狀態與面板渲染不一致
- **檔案:行號**：`src/components/FirstPersonHud.tsx:364, 439-446`
- **分類**：UI 打磨
- **證據**：
  ```tsx
  {minimapOpen && minimapSnapshot && (<ZoneMinimapOverlay …/>)}
  ```
  按鈕 `aria-pressed={minimapOpen}`，但面板只在 `minimapSnapshot` 存在時渲染；snapshot 尚未抵達（切區瞬間/訂閱延遲）時，按鈕亮著卻沒有地圖，也無載入或空狀態提示。
- **建議修法**：`minimapOpen && !minimapSnapshot` 時顯示骨架/「地圖載入中」占位；或按鈕 pressed 狀態改以 `minimapOpen && minimapSnapshot` 為準。
- **授權**：授權內可直接做。

### F-10〔P2〕子區連接句 checkbox 狀態與 auto 邏輯不符
- **檔案:行號**：`src/components/PromptAuditModal.tsx:58-59, 234-244`
- **分類**：bug 修復（UI 狀態）
- **證據**：
  ```ts
  const autoSubConn = (scalePreset === 'B' || scalePreset === 'C') && cameraMode === 'connection';
  const effectiveSubConn = includeSubConn || autoSubConn;
  ```
  checkbox `checked={effectiveSubConn}`，但 `onChange` 只寫 `setIncludeSubConn(e.target.checked)`；當 `autoSubConn` 為 true 時，使用者取消勾選不會改變 `effectiveSubConn`，checkbox 視覺上立刻回到 checked，操作與回饋矛盾。
- **建議修法**：auto 開啟時 checkbox 設 `disabled` 並標註「目前連接鏡頭自動附加」；或拆分「auto 開啟」與「手動附加」兩個視覺狀態，取消勾僅作用於手動層。
- **授權**：授權內可直接做。

### F-11〔P2〕控制台 popover 無外部點擊/Esc 關閉
- **檔案:行號**：`src/components/ControlDock.tsx:121-123, 142-331`
- **分類**：UI 打磨
- **證據**：`togglePopover` 僅切換同類型；開啟空間目錄/門洞/分區/參數任一 popover 後，點擊畫面其他處不會收合，Esc 快捷鍵在 App 層只清 drawer（`puzzlesOpen/materialsOpen/auditOpen`），未清 `activePopover`。
- **建議修法**：註冊 document `pointerdown` 判斷點擊是否在 popover 與觸發鈕外，是則關閉；Esc 分支一併 `setActivePopover(null)`。
- **授權**：授權內可直接做。

### F-12〔P2〕窄視窗桌面被判定為觸控 HUD
- **檔案:行號**：`src/components/FirstPersonHud.tsx:46-50, 56-60`
- **分類**：UI 打磨（響應式）
- **證據**：
  ```ts
  const isTouch = window.matchMedia('(pointer: coarse)').matches ||
    window.innerWidth < 1024 || window.innerHeight <= 540;
  ```
  視窗寬度 <1024 的桌面/筆電視窗會被當成觸控裝置：隱藏鍵盤圖例與桌面條鈕，改顯示虛擬搖桿與觸控叢集；滑鼠使用者在窄視窗下拿不到鍵盤操作提示。
- **建議修法**：以 `pointer: coarse` 與實際觸控能力為主判定，寬度/高度條件僅作輔助；或拆分「觸控裝置」與「窄屏」兩個旗標，分別控制搖桿與圖例排版。
- **授權**：授權內可直接做。

### F-13〔P3〕靜態列表使用 index 作 key
- **檔案:行號**：`ControlDock.tsx:224`（門洞 `key={idx}`）；`PromptAuditModal.tsx:361, 379, 402, 412`（牆面/氛圍/清單 `key={i}`）
- **分類**：UI 打磨
- **證據**：列表內容靜態、不會排序或增刪，目前風險低；但索引 key 在日後插入條目時可能造成狀態錯位。
- **建議修法**：改用具備唯一性的條目欄位（條目字串本身或帶前綴的 id）。
- **授權**：授權內可直接做。

### F-14〔P3〕次要文字對比度偏弱
- **檔案:行號**：`App.tsx:908, 923`；`index.css:270, 277`
- **分類**：UI 打磨（對比度/可讀性）
- **證據**：`text-white/25`、`#7e8792`、`#8a939e`、`#9aa1aa` 等灰階在 `#0b0c0e`/`#121519` 暗底上對比約 3:1 上下，長句說明與次要標註偏暗，暗光環境可讀性下降。
- **建議修法**：次要文字提高至 `white/40` 以上或改用 `#9ca3af`；標註類小字避免低於對比 4.5:1（大字可放寬）。
- **授權**：授權內可直接做。

### F-15〔P3〕開始按鈕無 autoFocus
- **檔案:行號**：`src/components/MainMenu.tsx:73-81`
- **分類**：UI 打磨（無障礙）
- **證據**：主 CTA 進入遊玩按鈕未設 `autoFocus`；頁面載入後焦點在 body，純鍵盤使用者需 Tab 一次才能 Enter。
- **建議修法**：按鈕加 `autoFocus`；或於選單 mount 後 `focus()`。
- **授權**：授權內可直接做。

### F-16〔P3〕未使用的圖示匯出（死碼）
- **檔案:行號**：`src/components/Icons.tsx:15-20`（`IconCamera`）、`129-135`（`IconGauge`）
- **分類**：UI 打磨（死碼）
- **證據**：全專案 tsx 未引用這兩個圖示；屬保留但未使用的匯出。
- **建議修法**：確認無外部引用後移除；或保留並標註預留用途。
- **授權**：授權內可直接做。

### F-17〔P3〕未啟用 StrictMode
- **檔案:行號**：`src/main.tsx:43-47`
- **分類**：bug 修復（開發品質）
- **證據**：`createRoot(...).render(<AppErrorBoundary><App /></AppErrorBoundary>)` 未包 `StrictMode`；dev 下 Effect 雙次掛載、engine 重複建立/釋放這類問題不會被及早暴露。
- **建議修法**：外層包 `<React.StrictMode>`；驗證 mount effect 的 dispose 路徑在雙次執行下乾淨（engine 生命期屬 three slice，需對齊測試）。
- **授權**：授權內可做；若 StrictMode 暴露出 engine 資源雙重建立問題，修 engine 屬 three slice。

### F-18〔P3〕載入頁 total=0 時無準備中文案
- **檔案:行號**：`src/components/LoadingScreen.tsx:13, 49-54`
- **分類**：UI 打磨
- **證據**：`ratio = total > 0 ? … : 0`；preload 尚未回報進度時顯示 `0 / 0`、`0%`，進度條全空，看不出是「準備中」還是卡住。
- **建議修法**：`total === 0` 時顯示「準備載入資產…」與不確定進度條（indeterminate）動畫。
- **授權**：授權內可直接做。

### F-19〔P3〕抽屜分頁狀態跨開關保留
- **檔案:行號**：`src/components/PuzzleHudDrawer.tsx:41, 150-175`
- **分類**：UI 打磨
- **證據**：`tab` state 在抽屜 `open=false` 時不重置；上次停在「卷宗」分頁，下次從場景開啟仍停在該頁，而非預設「本區機關」。
- **建議修法**：開啟抽屜時（或 `open` 轉 true 的 effect）重置 tab 至 `current`；或依場景需要保留，但補明確預設行為。
- **授權**：授權內可直接做。

### F-20〔P3〕線索可遠端「快速登錄」，繞過現場互動
- **檔案:行號**：`src/components/PuzzleHudDrawer.tsx:295-305`（本區線索）、`432-438`（卷宗分頁快速登錄）
- **分類**：小玩法
- **證據**：卷宗分頁對未拾取檔案提供「快速登錄」按鈕，`onCollectClue` 直接入袋，不需走到 Z07/Z24 等現場點擊 3D 物件；可能是除錯/體驗便利保留，但會削弱探索拾取回饋。
- **建議修法**：確認設計意圖；若要強化現場感，可僅允許登錄「已到達過區域」的線索，或移除遠端登錄只保留現場互動。
- **授權**：玩法調整屬授權內小/中玩法；若改為鎖定關卡進度規則，需對齊 puzzleEngine（data slice）。

### F-21〔P3〕多觸控第二指覆寫搖桿指標追蹤
- **檔案:行號**：`src/components/FirstPersonHud.tsx:137-146`
- **分類**：bug 修復（邊緣交互）
- **證據**：
  ```ts
  const handleJoyPointerDown = (e) => {
    e.stopPropagation();
    activePointerId.current = e.pointerId; // 無既有指標檢查
    …
  };
  ```
  第一指按住搖桿時，第二指落到同一區域會覆寫 `activePointerId` 與 capture，第一指後續 move/up 被忽略，搖桿位置失真。
- **建議修法**：pointerdown 時若 `activePointerId.current !== null` 則忽略第二指；或支援多指時分別追蹤。
- **授權**：授權內可直接做。

### F-22〔P3〕跳過載入後 preload promise 未取消、無 reject 分支
- **檔案:行號**：`src/App.tsx:117, 440-448`
- **分類**：bug 修復（資源生命期）
- **證據**：
  ```ts
  preloadPromiseRef.current = preloadAllAudio((progress) => setPreloadProgress(progress));
  void preloadPromiseRef.current.then(() => {
    if (screenRef.current === 'loading') enterWakeSequence();
  });
  ```
  跳過後 promise 仍在背景載入；`.then` 無 `.catch`；解掛 cleanup 未中止 Audio 載入。目前 `bgmManager.preloadAllAudio` 內 error 會 settle、不 reject，故暫無未處理拒絕；但日後若改為 reject 會出現 unhandled promise。
- **建議修法**：補 `.catch` 記錄/兜底；解掛時取消預載（若 manager 提供 abort）；`preloadPromiseRef` 在完成後清空。
- **授權**：授權內可做；abort 機制若需新增至 bgmManager 屬 three/data slice 對齊。

### F-23〔P3〕playMode 頂部標題寬度硬編碼
- **檔案:行號**：`src/App.tsx:895`
- **分類**：UI 打磨（響應式）
- **證據**：
  ```tsx
  playMode ? 'max-w-[calc(100vw-172px)] sm:max-w-[min(520px,52vw)]' : …
  ```
  右側儀表條預留 172px 為硬編碼；右條按鈕增減或字體縮放時，標題區可能被擠壓或預留過多空白。
- **建議修法**：改以 flex 布局讓標題與右條自適應分配空間，或把預留寬度抽成與右條實際寬度對應的常數。
- **授權**：授權內可直接做。

---

## 三、可實施清單（授權範圍內：修 UI、小/中體驗優化、小/中玩法）

以下皆為前端層面可獨立完成、不涉及狀態機重構/schema 變更/關卡台詞音訊增刪：

1. **F-01** 退出 play mode 清除 E1 倒數（`setE1CountdownSec(null)`）。
2. **F-02** 退出/重置時清除門洞過場 load/fade timer，還原 fade 狀態。
3. **F-03** 小地圖 `initialPose` 改 ref/mount 取一次，消除多餘訂閱重掛。
4. **F-04** 複製成功 timer 改 ref 管理、複製前清舊 timer、關閉時重置回饋。
5. **F-05** 總表列補鍵盤支援（button 或 tabIndex/role/onKeyDown/aria-label）。
6. **F-06** Drawer/Modal 補初始 focus、focus trap、焦點還原與後備 Esc。
7. **F-07** 剪貼簿失敗給明確回饋（失敗提示/後備手動複製）。
8. **F-08** 重置存檔補二次確認（彈窗或兩段式按鈕）。
9. **F-09** 小地圖 snapshot 未抵達時顯示占位/載入狀態，對齊 pressed 視覺。
10. **F-10** 子區連接句 auto 開啟時 checkbox 停用或拆分狀態，修正矛盾回饋。
11. **F-11** popover 補外部點擊關閉與 Esc 收合。
12. **F-12** 觸控判定改以 coarse pointer 為主，避免窄視窗桌面誤判觸控 HUD。
13. **F-13** 靜態列表 key 改唯一欄位。
14. **F-14** 提高次要灰階文字對比至 AA 可讀範圍。
15. **F-15** 主選單開始鈕 `autoFocus`。
16. **F-16** 移除或標註未使用的 `IconCamera`/`IconGauge`。
17. **F-17** 接入 StrictMode 並驗證 engine mount/unmount 雙次執行乾淨。
18. **F-18** total=0 時顯示「準備中」與不確定進度條。
19. **F-19** 抽屜開啟時重置分頁至預設。
20. **F-20** 評估遠端快速登錄是否保留；如需現場感，加上區域到達限制。
21. **F-21** 搖桿忽略第二指 pointerdown，避免指標覆寫。
22. **F-22** preload promise 補 catch、完成後清空 ref。
23. **F-23** 頂部標題寬度改彈性分配，移除硬編碼 172px。

## 四、僅記錄清單（超出授權，本輪不動）

以下事項記錄現況，**未在本輪修改**；涉及架構/狀態機/schema/內容增刪，需另行授權：

- **狀態機重構**：`menu → loading → wake → play → studio` 的切換規則、跳過載入後的殘留狀態整理，若需統一進出流程屬架構調整。
- **存檔 schema / 鍵結構**：`LabSaveState`、`heardMonologues`、`puzzleStepProgress` 等欄位異動；存檔遷移規則。
- **關卡 / 台詞 / 音訊增刪**：四畸變體（耳穆聞、眼龔瞻、鼻祁薰、口駱飫）、本體林嶠、鏡體主角、林雙之台詞與關係；14 首 m4a preload 計數（`bgmManager.test.ts` 斷言 14）不可隨意增刪。
- **Engine 端輸入殘留**：`SceneEngine` keys 對在視窗 blur/丟焦點時未主動 clear，可能卡鍵；pointer lock 進出流程細節屬 `three/` slice，由該 slice 審計處理。
- **minimapModel 資料結構**：pose/snapshot 形狀若需調整（欄位、投影常數），屬 three/data slice 範圍。
- **嚴重度備註**：本輪未發現 P0 阻塞；F-01/F-02 為邊界時序 bug，正常流程路徑不常觸發，但建議在授權迭代中優先處理。

## 五、已核對的背景鎖定事項（無違反）

- 開場狀態機名稱與切換方向與背景一致；App 持有 `screen/screenRef/preloadProgress`；preload 可跳過；起床 cutscene 在 SceneEngine。
- 燈光/眼高/門尺寸相關常數未在本輪前端檔案中被改寫。
- 音訊計數：前端未增刪 preload 清單；`bgmManager.test.ts` 14 件斷言保持不變。
- 既有測試基線（tsc / 53 項 test / build，審計當時數；vdb 0.15 基線 217 項）本輪未執行、未更動原始碼，待統一驗證。
