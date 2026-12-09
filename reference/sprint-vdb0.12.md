# vdb 0.12 四畸變體程序化低模 — 工作包計畫與真實牆鐘計時記錄

- 專案：`/home/user/Doubao/chats/38456889846022658/7201map-v5/`
- 起點版本：vdb 0.11 / 0.11.0（基線 tsc 0、173 測試全綠、兩種 base build 成功）
- 目標版本：vdb 0.12 / 0.12.0
- 計時起點：2026-11-30 22:52 CST（America/Chicago）；收尾 23:17 CST，總計約 25 分鐘
- 本輪導向：四隻畸變體全部程序化 Three.js 幾何，不引入 GLB／外部模型檔；遠處氛圍存在，不做追逐／攻擊／受傷。

## 鎖定邊界（不可違反）
- 環境光 0x1a1a22/0.35；主光 0xff3b30；輔光 0x3a6b5f；眼高 1.7m；門 0.95×2.1m。
- 名稱與定位：耳穆聞（Z07）、眼龔瞻（Z11）、鼻祁薰（Z15）、口駱飫（Z18）；本體林嶠、鏡體主角、林雙；五週目真結局不動；不臆造角色關係／台詞。
- 低模恐怖設施與霓虹/正常版建築完全獨立，不可混用。
- 不增刪 public 音訊檔、不改 14 件預載計數與斷言；不碰 `.github/workflows`；禁止 `git clean -fdq`。
- 保持架構完整：不重寫狀態機、不換渲染管線、存檔 schema 向後相容；不刪減既有關卡／台詞／線索／成就內容。
- 不新增 PuzzleId／CLUE id／成就／結局旗標；既有卷宗與謎題邏輯不動。

## 凍合契約（實作切片共用）

### 模組與簽名
- `src/three/creatureParams.ts`（純函式，無 DOM／GL 狀態）：
  - `CreatureMotionParams { reducedMotion, breathAmplitude, swayAmplitude, limbSegments, mistOpacity }`
  - `resolveCreatureMotion({ reducedMotion, quality: QualityPreset }): CreatureMotionParams`
  - `computeBreath(elapsed, p): number`、`computeSway(elapsed, p, phase): number`（皆夾取邊界；reducedMotion 歸零）
- `src/three/creatures.ts`：
  - `type CreatureKind = 'muwen' | 'gongzhan' | 'qixun' | 'luoyu'`
  - `createCreature(kind, mats, opts?: { reducedMotion?: boolean; quality?: QualityPreset; matchMedia?: { matches: boolean } | null }): CreatureHandle`
  - `interface CreatureHandle { group: THREE.Group; tick(elapsedSec: number, deltaSec: number): void; dispose(): void }`

### 四隻外觀特徵（剪影可辨，高約 1.7m、比例扭曲）
| kind | 區域 | 特徵 | 色調 |
|---|---|---|---|
| muwen 耳穆聞 | Z07 檔案室 | 頭部兩側拉長耳狀附肢、肩背前傾、身形瘦高 | 暗灰 |
| gongzhan 眼龔瞻 | Z11 眼球長廊 | 單眼長在伸出的細柄上、軀幹細長、肩線平直；眼部小面積冷光 | 偏冷灰白 |
| qixun 鼻祁薰 | Z15 試劑倉 | 頭部鼻狀突起、周身繞薄霧幾何 | 潮濕暗綠 |
| luoyu 口駱飫 | Z18 巨口艙 | 軀幹寬厚、面部一道裂闊嘴縫（深槽）、站姿沉穩 | 暗沉帶暗紅 |

### 動畫與放置
- 待機：身體呼吸起伏、頭／附肢極緩慢微擺、重心微晃；依 detailTier／畫質降件數與幅度；reducedMotion 近靜態。
- 放置：各區後方陰影、門洞側或陳設間隙，不可擋通行路徑；不做碰撞擋路；接觸陰影走既有 `addContactShadow`（`src/three/props.ts`）。
- 離開區域／dispose：完整釋放幾何／客製材質／粒子；共用材質庫 material／texture 不被 dispose。

