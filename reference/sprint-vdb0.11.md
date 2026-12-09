# vdb 0.11 主選單 UI 與固定視角 3D 動態背景 — 工作包計畫與真實牆鐘計時記錄

- 專案：`/home/user/Doubao/chats/38456889846022658/7201map-v5/`
- 起點版本：vdb 0.10 / 0.10.0（基線 tsc 0、157 測試全綠、`VITE_BASE=/7201map/` 與 root base 兩種 build 成功）
- 目標版本：vdb 0.11 / 0.11.0
- 計時起點：2026-11-30 22:28 CST（America/Chicago）；收尾 22:44 CST（VM 時鐘同時刻 +08 2026-12-01 12:44）
- 本輪導向：**主選單體驗重做**——固定相機的輕量 3D 氛圍背景（Poppy Playtime 式標題襯景）＋主選單 UI 層級/可達性/對比重做，其餘面板/HUD 視覺一致性一併修補。

## 鎖定邊界（不可違反）
- 環境光 0x1a1a22/0.35；主光 0xff3b30；輔光 0x3a6b5f；眼高 1.7m；門 0.95×2.1m。
- 色板：墨綠 #8bc9b5、金 #c8a56a、暗紅 #e6352b。
- 四畸變體耳穆聞/眼龔瞻/鼻祁薰/口駱飫；本體林嶠、鏡體主角、林雙；五週目真結局設定不動；不臆造新角色/台詞。
- 低模恐怖設施與霓虹/正常版建築完全獨立，場景/建築/提示詞不可混用；背景不得出現人物剪影角色。
- 不增刪 public 音訊檔、不改 14 件預載計數與斷言；不碰 `.github/workflows`；禁止 `git clean -fdq`。
- 保持架構完整：不重寫狀態機、不換渲染管線、存檔 schema 向後相容；不刪減既有關卡/台詞/線索/成就內容。
- 改動留 v5；不 rsync staging、不 commit/push、不部署 gh-pages；線上維持 vdb 0.9。
- 不開第二個 WebGL context；背景相機固定，只允許極小週期漂移/視差；不接滑鼠鎖定/WASD/第一人稱。
- 需實機確認的畫面節奏/效能記入待辦，不硬做。

## 凍結跨切片契約（兩切片共用，不得漂移）

### 引擎公開方法（Slice A 實作，Slice B 只呼叫）
```ts
// SceneEngine 新增
enterMenuBackdrop(): void   // 卸載目前 zone group、在同一 scene 組裝選單氛圍背景、固定相機、關 controls、啟用背景 tick
exitMenuBackdrop(): void    // 完整 dispose 背景 geometry/material/particle/監聽器，還原預設 ambient/background，交回 loadZone/wake
```
- 背景子系統：`src/three/menuBackdrop.ts`（group/tick/dispose）＋純函式模組 `src/three/menuBackdropParams.ts`。
- 背景掛在既有 `this.scene`；離開 menu 狀態時完整釋放，不殘留到 wake/play。
- `beginLoading`（App）流程：`engine.exitMenuBackdrop()` → 既有 `enterWakeSequence()`（音訊 preload/解鎖時機不變，選單階段不自動播放音訊）。
- 引擎建立完成後：`engine.enterMenuBackdrop()`（App useEffect 接線）。

### 背景動畫純函式簽名（Slice A）
```ts
interface MenuMotionParams {
  reducedMotion: boolean;
  driftAmp: number;      // 相機位置漂移幅度（米）
  lookAmp: number;       // lookAt/yaw-pitch 微擺幅度（弧度）
  swayAmp: number;       // 懸掛物擺動幅度（弧度）
  swayPeriod: number;    // 擺動週期（秒）
  flickerLevel: number;  // 閃爍 0..1（reduced motion 時收斂為穩定低亮度）
  dustCount: number;     // 塵粒數
  mistOpacity: number;   // 薄霧透明度
}
resolveMenuMotionParams(opts: { reducedMotion: boolean; quality: QualityPreset }): MenuMotionParams
computeCameraDrift(elapsed: number, p: MenuMotionParams): { x: number; y: number; yaw: number; pitch: number }
computeSwayAngle(elapsed: number, p: MenuMotionParams, phase: number): number
computeTubeIntensity(elapsed: number, p: MenuMotionParams, phase: number, steady: boolean): number
```
- reducedMotion=true 時：漂移/擺動幅度趨近 0、塵粒降至最低、閃爍收斂為穩定低亮度、薄霧不呼吸。
- 分頁隱藏（document.hidden）時背景動畫暫停；回到前台繼續。

