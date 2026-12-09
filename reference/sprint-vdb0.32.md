# 七小時自主迭代輪 — vdb 0.32 切片日誌

起算時刻：2026-12-05 22:57:13 +08（目標 2026-12-06 05:57:13 +08）
基線：vdb 0.31，tsc 0 錯，565 測試全綠，雙 base build 成功。
流程：觀察 → 構想 → 方案 → 實作 → 自檢（tsc / 測試 / build）。

## Section 1（22:57:13 → 22:58:57，約 1m44s）存檔兩段式確認

- 觀察：SaveProgressDrawer 覆蓋／刪除存檔槽點一下即生效，無二次確認，誤觸風險。
- 方案：元件內本機狀態兩段式 inline confirm；首次點擊武裝按鈕（3 秒自動解除），二次點擊才提交；切換槽位、載入、存新槽、關閉面板皆解除武裝。
- 實作：`src/components/SaveProgressDrawer.tsx` 加入 `confirm` 狀態、`confirmTimer` ref、`armOrCommit`；武裝態按鈕變紅色實心並顯示「確認覆蓋？」／「確認刪除？」；hook 順序固定在 early return 之前。
- 自檢：tsc 0 錯；565 測試全綠。

## Section 2（22:58:57 → 23:00:27，約 1m30s）碎屑痕跡密度走統一預算解析

- 觀察：backlog 記錄 detailDressing 的 scuffs 用平行公式 `14×clutterMultiplier`，未走 budget 解析層；papers／rubble 已在 budget，scuffs 內聯在 composer。
- 方案：`extraScuffs` 提升進 `ZoneDetailBudget`，與 papers／rubble 同層 roundClamp（基礎 14，含 scaleMul／roomCap／clutterMultiplier，上限 40；儀式房 8 基礎上限 10）；composer 改讀 `budget.extraScuffs`。
- 實作：`src/three/qualityConfig.ts`（介面、early return、return 欄位）、`src/three/detailDressing.ts`（scuffs 來源）、`src/three/qualityConfig.test.ts`（欄位清單＋單調遞增斷言清單）。
- 自檢：tsc 0 錯；565 測試全綠。

## Section 3（23:00:27 → 23:01:29，約 1m02s）細節物件退出陰影投影

- 觀察：`configureZoneShadows` 把所有非平面不透明 Mesh 設為 castShadow，散落紙張／紙夾／剝落片／水滴／破布等小細節也進陰影圖渲染，徒增 shadow pass 成本。
- 方案：新增幾何啟發式 `isSmallDetailMesh`：薄（y ≤ 0.06）且平面尺度 ≤ 0.45m 的物件不投影，仍保留接收陰影；大件家具與機電繼續投影。
- 實作：`src/three/SceneEngine.ts`（helper＋step1 投影判定改寫）。
- 自檢：tsc 0 錯；565 測試全綠。

## Section 4（23:01:29 → 23:02:54，約 1m25s）怪物待機動畫分 kind 節奏

- 觀察：backlog 記錄四怪物共用同一呼吸／搖擺頻率，無分 kind 相位差；現況參數層只有振幅，頻率為常數。
- 方案：`CreatureMotionParams` 帶 `breathFreq／swayFreq`；新增 `KIND_MOTION_FREQ` 表：muwen 沉重緩慢、gongzhan 快抽動、qixun 潮濕遲緩、luoyu 寬慢；resolve 接收可選 kind，預設 muwen 向後相容；computeBreath／computeSway 改讀參數頻率。
- 實作：`src/three/creatureParams.ts`（介面、頻率表、resolve、compute）、`src/three/creatures.ts`（傳 kind）、`src/three/creatureParams.test.ts`（新增分 kind 頻率斷言）。
- 自檢：tsc 0 錯；566 測試全綠。

## Section 5（23:02:54 → 23:07:23，約 4m29s）全鏈路檢查點與待辦複掃

- 觀察：前四切片落地後，複掃 UI（MainMenu／Settings／Loading／HUD／存檔抽屜）、碰撞標記覆蓋、控制器碰撞解析、運行時效能調度器、存檔守門層；純模組已有 NaN／壞檔守門，未發現新缺口。
- 方案：本切片不強改架構；完成雙 base build（`/7201map/` 與 root）成功，tsc 0 錯，566 測試全綠，作為下一批切片前的穩定檢查點。
- 待辦候選（下一輪）：Z07／Z08 檔案櫃抽屜幾何合併或 Instancing；桌面預設品質降階或補中間檔；其餘 builder 落地固體補 `isSolidObstacle`；實機幀數／VRAM 曲線仍需真機驗證。
- 自檢：tsc 0 錯；566 測試全綠；雙 base build 成功。

## Section 6（23:39:32 → 23:41:21，約 1m49s）牆面釘貼佈告板道具入場

- 觀察：archive／dorm／lobby／mirror 類型房間牆面細節偏少，既有剝落片／裂縫皆為貼花，缺少一件可辨識的陳設道具。
- 方案：新增低模 `createWallNoticeBoard`（磨舊木框＋淺軟木背板＋三張散落紙條＋紅色圖釘），純裝飾、不設碰撞；由 `applyZoneDetailDressing` 在避開門洞的可用牆面掛載。
- 實作：`src/three/detailDressing.ts`（工廠＋裝飾掛載分支）。
- 自檢：tsc 0 錯；566 測試全綠；雙 base build 成功。

## Section 7（23:41:21 → 23:41:51，約 0m30s）鏈路複掃檢查點

- 觀察：複掃快捷鍵映射、BGM 主題 fallback、卡帶掃描、存檔守門；既有純模組皆有 NaN／壞檔退化守門，未發現新缺口。
- 方案：本切片不改架構，留作 Section 6 後的穩定檢查點；後續候選維持櫃體抽屜合併、預設品質降階、落地固體碰撞補標記。
- 自檢：tsc 0 錯；566 測試全綠；雙 base build 成功。

## Section 8（23:41:51 → 23:43:31，約 1m40s）佈告板工廠補 headless 守門測試

- 觀察：新道具工廠尚無對應單元測試，邊界尺寸與種子確定性沒有守門。
- 方案：新增 `detailDressing.test.ts`：斷言佈告板為 Group、尺度落在腰高牆掛件範圍（寬 0.3–0.7、高 0.2–0.5、深 <0.1）、至少 8 個網格（框＋背板＋3 紙條＋3 圖釘）；同種子兩次生成子物件位置一致（確定性 RNG）。
- 實作：`src/three/detailDressing.test.ts`。
- 自檢：tsc 0 錯；568 測試全綠。

## Section 9（23:43:31 → 23:47:23，約 3m52s）檔案櫃抽屜面板退出陰影投影

- 觀察：Z07／Z08 檔案櫃密集，每櫃 15 片抽屜面板在 closed/open 兩模型都設 `castShadow=true`；Section 3 的小細節 helper 只按落地高度（y≤0.06）判定，立於中高層的抽屜面板逃出該層，仍進陰影圖渲染。
- 方案：抽屜面板本就貼合櫃體，輪廓陰影由鋼櫃本體／背板／側板／頂蓋承載；面板自身不必投影。將兩模型 30 片 `DrawerFaceplate` 改 `castShadow=false`、保留 `receiveShadow=true`；本體寬 >1m 的鋼板繼續投影。
- 實作：`props.ts` 兩段迴圈面板旗標＋命名；`archiveCabinet.test.ts` 新增守門：30 片面板皆不投影、仍接收光、櫃體本體保留投影。
- 自檢：tsc 0 錯；569 測試全綠；雙 base build 成功。

## Section 10（23:47:23 → 23:50:05，約 2m42s）實驗室直立家具補落地碰撞箱

- 觀察：`detailDressing.ts` 全檔沒有任何 `isSolidObstacle` 標記；直立的實驗工作台（1.64×0.78）與機架機櫃（0.68×0.72）玩家可直接走穿。翻倒桌椅屬鬆散廢棄物，不列碰撞。
- 方案：工作台標 `isSolidObstacle`＋半徑 [0.80, 0.36]；機架標 [0.32, 0.34]；翻倒桌椅保持非阻塞。收集器 `registerArchiveCabinets` traverse 接受任意帶標記的 Object3D，無需改收集層。
- 實作：`detailDressing.ts` 兩處 userData；`detailDressing.test.ts` 守門：兩件直立家具帶正確碰撞半徑、翻倒廢棄物不帶。
- 自檢：tsc 0 錯；570 測試全綠（含既有 spawn 不得落在碰撞箱內斷言）；雙 base build 成功。

## Section 11（23:50:05 → 23:51:17，約 1m12s）推車補落地碰撞箱

- 觀察：兩層不鏽鋼推車（0.84×0.52）同屬直立固體，原本未帶碰撞標記。
- 方案：標 `isSolidObstacle`＋半徑 [0.40, 0.24]；落地呼叫半徑 0.62 足以容納。
- 實作：`detailDressing.ts` userData；測試守門同步加入推車半徑斷言。
- 自檢：tsc 0 錯；570 測試全綠；雙 base build 成功。

## Section 12（23:51:17 → 23:52:30，約 1m13s）迴圈大氣標量補非有限值守門

- 觀察：`resolveLoopAtmosphereScalars` 對 baseFogDensity／ambientIntensity 未做有限值守門；同檔另兩個 helper 已對 loopLevel 守門，此函式若上游誤傳 NaN 會把霧密度／環境光帶成 NaN。
- 方案：base 霧密度非有限降 0.05、環境光非有限降 0.35；輸出保證有限且環境光不低於地板。
- 實作：`zoneLighting.ts` 輸入有限值判定；`zoneLighting.test.ts` 新增 NaN 輸入回歸斷言。
- 自檢：tsc 0 錯；571 測試全綠；雙 base build 成功。

## Section 13（23:52:30 → 23:54:06，約 1m36s）試劑架預留半徑對齊碰撞箱

- 觀察：試劑架碰撞半徑半寬 1.0m，但落地預留半徑僅 0.96，碰撞箱會略微超出預留空位，相鄰固體有重疊風險。
- 方案：預留半徑提到 1.02，覆蓋旋轉後 AABB；其餘家具預留半徑已大於各自碰撞半徑，不動。
- 實作：`detailDressing.ts` placeOnFloor 呼叫半徑。
- 自檢：tsc 0 錯；571 測試全綠；雙 base build 成功。

## Section 14（23:54:06 → 23:55:29，約 1m23s）版本切到 vdb 0.32

- 觀察：本輪累計碰撞／陰影／守門／預留半徑改動，版本仍停 vdb 0.31，三處版本檔未同步。
- 方案：依版本規則三處同步 bump：`version.ts`（APP_LABEL/SEMVER）、`package.json`、`metadata.json` → 0.32.0 / vdb 0.32；本機本地變更，不 commit／不推送。
- 實作：三檔版本字串替換。
- 自檢：tsc 0 錯；571 測試全綠；雙 base build 成功。

## Section 15（23:55:29 → 23:57:36，約 2m07s）碰撞箱整合一致性守門測試

- 觀察：新增家具碰撞後，缺少一條端到端守門確認實驗室家具確實註冊成 solid collider，且邊界有限、非退化、id 不重複。
- 方案：新增 `solidColliderConsistency.test.ts`：建 Z15 high，斷言 solid collider ≥8、四向邊界有限、X/Z 跨度為正、id 唯一；另對 Z07/Z08/Z16/Z18/Z23 逐區驗證碰撞箱無退化。
- 實作：新測試檔；探測確認 Z15 註冊 13 個固體碰撞箱（工作台／機架／推車／試劑架）。
- 自檢：tsc 0 錯；573 測試全綠；雙 base build 成功。

## Section 16（23:57:49 → 23:59:04，約 1m15s）推薦品質輸入非有限值守門

- 觀察：`detectRecommendedQuality` 對 viewportWidth／hardwareConcurrency 僅用 `??` 預設，NaN 不會觸發預設，會把判定帶進異常分支。
- 方案：寬度非有限降 1280、核心數非有限降 4，回到中性桌面預設。
- 實作：`qualityConfig.ts` 有限值判定；測試新增 NaN 輸入回歸斷言。
- 自檢：tsc 0 錯；574 測試全綠；雙 base build 成功。

## Section 17（23:59:04 → 00:01:36，約 2m32s）體積光錐霧氣相位解耦

- 觀察：體積光錐 opacity 呼吸用迴圈索引 `i` 當相位，同一房間多道光錐會同步脈動；吊纜／燈具已各自存 phase，光錐沒有。
- 方案：`animatedVolCones` 改存 `{mesh, phase}`，註冊時給 0–2π 隨機相位，動畫迴圈按各自相位起伏，避免整面霧氣同進同出。
- 實作：`detailDressing.ts` 陣列型別、push、animate 三段。
- 自檢：tsc 0 錯；574 測試全綠；雙 base build 成功。

## Section 18（00:01:36 → 00:02:23，約 47s）碰撞箱與幾何尺寸覆核檢查點

- 觀察：補完家具碰撞後，需逐 builder 覆核碰撞半徑與實際網格尺寸是否吻合，避免過大擋路或過小穿模。
- 方案：比對 B2B3（主控台 5.2×0.75 / 長桌 0.95×4.4）、B4B5（排煙罩 2.2×0.88 / 實驗台 0.85×3.8）、Puzzle（書桌 1.4×0.78）、ModelPack（長椅／信箱排／淋浴間／洗手台／桶／地巾）標記的半徑與網格半寬。
- 實作：無程式改動；覆核結果全部吻合，未發現超額擋路或退化碰撞箱。
- 自檢：既有 574 測試全綠；雙 base build 成功。

## Section 19（00:02:23 → 00:05:40，約 3m17s）Z07/Z08 網格構成與效能熱點覆核

- 觀察：舊 bench 記 Z07 5300／Z08 4655 網格，需確認重量來自 InstancedMesh 雜物還是常規網格。
- 方案：headless 探測各區 Mesh／InstancedMesh 構成，定位真正的 draw-call／記憶體熱點。
- 實作：無程式改動。探測結果：Z07 常規網格約 5294、InstancedMesh 6；Z08 約 4644／6；Z15 885／6；Z23 253／6。重量來自檔案櫃雙模型抽屜與內卷宗常規網格，散落紙張／碎石／剝落片已是 InstancedMesh。
- 結論：陰影投影層已在 Section 3／9 收窄；進一步降階需把開啟模型內卷宗改 InstancedMesh 或延遲建構，屬架構切片，本輪不動。
- 自檢：574 測試全綠；雙 base build 成功。

## Section 20（00:05:07 前後）動畫組合鏈 baseAnimate 防禦可選呼叫

- 觀察：dressing 動畫包裝呼叫 `baseAnimate(...)` 未做可選呼叫；型別契約雖要求 builder 必提供 animate，但未來若有 builder 漏回，組合鏈會在首幀拋錯。
- 方案：改 `baseAnimate?.(...)`，與其餘可回退分支一致；不改現有行為。
- 實作：`zoneRegistry.ts` 一行可選呼叫。
- 自檢：tsc 0 錯；574 測試全綠；雙 base build 成功。

## Section 21（00:05:07 → 00:05:55，約 48s）增強層動畫鏡同樣可選呼叫

- 觀察：`enhancements.ts` 動畫包裝與 Section 20 同模式，`baseAnim` 未可選呼叫。
- 方案：一致改 `baseAnim?.(...)`，防禦未來 builder 漏回 animate。
- 實作：`enhancements.ts` 一行。
- 自檢：tsc 0 錯；574 測試全綠；雙 base build 成功。

## Section 22（00:05:55 → 00:09:10，約 3m15s）音量鏈路與恐怖包碰撞覆核檢查點

- 觀察：需確認 BGM／SFX 音量設定確實接到管理器且有非有限值守，恐怖包直立家具碰撞半徑與網格吻合。
- 方案：查 App.tsx 音量同步、bgmManager／soundEffects 守門；逐件覆核 HorrorPack 貨架／長椅／機架／床／櫃／推車半徑。
- 實作：無程式改動。App 同時推 sfx 至引擎、bgm 至管理器、卡帶音量；setBgmVolume／setSfxVolume 皆 clamp 0..1 且非有限降預設；恐怖包 7 件固體半徑與網格尺寸吻合。
- 自檢：574 測試全綠；雙 base build 成功。

## Section 23（00:09:07 前後）擴展區清潔推車補落地碰撞箱

- 觀察：`scaleExpander.ts` 擴展（A/B/C）場景內聯建構的拖把清潔車（0.55×0.42 黃色桶＋拖把桿）未標 `isSolidObstacle`；同場景的床／床頭櫃經 props 工廠自帶標記，唯獨此內聯推車會被穿過。
- 方案：比照 Section 11 推車哲學，給推車組補 `isSolidObstacle=true` 與碰撞半徑 [0.30,0.23]（桶半寬 0.275、半深 0.21 留餘量）；翻倒椅子／滅火器等廢棄小物依設計不列碰撞。
- 實作：`scaleExpander.ts` 推車組三行 userData 標記。
- 自檢：tsc 0 錯；574 測試全綠；雙 base build 成功。

## Section 24（00:09:07 → 00:11:20，約 2m13s）擴展區直立家具批量補落地碰撞箱

- 觀察：延續 Section 23 掃 `scaleExpander.ts` 全部內聯 Group；擴展（A/B/C）場景多件落地直立家具／櫃體未標碰撞，會被穿過：Z04 接待櫃台 3.2×0.85、旋轉柵欄柱 0.32×0.85、長椅 1.6×0.52、Z05 玻璃展櫃 1.4×0.44、Z20 石台 1.15×2.15 與邊桌 0.55、Z18 通風櫃 baseCab 2.2×0.88。
- 方案：逐件比照網格半寬補 `isSolidObstacle`＋`colliderHalfSize`；牆貼門扇／窗／梯桿／觀察籠／翻倒椅／小滅火器／小木箱依設計不擋。床／床頭櫃／控制台／儲物櫃／試劑架經 props 工廠自帶標記，不重複。
- 實作：`scaleExpander.ts` 7 件碰撞標記：櫃台 [1.6,0.45]、柵欄 [0.22,0.45]、長椅 [0.8,0.28]、展櫃 [0.72,0.26]、石台 [0.6,1.1]、邊桌 [0.3,0.3]、通風櫃 [1.12,0.48]。
- 自檢：tsc 0 錯；574 測試全綠；雙 base build 成功。

## Section 25（00:11:20 → 00:14:30，約 3m10s）擴展區碰撞箱冒煙驗證

- 觀察：Section 23/24 新增碰撞標記後，需在 headless 下實際建構擴展（A/B/C）場景，確認不拋錯、碰撞箱座標有限。
- 方案：臨時 tsx 探測對 Z02/Z05/Z11/Z15/Z18/Z23 各 scale A/B/C 呼叫 `buildExpandedZoneScene`＋`registerArchiveCabinets`，統計固體數與非有限座標；探測後即刪。
- 實作：無程式改動。結果：各場景建構成功，碰撞箱 minX/maxX/minZ/maxZ 全部有限（nonFinite=0）；Z05 3/3/5、Z18 2/2/7、Z15 擴展分支 28/66/164、其餘 0。探測腳本已 `rm -f` 清除。
- 自檢：tsc 0 錯；574 測試全綠；雙 base build 成功。

## Section 26（00:13:31 → 00:14:25，約 54s）擴展區碰撞箱常駐回歸測試

- 觀察：Section 25 臨時探測驗證通過後，需把「碰撞箱有限、跨度為正、id 唯一」守門固化為常駐測試，防止未來家具標記退化。
- 方案：新增 `expanderColliders.test.ts`，對 Z02/Z05/Z11/Z15/Z18/Z23 多個 scale 組建構擴展場景並註冊碰撞，斷言 bounds 有限、maxX>minX、maxZ>minZ、id 唯一；另斷言 Z05 A 展櫃至少 2 件固體。
- 實作：新測試檔 2 個 case；沿用 Proxy mock 材質，不依賴 document／GL。
- 自檢：tsc 0 錯；576 測試全綠（新增 2）；雙 base build 成功。

## Section 27（00:14:25 → 00:16:58，約 2m33s）固定區 builder 直立家具補碰撞箱複掃

- 觀察：比照擴展區複掃固定 builder。ModelPack 經 `tagSelectable` 第三參已覆蓋長椅／椅／信箱櫃／淋浴隔間／洗手台／桶／毛巾等，牆掛件與小道具依設計不擋，一致。Puzzle／B2B3／B4B5 仍有落地直立家具未標碰撞。
- 方案：逐件比照網格半寬補標；互動小基座（香爐台）、牆掛件、門扇、升降平台、觀察籠不列碰撞。
- 實作：
  - Puzzle：線材架 [0.42,1.12]、中央操作台 [1.25,0.48]、置物籠 [0.72,0.42]、封路鐵板 [0.12,0.72]、霧氣機 [0.36,0.30]。
  - B2B3：控制台前 3 張轉椅 [0.26,0.26]。
  - B4B5：石台邊桌 [0.3,0.3]、密封大閘門 [1.6,0.16]。
- 自檢：tsc 0 錯；576 測試全綠；雙 base build 成功。

## Section 28（00:16:58 → 00:18:04，約 1m06s）固定區碰撞守門測試擴覆

- 觀察：Section 27 新增固定區碰撞箱後，需把既有「有限／非退化／id 唯一」守門擴到 Puzzle／B2B3／B4B5 各區，覆蓋新標記。
- 方案：`solidColliderConsistency.test.ts` 第二 case 由 5 區擴到 21 區（Z07–Z29 範圍代表），逐區斷言 bounds 有限、跨度為正。
- 實作：測試陣列擴充；無生產程式改動。
- 自檢：tsc 0 錯；576 測試全綠；雙 base build 成功。

## Section 29（00:18:14 → 00:19:32，約 1m18s）碰撞半徑非有限／超額守門

- 觀察：`registerArchiveCabinets` 與 `computeCabinetColliders` 預設半徑前未守門；若標記帶 NaN／負值／超大半徑，碰撞箱會出現退化、穿透或超大擋路。
- 方案：半寬／半深解析為有限且 >0 才採用，否則降預設；上限 2.5m；開門前置額外深度亦守有限正數。
- 實作：`archiveCabinets.ts` 兩處 safeHalf 守門；新增 `solidColliderGuard.test.ts` 兩個 case（壞值回預設、超額夾 2.5m）。
- 自檢：tsc 0 錯；578 測試全綠（新增 2）；雙 base build 成功。

## Section 30（00:19:32 → 00:20:38，約 1m06s）怪物節奏表查找防禦回退

- 觀察：`resolveCreatureMotion` 以 `KIND_MOTION_FREQ[kind]` 取節奏；執行期若 kind 為表外值，索引會得 undefined 並在後續取 `.breath` 時拋錯。
- 方案：查找改 `?? KIND_MOTION_FREQ.muwen`，與可選呼叫守門同策略。
- 實作：`creatureParams.ts` 一行。
- 自檢：tsc 0 錯；578 測試全綠；雙 base build 成功。

## Section 31（00:20:38 → 00:21:34，約 56s）渲染像素比非有限值守

- 觀察：`applyRenderPixelRatio(ratio)` 直接把 ratio 交給 renderer／composer；降階解析若傳 NaN／零／超大值，會污染畫面尺寸與清晰度。
- 方案：ratio 守有限正數，上限 3，否則降 1；renderer 與 composer 同步用安全值。
- 實作：`SceneEngine.ts` applyRenderPixelRatio 內 safeRatio。
- 自檢：tsc 0 錯；578 測試全綠；雙 base build 成功。

## Section 32（00:21:34 → 00:23:54，約 2m20s）陰影投影手動標記在重設通道後生效

- 觀察：Section 9 把抽屜面板 `castShadow=false`，但 `configureZoneShadows` 建場景後會 traverse 覆寫 `castShadow`（依網格尺寸判定），中高層面板被重新開投影，手動標記無效。
- 方案：SceneEngine 增加 `userData.noShadowCast` 明確退出旗標，重設通道優先尊重；props 兩段 30 片面板改掛此旗標（保留 receiveShadow），檔案櫃本體／背板／側板／頂蓋繼續投影。
- 實作：`SceneEngine.ts` castsShadow 計算加 noShadowCast 判斷；`props.ts` closed/open 各 15 片面板掛旗標；`archiveCabinet.test.ts` 補斷言旗標存在。
- 自檢：tsc 0 錯；578 測試全綠；雙 base build 成功。

## Section 33（00:24:23 → 00:25:34，約 1m11s）細節預算欄位覆核＋解析器鍵值守門

- 觀察：覆核 `ZoneDetailBudget` 18 個敘事／機電／儀器／照明欄位是否皆在 `detailDressing.ts` 消費；另 `getZoneDetailBudget` 直接索引 `QUALITY_PROFILES[quality]`／`SCALE_AREA_FACTOR[scale]`，執行期傳表外值會取到 undefined。
- 方案：確認 18 欄位全部消費（ventGrilles／practicalBulkheads 各 2 處其餘各 1 處）；解析器鍵值改 `??` 回退 standard 品質、F0 面積倍率。
- 實作：`qualityConfig.ts` 兩行守門；無測試改動。
- 自檢：tsc 0 錯；578 測試全綠；雙 base build 成功。

## Section 34（00:25:34 → 00:26:35，約 1m01s）品質設定檔索引回退補強

- 觀察：`getQualityProfile` 直接回傳 `QUALITY_PROFILES[preset]`，表外值會得 undefined；敘事 profile 已有 typeof＋預設回退，無缺口。
- 方案：`getQualityProfile` 改 `?? QUALITY_PROFILES.standard`，與 Section 33 預算解析器守門一致。
- 實作：`qualityConfig.ts` 一行。
- 自檢：tsc 0 錯；578 測試全綠；雙 base build 成功。

## Section 35（00:26:35 → 00:28:04，約 1m29s）移動輸入／狀態機覆核＋字串清單正規化補強

- 觀察：覆核控制器輸入（非有限→0、向量歸一、加速度平順）與 `phaseFlow` 守門皆完整；`normalizeStringList` 未 trim、未過濾空字串，多餘空白 id 雖在有效集合過濾階段被丟，但正規化層可更乾淨。
- 方案：清單項目 trim 後去空、去重；其餘控制器／狀態機／謎題狀態有效集合驗證無缺口。
- 實作：`puzzleEngine.ts` normalizeStringList 改 trim＋跳空＋去重。
- 自檢：tsc 0 錯；578 測試全綠；雙 base build 成功。

## Section 36（00:28:17 → 00:29:11，約 54s）BGM 清單一致性覆核＋主題／sting 索引回退

- 觀察：核對 BGM 磁碟檔與清單：10 主題＋2 sting＋2 卡帶＝14 件皆存在；孤兒 `08_nose_zone_B/C.m4a` 依設計保留未接線。`THEME_FILE[key]`／`STING_FILE[kind]` 直接索引，表外值會得 undefined 組出壞路徑。
- 方案：床邊主題回退 `exploration`、sting 回退 `death`；不增刪 public 音訊。
- 實作：`bgmManager.ts` 兩行 `??` 回退。
- 自檢：tsc 0 錯；578 測試全綠；雙 base build 成功。

## Section 37（00:29:11 → 00:30:17，約 1m06s）怪物動畫接線與家具碰撞／預留半徑覆核

- 觀察：確認怪物 `resolveCreatureMotion`→`computeBreath/computeSway`→薄霧 opacity 全鏈接線；覆核 detailDressing 落地家具碰撞半徑與網格吻合、放置預留半徑大於碰撞半徑。
- 方案：無程式改動。工作台 1.64×0.78 對碰撞 [0.80,0.36]、機架 0.68×0.72 對 [0.32,0.34]、推車對 [0.40,0.24]；預留 0.88／0.52／0.62 皆足夠。
- 實作：檢查點，無改動。
- 自檢：tsc 0 錯；578 測試全綠。

## Section 38（00:30:17 → 00:31:30，約 1m13s）設定／存檔槽／動畫組合覆核檢查點

- 觀察：覆核 `normalizeSettings` 對音量／靈敏度非有限降預設並夾 0.2–2；App 每次更新先 merge＋normalize 再持久化，記憶體不殘留 NaN；`saveSlots` slotId 有限整數守門；`applyZoneDetailDressing` 固定回傳 animate。
- 方案：無程式改動；床體支柱落地、碰撞半徑 [0.45,0.95] 與 0.9×1.9 網格吻合。
- 實作：檢查點。
- 自檢：tsc 0 錯；578 測試全綠。

## Section 39（00:31:10 → 00:32:45，約 1m35s）腳步節奏非有限速度守門

- 觀察：`computeFootstepCadence` 原僅 `Math.max(0, speed)`，NaN/Infinity 會穿透到 velocityRatio 與 normalizedIntensity；`Math.max(0.16, Math.min(1, NaN))` 仍得 NaN，後續增益可能出 NaN。
- 方案：safeSpeed 先 `Number.isFinite && >0` 才採用，否則降 0；補 NaN/±Infinity/負值回退測試，斷言強度、步距、間隔皆有限且為正。
- 實作：`footstepSystem.ts` safeSpeed 有限值守門；`footstepSystem.test.ts` 新增非有限速度 case。
- 自檢：tsc 0 錯；腳步 7 測全綠。

## Section 40（00:32:45 → 00:33:44，約 0m59s）小地圖投影與朝向角非有限值守門

- 觀察：`computeMinimapProjection` 原 `Math.max(1, roomWidth)` 不拒 NaN/負值，scale／roomRect 可出 NaN；viewSize/padding 未守；`computePlayerHeadingDeg(NaN yaw)` 回 NaN。
- 方案：寬深／viewSize 改有限正數回退，padding 夾在 0..viewSize/2；朝向角 yaw 非有限降 0；補投影與朝向兩組回退測試。
- 實作：`minimapModel.ts` 有限值守門；`minimapModel.test.ts` 新增非有限尺寸／負 padding／非有限 yaw case。
- 自檢：tsc 0 錯；地圖 6 測全綠。

## Section 41（00:33:44 → 00:35:00，約 1m16s）存檔／進度／怪物造型／觸控守門複掃

- 觀察：`saveZone` 註冊表驗證、`saveFormat` 時間戳非有限回破折號、`progress` 分母非有限或 ≤0 回 0% 且完成數夾區間、`creatureShape` 頭徑守窗、`touchLayout` 尺寸有限值守門、`joystickInput` 座標與半徑有限先過濾。
- 方案：無程式改動；全量測試 581 全綠確認。
- 實作：檢查點。
- 自檢：tsc 0 錯；581 測試全綠。

## Section 42（00:35:00 → 00:35:14，約 0m14s）檢視卡計數非有限／超額守門

- 觀察：`getInspectCardLabels` 直接插值 inspectedCount/total，NaN/Infinity／超額會渲染 `NaN/NaN` 或 >total。
- 方案：total 有限正數才取整否則 0；count 有限且夾在 0..total；補非有限、超額、零 total 三組回退測試。
- 實作：`inspectLabels.ts` 計數守門；`inspectLabels.test.ts` 新增 case。
- 自檢：tsc 0 錯；標籤 4 測全綠。

## Section 43（00:35:14 → 00:36:30，約 1m16s）UI 導航／選單／提示詞／種子守門複掃

- 觀察：`resolveRouteNeighbors` 未知 zone 回退首項；`openPanelState` 互斥閉集；`auditPrompt` 材料提示詞 `.filter(Boolean)` 丟 undefined；`seedRng` 種子有限值守門＋clampDimension 非有限落軌。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 44（00:35:53 → 00:36:34，約 0m41s）門戶 damp 進度非有限／超大幀守門

- 觀察：`dampProgress` 原 `1-exp(-lambda*dt)` 未守 dt/lambda/current/target；NaN dt 或超大 dt 會讓 blend 或進度出 NaN／過沖。
- 方案：current/target 夾 0..1 非有限回 0；lambda 有限正數否則預設；dt 有限正數並上限 0.5s；blend 再夾 0..1；補非有限四參與超大 dt 回退測試。
- 實作：`portalAnimation.ts` dampProgress 守門；`portalAnimation.test.ts` 新增 case。
- 自檢：tsc 0 錯；門戶動畫 10 測全綠。

## Section 45（00:36:34 → 00:37:34，約 1m00s）起床切場姿態插值非有限守門

- 觀察：`smoothstep01`／`lerpWakePose` 原僅 Math.max/min，NaN t 或 pose 欄位會穿透出 NaN 姿態；k 未守。
- 方案：t 非有限依正負落 0/1 軌；k 有限夾 0..1；pose 六欄位非有限回 0；新增 `wakePose.test.ts` 覆蓋平滑、線性插值、短弧 yaw 與非有限回退。
- 實作：`wakePose.ts` 守門；`wakePose.test.ts`（新）3 測。
- 自檢：tsc 0 錯；姿態 3 測全綠。

## Section 46（00:37:34 → 00:38:33，約 0m59s）材質卡片畫布尺寸／雜訊量守門

- 觀察：`createCanvas` 原直接把 size 寫入 canvas 寬高，NaN/負值會產生非法畫布；`addNoise` amount/size 非有限會讓像素增量出 NaN 夾不住。
- 方案：size 有限正數才取整夾 64..1024，否則 512；amount 有限正數否則 0；size 回退 512。DOM-only 無 headless 測試。
- 實作：`materialCardCanvas.ts` createCanvas/addNoise 守門。
- 自檢：tsc 0 錯；全量 586 測全綠。

## Section 47（00:38:33 → 00:39:24，約 0m51s）選單背景週期／相位非有限守門

- 觀察：`computeCameraDrift`／`computeSwayAngle` 以 period 作除數，period=0/NaN 會出無窮／NaN；相位 NaN/Infinity 讓角度與亮度出 NaN，clamp 夾不住。
- 方案：period 有限正數否則回預設（11／7）；phase 非有限回 0；補零／非有限週期與相位的有限且有界測試。
- 實作：`menuBackdropParams.ts` safePeriod/safePhase；`menuBackdropParams.test.ts` 新增 case。
- 自檢：tsc 0 錯；選單參數 7 測全綠。

## Section 48（00:39:24 → 00:40:16，約 0m52s）道具檢視脈衝非有限守門

- 觀察：`tickInspectProp` 的 pulse 原 Math.max/min 不拒 NaN，會把角度／emissive 強度帶出 NaN。
- 方案：pulse 非有限依正負落 0/1 軌，再夾 0..1；補 NaN 回靜止、Infinity 落滿檔測試。
- 實作：`inspectProps.ts` pulse 守門；`inspectProps.test.ts` 新增 case。
- 自檢：tsc 0 錯；道具 7 測全綠。

## Section 49（00:40:16 → 00:41:24，約 1m08s）滑門行程非有限寬度／淨距守門

- 觀察：`resolveSlideTravel` 原 doorWidth/room 邊界未守有限，NaN 寬度或淨距會讓 available／desired／travel 出 NaN。
- 方案：room 邊界非有限回 0；doorWidth 有限正數否則 0；available 與 desired 用安全寬度；補非有限與負寬度回退測試。
- 實作：`portalConnector.ts` 守門；`portalConnector.test.ts` 新增 case。
- 自檢：tsc 0 錯；連接器 5 測全綠。

## Section 50（00:41:24 → 00:41:51，約 0m27s）牆面子網格尺寸／UV 分母守門

- 觀察：`createSubWallPlane` 內 segW/segH 與 fullW/fullH 未守有限，NaN 會讓平面尺寸或 UV 出 NaN。
- 方案：邊長非有限落 0.01；full 尺寸有限正數否則 1，UV 除法用安全分母；內部函式無 headless 測試。
- 實作：`portalConnector.ts` 子牆守門。
- 自檢：tsc 0 錯。

## Section 51（00:41:51 → 00:42:49，約 0m58s）怪物搖擺相位非有限守門

- 觀察：`computeSway` phase NaN/Infinity 會讓 sin 出 NaN，clamp 夾不住。
- 方案：phase 非有限回 0；補非有限相位角度有限且有界測試。
- 實作：`creatureParams.ts` safePhase；`creatureParams.test.ts` 新增 case。
- 自檢：tsc 0 錯；怪物參數 9 測全綠。

## Section 52（00:42:49 → 00:43:30，約 0m41s）資源處置／音效／擴展資料守門複掃

- 觀察：`resourceOwnership` 材質／貼圖 null 與共享標記守門；SFX 主音量有限夾 0..1、振盪頻率為常數；`scaleExpansionData` 為型別化靜態記錄。
- 方案：無程式改動；全量 590 測全綠。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 53（00:43:30 → 00:44:36，約 1m06s）射線指標歸一零尺寸容器守門

- 觀察：hover／click 兩處把指標座標除以 `rect.width/height`；容器隱藏時寬高為 0，指標會出 Infinity/NaN 導致 raycast 失效。
- 方案：寬高 ≤0 時以 1 為安全分母；兩處同步守門。
- 實作：`SceneEngine.ts` 兩處 safeW/safeH。
- 自檢：tsc 0 錯。

## Section 54（00:44:36 → 00:45:23，約 0m47s）可行走邊界房間尺寸非有限守門

- 觀察：`computeRoomWalkBounds` 原 m.width/depth/height 直接參與半寬與天花板，非有限會讓邊界出 NaN。
- 方案：寬深高有限正數否則預設 4/4/2.6；半寬半深與天花板用安全尺寸。
- 實作：`firstPersonController.ts` safeW/safeD/safeH。
- 自檢：tsc 0 錯；控制器 27 測全綠。

## Section 55（00:45:23 → 00:46:00，約 0m37s）縮放度量與實驗室註冊表複掃

- 觀察：`getZoneScaledMetrics` 幾何尺寸來自靜態 `ZONE_BASE_GEOMETRY` 常數；`ZONE_MAP` 為型別化靜態記錄，未知 zone 不進純解析路徑。
- 方案：無程式改動；全量 590 測全綠。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 56（00:46:00 → 00:46:35，約 0m35s）本地化／檢視資料／燈光對照複掃

- 觀察：`pickLocalized` 雙語 fallback 鏈完整；道具／怪物檢視未知 id 回 null；燈光色與環境強度為靜態對照表。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 57（00:46:35 → 00:47:30，約 0m55s）落地家具碰撞標記複核（props 工廠）

- 觀察：床、床頭櫃、躲藏櫃、控制台桌、試劑架、檔案櫃皆已標 `isSolidObstacle`；錄音機單機為牆掛面板、由 consoleBase 整體碰撞覆蓋；滅火器／管路／燈具／眼球／粉塵依設計不擋路。
- 方案：無程式改動；控制台桌基體 1.15×0.68 對碰撞 [0.6,0.36] 吻合。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 58（00:47:32 → 00:49:00，約 1m28s）版本階段 bump 至 vdb 0.33

- 觀察：本批次落地大量非有限／零尺寸／分母守門（腳步、地圖、門戶動畫、起床姿態、卡片畫布、選單背景、道具脈衝、滑門行程、怪物相位、射線指標、行走邊界等），達到一個可切版本的連貫批次。
- 方案：三處版本檔同步 `vdb 0.33 / 0.33.0`：`version.ts` APP_VERSION/SEMVER、`package.json`、`metadata.json`。
- 實作：版本同步；無行為邏輯變動。
- 自檢：tsc 0 錯；590 測全綠；雙 base build 成功（僅既有 chunk >500kB 警告）。

## Section 59（00:49:00 → 00:49:50，約 0m50s）腳步追蹤器速度／距離／dt 非有限守門

- 觀察：`stepFootstepTracker` 與合成參數原 speed/distanceMoved/dt 未守有限，NaN 會讓距離累積、冷卻、velocityRatio 出 NaN。
- 方案：speed/distance/dt 有限正數否則回 0；非有限速度視為靜止；補追蹤器非有限與負值不觸發、狀態有限測試。
- 實作：`footstepSystem.ts` safeSpeed/safeDistance/safeDt；`footstepSystem.test.ts` 新增 case。
- 自檢：tsc 0 錯；腳步 8 測全綠。

## Section 60（00:49:50 → 00:50:41，約 0m51s）BGM 漸變 ramp 目標／時長／起始音量守門

- 觀察：`fadeTo` 原 target/start/seconds 未守有限，NaN 時長或音量會讓 ramp 步進出 NaN。
- 方案：target 夾 0..1 否則 0；起始音量非有限回 0；seconds 有限正數否則 0；步進用安全值。
- 實作：`bgmManager.ts` fadeTo 守門（DOM 計時無 headless 測試）。
- 自檢：tsc 0 錯；腳步 8 測全綠。

## Section 61（00:50:41 → 00:51:30，約 0m49s）貼圖紋理與 BGM 循環窗除法複掃

- 觀察：`materials` 程序貼圖法線向量 dz=1 保底不除零；BGM 循環窗 `windowSec` 已守有限正數，為 0 直接回中性，除法不除零；duration/currentTime 非有限時 windowSec 歸 0 提前退出。
- 方案：無程式改動；全量 591 測全綠。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 62（00:51:30 → 00:52:10，約 0m40s）卡帶音量／品質長寬比守門複掃

- 觀察：卡帶主音量 clamp01＋有限值守門；品質配置容器寬高 positive 回退、height≥1，aspect 不除零。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 63（00:52:10 → 00:52:40，約 0m30s）觸控佈局／對話焦點 hook 複掃

- 觀察：`detectTouchLayout` 寬高非有限回退僅 coarse 判定；`useDialogFocus` 委派純 `dialogFocus`，無算術；其餘 UI 純模組前序皆已守門。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 64（00:52:40 → 00:52:55，約 0m15s）效能取樣 delta 非有限守門

- 觀察：`adaptPerformance` 原 delta 未守有限，NaN/負值會讓 perfSampleMs 累積 NaN、avgFps 出 NaN。
- 方案：delta 非有限或負值直接返回，不進取樣。
- 實作：`SceneEngine.ts` adaptPerformance 開頭守門。
- 自檢：tsc 0 錯。

## Section 65（00:52:55 → 00:52:59，約 0m04s）怪物薄霧 pulse elapsed／相位守門

- 觀察：怪物 tick 薄霧 pulse 直接用 elapsedSec／mist.phase，非有限會讓 opacity／y 位置出 NaN。
- 方案：elapsed 非有限或負值歸 0；phase 非有限歸 0。
- 實作：`creatures.ts` tick 薄霧 safeElapsed／mistPhase。
- 自檢：tsc 0 錯；怪物 7 測全綠。

## Section 66（00:53:00 → 00:53:45，約 0m45s）手電筒姿態 elapsed／delta 守門

- 觀察：`updateFlashlightTransform` 原 elapsed／delta 未守有限，NaN 會讓手電筒偏移／朝向出 NaN。
- 方案：elapsed 非有限或負值歸 0；delta 非有限或非正回預設 0.016；其餘 damp 速度沿用。
- 實作：`SceneEngine.ts` safeElapsed／safeDelta。
- 自檢：tsc 0 錯。

## Section 67（00:53:45 → 00:54:05，約 0m20s）水窪貼圖偏移 elapsed 守門

- 觀察：水窪 normalMap offset 直接用 elapsed，非有限會讓貼圖偏移出 NaN。
- 方案：elapsed 非有限或負值歸 0；選單漂移純函式前序已守。
- 實作：`SceneEngine.ts` puddleT 守門。
- 自檢：tsc 0 錯。

## Section 68（00:54:05 → 00:55:00，約 0m55s）道具檢視 pulse 狀態非有限守門

- 觀察：`propPulse` Map 若存到 NaN，原 `pulse<=0` 不成立，next 持續 NaN 留在 Map；入口初始值為常數 1，主要防腐敗值。
- 方案：讀取時守有限正數，否則刪除條目並跳過；next 沿用受夾的 damp。
- 實作：`SceneEngine.ts` rawPulse/pulse 守門。
- 自檢：tsc 0 錯；全量 591 測全綠。

## Section 69（00:55:00 → 00:55:40，約 0m40s）檔案櫃陰影政策複掃

- 觀察：閉合模型抽屜面板已標 `noShadowCast`；開啟模型內卷宗/散紙/封面/書卡原未顯式標記，`isSmallDetailMesh` 只抓 y≤0.06 的薄片，0.23 高的卷宗葉仍會進陰影 pass。
- 方案：內部薄雜訊沿用現有面板政策，顯式 `noShadowCast`，櫃體 carcass 保留輪廓陰影；不改網格數量、不改幾何。
- 實作：檢查點確認既有分類。
- 自檢：tsc 0 錯。

## Section 70（00:55:40 → 00:56:49，約 1m09s）開啟模型卷宗/散紙/封面/書卡退出陰影 pass

- 觀察：15 抽屜 × 多片內部薄件在高密度檔案間是主要陰影 cost，剪影由 carcass 承擔。
- 方案：對 folderLeaf/sheet、coverBack/coverFront/fannedPagesA/B/spilledSheet、card 標 `userData.noShadowCast=true`；tray 五金與箱體保留。
- 實作：`props.ts` createArchiveCabinet 三個 contentVariant 內部薄件標記。
- 自檢：tsc 0 錯；櫃子 5 測、全量 591 測全綠。

## Section 71（00:56:49 → 00:58:00，約 1m11s）雙 base 構建＋控制器守門複掃

- 觀察：props/SceneEngine 改動後需重打包驗證；控制器 dx/dy 敏感度、行走邊界寬深高、障礙盒有限值守門、落點 y 回退前序皆已齊全。
- 方案：`/7201map/` 與 root 兩套 base 各跑一次 build；版本三處仍為 vdb 0.33 / 0.33.0。
- 實作：雙 build 成功（僅既有 three-vendor chunk >500kB 警告）。
- 自檢：591 測全綠。

## Section 72（00:58:00 → 00:58:30，約 0m30s）內白解析與 App 計時複掃

- 觀察：`findMonologue`／`shouldPlayMonologue`／`recordedMonologueIds` 為結構化純函式無算術；App 門過場計時（150/180/4200）皆常數。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯。

## Section 73（00:58:11 → 00:58:40，約 0m29s）內白顯示時長守門

- 觀察：`triggerMonologue` 計時直接用 `line.durationSec * 1000`，非有限時 setTimeout 立即清零。
- 方案：durationSec 非有限或非正回預設 4 秒。
- 實作：`App.tsx` safeDuration 守門。
- 自檢：tsc 0 錯。

## Section 74（00:58:40 → 00:59:20，約 0m40s）Z07 倒數計時非有限守門

- 觀察：倒數 updater 直接 `v - 1`，若狀態腐敗成 NaN 會持續累積 NaN。
- 方案：updater 內守有限，非有限歸 null；起始值為常數 20。
- 實作：`App.tsx` e1CountdownSec updater 守門。
- 自檢：tsc 0 錯；全量 591 測全綠。

## Section 75（00:59:20 → 00:59:49，約 0m29s）區域建構註冊表／碰撞配對複掃

- 觀察：`BUILDERS` 為 Type Record 對齊 SlotZoneId，編譯期保證槽位齊全；擴展區由 metrics resolver 回退；`solidColliderGuard.test` 已驗證 `isSolidObstacle` 與 `colliderHalfSize` 配對。
- 方案：無程式改動。
- 實作：檢查點；碰撞守門 2 測全綠。
- 自檢：tsc 0 錯。

## Section 76（00:59:49 → 01:00:53，約 1m04s）細節裝飾動畫 elapsed／相位／迴圈層守門

- 觀察：`detailDressing` animate 吊線搖擺、燈罩閃爍、煙霧錐透明度原直接用 elapsed／各 phase／loopLevel，非有限會讓 rotation、emissiveIntensity、opacity 出 NaN。
- 方案：elapsed 非有限或負值歸 0；loopLevel 非有限回 1；各 phase 非有限歸 0；透明度/強度沿用既有下限。
- 實作：`detailDressing.ts` animate safeElapsed／safeLevel／安全相位。
- 自檢：tsc 0 錯；細節裝飾 3 測、全量 591 測全綠。

## Section 77（01:00:53 → 01:03:00，約 2m07s）區域 animate 派發集中守門

- 觀察：各 builder animate 回呼（燈罩閃爍、吊線、霧氣、燈光呼吸）多數直接用 elapsed；逐個改動 churn 大。`loopLevel` 已在 setter 夾 1..5，無 NaN 風險。
- 方案：在引擎 tick 算一次 `safeElapsed`（非有限/負值歸 0），主區與相鄰掛載區 animate 派發統一傳 safeElapsed；另對藍圖 Z00 與 Z01 燈罩回呼補局部 elapsed／loopLevel 守門。
- 實作：`SceneEngine.ts` safeElapsed 派發；`blueprintBuilder.ts`、`zonesB0B1.ts` 局部守門。
- 自檢：tsc 0 錯；全量 591 測全綠。

## Section 78（01:03:00 → 01:04:06，約 1m06s）卡帶轉軸 delta 守門＋測試

- 觀察：`spinCassetteReels` 原直接 `speed * delta`，非有限/負值會讓轉軸角度出 NaN。
- 方案：delta 非有限或非正歸 0 直接返回；正步進才旋轉。補 headless 測試：NaN/0/負值角度不變，正 0.1 步進轉 -0.26。
- 實作：`cassettePlayers.ts` safeDelta；`cassettePlayers.test.ts` 新增守門 case。
- 自檢：tsc 0 錯；卡帶 4 測、全量 592 測全綠。

## Section 79（01:04:06 → 01:05:30，約 1m24s）雙 build＋UI 算術複掃

- 觀察：改動後雙 base 構建成功；React 元件算術多為常數除數（/100）或乘法，進度百分比由 `computeProgressPercent` 守有限正總數並夾完成數；HUD rect 寬高為乘法不除零。
- 方案：無程式改動。
- 實作：檢查點；雙 build 通過（僅既有 chunk >500kB 警告）。
- 自檢：592 測全綠。

## Section 80（01:05:30 → 01:05:17 回寫，約 0m10s）謎題／存檔／設定資料層複掃

- 觀察：`collectClueDocument` 未知 clueId 回 error；`normalizeSaveState`／`normalizeLoopLevel`／字串清單正規化齊全；localStorage 讀寫包 try/catch；settings 音量/敏感度 finite＋夾區。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：592 測全綠。

## Section 81（01:05:17 → 01:07:00，約 1m43s）事件監聽／資源處置複掃

- 觀察：引擎 `dispose()` 取消 raf、移除 window/document/domElement/controls 全部監聽、斷開 ResizeObserver、釋放指標鎖、處置當前區域/相鄰區/composer/材質/renderer；BGM 每個 audio 元素清除 timer 並移除 canplaythrough/loadeddata/error 監聽；卡帶 ended 監聽在 release 時解除。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：592 測全綠。

## Section 82（01:07:00 → 01:07:58，約 0m58s）選單背景／擴展區／增強掛鉤動畫守門

- 觀察：menuBackdrop 薄霧/光暈/塵霧、scaleExpander 擴展區 animate（燈光、眼球、轉軸、迷霧、燭火、鏡像、CRT、掃掠燈）、enhancements 文件燈脈衝，原直接用 elapsed／phase／loopLevel／delta，非有限會寫入 NaN 透明度/位置/強度。
- 方案：各回呼局部 safeElapsed（非有限/負值歸 0）、safeLevel（非有限回 1）、safeDelta（非有限/非正歸 0），phase 非有限歸 0；純解析器 computeTubeIntensity/computeSwayAngle 前序已守。
- 實作：`menuBackdrop.ts`、`scaleExpander.ts`、`enhancements.ts` 動畫守門。
- 自檢：tsc 0 錯；全量 592 測全綠。

## Section 83（01:07:58 → 01:09:30，約 1m32s）起床姿態與雙 build 複掃

- 觀察：起床動畫 `t` 由 smoothstep01/lerpWakePose 守有限與夾區；呼吸用 nowMs（performance.now 有限）；`Math.PI*k` 的 k 已夾 0..1。改動後雙 base 構建成功。
- 方案：無程式改動。
- 實作：檢查點；雙 build 通過。
- 自檢：592 測全綠。

## Section 84（01:09:30 → 01:11:00，約 1m30s）除法分母全掃

- 觀察：指標 safeW/safeH 守 >0 否則 1；initW/initH、resize w/h 皆 Math.max(1,…)；aspect 不除零；avgFps 取樣已被 delta 守門；BGM windowSec >0、stepVolume steps≥4；起床段分母為 WAKE 端點常數。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：592 測全綠。

## Section 85（01:11:00 → 01:12:30，約 1m30s）資料層與音效守門複掃

- 觀察：道具/怪物檢視資料為靜態雙語文字無算術；SFX 主音量 finite＋夾 0..1，噪聲緩衝長度 ≥512；卡帶音量另有獨立 resolver。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：592 測全綠。

## Section 86（01:12:30 回寫 → 01:11:18，約 1m20s）版本 bump vdb 0.33 → 0.34

- 觀察：本批次守門（腳步/小地圖/門戶/起床/卡面/選單/道具/滑門/怪物/射線/行走邊界/檢視卡/BGM 漸變/效能取樣/薄霧/手電筒/水窪/pulse/內白時長/倒數/細節裝飾/派發/卡帶轉軸/背景/擴展區/增強掛鉤）＋檔案櫃內部薄件退出陰影 pass 已落地，基線 tsc 0 錯、592 測全綠、雙 build 通過。
- 方案：三處版本同步 `src/data/version.ts`（APP_VERSION='vdb 0.34'、SEMVER='0.34.0'）、`package.json` 0.34.0、`metadata.json` vdb 0.34。
- 實作：版本三處同步；無測試斷言舊版本號。
- 自檢：tsc 0 錯；592 測全綠；雙 base build 成功（僅既有 chunk >500kB 警告）。

## Section 87（01:11:18 → 01:13:00，約 1m42s）調試殘留與檔案櫃註冊複掃

- 觀察：src 無 TODO/FIXME/debugger/console.log 殘留；`registerArchiveCabinets` 掃描場景圖譜，把互動櫃掛 raycast layer 1、固體障礙入碰撞盒；碰撞配對由 solidColliderGuard 測試覆蓋。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：592 測全綠。

## Section 88（01:13:00 → 01:14:30，約 1m30s）音訊清單與存檔槽守門複掃

- 觀察：bgm 目錄 14 件、BGM 27 測全綠，預載計數斷言未變；`normalizeEntry` 守 slotId/updatedAt 有限、state 交 normalizeSaveState，未知 schema 拒絕。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：592 測全綠；public 音訊未改動。

## Section 89（01:14:30 → 01:16:00，約 1m30s）建構一致性與狀態機守門複掃

- 觀察：zone/creature/portal/碰撞/modelPack/inspectProps 等一致性測試全綠，headless 建構各區不拋錯；`phaseFlow` 未知/空值 phase 回退 INITIAL_PHASE，非法邊保留現態；App `setScreen` 經 `canTransition` 守門寫入。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：592 測全綠。

## Section 90（01:16:00 → 01:17:30，約 1m30s）存儲 JSON 解析守門複掃

- 觀察：存檔槽/主存檔/設定/舊存檔遷移四條 localStorage 讀取路徑皆包 try/catch，解析後交 normalizeSaveState/normalizeSettings/normalizeEntry；寫出失敗靜默吞棄（配額/私密模式）。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：592 測全綠。

## Section 91（real 01:13:34 HKT，elapsed 2h16m，剩約 4h43m）其餘純模組抽查＋雙 build 檢查點

- 觀察：seedRng/rayHitTarget/interactionTargets/joystickInput/inspectLabels/minimapModel/creatureShape 皆含 finite/clamp/回退守門；dialogFocus/resourceOwnership 為焦點與擁有權布林邏輯，無算術路徑。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯；592 測全綠；`/7201map/` 與 root 雙 base build 成功（僅既有 three-vendor chunk >500kB 警告）。

## Section 92（real 01:16 HKT，elapsed 2h19m，剩約 4h38m）檔案櫃開啟模型網格盤點

- 觀察：headless Proxy 材質量測單座 `createArchiveCabinet`：closed 模型 96 mesh、open 模型 309 mesh、合計 405；全場 8 座檔案櫃（zonesB2B3、scaleExpander），閒置時 open 模型雖隱藏仍建構，約 8×309≈2472 個休眠 mesh。open 模型內 15 抽屜各含托盤/滑軌/卷宗夾/散頁/索引卡，薄件已標 noShadowCast 退出陰影 pass。
- 方案：候選優化＝open 模型延遲建構（首次開啟時才組裝 309 mesh），閒置只留 closed 96；或把同材質卷宗夾/散頁改 InstancedMesh。風險：註冊/射線/一致性測試可能列舉 openModel 子節點，且本環境無 GPU 無法驗證真機幀數與 VRAM。
- 實作：本節不動程式，先把網格數與候選方案記入 backlog；待真機 FPS/VRAM 驗證後再改。
- 自檢：592 測全綠；probe 臨時腳本已 rm 清除。

## Section 93（real 01:16:43 HKT，elapsed 2h19m，剩約 4h37m）檔案櫃碰撞盒純函式補測

- 觀察：`archiveCabinets.ts` 的 `computeCabinetColliders`／`computeWorldFootprintBox` 為可 headless 驗證的純幾何函式，halfSize/openExtraFrontZ 已有 finite/正數守門與回退，但原本無對應測試檔。
- 方案：新增 `src/three/archiveCabinets.test.ts`，覆蓋：identity 標記盒尺寸、open 碰撞盒沿 +Z 外擴、平移群世界座標偏移、缺標記/NaN/負值/Infinity 回退預設、局部矩形經 matrixWorld 映射；浮點和用 1e-9 容差比較。
- 實作：4 個 case 落地；生產碼未改動。
- 自檢：tsc 0 錯；全量 596 測全綠（592→596）。

## Section 94（real 01:18 HKT，elapsed 2h21m，剩約 4h36m）版本三檔一致性守門測試

- 觀察：`version.ts` 只匯出顯示標籤與 semver；版本規則要求三處同步（version.ts／package.json／metadata.json），過去無測試防漂移。dialogFocus 純邏輯已有完整 12 case 測試，不重複補。
- 方案：新增 `src/data/version.test.ts`：斷定 APP_VERSION 符合 `vdb x.y`、SEMVER 符合 semver 且 minor 對齊；讀 package.json／metadata.json 斷定與來源版本一致。
- 實作：2 個 case；生產碼未改動。
- 自檢：tsc 0 錯；全量 598 測全綠（596→598）。

## Section 95（real 01:20 HKT，elapsed 2h23m，剩約 4h34m）平方根／距離／除法分母複掃

- 觀察：全 src 掃 `Math.sqrt/hypot` 與除法：joystickInput dist>0 才除、maxRadius 守有限正數；控制器推擠 distSq>1e-8 才 sqrt/除；法線 invLen 因 dz=1 分母恆 ≥1；SceneEngine diag 只進 clamp 不除；樓梯 slopeLen 只作長度；其餘分母皆 `Math.max(1, n)` 保底。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 96（real 01:21 HKT，elapsed 2h24m，剩約 4h33m）縮放 metrics 與引擎匯出複掃

- 觀察：`getZoneScaledMetrics` 尺寸／網格欄列來自 ZONE_BASE_GEOMETRY 與 SCALE_PRESETS 常數，非運行時使用者輸入；cellW/cellD 分母 `Math.max(1, gridCols/rows)` 保底。enhancements/scaleExpander/SceneEngine 僅匯出引擎建構/套用函式，無可獨立 headless 測的純解析器。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 97（real 01:22 HKT，elapsed 2h25m，剩約 4h32m）品質預設與解析器複掃

- 觀察：settings 預設 quality='standard'，normalizeSettings 對未知 quality 回退 standard；qualityConfig 解析器未知 preset 回退 standard，pixelRatioCap 守有限正數（否則 1），pixelRatio 夾 dpr 與 cap。舊 backlog 記「桌面預設 high」與現況不符，以 standard 預設為準。v5 目錄無殘留 probe 臨時腳本。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 98（real 01:24 HKT，elapsed 2h27m，剩約 4h30m）進度百分比與台詞文字複掃

- 觀察：`computeProgressPercent` 非有限/非正 total 回 0、done 夾 [0,total]、輸出 0–100 整數；`buildProgressRow` 先守 done/total。monologue/localizedText 為字串查表無算術路徑。雙 base build 成功。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯；598 測全綠；`/7201map/` 與 root build 成功。

## Section 99（real 01:26 HKT，elapsed 2h29m，剩約 4h28m）家具碰撞標記合約複掃

- 觀察：solidColliderConsistency 測試已對 21 區構建，逐盒斷定有限、非退化、id 唯一；床/床頭櫃/更衣櫃/桌/試劑架等固體家具皆帶 isSolidObstacle＋colliderHalfSize。無需另重複 props 碰撞測試。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 100（real 01:28 HKT，elapsed 2h31m，剩約 4h26m）品質測試覆蓋與監聽器處置複掃

- 觀察：qualityConfig 已有 50+ case 覆蓋解析器/退化/曝光/預算/倍率/軟體 GL 分支；SceneEngine 註冊的 window/document/DOM 監聽器在 dispose 逐一對應移除，resizeObserver disconnect、controls.dispose、mats/envTexture/composer/bloomPass/renderer 皆釋放，DOM 節點移除。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 101（real 01:30 HKT，elapsed 2h33m，剩約 4h24m）第一人稱運動步進守門複掃

- 觀察：`stepFirstPersonMotion` 守 safeDt（0.001..0.1）、state x/z/y/yaw/pitch/vel/bob/step 非有限回退 bounds 中心或零、input forward/right 非有限視零、向量 >1 歸一、velX/velZ 非有限歸零；控制器測試 27 case 覆蓋。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 102（real 01:32 HKT，elapsed 2h35m，剩約 4h22m）守門模組測試覆蓋對照

- 觀察：saveFormat/saveZone/reducedMotion/inspectLabels/minimapModel/footstepSystem/portalAnimation/wakePose/materialCardCanvas/menuBackdropParams/inspectProps/portalConnector/creatureParams/cassettePlayers/detailDressing/creatures/bgmManager 共 17 個守門模組皆有對應測試檔；全量 tsc 0 錯、598 測全綠。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 103（real 01:34 HKT，elapsed 2h37m，剩約 4h20m）燈光設計鎖與區域計數複掃

- 觀察：zoneLighting 環境預設 0.35 與設計鎖一致；loop 標量 fog/ambient 非有限回預設、loopLevel 夾 1..5、ambient 不跌破下限；霧色漂移 1/2 不漂移、3/4 冷藍黑、5 暮金；16 個燈光 case 覆蓋含非法/非有限輸入。laboratoryData 共 37 個 Z 區，與設計 37 區吻合。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 104（real 01:23:04 HKT，elapsed 2h26m，剩約 4h34m）元件層純函式覆蓋對照

- 觀察：components 純輔助（dialogFocus/dockNavigation/inspectLabels/joystickInput/localizedText/menuPanels/phaseFlow/progress/saveFormat/saveZone/touchLayout）皆有測試；dockNavigation 5 case、menuPanels 6 case 覆蓋分組/路由鄰居/面板開合；其餘 .tsx 為 React 元件，依賴引擎與道具建構測試，不另設 headless 渲染測試。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 105（real 01:24 HKT，elapsed 2h27m，剩約 4h33m）backlog 分類複審

- 觀察：代碼待修各項皆有前置閘：filesCollected 嚴格驗證＝相容政策定案；三 lifecycle 守門＝需手勢旗標架構；legacy 寫前正規化＝存檔政策；detailDressing 密度倍率＝場景平衡取捨；Z29 predicate＝流程切片協調。存檔覆蓋/刪除兩段式 inline 確認已在 Section 1 落地（SaveProgressDrawer confirm 狀態＋計時器），backlog 該條為舊記。
- 方案：本節無程式改動；不碰 policy/架構/設計閘後項目。
- 實作：檢查點。
- 自檢：598 測全綠。

## Section 106（real 01:26 HKT，elapsed 2h29m，剩約 4h31m）細節預算與音訊資產核對

- 觀察：detailDressing 各迴圈計數來自 getZoneDetailBudget（qualityConfig 已守門測試），分母 `Math.max(1, n)`、跨度 `Math.max(0.6/0.8, span-…)` 保底，無 NaN/零尺寸路徑。bgm 目錄 14 件（11 主題＋death/trueEnding sting＋08_A；08_B/C 為未接線孤兒未動），audio 根目錄 2 條卡帶；與 14 預載斷言、27 BGM 測試一致。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：598 測全綠。







## Section 107（resume 08:41 HKT，anchor 22:57:13 已過 7h 目標 05:57:13，elapsed 約 9h44m）回歸基線複核

- 觀察：裝置切換回 Desktop 後重連 vm 工作副本；先複核基線再動工。
- 方案：僅回歸驗證，不新增未經守門的改動；待辦仍受真機驗證／政策前置閘保護。
- 實作：`npx tsc --noEmit` 0 錯；全量 598 測試全綠；`/7201map/` 與 root 雙 base build 成功。版本維持 vdb 0.34 / 0.34.0，未 commit／未推送／未改 public。
- 自檢：基線穩定，無殘留 probe 腳本。

## Section 108（08:43 HKT）vdb 0.34 來源快照打包

- 觀察：基線回歸通過後，產生本機同步用來源快照；node_modules 為指向 v4 的 symlink、dist 為建構產物，皆不進包；reference 大圖目錄（screens/teaser/monsters/props）沿用舊 src.zip 慣例排除，保留 34 份 reference Markdown 記事與 horror-wip 程式碼。
- 方案：ZIP 放主 chats 目錄，不含遠端推送／public 改動。
- 實作：`7201map-vdb0.34-src.zip`，39M／235 檔；src 160、reference md 34、public 25；已核對無 node_modules/dist/大圖目錄進包。
- 自檢：包內排除項確認；v5 工作副本 tsc 0 錯、598 測全綠、雙 build 成功。

## Section 109（08:56 HKT）怪物落點座標與朝向鎖定測試

- 觀察：既有 creatureTargetsZones 測試覆蓋落點區域、id、label、互動圖層、掛載、與道具鏈分離、spec 對齊與可達性，但未斷言四畸變體的本機座標與面朝 yaw；設計鎖座標（muwen Z07 (-6.9,-5.5) π/2−0.35、gongzhan Z11 (-8.0,1.12) π+0.18、qixun Z15 (-7.4,-4.7) π/2−0.25、luoyu Z18 (-8.4,-6.6) π/2+0.30）只存在於 builders 常數，漂移無測試攔截。
- 方案：在 creatureTargetsZones.test.ts 新增一個 case，逐區構建並斷定 group 本機 position.x/z/y=0 與 rotation.y 符合鎖定值，容差 1e-6；生產碼未改動。
- 實作：1 個落點＋朝向 case 落地。
- 自檢：tsc 0 錯；全量 599 測試全綠（598→599）。

## Section 110（08:58 HKT）道具檢視鏈與雙 build 複核

- 觀察：六件道具分佈 Z01／Z23／Z30，inspectPropsZones 測試覆蓋註冊數、互動圖層 1、hit proxy、spec 區域/標題/脈衝種類對齊；門洞尺寸屬場景視覺幾何，控制器 aperture 已守門。雙 base build 成功。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯；599 測全綠；`/7201map/` 與 root build 成功。

## Section 111（09:00 HKT）腳步合成參數與 Web Audio 包絡守門複掃

- 觀察：`synthesizeFootstepParams` 由 SURFACE_PROFILES 常數導出；gain 夾 0.028..0.18、thumpFreqEnd ≥24、velocityRatio 夾 0..1；duration／filterFreq／filterQ 來自正數常數 profile × 正數 rng 因子。`exponentialRamp` 目標值皆 >0（噪音 0.005/0.004、濾波 ≥420），時間軸 now+duration 恆往未來，無 ≤0 拋錯路徑。
- 方案：無程式改動；AudioContext 路徑 headless 無法實跑，決策層已由腳步測試覆蓋。
- 實作：檢查點。
- 自檢：599 測全綠。

## Section 112（09:02 HKT）構建分發與全區掃描覆蓋複掃

- 觀察：zoneRegistry 對 Z00 藍圖、Z03/Z04 縮放預設、四怪物區與其餘區分發；BUILDERS 記錄由 TypeScript SlotZoneId 約束。doorIntegrity 測試已對 ZONE_MAP 全區（除 Z00）在 F0／A 兩預設構建，斷定門洞朝向/貼牆/鏤空/無阻擋；即全區構建拋錯與門洞退化已被掃描覆蓋，不另重複註冊覆蓋測試。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：599 測全綠。

## Section 113（09:03 HKT）設定正規化與寫前守門複掃

- 觀察：`normalizeSettings` 對 quality 列舉、bgm/sfx 音量夾 0..1、滑鼠/觸控靈敏度夾 0.2..2、布林欄位型別強制、handedness 列舉，未知鍵丟棄；`persistSettings` 寫前先 normalize（與 legacy persistSaveState 未正規化形成對比，settings 路徑已閉環）。loadSettings try/catch 回預設。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯；599 測全綠。

## Section 114（09:05 HKT）解謎引擎狀態守門複掃

- 觀察：`normalizeSaveState` 用 PUZZLE_DEFINITIONS 有效集合過濾解謎、ZONE_MAP 過濾區域；`normalizeStringList` 非字串過濾＋穩定去重；`normalizeLoopLevel` 非整數/NaN 回第 1 週、越界夾 1..5；58 個解謎引擎測試覆蓋。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：599 測全綠。

## Section 115（09:06 HKT）型別紀律掃描

- 觀察：生產 src（排除測試）零 `as any`、零 `@ts-ignore/@ts-nocheck/@ts-expect-error`；`npx tsc --noEmit` 0 錯，無型別豁免繞過守門。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：599 測全綠。

## Section 116（09:08 HKT）卡帶清單與檔案存在性複掃

- 觀察：`TAPE_FILES` 兩條（tape_01_copy.m4a、tape_01_en_project_mirror.m4a）對應 public/assets/audio/ 實檔；卡帶實體由 cassettePlayers 依區域註冊，播放 URL 走 TAPE_BASE 前綴；BGM 主題／sting／卡帶 14 預載斷言由 27 個 BGM 測試守護。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：599 測全綠。

## Section 117（09:10 HKT）版本 bump vdb 0.34 → 0.35

- 觀察：本切片新增守門／鎖定測試（檔案櫃碰撞盒 4、版本三檔一致性 2、怪物落點座標＋朝向 1），運行時行為不變；三處版本同步規則由 version.test 守護。
- 方案：`src/data/version.ts`（APP_VERSION='vdb 0.35'、SEMVER='0.35.0'）、`package.json` 0.35.0、`metadata.json` vdb 0.35。
- 實作：三檔同步；無測試斷言舊版本號。
- 自檢：tsc 0 錯；599 測全綠；雙 base build 成功。

## Section 118（09:01 HKT）謎題線索鏈資料複掃

- 觀察：CLUE_MAP 記錄六域卷宗與前置線索鏈；puzzleData 16 個測試覆蓋解鎖前置/獎勵標籤。filesCollected 對 CLUE_MAP 嚴格驗證仍屬向前相容政策閘，未動。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：599 測全綠；vdb 0.35 快照已打包交付。

## Section 119（09:03 HKT）App 存檔設定接線與硬編碼 URL 複掃

- 觀察：App settings 初始走 loadSettings，面板 patch 先 normalizeSettings 再 persistSettings；槽位走 loadSaveSlots，舊檔 migrateLegacySave 一次性遷移。src 生產碼零 http/https/github.io 硬編碼位址，資源路徑皆相對。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：599 測全綠。

## Section 120（09:05 HKT）0.35 基線全量回歸鎖定

- 觀察：本切片守門測試與版本同步已落地，需在交付快照前做一次完整回歸。
- 方案：tsc、全量測試、雙 base build 連續通過；不 commit／push／改 public。
- 實作：npx tsc --noEmit（0 錯）；tsx --test 599 全綠；/7201map/ 與 root 雙 build 成功。
- 自檢：基線 vdb 0.35 / 0.35.0 鎖定；ZIP 已交付。待辦（檔案櫃 open mesh 休眠、實機截圖、政策閘項）維持原狀未動。

## Section 121（09:12 HKT）門洞掃覆蓋斷定＋過時區域數註訂正

- 觀察：doorIntegrity 測試標題寫「all 32 zones」，實際迴圈遍歷 ZONE_MAP 全部非藍圖區（36 區），數字為早期過時註記；迴圈雖覆蓋全表，但沒有斷定「確實覆蓋每一區」，日後若漏掉區域不會報錯。
- 方案：標題改為「every non-blueprint zone」；新增 visited 集合，對比 ZONE_MAP 扣除 Z00 的預期集合，deepEqual 鎖定門洞掃描全覆蓋。
- 實作：`src/three/doorIntegrity.test.ts` 加入 visited 追蹤與覆蓋斷言；無生產碼改動。
- 自檢：tsc 0 錯；doorIntegrity 2 例通過；全量 599 測全綠；雙 build 成功。

## Section 122（09:18 HKT）啟用 strict 型別守門

- 觀察：tsconfig 未開 strict；先以 `tsc --strict` 量測，生產＋測試 0 錯誤，代表程式碼已實際滿足嚴格空值/型別紀律，只是編譯器未強制。
- 方案：tsconfig 加入 `"strict": true`，把既有紀律固化為編譯期守門。
- 實作：tsconfig.json；無生產邏輯改動。
- 自檢：tsc 0 錯；599 測全綠；雙 build 成功。

## Section 123（09:24 HKT）清除死碼並啟用未用符號守門

- 觀察：`--noUnusedLocals/--noUnusedParameters` 量測出 20 處未用符號：未用 import（MAX_PITCH、MaterialId、兩處 createInsulatedPipe）、未用內部方法 findCreatureOwner、未用常數 HINGE_CLOSED_AJAR、未用區域 ratio/isSoftwareGl 本體、builder 簽名未用 quality 參數（B4B5 Z14/Z17/Z21、Puzzle Z25/Z26/Z27/Z29）、未用 forEach 索引 idx、detailDressing createWallCrack 未用 mats，以及三處測試殘留未用 import/常數/解構。
- 方案：刪除真正死碼；屬於共享簽名契約、呼叫端仍傳入的參數改名底線前綴（`_quality`/`_mats`/`_isSoftwareGl`）保留 API 形狀；測試殘留一併清除。隨後在 tsconfig 啟用 noUnusedLocals、noUnusedParameters。
- 實作：SceneEngine、LoadingScreen、materials、portalConnector、zonesB2B3、zonesB4B5、zonesPuzzle、detailDressing、propInspections.test、creatureTargetsZones.test、tsconfig.json。
- 自檢：strict＋未用符號旗標下 tsc 0 錯；599 測全綠；雙 build 成功。

## Section 124（09:27 HKT）版本 bump vdb 0.35 → 0.36

- 觀察：strict／未用符號守門落地並清除死碼，屬編譯紀律加固，運行時行為不變。
- 方案：三檔同步 vdb 0.36 / 0.36.0（version.ts、package.json、metadata.json）。
- 實作：版本同步；version.test 斷定三檔一致。
- 自檢：tsc 0 錯；599 測全綠；雙 build 成功。

## Section 125（12:51 HKT）生產碼型別斷言複掃

- 觀察：strict 啟用後複查生產 src 其餘 `as` 斷言，確認無 `as any`、無 ts-ignore；剩餘皆為窄化合法斷言（事件 target Node、activeElement HTMLElement、空 record 初始化、存檔遷移形狀、`in` 運算子收窄）。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：0.36 基線 tsc 0 錯；599 測全綠；雙 build 成功；快照已打包交付。

## Section 126（12:58 MST）擴版指標與相機規格有限性掃描

- 觀察：scaleExpansionData 的 getZoneScaledMetrics／computeScaledCameras 是純數值解析器，先前測試只覆蓋迴圈階梯、固定區判定與子區細分，未對全區×四檔位的尺寸倍率、相機 position/target/fov 做有限值與正當性斷言；NaN／零尺寸／零 FOV／空向量會一路流到引擎。
- 方案：新增兩個 headless 掃描測試，遍歷 ZONE_MAP 全部區×SCALE_ORDER 四檔：metrics 寬高深為有限正數、面積倍率有限正、道具數非負；相機三元組鎖定 main/connection/wall 槽位，position/target 各為有限三向量，fov 有限且落在 (0,120]，標題非空。
- 實作：`src/data/scaleExpansionData.test.ts` 新增 assertFiniteVec3 輔助與兩個掃描測試；無生產碼改動。
- 自檢：tsc 0 錯；擴版測試 6 例通過；全量 601 測全綠；雙 build 成功。

## Section 127（13:00 MST）區域規格內容欄位守門補強

- 觀察：laboratoryData 既有掃描覆蓋唯一 id、雙語提示、連線與材質引用，但 wallsSummary／addedDetails／fogDensity／accentColor／exceptionLight／propCount 未做非空與有限性斷言。
- 方案：在既有 ZONE_MAP 掃描測試補上欄位斷言：牆面摘要與補充細節非空、霧密度有限且非負、強調色與異常燈光標題非空、道具數有限非負。
- 實作：`src/data/laboratoryData.test.ts` 擴充既有測試；無生產碼改動。
- 自檢：tsc 0 錯；全量 601 測全綠；雙 build 成功。

## Section 128（13:02 MST）版本 bump vdb 0.36 → 0.37

- 觀察：擴版指標／相機規格與區域規格欄位守門落地，純測試加固。
- 方案：三檔同步 vdb 0.37 / 0.37.0。
- 實作：version.ts、package.json、metadata.json。
- 自檢：tsc 0 錯；601 測全綠；雙 build 成功。

## Section 129（13:05 MST）EN 提示詞包孤兒反向斷言

- 觀察：既有測試斷定每區／每卡都有 EN 提示，但未反向檢查提示詞包是否存在指向已註銷區域或材料卡的孤兒鍵。
- 方案：新增測試遍歷 ZONE_PROMPTS_EN／MATERIAL_PROMPTS_EN 鍵，斷定全部落在 ZONE_MAP 與材料卡集合內。
- 實作：`src/data/laboratoryData.test.ts`；無生產碼改動。
- 自檢：tsc 0 錯；全量 602 測全綠；雙 build 成功。

## Section 130（13:08 MST）除法分母與臨時檔殘留複掃

- 觀察：逐一檢視生產碼除法候選（控制器推擠、材質正規化、搖桿歸一、進度百分比、擴版網格分割、細裝飾/強化/道具/擴版櫃體格線）。
- 方案：無程式改動；確認每個分母皆有守門（distSq 下限、dist>0、total≤0 回退、Math.max(1,n-1)、固定 dz=1.0 使 hypot≥1）。
- 實作：檢查點；確認 v5 無 probe-*／.orig／.bak 臨時檔殘留。
- 自檢：tsc 0 錯；全量 602 測全綠；雙 build 成功。

## Section 131（13:12 MST）對焦標籤與音效參數守門複掃

- 觀察：dialogFocus 純函式（過濾可聚焦項、Tab/Shift+Tab 環繞、空清單、null 當前項、單候選、清單外焦點）已有完整測試；useDialogFocus 僅把決策委派給該模組。crosshairLabels／inspectLabels 動作標籤與非有限/超計數降階亦有測試。音效主音量有有限性＋0..1 鉗制；步伐合成參數來自 footstepSystem 固定表面預設表，非外部輸入。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯；602 測全綠。

## Section 132（13:16 MST）settings 與 auditPrompt 守門複掃

- 觀察：normalizeSettings 逐欄位型別 coerce、數值 finite＋區間鉗制、布林嚴格判斷、枚舉驗證、未知鍵丟棄；persist 寫前再 normalize。settings.test 覆蓋缺欄/未知鍵/NaN/Infinity/字串布林/非基元/邊界值/round-trip。auditPrompt 組裝器雙語與開關分支亦有測試。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：tsc 0 錯；602 測全綠；雙 build 成功。

## Section 133（13:20 MST）音訊清單與磁碟資產一致性複掃

- 觀察：allAudioUrls 匯總 10 主題＋2 sting＋2 卡帶＝14；bgmManager.test 已斷定 14 計數、每個主題床／sting／卡帶檔存在於磁碟，且孤兒 08_nose_zone_B/C 留在磁碟但未接線。人工複核磁碟：A 主題與兩卡帶皆在，B/C 為記錄在案的孤兒。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：602 測全綠；雙 build 成功。

## Section 134（13:24 MST）謎題引擎狀態守門複掃

- 觀察：puzzleEngine 45+ 測試覆蓋各解謎順序鎖定、前置線索鏈、獎勵唯一授權、未知謎題/線索降階不拋錯、存檔 JSON 正規化、迴圈 1..5 鉗制、檢查 id 池隔離、filesCollected 向前相容保留未知 id、非有限迴圈與非物件根守門。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：602 測全綠。

## Section 135（13:28 MST）開發腳本補齊

- 觀察：package.json 僅有 dev/build/preview/clean/lint（lint 即 tsc），沒有專用 test 與 typecheck 入口；驗證向來直接呼叫 npx tsc／npx tsx。
- 方案：新增 `typecheck`（tsc --noEmit）與 `test`（tsx --test src/**/*.test.ts）腳本；lint 維持 tsc 不變。純開發工具鏈調整，無運行時行為改動。
- 實作：package.json scripts。
- 自檢：npm run typecheck 0 錯；npm run test 602 全綠；雙 build 成功。

## Section 136（13:32 MST）密鑰與環境檔殘留掃描

- 觀察：生產碼關鍵字掃描僅命中遊戲內「secret timber compartment」道具命名，無 api key／secret／token／password／bearer；根目錄僅 `.env.example` 占位 APP_URL，gitignore 排除 `.env*` 但保留 example。
- 方案：無程式改動。
- 實作：檢查點。
- 自檢：無憑證殘留；602 測全綠。

## Section 137（13:35 MST）交付快照與工作樹一致性核對

- 觀察：需確認刷新後的 0.37 ZIP 與 v5 工作副本檔案集一致，且未打包 node_modules/dist/build/coverage/.git/.aistudio/日誌/真實 .env。
- 方案：比對 zip 名單與排除規則下的工作樹檔案；唯一差異為 zip 保留目錄條目，檔案層無缺漏或多餘；洩漏掃描僅見預期保留的 `.env.example`。
- 實作：檢查點。
- 自檢：tsc 0 錯；602 測全綠；快照與工作副本一致。

## Section 138（23:36 HKT）存檔 puzzlesSolved 重複 id 正規化

- 觀察：`normalizeSaveState` 對 `puzzlesSolved` 只做定義表校驗，未像 `filesCollected`／`heardMonologues`／兩份 inspection 清單那樣 first-wins 穩定去重；腐損或手改 localStorage 若帶重複 id，已解謎計數直接取 `length` 渲染，會使主線進度（n/9）膨脹。正常遊玩流程有 `already_solved` 守衛不會產生重複，屬低 severity 正規化層漏洞，非執行期崩潰。
- 方案：在定義表校驗之後追加 first-occurrence-wins 去重，策略與其餘四份持久化 id 清單一致；只剔除完全相同的重複有效 id，未知／無效 id 的既有過濾行為不變，不剝離任何向前相容欄位。
- 實作：`src/data/puzzleEngine.ts`（124–135）；補 4 筆測試（重複有效 id 去重、round-trip 後還原去重、無 window 全域降為初始 no-op、初始主線狀態全零）。
- 自檢：tsc 0 錯；本分區測試全綠；全量 628 測全綠。

## Section 139（23:36 HKT）portalAlignment 角度與過門非有限守門

- 觀察：`normalizeAngle(±Infinity)` 時 `while (a > π)` 永遠成立造成無窮迴圈，`NaN` 會穿透旋學計算；`detectPortalThresholdCrossing` 對玩家座標與 threshold depth 未先守門，腐損輸入可能註冊幻影過門。
- 方案：非有限角度退化為零航向；非有限座標回 `null`（仍在室內）；非有限 depth 退回預設 `PORTAL_CROSS_DEPTH`。純數學、無副作用，不改既有有限輸入結果。
- 實作：`src/three/portalAlignment.ts`（24–30、222–231）；補 2 筆測試（非有限角度不迴圈不洩 NaN、過門偵測拒絕非有限座標與腐損 depth）。
- 自檢：tsc 0 錯；本分區測試全綠；全量 628 測全綠。

## Section 140（23:36 HKT）footstepSystem 未知地面型別與狀態累計守門

- 觀察：`synthesizeFootstepParams` 對未知 `surface` 查無 `SURFACE_PROFILES` 條目時 `profile` 為 `undefined`，讀 `profile.gainMul` 拋 `TypeError`；`stepFootstepTracker` 外部傳入非有限 `distanceAccum/cooldownSec` 會把 NaN/Infinity 帶進下一段步伐累計。
- 方案：未知地面降為混凝土音色檔（`SURFACE_PROFILES.concrete`，輸出 `surface` 標籤仍原樣回傳）；非有限／負值的累計與冷卻先正規化為 0 基準再參與衰減累加，不變更節奏與觸發規則。
- 實作：`src/three/footstepSystem.ts`（271、336–342）；補 2 筆測試（未知地面降混凝土且參數有限、追蹤器正規化非有限累計與冷卻不洩 NaN）。
- 自檢：tsc 0 錯；本分區測試全綠；全量 628 測全綠。

## Section 141（23:36 HKT）firstPersonController 視角與門尋找非有限守門

- 觀察：`applyLookDelta` 的 `dx/dy` 非有限時 `yaw - dx*s` 傳播 NaN，heading/pitch 非有限亦未守；`findNearestPortalInReach` 姿勢／朝向／門錨點非有限時距離與 dot 評分帶 NaN，可能誤選或漏判。
- 方案：非有限 dx/dy/yaw/pitch 視為 0；姿勢或朝向非有限回 `null`，錨點非有限的入口跳過；`maxDistance` 非有限／非正退回預設 2.35。不改達成／面向門檻規則與靈敏度、pitch 鉗制。
- 實作：`src/three/firstPersonController.ts`（132–142）與門尋找守門；補 2 筆測試（視角增量拒絕非有限且不洩 NaN、門尋找退化非有限姿勢／朝向為 null 不做 NaN 評分）。
- 自檢：tsc 0 錯；本分區測試全綠；全量 628 測全綠。

## Section 142（23:36 HKT）資料一致性與 i18n 反向孤兒／邊界加固測試

- 觀察：既有測試斷定每區／每卡有 EN 提示，但未系統性反向檢查提示詞包孤兒鍵、PBR 數值區間、攝影機 rig 槽位與 finite、謎題節點枚舉、子區網格槽位、恐怖房物理區間等；本次複掃全部通過，未發現重複 id、斷鏈或缺欄位導致的崩潰風險，故無生產碼資料修復。
- 方案：以純讀取斷言補強邊界與引用完整性：材質卡 PBR／hex swatch／EN 包、區域攝影機 triple 槽位、連線標籤／門型、區域材質清單去重與幾何表一一對應、謎題節點與線索枚舉、內白／道具／生物區間、規模子區槽位與尺寸、恐怖房數值範圍、端到端材料引用解析。
- 實作：`laboratoryData.test.ts`／`puzzleData.test.ts`／`scaleExpansionData.test.ts`／`horrorRoomSpecs.test.ts`／`auditPrompt.test.ts`，共 11 筆純測試；無生產原始碼改動。
- 自檢：tsc 0 錯；本分區 93 測全綠；全量 628 測全綠。

## Section 143（23:36 HKT）在案待辦評估與保留結論

- 觀察：逐項評估政策閘項在 headless／型別／資料層可否安全落地。
- 方案與結論：
  1. `persistSaveState` 寫前正規化：**不落地**。唯一呼叫點的狀態來自引擎轉移結果或已讀檔正規化的槽位；既有「讀時正規化、寫入保持原樣」是舊版單槽 v3 路徑刻意保留的向前相容縫，寫前正規化會剝離未知未來欄位。
  2. `filesCollected` 對 `CLUE_MAP` 嚴格驗證：**保留現設計**。未知／退休線索碼刻意保留供舊存檔向前相容，已有測試斷言保留並去重，未發現漏洞。
  3. Z29 五週目 predicate：純資料層解鎖條件＝已解 Z29；`normalizeLoopLevel` 1..5 鉗制與讀檔閘正確，未臆造結局返回 menu 邊，`phaseFlow` 所有返回 menu 邊維持非法。
  4. detailDressing papers/rubble/scuffs：**未改 mesh 數量**。三者已在 `getZoneDetailBudget` 走 `qp.clutterMultiplier`（standard 1.0／high 1.75／ultra 2.55）隨 tier 遞增；碎屑密度屬視覺／效能項，無真機不做數量調整宣稱。
  5. lifecycle 三純守門接線：`shouldSuspendPlaybackOnHidden`／`shouldAdvanceAnimation` 已接 SceneEngine；`shouldClearInputOnBlur`、`autoplayGestureGate`、`shouldResumePlaybackOnVisible` 尚未接入真實事件訊號，屬執行期整合，本無 WebGL 環境不動。
- 實作：評估記錄；無程式改動。
- 自檢：tsc 0 錯；全量 628 測全綠；雙 base build 成功。

## Section 144（23:36 HKT）版本同步與交付快照核對

- 觀察：本輪含 1 筆存檔正規化修復、6 筆純函式防禦守門、26 筆新增測試，屬實質變更，依切片慣例由 vdb 0.37／0.37.0 小幅升至 vdb 0.38／0.38.0。
- 方案：三檔同步——`src/data/version.ts`（APP_VERSION／APP_VERSION_SEMVER）、`package.json` version、`metadata.json` version；`version.test` 斷定三檔一致。
- 實作：版本三檔同步；未 commit／push／deploy，未動 `public/`、`node_modules`（symlink）、設計鎖值與 BGM 14 件預載計數。
- 自檢：tsc 0 錯；version.test 2 筆全綠；全量 628 測全綠；雙 base build 成功。

## Section 145（19:02 HKT）minimap 世界座標非有限守門

- 觀察：`projectWorldToMinimap` 原先直接把輸入 x/z 帶進 `origin + coord*scale` 再做邊界鉗制；`Math.min(邊界, NaN)` 得 NaN、`Math.max(6, NaN)` 仍為 NaN，非有限座標會輸出 NaN 地圖座標。同檔 `computePlayerHeadingDeg` 已有 finite 守門，投影入口缺對稱守門。
- 方案：投影前先把非有限 x/z 歸零（映射到地圖中心），其餘有限輸入結果不變；輸出保證有限。
- 實作：`src/three/minimapModel.ts`（117–128）；補 1 筆測試（非有限世界座標退化到投影中心、不輸出 NaN）。
- 自檢：tsc 0 錯；本分區測試全綠；全量 646 測全綠。

## Section 146（19:02 HKT）zoneRegistry 註冊表覆蓋完整性測試

- 觀察：`BUILDERS` 為編期 `Record<SlotZoneId, ZoneBuilder>`，型別層面保證鍵齊全，但缺執行期斷言覆蓋範圍與排除清單；新增 ZoneId 若遺漏註冊，過往只能在 runtime 建圖時發現。
- 方案：唯讀匯出 `SLOT_ZONE_IDS`（由 `BUILDERS` keys 派生），新增測試斷定：每個 slot id 皆在 `ZONE_MAP`、記錄覆蓋恰為非直接呼叫區域且無重複、Z00/Z03/Z04 三個直接呼叫建構器排除在通用 slot 外。無行為變更、不改註冊表內容。
- 實作：`src/three/zoneRegistry.ts:73`；新建 `src/three/zoneRegistry.test.ts`（3 筆）。
- 自檢：tsc 0 錯；註冊表測試全綠；全量 646 測全綠。

## Section 147（19:02 HKT）UI 導航與搖桿純模組退化守門

- 觀察：`groupZonesByFloor` 未對非陣列輸入守門，null/undefined/腐損值會在 `.filter` 拋錯；`sprintThreshold` 非有限或越界（<0 或 >1）會讓疾跑 detent 常開或永不觸發；`useDialogFocus` 的 `onCloseRef.current()` 在回呼退化為 undefined 時會拋錯。
- 方案：`groupZonesByFloor` 非陣列降級為空樓層群組（有效陣列行為不變）；threshold 非有限回預設 0.82 並鉗制 [0,1]；關閉回呼改可選呼叫 `onCloseRef.current?.()`。
- 實作：`src/components/dockNavigation.ts:40-47`、`src/components/joystickInput.ts:52-56`、`src/components/useDialogFocus.ts:46`；補 3 筆測試（nullish/非陣列降空群組、threshold >1 鉗到 1、<0 鉗到 0）。
- 自檢：tsc 0 錯；本分區純模組 17 測全綠；全量 646 測全綠。

## Section 148（19:02 HKT）loopLevel 非有限穿透與生物頭徑未知標籤守門

- 觀察：`resolveLoopAtmosphereScalars` 原先 `Math.max(1, Math.min(5, loopLevel))`，NaN/±Infinity 會讓兩端 clamp 皆回 NaN，導出的霧密度與環境光強度變 NaN 寫進 `FogExp2` 與環境光；同模組 `resolveLoopFogTintDrift` 已有 typeof/finite 守門，scalars 側不一致。另 `clampHeadRadius` 對未註冊 kind 直接解構 `b.headRadius`，查表失敗時拋 TypeError，與 `isWithinShapeBounds` 的 `if (!b) return false` 不對稱。
- 方案：scalars 側 level 改 typeof + finite 守門、`Math.trunc` 後 clamp 1..5，非有限回退 level 1；頭徑查表失敗回傳中性半徑 0.15（落在四種 kind 視窗 [0.12,0.18]/[0.13,0.21]/[0.14,0.22] 內），非有限半徑回該 kind 最小值。
- 實作：`src/three/zoneLighting.ts:105-110`、`src/three/creatureShape.ts:123-125`；補 3 筆測試（非有限 loop 降 level-1 無 NaN、非整數 loop 先截斷再爬霧曲線、未知 kind 頭徑退化中性半徑不拋錯）。
- 自檢：tsc 0 錯；本分區測試全綠；全量 646 測全綠。

## Section 149（19:02 HKT）其餘互動/道具/門/材質/背景模組複掃結論

- 觀察：第二輪擴掃生物參數與姿態、檢查道具、卡帶播放器、門動畫/門洞、喚醒姿態、檔案櫃碰撞、道具擺設、材質庫、畫布產生器、選單背景參數、小地圖模型、擴版器、強化節點等純邏輯。
- 方案與結論：已確認既有守門完好——elapsed/phase/振幅非有限歸零或回預設、未知 preset/kind/tint/mode 有回退、除零以 `Math.max(1, n-1)` 或固定分母守衛、collider 列表 nullish 守衛、卡帶解監聽清三表、門動畫 blend 截斷、畫布尺寸鉗 64..1024、接觸陰影 opacity 鉗 0.1..0.8。無需生產碼改動。
- 實作：補 7 筆純測試（檔案櫃 null zone 降空列表並清空複用 out 陣列、卡帶開關翻狀態並同步燈號且缺燈材質安全、畫布產生器非有限/非正尺寸回安全尺寸、未知 terrazzo tint 與 CRT mode 回預設、每張已知材質 id 走 2D stub、未知材質 id 降級、背景參數退化輸入）。
- 自檢：tsc 0 錯；全量 646 測全綠；雙 base build 成功。

## Section 150（19:02 HKT）第二輪待辦保留與版本同步

- 觀察：需 GPU／瀏覽器事件迴圈／canvas 2D 像素驗證的項本環境不落地；政策閘項維持第一輪結論。
- 保留待辦：SettingsDrawer 滑桿本機鉗制（依賴 settings 正規化與 range 原生約束，待瀏覽器拖拽覆核）；canvas builder 繪製路徑未貫穿 safeSize（Infinity 尺寸理論空白貼圖，需真實 2D 像素驗證）；menuBackdrop 霧/光/塵透明度未顯式 [0,1] 鉗制（常數振幅保證落區間，待實測）；scaleExpander 內部 PlacementTracker/isClearOfPartitions 未導出測試；lifecycle 守門接真實事件訊號、persistSaveState 寫前正規化、filesCollected 嚴格 CLUE_MAP 過濾、Z29 五週目 predicate、孤兒音訊取捨、完整 i18n EN 維持原狀。
- 版本：本輪含 5 筆純守門修復、1 筆唯讀匯出、18 筆新增測試，屬實質變更，三檔同步由 vdb 0.38／0.38.0 升至 vdb 0.39／0.39.0。
- 實作：版本三檔同步；未 commit／push／deploy，未動 `public/`、`node_modules`（symlink）、設計鎖值、BGM 14 件預載與孤兒 08_nose_zone_B/C。
- 自檢：tsc 0 錯；version.test 2 筆全綠；全量 646 測全綠；雙 base build 成功。

## Section 151（19:21 HKT）畫布尺寸 safeSize 貫穿材質卡與牆面 builder

- 觀察：`createCanvas` 已把尺寸解析成 safeSize（finite 且 >0 → round 後鉗 64..1024，否則 512），但 `drawMaterialCardCanvas` 12 個材質分支與 `materialCanvasBuilders` 24 個 `make*Canvas` 的繪製數學（fillRect、splitY、step、tileW、third、迴圈步長、rng()*size、漸層座標、巢狀呼叫）仍用原始 `size`。size=0 時部分格線迴圈步長為 0 會無窮掛起；NaN／Infinity 讓座標與尺寸退化。
- 方案：抽出純函式 `resolveCanvasSize(size)`（規則同既有 safeSize），`createCanvas` 改用它；`drawMaterialCardCanvas` 與每個 builder 開頭解析一次 `safeSize`，後續繪製數學全部改用 `safeSize`。有效尺寸（160／384）經 `Math.round` 後不變，顏色、比例、固定像素邊距、種子等設計鎖值未動。
- 實作：`src/three/materialCardCanvas.ts`、`src/three/materialCanvasBuilders.ts`；補 4 筆測試（resolveCanvasSize 規則表、12 材質＋未知 id 退化尺寸不拋錯不掛起且在安全帶、25 單畫布＋雙畫布 builder 退化矩陣、有效 160/384 尺寸精確保留）。
- 自檢：tsc 0 錯；本分區 17 測全綠；全量 657 測全綠。

## Section 152（19:21 HKT）擴版放置追蹤器非有限／反向矩形守門

- 觀察：`scaleExpander` 內部 `PlacementTracker.canPlace` 對非有限中心／半尺寸無守門；NaN 參與 AABB 與 bounds 比較恆為 false，會繞過重疊與邊界檢查誤判「可放置」；負半尺寸會產生反向 AABB。
- 方案：新增純守門 `isValidPlacementRect`（finite 且 hw/hd ≥ 0）與 `isValidBoundsRect`（bounds finite 正向，undefined 視為無邊界）；`canPlace` 先過兩道守門再做 AABB／bounds 判定；`tryPlace` 維持成功才 `reserve`。`PlacementTracker` 匯出供 headless 測試；未重構內部配置流程，既有 `reserve` 呼叫點與參數不變。
- 實作：`src/three/scaleExpander.ts`；新建 `src/three/scaleExpander.test.ts`，補 6 筆測試（非有限／反向矩形拒絕、離散 AABB 接受與重疊拒絕、bounds 內外各側判定、tryPlace 失敗不預約、非有限 bounds 拒絕、零半尺寸點矩形可放入）。
- 自檢：tsc 0 錯；本分區測試全綠；全量 657 測全綠。

## Section 153（19:21 HKT）選單背景霧／光／塵透明度顯式 [0,1] 鉗制

- 觀察：`menuBackdrop` 霧平面、遠景光圈、塵霾三處 `mat.opacity` 寫入原先只靠振幅常數保證落 [0,1]，無防禦層；非有限振幅基值或未來常數漂移可能讓透明度超出合法區間。
- 方案：新增本地 `clamp01`（非 finite 歸 0，再夾 [0,1]），三處 opacity 寫入包夾；不變動既有振幅常數與視覺鎖（環境光／主光／輔光／房間尺寸）。
- 實作：`src/three/menuBackdrop.ts`（302／309／314）；補 1 筆測試（120 幀運動週期掃描所有 transparent 材質，逐筆斷言 opacity ∈ [0,1]）。
- 自檢：tsc 0 錯；背景測試全綠；全量 657 測全綠。

## Section 154（19:21 HKT）建構器／道具／生物／強化／引擎純邏輯複掃結論

- 觀察：第三輪擴掃 builders 全部、props、creatures、enhancements、SceneEngine 純決策路徑的尺寸／座標／半尺寸／節點數／除零／未知枚舉回退。
- 方案與結論：已確認既有守門完好——手臂分段 limbSegments ∈ {1,2,3} 除零安全；呼吸／搖擺振幅夾到上限；門寬高與貨架／橫帶／終端按鈕除數皆有 `Math.max` 下限；文件位置 clamp 到縮放後房間 bounds；引擎 delta 夾 [0.001,0.1]、elapsed/ratio/音量/scale 皆有 finite 守門；樓梯飛行段與步數為固定常數。無需生產碼改動。
- 實作：排查記錄；未新增生產行為。
- 自檢：tsc 0 錯；全量 657 測全綠；雙 base build 成功。

## Section 155（19:21 HKT）上輪待辦評估與版本同步

- 觀察：逐項複核第二輪記下的可繼續評估項。
- 結論：
  1. SettingsDrawer 滑桿本機鉗制：**無需改動**。`updateSettings` 在 setState 與 persist 前已 `normalizeSettings`（finiteNumber 回退＋區間鉗制），滑桿原始值進記憶體狀態前即被收斂；range input 原生 min/max/step 約束兜底。
  2. canvas builder 貫穿 safeSize：已於 Section 151 落地。
  3. 背景霧／光／塵透明度 [0,1] 鉗制：已於 Section 153 落地。
  4. scaleExpander 放置追蹤器抽純函式測試：已於 Section 152 落地。
- 保留待辦（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈驗證）：addNoise 內部 size 未做 64..1024 上下鉗（外部已傳 safeSize，僅超大緩衝理論項）；builders／props／creatures／enhancements 的 Geometry／Material／實例網格／光源／traverse 可見性；SceneEngine 渲染迴圈、碰撞、PMREM 環境貼圖、軟體 GL 偵測；長時間幀數／VRAM。政策閘項（persistSaveState 寫前正規化、filesCollected 嚴格 CLUE_MAP 過濾、Z29 五週目 predicate、lifecycle 守門接真實事件、i18n EN、孤兒音訊取捨）維持原狀。
- 版本：本輪含畫布尺寸貫穿、放置追蹤器守門、背景透明度鉗制三類實質改動與 11 筆新增測試，三檔同步由 vdb 0.39／0.39.0 升至 vdb 0.40／0.40.0。
- 實作：版本三檔同步；未 commit／push／deploy，未動 `public/`、`node_modules`（symlink）、設計鎖值、BGM 14 件預載與孤兒 08_nose_zone_B/C。
- 自檢：tsc 0 錯；version.test 2 筆全綠；全量 657 測全綠；雙 base build 成功。

## Section 156（第四輪）addNoise 緩衝尺寸改走 resolveCanvasSize 安全帶

- 觀察：上一輪已抽出純函式 `resolveCanvasSize(size)`（finite 且 >0 → round 後鉗 64..1024，否則 512），`createCanvas`、12 張材質卡與 24 個 builder 的繪製數學均改用 `safeSize`；但 `addNoise(ctx, size, amount, seed)` 內部仍只做 `finite>0 → Math.round(size)`，未套用 64..1024 上下鉗。外部呼叫雖已傳 `safeSize`，超大／超小直接傳入時 ImageData 緩衝會落在安全帶外（理論記憶體／尺寸異常項）。
- 方案：`addNoise` 尺寸解析改為呼叫既有 `resolveCanvasSize(size)` 取得 `safeSize`；保留 `amount` 的退化保護（finite 且 >0 否則 0）與像素 0..255 夾制；有效範圍內尺寸行為不變。顏色、比例、固定像素邊距、種子等設計鎖值未動。
- 複掃結論：兩檔繪製數學（fillRect／strokeRect／座標／step／third／tileW／rows／漸層／rng()*safeSize／巢狀 `addNoise` 與巢狀 `drawMaterialCardCanvas` 呼叫）已全部走 `safeSize`，無殘留直接引用原始 `size` 的分支。
- 實作：`src/three/materialCardCanvas.ts`（`addNoise` 尺寸守門）；`src/three/materialCardCanvas.test.ts` 補 1 筆 headless 測試「addNoise clamps degenerate and out-of-range sizes into the 64..1024 safe band without throwing」，覆蓋 0／負／NaN／Infinity／5000／10 退化矩陣並斷言緩衝寬高在 64..1024 且為正方形，另驗證帶內 256 尺寸保留；沿用 node:test + node:assert/strict 既有 stub 慣例，無像素比對斷言。
- 待辦（需 canvas 2D 像素／WebGL／事件迴圈驗證，本環境 ctx 為 no-op stub，不硬做）：builders／props／creatures／enhancements 的 Geometry／Material／實例網格／光源／traverse 可見性；SceneEngine 渲染迴圈、碰撞、PMREM 環境貼圖、軟體 GL 偵測；長時間幀數／VRAM。政策閘項維持原狀。
- 版本：本切片守門硬化併入第四輪統一版本同步（見 Section 162），不在切片內單獨 bump。
- 自檢：tsc 0 錯；本分區測試全綠；全量測試無連帶回歸；雙 base build 成功。未 commit／push／deploy，未動 `public/`、`node_modules`（symlink）、BGM 14 件預載與孤兒 08_nose_zone_B/C。

## Section 157（第四輪）起點基線回歸

- 觀察：接手工作副本 `7201map-v5`（同層 `7201map/` 鏡像禁止碰；`node_modules` 為 symlink，未刪除、未 install／rebuild）。
- 回歸命令與結果：`npx tsc --noEmit` 0 診斷；`npx tsx --test "src/**/*.test.ts"` 657 測全綠、0 失敗；`VITE_BASE=/7201map/ npx vite build` 與 root base `npx vite build` 雙 build 成功。
- 紀律確認：生產 src 零 `as any`、零 `: any`、零 `@ts-ignore/@ts-nocheck/@ts-expect-error`；未 commit／push／deploy；未改 `public/`（含 14 件 BGM 預載與孤兒 08_nose_zone_B/C）；未碰 GLB／3D 生成與真機 GPU／VRAM／幀數宣稱；政策閘項與設計鎖值維持原狀。

## Section 158（第四輪）叢集 A：three 互動／生物純邏輯守門硬化

- 觀察：逐檔掃描 archiveCabinets／interactionTargets／rayHitTarget／inspectProps／creatures／creatureShape／creatureParams／crosshairLabels／detailDressing／wakePose／soundEffects／resourceOwnership／instanceDisposal／enhancements 的 headless 可判定缺口。
- 落地修復（皆為純函式守門，不改 Geometry／Material／實例網格／光源／事件迴圈行為）：
  1. `src/three/creatureParams.ts`
     - `computeBreath`：振幅非有限（NaN／±Infinity）或 ≤0 直接回 0；頻率非有限或非正回退常數 `BREATH_FREQ`，避免 NaN 穿過 clamp 輸出。
     - `computeSway`：同樣對振幅／頻率做有限性守門，頻率回退 `SWAY_FREQ`；相位既有守門保留。
  2. `src/three/interactionTargets.ts`
     - `candidatePriority`：顯式 `priority` 非有限時不參與數值比較，回退該 kind 預設優先權，避免 NaN 破壞排序與比較。
     - `isCandidatePickable`：`maxAngle` 非有限時不套用視錐角閘（reach／visible 守門仍生效），避免 NaN 上限讓離錐候選誤通過。
- 補測試（node:test + node:assert/strict，無 approximately 容差寫法）：
  - `src/three/creatureParams.test.ts`：新增「non-finite amplitude or frequency degrades to a zero safe frame without NaN」，覆蓋 NaN／Infinity 振幅與頻率退化矩陣，斷言輸出 0 或有限且夾在振幅內。
  - `src/three/interactionTargets.test.ts`：新增「treats a non-finite explicit priority override as the kind default」（NaN／±Infinity 覆蓋權重不救場）；新增「a non-finite maxAngle does not bypass the reach / visibility gates」（壞錐角不繞過可達性／可見性閘）。
- 複掃結論：rayHitTarget 距離／目標有限性既有守門完好；crosshairLabels／wakePose／instanceDisposal／resourceOwnership 純決策路徑無新缺口；soundEffects 依賴 WebAudio 上下文，headless 已回 null，音效參數由 footstepSystem 守門；inspectProps／creatures 的 kind 索引為編型聯合別名，未知 kind 於編譯期不可達（詳 Section 161）。

## Section 159（第四輪）叢集 B：portal／zone／設定守門純函式硬化

- 觀察：掃描 zoneRegistry／portalConsistency／portalApertures／portalAnimation／reducedMotion／qualityConfig／menuBackdropParams／seedRng／scaleExpander／zoneLighting／minimapModel／portalAlignment／portalConnector／firstPersonController／footstepSystem。
- 落地修復：
  1. `src/three/portalConsistency.ts`
     - `validatePortalGeometry`：新增 aperture 寬高非有限判定（`non-finite aperture dimension`）；非有限時跳過信封區間比較，避免 NaN 寬高滑過上下限檢查。
     - `findOverlappingPortals`：`gapMargin` 非有限或負值歸零；寬度／橫向座標非有限的入口不進入重疊掃描；gap 非有限不記為碰撞，避免 NaN AABB 污染配對。
  2. `src/three/portalAlignment.ts`
     - `rotateVecY`：角度非有限時視為零旋轉，回傳原向量分量，避免 cos／sin 注入 NaN。
  3. `src/three/firstPersonController.ts`
     - `computeYawPitchFromLook`：起點／目標端點任一非有限時回退中立朝向 `{ yaw: 0, pitch: 0 }`，避免 dx／dy／dz 與 atan2 產出 NaN 姿態。
  4. `src/three/scaleExpander.ts`
     - `PlacementTracker.reserve`：與 `canPlace` 共用 `isValidPlacementRect` 守門；非有限／負半尺寸／倒置 AABB 不推入重疊清單。內部既有常數呼叫行為不變。
  5. `src/three/menuBackdropParams.ts`
     - `computeCameraDrift`：漂移振幅非有限或 ≤0 回零向量；振幅上限收斂到硬上限 `MAX_DRIFT`。
     - `computeSwayAngle`：搖擺振幅同樣有限性守門，上限收斂到 `MAX_SWAY`。
     - `computeTubeIntensity`：`stableBase` 非有限回退 0.32；`flickerBase`／`flickerAmplitude` 非有限分別回退 0／0 並夾 [0,1]，避免 NaN 亮度穿過 clamp。
- 補測試：
  - `src/three/portalConsistency.test.ts`：新增「flags non-finite aperture dimensions instead of letting them slip the envelope check」；新增「drops corrupt apertures from the overlap sweep and tolerates a non-finite margin」。
  - `src/three/portalAlignment.test.ts`：新增「rotateVecY leaves the vector untouched for a non-finite angle」。
  - `src/three/firstPersonController.test.ts`：新增「computeYawPitchFromLook degrades to a neutral heading on non-finite endpoints」。
  - `src/three/scaleExpander.test.ts`：新增「reserve drops non-finite or inverted rectangles instead of corrupting the overlap list」。
  - `src/three/menuBackdropParams.test.ts`：新增「non-finite amplitudes and brightness bases degrade to a safe finite frame」，另驗超上限振幅被夾回硬運動上限。
- 複掃結論：zoneRegistry 建造器索引編型閉合；portalApertures／portalAnimation 的 progress 非有限分支安全退化；reducedMotion／qualityConfig／seedRng／zoneLighting／minimapModel／portalConnector 既有 finite／回退守門完好；portalConnector 幾何開挖為 Object3D／WebGL 路徑，未改行為。

## Section 160（第四輪）叢集 C：components／data 純 helper 守門硬化

- 觀察：掃描 joystickInput／dockNavigation／phaseFlow／progress／menuPanels／touchLayout／inspectLabels／localizedText／saveFormat／saveZone／dialogFocus／useDialogFocus 與 data 下 settings／puzzleEngine／saveSlots／scaleExpansionData。
- 落地修復：
  1. `src/data/scaleExpansionData.ts`
     - `getLoopDefaultScale`：`loopLevel` 非有限時回退基線 `F0`，避免 NaN 落到預設 `C` 擴版。
  2. `src/data/puzzleEngine.ts`
     - `interactWithPuzzleNode`：`puzzleStepProgress[puzzleId]` 非陣列時按空清單處理，避免腐壞存檔的非陣列進度觸發 `.includes` 拋錯。`filesCollected` 於載入正規化保證為陣列，未額外改動。
  3. `src/components/saveFormat.ts`
     - `formatSaveTimestamp`：`new Date(ts)` 為 Invalid Date（有限但超出 Date 可解析範圍）時回退 em dash，避免渲染 `NaN/NaN`。
  4. `src/three/footstepSystem.ts`（純排程／合成參數，非 WebAudio 播放路徑）
     - `synthesizeFootstepParams`：`stepIndex` 非有限／非整數／負值歸零，左右腳退化到 left 安全幀。
     - `stepFootstepTracker`：腐壞狀態的 `stepIndex` 同樣正規化為非負整數；觸發後遞增基於安全索引，不把 NaN 帶入下一步。
- 補測試：
  - `src/data/scaleExpansionData.test.ts`：既有「maps loop level to the preset ladder」補 NaN／±Infinity 回退 F0 斷言。
  - `src/data/puzzleEngine.test.ts`：新增「a non-array saved step progress degrades to an empty list instead of throwing」。
  - `src/components/saveFormat.test.ts`：新增「an out-of-range finite millis value renders the em-dash placeholder」。
  - `src/three/footstepSystem.test.ts`：新增「a non-finite, non-integer or negative step index degrades to the left-foot safe frame」；新增「a corrupt tracker step index resets to a finite sequence on the next trigger」。
- 複掃結論：settings 正規化逐欄 finite／布林／列舉回退完好；saveSlots 條目／schema 版本守門完好；joystickInput 半徑／門檻、dockNavigation 環繞模數、phaseFlow 狀態矩陣未知邊回退、progress 除零與過數鉗制、touchLayout 視圖尺寸、inspectLabels 總數為零、dialogFocus 候選清單守門均無新缺口；saveZone／localizedText 為純型別轉換，無可達退化路徑。

## Section 161（第四輪）已評估不動項與保留待辦

- 編型閉合、編譯期不可達，不硬塞守門：
  1. `inspectProps.ts` `HIT_PROXY` 以 `InspectPropKind` 編型索引；呼叫端傳入字面量 kind，未知 kind 編譯期不可達，執行期無可達腐壞路徑。
  2. `creatures.ts` `CREATURE_MATERIAL_KEYS` 以 `CreatureKind` 編型索引；`switch` 對四種 kind 窮盡，未知 kind 不可達。
  3. 門寬高 NaN／負 count／非整數 seed：上游 metrics 來自常數幾何表，`getZoneScaledMetrics` 與既有 `Math.max` 下限守門閉合；`detailDressing` 的 seed／count 進入 rng 前由 seedRng 正規化，幾何組裝路徑留待 WebGL 驗證。
- 保留待辦（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈驗證，本 headless 環境 ctx 為 no-op stub，不硬做）：builders／props／creatures／enhancements 的 Geometry／Material／實例網格／光源／traverse 可見性；SceneEngine 渲染迴圈、碰撞、PMREM 環境貼圖、軟體 GL 偵測；長時間幀數／VRAM。
- 政策閘項維持原狀：`persistSaveState` 讀時正規化、寫入保留原樣的向前相容縫；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨。
- 設計鎖未動：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。

## Section 162（第四輪）版本同步、全量回歸與快照核對

- 版本：本輪含 11 處純守門修復（addNoise、creatureParams、interactionTargets、portalConsistency、portalAlignment、firstPersonController、scaleExpander、menuBackdropParams、scaleExpansionData、puzzleEngine、saveFormat、footstepSystem）與 headless 補測，三檔同步由 vdb 0.40／0.40.0 升至 vdb 0.41／0.41.0。
- 自檢：`npx tsc --noEmit` 0 錯；觸及測試逐切片回歸全綠；全量 `npx tsx --test "src/**/*.test.ts"` 671 測全綠、0 失敗；`/7201map/` 與 root 雙 base build 成功；生產 src 複掃零 any／零 ts-ignore。
- 紀律：未 commit／push／deploy；未動 `public/`、`node_modules`（symlink）、設計鎖值、BGM 14 件預載與孤兒 08_nose_zone_B/C；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數。

## Section 163（第五輪）three 模組純決策守門加固與補測

- 觀察：複掃 three 下非 GL 決策／守門路徑，多數模組既有 finite／回退守門與測試閉合；剩兩處資料一致性可在 headless 驗證的薄防禦缺口。
- 落地修復：
  1. `src/three/archiveCabinets.ts`
     - `getActiveZoneColliders`：`solidColliders`／`interactiveCabinets` 先以 `Array.isArray` 守門；記憶體中半腐壞區段的非陣列清單改為跳過，避免展開／for-of 對非陣列拋錯。既有 null zone 回退與重用 out 清空行為不變。
  2. `src/three/footstepSystem.ts`
     - `stepFootstepTracker`：`lastVariantIndex` 正規化到有效值域 `[-1, 0..3]`；非整數／NaN／Infinity／越界值重置為無上一幀哨兵 `-1`。閒置與緩步兩條不觸發路徑與合成參數輸入皆使用安全值，腐壞哨兵不再沿步態鏈持久化。
- 補測試：
  - `src/three/archiveCabinets.test.ts`：新增「getActiveZoneColliders ignores non-array collider / cabinet lists instead of throwing」，驗非陣列清單回傳空盒且不拋錯。
  - `src/three/footstepSystem.test.ts`：新增「a corrupt last variant index resets to the no-previous sentinel instead of persisting」，覆 NaN／Infinity／99／-2／1.5 重置為 `-1`，並驗 `-1／0／3` 有效值保留。

## Section 164（第五輪）複掃結論、已閉合項與保留待辦

- 複掃無新缺口（已硬化、無需改動）：
  - 純決策：zoneRegistry、portalConsistency、portalApertures、portalAnimation、portalConnector、portalAlignment、reducedMotion、qualityConfig、menuBackdropParams、seedRng、zoneLighting、minimapModel、resourceOwnership、instanceDisposal、interactionTargets、rayHitTarget、crosshairLabels、detailDressing、wakePose、soundEffects（音量／合成參數）、lifecycleGuards、firstPersonController（運動／視角／門洞規格）、scaleExpander（預留區塊）、creatureParams、creatureShape、creatures（動態相位／透明度）、inspectProps、archiveCabinets（幾何盒）、cassettePlayers（網址回退／轉盤相位）、bgmManager（主題解析／淡入淡出步數）。
  - 型別閉合：`inspectProps` HIT_PROXY 以 InspectPropKind 編型索引；`creatures` CREATURE_MATERIAL_KEYS 以 CreatureKind 編型索引；門寬高／count／seed 上游來自常數幾何表與既有 Math.max 下限。
- GL 模組僅審計、未改行為：`materials.ts`／`props.ts`／`enhancements.ts`／`builders/*` 的 Geometry／Material／實例網格／光源／Object3D／traverse 可見性路徑維持原狀。
- 保留待辦（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈驗證，headless ctx 為 no-op stub，不硬做）：builders／props／creatures／enhancements 幾何與材質屬性；SceneEngine 渲染迴圈、碰撞、PMREM 環境貼圖、軟體 GL 偵測；長時間幀數／VRAM；materialCanvasBuilders／materialCardCanvas 的像素級繪製結果。
- 政策閘項與設計鎖維持原狀：存檔讀時正規化向前相容縫；filesCollected 對 CLUE_MAP 嚴格過濾；Z29 五週目 predicate；lifecycle 接真實事件訊號；完整 i18n EN；環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。

## Section 165（第五輪）版本同步、全量回歸與快照核對

- 版本：本輪 2 處純守門修復（archiveCabinets 非陣列清單、footstepSystem variant 索引正規化）與 2 條 headless 補測，三檔同步由 vdb 0.41／0.41.0 升至 vdb 0.42／0.42.0（`package.json`、`metadata.json`、`src/data/version.ts`）。
- 自檢：`npx tsc --noEmit` 0 錯；觸及測試逐切片回歸全綠；全量 `npx tsx --test "src/**/*.test.ts"` 684 測全綠、0 失敗；`/7201map/` 與 root 雙 base build 成功；生產 src 複掃零 `as any`／零 `: any`／零 ts-ignore／ts-nocheck／ts-expect-error。
- 紀律：未 commit／push／deploy；未動 `public/`、`node_modules`（symlink）、設計鎖值、BGM 14 件預載與孤兒 08_nose_zone_B/C；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean。

## Section 166（第五輪）data 與 components 純邏輯層守門加固

- 觀察：逐檔複掃 `src/data/`、`src/components/` 可在 headless 判定的防禦缺口，聚焦非有限／NaN 輸入、除零與負除數、未知 enum／kind／key 無回退、非陣列／非物件輸入、可選值未守門、字串／數字解析退化。既有守門閉合的模組不硬塞修改。
- 落地修復（僅純守門，未改 React 渲染、事件迴圈或 DOM 行為）：
  1. `src/data/puzzleData.ts` — `getZonePuzzleId`：先驗 `typeof zoneId === 'string'`，非字串原始值（null／number／object）回傳 `null`，避免對非物件左運算元執行 `in` 運算子拋 TypeError。
  2. `src/data/propInspections.ts` — `getPropInspection`：非字串或空字串回 `null`，與 creature resolver 對稱。
  3. `src/data/creatureInspections.ts` — `getCreatureInspection`：`typeof id === 'string' && id` 守門，非字串回 `null`。
  4. `src/data/monologue.ts` — `shouldPlayMonologue`：line 為 nullish／非物件／`once` 非布林回 `false`；`heardIds` 非陣列時視為未聽過的空集合；`recordedMonologueIds`：lines 非陣列回 `[]`。
  5. `src/components/dialogFocus.ts` — `filterDialogFocusables`／`resolveDialogTabTarget`／`indexOfFocusable`：候選清單非陣列時分別回 `[]`／`null`／`-1`，與 `dockNavigation` 既有 Array.isArray 風格對齊。
  6. `src/data/settings.ts` — `normalizeSettings`：僅 plain record（物件、非 null、非陣列）進入欄位解析；scalar／陣列根回預設值，行為與既有「non-object sources」測試一致。
  7. `src/data/puzzleEngine.ts` — 新增 `plainRecord` 輔助；`normalizeSaveState` 來源根改走 plain record 守門；`collectClueDocument`、`chainPrerequisitesMet`、`interactWithPuzzleNode`、`getMainlineEnhancementState` 對記憶體中半腐壞狀態的 `filesCollected`／`puzzlesSolved` 非陣列情形收斂為空陣列。政策閘項不變：載入路徑仍由 `normalizeSaveState` 對 CLUE_MAP 嚴格過濾，此處收斂只把非陣列視為空集合，不在記憶體路徑重新過濾線索碼。
  8. `src/data/scaleExpansionData.ts` — `getZoneSubAreas`：未註冊、無 base geometry 的 zone id 回 `[]`，不再解引用 `geo.axis`。
  9. `src/data/auditPrompt.ts` — EN／CN 兩分支的 materials 清單先 `Array.isArray` 守門；非陣列時省略材質區塊，不拋錯。
  10. `src/data/saveSlots.ts` — `createSaveSlot`：`label` 僅在為 trim 後非空字串時採用，否則落預設槽名。
  11. `src/components/menuPanels.ts` — `isAnyPanelOpen`：state 非物件回 `false`，不對 nullish 執行 `Object.values`。

## Section 167（第五輪）守門補測、一致性複核與已閉合項

- 新增 headless 測試（node:test + node:assert/strict，容差以 Math.abs 差值處理，未用 approximately）：
  - `src/data/puzzleData.test.ts`：`getZonePuzzleId rejects non-string raw ids without reaching the `in` operator`。
  - `src/data/propInspections.test.ts`：`getPropInspection rejects non-string raw ids instead of throwing`。
  - `src/data/creatureInspections.test.ts`：`getCreatureInspection rejects non-string raw ids instead of throwing`。
  - `src/data/monologue.test.ts`：`heard-list gates degrade safely on nullish lines or non-array heard sources`。
  - `src/components/dialogFocus.test.ts`：`list helpers degrade to an empty candidate set for nullish or non-array inputs`。
  - `src/data/puzzleEngine.test.ts`：`engine entrypoints tolerate non-array id lists on a malformed in-memory state`。
  - `src/data/scaleExpansionData.test.ts`：`an unregistered zone id degrades to an empty sub-area list instead of dereferencing geometry`。
  - `src/data/auditPrompt.test.ts`：`a non-array materials list degrades to an omitted material block without throwing`。
  - `src/components/menuPanels.test.ts`：`isAnyPanelOpen treats nullish or non-object state as closed`。
- 一致性測試（headless 可驗證，未改動既有資料值）：
  - `src/data/laboratoryData.test.ts`：`main-route order references only registered zones with no duplicate stop` — MAIN_ROUTE_ORDER 每一站皆在 ZONE_MAP 註冊，且無重複站。
  - `src/data/horrorRoomSpecs.test.ts`：`every horror room code resolves to a registered zone and its base geometry` — 六間恐怖房碼皆可解析到 ZONE_MAP 條目與 base geometry。
- 複掃已閉合、無需改動：`saveZone`（zone id typeof 守門）、`inspectLabels`（total 歸零守門）、`progress`（百分比／有限值守門）、`touchLayout`（尺寸 finite 守門）、`joystickInput`（向量歸一／threshold 鉗制）、`phaseFlow`（未知 phase 回當前階段）、`dockNavigation`（陣列守門＋環繞鄰居）、`localizedText`（未知語言回 CN）、`saveFormat`（parse 例外守門）、`saveSlots.normalizeEntry`（slotId／updatedAt 守門）；puzzleEngine 的 step progress 正規化、線索鎖鏈閘門、settings 數值夾取、loop level 正規化既有覆蓋充分。
- 政策閘項維持原狀：`persistSaveState` 讀時正規化、寫入保留原樣的向前相容縫；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨。設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。

## Section 168（第五輪）data/components 切片自檢、版本核對與快照

- 自檢：`npx tsc --noEmit` 0 錯；逐切片觸及測試回歸全綠；全量 `npx tsx --test "src/**/*.test.ts"` 684 測全綠、0 失敗；`VITE_BASE=/7201map/` 與 root base 雙 `vite build` 成功。
- 版本：本切片與 three 側修復同屬第五輪，三檔維持 `vdb 0.42`／`0.42.0` 一致（`package.json`、`metadata.json`、`src/data/version.ts`），`version.test.ts` 版本對稱性斷言通過；未再另起版本號。
- 紀律：未 commit／push／deploy；未動 `public/`（BGM 14 件預載與孤兒 08_nose_zone_B/C 逐件比對與 0.41 快照一致）、`node_modules`（symlink 未刪、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試。
- 保留待辦（需 canvas 2D 像素／WebGL／事件迴圈驗證，headless ctx 為 no-op stub，不硬做）：TSX 內渲染路徑與 DOM 焦點行為、材料貼圖像素繪製、SceneEngine 渲染迴圈與碰撞、長時間幀數／VRAM 量測。

## Section 169（第六輪）data 與 components 純邏輯層複掃結論

- 複掃範圍：`src/data/`（laboratoryData、horrorRoomSpecs、puzzleData、puzzleEngine、propInspections、creatureInspections、monologue、scaleExpansionData、settings、saveSlots、auditPrompt、version）與 `src/components/` 純 helper（dialogFocus、dockNavigation、inspectLabels、joystickInput、localizedText、menuPanels、phaseFlow、progress、saveFormat、saveZone、touchLayout）；`src/three/` 依職責邊界未碰。
- 已閉合、本輪無需改動（既有守門覆蓋充分，未硬塞修改）：
  - resolver 型別與空值回退：`getZonePuzzleId`（非字串回 null）、`getPropInspection`／`getCreatureInspection`（非字串／空字串回 null）、`resolveSavedZoneId`（非字串／未註冊回 undefined）、`findMonologue`（未知 trigger／zone 回 null）。
  - 列表與記錄守門：`shouldPlayMonologue`／`recordedMonologueIds`（非陣列收斂）、`filterDialogFocusables`／`resolveDialogTabTarget`／`indexOfFocusable`（非陣列回空／null／-1）、`groupZonesByFloor`（非陣列回空群組）、`isAnyPanelOpen`（非物件回 false）、`normalizeSettings`（plain record 守門＋finite／enum 夾取）、`normalizeSaveState`（root plain record＋線索碼向前相容保留）、`normalizeEntry`（slotId／updatedAt finite 守門）。
  - 數學安全：`computeJoystickInput`（座標 finite、半徑 >0 守門、threshold 鉗制 0..1）、`computeProgressPercent`（total ≤0／非 finite 回 0、done 鉗制）、`detectTouchLayout`（尺寸 finite 守門）、`formatSaveTimestamp`（非 finite／Invalid Date 回 em dash）、`normalizeLoopLevel`（非整數／NaN 回 1、越界夾取 1..5）、`getLoopDefaultScale`（非 finite 回 F0）。
  - 狀態機與文字：`canTransition`／`isBootPhase`／`nextPhase`（未知／nullish 回退當前階段）、`pickLocalized`／`pickMaterialPrompt`（EN 缺譯回落 CN）、`assembleAuditPrompt`（materials 非陣列省略材質區塊）。
- 資料一致性複核（只補測試，未改既有資料值）：puzzleData 的 `requiresClueIds`／`clueIds` 對 CLUE_MAP、`expectedSequence` 對節點集、文件 `linksToPuzzle` 對 PUZZLE_DEFINITIONS、孤懸線索與前置鏈無環；prop／creature inspection id 唯一、前綴互斥、zoneId 閉合；ZONES 連接目標、材質卡引用、英文 bundle、base geometry 註冊閉合；既有測試已覆蓋，本輪僅補下方三條閉合鎖。

## Section 170（第六輪）落地守門修復與新增 headless 測試

- 真實缺口修復（純守門，未改 React 渲染／事件迴圈／DOM 行為）：
  1. `src/data/puzzleEngine.ts`（line 309–312、340、351、394–395）— `interactWithPuzzleNode` 對記憶體中半腐壞狀態的 `puzzleStepProgress` 根未守門：null／undefined 根在解引用 `state.puzzleStepProgress[puzzleId]` 時拋 `Cannot read properties of null/undefined`。新增 `progressRecord` plain-record 守門，nullish／非物件根收斂為空記錄；步驟讀取、錯誤重置與成功寫回三條路徑統一改走該記錄。政策閘項不變：載入路徑仍由 `normalizeSaveState` 嚴格過濾 puzzle id 與進度陣列，此收斂只作用於繞過正規化的記憶體狀態。
- 新增 headless 測試（node:test + node:assert/strict，容差以 Math.abs 差值處理，未用 approximately）：
  - `src/data/puzzleEngine.test.ts`：`a nullish or non-object step-progress record root degrades to an empty record without throwing` — 覆 null、undefined、陣列、數字、字串五種腐壞根，互動不拋錯、結果進度記錄收斂為 plain record、步驟清單為 undefined 或陣列。
  - `src/data/scaleExpansionData.test.ts`：`fixed-scale zone members all resolve to registered zones and match the resolver` — FIXED_SCALE_ZONES 每一成員皆在 ZONE_MAP 註冊，且 `isFixedScaleZone` 與集合一致。
  - `src/data/scaleExpansionData.test.ts`：`computeSubAreaCamera resolves every registered sub-area to a finite main camera rig` — 逐區域／規模／子區呼叫匯出純函式，斷言 main 槽位、position／target 三向量 finite、fov ∈ (0,120]、label／description 非空。
  - `src/data/laboratoryData.test.ts`：`every zone floor resolves to a registered FLOOR_META entry` — 每區 `floor` 皆命中 FLOOR_META 鍵集，無孤懸樓層。
- 保留待辦（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈驗證，headless ctx 為 no-op stub，不硬做）：TSX 內聯渲染路徑（toFixed、`Number(e.target.value)`、map 渲染）、DOM 焦點行為與 `useDialogFocus` hook、材料貼圖像素繪製、SceneEngine 渲染迴圈與碰撞、長時間幀數／VRAM 量測。純計算已由 helper 守門，未在 TSX 重複守門。

## Section 171（第六輪）全量回歸、版本同步與快照核對

- 自檢：`npx tsc --noEmit` 0 錯；逐切片觸及測試回歸全綠；全量 `npx tsx --test "src/**/*.test.ts"` 688 測全綠、0 失敗（基線 684 ＋本輪 4 條）；`VITE_BASE=/7201map/` 與 root base 雙 `vite build` 成功；生產 src 複掃零 `as any`／零 `: any`／零 ts-ignore／ts-nocheck／ts-expect-error。
- 版本：本輪 1 處純守門修復＋4 條 headless 測試，三檔同步由 `vdb 0.42`／`0.42.0` 升至 `vdb 0.43`／`0.43.0`（`package.json`、`metadata.json`、`src/data/version.ts`），`version.test.ts` 版本對稱性斷言通過。
- 紀律：未 commit／push／deploy；未動 `public/`（BGM 14 件預載與孤兒 08_nose_zone_B/C 逐件比對保留）、`node_modules`（symlink 未刪、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試。政策閘項維持原狀：`persistSaveState` 讀時正規化、寫入保留原樣；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨。設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。

## Section 172（第六輪）three 層純決策路徑複掃結論

- 複掃範圍：`src/three/` 純 helper 與守門模組（seedRng、reducedMotion、rayHitTarget、crosshairLabels、wakePose、lifecycleGuards、resourceOwnership、zoneLighting、minimapModel、interactionTargets、portalConsistency、portalApertures、portalAlignment、portalAnimation、portalConnector、creatureParams、footstepSystem、qualityConfig、menuBackdropParams、zoneRegistry、bgmManager、archiveCabinets、inspectProps、cassettePlayers、soundEffects、creatureShape、firstPersonController 純函式段）；`src/data/`、`src/components/` 依職責邊界未碰。
- 已閉合、本輪無需改動（既有守門覆蓋充分，未硬塞修改、未寫脫節斷言）：
  - 向量／角度／距離／尺寸 finite 守門：`portalAlignment`（normalizeAngle、rotateVecY、worldPointToWallLocalU、threshold crossing）、`minimapModel`（投影與座標回退）、`firstPersonController`（look delta、pitch 端點、門洞規格、障礙盒正規化）、`zoneLighting`（迴圈等級夾取與色漂移）、`creatureShape`（邊界球半徑）。
  - 除零與負除數：`qualityConfig`（視圖尺寸、細節 tier、清理計數）、`creatureParams`（tier 縮放）、`footstepSystem`（速度比率）、`portalConnector`（門寬／側邊餘量）既有下限守門完好。
  - 未知 kind／key 回退：`zoneRegistry`、`bgmManager.themeForZone`、`soundEffects` cue 後設預設、`footstepSystem` 表面標籤回落區域預設；`inspectProps` HIT_PROXY 與 `creatures` CREATURE_MATERIAL_KEYS 為編型索引，依紀律不重複塞守門。
  - 非陣列清單：`archiveCabinets` 櫃體／障礙清單、`getActiveZoneColliders`、`portalConsistency` 邊緣掃描、`portalApertures` 重用 out 陣列既有收斂。
  - 可選值／索引越界／歸一化退化：`rayHitTarget` 距離與擁有者鏈、`crosshairLabels` 四類標籤、`wakePose` 安全值、`lifecycleGuards` 閘項、`reduceMotion` matchMedia 結果、`seedRng` 種子正規化與尺寸鉗制。
  - GL 模組（materials、props、enhancements、builders/*、detailDressing 組裝段）僅審計內部可抽出的純 helper；Geometry／Material／實例網格／光源／Object3D／事件迴圈行為未改。Canvas 2D 像素、WebGL 渲染、音訊回放路徑維持 headless 待辦，不硬做。

## Section 173（第六輪）three 層落地守門修復、補測與回歸核對

- 真實缺口修復（純守門，未改 GL 組裝／事件迴圈／DOM／音訊行為）：
  1. `src/three/footstepSystem.ts`（synthesizeFootstepParams，line 267–320）— 可注入 `rng` 的回傳值原本未守門：非有限（NaN／±Infinity）或越界（負值、>1）樣本會把 NaN／Infinity 帶進 variantIndex、pitchMul、gainJitter、頻率與時長。新增 `sample()` 本地取樣器：非數字／非有限回落中性 0.5，有限樣本鉗制到 [0,1)；variantIndex 事後再校驗為 0..3 整數，否則回落 0；函式內其餘五處 `rng()` 改走 `sample()`。
  2. `src/three/resourceOwnership.ts`（collectDisposableTextures，line 88–100）— 與 `splitDisposableMaterials` 的 null 收斂對齊：material 為 nullish 或非物件時直接回空陣列，避免解引用 `material[field]` 拋錯。
- 新增 headless 測試（node:test + node:assert/strict，容差以 Math.abs 差值處理，未用 approximately）：
  - `src/three/footstepSystem.test.ts`：`a corrupt injected rng sample degrades to a finite neutral frame without leaking NaN` — 注入回傳 NaN、Infinity、-Infinity、-1、2、-0.4、1.6 的 rng，斷言 footSide 合法、variantIndex 為 0..3 整數、全部數值欄位 finite、gain 在 [0.028, 0.18]、velocityRatio 在 [0,1]、頻率／時長正向。
  - `src/three/resourceOwnership.test.ts`：`collectDisposableTextures returns an empty list for a nullish or non-object material` — null、undefined、數字、字串、布林五種腐壞 material 回空陣列，共享集合不被污染。
- 自檢：`npx tsc --noEmit` 0 錯；觸及測試（footstepSystem 14、resourceOwnership 8）全綠；全量 `npx tsx --test "src/**/*.test.ts"` 690 測全綠、0 失敗（第六輪 data 切片後 688 ＋本切片 2 條）；`VITE_BASE=/7201map/` 與 root base 雙 `vite build` 成功；生產 src 複掃零 `as any`／零 `: any`／零 ts-ignore／ts-nocheck／ts-expect-error。
- 版本：本切片與第六輪 data／components 切片同屬一輪，依 Section 168 先例不另起版本號；三檔維持 `vdb 0.43`／`0.43.0` 一致（`package.json`、`metadata.json`、`src/data/version.ts`），`version.test.ts` 版本對稱性斷言通過。
- 紀律：未 commit／push／deploy；未動 `public/`（BGM 14 件預載與孤兒 08_nose_zone_B/C 逐件比對保留）、`node_modules`（symlink 未刪、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試。政策閘項與設計鎖值維持原狀：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。

## Section 174（第七輪）data 與 components 純邏輯層複掃結論

- 複掃範圍：`src/data/`（laboratoryData、horrorRoomSpecs、puzzleData、puzzleEngine、propInspections、creatureInspections、monologue、scaleExpansionData、settings、saveSlots、auditPrompt、version）與 `src/components/` 純 helper（dialogFocus、dockNavigation、inspectLabels、joystickInput、localizedText、menuPanels、phaseFlow、progress、saveFormat、saveZone、touchLayout）；`src/three/` 依職責邊界未碰。
- 已閉合、本輪無需改動（既有守門覆蓋充分，未硬塞修改、未寫脫節斷言）：
  - 有限值／除零／負除數：`computeProgressPercent`（total ≤0／非 finite 回 0、done 鉗制 [0,total]）、`computeJoystickInput`（座標 finite、半徑 >0 守門、dist>0 才徑向歸一、threshold 鉗制 0..1）、`getZoneScaledMetrics`／`computeSubAreaCamera`（cellW／cellD 以 `Math.max(1, …)` 防除零）、`formatSaveTimestamp`（非 finite／Invalid Date 回 em dash）、`normalizeLoopLevel`（非整數／NaN 回 1、越界夾取 1..5）。
  - 未知 enum／key 回退：`getZonePuzzleId`（非字串回 null，不觸 `in` 運算子）、`getPropInspection`／`getCreatureInspection`（非字串／空字串回 null）、`resolveSavedZoneId`（非字串／未註冊／原型鍵回 undefined）、`findMonologue`（未知 trigger／zone 回 null）、`normalizeSettings`（quality／handedness enum 回落預設、未知鍵剔除）、`canTransition`／`isBootPhase`／`nextPhase`（未知／nullish 回退當前階段）。
  - 非陣列／非物件／可選值守門：`normalizeSaveState`（root plain record、線索碼向前相容保留、inspection 清單非陣列剔除）、`normalizeEntry`（slotId 整數非負、updatedAt finite）、`shouldPlayMonologue`／`recordedMonologueIds`（非陣列收斂）、`filterDialogFocusables`／`resolveDialogTabTarget`／`indexOfFocusable`（非陣列回空／null／-1）、`groupZonesByFloor`（非陣列回空群組）、`isAnyPanelOpen`（非物件回 false）、`assembleAuditPrompt`（materials 非陣列省略材質區塊）、`assembleChinesePrompt`／`assembleEnglishPrompt` 材質卡查表 `find`／`filter(Boolean)` 守門。
  - 字串邊界／去重／排序穩定：`normalizeStringList`（trim、空字串剔除、首見為準穩定去重）、`saveSlots.readStore`（slotId 去重後依 id 升冪穩定排序）、`resolveRouteNeighbors`（環繞取模、未知錨定首站）、`pickLocalized`／`pickMaterialPrompt`（EN 缺譯回落 CN，三層後備）。
- 資料一致性複核（只補測試，未改既有資料值）：puzzleData 前置／線索碼對 CLUE_MAP、序列對節點集、`linksToPuzzle` 對 PUZZLE_DEFINITIONS、孤懸線索與前置鏈無環；prop／creature inspection id 唯一、前綴互斥、zoneId 閉合；ZONES 連接目標、材質卡引用、英文 bundle、base geometry、樓層註冊閉合；既有測試已覆蓋，本輪僅補下方兩條註冊表完備性鎖。

## Section 175（第七輪）落地一致性鎖與新增 headless 測試

- 本輪無生產原始碼行為變更；僅補兩條 headless 可判定的註冊表完備性一致性鎖（node:test + node:assert/strict，未用 approximately，容差以 Math.abs 差值處理）：
  1. `src/data/laboratoryData.test.ts`：`main-route order is an exact permutation of every registered zone` — `MAIN_ROUTE_ORDER` 排序後與 `ZONES` 全區 id 集合深度相等；既有「無重複＋目標已註冊」斷言之外，補上「每個註冊區皆出現恰好一次」的完備性，防止日後新增區域漏掉主路順序站。
  2. `src/components/dockNavigation.test.ts`：`floor order and the floor metadata registry share the exact same key set` — `FLOOR_ORDER` 排序後與 `FLOOR_META` 鍵集深度相等，且每層 metadata 的 label／mainColor／accent／mood 皆非空；鎖定目錄樓層順序與樓層後設註冊表不漂移。
- 未動 React 渲染路徑、事件迴圈、DOM 焦點與 hook；未改任何資料值遷就斷言。

## Section 176（第七輪）全量回歸、版本同步與快照核對

- 自檢：`npx tsc --noEmit` 0 錯；觸及測試（laboratoryData、dockNavigation）回歸全綠；本 data/components 切片 692 測全綠（基線 690 ＋本切片 2 條一致性鎖）；同輪 three 切片再補 1 條後全量 `npx tsx --test "src/**/*.test.ts"` 693 測全綠、0 失敗；`VITE_BASE=/7201map/` 與 root base 雙 `vite build` 成功；生產 src 複掃零 `as any`／零 `: any`／零 ts-ignore／ts-nocheck／ts-expect-error（僅 `src/three/qualityConfig.ts` 註解散文含單字 any，非型別標註，且不在本輪職責層）。
- 版本：本切片為測試一致性鎖、無生產行為變更，未另起版本號；三檔最終與同輪 three 切片的實質修復同步為 `vdb 0.44`／`0.44.0`（`package.json`、`metadata.json`、`src/data/version.ts`），`version.test.ts` 版本對稱性斷言通過，快照包內版本與三檔一致。
- 紀律：未 commit／push／deploy；未動 `public/`（BGM 14 件預載與孤兒 08_nose_zone_B/C 逐件比對保留）、`node_modules`（symlink 未刪、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試。政策閘項維持原狀：`persistSaveState` 讀時正規化、寫入保留原樣；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨。設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。
- 保留待辦（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈驗證，headless ctx 為 no-op stub，不硬做）：TSX 內聯渲染路徑（toFixed、`Number(e.target.value)`、map 渲染）、DOM 焦點行為與 `useDialogFocus` hook、材料貼圖像素繪製、SceneEngine 渲染迴圈與碰撞、長時間幀數／VRAM 量測。純計算已由 helper 守門，未在 TSX 重複守門。

## Section 177（第七輪）three 層純決策路徑複掃結論

- 複掃範圍：`src/three/` 純 helper 與守門模組（seedRng、reducedMotion、rayHitTarget、crosshairLabels、wakePose、lifecycleGuards、resourceOwnership、zoneLighting、minimapModel、interactionTargets、portalConsistency、portalApertures、portalAlignment、portalAnimation、portalConnector、creatureParams、creatureShape、footstepSystem、qualityConfig、menuBackdropParams、zoneRegistry、archiveCabinets、inspectProps、cassettePlayers、soundEffects、bgmManager、firstPersonController 純函式段、scaleExpander PlacementTracker）；`src/data/`、`src/components/` 依職責邊界未碰。
- 已閉合、本輪無需改動（既有守門覆蓋充分，未硬塞修改、未寫脫節斷言）：
  - 非有限向量／角度／距離／尺寸：`portalAlignment`（normalizeAngle、rotateVecY、worldPointToWallLocalU、threshold 座標）、`minimapModel`（投影座標回退、視圖尺寸與 padding 下限、heading wrap）、`firstPersonController`（look delta、pitch 端點、障礙盒正規化、state 腐壞回 bounds 中心）、`zoneLighting`（迴圈等級夾取與色漂移）、`creatureShape`（邊界球半徑）、`wakePose`（smoothstep 與姿態欄位歸零）。
  - 除零與負除數：`qualityConfig`（視圖尺寸 ≥1、DPR／cap >0、曝光正向）、`creatureParams`（tier 縮放）、`footstepSystem`（速度比率、dt 上限、rng 樣本鉗制）、`portalConnector`（門寬／側邊餘量、slide travel 下限 0）、`minimapModel`（inner／safeW／safeD 正向）、`firstPersonController`（障礙半徑 >0、stair span ≥0.5、speed 除以固定常數、`dist > 0.001` 才反推單位向量）既有下限守門完好。
  - 未知 kind／key 回退：`zoneRegistry` slot 查表、`bgmManager.themeForZone`／`resolveBedKey`、`soundEffects` cue 後設預設、`footstepSystem` 表面標籤回落區域預設、`zoneLighting` tone 回落 warm、`qualityConfig` tier／narrative profile 回落預設；`inspectProps` HIT_PROXY 與 `creatures` CREATURE_MATERIAL_KEYS 為編型索引，依紀律不重複塞守門。
  - 非陣列清單／可選值：`archiveCabinets` 櫃體與障礙清單、`getActiveZoneColliders` 雙清單非陣列收斂、`portalConsistency` 邊緣掃描、`portalApertures` 重用 out 陣列與 undefined 回退、`resourceOwnership` material nullish／非物件收斂既有覆蓋。
  - 索引越界／歸一化退化／角度 wrap／距離平方根邊界：`rayHitTarget` 距離與擁有者鏈、`crosshairLabels` 四類標籤、`wakePose` 安全值、`lifecycleGuards` 閘項、`seedRng` 種子正規化與尺寸鉗制、`PlacementTracker` 矩形 finite／非負半尺寸與 bounds 反向收斂、`portalAnimation` damp lambda／dt 正向、`interactionTargets` priority／angle 守門。
- GL 模組（materials.ts、props.ts、enhancements.ts、builders/*、detailDressing、menuBackdrop、creatures）僅審計內部可抽出的純 helper；Geometry／Material／實例網格／光源／Object3D／事件迴圈行為未改。Canvas 2D 像素、WebGL 渲染、音訊回放路徑維持 headless 待辦，不硬做。

## Section 178（第七輪）three 層落地守門修復與新增 headless 測試

- 真實缺口修復（純守門，未改 GL 組裝／事件迴圈／DOM／音訊行為）：
  1. `src/three/portalAlignment.ts`（`detectPortalThresholdCrossing`，line 233–237）— threshold 穿透深度原本只檢查 `Number.isFinite(crossDepth)`，一個有限但非正（負值或零）的腐壞深度會把觸發平面往室內移，使貼近門面的一步提前觸發相鄰房間提升，與函式註述「corrupt threshold depth must never register a phantom crossing」的契約不一致。守門改為 `Number.isFinite(crossDepth) && crossDepth > 0 ? crossDepth : PORTAL_CROSS_DEPTH`，非正值連同非有限值一併回落預設喉深。
- 新增 headless 測試（node:test + node:assert/strict，容差以 Math.abs 差值處理，未用 approximately）：
  - `src/three/portalAlignment.test.ts`：擴充既有「threshold crossing rejects non-finite player coordinates and a corrupt threshold depth」用例 — 注入 `-0.3` 與 `0` 的 crossDepth，玩家僅越過平面 0.02m 時斷言回傳 `null`（不提前提升），驗證非正值深度回落預設喉深。
  - `src/three/qualityConfig.test.ts`：`getQualityProfile degrades an unrecognized or nullish preset to the standard profile` — 對未知字串、`undefined`、`null` 預設值皆回 `QUALITY_PROFILES.standard` 同一引用，覆蓋既有 `?? QUALITY_PROFILES.standard` 守門分支（此前僅對三個合法 preset 斷言）。
- 未動 React 渲染路徑、事件迴圈、DOM 焦點與 hook；未改任何幾何表、材質常數或政策閘項。

## Section 179（第七輪）three 層全量回歸、版本同步與快照核對

- 自檢：`npx tsc --noEmit` 0 錯；觸及測試（portalAlignment 14、qualityConfig 49）回歸全綠；全量 `npx tsx --test "src/**/*.test.ts"` 693 測全綠、0 失敗（資料／components 切片 692 ＋本切片 1 條新斷言用例）；`VITE_BASE=/7201map/` 與 root base 雙 `vite build` 成功；生產 src 複掃零 `as any`／零 `: any`／零 ts-ignore／ts-nocheck／ts-expect-error（僅 `qualityConfig.ts` 註解散文含單字 any，非型別標註）。
- 版本：本切片含 1 處純守門修復＋2 條 headless 測試，三檔同步由 `vdb 0.43`／`0.43.0` 升至 `vdb 0.44`／`0.44.0`（`package.json`、`metadata.json`、`src/data/version.ts`），`version.test.ts` 版本對稱性斷言通過。
- 紀律：未 commit／push／deploy（工作副本非 git 倉庫，無提交動作）；未動 `public/`（BGM 14 件預載與孤兒 08_nose_zone_B/C 逐件比對保留）、`node_modules`（symlink 未刪、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試。政策閘項維持原狀：`persistSaveState` 讀時正規化、寫入保留原樣；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨。設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。
- 保留待辦（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈驗證，headless ctx 為 no-op stub，不硬做）：TSX 內聯渲染路徑（toFixed、`Number(e.target.value)`、map 渲染）、DOM 焦點行為與 `useDialogFocus` hook、材料貼圖像素繪製、SceneEngine 渲染迴圈與碰撞、長時間幀數／VRAM 量測。純計算已由 helper 守門，未在 TSX 重複守門。

## Section 180（第八輪）data 與 components 純邏輯層複掃結論

- 複掃範圍：`src/data/`（version、settings、saveSlots、puzzleEngine、puzzleData、monologue、scaleExpansionData、laboratoryData、auditPrompt、propInspections、creatureInspections、horrorRoomSpecs）與 `src/components/` 純 helper（dockNavigation、joystickInput、phaseFlow、progress、touchLayout、inspectLabels、localizedText、menuPanels、saveFormat、saveZone、dialogFocus）；TSX 元件內聯渲染與 `useDialogFocus` hook 屬 DOM／事件迴路徑，記待辦不硬做；`src/three/` 依職責邊界未碰。
- 已閉合、本輪無需改動（既有守門覆蓋充分，未硬塞修改、未寫脫節斷言）：
  - 非有限／NaN／Infinity：`settings`（finiteNumber 守門音量與靈敏度）、`puzzleEngine`（normalizeLoopLevel 整數守門、normalizeSaveState 清單過濾）、`joystickInput`（座標 finite 守門）、`progress`（done／total finite 守門）、`inspectLabels`（count／total finite 守門）、`saveFormat`（ts finite 與 Date NaN 雙守門）、`touchLayout`（width／height finite 守門）、`getLoopDefaultScale`（Number.isFinite 守門）。
  - 除零與負除數：`progress.computeProgressPercent`（`total <= 0` 回落 0）、`joystickInput`（半徑 >0 才採用，否則回落預設）、`computeSubAreaCamera`（`Math.max(1, gridCols/gridRows)` 下限守門）；其餘除法皆乘固定常數或註冊表鎖定尺寸，無負除數路徑。
  - 未知 enum／key 無回退：`settings`（quality／handedness 白名單回落）、`puzzleEngine`（puzzleId／zoneId／lang 註冊表過濾）、`saveZone.resolveSavedZoneId`（hasOwnProperty 防原型污染）、`getZonePuzzleId`（非字串不進 `in` 運算子）、`getPropInspection`／`getCreatureInspection`（非字串與空碼回落 null）、`isFixedScaleZone`、`dialogFocus`（陣列守門與 null 候選回落）。
  - 非陣列／非物件／可選值：`normalizeSaveState`（plainRecord 收斂陣列與純量、progress record 非物件收斂）、`normalizeStringList`、`saveSlots`（entry 逐筆驗證、store roots 收斂）、`menuPanels.isAnyPanelOpen`（nullish／非物件回 closed）、`monologue.shouldPlayMonologue`（line 物件與 once 布林守門、heard 非陣列收斂）、`groupZonesByFloor`（nullish／非陣列收斂）。
  - 索引越界／解析退化／trim／去重排序：`saveSlots`（slotId 有限整數非負、去重後升冪排序，last occurrence wins）、`normalizeSaveState`（字串清單 trim 後去重，first occurrence wins）、`resolveRouteNeighbors`（未知 id 錨定首站、環繞 wrap）、`formatSaveTimestamp`（pad2 補零）。
- 發現 1 處小一致性缺口：`saveSlots.normalizeEntry` 的 label 只在空白時回落預設名，非空但帶前後空白的標籤會原樣保留；`createSaveSlot` 寫入路徑已先 trim，讀取與遷移路徑未對齊（見 Section 181 修復）。
- 資料一致性複掃：既有鎖已覆蓋 ZONES 連接／材質／英文 bundle／base geometry／樓層／主路排列完備／恐怖房碼／inspection id／puzzle 線索序列無環／FLOOR_META 鍵集；本輪未發現可 headless 判定的新孤懸、重複或環，未改任何資料值遷就斷言。

## Section 181（第八輪）落地守門修復與新增 headless 測試

- 真實缺口修復（純守門，未改資料值、未改存檔結構與政策閘項）：
  1. `src/data/saveSlots.ts`（`normalizeEntry`，line 42–44）— label 改為先 `trim()`，trim 後為空字串才回落預設名 `存檔 ${slotId + 1}`，與 `createSaveSlot` 寫入路徑的 trim 行為對齊；前後空白不再隨存槽標籤持久化，純空白標籤仍回落預設名。
- 新增 headless 測試（node:test + node:assert/strict，未用 approximately，容差以 Math.abs 差值處理；只補真實存在的守門行為）：
  - `src/data/saveSlots.test.ts`：`a label with surrounding whitespace is trimmed; whitespace-only still falls back to the default` — 帶前後空白的標籤讀回時已 trim；純空白（含 tab／換行）標籤回落 `存檔 2`。
  - `src/components/joystickInput.test.ts`：`a non-positive or non-finite radius falls back to the default ring size` — `maxRadius` 為 0、負數、NaN 時回落 `JOYSTICK_MAX_RADIUS`，軸向按預設半徑歸一化。
  - `src/components/joystickInput.test.ts`：`a non-finite threshold falls back to the default detent instead of firing at neutral` — `sprintThreshold` 為 NaN 時回落預設 0.82，淺推不誤觸自動疾跑。
  - `src/components/progress.test.ts`：`infinite completed counts or totals degrade to 0% instead of leaking Infinity` — done／total 為 ±Infinity 時回落 0；`buildProgressRow` 非有限欄位收斂為 0／0／0%。
  - `src/components/inspectLabels.test.ts`：`a negative count clamps to zero and a fractional count floors before display` — 負數 count 鉗到 0；小數 count 先 floor 再插值。
  - `src/data/scaleExpansionData.test.ts`：`getLoopDefaultScale rejects non-number loop levels and falls back to F0` — 字串、布林、null、undefined、物件、陣列等非數字迴目等級皆回落 F0。
- 未動 React 渲染路徑、事件迴圈、DOM 焦點與 hook；未改任何幾何表、材質常數、英文 bundle 或政策閘項。

## Section 182（第八輪）回歸自檢、版本與紀律

- 自檢：`npx tsc --noEmit` 0 錯；觸及測試（saveSlots、joystickInput、progress、inspectLabels、scaleExpansionData）回歸全綠；全量 `npx tsx --test "src/**/*.test.ts"` 699 測全綠、0 失敗（基線 693 ＋本輪 6 條 headless 測試）；`VITE_BASE=/7201map/` 與 root base 雙 `vite build` 成功；生產 src 複掃零 `as any`／零 `: any`／零 ts-ignore／ts-nocheck／ts-expect-error（僅 `src/three/qualityConfig.ts` 註解散文含單字 any，非型別標註，且不在本輪職責層）。
- 版本與快照：切片階段依委派紀律未自行 bump、未自行打包，三檔當時維持 `vdb 0.44`／`0.44.0`；整合階段統一升至 `vdb 0.45`／`0.45.0` 並打包快照（見 Section 186）；父目錄既有歷史 zip 全數保留，未刪除其他版本包。
- 紀律：未 commit／push／deploy；未動 `public/`（BGM 14 件預載與孤兒 08_nose_zone_B/C 逐件比對保留）、`node_modules`（symlink 未刪、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試。政策閘項維持原狀：`persistSaveState` 讀時正規化、寫入保留原樣；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨。設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。
- 保留待辦（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈驗證，headless ctx 為 no-op stub，不硬做）：TSX 內聯渲染路徑（`SettingsDrawer` 四處 `Number(e.target.value)`、各處 `toFixed`、list map 渲染）、DOM 焦點行為與 `useDialogFocus` hook、材料貼圖像素繪製、SceneEngine 渲染迴圈與碰撞、長時間幀數／VRAM 量測。純計算已由 helper 守門，未在 TSX 重複守門。

## Section 183（第八輪）three 層純決策路徑複掃結論 — 已閉合、本輪無改動

- 複掃範圍：`src/three/` 全部模組（creatures／creatureShape／creatureParams／enhancements／materials／props／detailDressing／scaleExpander／inspectProps／cassettePlayers／archiveCabinets／footstepSystem／interactionTargets／rayHitTarget／wakePose／crosshairLabels／resourceOwnership／zoneRegistry／portalConsistency／portalAlignment／portalApertures／portalAnimation／portalConnector／reducedMotion／qualityConfig／seedRng／zoneLighting／minimapModel／instanceDisposal／soundEffects／bgmManager／lifecycleGuards／menuBackdrop／menuBackdropParams／firstPersonController／SceneEngine 委派純 helper／builders/* 內部可抽 helper）；`src/data/`、`src/components/` 依職責邊界未碰。
- 複查清單逐項核對，既有守門覆蓋充分，未發現可在 headless／型別／資料層安全落地的新缺口，未硬塞修改、未寫脫節斷言：
  - 非有限向量／角度／距離／尺寸：`normalizeAngle`（非有限回落 0，±π／跨零 wrap 閉合）、`applyLookDelta`／`computeYawPitchFromLook`（座標與敏感度非有限回落）、`findNearestPortalInReach`（座標／方向／最大距離非有限回落 null）、`sampleFloorElevation`（x/z 非有限回落 floorY）、`computeRoomWalkBounds`（metrics 非有限回落 4×4×2.6）、`normalizeRoomBounds`（逐欄非有限回落並交換倒置邊界）、`computeMinimapProjection`／`projectWorldToMinimap`（尺寸／座標非有限回落中心）、`clampDimension`／`clampHeadRadius`（非有限回落軌道下限）。
  - 除零與負除數：`resolveObstacleCollisions`（distSq > 1e-8 才開方與反推）、`findNearestPortalInReach`（dist > 0.001 才取倒數）、`computeYawPitchFromLook`（水平距離 Math.max 0.0001 下限）、`scaleInstancedClutterCount`（base ≤0 回落 0）、`detectRecommendedQuality`（寬高／核心數非有限回落桌面預設）、`resolveRendererDegradation`（DPR／cap 非有限或非正回落 1）、`planContextRestore`／`resolveRestoreDimensions`（尺寸非有限回落 1280×720）；其餘除法皆乘固定常數或鎖定幾何表，無負除數路徑。
  - 未知 kind／key 無回退：`candidatePriority`／`INTERACTION_REACH[kind]`（未知 kind 走型別閉合記錄，數值比較落空不參選）、`getZoneNarrativeProfile`（未知／空／非字串回落 neutral 檔）、`getQualityProfile`（未知 preset 回落 standard）、`resolveBulkheadTone`（未知 tone 回落 warm 基線）、`themeForZone`（未知區回落 exploration）、`selectDetailTierCount`／`scaleInstancedClutterCount`（非法 tier 回落 tier 2）、`resolveDustCount`（tier 查表回落 tier 1）。
  - 非陣列輸入／可選值未守門：`splitDisposableMaterials`（單件／陣列／nullish 收斂）、`collectDisposableTextures`（非物件回落空清單）、`archiveCabinets` 櫃體與障礙清單、`getActiveZoneColliders` 雙清單非陣列收斂、`collectOpenApertures`（nullish portals 回落 out）、`isCandidatePickable`（可選 angle／visible／priority 逐欄守門）、`isSharedMaterial`／`isSharedTexture`（nullish 回落 false）。
  - 索引越界／歸一化退化／角度 wrap／clamp 邊界／dot·cross 退化：`footstepSystem` stepIndex／variantIndex／rng sample 非有限與負值回落左腳／中性幀；`portalConsistency.findOverlappingPortals`（非有限寬度與橫向座標剔除，margin 非有限回落 0）；`portalConnector.resolveSlideTravel`（寬度與 clearance 非有限回落 0，travel 鉗在 ratio 與可用餘量內）；`resolveHingeAngles`（非有限／外開角度鉗回內側）；`wakePose.smoothstep01`（非有限 t 回落 0）；`firstPersonController` 移動向量長度閾值 >0.0001 才歸一化（SceneEngine 內 `_forward`／`_move` 同樣有 lengthSq 守門，其餘 crossVectors／normalize 行為屬 three 本機安全退化，記 GL 待辦）。
- 型別閉合不可達項未重複塞守門：`inspectProps` HIT_PROXY 以 InspectPropKind 編型索引；`creatures` CREATURE_MATERIAL_KEYS 以 CreatureKind 編型索引；門寬高／count／seed 上游來自常數幾何表與既有 Math.max 下限（`computeDoorPortalSpecs` 寬高由 ZONE_BASE_GEOMETRY 常數表派生，既有 Math.max 下限完好）。
- 既有守門但缺測試覆蓋的匯出純函式複核結論：三層所有可 headless 抽出的純 helper（計 60+ 支）皆已有對應 `.test.ts` 引用；無測試引用的匯出僅剩 GL 組裝（各 `create*` prop／shell／clutter／material library）、WebAudio 播放方法（`playSurfaceFootstep`／`playFootstepCue`／`playFlashlightClick`／`playDoorTransitionCue`／`playArchiveCabinetCue`／`playPuzzleSoundCue`）與 DOM／音訊 orchestration（`registerCassettePlayers`／`stopCassetteUrl`），皆屬需 WebGL／AudioContext／事件迴圈驗證路徑，依紀律記待辦不硬做、不補脫節斷言。

## Section 184（第八輪）three 層落地切片 — 無程式碼變更

- 本輪未改動任何生產 src 檔、未新增或刪減測試、未調整資料值／幾何表／材質常數／政策閘項。
- 變更清單：無。絕對路徑層面：`src/three/` 全目錄逐檔複讀，零寫入。

## Section 185（第八輪）three 層回歸自檢、版本與紀律

- 自檢：`npx tsc --noEmit` 0 錯；全量 `npx tsx --test "src/**/*.test.ts"` 699 測全綠、0 失敗（與 Section 182 基線一致，無連帶回歸）；`VITE_BASE=/7201map/` 與 root base 雙 `vite build` 成功；生產 src 複掃零 `as any`／零 `: any`／零 @ts-ignore／@ts-nocheck／@ts-expect-error（僅 `src/three/qualityConfig.ts` 註解散文含單字 any，非型別標註）。
- 版本與快照：three 切片無實質變更，依委派紀律未自行 bump、未打包；切片時三檔維持 `vdb 0.44`／`0.44.0`，整輪版本同步與快照打包由整合階段統一處理（見 Section 186，終版 `vdb 0.45`／`0.45.0`）；父目錄既有歷史 zip 全數保留，未刪除其他版本包。
- 紀律：未 commit／push／deploy；未動 `public/`（BGM 14 件預載與孤兒 08_nose_zone_B/C 保留）、`node_modules`（symlink 未刪、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試。設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。
- 殘留風險與待辦（需 canvas 2D 像素／WebGL／AudioContext／瀏覽器事件迴圈驗證，headless 為 no-op stub，不硬做）：材料貼圖像素繪製與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成實機表現、長時間幀數／VRAM 量測；純計算守門已由三層 helper 覆蓋，未在 GL 組裝路徑重複塞守門。

## Section 186（第八輪）Organizer 整合、版本同步與快照打包

- 整合獨立回歸（不沿用切片自檢，重跑於工作副本）：`npx tsc --noEmit` 0 診斷；全量 `npx tsx --test "src/**/*.test.ts"` 699 測全綠、0 失敗（基線 693 ＋R8 六條 headless 測試，three 切片無新增）；`VITE_BASE=/7201map/ npx vite build` 成功（1.72s）、root base `npx vite build` 成功（1.33s）。
- 生產碼 diff 覆核：本輪唯一生產行為變更為 `src/data/saveSlots.ts` 的 `normalizeEntry` 標籤先 `trim()`、空白才回落預設名（與 `createSaveSlot` 寫入路徑對齊）；`src/three/` 全目錄零寫入。其餘六檔皆為 `.test.ts` 守門補強。禁用標註複掃：零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error；無 `probe-*`／`.orig`／`.bak` 殘留；測試未用 approximately。
- 版本同步（實質變更：一處一致性修復＋六筆補測，三檔同升）：`src/data/version.ts`、`package.json`、`metadata.json` 由 `vdb 0.44`／`0.44.0` 統一升至 `vdb 0.45`／`0.45.0`；`version.test.ts` 對稱性斷言 2 筆全綠。
- 快照打包：`7201map-vdb0.45-src.zip`（扁平根目錄，`zip -r -y` 保留 symlink 本體）；排除 `node_modules/*`、`dist/*`、`build/*`、`coverage/*`、`.git/*`、`.aistudio/*`、`*.log`、`.env`／`.env.local`、`reference/screens/*`、`reference/teaser/*`、`reference/monsters/*`、`reference/props/*`；保留 `.env.example` 與 `reference/horror-wip/`。包內三檔版本與磁碟一致（`vdb 0.45`／`0.45.0`）；BGM 14 件預載與孤兒 `08_nose_zone_B/C` 完整保留，`public/` 共 19 檔未增刪。
- 歷史快照：父目錄既有 `0.40`／`0.41`／`0.42`／`0.44`（及更早）zip 全數保留，未刪除其他版本包；`0.43` 包已於前序輪次遺失，未回溯重建。
- 紀律：未 commit／push／deploy；未動 `public/`、`node_modules` symlink（未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；政策閘項與設計鎖值維持原狀。

## Section 190（第九輪）three 層純決策路徑複掃結論 — 已閉合、本輪無改動

- 觀察：複掃範圍同 R8 職責邊界，`src/three/` 全部模組（creatures／creatureShape／creatureParams／enhancements／materials／props／detailDressing／scaleExpander／inspectProps／cassettePlayers／archiveCabinets／footstepSystem／interactionTargets／rayHitTarget／wakePose／crosshairLabels／resourceOwnership／zoneRegistry／portalConsistency／portalAlignment／portalApertures／portalAnimation／portalConnector／reducedMotion／qualityConfig／seedRng／zoneLighting／minimapModel／instanceDisposal／soundEffects／bgmManager／lifecycleGuards／menuBackdrop／menuBackdropParams／firstPersonController／SceneEngine 委派純 helper／`builders/*` 內部可抽 helper）；`src/data/`、`src/components/` 依邊界未碰。起點基線由 Organizer 確認：vdb 0.45／0.45.0，tsc strict 0 診斷，699 測全綠，雙 base build 成功。
- 方案：逐複習既有守門面，只找可在 headless／型別層安全落地的真實殘漏；既有守門已覆蓋者不硬塞修改、不寫脫節斷言；型別閉合不可達項（以 Kind 編型索引的記錄、上游來自常數幾何表且既有 Math.max 下限的寬高／count／seed）不重複塞守門。
- 複查清單逐項核對，既有守門覆蓋充分，未發現可安全落地的新缺口：
  - 非有限向量／角度／距離／尺寸：`normalizeAngle`（非有限回落 0，±π／跨零 wrap 閉合）、`applyLookDelta`／`computeYawPitchFromLook`（座標與敏感度非有限回落）、`findNearestPortalInReach`（座標／方向／最大距離非有限回落 null）、`sampleFloorElevation`（x/z 非有限回落 floorY）、`computeRoomWalkBounds`（metrics 非有限回落 4×4×2.6）、`normalizeRoomBounds`（逐欄非有限回落並交換倒置邊界）、`computeMinimapProjection`／`projectWorldToMinimap`（尺寸／座標非有限回落中心）、`clampDimension`／`clampHeadRadius`（非有限回落軌道下限）、`resolveMenuMotionParams`／`computeCameraDrift`／`computeSwayAngle`／`computeTubeIntensity`（振幅／期間／相位非有限回落近rest）。
  - 除零與負除數：`resolveObstacleCollisions`（distSq > 1e-8 才開方與反推）、`findNearestPortalInReach`（dist > 0.001 才取倒數）、`computeYawPitchFromLook`（水平距離 Math.max 0.0001 下限）、`scaleInstancedClutterCount`（base ≤0 回落 0）、`detectRecommendedQuality`（寬高／核心數非有限回落桌面預設）、`resolveRendererDegradation`（DPR／cap 非有限或非正回落 1）、`planContextRestore`／`resolveRestoreDimensions`（尺寸非有限回落 1280×720）、`loopFadeState`（duration ≤0／currentTime 負值回落中性 base，windowSec >0 才相除）、`fadeTo`（steps = Math.max(4, …) 下限）；其餘除法皆乘固定常數、常數列長（cols=14、stepCount=12、rows=2、pleatCount 4/6）或鎖定幾何表，無負除數路徑。法線歸一化 `1/Math.hypot(dx,dy,dz)` 因 dz 固定 1.0，模長恆 ≥1，不會除零。
  - 未知 kind／key 無回退：`candidatePriority`／`INTERACTION_REACH[kind]`（未知 kind 走型別閉合記錄，數值比較落空不參選）、`getZoneNarrativeProfile`（未知／非字串回落 dorm 檔）、`getQualityProfile`（未知 preset 回落 standard）、`resolveBulkheadTone`／`resolveBulkheadPalette`（未知 tone 回落 warm 基線）、`themeForZone`（未知區回落 exploration）、`selectDetailTierCount`／`scaleInstancedClutterCount`（非法 tier 回落 tier 2）、`resolveDustCount`（tier 查表回落 tier 1）、`getDefaultSurfaceForZone`（未知區回落 concrete）。
  - 非陣列輸入／可選值未守門：`splitDisposableMaterials`（單件／陣列／nullish 收斂）、`collectDisposableTextures`（非物件回落空清單）、`archiveCabinets` 櫃體與障礙清單、`getActiveZoneColliders` 雙清單非陣列收斂、`collectOpenApertures`（nullish portals 回落 out）、`isCandidatePickable`（可選 angle／visible／priority 逐欄守門）、`isSharedMaterial`／`isSharedTexture`（nullish 回落 false）。
  - 索引越界／歸一化退化／角度 wrap／clamp 邊界／dot·cross 退化：`footstepSystem` stepIndex／variantIndex／rng sample 非有限與負值回落左腳／中性幀；`portalConsistency.findOverlappingPortals`（非有限寬度與橫向座標剔除，margin 非有限回落 0）；`portalConnector.resolveSlideTravel`（寬度與 clearance 非有限回落 0，travel 鉗在 ratio 與可用餘量內）；`resolveHingeAngles`（非有限／外開角度鉗回內側）；`wakePose.smoothstep01`（非有限 t 回落 0）；`firstPersonController` 移動向量長度閾值 >0.0001 才歸一化，`stepFirstPersonMotion` safeDt ≥0.001 才除以取速率；SceneEngine 內 `_forward`／`_move` 同樣有 lengthSq 守門，其餘 crossVectors／normalize 行為屬 three 本機安全退化，記 GL 待辦。
- 型別閉合不可達項未重複塞守門：`inspectProps` HIT_PROXY 以 InspectPropKind 編型索引；`creatures` CREATURE_MATERIAL_KEYS 以 CreatureKind 編型索引；門寬高／count／seed 上游來自常數幾何表與既有 Math.max 下限（`computeDoorPortalSpecs` 寬高由 ZONE_BASE_GEOMETRY 常數表派生，既有 Math.max 下限完好；detailDressing 各堆疊 count 由 `selectDetailTierCount` 常數字面三元組派生）。
- 既有守門但缺測試覆蓋的匯出純函式複核結論：三層所有可 headless 抽出的純 helper 皆已有對應 `.test.ts` 引用；無測試引用的匯出僅剩 GL 組裝（各 `create*` prop／shell／clutter／material library／`buildZ*`／`buildRoomShell`／`addInstancedZoneClutter`）、WebAudio 播放方法（`playSurfaceFootstep`／`playFootstepCue`／`playFlashlightClick`／`playDoorTransitionCue`／`playArchiveCabinetCue`／`playPuzzleSoundCue`）與 DOM／音訊 orchestration（`registerCassettePlayers`／`stopCassetteUrl`），皆屬需 WebGL／AudioContext／事件迴圈驗證路徑，依紀律記待辦不硬做、不補脫節斷言。

## Section 191（第九輪）three 層落地切片 — 無程式碼變更

- 方案：本輪複掃未發現可在 headless／型別層安全落地的真實缺口，依「不為改而改」紀律不補守門、不補脫節斷言。
- 實作：未改動任何生產 src 檔、未新增或刪減測試、未調整資料值／幾何表／材質常數／政策閘項。變更清單：無。絕對路徑層面：`src/three/` 全目錄逐檔複讀，零寫入。
- 自檢：三層生產碼複掃零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error（僅 `src/three/qualityConfig.ts` 註解散文含單字 any，非型別標註，屬誤報）；測試未使用 approximately，容差維持 Math.abs 差值 1e-9／1e-6。

## Section 192（第九輪）three 層回歸自檢、版本與紀律

- 自檢（切片時重跑於工作副本）：
  - `npx tsc --noEmit`：0 診斷（與基線一致）。掃描中途曾觀測到並行 data／components 切片（Section 187–189）在工作副本根目錄留下三個臨時探針 `r9probe-tmp.ts`、`r9probe2-tmp.ts`、`r9probe3-tmp.ts`，一度造成全專案 25 筆 tsc 診斷，全部集中在該三檔、`src/three/` 生產碼 0 診斷；該三檔只 import `src/data/`、`src/components/`，非 three 切片引入，亦未被 `index.html`／任何生產或測試檔引用。切片收尾前該探針檔已由所屬切片清除，重跑 tsc 回到 0 診斷；three 切片全程未代為刪除或改動 sibling 暫存。
  - 全量 `npx tsx --test "src/**/*.test.ts"`：701 測試、701 pass、0 fail（較 R8 基線 699 多 2 筆，為並行 data／components 切片補測，three 切片無新增）；three 層 `npx tsx --test "src/three/**/*.test.ts"`：397 測試、397 pass、0 fail（無連帶回歸）。
  - 雙 `vite build`：`VITE_BASE=/7201map/ npx vite build` 成功（1.35s）；root base `npx vite build` 成功（1.13s）。根目錄探針檔不在 index.html 入口依賴圖內，未進入打包。
- 版本與快照：three 切片無實質變更，依委派紀律未自行 bump、未打包；切片時三檔維持 `vdb 0.45`／`0.45.0`，整輪版本同步與快照打包由整合階段統一處理（見 Section 193，終版 `vdb 0.46`／`0.46.0`）；父目錄既有歷史 zip 全數保留，未刪除其他版本包。
- 紀律：未 commit／push／deploy；未動 `public/`、`node_modules` symlink（未刪除 symlink、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；未改 `src/data/`、`src/components/`。設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。
- 殘留風險與待辦（需 canvas 2D 像素／WebGL／AudioContext／瀏覽器事件迴圈驗證，headless 為 no-op stub，不硬做）：材料貼圖 2D 像素繪製與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成實機表現、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM 量測；純計算守門已由三層 helper 覆蓋，未在 GL 組裝路徑重複塞守門。
- 掃描期間 transient 觀察：並行 data／components 切片曾在工作副本根目錄留下三個 `r9probe*-tmp.ts` 臨時探針（非 three 切片產物，未進入口徑依賴圖、不影響 build）；收尾前已由所屬切片清除，最終 tsc 0 診斷、根目錄無 `probe-*`／`.orig`／`.bak` 殘留。

## Section 187（第九輪）data 與 components 純邏輯層複掃結論

- 觀察：本輪切片範圍維持 `src/data/`（auditPrompt、creatureInspections、horrorRoomSpecs、laboratoryData、monologue、propInspections、puzzleData、puzzleEngine、saveSlots、scaleExpansionData、settings、version）與 `src/components/` 純 helper（dialogFocus、dockNavigation、inspectLabels、joystickInput、localizedText、menuPanels、phaseFlow、progress、saveFormat、saveZone、touchLayout）；TSX 元件內聯渲染、`useDialogFocus` hook、`src/three/` 依職責邊界未碰。起點基線由 Organizer 確認：vdb 0.45／0.45.0、tsc strict 0 診斷、699 測全綠、雙 base build 成功；本輪開頭已於工作副本重跑同一基線，結果一致。
- 複掃方式：逐檔複讀來源與既有 `.test.ts`，並以 headless 退化輸入掃描（null／undefined、非數字、NaN／±Infinity、非字串、非陣列、非物件、純量、陣列混入）逐支呼叫匯出純函式，核對既有守門是否真的落地。
- 既有守門覆蓋充分、本輪未硬塞修改的複查結論：
  - 非有限／NaN／Infinity：`settings`（finiteNumber 守門音量與靈敏度）、`puzzleEngine`（normalizeLoopLevel 整數守門、normalizeSaveState 清單過濾）、`joystickInput`（座標 finite 守門、半徑／閾值回落）、`progress`（done／total finite 守門）、`inspectLabels`（count／total finite 守門）、`saveFormat`（ts finite 與 Date NaN 雙守門）、`touchLayout`（width／height finite 守門）、`getLoopDefaultScale`（Number.isFinite 守門）。
  - 除零與負除數：`progress.computeProgressPercent`（`total <= 0` 回落 0）、`joystickInput`（半徑 >0 才採用）、`computeSubAreaCamera`（`Math.max(1, gridCols/gridRows)` 下限守門）；其餘除法皆乘固定常數或註冊表鎖定尺寸，無負除數路徑。
  - 未知 enum／key 無回退：`settings`（quality／handedness 白名單回落）、`puzzleEngine`（puzzleId／zoneId／lang 註冊表過濾）、`saveZone.resolveSavedZoneId`（hasOwnProperty 防原型污染）、`getZonePuzzleId`（非字串不進 `in` 運算子）、`getPropInspection`／`getCreatureInspection`（非字串與空碼回落 null）、`isFixedScaleZone`、`menuPanels.isAnyPanelOpen`（nullish／非物件回 closed）、`groupZonesByFloor`（nullish／非陣列收斂）。
  - 非陣列／非物件／可選值：`normalizeSaveState`（plainRecord 收斂陣列與純量、progress record 非物件收斂）、`normalizeStringList`、`saveSlots`（entry 逐筆驗證、store roots 收斂）、`monologue.shouldPlayMonologue`（line 物件與 once 布林守門、heard 非陣列收斂）。
  - 索引越界／解析退化／trim／去重排序：`saveSlots`（slotId 有限整數非負、去重後升冪排序，last occurrence wins）、`normalizeSaveState`（字串清單 trim 後去重，first occurrence wins）、`resolveRouteNeighbors`（未知 id 錨定首站、環繞 wrap）、`formatSaveTimestamp`（pad2 補零）。
- 資料一致性複掃（腳本 headless 核對，未改任何資料值遷就斷言）：ZONES 連接目標全部可解析、無區內重複連接；EN bundle 與區域／材質鍵集無孤懸；主路排列為全區精確排列；恐怖房碼、inspection id 池互斥、線索序列無環、FLOOR_META 鍵集對齊既有斷言仍成立。連接表中的單向邊皆為刻意設計：Z00 藍圖指引邊、Z20 輪迴重置邊、解謎跨房回程邊（Z23→Z07、Z24→Z11、Z25→Z26、Z26→Z15）、E2／E3／E4 聯動邊與 Z29→Z20 真結局門，非遺漏的反向門；spec 內 `promptEn` 與 EN bundle 逐區比對無漂移。
- 探針觀察到、但本輪判定不落地的退化路徑（root 物件收斂責任歸屬存檔正規化層，或呼叫端恆建構字面物件）：
  - 引擎入口 `collectClueDocument`／`chainPrerequisitesMet`／`interactWithPuzzleNode`／`getMainlineEnhancementState` 對 null／undefined state root 會在讀 `filesCollected` 前拋錯；in-memory state 由 App 恆持有 plain object，持久化讀取一律經 `normalizeSaveState` 收斂為物件，root 收斂不屬於這四支運算入口的職責，未加 root 守門。
  - `computeJoystickInput`／`detectTouchLayout` 對 nullish／非物件參數根會在解構時拋錯；呼叫端（FirstPersonHud）皆由 window／rect 即場建構字面物件，欄位層 finite 守門已在，root 收斂未補。
- 發現 1 處與既有守門聲稱不符的殘漏：`dialogFocus.isDialogFocusable` 謂詞直接讀 `el.hasAttribute`，候選陣列根已有 `Array.isArray` 守門，但陣列內的 null／非物件元素未收斂，會在謂詞上拋錯；R8 複掃結論記載的「null 候選回落」僅覆蓋 current 候選，元素層殘留缺口（見 Section 188 修復）。

## Section 188（第九輪）落地守門修復與新增 headless 測試

- 方案：在 `dialogFocus` 純 helper 內把候選元素收斂補齊到元素層——謂詞對 nullish／非物件／缺少 `hasAttribute` 合約的候選回落為不可聚焦；陣列過濾沿用同一謂詞，壞元素自然剔除。純函式、無 DOM／事件迴圈依賴，可 headless 驗證；未改存檔結構、政策閘項與任何資料值。
- 實作（唯一生產 src 變更）：
  1. `src/components/dialogFocus.ts`（`isDialogFocusable`，line 30–37）— 參數型別放寬為 `T | null | undefined`；開頭先判 `!el || typeof el !== 'object' || typeof el.hasAttribute !== 'function'`，任一成立回 `false`，再讀 `hasAttribute('disabled')` 與 `offsetParent`。`filterDialogFocusables` 仍以該謂詞過濾，非物件候選隨之剔除，不改變既有合法候選的保留順序。
- 新增 headless 測試（node:test + node:assert/strict，未用 approximately，無容差數值比較；只補真實存在的守門行為）：
  - `src/components/dialogFocus.test.ts`：`isDialogFocusable rejects nullish or non-object candidates instead of throwing` — null、undefined、缺 `hasAttribute` 合約的空物件皆回落 `false`。
  - `src/components/dialogFocus.test.ts`：`filterDialogFocusables drops nullish and non-object entries inside the candidate list` — 候選列表混入 null、undefined、字串、數字、空物件時全部剔除，僅保留合法啟用候選。
- 未動 React 渲染路徑、事件迴圈、DOM 焦點 hook；未改幾何表、材質常數、英文 bundle、政策閘項與設計鎖值；未增刪既有測試。

## Section 189（第九輪）回歸自檢、版本與紀律

- 自檢：切片範圍重跑 `npx tsc --noEmit` 0 診斷；全量 `npx tsx --test "src/**/*.test.ts"` 701 測全綠、0 失敗（基線 699 ＋本輪 2 條 headless 守門測試）；`VITE_BASE=/7201map/ npx vite build` 成功（2.69s）、root base `npx vite build` 成功（1.20s）；生產 src 複掃零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error（僅 `src/three/qualityConfig.ts` 註解散文含單字 any，非型別標註，且不在本輪職責層）。
- 實際改動絕對路徑：
  - 生產 src：`/home/user/Doubao/chats/38456889846022658/7201map-v5/src/components/dialogFocus.ts`
  - 測試檔：`/home/user/Doubao/chats/38456889846022658/7201map-v5/src/components/dialogFocus.test.ts`
- 新增測試名稱與所屬檔：
  - `isDialogFocusable rejects nullish or non-object candidates instead of throwing`（`src/components/dialogFocus.test.ts`）
  - `filterDialogFocusables drops nullish and non-object entries inside the candidate list`（`src/components/dialogFocus.test.ts`）
- 記為待辦、本輪未硬做（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈／DOM 焦點驗證，headless ctx 為 no-op stub）：TSX 元件內聯 `Number(e.target.value)`、`toFixed`、list map 渲染；`useDialogFocus` hook 的 DOM 焦點行為；材料貼圖像素繪製；SceneEngine 渲染迴圈與碰撞；長時間幀數／VRAM 量測。引擎入口與搖桿／觸控版面 helper 的 nullish root 收斂屬呼叫端／正規化層職責，本輪保留原狀未補。
- 版本與快照：切片階段依委派紀律未自行 bump、未自行打包；三檔當時維持 `vdb 0.45`／`0.45.0`，整合階段統一升至 `vdb 0.46`／`0.46.0` 並打包快照（見 Section 193）；父目錄既有歷史 zip 全數保留，未刪除其他版本包。
- 紀律：未 commit／push／deploy；未動 `public/`（BGM 預載與孤兒音訊逐件保留）、`node_modules` symlink（未刪除、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；本輪 headless 探針暫存檔已於回歸前清除，未進入 `src/` 或打包。政策閘項維持原狀：`persistSaveState` 讀時正規化、寫入保留原樣；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨。設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。

## Section 193（第九輪）Organizer 整合、版本同步與快照打包

- 整合獨立回歸（不沿用切片自檢，重跑於工作副本）：`npx tsc --noEmit` 0 診斷；全量 `npx tsx --test "src/**/*.test.ts"` 701 測全綠、0 失敗（基線 699 ＋R9 兩條 headless 守門測試，three 切片無新增）；`VITE_BASE=/7201map/ npx vite build` 成功（1.33s）、root base `npx vite build` 成功（1.15s）。
- 生產碼 diff 覆核：本輪唯一生產行為變更為 `src/components/dialogFocus.ts` 的 `isDialogFocusable` 候選元素層收斂——nullish／非物件／缺少 `hasAttribute` 合約的候選回落 `false`，`filterDialogFocusables` 沿用同謂詞剔除壞元素，合法候選順序不變；`src/three/` 全目錄零寫入。另一檔 `dialogFocus.test.ts` 為守門補強。禁用標註複掃：零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error；無 `probe-*`／`*probe*`／`.orig`／`.bak` 殘留（並行切片中途留下的三個 `r9probe*-tmp.ts` 已於回歸前清除）；測試未用 approximately。
- 版本同步（實質變更：一處守門加固＋兩筆補測，三檔同升）：`src/data/version.ts`、`package.json`、`metadata.json` 由 `vdb 0.45`／`0.45.0` 統一升至 `vdb 0.46`／`0.46.0`；`version.test.ts` 對稱性斷言 2 筆全綠。
- 快照打包：`7201map-vdb0.46-src.zip`（扁平根目錄，`zip -r -y` 保留 symlink 本體）；排除 `node_modules/*`、`dist/*`、`build/*`、`coverage/*`、`.git/*`、`.aistudio/*`、`*.log`、`.env`／`.env.local`、`reference/screens/*`、`reference/teaser/*`、`reference/monsters/*`、`reference/props/*`；保留 `.env.example` 與 `reference/horror-wip/`。包內三檔版本與磁碟一致（`vdb 0.46`／`0.46.0`）；BGM 14 件預載與孤兒 `08_nose_zone_B/C` 完整保留，`public/` 共 19 檔未增刪。
- 歷史快照：父目錄既有 `0.40`／`0.41`／`0.42`／`0.44`／`0.45`（及更早）zip 全數保留，未刪除其他版本包；`0.43` 包已於前序輪次遺失，未回溯重建。
- 紀律：未 commit／push／deploy；未動 `public/`、`node_modules` symlink（未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；政策閘項與設計鎖值維持原狀。

## Section 194（第十輪）data 與 components 純邏輯層複掃結論

- 觀察：本輪切片範圍維持 `src/data/`（auditPrompt、creatureInspections、horrorRoomSpecs、laboratoryData、monologue、propInspections、puzzleData、puzzleEngine、saveSlots、scaleExpansionData、settings、version）與 `src/components/` 純 helper（dialogFocus、dockNavigation、inspectLabels、joystickInput、localizedText、menuPanels、phaseFlow、progress、saveFormat、saveZone、touchLayout）；`src/three/`、TSX 元件內聯渲染路徑、`useDialogFocus` hook 依職責邊界未碰。起點基線由 Organizer 確認：vdb 0.46／0.46.0、tsc strict 0 診斷、701 測全綠、雙 base build 成功；本輪開頭已於工作副本重跑同一基線，結果一致。
- 複掃方式：逐檔複讀來源與既有 `.test.ts`，並以 headless 退化輸入（null／undefined、NaN／±Infinity、非字串、非陣列、非物件、純量、混入陣列）逐支呼叫匯出純函式核對既有守門是否真的落地；另以置於專案目錄之外（`/tmp`）的臨時探針核對資料一致性，探針不進入 `src/` 或打包依賴圖。
- 既有守門覆蓋充分、本輪未硬塞修改的複查結論：
  - 非有限／NaN／Infinity：`settings`（finiteNumber 守門音量與靈敏度）、`puzzleEngine`（normalizeLoopLevel 整數守門、normalizeSaveState 清單過濾）、`joystickInput`（座標 finite 守門、半徑／閾值回落）、`progress`（done／total finite 守門）、`inspectLabels`（count／total finite 守門）、`saveFormat`（ts finite 與 Date NaN 雙守門）、`touchLayout`（width／height finite 守門）、`getLoopDefaultScale`（Number.isFinite 守門）。
  - 除零與負除數：`progress.computeProgressPercent`（`total <= 0` 回落 0）、`joystickInput`（半徑 >0 才採用）、`computeSubAreaCamera`（`Math.max(1, gridCols/gridRows)` 下限守門）；其餘除法皆乘固定常數或註冊表鎖定尺寸，無負除數路徑。
  - 未知 enum／key 無回退：`settings`（quality／handedness 白名單回落）、`puzzleEngine`（puzzleId／zoneId／lang 註冊表過濾）、`saveZone.resolveSavedZoneId`（hasOwnProperty 防原型污染）、`getZonePuzzleId`（非字串不進 `in` 運算子）、`getPropInspection`／`getCreatureInspection`（非字串與空碼回落 null）、`isFixedScaleZone`、`menuPanels.isAnyPanelOpen`（nullish／非物件回 closed）、`groupZonesByFloor`（nullish／非陣列收斂）、`phaseFlow` 謂詞（nullish／非字串／未知階段回落 false）。
  - 非陣列／非物件／可選值：`normalizeSaveState`（plainRecord 收斂陣列與純量、progress record 非物件收斂）、`normalizeStringList`、`saveSlots`（entry 逐筆驗證、store roots 收斂）、`monologue.shouldPlayMonologue`（line 物件與 once 布林守門、heard 非陣列收斂）、`interactWithPuzzleNode`（progressRecord 非物件收斂、原始步驟清單非陣列收斂）。
  - 索引越界／解析退化／trim／去重排序：`saveSlots`（slotId 有限整數非負、去重後升冪排序，last occurrence wins）、`normalizeSaveState`（字串清單 trim 後去重，first occurrence wins）、`resolveRouteNeighbors`（未知 id 錨定首站、環繞 wrap）、`formatSaveTimestamp`（pad2 補零）、Z29 記憶片段 `[step-1] ?? ''` 越界回落空字串。
- 資料一致性探針結果（未改任何資料值遷就斷言）：37 區、13 線索文件、9 解謎定義、20 條內白。連接目標全部可解析為註冊區、null 目標為刻意封閉死路，無區內重複連接；各區材質引用全部命中材質卡且無重複；EN bundle 37 區／12 材質鍵集無孤懸；`FLOOR_META` 與 `FLOOR_ORDER` 鍵集對齊，每區 floor 皆可解析；`MAIN_ROUTE_ORDER` 為全區精確排列（無重複、無遺漏）；六個恐怖房碼全部解析為註冊區且基底幾何存在；creature／prop inspection id 池互斥、各自唯一；線索先決鏈無自環或環路；各區×各規模預設的 metrics／子區／鏡頭剛體皆為有限正值，子區 col/row 在網格範圍內、centerNorm 落在 [-0.5, 0.5]；材質 PBR 粗糙度／金屬度在 [0,1]、色票為六位十六進制。
- 探針觀察到、但本輪判定不落地的退化路徑（root 物件收斂責任歸屬存檔正規化層或呼叫端，沿用 R9 判定）：
  - 引擎入口 `collectClueDocument`／`chainPrerequisitesMet`／`interactWithPuzzleNode`／`getMainlineEnhancementState` 對 null／undefined state root 會在讀 `filesCollected` 前拋錯；in-memory state 由 App 恆持有 plain object，持久化讀取一律經 `normalizeSaveState` 收斂為物件，root 收斂不屬於這四支運算入口的職責，未加 root 守門。
  - `computeJoystickInput`／`detectTouchLayout`／`assembleAuditPrompt` 對 nullish／非物件參數根會在解構時拋錯；呼叫端皆由 window／rect／字面選項即場建構，欄位層 finite 守門已在，root 收斂未補。

## Section 195（第十輪）落地切片 — 無程式碼變更

- 方案：本輪複掃未發現可在 headless／型別／資料層安全落地的真實缺口，依「不為改而改」紀律不補守門、不補脫節斷言；既有守門已覆蓋的行為不重複塞斷言。
- 實作：生產 src 零寫入；未新增或刪減測試；未調整資料值／幾何表／材質常數／英文 bundle／政策閘項與設計鎖。變更清單：無。絕對路徑層面：`src/data/` 與 `src/components/` 全目錄逐檔複讀，零寫入。
- 自檢：data／components 生產碼複掃零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error；臨時探針檔全部位於 `/tmp/r10probe/`，工作副本根目錄與 `src/` 無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留；測試未使用 approximately，容差維持 Math.abs 差值 1e-9／1e-6。

## Section 196（第十輪）回歸自檢、版本與紀律

- 自檢（切片範圍重跑於工作副本）：
  - `npx tsc --noEmit`：0 診斷（與基線一致）。
  - 切片子集 `npx tsx --test "src/data/**/*.test.ts" "src/components/**/*.test.ts"`：304 測試、304 pass、0 fail。
  - 全量 `npx tsx --test "src/**/*.test.ts"`：701 測試、701 pass、0 fail（與基線一致，本輪無新增測試）。
  - 雙 `vite build`：`VITE_BASE=/7201map/ npx vite build` 成功（1.36s）；root base `npx vite build` 成功（1.16s）。
- 版本與快照：切片階段依委派紀律未自行 bump、未自行打包；三檔維持 `vdb 0.46`／`0.46.0`。整輪無實質程式碼變更，整合階段依版本規則不 bump，維持 `vdb 0.46`／`0.46.0`，快照為同版本刷新（見 Section 200）；父目錄既有歷史 zip 全數保留，未刪除其他版本包，未回溯重建遺失版本。
- 紀律：未 commit／push／deploy；未動 `public/`（19 檔，BGM 14 件預載與孤兒 `08_nose_zone_B/C` 完整保留）、`node_modules` symlink（未刪除 symlink、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；未改 `src/three/` 與任何 TSX 元件。
- 政策閘項維持原狀：`persistSaveState` 寫前正規化（舊版單槽刻意「讀時正規化、寫入保留原樣」向前相容縫）；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼刻意保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨；SettingsDrawer 滑桿本機鉗制（App updateSettings 在 setState 與 persist 前已 normalizeSettings）。
- 設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；角色 耳穆聞／眼龔瞻／鼻祁薰／口駱飫；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴，未臆造返回 menu 邊。
- 殘留風險與待辦（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈／DOM 焦點驗證，headless 為 no-op stub，不硬做）：TSX 元件內聯 `Number(e.target.value)`、`toFixed`、list map 渲染；`useDialogFocus` hook 的 DOM 焦點行為；材料貼圖 2D 像素繪製與 UV 重映射；SceneEngine 渲染迴圈與實機碰撞；InstancedMesh／光源／Object3D 生命週期；WebAudio 播放與雜音合成實機表現；長時間幀數／VRAM 量測。引擎入口與搖桿／觸控／提示詞組裝 helper 的 nullish root 收斂屬呼叫端／正規化層職責，本輪保留原狀未補。

## Section 197（第十輪）three 層純決策路徑複掃結論 — 已閉合、本輪無改動

- 觀察：複掃範圍同 R9 職責邊界，`src/three/` 全部模組（creatures／creatureShape／creatureParams／enhancements／materials／props／detailDressing／scaleExpander／inspectProps／cassettePlayers／archiveCabinets／footstepSystem／interactionTargets／rayHitTarget／wakePose／crosshairLabels／resourceOwnership／zoneRegistry／portalConsistency／portalAlignment／portalApertures／portalAnimation／portalConnector／reducedMotion／qualityConfig／seedRng／zoneLighting／minimapModel／instanceDisposal／soundEffects／bgmManager／lifecycleGuards／menuBackdrop／menuBackdropParams／firstPersonController／SceneEngine 委派純 helper／`builders/*` 內部可抽 helper）；`src/data/`、`src/components/` 依邊界未碰。起點基線由 Organizer 確認：vdb 0.46／0.46.0，tsc strict 0 診斷，701 測試全綠，雙 base build 成功；本輪開頭已於工作副本重跑同一基線，結果一致。
- 方案：逐複習既有守門面，只找可在 headless／型別層安全落地的真實殘漏；既有守門已覆蓋者不硬塞修改、不寫脫節斷言；型別閉合不可達項（以 Kind 編型索引的記錄、上游來自常數幾何表且既有 Math.max 下限的寬高／count／seed）不重複塞守門。
- 複掃方式：逐檔複讀 three-free 模組來源與既有 `.test.ts`；另在專案目錄之外放置臨時 fuzz 探針（`.r10probe/`，位於工作副本目錄之外，收尾前已刪除），對匯出純函式灌入 null／undefined／NaN／±Infinity／非字串／非陣列／非物件輸入；第二輪以合法形狀 root 混入退化欄位，核對既有守門是否真的落地、有無內部拋錯或 NaN 外洩。
- 複查結論逐項（沿用 R9 分類）：
  - 非有限向量／角度／距離／尺寸：`normalizeAngle`（非有限回落 0，±π／跨零 wrap 閉合）、`applyLookDelta`／`computeYawPitchFromLook`（座標與敏感度非有限回落）、`findNearestPortalInReach`（座標／方向／最大距離非有限回落 null）、`sampleFloorElevation`（x/z 非有限回落 floorY）、`computeRoomWalkBounds`（metrics 非有限回落 4×4×2.6）、`normalizeRoomBounds`（逐欄非有限回落並交換倒置邊界）、`computeMinimapProjection`／`projectWorldToMinimap`（尺寸／座標非有限回落中心）、`clampDimension`／`clampHeadRadius`（非有限回落軌道下限）、`resolveMenuMotionParams`／`computeCameraDrift`／`computeSwayAngle`／`computeTubeIntensity`（振幅／期間／相位非有限回落近 rest）、`computeBreath`／`computeSway`（elapsed／振幅／頻率／相位守門）；fuzz 第二輪對合法 root 灌入退化欄位無拋錯、數值輸出未外洩 NaN。
  - 除零與負除數：`resolveObstacleCollisions`（distSq > 1e-8 才開方與反推）、`findNearestPortalInReach`（dist > 0.001 才取倒數）、`computeYawPitchFromLook`（水平距離 Math.max 0.0001 下限）、`scaleInstancedClutterCount`（base ≤0 回落 0）、`detectRecommendedQuality`（寬高／核心數非有限回落桌面預設）、`resolveRendererDegradation`（DPR／cap 非有限或非正回落 1）、`planContextRestore`／`resolveRestoreDimensions`（尺寸非有限回落 1280×720）、`loopFadeState`（duration ≤0／currentTime 負值回落中性 base，windowSec >0 才相除）；其餘除法皆乘固定常數、常數列長（cols=14、stepCount=12、rows=2、pleatCount 4/6）或鎖定幾何表，無負除數路徑。
  - 未知 kind／key 回退：`candidatePriority`／`INTERACTION_REACH[kind]`、`getZoneNarrativeProfile`（未知／非字串回落 dorm 檔）、`getQualityProfile`（未知 preset 回落 standard）、`resolveBulkheadTone`／`resolveBulkheadPalette`（未知 tone 回落 warm 基線）、`themeForZone`（未知區回落 exploration）、`selectDetailTierCount`／`scaleInstancedClutterCount`（非法 tier 回落 tier 2）、`resolveDustCount`（tier 查表回落 tier 1）、`getDefaultSurfaceForZone`（未知區回落 concrete）；`SURFACE_PROFILES`／`ZONE_DEFAULT_SURFACE`／`KIND_MOTION_FREQ`／`DUST_BY_TIER`／`LIMB_SEGMENTS_BY_TIER`／`SCALE_AREA_FACTOR`／`CLUTTER_TIER_MULTIPLIER` 查表皆有未知回落。
  - 非陣列輸入／可選值未守門：`splitDisposableMaterials`（單件／陣列／nullish 收斂）、`collectDisposableTextures`（非物件回落空清單）、`getActiveZoneColliders` 雙清單非陣列收斂、`collectOpenApertures`（nullish portals 回落 out）、`isCandidatePickable`（可選 angle／visible／priority 逐欄守門）、`isSharedMaterial`／`isSharedTexture`（nullish 回落 false）。
  - 索引越界／歸一化退化／角度 wrap／clamp 邊界／dot·cross 退化／索引與變體樣式退化：`footstepSystem` stepIndex／variantIndex／rng sample 非有限與負值回落左腳／中性幀；`findOverlappingPortals`（非有限寬度與橫向座標剔除，margin 非有限回落 0）；`resolveSlideTravel`（寬度與 clearance 非有限回落 0，travel 鉗在 ratio 與可用餘量內）；`resolveHingeAngles`（非有限／外開角度鉗回內側）；`wakePose.smoothstep01`（非有限 t 回落 0）；`stepFirstPersonMotion` 移動向量長度閾值 >0.0001 才歸一化，`safeDt ≥0.001` 才除以取速率；SceneEngine 內 `_forward`／`_move` 同樣有 lengthSq 守門；其餘 crossVectors／normalize 行為屬 three 本機安全退化，記 GL 待辦。
- 探針觀察到、但判定不落地的退化路徑：
  - fuzz 第一輪 1222 次呼叫中，拋錯全部來自把純量傳進型別合約要求陣列／物件／函式的 root（`resolveRayHitTarget`／`findTargetOwner`／`resolveInteractionTarget`／`clampToWalkBounds` obstacles／`detectPortalThresholdCrossing` openApertures／`findNearestPortalInReach` playerPos·lookDir／`computeYawPitchFromLook` pos·target／`isCandidatePickable` candidate／`isSharedMaterial` sharedMaterials）；這些 root 由引擎即場建構陣列／物件，屬型別閉合不可達輸入，root 收斂責任比照 R9 歸呼叫端／正規化層，不在 helper 補脫節守門。
  - fuzz 第二輪合法形狀 root 混入退化欄位：唯一數值外洩鏈為 `rotateVecY`／`transformPointToAdjacentLocal` 對非有限向量分量未收斂（輸出 NaN／±Infinity）。呼叫鏈兩條：`computeAdjacentRoomTransform` 的 portalA/B 座標來自 `computeDoorPortalSpecs`／`findMatchingReturnPortal` 合成後門，由常數幾何表 metrics 派生；`transformPlayerAcrossPortal` 的 fpState 由 `stepFirstPersonMotion` 逐幀正規化（非有限回落 bounds 中心／零基線）。非有限分量只能在上游已外洩的前提下進入，與 R9 保留的常數來源／內部建構合約同類；依「型別閉合不可達項不重複塞守門」保留原狀，未補向量分量守門，亦未補脫節斷言。
- 型別閉合不可達項未重複塞守門：`inspectProps` HIT_PROXY 以 InspectPropKind 編型索引；`creatures` CREATURE_MATERIAL_KEYS 以 CreatureKind 編型索引；門寬高／count／seed 上游來自常數幾何表與既有 Math.max 下限（`computeDoorPortalSpecs` 寬高由 ZONE_BASE_GEOMETRY 常數表派生，既有 Math.max 下限完好；detailDressing 各堆疊 count 由 `selectDetailTierCount` 常數字面三元組派生）。
- 既有守門但缺測試覆蓋的匯出純函式複核結論：三層所有可 headless 抽出的純 helper 皆已有對應 `.test.ts` 引用；無測試引用的匯出僅剩 GL 組裝（各 `create*` prop／shell／clutter／material library／`buildZ*`／`buildRoomShell`／`addInstancedZoneClutter`）、WebAudio 播放方法（`playSurfaceFootstep`／`playFootstepCue`／`playFlashlightClick`／`playDoorTransitionCue`／`playArchiveCabinetCue`／`playPuzzleSoundCue`）與 DOM／音訊 orchestration（`registerCassettePlayers`／`stopCassetteUrl`），皆屬需 WebGL／AudioContext／事件迴圈驗證路徑，依紀律記待辦不硬做、不補脫節斷言。

## Section 198（第十輪）three 層落地切片 — 無程式碼變更

- 方案：本輪複掃未發現可在 headless／型別層安全落地的真實缺口，依「不為改而改」紀律不補守門、不補脫節斷言。
- 實作：未改動任何生產 src 檔、未新增或刪減測試、未調整資料值／幾何表／材質常數／政策閘項。變更清單：無。絕對路徑層面：`src/three/` 全目錄逐檔複讀，零寫入。
- 自檢：三層生產碼複掃零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error（僅 `src/three/qualityConfig.ts` 註解散文含單字 any，非型別標註，屬誤報）；測試未使用 approximately，容差維持 Math.abs 差值 1e-9／1e-6。

## Section 199（第十輪）three 層回歸自檢、版本與紀律

- 自檢（切片時重跑於工作副本）：
  - `npx tsc --noEmit`：0 診斷（與基線一致）。
  - 全量 `npx tsx --test "src/**/*.test.ts"`：701 測試、701 pass、0 fail；three 層 `npx tsx --test "src/three/**/*.test.ts"`：397 測試、397 pass、0 fail（無連帶回歸）。
  - 雙 `vite build`：`VITE_BASE=/7201map/ npx vite build` 成功（1.46s）；root base `npx vite build` 成功（1.14s）。
- 實際改動絕對路徑：
  - 生產 src：無（零寫入）。
  - 測試檔：無（未新增／刪減）。
- 新增測試名稱與所屬檔：無。
- 待辦項（同 R9 邊界，需 canvas 2D 像素／WebGL／AudioContext／事件迴圈／軟體 GL 偵測／長時量測，headless 為 no-op stub，不硬做）：材料貼圖 2D 像素繪製與 UV 重映射；SceneEngine 渲染迴圈與實機碰撞；InstancedMesh／光源／Object3D 生命週期；WebAudio 播放與雜音合成實機表現；PMREM 環境貼圖；軟體 GL 偵測；長時間幀數／VRAM 量測。純計算守門已由三層 helper 覆蓋，未在 GL 組裝路徑重複塞守門。
- 版本與快照：three 切片無實質變更，依委派紀律未自行 bump、未打包；三檔維持 `vdb 0.46`／`0.46.0`。整輪無實質程式碼變更，整合階段依版本規則不 bump，維持 `vdb 0.46`／`0.46.0`，快照為同版本刷新（見 Section 200）；父目錄既有歷史 zip 全數保留，未刪除其他版本包。
- 紀律：未 commit／push／deploy；未動 `public/`（19 檔，BGM 預載與孤兒音訊完整保留）、`node_modules` symlink（未刪除 symlink、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；未改 `src/data/`、`src/components/`。臨時 fuzz 探針置於專案目錄之外（`.r10probe/`），收尾前已刪除，工作副本根目錄與 `src/` 無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。
- 政策閘項與設計鎖維持原狀：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴。

## Section 200（第十輪）Organizer 整合、版本判定與快照刷新

- 整合獨立回歸（不沿用切片自檢，重跑於工作副本）：`npx tsc --noEmit` 0 診斷；全量 `npx tsx --test "src/**/*.test.ts"` 701 測全綠、0 失敗（與基線一致，本輪無新增測試）；`VITE_BASE=/7201map/ npx vite build` 成功（1.44s）、root base `npx vite build` 成功（1.13s）。
- 生產碼 diff 覆核：兩切片皆零生產 src 寫入、零測試增刪；`src/three/` 全目錄零寫入，`src/data/`、`src/components/` 純 helper 無改動。禁用標註複掃：零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error；無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留（並行切片臨時探針皆置於專案目錄之外並已清除）；測試未用 approximately。
- 版本判定：本輪無實質程式碼變更（無生產修復、無補測），依版本規則**不 bump**，三檔維持 `vdb 0.46`／`0.46.0`（`src/data/version.ts`、`package.json`、`metadata.json` 與磁碟一致）；`version.test.ts` 對稱性斷言 2 筆全綠。
- 快照刷新：`7201map-vdb0.46-src.zip` 以同版本重新打包（扁平根目錄，`zip -r -y` 保留 symlink 本體），載入本輪 Section 194–200 日誌；排除規則同前：`node_modules/*`、`dist/*`、`build/*`、`coverage/*`、`.git/*`、`.aistudio/*`、`*.log`、`.env`／`.env.local`、`reference/screens/*`、`reference/teaser/*`、`reference/monsters/*`、`reference/props/*`；保留 `.env.example` 與 `reference/horror-wip/`。包內三檔版本與磁碟一致（`vdb 0.46`／`0.46.0`）；BGM 14 件預載與孤兒 `08_nose_zone_B/C` 完整保留，`public/` 共 19 檔未增刪。
- 歷史快照：父目錄既有 `0.40`／`0.41`／`0.42`／`0.44`／`0.45`（及更早）zip 全數保留；本次僅刷新同版本 `0.46` 包，未刪除其他版本快照；`0.43` 包已於前序輪次遺失，未回溯重建。
- 紀律：未 commit／push／deploy；未動 `public/`、`node_modules` symlink（未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；政策閘項與設計鎖值維持原狀。

## Section 201（第十一輪）data 與 components 純邏輯層複掃結論

- 觀察：複掃範圍同 R11 委派邊界——`src/data/` 全檔（auditPrompt、creatureInspections、horrorRoomSpecs、laboratoryData、monologue、propInspections、puzzleData、puzzleEngine、saveSlots、scaleExpansionData、settings、version）與 `src/components/` 純 helper（dialogFocus、dockNavigation、inspectLabels、joystickInput、localizedText、menuPanels、phaseFlow、progress、saveFormat、saveZone、touchLayout 及其 `.test.ts`）；`App.tsx`／`main.tsx` 僅複核型別接線與 helper 呼叫合約，未碰 TSX 內聯渲染、事件取值與 DOM 行為；`src/three/`、`useDialogFocus.ts` hook 未碰。起點基線由 Organizer 確認：vdb 0.46／0.46.0，tsc strict 0 診斷，701 測試全綠，雙 base build 成功；本輪開頭已於工作副本重跑同一基線，結果一致。
- 方案：逐檔複讀來源與既有測試，逐項複習既有守門面（非有限／NaN／Infinity 入參、除零與負除數、未知 enum／key／kind 回退、非陣列／非物件／可選值收斂、字串 trim／去重／排序、索引越界、時間戳／解析退化、資料一致性）；另在專案目錄之外放置臨時 fuzz 探針（`/tmp/r11probe/`，收尾前已刪除），對匯出純函式灌入 null／undefined／NaN／±Infinity／非字串／非陣列／非物件輸入，第二輪以合法形狀 root 混入退化欄位，核對既有守門是否落地、有無內部拋錯或 NaN 外洩。
- 既有守門複查結論逐項：
  - 非有限／退化入參：`normalizeLoopLevel`（非數字／非整數／NaN 回落 1，夾進 1..5）、`normalizeSettings`（逐欄 finiteNumber 守門＋clamp，未知鍵丟棄）、`getInspectCardLabels`（total 非有限或非正回落 0，count 夾進 [0,total] 並 floor）、`computeJoystickInput`（座標非有限回落中性；半徑非正／非有限回落預設環；threshold 非有限回落預設並夾進 [0,1]）、`computeProgressPercent`／`buildProgressRow`（分母非有限／非正回落 0%，done 夾進 [0,total]）、`formatSaveTimestamp`（非有限與不可解析日期回落 em dash，非數字回落佔位）、`detectTouchLayout`（尺寸非有限回落僅 coarse 判定的桌面預設）、`getLoopDefaultScale`（非有限／非數字回落 F0）；fuzz 第二輪合法 root 混入退化欄位無拋錯、數值輸出未外洩 NaN。
  - 除零與負除數：`computeSubAreaCamera` 格寬／格深以 `Math.max(1, gridCols／gridRows)` 當除數；其餘除法皆乘固定常數或常數列長，無負除數路徑。
  - 未知 enum／key／kind 回退：`resolveSavedZoneId`（非字串或未註冊回落 undefined，原型鍵不收）、`getZonePuzzleId`（非字串先回落 null 才進 `in` 運算；Z07 特例其餘回落 null）、`isBootPhase`／`canTransition`（未知／nullish／非字串回落 false）、`getCreatureInspection`／`getPropInspection`（非字串／空串回落 null，精確比對、刻意不 trim，既有測試固定斷言含空白輸入回落 null）、`getZoneSubAreas`（未註冊 zone 回落空子區清單，不解引用 geo）、`openPanelState`（switch 窮舉五個面板 id，其餘保持全閉）。
  - 非陣列／非物件／可選值收斂：`normalizeSaveState`（root 收斂 plainRecord；puzzlesSolved／filesCollected／heardMonologues／兩份 inspection 清單逐欄非陣列回落空清單；stepProgress 非物件回落空記錄）、`normalizeStringList`（過濾非字串、trim、首次出現去重）、`shouldPlayMonologue`（line 非物件／once 非布林回落 false；heardIds 非陣列回落空清單）、`recordedMonologueIds`（非陣列回落空清單）、`filterDialogFocusables`／`indexOfFocusable`（非陣列回落空集）、`groupZonesByFloor`（非陣列 zones 回落空清單，樓層群組仍完整輸出）、`isAnyPanelOpen`（非物件回落 false）、`normalizeEntry`（saveSlots 逐欄守門，slotId 非有限／非整數／負值丟棄，label 空白回落預設名，updatedAt 非有限回落 Date.now()）。
  - 資料一致性既有斷言：zone id 唯一且雙語完備；連接 target 皆解析到註冊區；材質引用皆解析到材質卡且無重複；EN bundle 無孤兒 id 且每區／每卡皆有條目；相機三元組槽位固定、座標與 FOV 有限；樓層皆解析到 FLOOR_META；主路順序無重複且為全區排列；恐怖房六碼對齊區冊與基準幾何；inspection 兩池互斥；線索序列 ⊆ nodes、節點 id 唯一；先決線索鏈無環、自Deadlock 檢查通過；獎勵線索皆存在且列入授予謎題；PUZZLE_ORDER 與定義鍵集對齊。
- 探針觀察到、但判定不落地的退化路徑：fuzz 第一輪 14 次拋錯全部來自把 null／undefined（及脫節純量）傳進型別合約要求物件 root 的入口——`collectClueDocument`／`chainPrerequisitesMet`／`interactWithPuzzleNode`／`getMainlineEnhancementState` 的 state root，與 `assembleAuditPrompt` 的 zone／scaleSpec root。這些 root 由呼叫端即場從 `ZONE_MAP`／`SCALE_PRESETS` 常數表構建（`PromptAuditModal` 傳入 `SCALE_PRESETS[scalePreset]`，App 傳入註冊區物件），屬型別閉合不可達輸入；合法形狀 root 混入標量欄位的退化路徑已由既有測試覆蓋且守門落地。依 R9／R10 既定政策，root 收斂責任歸呼叫端／正規化層，不在 helper 補脫節守門。
- 型別閉合不可達項未重複塞守門：`ZONE_BASE_GEOMETRY`／`PUZZLE_DEFINITIONS` 以註冊表 id 編型索引；`ScalePresetSpec`／`ZoneSpec` root 上游來自常數表；`assembleAuditPrompt` 中文標頭的 `ceilingDelta.toFixed(1)` 僅在合法 spec 上觸達。
- 資料一致性附加複查（唯讀探針，不動資料）：37 區與 ZONE_MAP／MAIN_ROUTE_ORDER 數量一致；`floorLabel` 為各區展示性別名（如過道區「B1 ↔ B2」、解謎區後綴「（解謎）」、Z29 五週目別名），與 FLOOR_META  canonical 樓層名不一致屬刻意文案變體，既有斷言只檢查 `zone.floor` 鍵可解析；單向連接（Z00 藍圖向外、追逐／連接區）為導向表設計，非懸掛連接。以上皆非缺陷，未改任何資料值遷就斷言。

## Section 202（第十一輪）data 與 components 落地切片 — 無程式碼變更

- 方案：本輪複掃未發現可在 headless／型別／資料層安全落地的真實缺口；既有守門與一致性斷言已閉合 fuzz 觀察到的可達退化路徑。依「不為改而改」紀律，不補脫節守門、不寫脫節斷言。
- 實作：未改動任何生產 src 檔、未新增或刪減測試、未調整資料值／幾何表／材質常數／政策閘項。變更清單：無。絕對路徑層面：`src/data/` 與 `src/components/` 全目錄逐檔複讀，零寫入。
- 自檢：兩層生產碼複掃零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error；測試未使用 approximately，容差維持 Math.abs 差值 1e-9／1e-6；`App.tsx`／`main.tsx` 呼叫合約與 helper 型別一致（tsc strict 0 診斷佐證）。

## Section 203（第十一輪）data 與 components 回歸自檢、版本與紀律

- 自檢（切片時重跑於工作副本）：
  - `npx tsc --noEmit`：0 診斷（與基線一致）。
  - 切片子集 `npx tsx --test "src/data/**/*.test.ts" "src/components/**/*.test.ts"`：304 測試、304 pass、0 fail。
  - 全量 `npx tsx --test "src/**/*.test.ts"`：701 測試、701 pass、0 fail（與基線一致，本輪無新增測試）。
  - 雙 `vite build`：`VITE_BASE=/7201map/ npx vite build` 成功（1.26s）；root base `npx vite build` 成功（1.09s）。
- 實際改動絕對路徑：
  - 生產 src：無（零寫入）。
  - 測試檔：無（未新增／刪減）。
- 新增測試名稱與所屬檔：無。
- 待辦項（需 canvas 2D 像素／WebGL／瀏覽器事件迴圈／DOM 焦點驗證，headless 為 no-op stub，不硬做）：TSX 元件內聯 `Number(e.target.value)`、`toFixed`、list map 渲染；`useDialogFocus` hook 的 DOM 焦點行為；材料貼圖 2D 像素繪製與 UV 重映射；SceneEngine 渲染迴圈與實機碰撞；InstancedMesh／光源／Object3D 生命週期；WebAudio 播放與雜音合成實機表現；長時間幀數／VRAM 量測。引擎入口與搖桿／觸控／提示詞組裝 helper 的 nullish root 收斂屬呼叫端／正規化層職責，本輪保留原狀未補。
- 版本與快照：切片階段依委派紀律未自行 bump、未自行打包；三檔維持 `vdb 0.46`／`0.46.0`（`src/data/version.ts`、`package.json`、`metadata.json` 與磁碟一致）；`version.test.ts` 對稱性斷言全綠。整輪無實質程式碼變更，整合階段依版本規則不 bump，維持 `vdb 0.46`／`0.46.0`，快照為同版本刷新（見 Section 207）；父目錄既有歷史 zip 全數保留，未刪除其他版本包，未回溯重建遺失版本。
- 紀律：未 commit／push／deploy；未動 `public/`（BGM 14 件預載與孤兒 `08_nose_zone_B/C` 完整保留）、`node_modules` symlink（未刪除 symlink、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；未改 `src/three/` 與任何 TSX 元件。臨時 fuzz 探針置於專案目錄之外（`/tmp/r11probe/`），收尾前已刪除；工作副本根目錄與 `src/` 無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留（find 計數 0）。
- 政策閘項維持原狀：`persistSaveState` 寫前正規化（舊版單槽刻意「讀時正規化、寫入保留原樣」向前相容縫）；`filesCollected` 對 CLUE_MAP 嚴格過濾（未知／退休碼刻意保留）；Z29 五週目 predicate；lifecycle 守門接真實事件訊號；完整 i18n EN；孤兒音訊取捨；SettingsDrawer 滑桿本機鉗制（App updateSettings 在 setState 與 persist 前已 normalizeSettings）。
- 設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；角色 耳穆聞／眼龔瞻／鼻祁薰／口駱飫；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴，未臆造返回 menu 邊。

## Section 204（第十一輪）three 層純決策路徑複掃結論 — 已閉合、本輪無改動

- 觀察：起點基線由 Organizer 確認（vdb 0.46／0.46.0、tsc strict 0 診斷、701 測試全綠、雙 base build 成功），切片時複跑基線一致。`src/three/` 全目錄（含 `builders/*`）逐檔複讀，職責範圍內模組：creatures、creatureShape、creatureParams、enhancements、materials、props、detailDressing、scaleExpander、inspectProps、cassettePlayers、archiveCabinets、footstepSystem、interactionTargets、rayHitTarget、wakePose、crosshairLabels、resourceOwnership、zoneRegistry、portalConsistency、portalAlignment、portalApertures、portalAnimation、portalConnector、reducedMotion、qualityConfig、seedRng、zoneLighting、minimapModel、instanceDisposal、soundEffects、bgmManager、lifecycleGuards、menuBackdrop、menuBackdropParams、firstPersonController、SceneEngine 委派純 helper。
  - 既有守門複核完好（非有限向量／角度／距離／尺寸、除零與負除數下限、未知 kind／key 回退、非陣列／可選值收斂、索引與變體退化、shared material／texture nullish）：`normalizeAngle`／`applyLookDelta`／`computeYawPitchFromLook`／`findNearestPortalInReach`／`sampleFloorElevation`／`computeRoomWalkBounds`／`normalizeRoomBounds`／`computeMinimapProjection`／`projectWorldToMinimap`／`clampDimension`／`clampHeadRadius`／menuBackdropParams 與 creatureParams 週期／振幅／相位／經過時間守門；`resolveObstacleCollisions`（distSq > 1e-8 才開方反推）、`findNearestPortalInReach`（dist > 0.001 才取倒數）、`computeYawPitchFromLook`（水平距離 0.0001 下限）、`scaleInstancedClutterCount`（base ≤0 回落 0）、`detectRecommendedQuality`／`resolveRendererDegradation`／`resolveRestoreDimensions`／`planContextRestore`／`loopFadeState`（duration ≤0／currentTime 負值回落中性，windowSec >0 才相除）；查表未知回落覆蓋 `candidatePriority`／`INTERACTION_REACH`／`getZoneNarrativeProfile`／`getQualityProfile`／`resolveBulkheadPalette`／`resolveBulkheadTone`／`themeForZone`／`selectDetailTierCount`／`scaleInstancedClutterCount`／`resolveDustCount`／`getDefaultSurfaceForZone`；`splitDisposableMaterials`／`collectDisposableTextures`／`getActiveZoneColliders`／`collectOpenApertures`／`isCandidatePickable`／`isSharedMaterial`／`isSharedTexture` 收斂；footstepSystem stepIndex／variantIndex／rng sample 非有限與負值回落左腳／中性幀；`findOverlappingPortals`（非有限寬度與橫向座標剔除，margin 非有限回落 0）；`resolveSlideTravel`／`resolveHingeAngles` 非有限回落並鉗回內側；`smoothstep01` 非有限 t 回落 0；`stepFirstPersonMotion` 與 SceneEngine 內 `_forward`／`_move` 長度閾值／lengthSq 守門；`PlacementTracker` 矩形非有限／倒置剔除。
  - 測試覆蓋交叉核對：三層所有可 headless 抽出的純 helper 皆有對應 `.test.ts` 引用（自動掃描 NO-TEST 清單為空）；無測試引用的匯出僅剩 GL 組裝（各 `create*` prop／shell／clutter／material library／`buildZ*`／`buildRoomShell`／`addInstancedZoneClutter`）、WebAudio 播放方法（`playSurfaceFootstep`／`playFootstepCue`／`playFlashlightClick`／`playDoorTransitionCue`／`playArchiveCabinetCue`／`playPuzzleSoundCue`）與 DOM／音訊 orchestration（`registerCassettePlayers`／`stopCassetteUrl`／`preloadAllAudio`／`playSting`），屬需 WebGL／AudioContext／事件迴圈驗證路徑，依紀律記待辦不硬做、不補脫節斷言。
  - 兩輪 headless 退化輸入 fuzz（探針置於專案目錄之外 `/tmp/r11probe/`，收尾已刪）：第一輪對純 helper 灌入 NaN／±Infinity／負值／空 root，0 拋錯、0 非有限數值外洩；第二輪對合法形狀 root 混入退化欄位（corrupt state、bad rng、bad quality／preset、corrupt maxAngle、NaN pose），0 拋錯。唯一記錄到的非有限欄位是 `resolveInteractionTarget` 勝者物件保留候選傳入的可選 `angle`／`priority` NaN 欄位：決策路徑已守門（priority 非有限回落 kind 預設、reach／visibility／cone 逐欄把關），下游只消費 winner 的 owner／kind／id／distance，不讀這兩個可選欄位；既有測試明斷言勝者物件身分引用（`resolved === winner`），剝離欄位會破壞現行合約，屬設計中性保留，不另補守門。
- 方案：本輪未發現可在 headless／型別層安全落地的真實缺口；既有守門已覆蓋的路徑不硬塞修改、不寫脫節斷言。型別閉合不可達項（以 Kind 編型索引的 `HIT_PROXY`／`CREATURE_MATERIAL_KEYS`／`SURFACE_PROFILES`／`ZONE_DEFAULT_SURFACE` 等記錄；上游來自常數幾何表且既有 Math.max 下限的寬高／count／seed）不重複塞守門。

## Section 205（第十一輪）three 層落地切片 — 無程式碼變更

- 方案：依「不為改而改」紀律，本輪複掃閉合後不補守門、不補脫節斷言、不調整資料值／幾何表／材質常數／政策閘項。
- 實作：未改動任何生產 src 檔、未新增或刪減測試。變更清單：無。絕對路徑層面：`src/three/` 全目錄逐檔複讀，零寫入；`src/data/`、`src/components/` 未碰。
- 自檢：三層生產碼複掃零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error（僅 `src/three/qualityConfig.ts` 註解散文含單字 any，非型別標註，屬誤報）；測試未使用 approximately，容差維持 Math.abs 差值 1e-9／1e-6；工作副本根目錄與 `src/` 無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留（find 計數 0）。

## Section 206（第十一輪）three 層回歸自檢、版本與紀律

- 自檢（切片時重跑於工作副本）：
  - `npx tsc --noEmit`：0 診斷（與基線一致）。
  - 全量 `npx tsx --test "src/**/*.test.ts"`：701 測試、701 pass、0 fail；three 層 `npx tsx --test "src/three/**/*.test.ts"`：397 測試、397 pass、0 fail（無連帶回歸）。
  - 雙 `vite build`：`VITE_BASE=/7201map/ npx vite build` 成功（1.24s）；root base `npx vite build` 成功（1.08s）。
- 實際改動絕對路徑：
  - 生產 src：無（零寫入）。
  - 測試檔：無（未新增／刪減）。
- 新增測試名稱與所屬檔：無。
- 待辦項（同 R9／R10 邊界，需 canvas 2D 像素／WebGL／AudioContext／事件迴圈／軟體 GL 偵測／長時量測，headless 為 no-op stub，不硬做）：材料貼圖 2D 像素繪製與 UV 重映射；SceneEngine 渲染迴圈與實機碰撞；InstancedMesh／光源／Object3D 生命週期；WebAudio 播放與雜音合成實機表現；PMREM 環境貼圖；軟體 GL 偵測；長時間幀數／VRAM 量測。純計算守門已由三層 helper 覆蓋，未在 GL 組裝路徑重複塞守門。
- 版本與快照：three 切片無實質變更，依委派紀律未自行 bump、未打包；三檔維持 `vdb 0.46`／`0.46.0`（`src/data/version.ts`、`package.json`、`metadata.json` 與磁碟一致）。整輪無實質程式碼變更，整合階段依版本規則不 bump，維持 `vdb 0.46`／`0.46.0`，快照為同版本刷新（見 Section 207）；父目錄既有歷史 zip 全數保留，未刪除其他版本包，未回溯重建遺失版本。
- 紀律：未 commit／push／deploy；未動 `public/`、`node_modules` symlink（未刪除 symlink、未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；未改 `src/data/`、`src/components/`。臨時 fuzz 探針置於專案目錄之外（`/tmp/r11probe/`），收尾前已刪除；工作副本根目錄與 `src/` 無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。
- 政策閘項與設計鎖維持原狀：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；五週目真結局＝鏡體承認自身為鏈、捨棄輪迴；幾何表、材質常數、資料值未改。

## Section 207（第十一輪）Organizer 整合、版本判定與快照刷新

- 整合獨立回歸（不沿用切片自檢，重跑於工作副本）：`npx tsc --noEmit` 0 診斷；全量 `npx tsx --test "src/**/*.test.ts"` 701 測全綠、0 失敗（與基線一致，本輪無新增測試）；`VITE_BASE=/7201map/ npx vite build` 成功（1.27s）、root base `npx vite build` 成功（1.03s）。
- 生產碼 diff 覆核：兩切片皆零生產 src 寫入、零測試增刪；`src/three/` 全目錄零寫入，`src/data/`、`src/components/` 純 helper 無改動，`src/App.tsx`／`src/main.tsx` 型別接線複核一致。禁用標註複掃：零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error；無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留（並行切片臨時探針皆置於 `/tmp/r11probe/` 並已清除）；測試未用 approximately。
- 版本判定：本輪無實質程式碼變更（無生產修復、無補測），依版本規則**不 bump**，三檔維持 `vdb 0.46`／`0.46.0`（`src/data/version.ts`、`package.json`、`metadata.json` 與磁碟一致）；`version.test.ts` 對稱性斷言 2 筆全綠。
- 快照刷新：`7201map-vdb0.46-src.zip` 以同版本重新打包（扁平根目錄，`zip -r -y` 保留 symlink 本體），載入本輪 Section 201–207 日誌；排除規則同前：`node_modules/*`、`dist/*`、`build/*`、`coverage/*`、`.git/*`、`.aistudio/*`、`*.log`、`.env`／`.env.local`、`reference/screens/*`、`reference/teaser/*`、`reference/monsters/*`、`reference/props/*`；保留 `.env.example` 與 `reference/horror-wip/`。包內三檔版本與磁碟一致（`vdb 0.46`／`0.46.0`）；BGM 14 件預載與孤兒 `08_nose_zone_B/C` 完整保留，`public/` 共 19 檔未增刪。
- 歷史快照：父目錄既有 `0.40`／`0.41`／`0.42`／`0.44`／`0.45`（及更早）zip 全數保留；本次僅刷新同版本 `0.46` 包，未刪除其他版本快照；`0.43` 包已於前序輪次遺失，未回溯重建。
- 紀律：未 commit／push／deploy；未動 `public/`、`node_modules` symlink（未 install／rebuild）；未碰 GLB／3D 生成，未宣稱真機 GPU／VRAM／幀數；未執行 git clean；未刪減既有內容與既有測試；政策閘項與設計鎖值維持原狀。

## Section 208（第十二輪）通盤盤點：尺度／主題／模型優化清單

> 本輪用戶明確放開架構與內容幅度（可大改），但仍不推送／部署。以下清單由 Organizer 讀取資料表、builder 入口、props／creatures／materials 後建立，作為切片落地依據；視覺效果需 WebGL／canvas 像素驗證者，代碼層做合理實作並標註待真機驗證，不宣稱幀數／VRAM。

### 208.1 尺度現況（builder 本地常數 ↔ `ZONE_BASE_GEOMETRY`）
- 房間 builder 多以本地 `w/d/h` 常數建殼，與資料表大致一致；走廊 builder 僅存橫寬 `w` 與層高 `h`，長度由軸向 shell 派生。
- 微脫同步：Z21 builder 橫寬 3.2，資料表 3.0（整合時對齊）。
- 偏低層高／偏窄服務空間（可適度放寬，比例維持、眼高 1.7m 不變）：
  - Z06 維修井 6.0×1.25×2.4：橫寬 1.25 過窄、層高 2.4 偏低。
  - Z08 檔案櫃狹道 2.6×8.4×2.5：層高 2.5 偏低。
  - Z14 氣密過渡艙 2.4×3.0×2.8：面積偏小。
  - Z26 秤量調劑室 4.5×4.0×2.9：實驗室偏小。
  - Z28 小室 3.5×2.5×2.6：層高偏低。
  - Z30 3.5×3.0×2.7、Z32 共用浴室 6.0×3.5×2.7、Z35 磁帶檔案 5.0×4.0×2.9、Z38 5.0×4.5×2.9、Z40 4.5×4.0×2.9：按角色微調。
- 刻意局促、**保留原尺度**：Z01 起始宿舍（3.8×4.5×2.7，敘事需要）、Z12 暗區凹室 2.0×2.0×2.6（刻意黑局）、Z03 樓梯井（垂直尺度由 loop 預設決定）。

### 208.2 實驗室主題陳設缺口（對照各區 prompt，目前多為個別內聯或缺失）
- 現有共享低模基元（`props.ts`）：床、床頭櫃與燈、懷錶、鑰匙圈、筆記、鋼筆、打火機、手電筒、檔案櫃、躲藏櫃、操作台、磁帶機、牆上眼球、試劑架、T8 燈具、保溫管、滅火器、地面口、四感雕塑、浮塵、房殼、實例化雜物。
- 待共享化／補強的實驗室陳設：通風櫃（fume hood）、不鏽鋼實驗台、離心機／天平／滴定架、玻璃器皿架（燒杯／燒瓶／量筒）、標本罐（含標本）、閥門手輪、壓力錶、鍋爐本體、琥珀色試劑瓶排、霜花／冰柱細節、電纜橋架、工具工作檯。沿用現有 Box／Capsule／Cylinder 低模風格，不引入外部 GLB 或貼圖資產。

### 208.3 模型與重複造型可優化
- 重複方塊堆疊抽出共用低模基元（帶倒角、板縫、接縫、安裝件），平衡面數與視覺層次，減少各 builder 內聯重複。
- 四怪物（muwen／gongzhan／qixun／luoyu）剪影在 shape bounds 1.3–2.05m 內補頭徑與肢體層次，不可越界；既有高度約 1.7m 鎖定不變。
- 材料維持低飽和灰褐／水泥灰基底，暗紅與墨綠點光；金屬／玻璃／濕潤面只給小面積硬高光；補實驗室金屬與玻璃的層次差異。

### 208.4 測試鎖定與不可刪邊界
- 已鎖測試：怪物高度 bounds（min≥1.3、max≤2.05、約 1.7m）；控制器站立眼高 1.7m；碰撞邊界依 metrics 內縮；材料畫布尺寸下限 64／上限 1024；metrics 有限正值；geometry 覆蓋每區、exactDims 有限。
- 不可刪減：四怪物、既有道具與謎題互動件、37 區、主路順序、五週目結局鏈。
- 硬約束：眼高 1.7m、門 0.95×2.1m、環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f；生產 src 零 `as any`／`: any`／ts-ignore 系列；tsc 0 診斷；測試保持全綠，因資料值或造型變更而過時的斷言同步更新；`public/` 音訊 14 件預載與孤兒 08_nose_zone_B/C 不增刪。

## Section 209（第十二輪 R12-A）資料層尺度／metrics 切片 — 觀察：基線與盤點核對

### 209.1 起點基線（改動前重跑於唯一可動工作副本 `/home/user/Doubao/chats/38456889846022658/7201map-v5`）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：701 測試、701 pass、0 fail、0 cancelled、0 skipped（duration 15.60s）。
- `VITE_BASE=/7201map/ npx vite build`：成功（2.47s）；root base `npx vite build`：成功（2.10s）。
- 基線全綠才開始改動；過程中未先回退任何檔案。

### 209.2 盤點核對（對照 Section 208.1 尺度現況、208.4 測試鎖定與邊界）
- `ZONE_BASE_GEOMETRY` 與 builder 本地殼常數逐一核對：除 Z21 外其餘目標區資料表與 builder 一致；Z21 builder `w = 3.2`、`len = 28.0`、`h = 3.2`（`src/three/builders/zonesB4B5.ts`），資料表 width 3.0，脫同步 0.2m。
- 偏低層高／偏窄服務空間與 208.1 清單一致；刻意局促保留區 Z01（3.8×4.5×2.7）、Z12（2.0×2.0×2.6）、Z03（3.6×6.2×4.8）原尺度不動。
- 門座完整性測試 `src/three/doorIntegrity.test.ts` 以資料 metrics 半跨距對 builder 實門世界座標，容差 0.16m；由直接呼叫 builder 自放門的區受此預算約束，資料表尺度放寬需留在預算內；builder 殼常數依切片職責留待後續 builder 對齊切片，本輪唯讀。
- `src/data/horrorRoomSpecs.ts` 為來源檔案尺寸／雙語提示參考副本，其鎖定測試只讀該檔；本切片不寫入該檔，Z30／Z32／Z35／Z38／Z40 的來源副本尺寸保留原值，差異列入 211.2 待辦。

## Section 210（第十二輪 R12-A）方案與實作 — 逐區尺度決策、資料表／字串／測試改動清單

### 210.1 尺度決策（F0 基準 W×D×H，單位 m；眼高 1.7m 設計鎖不變）
- Z06 維修井（corridor axis x）：6.0×1.25×2.4 → 6.0×1.45×2.7。橫寬（axis x 取 depth）達走廊下限 1.4m，層高達服務房下限 2.7m，長度不變。
- Z08 檔案櫃狹道（corridor axis z）：2.6×8.4×2.5 → 2.6×8.4×2.7。僅放高層高；橫寬 2.6 已達下限。
- Z14 氣密過渡艙：2.4×3.0×2.8 → 2.7×3.3×2.8。面積 7.2 → 8.91 m²，層高維持 2.8。
- Z21 鏡之迴廊（corridor axis z）：3.0×28.0×3.2 → 3.2×28.0×3.2。資料表 settle 到 builder 橫寬 3.2（對齊既有 builder，不動 builder）；長度／層高不變。
- Z26 秤量調劑室：4.5×4.0×2.9 → 5.0×4.4×2.9。實驗室適度加大，層高 2.9 不變。
- Z28 小室夾層：3.5×2.5×2.6 → 3.5×2.5×2.7。僅放高層高至 2.7，footprint 不變。
- Z30 保安值班室：3.5×3.0×2.7 → 3.6×3.2×2.7。按角色微調；受門座 0.16m 預算約束，橫向／深度只各鬆 0.1–0.2。
- Z32 共用浴室：6.0×3.5×2.7 → 6.0×3.6×2.7。深度微調（門座預算約束），寬度／層高不變。
- Z35 磁帶存放庫：5.0×4.0×2.9 → 5.2×4.2×2.9。微調。
- Z38 監視器機房：5.0×4.5×2.9 → 5.2×4.7×2.9。微調。
- Z40 標本處理室：4.5×4.0×2.9 → 4.8×4.3×2.9。微調。
- 刻意局促保留：Z01、Z12、Z03 原尺度不動（見 209.2）。
- 其餘既有區域（含 Z02、Z05、Z11、Z19、Z31、Z43 等走廊與各實驗室／辦公室）base 幾何未動。

### 210.2 資料表與字串改動清單
- `src/data/scaleExpansionData.ts`
  - `ZONE_BASE_GEOMETRY`：上述 11 區 base width/depth/height；其餘區條目與 `exactDims` 未動。
  - `ZONE_PROMPTS_EN`：同步被改動米數（Z06 1.45×6.0×2.7、Z14 3.3×2.7、Z21 寬 3.2、Z26 5.0×4.4、Z28 2.7 層高、Z30 3.6×3.2、Z32 6.0×3.6、Z35 5.2×4.2、Z38 5.2×4.7、Z40 4.8×4.3）；Z08 提示詞內 1.2m 為檔案櫃間淨走道敘事，保留不改。
- `src/data/laboratoryData.ts`
  - 各區 `dimensions` 字串同步新幾何；`promptCn` 與內聯 `promptEn` 內寫死的被改動米數同步更新；其餘敘事、材質、連線、相機、fog、accentColor 不動。
  - Z21 決策：資料表橫寬 settle 3.2 與 builder 一致；builder 檔頭註解仍寫 3.0，屬唯讀參考，留待 builder 對齊切片覆核。
- `src/data/horrorRoomSpecs.ts`：未寫入（非本切片擁有檔案）；來源副本尺寸保留原值。

### 210.3 測試改動清單（`src/data/scaleExpansionData.test.ts`）
- 新增 4 個 headless 鎖測試（node:test + node:assert/strict；無 approximately；容差 `Math.abs(a-b) < 1e-9`）：
  1. `service-room ceilings stay at or above the 2.7 m floor except the deliberate-cramped set`：除 Z01／Z12／Z03 例外清單外，所有 base 層高 ≥ 2.7m。
  2. `corridors keep a clear cross-width of at least 1.4 m`：走廊軸向對應橫寬（axis x 取 depth、axis z 取 width）≥ 1.4m。
  3. `deliberate cramped zones keep their locked source footprint and ceiling`：Z01 3.8×4.5×2.7、Z12 2.0×2.0×2.6、Z03 3.6×6.2×4.8 鎖定不飄移。
  4. `Z21 mirror corridor settles its data-table cross-width to the builder 3.2 m`：Z21 資料表 3.2×28.0×3.2 固化此對齊決策。
- 既有「每區每 scale metrics 有限正值」「exactDims 有限正值」「geometry 覆蓋每區」鎖定保留；本輪無刪減既有測試，無為遷就斷言反改資料值。

## Section 211（第十二輪 R12-A）自檢結果與待真機驗證項

### 211.1 收尾自檢（數字記錄）
- `npx tsc --noEmit`：0 診斷。
- 資料層子集 `npx tsx --test "src/data/**/*.test.ts"`：216 測試、216 pass、0 fail。
- 全量 `npx tsx --test "src/**/*.test.ts"`：713 測試、713 pass、0 fail、0 cancelled、0 skipped（duration 24.44s）；本切片新增 4 個資料層鎖測試。
- `VITE_BASE=/7201map/ npx vite build`：成功（2.62s）；root base `npx vite build`：成功（1.91s）。
- 生產 src 複掃：零 `as any`、零 `: any`、零 @ts-ignore／@ts-nocheck／@ts-expect-error（僅 `src/three/qualityConfig.ts` 註解散文含單字 any，非型別標註，屬誤報）。
- 版本三檔維持 `vdb 0.46`／`0.46.0`（`src/data/version.ts`、`package.json`、`metadata.json`）；未 commit／push／deploy，未動 `.github`；`public/` 音訊 16 件（14 件預載 + 孤兒 `08_nose_zone_B.m4a`、`08_nose_zone_C.m4a`）不增刪；`node_modules` symlink 未刪、未 `npm install`；未打包 ZIP，未刪父目錄歷史 zip。
- 臨時探針置於 `/tmp/r12a-probe/`，收尾前已刪除；工作副本根目錄與 `src/` 無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留（find 計數 0）。
- 設計鎖值未改：環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m；四怪物、既有道具與謎題互動件、37 區、主路順序、五週目結局鏈未刪減。

### 211.2 待後續切片對齊與真機驗證
- Builder 殼體常數對齊：本切片只動資料表；直接呼叫 builder 的本地 `w/d/h` 仍為舊值（Z06 1.25×2.4、Z08 2.5、Z14 2.4×3.0、Z26 4.5×4.0、Z28 2.6、Z30 3.5×3.0、Z32 3.5、Z35 5.0×4.0、Z38 5.0×4.5、Z40 4.5×4.0；Z21 builder 殼已是 3.2）。後續 builder 切片需把殼、內佈局道具座標、相機座標與新 metrics 對齊，並覆核 Z21 檔頭註解 3.0→3.2。
- `horrorRoomSpecs.ts` 來源副本尺寸（Z30／Z32／Z35／Z38／Z40）與現行資料表的差異，待後續切片決定是否把副本提升為現行 metrics 或保留來源快照；其鎖定測試目前只讀副本，不受本次資料表變更影響。
- Z08 提示詞「1.2m 走道」為櫃間淨走道敘事，與殼寬 2.6m 屬兩層尺度；後續視覺切片可評估是否補註清走道／殼寬差異。
- 視覺層待 WebGL 真機驗證：放大後房間內道具密度、牆面陳設佔比、門座與牆體開口契合度、走廊橫寬可行走感受；headless 未做像素／幀數／VRAM 量測，不宣稱真機表現。
- 既有 flaky 觀察：`src/three/labPrimitives.test.ts`「addSquareLeg grounds a post with a foot plate」在全量排序下偶發浮點接地判定失敗（`box.min.y >= -1e-9`），單跑通過、其後多次全量重跑全綠；與本資料層切片無關，列入觀察待穩定性切片複掃。

## Section 212（第十二輪 R12-B）共享低模基元／材料／怪物剪影切片 — 觀察與盤點

> 本切片只動 `props.ts`、`materials.ts`、`creatureShape.ts`、`creatures.ts` 與對應測試；各 zone builder（`src/three/builders/*`）保持唯讀，後續切片再把共享基元接進分區。不引入外部 GLB／貼圖，不部署。

### 212.1 起點基線（改動前重跑）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：初次運行印記 701 全綠；穩態複跑既有檔案（排除本切片兩個新測試檔）為 705 pass／0 fail（runner 平行計數小幅浮動，全綠不變）。
- `VITE_BASE=/7201map/ npx vite build`：成功（1.58s）。
- `npx vite build`（root base）：成功（1.78s）。

### 212.2 既有 props 盤點（`src/three/props.ts`，既有匯出全部保留）
- 既有共享基元：床、床頭櫃與燈、懷錶、鑰匙圈、筆記、鋼筆、打火機、手電筒、檔案櫃、躲藏櫃、操作台、磁帶機、牆上眼球、試劑架、T8 燈具、保溫管、滅火器、地面口、四感雕塑、浮塵、房殼、實例化雜物、門組件、接觸陰影 helper。
- 缺口（對照 208.2）：通風櫃、不鏽鋼實驗台、離心機／天平／滴定架、玻璃器皿架（燒杯／燒瓶／量筒）、標本罐、閥門手輪、壓力錶、鍋爐、琥珀試劑瓶排、霜花／冰柱、電纜橋架、工具工作檯，本切片补齐。

### 212.3 材料盤點
- 基底維持低飽和灰褐／水泥灰；點光為暗紅（`redValve`／`bulkheadGlowRed`）與墨綠（`greenValve`／`reagentLiquidCyan`）。
- 既有金屬層次：`darkMetal`、`rustedMetal`、`brassMetal`、`steelBlast`、`frostStainless`、`stainlessCartMat`、`steelGrating`、`antiSlipSteel`；既有玻璃：`glassJar`（青綠調半透）、`glassBlock`；濕面：`puddleWater`、`puddleWetRim`。
- 缺口：機加工刷面鋼、中性透明實驗玻璃、潮濕金屬、霜／冰面各自缺少獨立鍵；本切片補四個純 PBR 鍵，不新增畫布卡（M01–M12 與畫布尺寸 64–1024 測試不動）。

### 212.4 怪物剪影盤點（四隻，啟發路徑不變）
- 種類固定：`muwen`／`gongzhan`／`qixun`／`luoyu`；守門 `isWithinShapeBounds`、`clampHeadRadius` 保留。
- 改動前實測靜止包圍盒：muwen 1.879×0.550×0.500、gongzhan 1.800×0.647×0.500、qixun 1.514×1.170×1.334、luoyu 1.519×0.750×0.624（高×寬×深，m），均在各自 bounds 與全域 1.3–2.05m 內。
- 層次缺口：頭部只有單一球體；手臂為等徑分段圓柱，缺少肩／肘／腕關節節點。

## Section 213（第十二輪 R12-B）方案與實作

### 213.1 新增共享低模基元（`props.ts`，座標原點多在落地底面，單位 m，貼 1.7m 眼高）
- 可複用小 helper：
  - `addPanelBox(parent, mats, material, size, position, options?)`：帶板縫條與四角安裝螺栓的低模面板；回傳 `THREE.Mesh`。
  - `addSquareLeg(parent, material, x, z, height, thickness)`：落地方管腳＋腳墊。
- 玻璃器皿子件（原點在基底中心）：
  - `createGlassBeaker(mats, radius?, height?, liquidMaterial?)`
  - `createRoundFlask(mats, radius?, neckHeight?, liquidMaterial?)`
  - `createGraduatedCylinder(mats, radius?, height?, liquidMaterial?)`
- 落地陳設（`THREE.Group`，`userData.isSolidObstacle`／`colliderHalfSize` 依既有慣例標註）：
  - `createFumeHood(mats)`：通風櫃，1.2×0.75×2.1m，底座、環氧檯面、瓷磚擋板、側頰、降檔玻璃拉門、深色腔體、頂部排氣管、紅停／綠啟按鈕。
  - `createStainlessBench(mats)`：不鏽鋼實驗台，1.8×0.7×0.88m，四腳、下層板、鋼檯面、擋水條、抽屜 fascia 與銅拉手。
  - `createCentrifuge(mats)`：落地離心機，0.55 櫃體＋旋轉頭＋鉸接圓蓋＋旋鈕＋冷色指示燈。
  - `createAnalyticalBalance(mats)`：分析天平，細立柱＋玻璃防護罩＋雙秤盤＋橫樑。
  - `createTitrationStand(mats, seed=1)`：滴定架，配重底座、豎桿、夾臂、滴定管與液位、接收燒瓶。
  - `createGlasswareRack(mats, seed=7)`：雙層器皿架，種子隨機擺放燒杯／圓底燒瓶／量筒與試劑液。
  - `createSpecimenJar(mats, seed=3)`：密封標本罐，玻璃壁、保存液、低模標本多面體、黃銅蓋。
  - `createBoiler(mats)`：立式鍋爐，鉚接筒身、上下封頭、四腳、側管、壓力錶、銅鉚釘環帶。
  - `createAmberReagentRow(mats, seed=11)`：托盤上一排琥珀試劑瓶，高低錯落＋貼紙塊。
  - `createToolWorkbench(mats, seed=13)`：工具工作檯，鋼檯面、腳架、下層板、掛板與工具、虎鉗、抽屜 fascia。
- 管線／吊掛件（原點在安裝面，`userData.mountOrigin` 標註）：
  - `createValveHandwheel(mats)`：閥本體＋閥桿＋四輻紅色手輪。
  - `createPressureGauge(mats)`：錶殼＋米白錶面＋指針＋底部接頭。
  - `createIcicleCluster(mats, seed=5, spread=0.9)`：吊掛霜／冰柱簇，原點在頂部導軌，冰柱向下（負 Y）。
  - `createCableTray(mats, length=2.0)`：吊頂電纜橋架，雙側軌＋橫檔＋橡膠／銅纜束。

### 213.2 材料色板（`materials.ts`，四個新純 PBR 鍵，無新畫布）
- `brushedSteel`：機加工刷面鋼，冷灰 0x9aa2a6，高金屬度＋各向異性，小面積硬高光，clearcoat 0.30。
- `clearGlass`：中性透明實驗玻璃，透明度 0.32、ior 1.5、clearcoat 1.0，與青綠 `glassJar` 區分。
- `wetMetal`：潮濕金屬，低粗糙度＋clearcoat 0.72 水膜高光。
- `iceFrost`：霜／冰面，淡青白、半透明 0.88、低金屬度。
- 既有鍵語義與畫布尺寸測試未動；`brushedSteel`／`wetMetal` 標 `surfaceType='metal'` 以接脚步系統。

### 213.3 怪物剪影（`creatures.ts`，bounds 與啟發路徑不變）
- 頭徑（仍經 `clampHeadRadius` 守門夾取）：muwen 0.15→0.16、gongzhan 0.15→0.16、qixun 0.17→0.18、luoyu 0.18→0.19，皆在各自 `headRadius` 窗內。
- 頭部層次：每隻補眉骨（`CreatureBrow`）；muwen 補下顎（`CreatureLowerJaw`）；gongzhan／qixun／luoyu 補面頰體塊（`CreatureCheek`），全部內縮在頭球輪廓內。
- 肢體層次：`buildArm` 新增肩窩球、肘節球、腕墊球三個關節節點，維持原分段圓柱與爪。
- 種類數仍為四；未改動呼吸／搖擺／降動畫決策路徑； disposal 邏輯不變。

### 213.4 測試（node:test + node:assert/strict，容差 `Math.abs` 1e-9／1e-6，無 approximately）
- 新增 `src/three/labPrimitives.test.ts`（6 例）：落地基元可遍歷、mesh>0、transform 有限、包圍盒在 3m 內且不沉低於地板；安裝件包圍盒合理；玻璃子件高度上限；`addPanelBox` 面板＋2 板縫＋4 螺栓；`addSquareLeg` 腳墊落地；四怪物在各自 bounds 與 1.3–2.05m 內。
- 新增 `src/three/materialsR12.test.ts`（2 例）：四新鍵存在、粗糙度／金屬度有限且在 0..1、`clearGlass` 透明；既有 `darkMetal`／`rustedMetal`／`glassJar`／`amberPlastic`／`frostStainless`／`stainlessCartMat` 仍註冊。
- 既有測試未降造型遷就；無過時斷言需要放寬。

## Section 214（第十二輪 R12-B）自檢結果與待真機驗證項

### 214.1 收尾自檢（數字記錄）
- `npx tsc --noEmit`：0 診斷（連續三次複跑皆 0）。
- `npx tsx --test "src/**/*.test.ts"`：713 測試／713 pass／0 fail；其中既有檔案 705、本切片新增 8（labPrimitives 6＋materialsR12 2）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.95s。
- `npx vite build`（root base）：成功，1.57s。
- 紀律：未 commit／push／deploy；未動 `.github`（本機無該目錄）；`public/` 音訊與孤兒 08_nose_zone_B/C 未增刪；`node_modules` symlink 保留、未 `npm install`；版本三檔維持 `vdb 0.46`／`0.46.0`；未打包 ZIP；src 新檔零 `as any`／`: any`／ts-ignore 系列；臨時探針在 `/tmp/r12b-probe/` 並已刪除，`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。

### 214.2 待真機驗證（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- `clearGlass`／`iceFrost` 透明度、水膜 clearcoat 與刷面鋼各向異性的實際像素呈現，需 WebGL 真機燈光下確認層次與穿透排序。
- 怪物關節節點與眉骨／面頰在實機側光下的剪影可讀性，以及是否與既有衣著／附屬件穿模。
- 各基元 `colliderHalfSize` 為預設估值，後續接進 zone builder 切片時需對照該區 metrics 內縮校準。
- 玻璃器皿內的試劑液體在軟體渲染降級時的透明度回退表現待真機確認。

## Section 215（第十二輪 R12-C）觀察：前半區現況與對齊點

- 資料層 `src/data/scaleExpansionData.ts` 的 `ZONE_BASE_GEOMETRY` 是殼體尺度唯一真相；builder 本地 `w/d/h` 常數需向它對齊。本切片只處理前半四個有表值變更的區域，其餘 Z01–Z05、Z07、Z09–Z13、Z15–Z20 表值未變；刻意局促的 Z01／Z12／Z03 保留原尺度，未改。
- 對齊點核對：Z06（走廊 axis x）跨寬與層高待修，長度 6.0m 由軸向 shell 派生；Z08（走廊 axis z）僅層高待修，橫寬 2.6、長度 8.4 已合；Z14（氣密過渡艙，房間）橫寬與縱深待修，層高 2.8 已合；Z21（走廊 axis z）殼已是 3.2×28.0×3.2，僅檔頭註解仍寫舊橫寬 3.0，長度派生邏輯不動。
- 共享模型層 `src/three/props.ts` 已落地可複用低模基元（落地家具／器皿子件／管線吊掛／疊板 helper）與四個新材料鍵 `brushedSteel`／`clearGlass`／`wetMetal`／`iceFrost`；本切片直接 import 呼叫，簽名以現檔為準，未新增外部 GLB／貼圖。
- 既有門座鎖測試（`doorIntegrity.test.ts`）以 metrics 反推牆面座標比對 builder 殼；對齊後門座仍在 0.16m 預算內。既有謎題互動件、道具、怪物掛接、主路順序、五週目結局鏈與既有陳設皆保留，未改怪物種類與啟發路徑。

## Section 216（第十二輪 R12-C）方案與實作

### 216.1 殼體新舊值對照（builder 本地常數 → `ZONE_BASE_GEOMETRY`）

| 區域 | 軸向／角色 | 舊 builder 值（W×D×H, m） | 新 builder 值（W×D×H, m） | 對齊來源 |
| --- | --- | --- | --- | --- |
| Z06 維修井 | 走廊 axis x | 長 6.0 × 跨寬 1.25 × 高 2.4 | 長 6.0 × 跨寬 1.45 × 高 2.7 | `6.0 × 1.45 × 2.7` |
| Z08 檔案櫃狹道 | 走廊 axis z | 寬 2.6 × 長 8.4 × 高 2.5 | 寬 2.6 × 長 8.4 × 高 2.7 | `2.6 × 8.4 × 2.7` |
| Z14 氣密過渡艙 | 房間 | 寬 2.4 × 深 3.0 × 高 2.8 | 寬 2.7 × 深 3.3 × 高 2.8 | `2.7 × 3.3 × 2.8` |
| Z21 鏡之迴廊 | 走廊 axis z | 寬 3.2 × 長 28.0 × 高 3.2（註解舊寫 3.0） | 常數不變；檔頭註解更正為 3.2，長度派生覆核無誤 | `3.2 × 28.0 × 3.2` |

- 走廊軸向（Z06 axis x、Z08／Z21 axis z）只調橫寬與層高；長度派生邏輯、門框／門座結構未動。
- 對齊後核對：Z06 井道箱深 1.15、盤管線圈、爬梯皆在新跨寬 ±0.725m 內；Z14 環形噴嘴、防護衣、滅火器在新 ±1.35／±1.65m 內縮邊界；陳設與相機座標落在新 bounds，碰撞邊界依 metrics 內縮，未把道具放進可行走通道。

### 216.2 接入基元清單與擺放位置（Group 原點；落地件 y=0，吊掛件按 `mountOrigin`）

- Z06 維修井（`zonesB0B1.ts`）：
  - `createValveHandwheel(mats)`：左牆保溫管中段 y=1.45、貼管面，紅手輪朝走廊內側。
  - `createCableTray(mats, 4.4)`：頭頂沿 x 軸吊掛，y=h−0.18，不佔地面通道。
  - `createIcicleCluster(mats, 5, 0.8)`：保溫管旁霜花／冰柱簇，吊於天花側，不堵塞暗道。
- Z08 檔案櫃狹道（`zonesB2B3.ts`）：
  - `createCableTray(mats, 5.0)`：繞 y 軸 90° 沿 z 向吊於天花 y=h−0.16；以檔案櫃為主，未強塞實驗家具，走道淨空。
- Z14 氣密過渡艙（`zonesB4B5.ts`）：
  - `createPressureGauge(mats)`：西艙壁 y=1.55，轉向朝艙內（+x）。
  - `createValveHandwheel(mats)`：東艙壁 y=1.35，轉向朝艙內（−x）；避開環形噴嘴、防護衣與滅火器。
- Z15 試劑貯藏廳（`zonesB4B5.ts`，B4 試劑相關）：
  - `createGlasswareRack(mats, 21)`：南牆空檔，朝廳心；避開兩排貨架、三檯迷霧機、滑門與 qixun 站位。
  - `createAmberReagentRow(mats, 23)`：南牆玻璃瓶排，與貨架行錯開。
- Z16 配藥室（`zonesB4B5.ts`，B4 配藥相關）：
  - `createGlasswareRack(mats, 27)`：西北空角，朝東（+x），避開西側滑門門前。
  - `createAmberReagentRow(mats, 29)`：置於既有不鏽鋼實驗台檯面 y=0.84，繞向沿檯面；既有抽風櫃、離心機、天平、水槽、白板保留未動。
- Z18 核心實驗艙（`zonesB4B5.ts`，B5 核心艙）：
  - `createBoiler(mats)`：東北象限，位於 4.8m 嘴環外緣之外，與三張殘破控制台錯開。
  - `createStainlessBench(mats)`：東北偏北，貼 console 外圍；未進入中央嘴坑半徑。
- 比例：落地件原點 y=0；吊掛件依 `userData.mountOrigin` 掛接；重複造型複用 `addPanelBox`／`addSquareLeg`；平衡面數與層次，未新增外部資源。其餘未列區域按 prompt 克制處理，通道與門前維持淨空。

### 216.3 測試改動

- 新增 `src/three/builderShellR12.test.ts`（2 例，node:test + node:assert/strict，無 approximately，容差 `Math.abs` 1e-6／1e-9）：
  1. 四個對齊區域的殼體地板平面寬深與天花板高度，與 `ZONE_BASE_GEOMETRY` 逐項相符（1e-6）；門座雕花會把帶門牆重組成輕 metadata 群組，故從未被 carved 的地板／天花板取值，而非讀 carved 牆段。
  2. Z06／Z08／Z14／Z15／Z16／Z18 接入家具與吊掛件：transform 全有限；落地件 min.y ≥ −0.02 不沉低；包圍盒在區域 bounds 內（0.12m 貼牆帶，與門座預算同量級）；吊掛件不出天花。
- 既有測試無指向 builder 本地尺度的過時斷言，未為遷就斷言降造型；R12-D 既有 `zonePropPlacement.test.ts` 等維持原斷言。

## Section 217（第十二輪 R12-C）自檢結果與待真機驗證項

### 217.1 收尾自檢（數字記錄）
- `npx tsc --noEmit`：0 診斷，exit 0。
- `npx tsx --test "src/**/*.test.ts"`：724 測試／724 pass／0 fail（連續多次複跑皆綠；本切片新增 `builderShellR12.test.ts` 2 例；runner 平行計數 ±2 浮動，與前輪紀律一致）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.99s。
- `npx vite build`（root base）：成功，1.56s。
- 紀律：未 commit／push／deploy；未動 `.github`；`public/` 音訊 16 件 m4a（14 件預載＋孤兒 `08_nose_zone_B/C.m4a`）未增刪；`node_modules` symlink 保留、未 `npm install`；版本三檔維持 `vdb 0.46`／`0.46.0`；未打包 ZIP、未刪父目錄歷史 zip；src 編輯檔零 `as any`／`: any`／`@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`；strict + noUnusedLocals/Parameters 通過；臨時探針在 `/tmp/r12c-probe/` 並已刪除，`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。

### 217.2 待真機驗證（代碼層合理實作，未宣稱真機 GPU／VRAM／幀數）
- 新接入基元在 WebGL 真機燈光下的像素呈現：壓力錶／手輪貼牆貼合度、冰柱簇與保溫管的層次、試劑瓶排與玻璃器皿架的透明度排序，需真機確認。
- 落地家具與吊掛件在實機碰撞／可行走通道上是否有視覺穿模或阻擋視線；`colliderHalfSize` 為預設估值，後續可對照各區 metrics 內縮再校準。
- Z15／Z16 南牆與西北角陳設、Z18 東北象限鍋爐與實驗台，在真機相機 1.7m 眼高、66° 視角下的擋牆與死角情況待驗。
- 軟體渲染降級時透明玻璃／霜冰材質的回退表現待真機確認。

## Section 218（第十二輪 R12-D）後半區 builder 殼體對齊＋實驗室陳設接入 — 觀察與盤點

> 本切片只動 `src/three/builders/zonesPuzzle.ts`、`zonesModelPack.ts`、`zonesHorrorPack.ts` 與對應測試；資料層 `scaleExpansionData.ts`、共享層 `props.ts`／`materials.ts` 唯讀。不推送／部署，不打包。

### 218.1 起點基線（改動前重跑）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：713 測試／713 pass／0 fail。
- `VITE_BASE=/7201map/ npx vite build`：成功（1.60s）。
- `npx vite build`（root base）：成功（1.68s）。

### 218.2 後半區現況盤點
- 資料層 `ZONE_BASE_GEOMETRY` 為殼體尺度唯一真相；七個後半區 builder 本地 `w/d/h` 仍為舊值，其餘 Z22–Z25、Z27、Z29、Z31、Z43 表值未變，不得動尺度。
- 門座預算 0.16m（門組件 `FRAME_DEPTH=0.16`）；Z30、Z32 受此預算約束，放大僅沿資料表差值收斂，不再外推。
- 共享低模基元已在 R12-B 落地（落地家具、器皿子件、管線／吊掛件、疊板 helper、四新材料鍵），本切片直接 import 呼叫，不重複造輪。
- 既有謎題互動件、怪物掛接、主路順序、五週目結局鏈、既有陳設全部保留；Z32 浴室不接實驗家具，Z35 以檔案櫃／磁帶架為主，Z38 保留監控台僅補吊頂電纜橋架。

## Section 219（第十二輪 R12-D）方案與實作

### 219.1 殼體新舊值對照（W×D×H，m；眼高 1.7m 設計鎖不變）

| 區 | builder 舊值 | 資料表新值 | 備註 |
| --- | --- | --- | --- |
| Z26 秤量調劑室 | 4.5×4.0×2.9 | 5.0×4.4×2.9 | 寬／深收斂至資料表 |
| Z28 小室夾層 | 3.5×2.5×2.6 | 3.5×2.5×2.7 | 僅层高 2.6→2.7 |
| Z30 保安值班室 | 3.5×3.0×2.7 | 3.6×3.2×2.7 | 受 0.16m 門座預算約束，未再放大 |
| Z32 共用浴室 | 6.0×3.5×2.7 | 6.0×3.6×2.7 | 受門座預算約束；不接實驗家具 |
| Z35 磁帶存放庫 | 5.0×4.0×2.9 | 5.2×4.2×2.9 | 既有貨架／工作檯／躲藏櫃保留 |
| Z38 監視器機房 | 5.0×4.5×2.9 | 5.2×4.7×2.9 | 既有監控台／VTR 排保留 |
| Z40 標本處理室 | 4.5×4.0×2.9 | 4.8×4.3×2.9 | 既有標本櫃／處理檯／推車／水槽保留 |

- 其餘 Z22 7.0×5.0×3.0、Z23 5.0×4.0×2.9、Z24 5.0×3.5×2.9、Z25 9.0×6.0×3.2、Z27 6.0×4.0×3.4、Z29 8.0×6.0×3.6、Z31 12.0×2.0×2.7（走廊軸向）、Z43 3.0×8.0×3.4 與資料表一致，未改。
- 門座／門框仍在 0.16m 預算內；陳設與相機座標落在新 bounds；碰撞邊界依基元既有 `colliderHalfSize` 估值內縮，道具不壓可行走通道與 spawn 半徑。

### 219.2 接入基元清單與擺放位置（Group 原點，落地件 y=0，吊掛件按 `mountOrigin`）

**Z26 秤量調劑室**（5.0×4.4×2.9，相機 spawn (-1.75,1.65,0.35)）
- `createFumeHood`：東北貼北牆，`(1.55, 0, -1.70)`，名 `z26_fume_hood_01`。
- `createGlasswareRack(mats, 7)`：西南貼南牆，`(-0.95, 0, 1.92)`，名 `z26_glassware_rack_01`。
- `createTitrationStand(mats, 2)`：東南角，`(1.75, 0, 1.55)`，名 `z26_titration_stand_01`。
- `createAnalyticalBalance`：西側，`(-1.95, 0, 0.85)`，名 `z26_analytical_balance_01`。
- 檯面器皿：`createGlassBeaker`（cyan 液）`(-0.7, 0.88, -0.15)`、`createRoundFlask`（amber 液）`(0.25, 0.88, -0.2)`，坐在既有不鏽鋼檯面上。

**Z27 閘門備用機械室**（6.0×4.0×3.4，尺度未變）
- `createBoiler`：東南，`(1.95, 0, 1.25)`，名 `z27_backup_boiler_01`；與東側槓桿排保留間距。
- `createValveHandwheel`：中央蓄壓管立管上，`(0, 1.25, -1.70)`，名 `z27_spare_handwheel_01`。
- `createPressureGauge`：東牆液壓管，`(w/2-0.10, 1.6, 1.35)`，`rotation.y=-π/2`，名 `z27_spare_gauge_01`。

**Z30 保安值班室**（3.6×3.2×2.7，相機 spawn (-0.35,1.7,0.92)）
- `createToolWorkbench(mats, 13)`：克制單件，東南貼南牆面向走道，`(0.90, 0, 1.12)`，`rotation.y=π`，名 `tool_workbench_01`；避開南門開啟弧與東側警棍掛板。

**Z32 共用浴室**：無新接入基元；既有淋浴隔間／花灑／簾、洗手台排、長鏡、排水槽、地拖桶保留。

**Z35 磁帶存放庫**：無新接入基元；兩排貨架、中央修復檯、磁帶盤／耳機／筆記、東牆躲藏櫃保留，僅尺度對齊。

**Z38 監視器機房**（5.2×4.7×2.9）
- `createCableTray(mats, 2.8)`：北側監控牆上方吊頂，`(0, h-0.22, -d/2+0.62)`，名 `cable_tray_north_01`。
- `createCableTray(mats, 3.2)`：南側 VTR 排上方吊頂，`(0, h-0.22, d/2-0.62)`，名 `cable_tray_south_01`。

**Z40 標本處理室**（4.8×4.3×2.9，相機 spawn (0,1.7,1.2)）
- `createGlasswareRack(mats, 4)`：西北角，`(-1.62, 0, -1.30)`，名 `z40_glassware_rack_01`；與西側推車、北側水槽留淨距。
- `createSpecimenJar(mats, 3/8/13)` 三件坐在中央處理檯檯面（y=0.80），名 `specimen_jar_rack_1..3`。
- 檯面器皿：`createGlassBeaker`（crimson 液）`(0.15, 0.80, 0.16)`、`createRoundFlask`（amber 液）`(-0.35, 0.80, 0.15)`。

**Z22–Z25、Z29 謎題室**：以謎題互動件為主，本切片未新增家具，既有環境襯托保留。

### 219.3 測試改動
- 新增 `src/three/zonePropPlacement.test.ts`（10 例，node:test + node:assert/strict，容差 `Math.abs` 1e-6／1e-9，無 approximately）：
  - 七個接入區逐件核對：物件存在、transform／Box3 有限、包圍盒在 `ZONE_BASE_GEOMETRY` bounds 內（容差 0.05m）、不越天花板；落地件 `min.y` 在地板附近（-0.02..0.04m），檯面件與吊掛件分類不做落地斷言。
  - 七區樓板／天花板平面寬深高與 `ZONE_BASE_GEOMETRY` 逐軸一致（容差 1e-6）。
  - Z32 保留既有浴室件（`shower_partition_01`、`shower_head_01`、`washbasin_01`、`long_mirror_01`、`drain_channel_01`），且名稱掃描不含任何實驗家具基元。
  - 七區註冊 solid collider 有限且非退化。
- `src/three/horrorPackZones.test.ts` mock 補 `getContactShadowMat` 回傳陰影材質：新基元內部呼叫 `addContactShadow` 暴露既有 mock 缺口；屬測試 harness 補齊，未放寬任何造型斷言。
- 其餘既有測試未降造型遷就；無過時斷言需要改寫。

## Section 220（第十二輪 R12-D）自檢結果與待真機驗證項

### 220.1 收尾自檢（數字記錄）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：725 測試／725 pass／0 fail（基線 713；本切片新增 `zonePropPlacement.test.ts` 10 例；runner 平行計數 ±2 浮動，與前輪紀律一致）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.63s。
- `npx vite build`（root base）：成功，1.56s。
- 紀律：未 commit／push／deploy；未動 `.github`；`public/` 音訊 16 件 m4a（14 件預載＋孤兒 `08_nose_zone_B/C.m4a`）未增刪；`node_modules` symlink 保留、未 `npm install`；版本三檔維持 `vdb 0.46`／`0.46.0`；未打包 ZIP；未刪父目錄歷史 zip；src 新檔與改動檔零 `as any`／`: any`／`@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`；strict + noUnusedLocals/Parameters 通過；臨時探針在 `/tmp/r12d-probe/` 並已刪除，`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。

### 220.2 待真機驗證（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 新接入基元的接觸陰影、`clearGlass`／`glassJar` 透明層穿透排序、`brushedSteel`／`wetMetal` 高光在 WebGL 真機燈光下的層次，需實機確認。
- Z26 四件落地家具與 Z30 工作檯的 `colliderHalfSize` 為預設估值，需在第一人稱行走 metrics 下覆核淨距與 spawn／門動線；本切片未壓可行走通道，真機手感待驗。
- Z38 兩條吊頂電纜橋架對監控台燈光落影與視線遮擋的實際表現待真機確認。
- Z40 檯面標本罐與玻璃器皿在降級渲染下的透明度回退、以及與既有標本櫃剪影是否重疊待真機確認。

## Section 221（第十二輪）Organizer 整合、版本判定與快照

### 221.1 整合獨立回歸（不沿用切片自檢，重跑於工作副本）
- `npx tsc --noEmit`：0 診斷。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**725 測試／725 pass／0 fail**（基線 R12 起點 701；R12-A 資料層 +4、R12-B 共享層 +8、R12-C 前半 builder +2、R12-D 後半 builder +10，其餘為 runner 平行計數 ±2 浮動）。
- `VITE_BASE=/7201map/ npx vite build`：成功（1.96s）；root base `npx vite build`：成功（1.57s）。

### 221.2 生產碼 diff 覆核
- **尺度對齊**：11 區資料表與 builder 殼體常數逐項對齊（Z06 6.0×1.45×2.7、Z08 2.6×8.4×2.7、Z14 2.7×3.3×2.8、Z21 3.2×28.0×3.2、Z26 5.0×4.4×2.9、Z28 3.5×2.5×2.7、Z30 3.6×3.2×2.7、Z32 6.0×3.6×2.7、Z35 5.2×4.2×2.9、Z38 5.2×4.7×2.9、Z40 4.8×4.3×2.9）；刻意局促的 Z01／Z12／Z03 保留原尺度。門座／門框仍在 0.16m 預算內，碰撞邊界依 metrics 內縮。
- **共享模型層**：`props.ts` 新增落地家具（通風櫃、不鏽鋼實驗台、離心機、分析天平、滴定架、玻璃器皿架、標本罐、鍋爐、琥珀試劑瓶排、工具工作檯）、器皿子件（燒杯、圓底燒瓶、量筒）、管線吊掛件（閥門手輪、壓力錶、霜冰簇、電纜橋架）與疊板／桌腳 helper；`materials.ts` 新增 `brushedSteel`／`clearGlass`／`wetMetal`／`iceFrost` 四鍵；四怪物剪影在 bounds 1.3–2.05m 內補眉骨／下顎／面頰與肩肘腕關節節點，種類與啟發路徑不變。
- **區域陳設接入**：Z06（手輪／橋架／霜冰）、Z08（橋架）、Z14（壓力錶／手輪）、Z15（器皿架／試劑瓶排）、Z16（器皿架／試劑瓶排）、Z18（鍋爐／實驗台）、Z26（通風櫃／器皿架／滴定架／天平＋檯面器皿）、Z27（鍋爐／手輪／壓力錶）、Z30（工具工作檯）、Z38（兩條橋架）、Z40（器皿架／標本罐三件＋檯面器皿）；Z32 浴室不接實驗家具，Z35 維持檔案主體，謎題室以互動件為主。
- **內容完整性**：37 區編號完整（Z00–Z43 既有集合）；四怪物 `muwen／gongzhan／qixun／luoyu` 完整；主路順序與五週目結局鏈未動；既有道具與謎題互動件保留。
- **禁用標註掃描**：`src/` 零 `as any`、零 `: any`、零 `@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`；唯一命中為 `qualityConfig.ts` 註解散文單字 any（誤報，非型別標註）。無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。
- **外部資產**：未引入外部 GLB／貼圖；`SceneEngine.ts`／`ControlDock.tsx` 僅既有 GLB 匯出檔名／標題字串，無載入外部資源。
- **音訊鎖**：`public/` 共 19 檔未增刪；bgm 14 件預載計數不變；孤兒 `08_nose_zone_B/C.m4a` 保留未刪。

### 221.3 版本判定
- 本輪有實質生產變更（尺度調整、新共享基元、材料鍵、怪物剪影、區域陳設、12 例新測試），依版本規則 **bump**：三檔由 `vdb 0.46`／`0.46.0` 同步升至 **`vdb 0.47`／`0.47.0`**（`src/data/version.ts`、`package.json`、`metadata.json`）；`version.test.ts` 對稱性斷言全綠。

### 221.4 快照與紀律
- 快照：`7201map-vdb0.47-src.zip`，扁平根目錄，`zip -r -y` 保留 symlink 本體；排除 `node_modules/*`、`dist/*`、`build/*`、`coverage/*`、`.git/*`、`.aistudio/*`、`*.log`、`.env`／`.env.local`、`reference/screens/*`、`reference/teaser/*`、`reference/monsters/*`、`reference/props/*`；保留 `.env.example` 與 `reference/horror-wip/`。包內三檔版本與磁碟一致（`vdb 0.47`／`0.47.0`），bgm 14、public 19 檔。
- 歷史快照：父目錄既有 `0.40`／`0.41`／`0.42`／`0.44`／`0.45`／`0.46`（及更早）zip 全數保留；未刪除其他版本快照；`0.43` 包已於前序輪次遺失，未回溯重建。
- 紀律：未 commit／push／deploy；未動 `.github`；`node_modules` symlink 保留、未 `npm install`；未碰 GLB／3D 生成；未宣稱真機 GPU／VRAM／幀數；未執行 git clean。

### 221.5 待真機驗證匯總（代碼層合理實作，未宣稱實機表現）
- 透明玻璃／霜冰／液體的穿透排序與降級回退；刷面鋼／潮濕金屬硬高光在 WebGL 真機燈光下的層次；接觸陰影貼合度。
- 落地家具與工作檯 `colliderHalfSize` 估值在第一人稱行走 metrics 下的淨距、動線與穿模；陳設在 1.7m 眼高 66° 視角下的擋牆死角。
- 吊頂橋架對監控台燈光落影與視線遮擋；標本罐與既有標本櫃剪影是否重疊。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM 量測、lifecycle 真實事件訊號接線。

## Section 222（第十三輪）接續盤點：剩餘主題缺口與模型精進清單

> 本輪延續 R12「尺度＋實驗室主題＋模型優化」方向，幅度由用戶全權開放，不回到保守加固；仍不推送／部署。基線：vdb 0.47／0.47.0，tsc 0 診斷，725 測試全綠，雙 base build 成功。

### 222.1 R12 覆蓋回顧
- R12 已接入陳設的區域：Z06、Z08、Z14、Z15、Z16、Z18、Z26、Z27、Z30、Z38、Z40；共享基元 17 件＋器皿子件 3＋管線吊掛 4＋疊板／桌腳 helper；新材料鍵 `brushedSteel`／`clearGlass`／`wetMetal`／`iceFrost`。
- 本輪複讀 builders 與 `ZONE_PROMPTS_EN` 後，下列區域主題仍有缺口或陳設偏簡。

### 222.2 剩餘主題缺口（按區域角色，非逐區強塞）
- **Z17 冷藏庫與霧室**：目前僅 `createFloatingDust`，prompt 要求霜花牆面、小冰柱、冷凍把手；可接入 `createIcicleCluster`、`createSpecimenJar`（冰凍標本）、`createStainlessBench`，走 `iceFrost`／`clearGlass`。
- **Z10 貨梯與井道**：目前僅滅火器＋實例化雜物；可補吊頂電纜橋架、保溫管走線、油桶／電纜盤等機械雜物，不堵塞梯廂門。
- **Z11 視覺監控長廊**：prompt 有吊頂電纜橋架與盤繞線；可沿軸向補 `createCableTray`，眼球主體與光錐不動。
- **Z13 監控中心**：監視器牆為主，可補吊頂橋架與線槽細節；不改 CRT 數量與啟發。
- **Z22 鍋爐配管室**：已有 2 錶盤＋保溫管（謎題件）；可在不動閥門壓力謎題互動件前提下補一座輔助鍋爐本體／閥門手輪層次，管線走向配合既有立管。
- **Z24 配電保險絲室**：配電盤為主，可補吊頂橋架與電纜線槽；不動接線謎題件。
- **Z25 動物實驗籠區**：籠舍為主；側架可少量標本罐／器皿，保持非血腥、低模氛圍，不喧賓奪主。
- **Z04 門廳／Z05 迎賓燈廊**：接待台與展示櫃為主；展示櫃內可放單件標本罐作為恐怖伏筆，其餘不加實驗家具。
- **Z35 磁帶檔案／Z43 觀察長廊**：以既有架櫃／單向玻璃為主，僅在有空白牆面時補克制掛件；Z23 檔案庫、Z28 暗室、Z29 雕像室、Z31 信箱廊、Z32 浴室、Z12 凹室不補實驗家具。

### 222.3 模型與重複造型精進方向
- 盤點 builder 內聯重複方塊／柱體堆疊（ModelPack、Puzzle、B0B1 幾何呼叫密度偏高）：把可複用的儲物箱堆、層架、通風格柵、移動推車抽出共享低模 helper，平衡面數與層次；不為抽而抽，僅當重複出現 ≥2 次且造型同構時抽出。
- 候選新共享小基元：油桶（豎立圓筒＋桶蓋＋箍環）、電纜盤（法蘭盤＋軸心）、牆面層架、通風格柵、儲物箱堆、移動供應推車（材料庫已有 `stainlessCartMat` 可复用）。
- 既有 R12 基元若剪影過單薄（如檯面器皿比例、掛件貼牆距離），在 bounds 內補層次；不可越界、不可破既有 headless 斷言。
- 材料維持低飽和灰褐／水泥灰基底、暗紅／墨綠點光；金屬／玻璃小面積硬高光，不引入外部貼圖。

### 222.4 鎖項與邊界
- 不可刪減：37 區編號、四怪物、六道具、主路順序、謎題／線索／五週目結局鏈、既有互動件。
- 設計鎖：眼高 1.7m、門 0.95×2.1m、環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f；碰撞邊界依 metrics 內縮。
- 測試：新陳設／新材質需對應 headless 鎖測（transform 有限、包圍盒在 bounds、落地件 y=0、不越天花）；既有斷言因造型變更而過時時同步更新，保持全綠，不得遷就斷言降造型。
- 硬約束：不 commit／push／deploy；不動 `.github`；`public/` 音訊 14 件＋孤兒 B/C 不增刪；`node_modules` symlink 不刪不重建；生產 src 零 `as any`／`: any`／ts-ignore 系列；tsc 0；雙 build 成功。

## Section 223（第十三輪 R13-A）觀察：現有 props／材料盤點與同構重複

> 本切片只動 `src/three/props.ts` 與對應測試 `src/three/labPrimitives.test.ts`；`builders/*`、`src/data/*`、`src/components/*` 唯讀。材料庫本輪未增刪鍵；未引入外部 GLB／貼圖，不推送／部署。

### 223.1 起點基線（改動前重跑）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：725 測試／725 pass／0 fail（基線全綠）。
- `VITE_BASE=/7201map/ npx vite build`：成功（1.45s）。
- `npx vite build`（root base）：成功（1.02s）。

### 223.2 既有 props 盤點（`src/three/props.ts`，既有匯出全部保留）
- 既有共享基元覆蓋：臥室件（床／床頭櫃燈）、隨身道具（懷錶／鑰匙圈／筆記／鋼筆／打火機／手電筒）、檔案櫃／躲藏櫃／操作台／磁帶機／牆上眼球／試劑架／T8 燈具／保溫管／滅火器／地面口／四感雕塑／浮塵／房殼／實例化雜物／門組件／接觸陰影 helper；R12-B 落地落地家具 10、器皿子件 3、管線吊掛 4、`addPanelBox`／`addSquareLeg` 兩 helper。
- 222.3 候選缺口核對：油桶、電纜盤、牆面層架、通風格柵、儲物箱堆、移動供應推車在 props 層尚無共享實作；`detailDressing.ts` 既有 `createUtilityPushCart`（承載敘述道具的雙層推車）與 `createVentilationGrille`（固定 0.54×0.34 單平面格柵）角色不同，不構成同構重複，保留不動。

### 223.3 材料盤點（`materials.ts`，本輪零新鍵）
- 六個新基元全部複用既有鍵：金屬層次 `darkMetal`／`rustedMetal`／`brushedSteel`／`steelBlast`／`brassMetal`／`stainlessCartMat`；纜線 `cableRubberMat`／`copperWireMat`；紙面 `paper`；木作 `woodWorn`；紙箱 `cardboardMat`；霜面鋼 `frostStainless`；格柵 `ventGrilleMat`。
- 未新增畫布卡；M01–M12 與畫布尺寸 64–1024 測試不動；R12 四鍵 `brushedSteel`／`clearGlass`／`wetMetal`／`iceFrost` 語義保留。

### 223.4 同構重複收斂判斷（僅 ≥2 次同構才抽）
- **抽出**：開放式層架四角直立柱迴圈在 `createReagentShelf`（4 柱 0.045 見方，高 2.0）與 `createGlasswareRack`（4 柱 0.04 見方，高 1.5）同構重複 ≥2 次，收斂為共用 helper `addCornerPosts`。
- **不抽**：落地家具四腳已由 `addSquareLeg` 收斂；接觸陰影已由 `addContactShadow` 收斂；新推車腳輪僅出現 1 次，不另抽 helper。
- builder 內聯紙箱（`zonesB0B1.ts` 1150、`zonesB4B5.ts` 483）與圓筒油桶（`zonesB4B5.ts` 478）屬唯讀 builder 層，本輪不接線，留待後續 builder 切片呼叫新共享基元。

## Section 224（第十三輪 R13-A）方案與實作

### 224.1 新增共享低模基元（`props.ts`，單位 m，貼 1.7m 眼高場景）

落地件（原點在落地底面 y=0，`THREE.Group`，標 `isSolidObstacle` 與預估 `colliderHalfSize`）：

- `createOilDrum(mats, seed = 1): THREE.Group` — 豎立油桶，徑 0.55、高約 0.9m；筒身＋上下桶蓋＋兩道箍環＋頂部塞口＋褪色標籤；`colliderHalfSize = [0.3, 0.3]`。
- `createCableSpool(mats, seed = 2): THREE.Group` — 電纜盤，徑約 0.7、高 0.56m；上下木法蘭盤＋中心筒軸＋四層纜線繞組＋鋼軸與頂樁；`colliderHalfSize = [0.37, 0.37]`。
- `createCrateStack(mats, seed = 4, count = 3): THREE.Group` — 錯落堆疊儲物箱，`count` 鉗制 1–4；紙箱／霜面鋼交替，每箱板縫條＋四角螺栓＋膠帶條；`colliderHalfSize = [0.5, 0.4]`。
- `createSupplyCart(mats): THREE.Group` — 移動供應推車，0.84×0.52×約 1.0m；兩層不鏽鋼層板＋四立柱＋四橡膠腳輪＋+X 端扶手，複用 `stainlessCartMat`；`colliderHalfSize = [0.44, 0.28]`。

牆掛件（原點在安裝面 z=0，`userData.mountOrigin = 'wall-face'`）：

- `createWallShelf(mats, seed = 3, width = 1.2): THREE.Group` — 層板＋兩組貼牆豎條＋斜撐支架＋鉚栓；板深 0.28m，朝 +z 探出。
- `createVentGrille(mats, width = 0.8, height = 0.4): THREE.Group` — 外框＋內凹面板＋平行傾斜百葉片；百葉數隨高度派生（≥3 片），可掛牆或吊頂。

### 224.2 複用抽出 helper
- `addCornerPosts(parent, material, w, d, height, thickness, insetX?, insetZ?): THREE.Mesh[]` — 開放式層架四角直立柱（無腳墊板），原點在地板，柱頂到 `height`；回傳四個柱體 mesh。
- 重構 `createReagentShelf` 與 `createGlasswareRack` 的立柱迴圈改呼叫本 helper；inset 顯式傳入以維持既有座標（試劑架 x 0.96／z 0.27，器皿架 0.04 內縮），剪影與 bounds 不變。

### 224.3 材料與造型精進
- 材料：零新鍵、零新畫布；色板維持低飽和灰褐／水泥灰基底，金屬／玻璃小面積硬高光，未點新光源色。
- 既有 R12 基元剪影複讀：通風櫃／實驗台／離心機／天平／滴定架／器皿架／標本罐／鍋爐／試劑瓶排／霜冰簇／橋架／工作檯在各自 bounds 內已有分層（檯面、擋板、抽屜 fascia、掛件支架），本輪未做放大越界修改；新陳設的層次由新基元本身承載。
- 怪物檔案 `creatureShape.ts`／`creatures.ts` 本輪未改；四種類與啟發路徑不變。

### 224.4 測試（node:test + node:assert/strict，容差 `Math.abs` 1e-6／1e-9，無 approximately）
- `src/three/labPrimitives.test.ts` 擴充：
  - 既有落地迴圈補入 `createOilDrum`／`createCableSpool`／`createCrateStack`／`createSupplyCart`；既有吊掛迴圈補入 `createWallShelf`／`createVentGrille`，沿用可遍歷、transform 有限、mesh>0、3m 包圍盒斷言。
  - 新增 3 例：`addCornerPosts` 四柱有限且落在 footprint 內；R13 落地件 `min.y` 在 −0.02..0.04m 地板帶內（含 count 1／3／4 三種箱堆）；R13 牆掛件標註 `mountOrigin = 'wall-face'` 且在 3m 信封內。
- 既有測試無過時斷言需放寬；未遷就斷言降造型。

## Section 225（第十三輪 R13-A）自檢結果與待真機驗證項

### 225.1 收尾自檢（數字記錄）
- `npx tsc --noEmit`：0 診斷，exit 0。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**728 測試／728 pass／0 fail**（基線 725；本切片新增 3 個測試區塊，迴圈案例數隨之增加；runner 平行計數 ±2 浮動，與前輪紀律一致）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.26s。
- `npx vite build`（root base）：成功，1.09s。
- 紀律：未 commit／push／deploy；未動 `.github`；`public/` 音訊 16 件 m4a（14 件預載＋孤兒 `08_nose_zone_B/C.m4a`）未增刪；`node_modules` symlink 保留、未 `npm install`；版本三檔維持 `vdb 0.47`／`0.47.0`；未打包 ZIP、未刪父目錄歷史 zip；src 新檔與改動檔零 `as any`／`: any`／`@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`（唯一散文 any 命中為 `qualityConfig.ts` 既有註解，誤報）；strict + noUnusedLocals/Parameters 通過；未建臨時探針目錄，`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。

### 225.2 待真機驗證（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 油桶／電纜盤／箱堆／推車的金屬與紙面高光、腳輪與箍環在 WebGL 真機燈光下的層次與穿透排序待確認。
- 牆面層架與通風格柵貼牆貼合度、斜撐與百葉在 1.7m 眼高 66° 視角下的剪影可讀性待真機覆核。
- 新落地件 `colliderHalfSize` 為預設估值，後續接進 zone builder 切片時需對照各區 metrics 內縮校準行走淨距與 spawn／門動線。
- 降級渲染下紙箱／木作法線貼圖回退、以及新件與既有陳設的剪影重疊待真機確認。

### 225.3 給後續 builder 切片可直接呼叫的 helper／基元清單
- 落地：`createOilDrum(mats, seed?)`、`createCableSpool(mats, seed?)`、`createCrateStack(mats, seed?, count?)`、`createSupplyCart(mats)`。
- 牆掛：`createWallShelf(mats, seed?, width?)`、`createVentGrille(mats, width?, height?)`（`userData.mountOrigin = 'wall-face'`）。
- 共用 helper：`addCornerPosts(parent, material, w, d, height, thickness, insetX?, insetZ?)`；既有 `addPanelBox`／`addSquareLeg`／`addContactShadow` 沿用。

## Section 226（第十三輪 R13-C）觀察：前半區現況與缺口

> 本切片僅動 `src/three/builders/zonesB0B1.ts`（Z01–Z06）、`src/three/builders/zonesB2B3.ts`（Z07–Z13）與新增測試 `src/three/r13cFrontZones.test.ts`；`blueprintBuilder.ts`（Z00）未動。`src/data/*`、`src/three/props.ts`、`src/three/materials.ts`、`creatureShape.ts`、`creatures.ts`、`detailDressing.ts`、`materialCanvasBuilders.ts`、`src/components/*` 唯讀。未引入外部 GLB／貼圖，未推送／部署。

### 226.1 起點基線（改動前重跑）
- `npx tsc --noEmit`：0 診斷，exit 0。
- `npx tsx --test "src/**/*.test.ts"`：**728 測試／728 pass／0 fail**（基線全綠）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.25s。
- `npx vite build`（root base，`--bypass-lock`）：成功，1.09s。

### 226.2 前半區盤點（對照 `ZONE_PROMPTS_EN` 與現檔）
- **Z04 門廳**：接待台為主體；西側電梯門、東側轉閘與焊接門、北側石碑／公告板、南側長椅（A/B/C）已就位。側牆尚有空地可停一件供應推車，不壓入口動線。
- **Z05 迎賓燈廊**：6 燈箱＋2 展示櫃；櫃內原本為 3 件內聯琥珀色圓筒罐，東端 2 件內聯木箱。展示櫃可放單件共享標本罐作恐怖伏筆；兩件並排木箱語義吻合可收斂為共享箱堆。
- **Z07 檔案廳**：12 檔案櫃 4×3 陣列為主；東牆防爆門、南側鍵盤台、北側木門、西牆色帶與停擺時鐘、滅火器已就位。邊緣空地可停一件供應推車，不壓走道。
- **Z09 監聽室**：8 磁帶機＋北側操作台為主；本輪依紀律不補實驗家具。
- **Z10 貨梯與井道**：梯廂、網閘、吊頂燈、按鈕盤、導軌與對重繩、滅火器＋工具箱已就位；缺吊頂電纜橋架與一件機械雜物，需避開梯廂門與升降範圍。
- **Z11 視覺監控長廊**：8 眼球＋光錐、牆面導管、紅線、吊頂內聯長條板、4 防爆燈、暗壁龕、玻璃器皿簇與眼龔瞻已就位；吊頂可補共享橋架沿軸向走線，眼球與光錐不動。
- **Z13 監控中心**：4×3＝12 CRT、長操作台、3 辦公椅、北門＋鏤空鏡頭、雙 T8 已就位；吊頂可補橋架，空白牆面可加通風格柵；CRT 數量與配置不動。
- **Z08／Z12**：狹道與暗龕已有 R12 橋架／既有陳設，本輪不補。

### 226.3 內聯造型收斂判斷（僅語義吻合才抽）
- **抽出**：Z05 東端 2 件並排內聯木箱（單一 `BoxGeometry 0.48×0.38×0.44`，`woodWorn`）語義為錯落箱堆，改呼叫 `createCrateStack(mats, seed, 2)`，補板縫條、四角螺栓與膠帶條層次。
- **不抽**：Z03 樓梯中兩件單一落地紙箱（各為 landing 上單一方塊，非疊放箱堆），屬結構／散件語義，保留內聯；其餘內聯圓筒／方塊為家具部件、管線、門組或飾面，不強抽。

## Section 227（第十三輪 R13-C）方案與實作

### 227.1 接入共享基元清單（落地件原點 y=0；牆掛件讀 `userData.mountOrigin`）

| 區 | 基元 | 位置（local，原點房間中心） | 角色／避讓 |
|---|---|---|---|
| Z04 | `createSupplyCart(mats)` → `z04_supply_cart_01` | x=−w/2+0.75，z=d·0.34，`rotation.y=π/2` | 停在西側電梯旁空白牆邊；避開接待台、轉閘與入口動線 |
| Z05 | `createSpecimenJar(mats, 51)` → `z05_specimen_jar_01` | 第一展示櫃內 local (0.36, 0.90, 0) | 置於櫃台座板上作伏筆；其餘實驗家具不加 |
| Z05 | `createCrateStack(mats, 52, 2)` → `z05_crate_stack_01` | x=9.6，z=0.10，`rotation.y=0.2` | 東端焊接門旁錯落兩箱；不壓門前淨空 |
| Z07 | `createSupplyCart(mats)` → `z07_supply_cart_01` | x=6.6，z=5.4，`rotation.y=π/2` | 東南邊緣空地；避開檔案櫃走道、鍵盤台與耳穆聞站位 |
| Z10 | `createCableTray(mats, 6.4)` → `z10_cable_tray_01` | x=−1.55，z=−0.40，吊頂 y=h−0.18，`rotation.y=π/2` | 沿井道深度走向；高出梯廂升降包絡，不擋梯廂門 |
| Z10 | `createCableSpool(mats, 31)` → `z10_cable_spool_01` | x=1.50，z=2.90，`rotation.y=0.35` |  apron 角落機械雜物；避開梯廂網閘與落地通道 |
| Z11 | `createCableTray(mats, len−1.0)` → `z11_cable_tray_01` | x=0，z=0.55，吊頂 y=h−0.18 | 沿長廊軸向走線；眼球主體、光錐與既有玻璃器皿簇不動 |
| Z13 | `createCableTray(mats, 4.4)` → `z13_cable_tray_01` | x=−1.40，z=0，吊頂 y=h−0.18 | 沿操作台列上方；CRT 數量與配置不動 |
| Z13 | `createVentGrille(mats, 0.9, 0.45)` → `z13_vent_grille_01` | x=2.40，z=d/2−0.03，`rotation.y=π` | 南側空白吸音牆；貼牆安裝 |

### 227.2 比例、碰撞與避讓
- 陳設貼 1.7m 眼高場景；落地件 y=0，吊頂件掛於 `h−0.18` 一帶，包圍盒均在 `ZONE_BASE_GEOMETRY` bounds 內、不出天花。
- 碰撞依基元 `colliderHalfSize` 估值內縮：推車 `[0.44,0.28]`、電纜盤 `[0.37,0.37]`、箱堆 `[0.5,0.4]`；新件不壓 spawn 點與門動線。
- 未刪減既有謎題互動件、道具、怪物掛接（`createCreature`：Z07 耳穆聞、Z11 眼龔瞻）、主路、五週目結局鏈與既有陳設；怪物種類與啟發不變。

### 227.3 測試（node:test + node:assert/strict，容差 `Math.abs` 1e-6／1e-9，無 approximately）
- 新增 `src/three/r13cFrontZones.test.ts`：
  - 逐區遍歷 227.1 命名件，斷言 transform／Box3 有限、在 bounds 內、落地件 min.y 落在 −0.02..0.04m 地板帶、吊掛件不出天花；展示櫃標本罐歸類 benchTop（置於座板而非地板）。
  - 健全性迴歸：Z13 保留 4×3＝12 台 CRT 監視器；Z07／Z11 各保留 1 個怪物 target。
- 既有 `labPrimitives.test.ts` 對 R13 落地件／牆掛件的基元層斷言沿用，本切片未放寬或遷就斷言降造型。

## Section 228（第十三輪 R13-C）自檢結果與待真機驗證項

### 228.1 收尾自檢（數字記錄）
- `npx tsc --noEmit`：0 診斷，exit 0。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**735 測試／735 pass／0 fail**（基線 728；本切片新增 1 個測試檔、7 個測試案例；runner 平行計數 ±2 浮動，與前輪紀律一致）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.31s。
- `npx vite build`（root base，`--bypass-lock`）：成功，1.08s。
- 紀律：未 commit／push／deploy；未動 `.github`；`public/` 音訊 16 件 m4a（14 件預載＋孤兒 `08_nose_zone_B/C.m4a`）未增刪；`node_modules` symlink 保留、未 `npm install`；版本三檔維持 `vdb 0.47`／`0.47.0`；未打包 ZIP、未刪父目錄歷史 zip；owned 改動檔零 `as any`／`: any`／`@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`；strict + noUnusedLocals/Parameters 通過；本切片探針置於 `/tmp/r13c-probe/`，收尾已清除。

### 228.2 待真機驗證（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 推車腳輪、箱堆板縫／螺栓／膠帶、電纜盤法蘭與纜線繞組在 WebGL 真機燈光下的層次與穿透排序待確認。
- 各區吊頂橋架沿牆／軸向的貼合度、Z13 南牆通風格柵在 1.7m 眼高 66° 視角下的剪影可讀性待真機覆核。
- 新落地件 `colliderHalfSize` 為預設估值；後續接進其他區時需對照各區 metrics 內縮校準行走淨距與 spawn／門動線。
- 降級渲染下紙箱／木作法線回退、以及新件與既有陳設的剪影重疊待真機確認。

### 228.3 範圍備註
- Z09 監聽室依紀律本輪未補實驗家具；Z08／Z12 維持既有 R12 陳設。
- `blueprintBuilder.ts`（Z00）原則未動；`src/data/*`、`props.ts`、`materials.ts`、`creatureShape.ts`、`creatures.ts`、`detailDressing.ts`、`materialCanvasBuilders.ts`、`src/components/*` 全程唯讀。

## Section 229（第十三輪 R13-D）觀察：後半區現況與缺口

> 本切片只動 `src/three/builders/zonesB4B5.ts`（Z14–Z21）、`zonesPuzzle.ts`（Z22–Z29）、`zonesModelPack.ts`（Z30–Z32）、`zonesHorrorPack.ts`（Z35、Z38、Z40、Z43）與對應放置斷言 `src/three/zonePropPlacement.test.ts`；`src/data/*`、`props.ts`、`materials.ts`、`creatureShape.ts`、`creatures.ts`、`detailDressing.ts`、`materialCanvasBuilders.ts`、`src/components/*` 唯讀。未引入外部 GLB／貼圖，未推送／部署。

### 229.1 起點基線（改動前重跑）
- `npx tsc --noEmit`：0 診斷，exit 0。
- `npx tsx --test "src/**/*.test.ts"`：**728 測試／728 pass／0 fail**（基線全綠）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.06s。
- `npx vite build`（root base）：成功，1.06s。

### 229.2 後半區盤點（對照 `ZONE_PROMPTS_EN`、R13-A 基元清單與現檔）
- **Z16 配藥間**：現檔通風櫃、東側操作台、玻璃器皿架、試劑排、白板、洗槽、滑門與圍裙俱在；無落地油桶或落地儲物箱（R12-D 接入後僅餘家具／器皿部件），本切片無可收斂的落地桶箱。
- **Z17 冷藏庫與霧室**：西牆 4 件內聯 `amberPlastic` 圓筒桶、東牆 3 件內聯 `darkMetal` 方塊樣品箱；後方液壓升降台（4 吊鏈＋紅警戒框）、北緣垂懸冰柱、冷藍 LED 燈條保留。空牆邊可補一件不鏽鋼工作台＋冰凍標本罐，須避開升降台吊鏈包絡（x ±1.02、z −2.57..−0.73）與南側格柵門動線。
- **Z19 終局追逐長廊**：60m 軸向，鏡面鋼板主牆、紅色追逐燈序列、6 件傾斜障礙櫃與終端機不動；牆腳可零星箱堆，吊頂可補電纜橋架，避開主線淨空。
- **Z22 鍋爐配管室**：三組閥門壓力謎題（立管、手輪、錶盤、hit proxy、puzzle node）不可改；僅角落空地可放一件電纜盤或小箱堆。
- **Z24 配電保險絲室**：三面斷路器盤與四個接線謎題節點（保險絲×2、跳線鉤、主斷路器扳柄）不動；吊頂可補橋架，空白牆可加通風格柵。
- **Z25 動物實驗籠區**：兩列籠舍、中路封鎖板、香爐／霧機／原料架鎖扣三謎題節點不動；東側原料架層板可少量標本罐，非血腥、低模氛圍，不堵迷宮支路。架上既有 2 件內聯圓筒為架上原料罐（非落地油桶），保留不抽。
- **Z35 磁帶檔案**：南北兩排層架＋中央修復台為主；僅空白東牆段可加單件牆面層架，不補落地大件。
- **Z43 單向玻璃觀察長廊**：西牆單向玻璃、東牆扶手與記錄板為主；僅端部空白牆可加一件通風格柵。
- **Z23 檔案庫、Z28 暗室、Z29 雕像室、Z30 值班室、Z31 信箱廊、Z32 浴室、Z38 錄影機房、Z40 標本處理室**：以既有主體為主，本輪不強塞新件；Z38 雙橋架、Z40 器皿架與標本罐維持。

### 229.3 內聯造型收斂判斷（僅語義吻合才抽）
- **抽出**：Z17 西牆 4 件落地試劑桶 → `createOilDrum`；東牆 3 件落地樣品箱 → `createCrateStack`（count 1，維持單箱配置量級），補桶身蓋板／箍環／塞口／標籤與箱體板縫條／四角螺栓／膠帶條層次；位置與間距沿用原配置。
- **不抽**：Z16 現檔無落地桶箱；Z25 東側原料架上的 2 件內聯圓筒為層板陳列原料罐（高度 0.54、置於架面），與落地油桶語義不符，保留；Z30／Z31／Z32 內聯方塊為浴室／值班室結構與家具部件，非落地儲物箱，不強抽。

## Section 230（第十三輪 R13-D）方案與實作

### 230.1 接入共享基元清單（落地件原點 y=0；牆掛件讀 `userData.mountOrigin`）

| 區 | 基元 | 位置（local，原點房間中心） | 角色／避讓 |
|---|---|---|---|
| Z17 | `createOilDrum(mats, 1710+i)` ×4 → `z17_oil_drum_1..4` | x=−2.35，z=−1.8+i·1.15，y=0 | 收斂原西牆 4 件內聯桶；維持原間距，桶徑 0.55 貼牆內縮 |
| Z17 | `createCrateStack(mats, 1720+i, 1)` ×3 → `z17_crate_stack_1..3` | x=2.3，z=−1.2+i·1.15，y=0 | 收斂原東牆 3 件內聯樣品箱；count 1 維持單箱量級 |
| Z17 | `createStainlessBench(mats)` → `z17_cold_bench_01` | x=1.90，z=d/2−0.38，`rotation.y=π` | 東南空白牆段；避開後方升降台吊鏈包絡與南側格柵門 |
| Z17 | `createSpecimenJar(mats, 1731/1732)` ×2 → `z17_specimen_jar_1/2` | 檯面 y=0.88，x=1.55／2.30，z=d/2−0.38 | 冰凍標本氛圍；`clearGlass` 罐身，置於不鏽鋼檯面 |
| Z19 | `createCrateStack(mats, 1931+i, 1)` ×2 → `z19_crate_stack_1/2` | (−14.0, −1.15)、(10.0, 1.15)，y=0 | 牆腳零星箱堆；避開追逐主線中心淨空與既有障礙櫃 |
| Z19 | `createCableTray(mats, 4.0)` ×3 → `z19_cable_tray_1..3` | (−10.0, −1.15)、(8.0, 1.15)、(20.0, −1.15)，吊頂 y=h−0.25 | 沿長廊軸向走線；鏡面鋼板主牆與燈帶節奏不動 |
| Z22 | `createCableSpool(mats, 2231)` → `z22_cable_spool_01` | x=−2.85，z=1.70，y=0 | 西南角空地；避開三組謎題鍋爐、南門與東側滅火器，不加干擾謎題設備 |
| Z24 | `createCableTray(mats, 2.4)` → `z24_cable_tray_01` | x=w/2−0.32，z=0，吊頂 y=h−0.22，`rotation.y=π/2` | 東牆頂部纜束橋架（呼應 prompt 東牆匯集黑纜）；接線謎題件不動 |
| Z24 | `createVentGrille(mats, 0.8, 0.4)` → `z24_vent_grille_01` | x=1.30，y=1.70，z=d/2−0.03，`rotation.y=π` | 南牆空白段；配電盤與四謎題節點不動 |
| Z25 | `createSpecimenJar(mats, 2531/2532)` ×2 → `z25_specimen_jar_1/2` | 原料架層板 local (0.05, 0.32, −0.12／0.14) | 架上少量標本罐；籠舍、迷宮支路與架鎖扣謎題不動 |
| Z35 | `createWallShelf(mats, 3541, 1.1)` → `z35_wall_shelf_01` | x=w/2−0.03，y=1.75，z=1.15，`rotation.y=−π/2` | 東牆藏櫃旁空白段；單件層架，不補落地大件 |
| Z43 | `createVentGrille(mats, 0.7, 0.4)` → `z43_vent_grille_01` | x=0.95，y=1.80，z=−d/2+0.03 | 北端鋼門旁空白牆；單向玻璃與扶手不動 |

### 230.2 比例、碰撞與避讓
- 陳設貼 1.7m 眼高場景；落地件 y=0，檯面件落在支撐頂面（Z17 檯面 0.88m、Z25 架面 0.32m），牆掛／吊頂件按 `mountOrigin` 安裝；包圍盒均在 `ZONE_BASE_GEOMETRY` bounds 內、不出天花。
- 碰撞依基元 `colliderHalfSize` 估值內縮：油桶 `[0.3,0.3]`、電纜盤 `[0.37,0.37]`、箱堆 `[0.5,0.4]`、工作台 `[0.9,0.34]`；新件不壓 spawn 點、門動線與謎題互動半徑。
- 未刪減謎題互動件、道具、怪物掛接（Z15 鼻祁薰、Z18 口駱飫）、主路、五週目結局鏈與既有陳設；怪物種類與啟發路徑不變。
- Z16／Z23／Z28／Z29／Z30／Z31／Z32／Z38／Z40 依紀律未強塞新件；Z38 雙橋架、Z40 器皿架與標本罐維持原狀。

### 230.3 測試（node:test + node:assert/strict，容差 `Math.abs` 1e-6／1e-9，無 approximately）
- 擴充 `src/three/zonePropPlacement.test.ts` `PLACEMENT_PLAN`：Z17（4 桶＋3 箱堆＋1 工作台 grounded、2 標本罐 benchTop）、Z19（2 箱堆 grounded、3 橋架 mounted）、Z22（1 電纜盤 grounded）、Z24（1 橋架＋1 格柵 mounted）、Z25（2 標本罐 benchTop）、Z35（1 層架 mounted）、Z43（1 格柵 mounted）。
- 新增 R13-D 專屬斷言區塊：吊掛件 `userData.mountOrigin` 標註正確（橋架 `tray-centre`、層架／格柵 `wall-face`）；benchTop 標本罐底沿與支撐頂面落差 `<1e-6`；既有通用迴圈覆蓋 transform／Box3 有限、bounds 內、落地件 min.y 在 −0.02..0.04m、吊掛不出天花。
- 既有 `labPrimitives.test.ts` 基元層斷言沿用；未遷就斷言降造型，無過時斷言需放寬。

## Section 231（第十三輪 R13-D）自檢結果與待真機驗證項

### 231.1 收尾自檢（數字記錄）
- `npx tsc --noEmit`：0 診斷，exit 0。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**742 測試／742 pass／0 fail**（起點基線 728；本切片於放置測試新增 22 條命名件期望與 1 個 R13-D 斷言區塊；runner 平行計數 ±2 浮動，與前輪紀律一致）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.35s。
- `npx vite build`（root base）：成功，1.20s。
- 紀律：未 commit／push／deploy；未動 `.github`；`public/` 音訊 16 件 m4a（14 件預載＋孤兒 `08_nose_zone_B/C.m4a`）未增刪；`node_modules` symlink 保留、未 `npm install`；版本三檔維持 `vdb 0.47`／`0.47.0`；未打包 ZIP、未刪父目錄歷史 zip；owned 改動檔零 `as any`／`: any`／`@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`；strict + noUnusedLocals/Parameters 通過；探針置於 `/tmp/r13d-probe/`，收尾已刪除，`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。

### 231.2 待真機驗證（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 收斂後油桶箍環／桶蓋／塞口／標籤、箱堆板縫／螺栓／膠帶條在 WebGL 真機冷藍（Z17）與暗紅（Z19）燈光下的層次與穿透排序待確認。
- Z17 不鏽鋼工作台與標本罐在霜面反射環境中的貼合度、Z24／Z43 通風格柵百葉在 1.7m 眼高視角下的剪影可讀性待真機覆核。
- 新落地件 `colliderHalfSize` 為預設估值；後續接進其他區時需對照各區 metrics 內縮校準行走淨距與 spawn／門動線。
- 降級渲染下紙箱／木作法線回退、以及新件與既有陳設（Z17 冰柱、Z19 障礙櫃、Z25 籠舍）的剪影重疊待真機確認。

### 231.3 範圍備註
- Z16 現檔經核對無落地油桶／儲物箱，本切片未做桶箱收斂；Z25 架上原料圓筒屬層板陳列，保留內聯。
- `zonesModelPack.ts`（Z30／Z31／Z32）本輪零改動；`src/data/*`、`props.ts`、`materials.ts`、`creatureShape.ts`、`creatures.ts`、`detailDressing.ts`、`materialCanvasBuilders.ts`、`src/components/*` 全程唯讀。

## Section 232（第十三輪）Organizer 整合、版本判定與快照

### 232.1 整合獨立回歸（不沿用切片自檢，重跑於工作副本）
- `npx tsc --noEmit`：0 診斷。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**742 測試／742 pass／0 fail**（R13 起點 728；R13-A 共享層 +3、R13-C 前半 builder +7、R13-D 後半 builder +7，其餘 runner 平行計數 ±2 浮動）。
- `VITE_BASE=/7201map/ npx vite build`：成功（1.31s）；root base `npx vite build`：成功（1.03s）。

### 232.2 生產碼 diff 覆核
- **共享模型層**：`props.ts` 新增 6 個低模基元＋1 複用 helper——`createOilDrum`、`createCableSpool`、`createCrateStack`、`createSupplyCart`、`createWallShelf`、`createVentGrille`、`addCornerPosts`；匯出總數 44→51。本輪零新材料鍵、零新畫布，全部複用既有材料（含 R12 的 `brushedSteel`／`clearGlass`／`wetMetal`／`iceFrost`）。
- **前半區接入（R13-C）**：Z04 供應推車、Z05 展示櫃標本罐＋東端箱堆、Z07 邊緣供應推車、Z10 吊頂橋架＋電纜盤、Z11 軸向橋架、Z13 橋架＋通風格柵；Z05 兩件內聯木箱收斂為 `createCrateStack`。
- **後半區接入（R13-D）**：Z17 不鏽鋼實驗台＋檯面標本罐×2，4 內聯桶收斂為 `createOilDrum`、3 內聯箱收斂為 `createCrateStack`；Z19 箱堆×2＋橋架×3；Z22 角落電纜盤（謎題件未動）；Z24 橋架＋格柵；Z25 架上標本罐×2；Z35 牆面層架；Z43 端部格柵。Z16 經核對無落地桶箱、Z25 圓筒為架上原料罐，依語義保留內聯；Z30／Z31／Z32 零改動。
- **內容完整性**：37 區編號完整；四怪物 `muwen／gongzhan／qixun／luoyu` 完整；主路順序、謎題／線索、五週目結局鏈、既有互動件與陳設保留；怪物種類與啟發路徑未動。
- **禁用標註掃描**：`src/` 零 `as any`、零 `: any`、零 `@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`；唯一命中為 `qualityConfig.ts` 註解散文單字 any（誤報）。無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留（並行切片短暫探針已清除，複掃乾淨）。
- **外部資產**：未引入外部 GLB／貼圖；`SceneEngine.ts`／`ControlDock.tsx` 僅既有 GLB 匯出檔名／標題字串，無載入外部資源。
- **音訊鎖**：`public/` 共 19 檔未增刪；bgm 14 件預載計數不變；孤兒 `08_nose_zone_B/C.m4a` 保留。

### 232.3 版本判定
- 本輪有實質生產變更（6 新基元＋helper、13 區陳設接入與內聯收斂、17 例新測試），依版本規則 **bump**：三檔由 `vdb 0.47`／`0.47.0` 同步升至 **`vdb 0.48`／`0.48.0`**；`version.test.ts` 對稱性斷言全綠。

### 232.4 快照與紀律
- 快照：`7201map-vdb0.48-src.zip`，扁平根目錄，`zip -r -y` 保留 symlink 本體；排除 `node_modules/*`、`dist/*`、`build/*`、`coverage/*`、`.git/*`、`.aistudio/*`、`*.log`、`.env`／`.env.local`、`reference/screens/*`、`reference/teaser/*`、`reference/monsters/*`、`reference/props/*`；保留 `.env.example` 與 `reference/horror-wip/`。包內三檔版本與磁碟一致（`vdb 0.48`／`0.48.0`），bgm 14、public 19 檔。
- 歷史快照：父目錄既有 `0.40`–`0.47`（及更早）zip 全數保留；未刪除其他版本快照；`0.43` 包已於前序輪次遺失，未回溯重建。
- 紀律：未 commit／push／deploy；未動 `.github`；`node_modules` symlink 保留、未 `npm install`；未碰 GLB／3D 生成；未宣稱真機 GPU／VRAM／幀數；未執行 git clean。

### 232.5 待真機驗證匯總（代碼層合理實作，未宣稱實機表現）
- 油桶箍環／桶蓋／塞口、箱堆板縫／螺栓／膠帶、電纜盤法蘭與纜線繞組、推車腳輪在 WebGL 真機燈光下的層次與透明穿透排序。
- 層架／格柵／橋架貼牆貼合度與 1.7m 眼高 66° 視角剪影可讀性；新落地件 `colliderHalfSize` 估值在第一人稱行走 metrics 下的淨距、動線與穿模。
- 降級渲染下紙箱／木作法線回退，新件與既有陳設（冰柱、障礙櫃、籠舍、監控台）剪影重疊。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM 量測、lifecycle 真實事件訊號接線。

## Section 233（第十四輪）接續盤點：環境細節基元與造型層次清單

> 本輪延續 R12／R13「尺度＋實驗室主題＋模型優化」方向，幅度由用戶全權開放，不回到保守加固；仍不推送／部署。基線：vdb 0.48／0.48.0，tsc 0 診斷，742 測試全綠，雙 base build 成功。

### 233.1 尺度一致性複核
- 腳本逐區比對 `ZONE_BASE_GEOMETRY` 與 builder 本地 `w/d/h` 常數：房間寬深高、走廊層高皆一致，無 R12 之後殘留脫同步；本輪不主動改尺度，僅當發現具體比例失真（道具相對 1.7m 眼高過大／過小、陳設越 bounds）時微調。
- 刻意局促與高潮區域保留：Z01 起始宿舍、Z12 暗區凹室、Z03 樓梯井、Z20 八角終局房、Z23／Z28／Z29 謎題室。

### 233.2 陳設覆蓋回顧與剩餘薄區
- R12 已接入：Z06、Z08、Z14、Z15、Z16、Z18、Z26、Z27、Z30、Z38、Z40；R13 已接入：Z04、Z05、Z07、Z10、Z11、Z13、Z17、Z19、Z22、Z24、Z25、Z35、Z43。
- 剩餘薄區多為走廊／謎題／高潮／浴室，主體件已在 builder 內聯，**不強塞實驗家具**：
  - Z02 宿舍走廊、Z03 樓梯井：鋼門／管線為主，可補電纜橋架／接線盒等牆頂細節。
  - Z09 監聽室：磁帶機＋操作台為主，可補操作台／耳機架層次。
  - Z20 八角終局房：石台／薄墊／折疊白衣為敘事主體，僅做剪影層次微調，不加新件。
  - Z23 封存卷宗庫、Z28 接待台暗室、Z29 雕像室：謎題互動件不可動。
  - Z31 信箱公告走廊：信箱排／公告板為主，可補牆掛件／告示牌細節。
  - Z32 共用浴室：淋浴／洗手台為主，可補排水格柵／垃圾桶等衛浴小件。

### 233.3 待補共享環境細節基元（候選）
- 現有 props 無接線盒、排水格柵、告示牌、垃圾桶、掛鉤軌；候選新增（Box／Cylinder 低模，複用既有材料鍵）：
  - 牆面電氣接線盒（含蓋板＋螺絲點＋出線孔）。
  - 吊掛電纜束（並排細圓筒＋束線環）。
  - 空白告示牌／門牌板（底板＋邊框＋掛鉤點）。
  - 地面排水格柵（外框＋平行條縫）。
  - 落地垃圾桶／廢料桶（筒身＋桶沿＋袋口壓邊）。
  - 牆面掛鉤軌（長條軌＋數個掛鉤）。
- 既有基元剪影精進：複讀 T8 燈具、操作台、試劑架等若剪影過單薄，在既有 bounds 內補支架／邊框層次；不可放大越界、不可改既有物件身分與名稱。
- 材料優先複用既有鍵；不新增畫布貼圖，不引入外部 GLB／貼圖。

### 233.4 鎖項與邊界
- 不可刪減：37 區編號、四怪物、六道具、主路順序、謎題／線索／五週目結局鏈、既有互動件。
- 設計鎖：眼高 1.7m、門 0.95×2.1m、環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f；碰撞邊界依 metrics 內縮。
- 新陳設需對應 headless 鎖測（transform 有限、Box3 在 bounds、落地件 y=0、吊掛不出天花）；過時斷言同步更新，保持全綠，不得遷就斷言降造型。
- 硬約束：不 commit／push／deploy；不動 `.github`；`public/` 音訊 14 件＋孤兒 B/C 不增刪；`node_modules` symlink 不刪不重建；生產 src 零 `as any`／`: any`／ts-ignore 系列；tsc 0；雙 build 成功。

## Section 234（第十四輪）觀察：現有 props 盤點與單薄剪影

> 本輪切片「共享環境細節基元＋既有基元剪影精進」，幅度由用戶全權開放，仍不推送／部署。起點基線：vdb 0.48／0.48.0，tsc 0 診斷，742 測試全綠，雙 base build 成功（1.29s／1.05s）。

### 234.1 既有共享基元盤點
- `props.ts` 既有 51 個匯出函式（R12 實驗家具＋R13 雜物基元），複讀後確認環境細節類尚缺：牆面電氣接線盒、吊掛／牆頂電纜束、空白告示牌／門牌、地面排水格柵、落地垃圾桶、牆面掛鉤軌。
- R12／R13 已落地的 208–232 節內容（油桶、電纜盤、箱堆、供應推車、層架、格柵、橋架、玻璃器皿、爐具、離心機等）本輪不重複造輪；`src/three/builders/*`、`src/data/*`、`src/components/*` 全程唯讀，後續 builder 切片再把新 helper 接進各區。

### 234.2 剪影偏單薄者複讀（審計對象）
- `createT8Fixture`：JSDoc 稱 dual tubes，實際僅一支燈管；燈體缺頂部反射板、兩端燈座與吊頂夾片，剪影偏單桿。
- `createConsoleDesk`：僅一個櫃體箱＋一塊斜面檯面，缺側板、後擋板、踢腳板與前側接縫，側視接近一片平板。
- `createReagentShelf`：四角立柱＋四層板＋瓶罐，層板缺前緣擋邊與後護欄，頂部缺橫樑繫接，側視層次偏薄。
- 其餘基元（床、床頭櫃、檔案櫃、推車、架體等）剪影在既有 bounds 內層次足夠，本輪不動。

### 234.3 材料與畫布盤點
- 本輪擬用材料全部對應既有鍵：`electricalBoxMat`、`steelBlast`、`brushedSteel`、`frostStainless`、`darkMetal`、`rustedMetal`、`brassMetal`、`antiSlipSteel`、`steelGrating`、`cableRubberMat`、`copperWireMat`、`paper`。
- 預設零新材料鍵、零新畫布貼圖；`materialCanvasBuilders.ts`／`materialCardCanvas.ts` 本輪未改，畫布尺寸 64–1024 測試維持綠色。

## Section 235（第十四輪）方案與實作

### 235.1 新增共享環境細節基元（`props.ts`，6 個，全部 `THREE.Group`）
- `createJunctionBox(mats: LabMaterialLibrary, seed = 1): THREE.Group`
  牆面電氣接線盒，約 0.22×0.28×0.10m。構成：盒體（`electricalBoxMat`）＋蓋板（`steelBlast`／`frostStainless` 隨 seed 輪替）＋內凹面板＋四角螺絲點（`brassMetal`）＋左右側出線孔（`darkMetal` 線纜嘴）。原點在牆面中心（z=0），向 +z 凸出；`userData.mountOrigin = 'wall-face'`；不標落地碰撞。
- `createCableBundle(mats: LabMaterialLibrary, length = 1.2): THREE.Group`
  並排 4 束細電纜（`cableRubberMat`／`copperWireMat` 交替，半徑 0.012m）＋2–3 道束線環（`darkMetal` 綁帶）。沿 X 軸走向，原點在束體中心；`userData.mountOrigin = 'run-centre'`（牆頂平貼或吊掛通用）；不標落地碰撞。
- `createWallPlacard(mats: LabMaterialLibrary, seed = 2, width = 0.4, height = 0.28): THREE.Group`
  空白告示牌／門牌板：背板＋空白板面（`paper`／`frostStainless` 隨 seed 輪替，板面不留可讀文字）＋四邊鋼框（`steelBlast`）＋頂部兩個掛鉤點（`brassMetal`）。原點在板面中心（z=0），向 +z 凸出；`userData.mountOrigin = 'wall-face'`；不標落地碰撞。
- `createFloorDrainGrille(mats: LabMaterialLibrary, size = 0.3): THREE.Group`
  平放地面排水格柵：內凹基座（`darkMetal`）＋四邊外框（`antiSlipSteel`）＋平行條縫柵條（`steelGrating`）。原點在地面中心、y=0；標 `isSolidObstacle = true`，預估 `colliderHalfSize = [size/2, size/2]`（後續接區時對 metrics 內縮校準）。
- `createWasteBin(mats: LabMaterialLibrary, seed = 3): THREE.Group`
  落地垃圾桶／廢料桶，高約 0.55m、徑約 0.30m：錐筒身（`rustedMetal`／`darkMetal` 隨 seed 輪替）＋底座圈＋滾邊（`brushedSteel` 圓環）＋袋口壓邊（`paper` 開口薄筒）＋接觸陰影。原點在地面中心、y=0；標 `isSolidObstacle = true`，預估 `colliderHalfSize = [0.17, 0.17]`。
- `createHookRail(mats: LabMaterialLibrary, length = 1.0): THREE.Group`
  牆面長條掛鉤軌：鋼軌（`steelBlast`）＋兩端封頭＋3–4 個小掛鉤（stem＋prong＋上翹 tip，`darkMetal`／`brassMetal` 交替）。原點在軌道中心（z=0），向 +z 凸出；`userData.mountOrigin = 'wall-face'`；不標落地碰撞。
- 落地件原點 y=0；牆掛件不標落地碰撞；尺寸全部以公尺為單位，貼 1.7m 眼高場景；既有 51 個匯出全數保留未刪。

### 235.2 既有基元剪影精進（3 個，既有 bounds 內，身分引用與名稱不變）
- `createT8Fixture`：補第二支平行燈管（與既有 `tubeMat` 共用材質）、頂部反射薄板（`brushedSteel`）、兩端燈座塊、左側保留燒黑端座、兩片吊頂夾片；長度 1.28m、深度 0.16m 既有 bounds 未放大；回傳 `{ group, tubeMat }` 結構不變。
- `createConsoleDesk`：在既有櫃體 footprint 內補兩片側 cheek 板、後擋板（upstand）、下緣踢腳板、前側接縫條；三種 mode（`keypad`／`wrecked`／`terminal`）行為與回傳 `THREE.Group` 不變。
- `createReagentShelf`：每層板補前緣擋邊＋後護欄（`steelBlast`），頂部補繫接橫樑（`rustedMetal`）；櫃體主體仍 2.0×0.58×2.0m，接觸陰影 2.2×0.85m 為既有尺寸未變；回傳 `THREE.Group` 與碰撞標記不變。

### 235.3 新增／更新測試（`labPrimitives.test.ts`，node:test + node:assert/strict）
- 新增 3 個測試案例（基線 742 → 745，全綠）：
  - 「R14 grounded detail primitives rest on the floor within the -0.02..0.04 m band」：覆蓋 `createFloorDrainGrille`、`createWasteBin`；斷言 mesh 數 >0、`isSolidObstacle` 為真、攜帶 `colliderHalfSize`、Box3 有限且三軸 ≤3m、min.y 落在 −0.02..0.04m 地板帶。
  - 「R14 wall / run fixtures record their mount origin and stay inside the 3 m envelope」：覆蓋 `createJunctionBox`（wall-face）、`createCableBundle`（run-centre）、`createWallPlacard`（wall-face）、`createHookRail`（wall-face）；斷言 mesh 數 >0、`mountOrigin` 標記正確、不帶落地障礙標記、Box3 在 3m 信封內。
  - 「R14 refined T8 fixture, console desk and reagent shelf stay finite and in envelope」：覆蓋亮／滅 T8、三 mode 操作台、試劑架；斷言 transform 有限、Box3 在信封內；試劑架 Box3 含既有接觸陰影足跡（寬 ≤2.21m、深 ≤0.86m），本體維持 2.0×0.58m。
- 容差沿用既有慣例 `Math.abs` 1e-6／1e-9，無 approximately；無斷言為遷就造型而降規。
- 既有測試斷言無需改寫：精進件未改變任何物件身分、名稱與回傳型別；試劑架 Box3 因含既有陰影平面，斷言以陰影足跡為準。

### 235.4 範圍與紀律備註
- 怪物檔案 `creatureShape.ts`／`creatures.ts` 本輪未改；複讀未發現越界或退化。
- 未新增材料鍵、未新增畫布、未引入外部 GLB／貼圖；`materials.ts`、`detailDressing.ts`、`materialCanvasBuilders.ts`、`materialCardCanvas.ts` 本輪未寫入。
- 版本三檔維持 `vdb 0.48`／`0.48.0`；未 commit／push／deploy；未動 `.github`；`public/` 19 檔（bgm 14 件＋孤兒 `08_nose_zone_B/C.m4a`）未增刪；`node_modules` symlink 保留、未 `npm install`；臨時探針置於 `/tmp` 並於收尾刪除；`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。

## Section 236（第十四輪）自檢結果與待真機驗證

### 236.1 收尾自檢（重跑於工作副本，數字記錄）
- `npx tsc --noEmit`：**0 診斷**。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**745 測試／745 pass／0 fail**（基線 742；R14 新增 3 個測試案例，runner 平行計數 ±2 浮動），duration 約 10.82s。
- `VITE_BASE=/7201map/ npx vite build`：成功，**1.23s**。
- root base `npx vite build`：成功，**1.01s**。
- 禁用標註掃描：`src/` 零 `as any`、零 `: any`、零 `@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`；唯一散文命中為 `qualityConfig.ts` 註解單字 any（誤報，前序輪次已記錄）。

### 236.2 待真機驗證項（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 接線盒蓋板／螺絲點／出線孔、電纜束綁帶與束間錯位、告示牌邊框與掛鉤、格柵平行條縫、垃圾桶袋口壓邊與滾邊、掛鉤軌上翹 tip，在 WebGL 真機燈光下的層次與遮擋排序。
- 牆掛件貼合度（z=0 貼牆面）與 1.7m 眼高 66° 視角剪影可讀性；電纜束 `run-centre` 在牆頂平貼與吊掛兩種接法下的下垂／貼合表現。
- 落地件 `colliderHalfSize` 估值（格柵 0.15、垃圾桶 0.17）在第一人稱行走 metrics 下的淨距、動線與穿模；格柵為貼地扁件，後續接區可依區域規劃決定是否降為非障礙。
- 精進後 T8 雙管反射／燈座／吊夾、操作台側板與踢腳、試劑架擋邊與護欄在降級渲染下的法線回退與剪影重疊。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM 量測、lifecycle 真實事件訊號接線。

### 236.3 給後續 builder 切片可直接呼叫的 helper 清單
- 新環境細節基元：
  - `createJunctionBox(mats, seed = 1)` — 牆面接線盒，`mountOrigin = 'wall-face'`。
  - `createCableBundle(mats, length = 1.2)` — 牆頂／吊掛電纜束，`mountOrigin = 'run-centre'`。
  - `createWallPlacard(mats, seed = 2, width = 0.4, height = 0.28)` — 空白告示牌，`mountOrigin = 'wall-face'`。
  - `createFloorDrainGrille(mats, size = 0.3)` — 貼地排水格柵，落地件，`isSolidObstacle`。
  - `createWasteBin(mats, seed = 3)` — 落地垃圾桶，落地件，`isSolidObstacle`。
  - `createHookRail(mats, length = 1.0)` — 牆面掛鉤軌，`mountOrigin = 'wall-face'`。
- 既有可複用 helper（前序輪次保留）：`addContactShadow`、`addPanelBox`、`addSquareLeg`、`addCornerPosts`、`makeRng`，以及 R12／R13 全部家具與雜物基元。
- 預期接入薄區（對照 233.2）：Z02／Z03 牆頂電纜束＋接線盒；Z31 告示牌＋掛鉤軌；Z32 排水格柵＋垃圾桶；其餘區域由 builder 切片依 metrics 選配。

## Section 237（第十四輪 R14-C）觀察：前半薄區現況與定位難點

> 本切片「前半 builder 環境細節接入」，幅度由用戶全權開放，仍不推送／部署。起點 re-ground：`npx tsc --noEmit` 0 診斷；全量 `npx tsx --test "src/**/*.test.ts"` 基線 745 全綠；`VITE_BASE=/7201map/ npx vite build` 與 root base `npx vite build` 雙綠（1.29s／984ms）。

### 237.1 接入範圍內三區現況複讀
- **Z02 宿舍走廊**（18.0×2.3×2.7，軸向 X）：南北牆各 6 扇鋼門（x = −6.8／−4.1／−1.4 缺口／1.3／4.0／6.7），北牆第 3 段為通往 Z06 的 0.7m 缺口；滅火器在 (−5.2, 0, −0.92)，拖把推車在 (−2.5, 0, 0.72)；頂天花有保溫主管（z=−0.68，y=2.52）與 6 組 T8（y=2.64，z=0）。牆面留白僅出現在門與門之間的腰線以上、以及西端門側；動線沿中軸 z≈0，牆掛件不得壓門扇開啟範圍與滅火器動線。
- **Z03 樓梯井**（F0 單跑直梯 3.6×6.2×4.8；A/B/C 多跑切換分支另立）：東西側牆有垂直導管（x=±1.68，z=−0.4），北側頂層平台有門、配電箱、紅燈、紙箱與滅火器；入門南側（z≈+2.3）為空地。多跑分支各層有獨立箭頭／紅燈／配電箱，本輪新件僅落 F0 直梯分支，不介入 A/B/C 各層佈置。
- **Z09 監聽室**（6.0×5.0×2.8）：北牆操作台＋2×4 磁帶機陣列；西牆示波器、桌體與 3 支麥克風架；東牆蝸牛線條畫；南牆大觀察窗＋半開木門。既有磁帶機旋轉動畫（`animate` 回呼）、綠色監視燈、玻璃窗、麥克風架不可動。東牆蝸牛畫占 z≈−0.78…0.18，北側留白 z≈−1.9…−0.9 可掛軌。

### 237.2 定位難點與紀律
- 牆掛 helper 原點皆在牆面中心、向 +z 凸出；南北牆不旋轉，東西牆需繞 Y 轉 ±π/2（東牆 −π/2 投影 −x，西牆 +π/2 投影 +x），與既有 `createDoorAssembly` 牆向慣例一致。
- 電纜束預設沿 X 軸；貼東西牆走 Z 向時 `rotation.y = π/2`，與 Z08 既有 `aisleTray` 轉向慣例相同。
- 新件全部為牆掛／牆頂件，不標落地碰撞；沿用 helper 自帶 `mountOrigin`，不自行擴大碰撞。
- bounds 容差 0.05；落地帶 −0.02…0.04m 本輪無落地件；吊掛件低於天花。
- 其餘前半區（Z01／Z04／Z05／Z06／Z07／Z08／Z10／Z11／Z12／Z13）R12／R13 已接入或刻意保留，本輪不新增件；複讀未發現明顯越界或比例失真。

## Section 238（第十四輪 R14-C）方案與實作

### 238.1 接入清單（helper 直接複用 `../props.ts` 既有匯出，未重新定義）

#### Z02 宿舍走廊（bounds 18.0×2.3×2.7；x ±9.00，z ±1.15，h 2.7）
| 區域 | helper | 名稱 | 定位（position / rotation） | kind |
| --- | --- | --- | --- | --- |
| Z02 | `createCableBundle(mats, 1.6)` | `z02_cable_bundle_01` | (2.60, 2.46, w/2−0.10=1.05)，預設 X 走向，南牆頂 | mounted（run-centre） |
| Z02 | `createJunctionBox(mats, 21)` | `z02_junction_box_01` | (−8.05, 1.50, −w/2+0.02=−1.13)，北牆，不旋轉 | mounted（wall-face） |
| Z02 | `createJunctionBox(mats, 22)` | `z02_junction_box_02` | (2.65, 1.50, w/2−0.02=1.13)，`rotation.y = π`，南牆 | mounted（wall-face） |
| Z02 | `createWallPlacard(mats, 23, 0.4, 0.28)` | `z02_wall_placard_01` | (2.10, 1.52, −w/2+0.02=−1.13)，北牆門側留白 | mounted（wall-face） |

- 座標依據：電纜束落在南牆門楣以上（y=2.46，高於 2.1m 門扇），x 跨 1.82…3.38 位於南門 1.3 與 4.0 之間；接線盒 01 在西端北牆留白（x=−8.05，避開東端樓梯口 x≈8.95）；接線盒 02 與門牌板落在北／南門 1.3 與 4.0 的間隙，避開滅火器 (−5.2, −0.92) 與拖把推車 (−2.5, 0.72) 動線。
- 探針 Box3：bundle x[1.816, 3.384] y[2.435, 2.485] z[1.007, 1.093]；box01 x[−8.175, −7.925] y[1.360, 1.640] z[−1.130, −1.037]；box02 x[2.525, 2.775] y[1.360, 1.640] z[1.037, 1.130]；placard x[1.900, 2.300] y[1.380, 1.660] z[−1.130, −1.100]，全數在 bounds 內。

#### Z03 樓梯井（F0 bounds 3.6×6.2×4.8；x ±1.80，z ±3.10，h 4.8）
| 區域 | helper | 名稱 | 定位（position / rotation） | kind |
| --- | --- | --- | --- | --- |
| Z03 | `createJunctionBox(mats, 31)` | `z03_junction_box_01` | (w/2−0.02=1.78, 1.50, 2.35)，`rotation.y = −π/2`，東側入門牆 | mounted（wall-face） |
| Z03 | `createCableBundle(mats, 1.0)` | `z03_cable_bundle_01` | (w/2−0.08=1.72, h−0.30=4.50, 1.90)，`rotation.y = π/2`，東牆頂 Z 走向 | mounted（run-centre） |

- 座標依據：接線盒在東側入門空地（z=2.35），高於側邊矮牆基座（0.42m），不壓斜梯扶手與欄杆；電纜束貼東牆頂（y=4.50 < 4.8 天花），沿 Z 向 1.0m，避開既有垂直導管（x=1.68, z=−0.4）。僅接入 F0 直梯分支；A／B／C 多跑分支保留各層既有箭頭、紅燈與配電箱，未新增件。
- 探針 Box3：box x[1.687, 1.780] y[1.360, 1.640] z[2.225, 2.475]；bundle x[1.677, 1.763] y[4.475, 4.525] z[1.410, 2.390]，全數在 bounds 內。

#### Z09 監聽室（bounds 6.0×5.0×2.8；x ±3.00，z ±2.50，h 2.8）
| 區域 | helper | 名稱 | 定位（position / rotation） | kind |
| --- | --- | --- | --- | --- |
| Z09 | `createHookRail(mats, 1.0)` | `z09_hook_rail_01` | (w/2−0.02=2.98, 1.60, −1.40)，`rotation.y = −π/2`，東牆操作台側 | mounted（wall-face） |
| Z09 | `createCableBundle(mats, 1.6)` | `z09_cable_bundle_01` | (0, h−0.22=2.58, −d/2+0.12=−2.38)，北牆操作台後沿線槽 | mounted（run-centre） |

- 座標依據：掛鉤軌對應 prompt 的耳機架剪影，置東牆北側留白（z=−1.90…−0.90），與東牆蝸牛線條畫（z≈−0.78…0.18）留 0.12m 間距；軌上不另做耳機模型。電纜束沿操作台後沿北牆線槽（z=−2.38），在磁帶機（z=−2.14）之後貼牆，不壓機身。既有 8 台磁帶機、示波器、3 支麥克風架、觀察窗與磁帶旋轉 `animate` 回呼全程未動。
- 探針 Box3：rail x[2.893, 2.982] y[1.531, 1.627] z[−1.905, −0.895]；bundle x[−0.784, 0.784] y[2.555, 2.605] z[−2.423, −2.337]，全數在 bounds 內。

### 238.2 測試更新（`src/three/zonePropPlacement.test.ts`，node:test + node:assert/strict）
- `PLACEMENT_PLAN` 補入 Z02（4 件）、Z03（2 件）、Z09（2 件），kind 皆為 `mounted`；bounds／有限性斷言覆蓋 8 件新接入件。
- R13 區塊 `mountedMarkers` 補入 8 條 mountOrigin 斷言：Z02 電纜束 `run-centre`、兩接線盒與門牌板 `wall-face`；Z03 接線盒 `wall-face`、電纜束 `run-centre`；Z09 掛鉤軌 `wall-face`、電纜束 `run-centre`。
- 容差沿用既有 `Math.abs` 1e-6／1e-9，無 approximately；未為遷就斷言而降造型。本輪未新增獨立測試檔，新件全部掛入既有測試案例。

### 238.3 範圍與紀律備註
- 未動既有 pickables、互動件、動畫回呼、光源顏色與強度；眼高 1.7m、門 0.95×2.1m 鎖定不變。
- 落地件 helper（格柵／垃圾桶）本輪未選用；新牆掛件不標落地碰撞，沿用 helper 自帶 `isSolidObstacle`／`colliderHalfSize` 約定，未自行擴大碰撞。
- 未引入外部 GLB／貼圖；材料全部複用既有鍵；`materials.ts`、`src/data/*`、`src/components/*` 唯讀。
- 版本三檔維持 `vdb 0.48`／`0.48.0`；未 commit／push／deploy；未動 `.github`；`public/` 音訊 14 件 bgm＋孤兒 `08_nose_zone_B/C.m4a` 與 2 件 tape 未增刪；`node_modules` symlink 保留、未 `npm install`；探針置 `/tmp/r14c-probe/` 並於收尾刪除；`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。

## Section 239（第十四輪 R14-C）自檢結果與待真機驗證

### 239.1 收尾自檢（重跑於工作副本，數字記錄）
- `npx tsc --noEmit`：**0 診斷**。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**749 測試／749 pass／0 fail**（re-ground 基線 745；其間並行 R14-D 切片補入 Z31／Z32 測試案例，本輪切片僅於既有案例內補 8 條 placement 期望與 8 條 mountOrigin 斷言，未新增測試檔），duration 約 11.08s。
- `VITE_BASE=/7201map/ npx vite build`：成功，**1.28s**。
- root base `npx vite build`：成功，**1.02s**。
- 禁用標註掃描：本輪改寫的兩個 builder 與 placement 測試檔零 `as any`、零 `: any`、零 `@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`。
- 檔案乾淨度：`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak`；`public/assets/audio/bgm/` 14 件＋tape 2 件，未增刪。

### 239.2 待真機驗證項（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- Z02 牆頂電纜束在 1.7m 眼高、66° 視角下沿走廊透視的剪影貼合度；兩側接線盒與門牌板在門楣以上腰線位置的遮擋排序。
- Z03 東牆接線盒與短電纜束在直梯側邊矮牆之上的懸浮感；多跑（A／B／C）分支本輪未掛件，後續若補需按各層平台高度定位。
- Z09 東牆掛鉤軌作為耳機架剪影與蝸牛畫的並列層次；北牆操作台後沿電纜束在磁帶機旋轉動畫中的前後遮擋。
- 牆掛件貼牆面（z=0 原點）在 WebGL 真機燈光下的縫隙與法線回退；電纜束 `run-centre` 平貼牆頂的下垂／貼合表現。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM 量測、lifecycle 真實事件訊號接線。

## Section 240（第十四輪 R14-D）觀察：後半薄區現況與定位難點

> 本切片「後半 builder 環境細節接入」，幅度由用戶全權開放，仍不推送／部署。起點基線：vdb 0.48／0.48.0，`npx tsc --noEmit` 0 診斷，全量 745 測試全綠，雙 base build 成功。

### 240.1 範圍內區域現況
- **Z31 信箱公告走廊**（12.0×2.0×2.7，X ±6.0、Z ±1.0）：北／南牆各一座 2.0m 信箱排（中心 x=−2.75，跨 x −3.75…−1.75）；北／南牆各一塊 1.8×1.2m 公告板（中心 x=1.55，跨 x 0.65…2.45）；南牆長椅（x 0.75…2.35，z≈0.78）；西牆入門鋼門（x=−5.97，z=0）；傘桶在西側南牆腳。牆頂 2.38m 為通長導線管。留白牆段：東端 x≈2.45…6.0 南北兩牆皆空；中段 x −1.75…0.65 亦空，但貼近動線與椅面，優先選東端。
- **Z32 共用浴室**（6.0×3.6×2.7，X ±3.0、Z ±1.8）：東側三格淋浴間（x 2.10…3.00）；西牆三座洗手台（z −0.82／0／0.82，x≈−2.75）＋上方長鏡；北牆腳排水槽 `drain_channel_01`（z≈−1.64，x −2.05…2.55）；西北角拖把＋水桶；南牆鋼門（x=−0.40，z≈1.77）；地面毛巾、水窪兩處。排水件已由既有排水槽承擔，本輪不再補排水格柵。
- **Z20 八角終局房**（10.0×10.0×4.5）：敘事主體為中央石台＋薄墊＋折疊白衣；側邊小桌（空白紙條／將熄蠟燭／水杯）、2m 吊頂光錐、instanced 紙張碎磚磨損與塵粒。屬高潮敘事區，本輪只做剪影複讀，預設不新增件。
- 謎題區 Z23／Z28／Z29 與已接入區（Z14–Z19、Z21、Z22、Z24–Z27、Z30、Z35、Z38、Z40、Z43）本輪不新增件；既有互動件、謎題 predicate、四感雕塑、攝影機與動畫回呼未動。

### 240.2 定位難點與避讓邊界
- Z31 牆掛件須避開信箱排、公告板、長椅、西門與動線；告示牌／掛鉤軌高度落在 1.36…1.64m 之間，低於 2.38m 導線管，不與既有 T8 與燈管衝突。
- Z32 垃圾桶屬落地件，須避開洗手台 footprint、排水槽、淋浴間與南門開擺；西北角已被拖把／水桶佔用，西南角為唯一乾淨落腳點。
- 牆掛件原點與朝向依 helper 慣例：`wall-face` 原點在牆面 z=0、向 +z 凸出；北牆不旋轉，南牆繞 Y 轉 π 使掛件朝室內。落地件原點 y=0，沿用 helper 已標碰撞，不自行擴大。

## Section 241（第十四輪 R14-D）方案與實作

### 241.1 接入清單（`src/three/builders/zonesModelPack.ts`，helper 取自 `props.ts` 既有匯出，未重新定義）

| 區域 | helper | 名稱 | 定位 | kind |
| --- | --- | --- | --- | --- |
| Z31 | `createWallPlacard(mats, 7311, 0.4, 0.28)` | `z31_wall_placard_01` | 北牆東端留白段：x=4.00、y=1.50、z=−w/2+0.02=−0.98，`rotation.y=0`（朝 +z） | mounted（wall-face） |
| Z31 | `createHookRail(mats, 1.0)` | `z31_hook_rail_01` | 南牆東端留白段：x=4.20、y=1.60、z=w/2−0.02=0.98，`rotation.y=π`（朝 −z） | mounted（wall-face） |
| Z32 | `createWasteBin(mats, 7321)` | `z32_waste_bin_01` | 西南角落地：x=−w/2+0.38=−2.62、z=d/2−0.38=1.42、y=0 | grounded（isSolidObstacle，半徑 0.17） |

### 241.2 座標依據與避讓核對
- Z31 告示牌 Box3（探針實測）：x 3.800…4.200、z −0.980…−0.950、y 1.360…1.640；掛鉤軌 Box3：x 3.695…4.705、z 0.893…0.982、y 1.531…1.627。兩件均在 ±6.0／±1.0／2.7 bounds 內（容差 0.05），與信箱排（x≤−1.75）、公告板（x≤2.45）、長椅（x≤2.35、z≈0.78）無重疊。
- Z32 垃圾桶 Box3：x −2.845…−2.395、z 1.195…1.645、y 0.000…0.565；min.y=0.000 落在 −0.02…0.04m 地板帶，x ≥ −3.0、z ≤ 1.8，離洗手台 footprint（z≤1.045）淨距約 0.15m，不碰排水槽（z≈−1.64）與南門（x=−0.40）。
- Z32 未新增排水格柵：既有 `drain_channel_01` 已是排水件；五件原生設施（`shower_partition_01`／`shower_head_01`／`washbasin_01`／`long_mirror_01`／`drain_channel_01`）名稱與位置保留，新件名稱不匹配實驗家具禁用正則。

### 241.3 Z20 複讀結論（不新增件）
- 中央石台（plinth＋薄墊＋折疊白衣）、側桌（紙條／蠟燭／水杯）、吊頂光錐與既有 instanced 雜物／塵粒層次足夠；未發現影響敘事的明顯單薄點，本輪不擅自加件。牆腳舊衣物／玻璃罐／散頁由既有 instanced clutter 覆蓋，後續若真機顯示剪影過空再議。

### 241.4 測試更新（`src/three/zonePropPlacement.test.ts`，node:test + node:assert/strict）
- `PLACEMENT_PLAN`：Z31 補兩筆 mounted（`z31_wall_placard_01`、`z31_hook_rail_01`）；Z32 由空陣列改為一筆 grounded（`z32_waste_bin_01`）。
- `mountedMarkers` 補兩筆 `wall-face` 斷言：Z31 告示牌、Z31 掛鉤軌。
- 既有 bounds／落地帶／碰撞註冊／地板天花板尺寸斷言沿用；容差 `Math.abs` 1e-6／1e-9，無 approximately，未為遷就造型降規。既有 Z32 原生設施保留與實驗家具禁用斷言未改寫。

### 241.5 範圍與紀律備註
- 未動既有 pickables、互動件、動畫回呼、光源；眼高 1.7m、門 0.95×2.1m 鎖定。
- 未新增材料鍵、畫布貼圖或外部 GLB／貼圖；`materials.ts`、`src/data/*`、其餘 builders 與 `src/components/*` 唯讀未寫入。
- 版本三檔維持 `vdb 0.48`／`0.48.0`；未 commit／push／deploy；未動 `.github`；`public/` 音訊 16 檔（14 預載＋孤兒 B/C）未增刪；`node_modules` symlink 保留、未 `npm install`；探針置 `/tmp/r14d-probe/` 並於收尾刪除；`src/` 與根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。

## Section 242（第十四輪 R14-D）自檢結果與待真機驗證項

### 242.1 收尾自檢（重跑於工作副本，數字記錄）
- `npx tsc --noEmit`：**0 診斷**。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**749 測試／749 pass／0 fail**（基線 745；新增 Z31 兩筆＋Z32 一筆 placement 斷言與對應 plan 鍵迴歸子測試；runner 平行計數 ±3 浮動，連跑兩次穩態 749／0 fail），duration 約 11.40s。
- `VITE_BASE=/7201map/ npx vite build`：成功，**1.28s**。
- root base `npx vite build`：成功，**1.22s**。
- 禁用標註掃描：本輪改動檔案零 `as any`、零 `: any`、零 `@ts-ignore`／`@ts-nocheck`／`@ts-expect-error`；strict + noUnusedLocals/Parameters 通過。

### 242.2 待真機驗證項（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- Z31 告示牌邊框／掛鉤點與掛鉤軌上翹 tip 在 WebGL 真機燈光下的層次、遮擋排序，以及牆面貼合度（z=0 貼牆面）與 1.7m 眼高 66° 視角剪影可讀性。
- Z32 垃圾桶袋口壓邊、滾邊與筒身錐度在真機法線回退下的剪影；`colliderHalfSize=[0.17,0.17]` 在第一人稱行走 metrics 下的淨距與動線，後續可依實機穿模狀態微調。
- 牆掛件未標落地碰撞，行走穿模由牆體本身邊界把關；若真機發現貼牆件可被視角穿透，再回補障礙標記。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM 量測、lifecycle 真實事件訊號接線。

## Section 243（第十四輪）整合回歸與快照交付

### 243.1 本輪落地總覽
- 方向：接續 R12／R13「場景尺度＋實驗室主題＋程序化低模模型優化」；本輪以**環境細節基元補全＋既有剪影層次精進**為主，未主動改尺度（資料表與 builder 常數複掃一致），未強塞家具進謎題／高潮區。
- 共享層（props.ts，既有匯出全保留，新增 6 件）：
  - `createJunctionBox(mats, seed=1)` 牆面電氣接線盒（盒體＋蓋板＋四角螺絲＋側邊出線孔，約 0.22×0.28×0.10m，`wall-face`）。
  - `createCableBundle(mats, length=1.2)` 並排 4 束細纜＋2–3 道束線環（`run-centre`）。
  - `createWallPlacard(mats, seed=2, width=0.4, height=0.28)` 空白告示牌／門牌板（底板＋邊框＋掛鉤點，無可讀文字，`wall-face`）。
  - `createFloorDrainGrille(mats, size=0.3)` 貼地排水格柵（外框＋平行條縫，y=0，已標碰撞）。
  - `createWasteBin(mats, seed=3)` 落地垃圾桶（錐筒＋腳圈＋滾邊＋袋口壓邊，高 0.55m，已標碰撞）。
  - `createHookRail(mats, length=1.0)` 牆面掛鉤軌（長軌＋3–4 掛鉤，`wall-face`）。
- 既有基元剪影精進（bounds 內補層次，身分／名稱／回傳型別不變）：`createT8Fixture` 補雙管＋反射板＋端座＋吊夾；`createConsoleDesk` 補側板＋後擋板＋踢腳板＋前側接縫；`createReagentShelf` 補層板擋邊＋後護欄＋頂部橫樑。
- 接入區域（共 11 件，全部命名 `zNN_<thing>_NN`，bounds 內）：
  - Z02 宿舍走廊：電纜束 1、接線盒 2、告示牌 1（牆頂／牆面，避開鋼門、滅火器與推車動線）。
  - Z03 樓梯井：接線盒 1、短電纜束 1（高於側邊矮牆，不壓斜梯扶手）。
  - Z09 監聽室：掛鉤軌 1（耳機架剪影，軌上不另做耳機模型）、操作台後沿電纜束 1；磁帶機／示波器／麥克風架／觀察窗與繞線動畫未動。
  - Z31 信箱公告走廊：告示牌 1、掛鉤軌 1（避開信箱排、公告板與西側門）。
  - Z32 共用浴室：落地垃圾桶 1（西南角）；既有 `drain_channel_01` 排水件保留，未重複加格柵；五件原生浴室設施全保留。
- 未動區域：Z20 八角終局房僅做剪影複讀，未新增件；Z23／Z28／Z29 謎題室與其餘已接入區維持原狀；四怪物、六道具、37 區、主路順序、謎題／線索／五週目結局鏈與既有互動件全保留。

### 243.2 尺度與主題摘要
- 尺度：本輪無資料表調整；新件尺寸對齊 1.7m 眼高場景（牆掛件中心約 1.5–1.6m，落地件高 ≤0.55m，格柵貼地）。碰撞半徑沿用 helper 預估值，待真機行走複核淨距。
- 主題：補的是實驗室後勤／走廊／監聽／衛浴常見的電氣、線纜、告示、掛鉤、廢棄件語彙；材料全部複用既有鍵（含 `darkMetal`／`rustedMetal`／`steelBlast`／`frostStainless`／`brushedSteel`／`cableRubberMat`／`copperWireMat`／`brassMetal`／`paper`／`antiSlipSteel`／`steelGrating`／`electricalBoxMat`），零新材料鍵、零新畫布貼圖、零外部 GLB／貼圖。

### 243.3 測試與 build（Organizer 獨立重跑）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：**749 測試／749 pass／0 fail**（基線 742 → A 切片 +3 健全性 → C/D 接入 bounds 與 mountOrigin 斷言 +4）。
- `VITE_BASE=/7201map/ npx vite build`：成功，1.30s；root base `npx vite build`：成功，0.97s。
- 紀律覆核：生產 src 零 `as any`／`: any`／ts-ignore 系列；`public/` 19 檔（bgm 14＋孤兒 `08_nose_zone_B/C.m4a`＋2 tape＋models/README＋aistudio 2）未增刪；`node_modules` symlink 保留；無 commit／push／deploy；未動 `.github`；無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。
- 版本三檔同步：`vdb 0.49`／`0.49.0`（version.ts、package.json、metadata.json）。

### 243.4 待真機驗證項（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 新件細節（蓋板螺絲／線束錯位／框邊掛鉤／格柵縫／袋口壓邊／鉤尖）在 WebGL 燈光下的層次與遮擋排序；牆掛件貼牆縫隙與 1.7m 眼高剪影可讀性。
- 落地件碰撞估值（格柵 0.15、桶 0.17）在行走 metrics 下淨距／動線／穿模；格柵為貼地扁件，後續可依區域決定是否降非障礙。
- 精進 T8 雙管反射、操作台側板踢腳、試劑架擋邊護欄在降級渲染下的法線回退與剪影重疊。
- Z03 東牆接線盒與短電纜束在矮牆之上的懸浮感；A/B/C 多跑分支本輪未掛件，後續若補需按各層平台高度定位。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖與軟體 GL 偵測、長時間幀數／VRAM、lifecycle 守門真實事件訊號、Z07／Z08 檔案櫃開啟模型約 2472 休眠 mesh 真機驗證。

## Section 244（第十五輪）全盤審計：尺度判定表＋模型清單＋未覆蓋區域

> 用戶否決「一區一兩件道具」的小步增量，本輪改大規模系統性翻修。起點基線：vdb 0.49／0.49.0，tsc 0，749 測試全綠，雙 build 成功（1.64s／1.07s）。審計先於落地；尺度以 `ZONE_BASE_GEOMETRY` 為準，builder 本地常數須與表一致（已逐區掃描，目前全同步）。

### 244.1 尺度判定表（F0 基準，37 區）
判定標準：走廊淨寬 ≥1.8m；實驗／備餐房淨寬 ≥3.5m；設備間 ≥4×4m；層高 ≥2.7m。刻意局促（起始房、暗道、凹室、氣閘、冷庫、終局禮儀房、鏡廊、爬梯井、窄觀察廊）保留壓抑感並註明理由。

| 區 | 現況 W×D×H (m) | 屬性 | 判定 | R15 提案 |
| --- | --- | --- | --- | --- |
| Z00 | 18.5×9.6×22.0 | 平面圖 | 抽象剖面，不按人體尺度 | 不動 |
| Z01 | 3.8×4.5×2.7 | 固定·起始宿舍 | 刻意局促 | 保留尺度，補家具結構層次 |
| Z02 | 18.0×2.3×2.7 | 走廊 | 淨寬偏窄 | **放寬 18.0×2.5×2.7** |
| Z03 | 3.6×6.2×4.8 | 固定·樓梯井 | 垂直井道，合理 | 保留 |
| Z04 | 12.0×9.0×4.2 | 開放大廳 | 充裕 | 不動 |
| Z05 | 22.0×2.0×3.0 | 走廊 | 淨寬明顯偏窄 | **放寬 22.0×2.5×3.0** |
| Z06 | 6.0×1.45×2.7 | 固定·牆縫暗道 | 刻意狹窄 | 保留 |
| Z07 | 16.0×14.0×4.0 | 檔案大間 | 充裕 | 不動 |
| Z08 | 2.6×8.4×2.7 | 固定·櫃間狹道 | 刻意狹窄 | 保留 |
| Z09 | 6.0×5.0×2.8 | 固定·監聽室 | 小型隔音室，合理 | 保留尺度，補環境語彙 |
| Z10 | 4.6×8.4×4.2 | 固定·貨梯井 | 井道，合理 | 保留 |
| Z11 | 30.0×3.0×3.4 | 長廊 | 充裕 | 不動 |
| Z12 | 2.0×2.0×2.6 | 固定·暗區凹室 | 刻意黑局 | 保留 |
| Z13 | 8.0×6.0×3.0 | 固定·CRT 監控間 | 緊湊機房，合理 | 保留尺度，補機房密度 |
| Z14 | 2.7×3.3×2.8 | 固定·氣密閘 | 雙門氣閘刻意緊湊 | 保留 |
| Z15 | 18.0×12.0×5.0 | 試劑大間 | 充裕 | 不動 |
| Z16 | 7.0×5.0×2.9 | 固定·配藥間 | 緊湊通風櫃室，合理 | 保留尺度，補層次 |
| Z17 | 6.0×6.0×3.0 | 固定·步入冷庫 | 冷庫合理 | 保留 |
| Z18 | 20.0×18.0×6.0 | 核心室 | 充裕 | 不動 |
| Z19 | 60.0×3.2×3.6 | 長廊 | 充裕 | 不動 |
| Z20 | 10.0×10.0×4.5 | 固定·八角終局房 | 禮儀空間，合理 | 保留 |
| Z21 | 3.2×28.0×3.2 | 固定·鏡之迴廊 | 無限反射窄廊刻意 | 保留 |
| Z22 | 7.0×5.0×3.0 | 設備間 | 略緊 | **放寬 7.4×5.4×3.0** |
| Z23 | 5.0×4.0×2.9 | 卷宗庫謎題室 | 兩排抽屜櫃偏擠 | **放寬 5.8×4.6×2.9** |
| Z24 | 5.0×3.5×2.9 | 通道過濾間 | 進深偏窄 | **放寬 5.8×4.2×2.9** |
| Z25 | 9.0×6.0×3.2 | 標本間 | 充裕 | 不動 |
| Z26 | 5.0×4.4×2.9 | 備餐／天平室 | 實驗台＋通風櫃偏擠 | **放寬 5.8×5.0×2.9** |
| Z27 | 6.0×4.0×3.4 | 鍋爐間 | 進深偏窄 | **放寬 6.0×4.6×3.4** |
| Z28 | 3.5×2.5×2.7 | 爬梯閣樓謎題室 | 刻意 crawl-in | 保留尺度（非固定集但依敘事保留） |
| Z29 | 8.0×6.0×3.6 | 禮儀雕像室 | 充裕 | 不動 |
| Z30 | 3.6×3.2×2.7 | 固定·保安值班室 | 獨立模型場景，緊湊 | 保留尺度，補值班件層次 |
| Z31 | 12.0×2.0×2.7 | 固定·信箱走廊 | 窄廊刻意 | 保留尺度，補牆面語彙 |
| Z32 | 6.0×3.6×2.7 | 固定·共用浴室 | 浴室合理 | 保留 |
| Z35 | 5.2×4.2×2.9 | 固定·磁帶存放庫 | 緊湊檔案室 | 保留尺度，補架體密度 |
| Z38 | 5.2×4.7×2.9 | 固定·監視器機房 | 緊湊機房 | 保留尺度，補機櫃層次 |
| Z40 | 4.8×4.3×2.9 | 固定·標本處理室 | 緊湊實驗室 | 保留 |
| Z43 | 3.0×8.0×3.4 | 固定·單向玻璃廊 | 環繞窄廊刻意 | 保留 |

**放寬集合（7 區，F0 底圖）**：Z02、Z05、Z22、Z23、Z24、Z26、Z27。A/B/C 派生尺寸按既有公式重算（走廊軸向 ×√2／×2／×4，橫向 1.12／1.24／1.4；房間 ×√2／×2／×4；層高 +0.3／+0.6／+1.0），`exactDims` 顯式覆寫同步更新；`laboratoryData.ts` 的 `dimensions` 字串同步。固定集與 Z28 不動底圖。

### 244.2 模型分類清單與精進優先級
- **殼體**：牆／地／頂為 PlaneGeometry＋AO 條，3D 幾何缺踢腳板與牆角立柱；優先在共享層補可複用踢腳條／角柱（`addCornerPosts` 已有，需掃接入缺口）。
- **門窗**：`createDoorAssembly`；補門框密封邊／鉸鏈點層次待審。
- **家具櫃體**：床、床頭櫃、檔案櫃（雙模型）、躲藏櫃、操作台、工作檯、不鏽鋼長凳、試劑架、通風櫃、天平、離心機、滴定架、器皿架、鍋爐、供應推車、箱堆、油桶、電纜盤、牆面層架、通風格柵、R14 六件環境基元。平面方塊感偏重者：床架／床頭櫃／躲藏櫃／長凳／層架／推車／電纜盤。
- **器皿**：燒杯／圓底瓶／量筒／標本罐／試劑瓶排；剪影已細，維護為主。
- **吊掛／管路**：手輪、壓力錶、冰柱簇、電纜橋架、保溫管；補設備腳座／管卡層次。
- **怪物**：四剪影在 bounds 內；本輪只複讀比例，不越界（高度 1.3–2.05m 鎖定）。
- **線索道具**：懷錶、鑰匙圈、筆記、鋼筆、打火機、手電筒、錄音機；維護。
- **飾件氛圍**：牆裂、滴水痕、塵布、紙堆、眼球、四感雕塑、地面口、水窪、浮塵、蝸牛畫；維護。

### 244.3 尚未覆蓋／仍像普通空間的區域
- 固定緊湊區的環境語彙偏薄：Z09 監聽室、Z13 監控間、Z16 配藥間、Z30 值班室、Z35 磁帶庫、Z38 機房、Z40 標本室、Z43 觀察廊——保留底圖，補牆面／管路／燈具／架體／設備腳座層次。
- 謎題室周邊（Z23／Z24／Z26／Z27）主互動件保留，周邊牆地頂與陳設一致化。
- 資料層對話：Z14 `laboratoryData` 尺寸字串 3.3×2.7 與表 2.7×3.3 為軸向互換，本輪若觸及 Z14 一併對齊，否則記為既有細節。

### 244.4 鎖項與紀律（延續）
- 不可刪減：37 區編號、四怪物、六道具、主路順序、謎題／線索／五週目結局鏈、既有互動件與觸發路徑。
- 設計鎖：眼高 1.7m、門 0.95×2.1m、環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f；怪物高度 minHeight≥1.3、maxHeight≤2.05；碰撞依 metrics 內縮。
- 材料：維持低飽和灰褐／水泥灰基底＋暗紅／墨綠點光；按功能分層氛圍；不引入外部 GLB／貼圖／圖片，不新畫布貼圖。
- 測試：資料值／造型變更過時即同步斷言；新模型／接入件需 headless 鎖測（bounds、mountOrigin、材料鍵、放置斷言）。tsc 0、全量綠、雙 build 成功才收尾。
- 不 commit／push／deploy；不動 `.github`；public 音訊 14＋孤兒 B/C 不增刪；node_modules symlink 保留；零 any、零 ts-ignore。

## Section 245（第十五輪・觀察：資料與共享層盤點）

### 245.1 起點 re-ground（復跑確認）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：**749 測試／749 pass／0 fail**（基線照 Section 244 鎖定）。
- `VITE_BASE=/7201map/ npx vite build`：成功 1.31s；root base `npx vite build`：成功 1.00s。
- 三項不綠即停；本輪起點全綠。

### 245.2 資料層盤點
- `ZONE_BASE_GEOMETRY` 共 37 區；派生公式見 `getZoneScaledMetrics`：走廊 x 軸 w×lenMult、d×corrWidthMult；房間 w/d×lenMult；lenMult A=√2／B=2／C=4，corrWidthMult A=1.12／B=1.24／C=1.4；層高 base.h＋ceilingDelta（A +0.3／B +0.6／C +1.0），`round1` 一位小數。
- Z02、Z05 帶顯式 `exactDims` 覆寫（歷史覆寫曾偏離公式，本輪按公式重算）；Z22／Z23／Z24／Z26／Z27 原本無覆寫、走公式派生，本輪一併補顯式 `exactDims` 鎖定 round1 結果。
- 固定集（Z01／Z06／Z08／Z09／Z10／Z12／Z13／Z14／Z16／Z17／Z20／Z21／Z30／Z31／Z32／Z35／Z38／Z40／Z43）與 Z28 底圖未動；Z14 尺寸字串軸向互換（3.3×2.7 vs 表 2.7×3.3）列為既有細節，本輪未觸及。

### 245.3 共享層盤點
- `props.ts` 既有匯出全保留；既有複用 helper：`addContactShadow`、`addPanelBox`、`addSquareLeg`、`addCornerPosts`。
- Section 244.2 標註平面方塊感偏重七件定位：`createSingleBed`（床架）、`createNightstandWithLamp`（床頭櫃）、`createHidingLocker`（躲藏櫃）、`createStainlessBench`（不鏽鋼長凳）、`createWallShelf`（牆面層架）、`createSupplyCart`（供應推車）、`createCableSpool`（電纜盤）。
- 怪物檔（`creatureShape.ts`／`creatures.ts`）本輪未改。

### 245.4 材料氛圍盤點
- 殼體選用統計（builder 傳入 `buildRoomShell`）：混凝土為主（90），其餘為白磁磚、水磨石、環氧、橄欖綠牆裙、混凝土藍灰、舊白磚、鋼板、消光不鏽鋼、吸音棉、生物膜、浴室磚、舊鏡、黑大理石、舊木、橡膠墊、鋼格柵等既有材料卡；無臨時新色牆面。
- 亮色 hex 複查均為點光／指示燈／螢幕輝光／平面圖 glyph：Z24 斷路器藍白指示燈、Z26 滴定綠反馈燈、冷庫 Z17 冷藍 LED 例外主光、紅色應急點光 0xff3b30、墨綠輔光 0x3a6b5f，符合「低飽和灰褐／水泥灰基底＋暗紅／墨綠點光」基調。
- 全域環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f 基準值未調動。

## Section 246（第十五輪・方案與實作）

### 246.1 七區 F0 底圖放寬與 exactDims 新表
公式重算為準，目標值僅對照；A/B/C 為派生尺寸 [w, d, h]（m）。

| 區 | 舊 F0 W×D×H | 新 F0 W×D×H | A | B | C |
| --- | --- | --- | --- | --- | --- |
| Z02 | 18.0×2.3×2.7 | 18.0×2.5×2.7 | [25.5, 2.8, 3.0] | [36.0, 3.1, 3.3] | [72.0, 3.5, 3.7] |
| Z05 | 22.0×2.0×3.0 | 22.0×2.5×3.0 | [31.1, 2.8, 3.3] | [44.0, 3.1, 3.6] | [88.0, 3.5, 4.0] |
| Z22 | 7.0×5.0×3.0 | 7.4×5.4×3.0 | [10.5, 7.6, 3.3] | [14.8, 10.8, 3.6] | [29.6, 21.6, 4.0] |
| Z23 | 5.0×4.0×2.9 | 5.8×4.6×2.9 | [8.2, 6.5, 3.2] | [11.6, 9.2, 3.5] | [23.2, 18.4, 3.9] |
| Z24 | 5.0×3.5×2.9 | 5.8×4.2×2.9 | [8.2, 5.9, 3.2] | [11.6, 8.4, 3.5] | [23.2, 16.8, 3.9] |
| Z26 | 5.0×4.4×2.9 | 5.8×5.0×2.9 | [8.2, 7.1, 3.2] | [11.6, 10.0, 3.5] | [23.2, 20.0, 3.9] |
| Z27 | 6.0×4.0×3.4 | 6.0×4.6×3.4 | [8.5, 6.5, 3.7] | [12.0, 9.2, 4.0] | [24.0, 18.4, 4.4] |

舊 Z02 exactDims：A[25.5, 2.5, 2.9]／B[36.0, 2.8, 3.1]／C[54.0, 3.2, 3.4]；舊 Z05：A[31.0, 2.2, 3.2]／B[44.0, 2.5, 3.4]／C[64.0, 2.8, 3.6]，本輪一併按公式覆寫。

### 246.2 同步範圍（資料＋字串＋殼體常數）
- `scaleExpansionData.ts`：七區 `ZONE_BASE_GEOMETRY` 的 width/depth/height 同步上表；五間房補 `exactDims` 顯式覆寫；Z02／Z05 覆寫更新。
- `laboratoryData.ts`：七區 `dimensions` 字串改為新 F0 尺寸；`propCount`、`materials`、`connections`、`cameras`、`promptCn/promptEn` 全未動。
- `zonesB0B1.ts`：Z02 `w` 2.3→2.5（len 18.0、h 2.7 不變）；Z05 `w` 2.0→2.5（len 22.0、h 3.0 不變）；函式頭註解同步。
- `zonesPuzzle.ts`：Z22 `w/d` 7.0/5.0→7.4/5.4；Z23 5.0/4.0→5.8/4.6；Z24 5.0/3.5→5.8/4.2；Z26 5.0/4.4→5.8/5.0；Z27 `d` 4.0→4.6（w 6.0、h 3.4 不變）；`buildRoomShell` 參數沿用區域本地 w/d/h，隨常數同步。
- 未移動任何道具、碰撞盒、燈具、攝影機；其餘 builders、`src/components/*`、`public/` 唯讀。

### 246.3 共享模型精進清單（bounds 內補結構件，身分／名稱／回傳型別不變）
- `createSingleBed`：補兩條縱向側欄、五根床板支撐條；床頭板補中橫樑＋兩直欄條，床尾板補下橫樑；維持 ±0.44／±0.94 m 原 footprint。
- `createNightstandWithLamp`：補內縮底座框軌、懸頂蓋板、前臉兩直邊梃； footprint 維持 0.48×0.44 m 內。
- `createHidingLocker`：補底板、內掛衣桿＋兩掛鉤柱；門扇補兩鉸鏈節＋自由邊拉把；維持 ±0.43／±0.37 m。
- `createStainlessBench`：下層板補四邊擋邊、兩條縱向側撐；腿與層板沿用既有件。
- `createWallShelf`：補前擋邊、牆面掛扣條、後擋杆；mountOrigin 維持 `wall-face`，掛牆平面 z=0。
- `createSupplyCart`：托盤補四邊擋邊、立柱間低cross-brace、萬向輪叉座；維持 0.84×0.52 m 盤面。
- `createCableSpool`：法蘭補外圓環肋、三片輻條、頂部轂壓蓋；維持 R=0.35 m 盤徑。
- 材料全部複用既有鍵；零新畫布貼圖、零外部資產；落地件 y=0，牆掛件保留 `mountOrigin`；`colliderHalfSize` 估值維持原值。

### 246.4 新抽出複用 helper（props.ts 匯出）
- `addShelfLip(parent, material, w, d, y, height, options?): THREE.Mesh[]`
  - 層板／托盤／推車盤邊擋邊；`y` 為擋邊底、`height` 為條高；`options.sides` 可選 `front/back/left/right`，未列舉邊預設開啟，不需的邊須顯式設 false；`options.thickness` 預設 0.015；front 面向 +z。用於長凳下層板、推車雙托盤、牆面層架前擋邊（≥3 處複用）。
- `addPlinthRails(parent, material, w, d, height, inset): THREE.Mesh[]`
  - 底座內縮框軌四條，落地 y=0；`inset` 將軌條內縮入櫃面；用於床頭櫃底座與躲藏櫃底框（≥2 處複用）。
- 未為抽而抽：其餘重複圖案沿用既有 `addSquareLeg`／`addCornerPosts`／`addPanelBox`。

### 246.5 材料氛圍掃描結果
- 未發現明顯跳脫灰褐／水泥灰基底的牆地頂選用，本輪無需最小修正。
- 觀察留記：Z17 冷庫冷藍 LED、Z24 藍白指示燈、Z26 滴定綠反馈燈為功能例外點光，沿用既有設計；後續若真機顯得過飽和，再回調材料卡 emissive，不在本輪範圍。

### 246.6 測試更新（node:test＋node:assert/strict；禁 approximately，容差 1e-6／1e-9）
- `labPrimitives.test.ts`：匯入 `addShelfLip`、`addPlinthRails`、`createSingleBed`、`createNightstandWithLamp`、`createHidingLocker`；床架／床頭櫃／躲藏櫃納入落地件遍歷迴圈（transform 有限、Box3 在 3 m 信封內、落地地板帶 −0.02..0.04 m）；新增兩個 helper 斷言：四邊／單前擋邊位置與 footprint 內、底座四軌落地且 footprint 內。
- `scaleExpansionData.test.ts`：新增七區 F0 基準尺寸與 A/B/C exactDims 對錶斷言（metrics 與覆寫值逐軸 1e-9 內一致）。
- `laboratoryData.test.ts`：新增七區 `dimensions` 字串與 `ZONE_BASE_GEOMETRY` 一致斷言（字串可解析、逐軸 1e-9 內吻合）。

## Section 247（第十五輪・自檢結果、已知待 B1 處理項、待真機驗證項）

### 247.1 四項自檢（收尾數字）
- `npx tsc --noEmit`：**0 診斷**。
- `npx tsx --test "src/**/*.test.ts"`：**753 測試／753 pass／0 fail**（基線 749 ＋ 4 個新測試區塊；床架／床頭櫃／躲藏櫃併入既有落地迴圈，未新增測試區塊）。
- `VITE_BASE=/7201map/ npx vite build`：成功，**1.31s**。
- root base `npx vite build`：成功，**1.02s**。
- 紀律覆核：生產 src 零 `as any`／`: any`／ts-ignore 系列（僅註解出現普通單字 any）；`public/` 19 檔（bgm 14＋孤兒 08 B/C＋tape×2＋models README＋aistudio×2）未增刪；`node_modules` symlink 保留；無 commit／push／deploy；未動 `.github`；src／根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留；版本維持 vdb 0.49／0.49.0；未打包 ZIP，未刪父目錄歷史 zip。

### 247.2 已知待 B1 處理項（本輪只同步殼體尺寸，未重排道具）
- 探針（/tmp/r15s-probe，收尾已刪）逐區遍歷全部 Mesh 對新 bounds 取 Box3，已知越界／貼邊分兩類，留待 B1 切片重排：
  - **門扇／牆板厚度出牆**：七區門扇框體與門扇葉片 Box3 越過牆面座標約 0.13 m，屬既有基線行為（門定位跟隨本地 w/d 變數，隨新牆面同步外移）；B1 複核門縫貼合與動線淨距。
  - **detailDressing 旋轉陳設 Box3 略越界**：Z02（zMax +0.25）、Z05（zMin +0.13）、Z22（xMin +1.47）、Z23（xMin +1.47）、Z24（xMin +1.47）、Z26（xMin +1.47）、Z27（xMin +1.47）；陳設生成位置走 `metrics.width/depth` 新 bounds，越界來自旋轉桌櫃／紙張的包圍盒外擴。B1 重排牆邊陳設與保留半徑，使 Box3 收入新殼體。
- 七區牆面掛件（接線盒／告示牌／電纜束／層架等）本輪未調整貼牆縫隙；B1 依新牆面複核貼合度。
- 本輪未改碰撞盒估值；落地件淨距與穿模待 B1／真機複核。

### 247.3 待真機驗證項（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 精進件層次（床側欄與床板縫、床頭櫃蓋板與邊梃、躲藏櫃衣桿與鉸鏈、長凳擋邊與側撐、層架掛扣與後擋杆、推車擋邊與輪叉、電纜盤輻條與轂蓋）在 WebGL 燈光下的剪影層次、遮擋排序與法線回退。
- 放寬後走廊淨寬（Z02／Z05 淨寬 2.5 m）與房間動線在第一人稱行走 metrics 下的淨距；牆邊道具與新牆面之間的可見縫隙。
- 新 helper 擋邊／底座軌在降級渲染下的貼合與陰影；推車四邊擋邊對盤面物件的遮擋。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM、lifecycle 真實事件訊號接線、Z07／Z08 檔案櫃開啟模型休眠 mesh 真機驗證。

## Section 248（第十五輪 R15-B1 觀察：七區重排前問題點）

### 248.1 起點 re-ground（復跑確認）
- `npx tsc --noEmit`：**0 診斷**。
- `npx tsx --test "src/**/*.test.ts"`：基線 **753 測試／753 pass／0 fail**。
- `VITE_BASE=/7201map/ npx vite build`：成功 **1.22s**；root base `npx vite build`：成功 **1.21s**。
- 三項不綠即停；起點全綠才進入切片。

### 248.2 七區新殼體（S 切片已同步底圖與 labData 字串）
| 區 | 新 F0 W×D×H | builder 檔 |
| --- | --- | --- |
| Z02 | 18.0×2.5×2.7（corridor x） | zonesB0B1.ts |
| Z05 | 22.0×2.5×3.0（corridor x） | zonesB0B1.ts |
| Z22 | 7.4×5.4×3.0 | zonesPuzzle.ts |
| Z23 | 5.8×4.6×2.9 | zonesPuzzle.ts |
| Z24 | 5.8×4.2×2.9 | zonesPuzzle.ts |
| Z26 | 5.8×5.0×2.9 | zonesPuzzle.ts |
| Z27 | 6.0×4.6×3.4 | zonesPuzzle.ts |

### 248.3 重排前問題點（探針 /tmp/r15b1-probe，收尾已刪）
- **旋轉陳設越界源頭**：detailDressing `createPracticalBulkheadLight` 壁掛 sconce 內的錐體光束（ConeGeometry r=0.88 h=2.2，原 `coneGeo.translate(0,-1.1,0)`、`cone.position.set(0,-0.04,0.12)`、`rotation.x=0.36`）；未改前 local Box3 z[−1.48,0.94]，掛到 W/E 牆時背面穿透外牆，五個 puzzle 區探到 xMin +1.47，與 247.2 記錄一致。
- **批次碎屑聯集出血**：其餘被探到的「平面越界」全是 `addInstancedZoneClutter` 的 InstancedMesh（紙張 Box 0.22×0.3、磨損貼圖 Plane 0.65×0.32）聯集 Box3 邊緣出血，屬批次碎屑，不進入嚴格 Box3 斷言。
- **門扇／門框**：`createDoorAssembly`（FRAME_DEPTH 0.16、LEAF_THICKNESS 0.056）出牆 0.05–0.06 m，屬 247.2 既有基線行為（約 0.13 m 以內），保留不動。
- **貼邊高件**：Z22 三台鍋爐 riser yMax 3.10（h3.0，+0.10）、Z24 三台斷路器櫃 yMax 2.98（h2.9，+0.08），在掛件 +0.2 m 容差內，保留。
- **落地鬆散 debris**：翻倒桌椅／碎石局部 yMin −0.03～−0.09，屬 tilted 碎屑沉陷；solid obstacle 適用 yMin≥−0.02，非固體碎屑放寬到 −0.10。
- **佈局密度**：放寬後家具／落地件／雜物仍集中在舊半側，新 footprint 未均勻鋪開；牆邊陳設保留半徑未按新牆面複核。

## Section 249（第十五輪 R15-B1 方案與實作：逐區移動／新增／保留件、碰撞與相機調整、測試更新）

### 249.1 共享層（detailDressing.ts）
- **mountOnWall 背面貼合補償**：先量測物件 local Box3，再把背面貼到牆面內縮 `inset=0.015` 處；N/S/W/E 四向各自推導 world 對應 local 軸，不再把群組中心壓在牆面上。
- **壁裝 sconce 關閉體積光束**：牆掛籠罩燈不帶 2.2 m 寬錐體（0.88 m 外擴會貫穿側牆並穿出天花板）；call site `useVol=false`，保留燈罩、燈珠、護網與 accent PointLight。錐體 creator 分支與 `budget.volumetricShafts` 欄位保留休眠，供未來吊燈複用；`animatedVolCones` 動畫迴圈機制不動。
- 未縮小任何實體家具尺寸、未改 bounds 斷言來掩蓋越界。

### 249.2 逐區移動件（座標為 builder 本地 x/z；新增件 0，保留全部既有互動件）
| 區 | 移動／調整件 | 舊 → 新 | 保留件 |
| --- | --- | --- | --- |
| Z02 | breach voidBox 深度 0.14→0.10；breach z −w/2+0.02→−w/2+0.05；推車 z 0.72→0.78；滅火器 z −0.92→−0.96；碎屑 rect minZ/maxZ ±0.95→±1.05 | 見左 | bundle、junction×2、placard；門扇／門框基線出牆保留 |
| Z05 | 展示櫃 z w/2−0.26→w/2−0.28；碎屑 rect ±0.78→±1.0 | 見左 | 既有落地件與牆掛件不動 |
| Z22 | 滅火器 (w/2−0.42, 1.45)→(w/2−0.35, 1.6)；線軸 (−2.85, 1.7)→(−3.0, 1.95)；碎屑 rect x±3.0 / z−0.2..2.0 → x±3.3 / z−0.4..2.3 | 見左 | 三閥 Z22-valve-red/yellow/green；三台鍋爐 riser（+0.10 容差內） |
| Z23 | 抽屜櫃 bank z −d/2+0.36→−d/2+0.33；書桌 (−0.4, 0.55)→(−0.35, 0.72)；dust bounds x±2.2/z±1.6→x±2.4/z±1.9；碎屑 rect x−2.1..1.9/z−1.1..1.5 → x±2.4/z−1.4..1.9 | 見左 | 抽屜謎題 Z23-drawer-red/blue/yellow；pickables、animate 回呼、光源顏色與強度 |
| Z24 | 斷路器櫃 z −d/2+0.16→−d/2+0.14；工作檯 x −w/2+0.42→−w/2+0.40；碎屑 rect x−1.6..2.0/z−0.6..1.3 → x±2.4/z−0.9..1.7 | 見左 | 四節點 Z24-fuse-alpha/beta、jumper、breaker-main；斷路器櫃 yMax +0.08 容差內 |
| Z26 | 玻璃架 z 1.92→2.05；滴定架 z 1.55→1.72 | 見左 | 天平／滴定 Z26-reagent-a/b/c；hood、rack、beaker、flask 不動 |
| Z27 | 工具箱 z 1.15→1.35；備用鍋爐 z 1.25→1.45 | 見左 | 鍋爐閥門 Z27-lever-1/2/3；boiler、handwheel、gauge 不動 |

### 249.3 碰撞與動線
- 落地件碰撞半徑不超過物件實體；固體障礙物標記 `userData.isSolidObstacle`＋`colliderHalfSize=[hw,hd]`，2D AABB 由 `computeWorldFootprintBox` 算世界座標；玩家半徑 0.34／0.42 不變。
- 放寬後走廊（Z02／Z05 淨寬 2.5 m）與房間動線淨寬保留 ≥1.2 m；碎屑 rect 隨新 footprint 外擴，雜物均勻鋪到新 footprint，不再全擠舊半側。
- 牆面掛件經 mountOnWall 背面補償貼合新牆面（z=±d/2 或 x=±w/2）；門扇與門縫貼合複核，出牆厚度回到既有基線行為（0.05–0.06 m，約 0.13 m 以內）。

### 249.4 相機／出生點
- 七區 preset position／target 複核：六區在新殼體內；出生落點由 SceneEngine 用 preset position 經 `clampToWalkBounds`＋碰撞體推出，眼高 `STANDING_EYE_HEIGHT=1.7` 鎖定不變。
- **既有細節（資料層只讀，未改）**：Z02 connection 相機 target z=−1.35，新 d/2=1.25，越界 0.10 m；`src/data/*` 列為只讀，記入 250 待真機驗證項，不在本切片改資料層。

### 249.5 測試更新
- 既有 `zonePropPlacement.test.ts` PLACEMENT_PLAN 具名道具條目保留；Z02 bundle/junction×2/placard、Z22 spool、Z24 tray/grille、Z26 hood/rack/titration/balance/beaker/flask、Z27 boiler/handwheel/gauge 斷言與新座標相容。
- 新增 `src/three/r15WidenedZones.test.ts`，三則 node:test＋node:assert/strict：
  1. `R15 widened zones: grounded and hanging props stay inside the new shell Box3`：七區全部落地／掛件 Box3 迴圈；XZ 容差 0.05，落地件 min.y −0.02..0.04 m（非固體碎屑放寬 −0.10），掛件 max.y ≤ 層高 +0.2。
  2. `R15 widened zones: camera presets are inside the shell and keep targets in-room`：preset position 與 target 落在新殼體內。
  3. `R15 widened zones: registered solid colliders are finite and non-degenerate`：固體碰撞體有限、非退化。
- 排除規則：InstancedMesh、shell/door 子樹、visible=false 命中代理、高度 <0.02 m 平面貼圖／陰影；禁 `approximately`，容差 `Math.abs` 1e-6／1e-9。

## Section 250（第十五輪 R15-B1 自檢結果與待真機驗證項）

### 250.1 四項自檢（收尾數字）
- `npx tsc --noEmit`：**0 診斷**。
- `npx tsx --test "src/**/*.test.ts"`：**775 測試／775 pass／0 fail**（duration 約 12.26 s；含本輪新檔三則斷言）。
- `VITE_BASE=/7201map/ npx vite build`：成功 **1.30s**；root base `npx vite build`：成功 **1.05s**。
- 逐區 Box3 越界：**七區清零**（Z02 CLEAN；Z05／Z22／Z23／Z26 僅餘非固體傾斜碎屑 yMin −0.03..−0.09，在 −0.10 容差內；Z24／Z27 CLEAN；x/z/yMax 無越界）。

### 250.2 非七區複掃觀察（不在本輪擁有範圍，未改動）
- 全區迴歸複掃其餘專用區仍有預存貼邊／越界：Z01 +0.070、Z03 +0.090、Z10 +0.850、Z11 +1.140、Z21 +0.248、Z30 +0.105；屬樓梯／長廊／電梯井／廊道等既有特殊幾何，不在七區 builder 檔案內，移交後續切片複核，本輪未縮放、未移位掩蓋。

### 250.3 紀律覆核
- 生產 src 零 `as any`／`: any`／ts-ignore 系列；strict＋noUnusedLocals/Parameters 通過。
- 未 commit／push／deploy；未動 `.github`；`public/` 音訊 14＋孤兒 B/C 未增刪；node_modules symlink 未刪未重建、未 `npm install`；版本維持 vdb 0.49／0.49.0；未打包 ZIP，未刪歷史 zip；未引入外部 GLB／貼圖；探針 `/tmp/r15b1-probe/` 收尾已刪，src／根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。
- 37 區、四怪物、六道具、主路、謎題／線索／結局鏈、既有互動件（Z22 三閥、Z23 抽屜、Z24 四節點、Z26 天平／滴定、Z27 閥門）未刪未改互動行為。

### 250.4 待真機驗證項（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- Z02 connection 相機 target z=−1.35 越新殼 0.10 m（資料層只讀未改）：第一人稱視角是否貼牆／偏出目標，待真機或資料層切片調整。
- 放寬後走廊與房間動線在第一人稱行走 metrics 下的實際淨距；牆邊道具與新牆面之間的可見縫隙；wall sconce 關閉錐體後的光斑氛圍是否偏暗（lens＋PointLight 仍在）。
- 非七區預存貼邊件（250.2 清單）在 WebGL 燈光下的實際穿模與剪影；既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM、lifecycle 真實事件訊號接線。

## Section 251（第十五輪 R15-B2 觀察：固定集環境語彙與密度缺口）

### 251.1 起點 re-ground（復跑確認）
- `npx tsc --noEmit`：**0 診斷**。
- `npx tsx --test "src/**/*.test.ts"`：基線 **753 測試／753 pass／0 fail**。
- `VITE_BASE=/7201map/ npx vite build`：成功 **1.25s**；root base `npx vite build`：成功 **1.71s**。
- 三項不綠即停；起點全綠才進入切片。

### 251.2 固定集盤點（17 區，本輪擁有檔案）
- `zonesB2B3.ts`：Z09 監聽室、Z10 貨梯井、Z12 暗區凹室、Z13 CRT 監控間（Z07／Z08／Z11 不動）。
- `zonesB4B5.ts`：Z14 氣密閘、Z16 配藥間、Z17 步入冷庫、Z20 終局八角房、Z21 鏡廊（Z15／Z18／Z19 不動）。
- `zonesModelPack.ts`：Z30 值班室（既有工作檯區，只補環境層次）、Z31 信箱走廊、Z32 浴室。
- `zonesHorrorPack.ts`：Z35 磁帶庫、Z38 機房、Z40 標本處理室、Z43 觀察廊。
- 缺口掃描：多區牆面接線盒／層架／電纜束密度偏薄；Z12 黑局只能加牆面裂痕／地面痕跡類氛圍貼片，不加可辨家具；Z21 維持無限反射窄廊，不加打破鏡像的落地件；Z20 敘事主體（石台／薄墊／白衣／側桌／光錐）不可動；Z32 五件原生設施與 R14 垃圾桶保留。
- 共享 helper 現況：只複用 props.ts 既有匯出（接線盒、電纜束、告示牌、排水格柵、垃圾桶、掛鉤軌、橋架、格柵、層架、箱堆、油桶、電纜盤、推車、器皿、標本罐、試劑架、長凳、設備件、保溫管等），未重複造輪、未新增 public helper 匯出表面。
- 底圖尺寸一律不動（固定集＋Z28 不在本輪檔案內）；全部新增件只落在既有 bounds 內，geo 容差 0.05。

## Section 252（第十五輪 R15-B2 方案與實作：逐區接入清單、命名、定位、測試）

### 252.1 逐區接入件（共 43 件）
| 區 | 新增件名 | 類型 | 定位與氛圍定位 |
| --- | --- | --- | --- |
| Z09 | `z09_junction_box_01` | 牆掛件 | 西牆 y1.55 z1.45，操作台側牆接線盒 |
| Z09 | `z09_cable_bundle_02` | 牆掛件 | 西牆沿桌後沿第二組電纜束，縱向 1.6 m |
| Z09 | `z09_crate_stack_01` | 落地件 | 東南空角器材箱堆（兩箱，0.76×0.44 footprint） |
| Z09 | `z09_wall_shelf_01` | 牆掛件 | 東牆窄層架 y1.72 z1.55，耳機／器材剪影層次 |
| Z10 | `z10_cable_bundle_01` | 牆掛件 | 西井道壁上沿電纜束，縱向 3.0 m |
| Z10 | `z10_junction_box_01` | 牆掛件 | 東牆樓梯平臺接線盒 y1.5 z2.2 |
| Z10 | `z10_crate_stack_01` | 落地件 | 西南平臺空角箱堆，不擋梯廂動線 |
| Z12 | `z12_wall_crack_01` | 氛圍貼片 | 後牆裂痕，黑局牆面裂痕貼片 |
| Z12 | `z12_drip_streak_01` | 氛圍貼片 | 西牆低處流痕，地面痕跡氛圍 |
| Z13 | `z13_cable_bundle_01` | 牆掛件 | 北橋架下方電纜束，橫向 3.6 m |
| Z13 | `z13_junction_box_01` | 牆掛件 | 東牆接線盒 y1.6 z1.6 |
| Z13 | `z13_supply_cart_01` | 落地件 | 東北空角補給推車，轉向 90° |
| Z13 | `z13_wall_shelf_01` | 牆掛件 | 東牆窄層架 y1.95 z-1.5 |
| Z14 | `z14_junction_box_01` | 牆掛件 | 西牆雙門周邊接線盒 y1.15 z1.15 |
| Z14 | `z14_junction_box_02` | 牆掛件 | 東牆雙門周邊接線盒 y1.7 z-0.9 |
| Z14 | `z14_cable_bundle_01` | 牆掛件 | 門組上方短電纜束 1.6 m，不擋雙門動線 |
| Z16 | `z16_wall_shelf_01` | 牆掛件 | 西牆層架（圍裙與滑門之間），寬 1.0 m |
| Z16 | `z16_waste_bin_01` | 落地件 | 西南空角雜物桶，避開水槽與層架 |
| Z16 | `z16_cable_bundle_01` | 牆掛件 | 東檯上方高架電纜束，縱向 2.6 m |
| Z17 | `z17_crate_stack_01` | 落地件 | 東北空角箱堆，避開梯廂吊鏈包絡 |
| Z17 | `z17_cable_bundle_01` | 牆掛件 | 梯廂後沿高架電纜束 2.4 m |
| Z17 | `z17_junction_box_01` | 牆掛件 | 西牆接線盒 y1.6 z2.4 |
| Z17 | `z17_insulated_pipe_01` | 牆掛件 | 東牆上沿保溫冷凝管 3.0 m（無閥輪） |
| Z20 | `z20_paper_stack_01` | 落地件 | 西南牆腳散紙堆，牆腳氛圍，非主視件 |
| Z20 | `z20_wall_crack_01` | 氛圍貼片 | 南面雕刻牆低處裂痕 |
| Z21 | `z21_cable_bundle_01` | 牆掛件 | 中軸高架電纜束 6.0 m；無落地件，不打破鏡像 |
| Z30 | `z30_wall_shelf_01` | 牆掛件 | 西牆值班室層架（名冊板與檯面之間），寬 0.8 m |
| Z30 | `z30_wall_placard_01` | 牆掛件 | 東牆小告示牌（鑰匙櫃與警棍架之間） |
| Z31 | `z31_wall_shelf_01` | 牆掛件 | 北牆東側空白段層架，寬 1.0 m |
| Z31 | `z31_junction_box_01` | 牆掛件 | 南牆掛鉤軌旁接線盒 y1.7 x5.2 |
| Z32 | `z32_floor_drain_grille_01` | 落地貼地件 | 淋浴圍欄外排水格柵 0.3 m |
| Z32 | `z32_wall_shelf_01` | 牆掛件 | 北牆西側小層架，寬 0.7 m；無實驗家具 |
| Z35 | `z35_crate_stack_01` | 落地件 | 中西地面空隙低箱堆（兩箱） |
| Z35 | `z35_junction_box_01` | 牆掛件 | 西牆接線盒 y1.7 z0.6 |
| Z35 | `z35_cable_bundle_01` | 牆掛件 | 維修檯上方高架電纜束 2.2 m |
| Z38 | `z38_cable_bundle_01` | 牆掛件 | 西牆上沿縱向電纜束 2.6 m |
| Z38 | `z38_junction_box_01` | 牆掛件 | 西牆接線盒 y1.5 z1.6 |
| Z38 | `z38_waste_bin_01` | 落地件 | 西北空角雜物桶，避開監視牆與 VTR 架 |
| Z40 | `z40_specimen_jar_trolley_01` | 檯面件 | 推車臺面上補一封口標本罐（y=0.845） |
| Z40 | `z40_wall_shelf_01` | 牆掛件 | 南牆圍裙旁層架，寬 1.0 m |
| Z40 | `z40_junction_box_01` | 牆掛件 | 東牆標本櫃上方接線盒 y1.8 z1.6 |
| Z43 | `z43_junction_box_01` | 牆掛件 | 東牆扶手北段接線盒 y1.7 z-2.4 |
| Z43 | `z43_wall_placard_01` | 牆掛件 | 東牆小告示牌（記錄板與簾幕之間） |
| Z43 | `z43_cable_bundle_01` | 牆掛件 | 廊側高架電纜束 4.0 m；窄廊動線無落地件 |

### 252.2 命名與標記規約
- 每件命名 `zNN_<thing>_NN`；落地件 `y=0`，碰撞標記沿用 helper 既有估值（箱堆 `[0.5, 0.4]`、垃圾桶 `[0.17, 0.17]`、推車 `[0.44, 0.28]`、排水格柵 `[size/2, size/2]`），未自擴碰撞半徑。
- 牆掛件標 `userData.mountOrigin`：貼牆面 `wall-face`，牆面縱向管線／橋架 `wall-run`；裂痕、流痕、保溫管三件由 builder 補上同類標記。
- 標本罐（推車頂）與散紙堆為非碰撞小件，與既有 Z17 標本罐、其他區紙堆處理一致。
- Box3 全部在 geo bounds 內（容差 0.05）；眼高 1.7 m、門 0.95×2.1 m 鎖定不變。

### 252.3 保留未動的互動件／主視件
- **Z09**：磁帶機 8 捲磁帶、示波鏡、三麥架、觀察窗、磁帶旋轉動畫；**Z10**：梯廂本體、導軌、繩索、格柵門、滅火器、工具箱、電纜盤。
- **Z12**：斷路盒、滅火器、工具箱、樂譜帶；**Z13**：4×3 CRT 電視牆、操作檯、三座椅、靜光迴圈、門鏡。
- **Z14**：雙扇氣密門、環形噴嘴、防護服、滅火器、壓力錶、手輪、地面薄霧；**Z16**：通風櫃、東檯儀器、玻璃器皿架、試劑排、白板與水槽、滑門圍裙。
- **Z17**：梯廂與吊鏈、四油桶、既有箱堆、冷臺、三標本罐、冰錐、冷霧、藍光 LED 條；**Z20**：石台、薄墊、白衣、側桌、燭光、光錐、牆基舊衣與玻璃罐。
- **Z21**：鏡框牆、剪影、雕塑、選擇門、檯燈、掉落耳塞彩蛋；**Z30**：工具工作檯、監視牆、錄音機、手電筒、鑰匙圈、鑰匙櫃、警棍架。
- **Z31**：南北信箱排、兩塊公告板、長凳、傘桶、西入口門、既有告示牌與掛鉤軌；**Z32**：三淋浴隔間、三龍頭、三簾幕、三洗手盆、長鏡、排水槽、拖把、水桶、R14 垃圾桶。
- **Z35**：南北層架列、維修檯、躲藏櫃、琥珀工作檯燈、既有器皿與試劑；**Z38**：北監視牆、南 VTR 架、值班床、既有橋架與防爆燈。
- **Z40**：東牆標本櫃與三罐、中央處理檯、推車、玻璃器皿架、水槽、圍裙；**Z43**：西側單向玻璃、東牆扶手、觀察椅、記錄板、南段簾幕、既有通風格柵。
- 既有 pickables、`animate` 回呼、光源顏色／強度、怪物落點全部保留；未刪任何既有互動件。

### 252.4 測試更新
- 新檔 `src/three/r15FixedZones.test.ts`：17 個測試區塊（16 區逐件斷言＋Z32 原生設施保留斷言）。
- 逐件斷言：名稱存在、Box3 三軸有限、收入 geo bounds（容差 0.05）、落地件地板帶（`min.y ∈ (-0.02, 0.04)`，不下沉不浮空）、檯面件 `min.y > 0.05`、掛件具 `mountOrigin`。
- Z32 保留斷言覆蓋：`shower_partition_01/02/03`、`shower_head_01/02/03`、`shower_curtain_01/02/03`、`washbasin_01/02/03`、`long_mirror_01`、`drain_channel_01`、`mop_01`、`bucket_01`。
- 採 `node:test`＋`node:assert/strict`；無 `approximately`；容差以 `Math.abs` 1e-6／1e-9 等級；未改寫 `zonePropPlacement.test.ts`（歸 B1）。

## Section 253（第十五輪 R15-B2 自檢結果與待真機驗證項）

### 253.1 四項自檢（收尾數字）
- `npx tsc --noEmit`：**0 診斷**。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**772 測試／772 pass／0 fail**（本輪新增 17 個測試區塊；暫移本輪測試檔後既有套件 755 全綠，無回歸）。
- `VITE_BASE=/7201map/ npx vite build`：成功，**2.71s**。
- root base `npx vite build`：成功，**1.23s**。
- 過程觀察：全量套件首跑出現一次 `doorIntegrity` doubleChoice「X extent 1.494 exceeds doorway baseline」斷言；單獨跑 `doorIntegrity.test.ts`、暫移本輪測試檔跑全量、再重跑全量均恢復全綠。本輪未觸 `props.ts` 門組工廠與門組測試，判定為並行排序偶發 flake，列入待觀察項，不在本輪修 props（props.ts 屬只讀範圍）。

### 253.2 紀律覆核
- 生產 src 零 `as any`／`: any`／ts-ignore 系列；未引入外部 GLB／貼圖／圖片。
- 探針目錄 `/tmp/r15b2-probe/` 收尾刪除；src／public／根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留。
- 版本維持 **vdb 0.49／0.49.0**，未 bump；未 commit／push／deploy；未動 `.github`；`node_modules` symlink 未刪未重建、未 `npm install`。
- `public/` 19 檔（bgm 14＋孤兒 B/C＋tape×2＋models README＋aistudio×2）未增刪；未打包 ZIP，未刪歷史 zip。
- 37 區、四怪物、六道具、主路、結局鏈與既有互動件不可刪項保留；`src/data/*`、`props.ts`、`zonePropPlacement.test.ts`、其餘 builders、`src/components/*`、`public/` 全程唯讀。

### 253.3 待真機驗證項（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 新補層架、接線盒、電纜束在牆面的貼合縫隙、遮擋排序與燈光剪影；高架保溫管與橋架在走廊動線上方的淨空與投影。
- Z12 裂痕／流痕貼片在黑局低亮度下的可見度與透明度疊層；Z20 牆腳紙堆與主視件的視覺比重；Z21 中軸高架電纜在鏡面反射中的連貫性，不引入落地反射干擾。
- 落地箱堆／垃圾桶／推車在第一人稱碰撞半徑下的淨距與穿模；Z40 推車頂標本罐在推車若有動畫時的相對定位與穩定度。
- 全量套件偶發門組 extent 斷言：後續多跑幾輪確認是否為排序／共享狀態 flake；若再現需回到門組工廠定位（非本輪範圍）。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM、lifecycle 真實事件訊號接線、Z07／Z08 檔案櫃開啟模型休眠 mesh 真機驗證。

## Section 254（第十五輪 R15-B3 觀察：共享殼體／門窗結構＋怪物剪影複讀現況）

### 254.1 起點 re-ground（復跑確認）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：**753 測試／753 pass／0 fail**（基線照 Section 247 鎖定）。
- `VITE_BASE=/7201map/ npx vite build`：成功 1.31s；root base `npx vite build`：成功 1.02s。
- 三項不綠即停；本輪起點全綠。

### 254.2 共享殼體現況（`props.ts · buildRoomShell`）
- 既有牆／地／頂均為 `PlaneGeometry`：地面 `rotation.x = -π/2`、頂部 `rotation.x = π/2`，四面牆帶 `wallSide/wallSpan/wallHeight/wallCoord` 中繼資料；`builderShellR12.test.ts` 與 `zonePropPlacement.test.ts` 的地面寬深／頂部高度判定只認 `PlaneGeometry`＋旋轉角，`portalConnector.ts` 門洞 carving 與 `doorIntegrity.test.ts` 牆面判定依賴 `isRoomShell`／`wallSide` 標記。
- 牆腳與牆角為光板：僅有 floor-wall／ceiling-wall 邊緣 AO 條（透明 `MeshBasicMaterial`），無踢腳條、無角柱條；Section 244.2 列為待補低模結構件。
- 材料傳入鍵：`northMat/southMat/eastMat/westMat/floorMat/ceilingMat`，全為既有材料卡，無臨時色。

### 254.3 門組件現況（`props.ts · createDoorAssembly`）
- 門洞基準 0.95×2.1 m；框體 posts／header／threshold、三鉸鏈節 barrel、單／雙扇把手、滑軌吊掛件、氣密艙舷窗／手輪、保險櫃轉盤、焊裝橫撐既有；八種 style（olive/steel/blast/airlock/sliding/wooden/welded/doubleChoice）動作分 hinge／slide／doubleHinge。
- 缺口：框內緣無密封邊條；鉸鏈只有 barrel 節、無框側錨接板；門扇為單板＋上下鑲板，無周邊邊框層次。
- 既有斷言：`doorIntegrity.test.ts` 葉片 Box3 X ≤ width+0.08、Y ≤ height+0.12、Z ≤ 0.24；門組件貼牆座標、朝向點積、門洞中心不被實牆擋住、無重疊門組。

### 254.4 怪物剪影現況（`creatureShape.ts`／`creatures.ts`）
- 四怪物 bounds 現況（探針實測 rest Box3 × 守視窗）：

| 種類 | 實測 W×H×D (m) | bounds W×H×D | 餘量 W/H/D |
| --- | --- | --- | --- |
| muwen 耳穆聞 | 0.550×1.879×0.500 | 0.42–0.70 / 1.55–2.00 / 0.38–0.62 | 0.150 / 0.121 / 0.120 |
| gongzhan 眼龔瞻 | 0.647×1.800×0.500 | 0.55–0.90 / 1.45–1.90 / 0.38–0.62 | 0.253 / 0.100 / 0.120 |
| qixun 鼻祁薰 | 1.170×1.524×1.334 | 0.95–1.35 / 1.30–1.75 / 1.05–1.55 | 0.180 / 0.226 / 0.216 |
| luoyu 口駱飫 | 0.750×1.529×0.624 | 0.60–0.95 / 1.35–1.75 / 0.50–0.80 | 0.200 / 0.221 / 0.176 |

- 高度全在 1.3–2.05 m 守視窗內；`clampHeadRadius` 行為未動；觸發（tick／idle）與 dispose 生命週期既有測試覆蓋。
- 同構重複掃描：門扇上下鑲板在單扇與雙扇半葉兩條路徑各寫一份（比例參數微差）；其餘方塊（床柱／櫃腳／檔邊）已由既有 `addPanelBox`／`addSquareLeg`／`addCornerPosts`／`addShelfLip`／`addPlinthRails` 複用，無第三處以上同構重複，不為抽而抽。

## Section 255（第十五輪 R15-B3 方案與實作：結構件清單、怪物複讀結論、測試更新）

### 255.1 殼體結構層次（`buildRoomShell`，既有牆／地／頂 Plane 與 userData 標記不變）
- **踢腳條（4 條）**：沿四牆牆腳內縮，高 0.12 m、厚 0.024 m、離牆面 0.003 m 防 z-fight；北／南條用 `northMat/southMat`，東／西條用 `eastMat/westMat`（東西條深度內縮避開轉角）。
- **牆角立柱條（4 根）**：8 分段低模圓柱（R=0.026 m，貼 6–12 邊面數平衡），落地至層高，位於四角內縮 0.028 m；材料走 `floorMat`。
- 結構件標記 `userData.isShellTrim = 'skirting' | 'cornerPost'`；**不掛 `isRoomShell`、不掛 `wallSide`**，幾何為 Box／Cylinder（非 PlaneGeometry），因此 `builderShellR12`／`zonePropPlacement` 的地面寬深與頂部高度判定、`portalConnector` 門洞 carving、`doorIntegrity` 牆面掃描均不會誤判。
- 未新增畫布貼圖、未引入外部 GLB／貼圖／圖片；全域環境光 0x1a1a22／0.35、主光 0xff3b30、輔光 0x3a6b5f 未動。

### 255.2 門組件精進（`createDoorAssembly`，門洞 0.95×2.1 基準與 style／開合／pickable 不變）
- **框體密封邊（3 件）**：左右門縱向密封條＋門楣下緣密封條，厚 0.016 m，深 `frameDepth-0.03`，材料 `darkMetal`；位於框柱內緣、移動葉片包絡之外。標記 `userData.isDoorSeal`。
- **鉸鏈錨接點**：既有三節 barrel 保留；每節 barrel 背後補一塊框側錨接板（0.02×0.088×0.012 m，`rustedMetal`），貼門框背面。標記 `userData.isHingeAnchor`。滑動門無鉸鏈錨板；雙扇左右各 3 塊。
- **門扇邊框層次**：抽出模組內 helper `addLeafBorder(parent, w, centerX, leafH, leafThick, frameMat)`，在葉片周邊補兩直梃＋兩橫檔（梃寬 ≤0.03、檔高 ≤0.03，厚 `leafThick+0.014`），三條葉片路徑（單扇鉸鏈／雙扇半葉／滑動葉片）統一接入；雙扇半葉按葉片中心 `cx` 對稱放置，不向外越界。
- **鑲板去重**：抽出 `addLeafInsetPanels(parent, w, centerX, leafH, leafThick, frameMat, upperFrac)`，單扇（上鑲板 frac 0.68）與雙扇半葉（0.66）共用同一比例邏輯，消除兩路徑同構方塊。
- 探針實測門組 Box3（0.95×2.1 基準）：一般 X 1.100／Y 2.175／Z ≤0.188；滑動門 X 1.340（既有吊軌外伸 0.12 m 兩側，非本輪新增）／Z 0.215；`minY ≥ 0`。

### 255.3 怪物剪影複讀結論（bounds 內補結構剪影，不越界、不改觸發與 dispose）
- 複讀比例：四種 rest 剪影全部落在 `CREATURE_SHAPE_BOUNDS` 守視窗內，高度 1.3–2.05 m；`clampHeadRadius` 簽名與行為不變。
- bounds 內補的結構剪影（材料全走既有 torso／limb／head 鍵，無新訂製材料）：
  - **muwen**：背脊 3 枚小脊錐（`CreatureSpine`），沿佝僂背脊後緣內收。
  - **gongzhan**：頭下頸部一圈薄領環（`CreatureCollar`，8 分段圓柱）。
  - **qixun**：前肢肘節球結（`CreatureElbow`），伏掌前肢中段。
  - **luoyu**：軀幹與頭之間粗頸領環（`CreatureCollar`，8 分段圓柱）。
- 補件後實測包絡與 254.4 表一致（未外擴）；dispose 迴圈既有的 traverse 幾何／訂製材料釋放自動覆蓋新件；共享庫材料不被 dispose。

### 255.4 重複方塊收斂與面數平衡
- 抽出兩個模組內 helper（props.ts，未對外擴增新 public 鍵以外的匯出表面）：`addLeafBorder`、`addLeafInsetPanels`；既有五個 helper 不動。
- 結構件低模分段：角柱 8 邊圓柱；鉸鏈 barrel／錨板、領環沿用既有 6–8 分段；未新增高分段圓柱。
- 掃描其餘 props 方塊：床柱、櫃腳、擋邊、底座軌均已複用既有 helper；無第三處同構重複，未強抽。

### 255.5 測試更新（node:test＋node:assert/strict；禁 approximately；容差 1e-6／1e-9）
- `labPrimitives.test.ts`：新增「R15 room shell keeps floor/ceiling plane truth and adds non-plane trim pieces」斷言——地面寬深、頂部高度與輸入 1e-6 內吻合；8 件 trim（4 踢腳＋4 角柱）皆非 `PlaneGeometry`、旋轉角不匹配地面／頂部、Box3 有限、落地 `min.y ≥ -1e-6`、收入房間 bounds。
- `doorIntegrity.test.ts`：新增「R15 door assembly carries frame seals, hinge anchors and leaf border layers inside the doorway baseline」——八 style 各有 3 密封邊；鉸鏈錨板數 滑動 0／雙扇 6／其餘 3；葉片邊框 ≥4 件；組 Box3 有限、`min.y ≥ -1e-6`，X ≤ width+0.40（留既有滑軌外伸）、Y ≤ height+0.15、Z ≤ 0.24。
- `creatures.test.ts`：`SIGNATURE_PARTS` 補新件名（muwen `CreatureSpine`；gongzhan `CreatureCollar`；qixun `CreatureElbow`；luoyu `CreatureSpine`＋`CreatureCollar`）；既有 bounds／1.3–2.05 m／dispose／reduced-motion 斷言不變。
- 未改動 `creatureShape.test.ts`（bounds 表與 clamp 行為維持）；其他測試唯讀。

## Section 256（第十五輪 R15-B3 自檢結果與待真機驗證項）

### 256.1 四項自檢（收尾數字）
- `npx tsc --noEmit`：**0 診斷**。
- 全量 `npx tsx --test "src/**/*.test.ts"`：**772 測試／772 pass／0 fail**（含並行 B1/B2 切片新增測試；本輪擁有測試檔 `labPrimitives`／`creatureShape`／`creatures`／`doorIntegrity` 共 31 項全綠）。
- `VITE_BASE=/7201map/ npx vite build`：成功，**1.30s**。
- root base `npx vite build`：成功，**1.47s**。
- 紀律覆核：生產 src 零 `as any`／`: any`／ts-ignore 系列；`public/` 19 檔（bgm 14＋孤兒 B/C＋tape×2＋models README＋aistudio×2）未增刪；`node_modules` 未動；無 commit／push／deploy；未動 `.github`；src／public／根目錄無 `*probe*`／`*tmp*`／`.orig`／`.bak` 殘留（探針目錄 `/tmp/r15b3-probe/` 收尾刪除）；版本維持 vdb 0.49／0.49.0；未打包 ZIP，未刪歷史 zip。

### 256.2 待真機驗證項（代碼層合理實作，未宣稱 GPU／VRAM／幀數）
- 踢腳條與角柱在 WebGL 燈光下的貼合縫隙、遮擋排序與法線回退；角柱 8 邊低模在近距離的剪影銜接；牆腳 AO 條與踢腳條的層次關係。
- 門框密封邊貼合門縫、鉸鏈錨板在框背的可見度；門扇邊框梃檔在開合動態下的葉片包絡與穿模；滑動門吊軌與葉片邊框的前後層次。
- 怪物新補脊錐／領環／肘節在燈光下的剪影層次；呼吸起伏與頭部搖擺時新件不離散、不穿模；bounds 餘量最小的 gongzhan（H 餘量 0.100）在動態縮放下不越界。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、材料貼圖 2D 像素與 UV 重映射、SceneEngine 渲染迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 播放與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時間幀數／VRAM、lifecycle 真實事件訊號接線、Z07／Z08 檔案櫃開啟模型休眠 mesh 真機驗證。

## Section 257（第十五輪）整合回歸與快照交付

### 257.1 尺度翻修：七區前後尺寸（F0 底圖，m）
| 區 | 舊 W×D×H | 新 W×D×H | 說明 |
| --- | --- | --- | --- |
| Z02 | 18.0×2.3×2.7 | 18.0×2.5×2.7 | 宿舍走廊淨寬 +0.2 |
| Z05 | 22.0×2.0×3.0 | 22.0×2.5×3.0 | 倉儲走廊淨寬 +0.5 |
| Z22 | 7.0×5.0×3.0 | 7.4×5.4×3.0 | 鍋爐配管室 |
| Z23 | 5.0×4.0×2.9 | 5.8×4.6×2.9 | 卷宗庫謎題室 |
| Z24 | 5.0×3.5×2.9 | 5.8×4.2×2.9 | 配電過濾間 |
| Z26 | 5.0×4.4×2.9 | 5.8×5.0×2.9 | 秤量調劑台 |
| Z27 | 6.0×4.0×3.4 | 6.0×4.6×3.4 | 機械鍋爐間 |

- A/B/C 派生尺寸按既有公式重算並寫入 `exactDims`（走廊橫向 1.12／1.24／1.4，房間 ×√2／×2／×4，層高 +0.3／+0.6／+1.0）；`laboratoryData.ts` dimensions 字串同步。
- 固定集（Z01/Z06/Z08/Z09/Z10/Z12/Z13/Z14/Z16/Z17/Z20/Z21/Z30/Z31/Z32/Z35/Z38/Z40/Z43）與刻意 crawl-in 的 Z28 底圖保留；局促理由見 Section 244.1。
- 整合階段補修：Z02 connection 鏡頭 target z −1.35 → −1.15（新 d/2=1.25 內）；其餘六區九支相機 position/target 複核均在新 bounds 內，眼高 1.7m 未變。

### 257.2 模型精進與新增清單
**共享層（props.ts）**
- 家具結構精進：床架（側欄＋床板支撐條＋床頭橫樑直欄）、床頭櫃（底座框軌＋懸頂蓋板＋前臉邊梃）、躲藏櫃（底板＋衣桿掛鉤＋鉸鏈節＋拉把）、不鏽鋼長凳（下層板擋邊＋側撐）、牆面層架（前擋邊＋掛扣條＋後擋杆）、供應推車（托盤擋邊＋cross-brace＋輪叉座）、電纜盤（法蘭肋＋輻條＋轂蓋）。
- 新抽出複用 helper：`addShelfLip`（層板／托盤擋邊）、`addPlinthRails`（底座內縮框軌）、`addLeafBorder`（門扇梃檔）、`addLeafInsetPanels`（門扇上下鑲板共用）。
- 殼體結構：四牆踢腳條（高 0.12m）＋四角立柱條（8 段低模圓柱），標 `isShellTrim`，不掛 `isRoomShell`，不被誤判為地面／頂部 Plane。
- 門組件：左右門縱條＋門楣密封邊（`isDoorSeal`）、鉸鏈錨接板（`isHingeAnchor`）、門扇邊框梃檔（`isLeafBorder`）；門洞 0.95×2.1m 與開合行為不變。
- 怪物剪影（creatures.ts，bounds 內補件）：muwen 背脊三脊錐、gongzhan 頸領環、qixun 前肢肘節、luoyu 頸領環；包絡未外擴，高度 1.3–2.05m 鎖定，`clampHeadRadius`／tick／dispose 不變。

**場景接入（43 件，固定集 16 區，命名 `zNN_<thing>_NN`）**
- Z09 接線盒／電纜束／箱堆／層架；Z10 電纜束／接線盒／箱堆；Z12 裂痕／流痕（僅氛圍）；Z13 電纜束／接線盒／推車／層架。
- Z14 接線盒×2／電纜束；Z16 層架／垃圾桶／電纜束；Z17 箱堆／電纜束／接線盒／保溫管；Z20 散紙堆／裂痕（牆腳氛圍，主視件未動）；Z21 中軸高架電纜束（無落地件，不打破鏡像）。
- Z30 層架／告示牌；Z31 層架／接線盒；Z32 排水格柵／小層架（五件原生浴室設施保留）。
- Z35 箱堆／接線盒／電纜束；Z38 電纜束／接線盒／垃圾桶；Z40 推車標本罐／層架／接線盒；Z43 接線盒／告示牌／電纜束。
- 七個放寬區重排：牆邊旋轉陳設 Box3 收入新殼；壁裝籠罩燈關閉 2.2m 體積錐（燈罩／燈珠／護網／點光保留）；陳設與碎屑隨新 footprint 均勻鋪開；通道淨寬 ≥1.2m；互動件、pickables、animate 回呼、光源顏色強度全保留。

### 257.3 測試與 build（Organizer 獨立重跑）
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：**775 測試／775 pass／0 fail**（起點 749 → S +4 → B3 +19 → B2 +17 → B1 +3，並行合併後 775；二次連跑穩定全綠）。
- `VITE_BASE=/7201map/ npx vite build`：1.29s；root base `npx vite build`：1.02s，均成功。
- 新增測試：`r15FixedZones.test.ts`（16 區逐件 bounds／mountOrigin／地板帶＋Z32 原生設施保留）、`r15WidenedZones.test.ts`（七區 Box3 迴圈／相機在室內／碰撞體有限非退化）；資料層 geo/exactDims 與 dimensions 字串對錶斷言。
- 紀律：src 零 `as any`／`: any`／ts-ignore（僅 qualityConfig 註解散文 any 誤報）；public 19 檔（bgm 14＋孤兒 B/C＋tape×2＋models README＋aistudio×2）未增刪；node_modules symlink 保留；無 commit／push／deploy；未動 `.github`；無 probe/tmp/.orig/.bak 殘留。
- 版本三檔同步：`vdb 0.50`／`0.50.0`。

### 257.4 待真機驗證項與觀察記錄
- 殼體踢腳／角柱、門密封邊／錨板／梃檔、怪物脊錐／領環／肘節在 WebGL 燈光下的剪影層次、遮擋排序與法線回退；近距 8 邊角柱可讀性。
- 放寬後走廊／房間第一人稱行走淨距、牆縫可見度；新補落地件碰撞估值（箱堆／桶／推車）淨距與穿模；Z40 推車頂標本罐隨動畫穩定度。
- 壁裝燈關閉體積錐後光斑是否偏暗；Z12 裂痕流痕在黑局亮度下可見度；Z21 高架電纜不打破鏡像反射。
- 觀察項：並行期間 `doorIntegrity` 曾出現一次 doubleChoice X extent 斷言，隔離與重跑均恢復全綠，列為偶發 flake 觀察；若再現需回門組定位。
- 非七區預存貼邊（本輪未擁有、未改）：Z01 +0.070、Z03 +0.090、Z10 +0.850、Z11 +1.140、Z21 +0.248、Z30 +0.105，留後續切片複核。
- 既有 headless 待辦延續：TSX 內聯渲染與 DOM 焦點、貼圖 2D 像素與 UV 重映射、SceneEngine 迴圈與實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 與雜音合成、PMREM 環境貼圖、軟體 GL 偵測、長時幀數／VRAM、lifecycle 真實事件訊號、Z07／Z08 檔案櫃開啟模型休眠 mesh 真機驗證。

## Section 258（第十六輪）渲染品質＋介面 UI 全面翻修：起點回歸與全盤審計

### 258.1 起點回歸（Organizer 獨立重跑）
- 版本三檔：`vdb 0.50`／`0.50.0`（version.ts、package.json、metadata.json 一致，version.test 鎖定）。
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：**775 測試／775 pass／0 fail**。
- 雙 base build：`VITE_BASE=/7201map/` 1.27s、root 1.02s，均成功。
- src 零 `as any`／`: any`／ts-ignore；public 19 檔（BGM 14＋孤兒 B/C＋tape×2＋README＋aistudio×2）未動；node_modules 為 symlink。

### 258.2 渲染管線審計表（three 側，現況 → 觀察 → 待落地方向）

| 項目 | 現況（檔案／值） | 觀察 | R16 方向（全部走 qualityConfig 守門） |
| --- | --- | --- | --- |
| 色彩空間／色調映射 | SceneEngine.ts L458–460：`outputColorSpace = SRGBColorSpace`、`ACESFilmicToneMapping`、`toneMappingExposure = qp.exposure` | 基礎保留；exposure 標準 0.78／高 0.82／極限 0.86，低檔偏暗時對比未分層 | 複核三檔曝光與補光平衡；任何新曝光／補光值必須進 QUALITY_PROFILES，軟體 GL 走 SAFE_FALLBACK_EXPOSURE |
| 像素比 | L461 `setPixelRatio(degradation.pixelRatio)`；resolveRendererDegradation 軟體 GL 鎖 1 | 守門已存在 | 保留；確認高 DPR 手機不越過 pixelRatioCap |
| 陰影 | L464 PCFShadowMap；L1961–1972 點光／平行光 shadow mapSize 取自 qp，bias −0.0006、normalBias 0.022、radius 2.5；allowShadows = 非軟體 GL 且 qp.enableShadows | 陰影 casters 數有 maxShadowLights 節流；PCF 全檔固定，高／極限可考慮更柔軟陰影路徑；低檔陰影層次需確認不採 acne 也不過糊 | 按檔位區分陰影類型／半徑；標準及以下縮減投射光數；軟體 GL 全關陰影路徑不得崩 |
| 環境光／半球光 | L484 ambient `0x14161c` ×0.16；L488 hemi `0x46576b`／`0x161210` ×0.08；區域 ambient 經 resolveLoopAtmosphereScalars 降到 floor 0.06 | 基線補光偏低，低模場景易顯平淡；敘事鎖值（環境光 0x1a1a22/0.35、主光 0xff3b30、輔光 0x3a6b5f）在 builder 層，不可覆蓋破壞 | 審計各區 ambient／主輔光強度分層；不足處在 profile 或 zoneLighting 純解析層調整，保留五週目／鏡廊敘事光 |
| 霧氣 | SceneEngine L2972–2986 FogExp2（fogColor＋loop 冷／金黃漂移）；zoneLighting LOOP_FOG_PER_LEVEL 0.0085、floor 0.06 | 霧色與區域 rake 色需對齊；低檔霧密度未隨檔位降級 | 霧密度／能見度按檔位微調；背景色與 fogColor 同源；軟體 GL 霧保留（純色計算不費 GL） |
| 背景色 | L477／L2355／L2402 `0x0b0c0e`；區域 build 覆寫 backgroundColor | 基線偏黑，與霧色交界需連續 | 背景與區域 fog／rake 色同源解析；純函式可測 |
| 材料分層 | materials.ts 126 組 roughness／metalness；PBR normal／roughness／ao map；emissive 集中在 CRT／伺服器燈 | 金屬／玻璃／潮濕金屬／霜冰／水泥／木材／織物／紙張各類層次需逐類複核；玻璃 transparent／side／depthWrite 排序待真機 | 統一各類粗糙度／金屬感／透明度區間；不新增外部貼圖／模型；純程序化既有鍵 |
| 氛圍粒子 | props.ts createFloatingDust（Points，靜態位置；mote 0.065／mist 1.85）；detailDressing tier 計數 16／28／40；scaleExpander 多處 mist／steam | 粒子無漂移動畫；軟體 GL 路徑未顯式關閉 Points；低檔粒子密度可再降 | 塵埃／薄霧密度按檔位與軟體 GL 守門；可見度／尺寸純解析；動畫如有亦需 reduced-motion 與軟體 GL 回退 |
| 降級路徑 | qualityConfig：isSoftwareGlRendererName、resolveRendererDegradation、shouldAttemptComposer、resolveRenderPath、planContextRestore、resolveComposerFailureFallback | 純函式守門齊全；渲染迴圈 composer 失敗回 direct | 保留；新開關（陰影類型／粒子／補光）全部補純解析與 headless 斷言 |
| 額外光數 | QUALITY_PROFILES.maxExtraLights 1／2／3 | 確認 builder 實際按此截流 | 複核 maxExtraLights 落地；低檔不多掛點光 |

### 258.3 UI 審計表（React＋CSS，現況 → 觀察 → 待落地方向）

| 項目 | 現況 | 觀察 | R16 方向 |
| --- | --- | --- | --- |
| 字體 | index.html 引入 Google Fonts CDN（JetBrains Mono／Noto Sans TC／Noto Serif TC／Plus Jakarta Sans）；CSS 棧首段即外部字體 | 違反「不引外部字體／資產」；離線與 CDN 阻斷時回落系統字體 | 移除 `<link>` 與 preconnect；CSS 改系統 sans／mono／serif 棧（-apple-system／BlinkMacSystemFont／Segoe UI／system-ui；ui-monospace／Menlo；Georgia／Songti TC） |
| 設計 token | index.css 415 行，色票／字級／間距／邊框／圓角分散硬編碼，無 `:root` 變數 | 層級與主題色不集中，改版靠逐類改 | 先建 token 層：背景／面板／線框／文字／次要文字／暗紅點綴／墨綠點綴／間距階梯／圓角／字級／聚焦態；既有類別改引用 token，類名與動畫保留 |
| 全域面板 | `.studio-panel`／`.studio-dock-surface`／`.settings-row` 等已有暗底＋細線框＋陰影 | 面板對比、邊框透明度需按 token 統一；focus-visible 僅 outline 主色 | 統一面板霧面低透明、細線框、標題／標籤層級；聚焦態可見且不犧牲觸控 |
| MainMenu | 149 行；menu-chip／menu-secondary-btn／menu-kbd；title flicker／haze／CTA pulse | 字級 10–12px；次要按鈕層級與間距複核； reduced-motion 已覆蓋 | 排版／間距／對齊走 token；按鈕命中高度 ≥44px 級；氛圍動畫保留但可關 |
| LoadingScreen | 73 行；indeterminate 滑條 | 文案層級／進度條樣式複核 | 進度條／文案對齊 token |
| FirstPersonHud | 592 行；準星／標籤／狀態 | HUD 與場景疊加層對比、標籤距邊緣安全區、狀態色 | 準星／標籤／狀態排版與霧面襯底統一；不遮互動命中 |
| InspectCard | 100 行 | 標題／正文／指標層級 | 卡片邊框／間距／文字層級走 token |
| MaterialDrawer | 309 行；roughness／metalness 條 `toFixed(2)`＋`Math.round(*100)%` 內聯 | 百分比／文案格式化可抽純函式 | 抽 `formatMaterialStat` 類純函式＋headless 測試；條形長度守門 0–100 |
| PuzzleHudDrawer | 510 行；蓄壓／僵直秒數 `toFixed(1)` 內聯句 | 狀態句格式化可抽純函式 | 抽純函式＋測試；排版統一 |
| SaveProgressDrawer | 277 行；存檔列／進度 | 列表溢出／長文案擠壓複核 | 滾動／溢出處理；列層級統一 |
| SettingsDrawer | 266 行；滑桿／toggle 本機鉗制（政策閘項不動） | 控制項間距／狀態色 | 走 token；鉗制邏輯保留 |
| PromptAuditModal | 526 行；L97 霧密度 `fogDensity + (loopLevel-1)*0.0075` 硬編碼 | **與 zoneLighting LOOP_FOG_PER_LEVEL 0.0085 不一致**；霧密度／尺寸文案可抽純函式 | 匯入共用常數（或從純 helper 引用），抽 formatter＋測試；修正常數漂移 |
| ZoneMinimapOverlay | 252 行 | 縮圖疊加層對比／標籤 | 走 token；不擋主視 |
| ControlDock／joystick | 782 行；分組區域列表／質量／尺度／週目／連接線；joystickInput.ts 純邏輯已有測試 | 手機觸控與桌面佈局平衡；dock 摺疊態 | 命中區間距／狀態回饋統一；既有純邏輯測試保留 |
| Icons | 198 行；SVG 圖標 | 尺寸／stroke 寬度一致化 | 統一標準尺寸與線寬 |
| App 整體 | 1532 行；根佈局／面板裝載 | 版面容器安全區、疊層 z 序、長文案滾動 | 僅調整佈局類別與排版；引擎接線邏輯不動 |
| 氛圍細節 | 已有 horror-vignette／horror-grain／horror-scanlines／scrim | 克制可用 | 保留；純 CSS，不影響可讀性與觸控命中；reduced-motion 已覆 |

### 258.4 順帶處置與未覆蓋區域
- **doorIntegrity flake**：R15 並行期間一次 doubleChoice X extent 1.494 斷言，隔離重跑恢復。本輪先單檔反覆重跑定位是否測試順序／共享狀態／矩陣更新時序；若為可重現 bug 則修門組幾何，若為共享狀態則隔離，否則記錄觀察，**不削弱斷言**。
- 政策閘項維持：persistSaveState 讀時正規化／寫入原樣；filesCollected 嚴格過濾；Z29 五週目 predicate；lifecycle 守門接真實訊號；完整 i18n EN；孤兒音訊；SettingsDrawer 滑桿本機鉗制。
- 不可刪減：37 區、四怪物、六道具、主路、謎題／線索／五週目結局鏈、既有互動件。
- 待真機驗證延續：DOM 焦點與實際點滑回饋、手機佈局真機表現、材料 2D 像素與 UV、實機碰撞與光影層次、穿透排序、高光反射、WebAudio、PMREM、長時幀數／VRAM；代碼層合理實作並標註，不宣稱 GPU／VRAM／幀數。

## Section 259（第十六輪）R16-R 渲染品質翻修落地（three 側）

### 259.1 渲染管線與檔位守門
- 保留基礎：`outputColorSpace=SRGBColorSpace`、`ACESFilmicToneMapping`、pixelRatio cap、既有曝光 0.78／0.82／0.86（standard／high／ultra）不變。
- `qualityConfig.ts` 新增 profile 欄位與純解析（free of GL context）：
  - 陰影：`shadowType`（pcf／pcf／pcfSoft）、`maxShadowLights`（1／2／3）、`shadowRadius`（1.6／2.5／3.2）、`shadowNormalBias`（0.028／0.022／0.020）、`shadowBias`（−0.0004／−0.0006／−0.0007）；`resolveShadowSettings` 統一輸出，軟體 GL 或 profile 關陰影時 castShadow=false、半徑／bias／normalBias 歸零。
  - 補光：`hemiFillMultiplier`（0.78／1.0／1.12），`resolveHemiFill` 取代原本 `0.08 × envMapIntensityMultiplier` 的混算。
  - 霧：`fogDensityMultiplier`（0.82／1.0／1.08），`resolveFogDensity` 非有限值回退 1。
  - 粒子：`enableParticles`（三檔皆 true，軟體 GL 另行關閉）、`particleDensityMultiplier`（0.55／0.8／1.0）；`resolveParticlesEnabled({isSoftwareGl, enableParticles})`、`resolveParticleCount(base, …)`（非負整數、軟體 GL 歸零、垃圾輸入安全回退）。
- `SceneEngine.ts` 接線：renderer 依 `shadowType` 選 PCF／PCFSoft；`configureZoneParticles` 於 loadZone、鄰房預熱／掛載時 traverse `THREE.Points`（標記 `userData.isAtmosphereParticles`）切換可見性；`applyLoopAtmosphere` 把同一條 loop 霧色漂移（冷 0x0b121c／金黃 0x1c1710）以半係數 lerp 到背景色，消除霧—背景交界割裂；鄰房路徑與 loadZone 路徑的 hemi 強度同走 `resolveHemiFill`。
- 降級路徑保留：`resolveRendererDegradation`／`shouldAttemptComposer`／`resolveRenderPath`／`planContextRestore`／`resolveComposerFailureFallback` 不變；軟體 GL 無陰影、無 composer、粒子關閉，迴圈不崩。

### 259.2 材料分層調整（materials.ts，純程序化既有鍵）
- `steelBlast`：roughness 0.88→0.82、metalness 0.72→0.62（噴塗鋼板降金屬感，避免鏡面）。
- `glassBlock`：metalness 0.12→0.04（磚式玻璃塊去除金屬反射）。
- `rustedMetal`：metalness 0.52→0.38（鏽蝕層介電）。
- `cableRubberMat`：roughness 0.44→0.62、metalness 0.10→0.02（橡膠護套回 dielectric）。
- `iceFrost`、`reagentLiquidCyan/Amber/Crimson`：補 `depthWrite:false`（半透明霜冰／液體避免自我遮擋排序異常）。
- 其餘金屬（brushedSteel／stainlessCart／antiSlipSteel／darkMetal／brass）、玻璃（clearGlass／glassJar）、wetMetal、水泥／terrazzo／epoxy、木材、fabricPale、paper、rubberMatting、acousticFoam 複核區間合理，未改數值。
- 新增純解析 `clampPbrScalar`、`isValidPbrRange`；headless 掃描全庫 roughness／metalness／opacity 必在 [0,1]，半透明鍵 depthWrite=false。

### 259.3 氛圍粒子
- `createFloatingDust` 標記 `isAtmosphereParticles` 與 `particleKind`（dust／mist），既有敘事位置與種子不變。
- `detailDressing` 塵埃（16／28／40）與檔案館薄霧（8／14／14）計數改經 `resolveParticleCount` 依檔位密度縮放；守門關閉時不加入 Points。
- 無新增漂移動畫，故不引入新的 reduced-motion 分支；既有 reducedMotion 路徑維持。

### 259.4 測試與自檢（R 切片）
- `qualityConfig.test.ts` +6 測試：profile 欄位完整性、粒子開關／計數、陰影設定預算上限與軟體 GL／關閉／垃圾回退、霧倍率、hemi 補光。
- `materialsR12.test.ts` +3 測試：`clampPbrScalar`、`isValidPbrRange`、全庫 PBR 區間＋半透明 depthWrite 掃描。
- 容差 `Math.abs(a−b) <= 1e-9`，未用 approximately；src 零 any／ts-ignore；無外部貼圖／模型／GLB；`zoneLighting.ts`、`scaleExpander.ts`、`enhancements.ts`、builders、data、public、UI 層未動。

## Section 260（第十六輪）R16-U 介面 UI 翻修落地（React＋CSS 側）

### 260.1 字體與設計 token
- `index.html`：移除 2 條 Google Fonts preconnect 與 1 條 stylesheet `<link>`；CSS 無任何外部字體參照。
- 系統字體棧：sans `-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "PingFang TC", "Microsoft JhengHei", sans-serif`；mono `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`；serif `Georgia, "Songti TC", "Noto Serif TC", serif`（Noto 僅後綴 fallback）。
- `index.css :root` 建立 42 項 token：表面（bg-deep／panel-top/bottom／dock-top/bottom／inset）、線框（line／soft／strong）、文字（primary／secondary／muted）、點綴（green／green-soft／green-deep／gold／red／red-deep／warn）、聚焦（outline／offset）、間距階梯 space-1…10、圓角 sm／md／lg／pill、字級 xs／sm／base／md／lg／xl。既有類名、動畫名（panelReveal／drawerSlideIn／toastReveal／loadingSlide／menuFadeUp／menuHazeDrift／titleFlicker／ctaRingPulse）、reduced-motion 規則全保留；維持零 backdrop-filter（WebGL 合成安全）。

### 260.2 元件調整摘要
- `index.css`：body／`.font-editorial`／`.font-mono-tabular`／settings-row／setting-slider／setting-toggle(+on/dot)／studio-panel／studio-dock-surface／studio-cta-primary／menu-chip／menu-kbd／menu-secondary-btn(+label/hint)／捲軸／`:focus-visible` 改引用 token；`.menu-secondary-btn` 補置中，min-height 2.75rem（≥44px 觸控基準）。
- `Icons.tsx`：24 支 SVG 統一 16px 框、stroke 1.75（原先 1 支 2、2 支 1.6 歸一）。
- `MaterialDrawer`：粗糙度／金屬度條抽純 helper，守門 0–100；預覽與複製流程不變。
- `PromptAuditModal`：霧密度由硬編碼 0.0075 改經 `auditFormat.ts` import 共用 `LOOP_FOG_PER_LEVEL`（0.0085）；霧密度文案、層高增量文案抽 helper；分頁／清單／總表文案與互動件完整保留。
- `PuzzleHudDrawer`：E4 蓄壓／僵直狀態句、E1 倒數訊息抽純 helper；兩段既有文案用語保留。
- `SettingsDrawer`：音量百分比、靈敏度兩位小數讀值抽 helper；滑桿本機鉗制政策閘項完全未動。
- MainMenu／LoadingScreen／FirstPersonHud／InspectCard／SaveProgressDrawer／ZoneMinimapOverlay／ControlDock／App 根佈局：經審計層級／間距／對比／溢出／z 序／安全區與既有結構一致，無鬆散項需改；事件回呼、狀態邏輯、引擎接線未動。

### 260.3 抽出的純函式與測試（components 層）
- `materialStats.ts`：`clamp01`、`formatMaterialStat`（兩位小數 0–1 caption）、`materialStatPercent`（0–100 整數百分比）；5 案例／19 斷言。
- `auditFormat.ts`：`computeLoopFogDensity`、`formatLoopFogDensity`（藍圖模式標記守門）、`formatCeilingDelta`；5 案例／15 斷言。
- `puzzleStatus.ts`：`formatE4ChargeStatus(chargeSec, staggerSec, enhanced)`、`formatE1CountdownMessage(countdownSec)`；5 案例／8 斷言。
- `settingsFormat.ts`：`formatVolumePercent(volume)`、`formatSensitivity(value)`；3 案例／10 斷言。
- 既有純邏輯模組（dialogFocus／dockNavigation／inspectLabels／joystickInput／localizedText／menuPanels／phaseFlow／progress／saveFormat／saveZone／touchLayout）與測試保留不變；完整 i18n EN 未刪減。

## Section 261（第十六輪）整合回歸、flake 處置與快照交付

### 261.1 整合獨立回歸（Organizer 重跑）
- 版本三檔同步：`vdb 0.51`／`0.51.0`（version.ts、package.json、metadata.json；version.test 斷言一致）。
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test "src/**/*.test.ts"`：**802 測試／802 pass／0 fail**（起點 775；R 切片 +27 案例、U 切片 +18 案例，runner 計數與案例數差異來自 three 層動態展開子測試；既有測試未刪減、未繞過）。
- 雙 base build：`VITE_BASE=/7201map/` 1.25s、root 1.06s，均成功。
- 紀律覆核：src 零 `as any`／`: any`／ts-ignore／ts-nocheck／ts-expect-error（僅 qualityConfig 註解散文 any 誤報）；public 19 檔（BGM 14＋孤兒 B/C＋tape×2＋README＋aistudio×2）與 0.50 快照逐檔一致；node_modules symlink 保留；無 commit／push／deploy；未動 `.github`；無 probe／tmp／orig／bak 殘留；未引入外部字體／貼圖／模型。

### 261.2 doorIntegrity flake 處置
- R 切片單檔重跑 20 次 + 整合 Organizer 複跑 5 次＝**共 25 次** `doorIntegrity.test.ts`，全部 3 pass／0 fail，未復現 doubleChoice X extent 斷言。
- 測態複核：`checkLeafBounds` 臨時歸零 pivot `rotation.y` → `updateMatrixWorld(true)` → `Box3.setFromObject` → 還原 rotation 再更新矩陣；doubleChoice 半扇 `halfLeafW = max(0.32, w*0.5−0.006)`，窄寬 0.8 包絡在 `width+0.08` 門檻內；每輪獨立建門、mock 重建，無共享狀態洩漏。
- 結論：列**偶發 flake 觀察**，非可重現 bug；斷言門檻未放寬。日後若再現，優先排查 `Box3.setFromObject` 在未先 `updateMatrixWorld` 時的父階矩陣時序。

### 261.3 待真機驗證項（headless 不硬做）
- ultra PCFSoft 陰影柔化邊緣與 radius 3.2 實機層次；standard 縮減 casters 後陰影是否過糊或仍有 acne；半透明玻璃／霜冰／試劑液體／puddle 穿透排序與高光反射；霧密度倍率與背景同源 lerp 各 loop 等級交界連續性；粒子低檔密度與軟體 GL 回退可見度；鄰房預熱與 context-restore 路徑陰影／粒子重掛載。
- UI：粗指標下 `:focus-visible` 外框可見性與不擋命中；實際點擊／hover／active 回饋；手機直向／精簡橫向 dock 換行與溢出、HUD 雙拇指叢集與搖桿不遮互動標靶；ControlDock 次要圖標按鈕 32px 級窄屏觸控是否需放大；小地圖縮圖低光對比與標籤可讀性；長文案截斷、WebGL 回退面板、Toast／獨白字幕安全區排版。
- 既有 headless 待辦延續：TSX 渲染與 DOM 焦點、貼圖 2D 像素與 UV、實機碰撞、InstancedMesh／光源／Object3D 生命週期、WebAudio 與雜音合成、PMREM、長時幀數／VRAM、lifecycle 真實事件訊號、Z07／Z08 檔案櫃休眠 mesh。

### 261.4 未覆蓋區域
- 非七區預存貼邊（Z01 +0.070、Z03 +0.090、Z10 +0.850、Z11 +1.140、Z21 +0.248、Z30 +0.105）本輪未擁有，留後續切片複核。
- 政策閘項與設計鎖（環境光 0x1a1a22/0.35、主光 0xff3b30、輔光 0x3a6b5f、眼高 1.7m、門 0.95×2.1m、37 區／四怪物／六道具／主路／五週目結局鏈）維持原狀。

## Section 262（第十七輪）UX 全面審計：流程節點、問題與對策

### 262.1 起點回歸（Organizer 獨立重跑）
- 版本三檔：`vdb 0.51`／`0.51.0`。
- `npx tsc --noEmit`：0 診斷；`npx tsx --test`：**802／802 pass／0 fail**；雙 base build 1.90s／1.32s。
- 承接 R16：設計 token、系統字體、渲染檔位守門已落地；本輪軸線為互動流程、回饋、手感、狀態清晰度與可存取性。

### 262.2 主流程節點審計表

| # | 流程節點 | 現況（檔案／機制） | 待查問題 | R17 對策方向（純函式層優先） |
| --- | --- | --- | --- | --- |
| 1 | 選單 MainMenu | menuPanels 純邏輯；進入／設定／存檔三入口；phaseFlow menu→loading 唯一合法邊 | 入口層級、鍵盤聚焦順序、無存檔提示是否明確 | 審計入口文案與狀態提示；純函式補入口可用態判斷 |
| 2 | 載入 LoadingScreen | preloadAllAudio；loading→wake；可跳過 | 載入失敗／超時退路；進度文案可讀性 | 校對失敗回退路徑；文案格式化純函式 |
| 3 | 喚醒 wake 過場 | wake cutscene；phaseIsCutsceneOrBoot 抑制輸入 | 過場可否跳過、跳過後狀態一致 | 保留敘事；確認跳過不殘留輸入鎖 |
| 4 | 進入第一人稱 | handleEnterPlayMode；pointer lock；phaseHoldsPointerLock 僅 play | 控制交接時視角／虛擬移動殘留；指標鎖失敗回饋 | 純解析交接前狀態歸零；失敗退路列入待真機 |
| 5 | 移動／視角控制 | firstPersonController：walk 2.45／sprint 4.05／crouch 1.45；pitch ±1.22；BASE_LOOK_SENSITIVITY 0.0024；WASD＋方向鍵＋Shift；joystick 半徑 38、疾跑門檻 0.82 | **SceneEngine L3327 另一移動路徑硬編碼 2.8／5.2，與控制器常數不一致**；靈敏度預設與歸一 fallback；搖桿死區／誤觸；蹲下／疾跑狀態回饋 | 統一速度常數來源；settings 歸一 fallback 接 defaultSettings；搖桿死區／門檻純函式複核；補 headless 斷言 |
| 6 | 互動發現 | interactionTargets reach：puzzle 3.5／door 3.6／cabinet 3.2／cassette 3.0／prop 2.8／creature 2.8；門 proximity 2.75；priority puzzle>door>cabinet>cassette>prop>creature；rayHitTarget 距離閘 | 角度閘預設值；遮擋（visible=false）是否確隱藏提示；近距目標不可被發現；提示詞動詞與狀態一致 | 複核 reach／maxAngle／visible 守門；提示詞純函式覆核動詞與開合狀態 |
| 7 | 檢視／線索 | inspectProps／creatureInspections；InspectCard；pickLocalized 兩階段 EN fallback | 中英文案缺漏；檢視後已取得狀態是否可見 | 校對 EN 變體缺項；已收集狀態呈現走既有 progress helper |
| 8 | 解謎與目標 | puzzleEngine／puzzleData；PuzzleHudDrawer E4 蓄壓／僵直、E1 倒數；HUD 狀態色 | 玩家不知當前任務／未知未解；失敗回饋；線索完成度 | 狀態句與進度列純函式複核；缺漏補文案（不改寫謎題定義） |
| 9 | 過門／傳送 | portalConnector／portalAnimation／portalApertures；doorTransitionCue；鄰房預熱 | 門／傳送可讀性；轉場視覺／聽覺回饋一致性 | 校對觸發時序與 cue 對應；實機回放列入待驗證 |
| 10 | 存檔 | saveSlots 多槽；entry={slotId,label,updatedAt,state}；saveFormat 時間戳；progress 百分比；SaveProgressDrawer 兩階段覆寫 | 空槽／已存槽狀態區分；標題／時間／進度是否齊全；寫入成功回饋；讀取／覆寫／返回流程 | 槽位狀態判定與文案純函式；空槽佔位、成功回饋文案；不動 persist 正規化與過濾閘項 |
| 11 | 設定 | settings：quality／filmFilter／bgm／sfx／subtitles／mouse/touchSensitivity／headBob／handedness；SettingsDrawer 滑桿本機鉗制 | 變更即時生效；恢復預設是否存在；預設值合理；歸一壞值 fallback | 預設與鉗制複核；歸一 sensitivity fallback 接 defaultSettings；reset 純函式補測 |
| 12 | 工作室⇄第一人稱 | play⇄studio 合法邊；ControlDock 圖標／列表；ZoneMinimapOverlay | 雙向返回後狀態殘留；小地圖資訊層級；桌面／手機佈局 | 審計返回後狀態歸零；地圖標籤層級；觸控命中列入待真機 |

### 262.3 回饋與可存取性現況
- **音效觸發**：soundEffects 提供 sfx 音量、puzzle cue（成功／失敗）、腳步（表面分類＋cadence）、手電筒開關、過門、檔案櫃開合；bgmManager 區域／狀態 BGM。音訊實機回放列入待驗證，不在本輪改音訊資產。
- **動態偏好**：reducedMotion.ts；resolveHeadBobEnabled OS 偏好優先；CSS reduced-motion 已覆 R16 動畫；新動態需同路覆蓋。
- **文字與對比**：R16 token 層 primary/secondary/muted 與聚焦外框；本輪複核小字級對比、繁簡／EN 一致、聚焦順序。
- **政策閘項維持**：persistSaveState 讀時正規化／寫入原樣；filesCollected 嚴格過濾；Z29 五週目 predicate；lifecycle 守門接真實訊號；完整 i18n EN；孤兒音訊；滑桿本機鉗制。
- **不可刪減**：37 區、四怪物、六道具、主路、謎題／線索／五週目結局鏈、既有互動件與觸發路徑；不改寫敘事結局定義。

### 262.4 待真機驗證延續
DOM 焦點順序與實際點滑回饋、指標鎖成敗、手機觸控手感與搖桿誤觸、動畫節奏、音訊實機回放與雜音合成、低光對比、長文案截斷；代碼層純函式合理實作並標註，不宣稱 GPU／VRAM／幀數。

## Section 263（第十七輪）R17-A 操作控制與互動發現落地

### 263.1 移動與手感常數
- 控制器常數維持：WALK 2.45／SPRINT 4.05／CROUCH 1.45 m/s；MAX_PITCH 1.22 rad；BASE_LOOK_SENSITIVITY 0.0024 rad/px；眼高 1.7／蹲下 1.12 未變。
- 新增純解析 `resolveMoveSpeed(input)`：蹲下優先於疾跑、疾跑優先於步行，抽出原本內聯判斷；行走速度無回歸。
- **SceneEngine L3327 路徑判定**：該分支屬獨立工作室／freeWalk 自由鏡頭飛行，非第一人稱玩家移動；原值 2.8／5.2 保留並抽為具名常數 `FREE_CAMERA_WALK_SPEED`／`FREE_CAMERA_SPRINT_SPEED`。playMode 主播放路徑早已統一經 `stepFirstPersonMotion` 引用控制器常數，無重複硬編碼速度。
- 搖桿：半徑 38 CSS px、疾跑門檻 0.82 維持；新增 `JOYSTICK_DEAD_ZONE = 0.08` 歸一死區，死區內軸歸零且不觸發疾跑，抑制微觸漂移。

### 263.2 設定歸一與互動守門
- `normalizeSettings` 靈敏度壞值 fallback 由硬編 1 改接 `defaultSettings()` 對應值（基線 1，行為不變）；clamp 0.2–2 保留。
- 互動 reach 包絡與優先級順序不變（puzzle 3.5／door 3.6／cabinet 3.2／cassette 3.0／prop 2.8／creature 2.8；門 proximity 2.75；priority puzzle>door>cabinet>cassette>prop>creature）。
- 新增 `DEFAULT_INTERACTION_MAX_ANGLE = 0.6 rad`（約 34.4°）呼叫端未給角度錐時的預設；顯式 maxAngle 優先，非有限值回退預設錐；`visible=false` 遮擋候選排除、非有限／負距離拒絕保留並補測。
- `rayHitTarget`：非有限／非正 maxDistance 回退 2.8 m 預設；負／非有限距離拒絕。
- 提示詞：動詞與開合狀態對應複核通過；函式新增可選 `lang`（預設 cn），EN 走 `pickLocalized` 兩階段 fallback；未臆造敘事文案。

### 263.3 測試（A 切片）
- 新增 24 案例：settings 3、joystick 5、controller 5、interactionTargets 6、rayHitTarget 2、crosshairLabels 3；持有測試檔斷言 362 條（含既有）。容差 1e-9／1e-6，無 approximately。

## Section 264（第十七輪）R17-B 回饋、狀態清晰度與可存取性落地

### 264.1 存槽狀態清晰度
- 新增 `slotSummary.ts`：`describeSlotEntry`／`describeEmptySlot`／`slotSummaryCaption`，輸出 occupancy（empty/filled）、標題、時間戳（沿用 formatSaveTimestamp）、區域名＋id、合法 1–5 週目、謎題/卷宗進度與是否有進度。
- `SaveProgressDrawer` 列摘要改走 helper，補區域與週目呈現；兩階段覆寫／刪除確認與寫入成功 toast 沿用既有接線；persist 正規化、CLUE_MAP 過濾與 schema 未動。

### 264.2 互動回饋對應
- 新增 `audioCueRegistry.ts` 純資料路由：21 個互動事件 → 頻道（puzzle_cue／door_cue／cabinet_cue／flashlight_cue／footstep／bgm_bed／sting／silent）；`eventForOutcome`、`isErrorOutcome`、`routeForPuzzleOutcome`、`deriveBgmState`（chase＞stealth＞suspicion＞exploration，語意與原推導一致）。
- 修正接線缺口：puzzle `error`／`locked` 結果現在帶 `isError` 變體播放（原本一律正常變體）；App 以 `isErrorOutcome(res.outcome)` 接線、`deriveBgmState` 接 BGM 狀態。
- 腳步 cadence 純函式複核完成（crouch/walk/sprint 強度、間隔、壞值降級既有測試覆蓋）；未改 WebAudio 合成參數，未增刪音訊檔。

### 264.3 謎題/目標狀態與設定
- `puzzleStatus` 補 EN 變體（E4 蓄壓、E1 倒數）；新增 `puzzleNodeStatus`（完成／已觸發 ×n／操作，CN＋EN）；Drawer 以 `saveState.gameLang` 取用，進度列走既有 progress helper；謎題定義未改寫。
- `settingsFormat` 新增 `resetToDefaults()`（回傳 defaultSettings 隔離副本）；SettingsDrawer 底部加「恢復預設」按鈕，走既有 updateSettings 路徑即時套用＋持久化；滑桿本機鉗制閘項未動。預設音量 0.8、字幕開、headBob 開、標準畫質複核合理。

### 264.4 流程節點與可存取性
- 新增 `loadingStatus.ts` `describeLoadingStatus`；LoadingScreen 補 failed 退路狀態；App preload catch 標記失敗但仍非致命進入。
- play⇄studio、wake 完成交接時補 `setVirtualMove(0,0)` 歸零，連同既有 crouch/sprint/inspect/crosshair/mono/door timer 清除。
- focus-visible 規則、reduced-motion 動畫覆蓋（R16 token 層）複核無逃出覆蓋的新動態；`pickLocalized` fallback 路徑無缺漏。
- 測試：slotSummary 11、audioCueRegistry 8、loadingStatus 5；puzzleStatus +4、settingsFormat +2。

### 264.5 整合階段補接線（Organizer）
- A 切片提示詞函式已備 lang 參數，呼叫端尚未帶語言；整合時把 SceneEngine 10 處提示詞呼叫（中心掃描 5＋懸浮 5）補傳 `this.gameLang`，懸浮檔案櫃內聯中文句改走 `cabinetLabel` 統一；EN 模式動詞即時翻譯，缺 EN 標籤仍回退中文。

### 264.6 保留項（下輪 i18n／體驗）
- E1/E2/E3/E5 增強卡片內聯中文狀態句尚未補 EN；MainMenu 次要入口尚無存槽數量感知提示。不影響謎題定義與主路流程。

## Section 265（第十七輪）整合回歸與快照交付

### 265.1 獨立回歸（Organizer 重跑）
- 版本三檔同步：`vdb 0.52`／`0.52.0`。
- `npx tsc --noEmit`：0 診斷。
- `npx tsx --test`：**856 測試／856 pass／0 fail**（起點 802；A +24、B +26，runner 計數與案例數差異來自 three 層動態展開子測試；既有測試未刪減）。
- 雙 base build：1.56s／1.33s，均成功。
- 紀律覆核：src 零 any／ts-ignore／ts-nocheck／ts-expect-error；public 19 檔（BGM 14＋孤兒 B/C）與 0.51 快照一致；node_modules symlink 保留；無 commit／push／deploy；未動 `.github`；無 probe／tmp／orig／bak 殘留；未引入外部字體／貼圖／模型／音訊。

### 265.2 待真機驗證項
- DOM 實際 Tab 聚焦順序與 trapping；指標鎖成敗／釋放回饋；手機搖桿死區手感與誤觸；動畫節奏與 reduced-motion 實際表現。
- 音訊實機回放：六類 puzzle cue、門／櫃／手電筒／卡帶 cue、腳步表面音色、BGM 床與 sting、雜音合成；低光對比與長文案截斷；空槽佔位列是否需顯式提示。
- 既有 headless 待辦延續：TSX 渲染與 DOM 焦點、貼圖 2D 像素與 UV、實機碰撞、InstancedMesh／光源／Object3D 生命週期、PMREM、長時幀數／VRAM、lifecycle 真實事件訊號、檔案櫃休眠 mesh。

### 265.3 未覆蓋區域
- 非七區預存貼邊（Z01 +0.070、Z03 +0.090、Z10 +0.850、Z11 +1.140、Z21 +0.248、Z30 +0.105）本輪未擁有，留後續切片複核。
- 政策閘項與設計鎖維持：persist 正規化／寫入原樣、CLUE_MAP 嚴格過濾、Z29 五週目 predicate、lifecycle 守門、完整 i18n EN（保留項見 264.6）、孤兒音訊、滑桿鉗制；環境光／主輔光、眼高、門尺寸、37 區／四怪物／六道具／主路／五週目結局鏈不變。