### 場景接線位置（已盤點）
- Z07 `buildZ07`（`zonesB2B3.ts` 21–161）：cabinets 佈 x=-5.2..2.43、z=-4.2..2.1；穆聞放後側陰影（如西側後角），避開中央走道。
- Z11 `buildZ11`（`zonesB2B3.ts` 497–623）：長廊 30×3.0；龔瞻放南牆暗龕（x=-8.0 或 4.0、z≈1.25）。
- Z15 `buildZ15`（`zonesB4B5.ts` 109–230）：貨架 x=-6.2..4.8、z=-3.2/2.2；祁薰放西側後角貨架間隙。
- Z18 `buildZ18`（`zonesB4B5.ts` 458–561）：中央 6m 嘴縫；駱飫放西南／西牆陰影角，不壓在中央嘴縫與三個 console 上。
- 各區既有 `animate(elapsed, delta, loopLevel)` 閉合內呼叫 creature tick；dispose 走既有 `disposeBuiltZone` 路徑，不新增平行狀態桶。

### GLB 槽位預留（本輪不裝 loader、不下模型）
- `public/assets/models/README.md`：未來 AI 生成 GLB 放此目錄；命名規格（`creature-<kind>.glb`）、未來接入點（GLTFLoader 載入槽位、材質替換、對應現有程序化後備）、檔案枚舉注意事項。
- 程式端註明未來接入點即可；不得引入 GLTFLoader 依賴或下載模型檔。

## 測試
- `creatureParams.test.ts`：reduced-motion 收斂、呼吸／擺幅夾取、tier 肢體段數、非有限 elapsed 安全幀。
- `creatures.test.ts`：build→tick 30 幀→dispose 無殘留；共用材質不被 dispose；四隻特徵部件存在；整體高度約 1.7m；headless 純 THREE，不碰 renderer。
- 既有 173 測試只增不減；測試範式：node:test + node:assert/strict，import 帶 `.ts` 副檔名，headless stub `globalThis.window`，不引入 jsdom。

## 驗證（v5 目錄，依序複跑）
- `npx tsc --noEmit` → 0 錯誤
- `npx tsx --test "src/**/*.test.ts"` → 基線 173 全綠
- `VITE_BASE=/7201map/ npx vite build`；root base `npx vite build` 不破
- 版本三處＋README：`src/data/version.ts`、`package.json`、`metadata.json`、`README.md`（vdb 0.12 置於 vdb 0.11 條目之上）

## 計時記錄（真實牆鐘，回填；CST）
| 包 | 開始 | 結束 | 實際分鐘 | 產出 |
|---|---|---|---|---|
| 基線複查與盤點 | 22:52 | 23:00 | 8 | 基線 tsc 0、173 測試全綠、兩種 base build 成功；四區 builder 落點與既有可複用機制（animate 閉合、addContactShadow、材質庫、tier 降級）定位 |
| 實作切片 | 23:00 | 23:09 | 9 | `creatureParams.ts`／`creatures.ts`＋兩個測試檔＋GLB README；四區 builder 接線座標／朝向／tick／釋放守門；183 測試全綠、tsc 0、兩種 build 成功 |
| 整合驗收 | 23:09 | 23:17 | 8 | 覆核模組／接線／dispose 守門；複跑 tsc 0、183/183 全綠、兩種 base build；版本三處＋README 升 vdb 0.12；邊界檢查（無 GLTFLoader、音訊 14 件、schema 未動） |

## 待辦（實機／外部定案）
- 四隻怪物外觀節奏、實機幀數（軟體 GL／舊裝置）走查；低 tier 部件降級的實機觀感。
- 輕量檢視卡（標題＋一句氛圍描述、中英）本輪未接：現有 `InspectCard` 綁定 `propInspections` n/6 語義與 `inspectedPropIds` 鏈，拆分需動 App／卡片；未來若接入，需另開資料解析器與卡片總數分流，不臆造角色關係。
- 前輪既有待辦（穿牆碰撞走查、音訊接縫、TTS、WAKE_DURATION 文件差異、metadata 能力宣告收斂等）維持不變。