### UI 契約（Slice B 實作）
- MainMenu 保留 HTML/CSS 疊在 canvas 上的架構；props 擴充：`onStart`、`onOpenSettings`、`onOpenSave`。
- 設定/存檔入口複用既有 `SettingsDrawer`／`SaveProgressDrawer` 與既有持久化邏輯；抽屜已全域掛載，開啟僅切換既有 `settingsOpen`／`saveOpen` 狀態。
- 流程維持：menu → loading（可跳過）→ wake → play；回呼與音訊解鎖時機不變。

## 工作包（平行 A/B）

### 包 A — 選單 3D 氛圍背景（引擎/執行期）
1. 新增 `menuBackdropParams.ts` 純函式（含 QualityPreset 對應的塵粒/霧量預算）。
2. 新增 `menuBackdrop.ts`：低模設施走廊/房間片段（地面/兩側牆/遠牆＋暗門洞剪影/天花）、燈管閃爍/呼吸、懸掛物（燈/鏈/布條）緩慢擺動、塵粒 Points、薄霧平面、遠處微光浮動；鎖定燈光色值；不做人物角色。
3. SceneEngine 整合：`enterMenuBackdrop`/`exitMenuBackdrop`、animate 迴圈 tick、hidden 暫停、dispose 完整釋放；wake 交接無黑場跳幀/雙影。
4. 測試：參數夾取/邊界、相機漂移與擺動幅度夾取、燈管亮度區間、背景 build/dispose 守門（headless THREE）。

### 包 B — 主選單 UI 重做與其餘面板一致性
1. MainMenu 重做： eyebrow 副標、主標題、分隔飾線、描述句、主 CTA、次要入口列（設定/存檔與進度）、操作提示晶片、底部註記；層級/間距/對比/排版強化；hover/focus-visible/active 狀態；Enter/Space 鍵盤可達；窄屏不破版；無障礙標籤。
2. App 接線：engine 建立後 enterMenuBackdrop；beginLoading 先 exitMenuBackdrop；MainMenu 次要入口接既有抽屜狀態。
3. 其餘面板/HUD/小地圖/卷宗/謎題抽屜一致性：字型、邊框、間距、次要文字對比；修補明顯對比不足、錯位、focus 順序；觸控與桌面佈局回歸；reduced-motion CSS 補齊。
4. 測試：純 UI 狀態/可達性相關純函式（若抽出）；既有測試全綠不破。

## 驗證（v5 目錄，依序複跑）
- `npx tsc --noEmit` → 0 錯誤
- `npx tsx --test "src/**/*.test.ts"` → 基線 157 全綠，只增不減
- `VITE_BASE=/7201map/ npx vite build` 成功；root base `npx vite build` 不破
- 版本三處＋README 條目：`src/data/version.ts`、`package.json`、`metadata.json`、`README.md`（vdb 0.11 置於 vdb 0.10 條目之上）

## 計時記錄（真實牆鐘，回填；CST，America/Chicago）
| 包 | 開始 | 結束 | 實際分鐘 | 產出 |
|---|---|---|---|---|
| 基線複查與盤點 | 22:28 | 22:35 | 約 7 | tsc 0、157 測試綠、兩種 build 綠；引擎/App/選單接線點確認 |
| 包 B（UI/App 平行） | 22:35 | 22:42 | 約 6.7（agent 回報 404 s） | menuPanels.ts(+test 6)、MainMenu 重做、App 接線、CSS、HUD/LoadingScreen 無障礙 |
| 包 A（3D 背景平行） | 22:35 | 22:43 | 約 7.2 實作 + 2.0 修復（agent 回報 429 s + 120 s） | menuBackdropParams.ts(+test 6)、menuBackdrop.ts(+test 4)、SceneEngine enter/exit/迴圈/dispose |
| 整合驗收 | 22:43 | 22:44 | 約 1（與上列重疊部分不重計） | tsc 0、173 測試綠、兩種 build 綠；修復 wake 空場缺陷；升版 0.11／README |

- 平行說明：A/B 同時派出，牆鐘有重疊；上表分鐘為各包 agent 回報執行時長，整合者端到端牆鐘 22:28→22:44 約 16 分鐘。
- 計畫額度：本輪無事前工時估算；以上皆為實測/回報值。

## 待辦（實機/外部定案）
- 背景動畫實機幀數與節奏（軟體 GL／舊裝置）走查；燈管閃爍／霧氣透明度在低畫質 tier 的實機觀感待確認。
- 引擎層「enter→exit 後持有已建置 Z01」無 headless 守門測試：SceneEngine 建構需 WebGLRenderer＋DOM，現有測試框架無 jsdom/DOM stub；行為由 loadZone 既有路徑與 build/tsc 保證，待日後引入 headless GL 或 DOM stub 再補。
- 前輪既有待辦（穿牆碰撞走查、音訊接縫、TTS、WAKE_DURATION 文件差異、metadata majorCapabilities 收斂等）維持不變，未在本輪擴動。
