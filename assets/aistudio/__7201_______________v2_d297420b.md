# 《第7201面》場景提示詞庫（深度擴充版 v2.0）

用途：把 GDD「迴廊實驗室」拆成 1 張建圖平面圖＋21 個可獨立出圖的區域。v2 相對 v1 全面加深：每區寫清四面牆各自的圖案、天花與地面、道具分類與位置、每個燈光的來源方向與色溫、空間動線與接口細節，並附三個可直接出的鏡頭。風格定位為精緻手工低模恐怖（比純色塊低模高一級，不到 3A）。

## Agent 執行規範（給直接執行的 AI 自動跑完整份文件）

這份規範給接手執行的 agent 直接遵循。你是場景製圖執行者：依本文件把實驗室拆成區域逐區生成，交付 Z00 平面圖＋Z01–Z21 共 22 區，另補 12 張材質卡。全程遵守風格鎖、拓撲與一致性錨點。

### A. 執行順序

1. 先出 Z00 平面圖，確認六層動線與接口方向。
2. 出 4 張風格候選，選定一張作為「母圖」；後續每區都以母圖＋Z00 為參考圖，避免跨區風格漂移。
3. 依主動線順序逐區生成：Z01 → Z02 → … → Z21。每區先主景、再連接點、再牆面特寫。
4. 一次只處理一個區域；該區三張全部通過自我檢查後，才進下一區。不要跨區並行、不要一次堆多區結果。

### B. 每區固定工作循環（做完一步才進下一步）

1. **讀取**：本區區塊、第 2.2 節連接表、引用的材質卡、上一區接口（門後可見物與光向）。
2. **組提示詞**：風格鎖整段＋本區提示詞整段＋必要材質卡；必要時補上本區配色與霧參數。
3. **生成主景**：依「延伸鏡頭 1」構圖。
4. **生成連接點與牆面特寫**：依「延伸鏡頭 2、3」構圖。
5. **自我檢查**：逐項對照 C 清單打勾；任何一項不合格就重出該張，修正後重檢，直到全過。
6. **記錄後再前進**：記下本區完成狀態、採用的參考圖／seed、自行補充的氛圍細節、待修項目；然後才進下一區。

### C. 自我檢查清單（每區必過，不合格不得進下一區）

- 接口對得上：門型、門寬 0.95×2.1 m、門後可見物與連接表一致；光向與下一區輪廓吻合。
- 四面牆都有明確材質與圖案，沒有以一句「混凝土牆」帶過。
- 道具分類齊全、位置前後不矛盾；可辨識小物落在 100–160 件範圍。
- 燈光來源位置、色溫、補光方向寫明；霧濃度 0.045–0.065。
- 無可讀文字、無人物、無血腥噴濺與器官細節。
- 配色符合第 1.3 節該層配色表；風格鎖未被破壞。
- 透視一致：第一人稱眼高 1.7 m、16:9、鏡頭 66–76 度；陰影方向與接觸陰影合理。
- 本區與前一區的痕跡、色調、材質口徑一致。

### D. 授權你自行加強的部分（可自由補充氛圍）

在不違反 C 清單的前提下，鼓勵你主動補充以下內容，讓場景更厚：

- **氛圍道具**：散落紙張、杯具、工具、舊衣物、灰塵、水痕、鞋印、拖痕、鏽斑、膠帶殘膠、蜘蛛網、散落瓶蓋與碎片。
- **細節層次**：牆皮起殼、漆面龜裂、磚面磕碰、燈管一端發黑、線纜垂弧、地面磨亮區、窗面霧氣與手印。
- **環境敘事**：與 GDD 吻合的文件殘片、器材剪影、標本罐；各區「氛圍與異象」標註可選的，可依節奏加入。
- **補充規律**：新道具必須符合該層配色與用途；不引入現代、可愛、華麗、未來感物件；不新增任何可讀文字、招牌或品牌標誌。

### E. 禁止事項

- 不可改動拓撲與連接關係；不可合併兩區、刪除接口、自創出口方向。
- 不可加入怪物特寫、人物全身或人臉、可讀文字、品牌標誌。
- 不可為畫面熱鬧打破低飽和暗調；不可換成卡通、寫實、PBR、體素風格。
- 不合格的圖不可帶入下一區；修正通過後才繼續。
- 不可擅自省略檢查步驟；每區留檢查紀錄。

### F. 交付與總複核

- 每區標註編號與名稱；保存採用圖、參考圖連結或 seed、重出次數。
- 全部完成後，對照第 5 節清單總體複核一次：跨區接口、光色、痕跡三個一致性錨點全部對齊。
- 最後產出一份區域清單：編號、樓層、完成狀態、補充細節、待修項目。

### Agent protocol (English summary)

You are the scene-building executor. Follow the order: Z00 plan first, lock one mother reference image, then generate zones Z01 to Z21 one at a time. For each zone: read the block, connection table and material cards; compose style lock + zone prompt; generate establishing shot, connection shot, wall close-up; run the self-check list in C; regenerate any failed shot before moving on; record status, reference/seed and added details. You may freely add atmosphere props, wear layers and environmental storytelling as long as the checklist stays green. Do not change topology, add readable text or characters, or switch style; do not carry a failed zone forward.

## 0. 使用方式

1. 每張圖＝「1.1 全局風格鎖」整段＋該區提示詞整段，兩段直接接在一起送出。
2. 每區建議出三張：主景（建立空間與動線）、連接點（門口或走廊接縫、門後可見甚麼）、牆面特寫（材質與圖案）。區內「延伸鏡頭」已給構圖。
3. 出圖順序與每區循環，依照上方「Agent 執行規範」A、B 兩節；自我檢查對照 C 清單。
4. 全部提示詞內建「不可讀文字」「不出現人物」，避免模型亂寫字、亂長人。文件中出現的人名、文件名只供你定位內容，不要求畫面顯示。

## 1. 全局設定

### 1.1 全局風格鎖（每次必貼）

中文

```
風格鎖：精緻手工低模恐怖場景（refined low-poly survival horror，PS2／GameCube 世代質感但幾何完整度更高），非寫實、非 3A、非卡通；建模以 Box／Capsule／Cylinder 基元組裝，但每個基元都有倒角、板縫、接縫與安裝細節；每區 100–160 件可辨識小物，家具與道具之間有遮蔽、疊放、倚靠與散落關係，不是整齊排開；牆面至少四層：結構體、塗層、磨損貼花、標識貼紙；材質以啞光為主，金屬、玻璃、濕潤表面只給小面積硬高光；全局低飽和，基底灰褐與水泥灰，點光暗紅與墨綠，每區允許一個例外光源（檯燈、CRT、冷藍 LED、單束頂光）；畫面帶底片顆粒、暗角、極淡色偏與輕微色邊；第一人稱眼高 1.7 公尺，16:9 橫幅，鏡頭 66–76 度；陰影方向一致、接觸陰影明確；禁止寫實 PBR、禁止平滑皮膚、禁止 toon 渲染、禁止純體素方塊、禁止可讀文字、禁止人物特寫、禁止血腥噴濺與器官細節。
```

English

```
Style lock: refined low-poly survival-horror environment, PS2/GameCube-era fidelity but with fuller geometry, not photoreal, not AAA, not toon; built from Box/Capsule/Cylinder primitives, each with bevels, panel seams, joints and mounting detail; 100-160 readable props per zone, furniture and objects overlapping, stacked, leaning and scattered rather than lined up; walls in at least four layers - structure, coating, wear decals, signage stickers; mostly matte materials, only small hard highlights on metal, glass and wet surfaces; globally desaturated, base grey-brown and concrete grey, accent light dim red and murky green, one permitted exception light per zone (desk lamp, CRT, cold blue LED, single cone); film grain, vignette, faint colour cast and slight fringing; first-person eye height 1.7 m, 16:9, 66-76 degree lens; consistent shadow direction, clear contact shadows; no photoreal PBR, no smooth skin, no toon shading, no voxel look, no legible text, no character close-ups, no gore splatter or organ detail.
```

### 1.2 尺寸與比例基準

| 項目 | 基準尺寸 | 備註 |
|---|---|---|
| 房門 | 0.95 寬 × 2.1 高 | 門框木襯或金屬包邊，門底縫 1.5–2 cm |
| 走廊寬 | 2.2–3.0 m | 宿舍 2.2、工業 2.6–3.0 |
| 層高 | 宿舍 2.7／辦公 2.9／工業 3.0–3.6／大廳 4.0–6.0 | 天花可吊裝管線再壓低淨高 |
| 床 | 1.9 × 0.9 m | 單人床，鐵架或木架 |
| 桌／椅 | 桌高 0.75、椅座 0.45 | 辦椅輪或椅腳 |
| 標準檔案櫃 | 0.6 × 1.2 × 2.0 m | 十五層抽屜 |
| 貨架 | 2.0 寬 × 0.6 深 × 2.0 高 | 四層 |
| 人物參考 | 高 1.8 m | 門框高過人頭，櫃頂高過手伸 |

### 1.3 六層配色與氛圍

| 層 | 主色 | 點光 | 氛圍 |
|---|---|---|---|
| B0 門廳走廊 | 石灰、玻璃濁白、深綠水磨石 | 冷白應急燈、唯一吊燈暖白 | 封閉、此路不通 |
| B1 住宿 | 墨綠牆裙、米白磁磚、木黃 | 檯燈暖黃、門縫冷白 | 日常崩解、安靜 |
| B2 檔案室 | 琥珀、橄欖綠、水泥灰 | 冷白燈管、墨綠門縫光 | 監聽、壓抑、紙張味 |
| B3 監控長廊 | 冷灰藍、深灰環氧 | 藍白光錐、CRT 藍白 | 被凝視、警惕 |
| B4 試劑倉 | 白磁磚、灰綠、琥珀瓶 | 冷白防爆燈、冷藏櫃綠光 | 化學氣味、霧 |
| B5 核心艙 | 暗紅褐、骨白、黑 | 暗紅地光、墨綠閘門光 | 吞噬、終局 |
| Z21 鏡廊 | 黑大理石、暗金、灰白剪影 | 逐盞熄滅的頂燈 | 無限、自省 |

### 1.4 光照與霧參數（對應 GDD 3.3）

- 環境光 0x1a1a22，強度 0.35，偏冷黑。
- 主光點光源 0xff3b30（暗紅），強度 0.9，距離 18，跟隨玩家。
- 輔光點光源 0x3a6b5f（墨綠），強度 0.5，距離 12，固定在出口或謎題區。
- 霧濃度 0.045–0.065，近 3 遠 26；二週目起增濃。
- 陰影僅關鍵道具投射（256px），怪物不投影。

## 2. 地圖拓撲

### 2.1 全層示意

```
B0   [Z04 門廳] ──── [Z05 迎賓走廊] ──╳ 焊死出口
        │
        └ [Z03 上行樓梯井]（B1 ↔ B0）
B1   [Z01 起始房] ─綠門─ [Z02 宿舍走廊] ─中段缺口─ [Z06 維修井]
                                  │
                                  └ 爬梯下
B2   [Z07 檔案室主廳]（含 Z08 櫃間） ── [Z09 監聽室]
        │ 東側六位合金門
        └ [Z10 貨梯與井道] ──下──
B3   [Z11 監控長廊]（含 Z12 暗凹室） ── [Z13 監控中心]
        │ 長廊末端
        └ [Z14 氣密過渡艙]
B4   [Z15 試劑倉主倉] ── [Z16 配藥間] ／ [Z17 冷藏庫]
        │ 升降台
B5   [Z18 核心艙] ── [Z19 追逐長廊] ── [Z20 終局房] ──（輪迴重置 → Z01）
五週目 [Z21 鏡之迴廊] ── [Z20 終局房·改]
```

### 2.2 連接總表（門型、可見物、光向）

| 由 | 到 | 接口 | 門型與細節 | 門後可見／光向 |
|---|---|---|---|---|
| Z01 起始房 | Z02 走廊 | 北牆橄欖綠鋼門 | 木襯框磨損、黃銅把手、門底縫 2 cm | 走廊水磨石、黃引導線、盡頭冷白燈 |
| Z02 東端 | Z03 樓梯井 | 敞開梯口 | 無門、黃色防滑條起點 | 梯級向上、應急燈微紅 |
| Z03 上端 | Z04 門廳 | 平台門 | 門縫漏光 | 門廳冷白應急燈、玻璃磚灰光 |
| Z04 | Z05 迎賓走廊 | 東側廊口 | 無門、燈箱排隊起點 | 長廊深處唯一暖白吊燈 |
| Z05 盡頭 | 外部 | 焊死門 | 焊疤、警示膠帶、門把拆除 | 門後漆黑，不可通 |
| Z02 中段左牆 | Z06 維修井 | 牆中缺口 0.7 m | 牆皮剝落、鋼筋外露、噴黑模板字 | 維修井工作燈黃光、爬梯 |
| Z06 下端 | Z07 檔案室 | 垂直爬梯＋窄維修門 | 鋼格柵地、閥門、保溫管 | 檔案室冷白燈管、墨綠門縫 |
| Z07 北側 | Z09 監聽室 | 半開木門 | 門面貼吸音棉、把手鏽 | 儀表綠光、磁帶機盤面 |
| Z07 東側 | Z10 貨梯 | 六位密碼合金門 | 轉盤＋數字鍵盤、指示燈三亮三暗、黃黑警示條 | 貨梯籠、暖黃燈泡 |
| Z10 | Z11 監控長廊 | 鐵籠貨梯 | 拉閘門、鋼絲網、面板 B2 亮紅 | 長廊藍白光錐 |
| Z11 中段側門 | Z13 監控中心 | 隔音門 | 門面吸音棉、把手鏽 | CRT 藍白冷光 |
| Z11 末端 | Z14 氣密艙 | 雙層氣密門 | 圓舷窗、壓力表、密封圈 | 艙內白霧、冷白防爆燈 |
| Z14 內門 | Z15 試劑倉 | 氣密門同款 | 內側噴嘴環 | 貨架、白霧貼地 |
| Z15 側門 | Z16／Z17 | 不鏽鋼框推拉門 | 磁磚牆嵌入、軌道磨亮 | 配藥間綠白光／冷藏庫冷藍 |
| Z17 | Z18 核心艙 | 液壓升降台 | 鋼板平台、鏈條、紅警戒框 | 核心艙暗紅地光 |
| Z18 東側 | Z19 追逐長廊 | 液壓閘門 | 讀條燈帶、黃黑警示框 | 長廊紅光、應急燈序列 |
| Z19 末端 | Z20 終局房 | 拱形門洞 | 無門、石拱邊 | 房內單束白頂光 |
| Z20 | Z01 | 無物理接口 | 輪迴重置，黑幕切換 | — |
| Z21 | Z20 改版 | 雙開門 | 一扇刻向上箭頭、一扇刻停止橫線 | 終局房白裙與頂光 |

### 2.3 主動線

Z01 甦醒 → Z02 走廊找出口 → Z03 上行 → Z04 發現出口封死 → Z05 燈廊確認無路 → 折返 Z02 缺口 → Z06 維修井下降 → Z07 檔案室解密碼 → Z09 監聽室取文件 → Z10 貨梯 → Z11 長廊潛行 → Z13 監控中心 → Z14 氣密艙 → Z15 試劑倉躲霧 → Z16 取配方 → Z17 冷藏庫升降台 → Z18 核心艙卡僵直開閘 → Z19 追逐 → Z20 終局房 → 重置。

## 3. 材質與牆面圖案卡 M01–M12

每張卡含：整體描述、磨損規律、近看特寫、提示詞。區域提示詞引用卡片編號即可，出圖時把卡片提示詞接在後面。

### M01 粗糙混凝土牆

- 整體：60×120 cm 模板接縫呈淺凹線，板面散佈拉桿孔圓疤，啞光灰水泥。
- 磨損規律：下緣滲水鏽黃豎痕與白色鈣華；中段鞋印與擦痕；上角一小片水漬暈開；局部牆皮起殼露粗骨材。
- 近看：砂粒粗粝、接縫內積塵、孔疤邊緣泛白；側光斜打時凹凸明顯。
- 提示詞（中）：
```
材質卡「粗糙混凝土牆」：1:1 無縫平鋪參考，啞光灰水泥面，60×120 公分模板接縫淺凹，板面拉桿孔圓疤；下緣滲水鏽黃豎痕與白色鈣華，局部牆皮起殼露粗骨材；一角褪色黑色模板編號（模糊不可讀）；砂粒粗粝、接縫積塵；側光斜打呈現凹凸；低飽和、無高光、無可讀文字。
```

### M02 米白舊磁磚牆

- 整體：15 cm 方磚整齊排布，勾縫灰黑粗細不均，啞光面。
- 磨損規律：局部空鼓崩角、泛黃水垢；腰線一道墨綠漆帶（漆面龜裂、邊緣起翹）；磚面舊抹布擦痕與鞋尖污印。
- 近看：磚面細小磕碰、勾縫內霉點、磚邊磨圓。
- 提示詞（中）：
```
材質卡「米白舊磁磚」：1:1 無縫平鋪參考，15 公分方磚，勾縫灰黑粗細不均，局部空鼓崩角、泛黃水垢；腰線墨綠漆帶龜裂、邊緣起翹；磚面擦痕與鞋尖污印；磚面細小磕碰、勾縫霉點、磚邊磨圓；啞光，掠射角呈現勾縫陰影；不可讀文字。
```

### M03 鋼板與防爆門

- 整體：厚鋼板、鉚釘行列、加大螺栓邊框，金屬暗啞。
- 磨損規律：漆面剝落露灰底，鏽斑成片；中段黃黑斜紋警示條磨穿、邊緣殘膠；門面模板編號模糊；把手與鉸鏈磨亮。
- 近看：刮痕方向隨使用方向，凹處積塵，門縫內黑。
- 提示詞（中）：
```
材質卡「鋼板防爆門」：正視 1:1 參考，厚鋼板、鉚釘行列、螺栓邊框；漆面剝落露灰底、鏽斑成片；中段黃黑斜紋警示條磨穿、邊緣殘膠；門面模板編號模糊；把手鉸鏈磨亮；刮痕隨使用方向、凹處積塵、門縫內黑；高光窄而硬；不可讀文字。
```

### M04 濁白玻璃磚與觀察窗

- 整體：方形玻璃磚陣列，磚內乳白混濁，磚縫灰浆。
- 磨損規律：表面蒸氣水膜、掌印、擦拭弧痕；背光極暗，磚心透一點冷灰光。
- 近看：磚內氣泡與雜質、邊角崩裂細紋。
- 提示詞（中）：
```
材質卡「濁白玻璃磚牆」：1:1 參考，方形玻璃磚陣列、磚內乳白混濁、磚縫灰浆；表面蒸氣水膜、掌印與擦拭弧痕；背光極暗，磚心一點冷灰光；磚內氣泡雜質、邊角細裂；整體啞亮、低對比；不可讀文字。
```

### M05 泛黃檔案紙

- 整體：打字機排版紙張，頁角捲曲，啞光微黃。
- 磨損規律：釘孔、膠帶殘膠、紅色圓章（字不可辨）；指印、咖啡環；堆疊時邊緣厚度可見。
- 近看：紙纖維起毛、折痕發白、墨跡暈開。
- 提示詞（中）：
```
材質卡「泛黃檔案紙」：俯視 1:1 參考，打字機排版、字跡模糊不可讀、頁角捲曲、釘孔與膠帶殘膠、紅色圓章字不可辨；指印與咖啡環；堆疊邊緣厚度可見；紙纖維起毛、折痕發白、墨跡暈開；啞光微黃。
```

### M06 舊鏡面與拉絲不鏽鋼

- 整體：鏡面水銀層沿邊老化發黑，不鏽鋼拉絲紋帶鏽點。
- 磨損規律：細刮痕、指紋霧斑、油痕；反射扭曲不明亮；高光窄而硬。
- 近看：鏡面局部銀粉脫落成斑，鋼面磨痕同向。
- 提示詞（中）：
```
材質卡「舊鏡面與拉絲不鏽鋼」：1:1 參考，鏡面水銀層沿邊老化發黑、細刮痕與指紋霧斑、反射扭曲；不鏽鋼拉絲紋帶鏽點與油痕；鏡面銀粉脫落成斑、鋼面磨痕同向；高光窄而硬、大面積偏暗；不可讀文字。
```

### M07 生物質塗層

- 整體：肉色膜狀物覆蓋混凝土，表面血管狀細紋，局部隆起如脈動。
- 磨損規律：膜緣與牆面接縫撕裂狀；色偏暗紅褐，非鮮血；濕潤高光只在隆起處。
- 近看：細紋分叉如根，膜下可見混凝土暗色。
- 提示詞（中）：
```
材質卡「生物質牆面塗層」：1:1 參考，肉色膜狀物覆蓋混凝土，血管狀細紋分叉如根、局部隆起、濕潤高光只在隆起處；膜緣撕裂狀、膜下可見混凝土暗色；色偏暗紅褐，非鮮血；克制呈現、不做器官細節；不可讀文字。
```

### M08 裸露燈具與電纜

- 整體：T8 燈管支架、鎮流器鐵盒、電纜束、膠布接頭、金屬軟管。
- 磨損規律：燈罩積灰、燈管一端發黑；輕微鏽蝕與油污；線纜垂墜弧線自然。
- 近看：接頭膠布起皺、鐵盒刮漆、線皮細裂。
- 提示詞（中）：
```
材質卡「裸露燈具與電纜」：1:1 參考，T8 燈管支架、鎮流器鐵盒、纏繞電纜束、膠布接頭、垂吊金屬軟管；燈罩積灰、燈管一端發黑；輕微鏽蝕油污、線纜垂弧自然；膠布起皺、鐵盒刮漆、線皮細裂；金屬暗啞、無可讀標籤。
```

### M09 標識系統

- 整體：樓層字母與向上箭頭（模板噴漆）、水平色帶、圖形禁止符號、留白小方牌。
- 磨損規律：噴漆漏漆邊緣模糊；色帶起翹；局部被牆皮剝落切斷。
- 近看：噴霧顆粒邊緣、膠帶下舊漆色差。
- 提示詞（中）：
```
材質卡「樓層與警示標識」：1:1 參考，模板噴塗樓層字母與向上箭頭、漏漆邊緣模糊、字不可讀；紅藍黃水平色帶；圖形化禁止符號（圓框斜線無文字）；留白小方牌；噴漆顆粒邊緣、膠帶下舊漆色差；漆面磨損、局部被牆皮切斷。
```

### M10 污漬貼花組

- 整體：拖行暗色痕、鞋底印、膠帶殘膠、褪色粉筆人形、掌印與擦拭弧線。
- 磨損規律：全部低對比、偏褐灰；邊緣自然羽化，不做鮮血噴濺。
- 近看：痕跡內有灰塵與磨損疊層。
- 提示詞（中）：
```
材質卡「污漬貼花」：透明底貼花參考，拖行暗色痕、鞋底印、膠帶殘膠、褪色粉筆人形輪廓、掌印與擦拭弧線；全部低對比偏褐灰、邊緣羽化；痕內灰塵與磨損疊層；不做鮮血噴濺。
```

### M11 天花與管線

- 整體：保溫棉包覆管、紅色閥門、吊架、格柵燈盤、電纜沿管纏繞。
- 磨損規律：棉布發黃、鐵絲網外露、管壁結露滴水；整體暗、單側光讓管線成剪影。
- 近看：保溫棉纖維起團、閥門手輪磨亮、吊架螺栓生鏽。
- 提示詞（中）：
```
材質卡「天花管線」：仰視 1:1 參考，保溫棉包覆管（棉布發黃、鐵絲網外露）、紅色閥門、吊架與格柵燈盤、管壁結露滴水；電纜沿管纏繞；保溫棉纖維起團、閥門手輪磨亮、吊架螺栓生鏽；整體暗、單側光成剪影。
```

### M12 地面三式

- 整體：水磨石（灰底骨材斑點、黃導盲線）、環氧地坪（薄反光、黃叉線）、鋼格柵（下黑、邊鏽）。
- 磨損規律：拖痕、鞋印磨亮區、積水淺窪、牆腳一圈擦黑。
- 近看：水磨石骨材脫落小孔、環氧表面細龜裂、格柵焊點粗糙。
- 提示詞（中）：
```
材質卡「地面三式」：1:1 參考三格並排——磨損水磨石（灰底骨材斑點、黃導盲線、拖痕）、深灰環氧地坪（薄反光、黃叉線、細龜裂）、鋼格柵（格柵下全黑、邊緣鏽、焊點粗糙）；皆啞光偏暗、有使用痕；牆腳一圈擦黑、局部淺水窪。
```

## 4. 區域提示詞（深度版）

每區依「Agent 執行規範」B 節的固定循環執行；該區三張圖全部通過 C 節自我檢查清單後，才進下一區。區內「氛圍與異象」「延伸鏡頭」標為可選的，可依 D 節授權自行取捨補充。

### Z00 建圖平面圖（六層垂直剖面示意）

**定位**：先出這張，當後續 21 區的參考圖，確保相鄰關係與出入口方向一致。
**連接**：圖面不標人物；六層由上到下 B0–B5，虛線標示維修井、貨梯、升降台三條垂直接口。
**空間與佈局**：正交俯視（或 45 度等角），每層只畫房間輪廓、走廊中線、門的缺口，不畫道具細節；房名以色塊與圖形符號代替。

```
 B0  門廳 ─ 燈廊
 B1  起始房 ─ 宿舍走廊 ─ 缺口維修井
 B2  檔案室 ─ 監聽室 ─ 貨梯
 B3  監控長廊 ─ 監控中心 ─ 氣密艙
 B4  試劑倉 ─ 配藥間／冷藏庫 ─ 升降台
 B5  核心艙 ─ 追逐長廊 ─ 終局房
```

**圖面圖案**：深灰底、白色細線；房間填充低飽和色塊（耳＝琥珀、眼＝藍白、鼻＝灰綠、口＝暗紅、其餘＝石灰）；門以牆線短缺口表示，樓梯以斜線階梯符號，垂直接口以紅色虛線連上下層；無任何可讀文字。
**道具**：無（藍圖只保留結構）；可在各層邊緣放小型圖形符號（床、櫃、眼球、霧、嘴、鏡）作為關卡提示。
**燈光**：無寫實燈光；色塊自身明度區分深淺，B5 與 Z21 最深。
**延伸鏡頭**：① 正上方正交俯視藍圖；② 45 度等角 axonometric 看整棟樓；③ 單層放大版（逐層核對門向）。

**提示詞（中）**
```
場景「迴廊實驗室垂直剖面示意圖」：精緻低模遊戲的關卡藍圖，非建築施工圖；正交俯視，六層由上往下堆疊——B0 門廳與迎賓走廊、B1 起始房與宿舍走廊及缺口維修井、B2 檔案室與監聽室及貨梯、B3 監控長廊與監控中心及氣密艙、B4 試劑倉與配藥間冷藏庫及升降台、B5 核心艙與追逐長廊及終局房；深灰底、白色細線畫牆體輪廓與走廊中線，房間填充低飽和色塊（耳關卡琥珀、眼關卡藍白、鼻關卡灰綠、口關卡暗紅、其餘石灰），以極簡圖形符號表示，不出現任何文字；門以牆線短缺口、樓梯以斜線階梯符號、維修井與貨梯升降台以紅色虛線連通上下層；線條乾淨、留白充足、16:9 橫幅、正上方無透視；不可讀文字、無人物。
```

**Prompt (EN)**
```
Level blueprint: orthographic top-down plan of a six-level underground laboratory stacked top to bottom - B0 lobby and welcome corridor, B1 starting room and dorm corridor with maintenance gap, B2 archive and listening room with freight lift, B3 surveillance corridor and monitor centre with airlock, B4 reagent store, prep room, cold store and lift platform, B5 core chamber, chase corridor and final room; dark grey background, thin white wall outlines and corridor centrelines, rooms filled with desaturated colour blocks (amber for ear, blue-white for eye, grey-green for nose, dark red for mouth, pale grey elsewhere), abstract glyph symbols only; doors as short wall gaps, stairs as diagonal step symbols, maintenance shaft, lift and platform linked by red dashed lines; clean lines, generous whitespace, 16:9, straight top-down, no perspective; no legible text, no characters.
```

### Z01 起始房 ROOM（B1 · 107 號住宿房）

**定位**：B1 東翼住宿區最末一間；玩家開場生成於房內，第一間教學房。
**連接**
- 入口：無（開場生成）。
- 出口：北牆偏東橄欖綠漆鋼門，門向內開、貼東牆；出門即 Z02 宿舍走廊。門縫可見走廊水磨石地面與黃色引導線，以及盡頭冷白燈的一線光。
**空間與佈局**：東西 3.8 m × 南北 4.5 m × 層高 2.7 m。北牆為門牆，西牆床牆，南牆窗牆，東牆留白掛鉤牆；門在北牆東段，床貼西牆，窗在南牆居中。

```
          北牆（綠門偏東）
 西牆（床）            東牆（白牆＋掛鉤）
          南牆（封窗）
```

**四面牆**
- 北牆：下半 1.1 m 米白 15 cm 方磁磚（勾縫發黑、左下角水垢向上暈），上半粗糙混凝土；橄欖綠漆鋼門佔東段，木襯框磨損、黃銅把手偏舊、門底縫 2 cm 滲冷光；門西側牆皮一小片剝落露灰底；牆上一枚留白白色壓克力小方牌。
- 南牆：鋁框窗封死，百葉半垂，玻璃內層霧氣、外面純黑；窗下牆面潮痕由踢脚向上暈開；窗台一層灰與一只乾涸水杯圈。
- 東牆：混凝土，一只掛鉤掛舊外套與褪色識別證；牆面幾道指甲刮痕；靠近床頭處貼一張撕角紙張（三週目追加林雙便箋，一週目為空留白）。
- 西牆：床背牆；磁磚到腰、上半混凝土；床頭上方三道鉛筆身高刻線由矮到高，最上一道被橡皮擦過發糊；牆頂一條細裂痕由窗角斜延伸至門邊。
**天花**：混凝土板，一根保溫棉管沿南北走向，一只 T8 燈座無燈管、線頭垂落，天花一小片水漬暈開。
**地面**：磨損水磨石，灰底骨材斑點；床邊一雙拖鞋、床腳位置磨損發亮；門口一小團灰；東側散落兩頁紙與一只水杯。
**道具清單**
- 家具：鐵架單人床（灰白床墊、床單一角垂落、枕頭扁、床下露舊行李箱）、床頭矮櫃（抽屜拉壞一半）、翻倒摺疊椅。
- 容器雜物：舊皮革行李箱（皮帶綁著）、舊外套、識別證、玻璃水杯（半杯白水痕）、塑膠拖鞋、散落便箋。
- 電器：鎢絲檯燈（黃罩、開關線垂著）、天花空燈座。
**燈光**：檯燈暖黃 2700K 為主光，由床頭向床面與西牆鋪開；門縫冷白 4000K 一線補光，在地面拉出長條；角落壓暗；塵粒在燈光中浮動；無霧。
**氛圍與異象**：安靜；視覺化的水管咚聲來自走廊方向；三週目床頭便箋；四週目跳過此房。
**玩法掛點**：綠門＝互動教學；床頭留白小方牌；此房無怪物。
**延伸鏡頭**
1. 主景：站南牆窗下向北看，床在左、門在右，眼高 1.7 m，68 度。
2. 連接點：貼東牆從門縫看走廊，水磨石與盡頭燈光透入。
3. 牆面特寫：床頭刻線、檯燈與矮櫃，局部壓縮構圖。

**提示詞（中）**
```
場景「B1・107 號住宿房（起始房）」：精緻手工低模恐怖場景，塊面明確、轉角倒角、污漬以貼花表現；狹小宿舍房東西 3.8、南北 4.5、層高 2.7 公尺，第一人稱站在窗下偏門一側、眼高 1.7 公尺；西牆貼一張鐵架單人床，灰白床墊、床單一角垂落、枕頭扁、床下露出舊皮革行李箱以皮帶綁著，床頭矮櫃抽屜拉壞一半，櫃上一盞鎢絲小檯燈黃罩泛黃、開關線垂著，床上方牆面一枚留白白色小方牌；北牆下半米白 15 公分方磁磚、勾縫發黑、左下角水垢，上半粗糙混凝土，牆東段一扇橄欖綠漆鋼門，木襯框磨損、黃銅把手偏舊、門底縫 2 公分滲冷白走廊光，門西側牆皮一小片剝落；南牆鋁框窗封死、百葉半垂、玻璃霧氣、窗外純黑，窗下牆面潮痕向上暈；東牆混凝土，掛鉤掛舊外套與褪色識別證，牆面幾道指甲刮痕，近床頭貼一張撕角留白紙；西牆床頭上方三道鉛筆身高刻線由矮到高、最上一道發糊，牆頂一條細裂痕由窗角斜至門邊；天花混凝土板，一根保溫棉管南北走向，一只空 T8 燈座線頭垂落，天花一小片水漬；地面磨損水磨石灰底骨材斑點，床邊一雙拖鞋、床腳磨亮，門口一小團灰，東側散落兩頁紙與玻璃水杯；光只有檯燈暖黃 2700K 鋪開床面與西牆、門縫冷白 4000K 一線在地面拉長條，角落壓暗、塵粒浮動；鏡頭平視略偏左、16:9、68 度，綠門佔右三分之一、床與刻線佔左三分之二；不可讀文字、無人物、無多餘雜物。
```

**Prompt (EN)**
```
B1 dorm room 107, the starting room: refined low-poly horror, clear facets, beveled corners, grime as decals; a cramped 3.8 x 4.5 m room, 2.7 m ceiling, first-person eye height 1.7 m standing by the sealed window toward the door; against the west wall a steel-framed single bed, grey-white mattress, a folded sheet corner hanging, flattened pillow, an old leather suitcase strapped under the bed; a damaged half-open drawer of the nightstand beside it, a tungsten desk lamp with yellowed shade and dangling cord on top, a blank white plaque above the bed; north wall lower 1.1 m in 15 cm off-white tiles with blackened joints and water scale at the corner, rough concrete above, an olive-green painted steel door on the east section, worn wood trim, aged brass handle, a 2 cm slit of cold corridor light under the door, a small peeled patch of plaster beside it; south wall a sealed aluminium window with half-lowered blinds, fogged glass, pure black outside, damp marks rising beneath it; east wall concrete, a hook with an old coat and faded ID badge, nail scratches, a torn blank paper near the bedhead; three pencil height marks above the bedhead, the top one erased and smudged, a thin crack running from the window corner to the door; concrete ceiling with one insulation pipe running north-south, an empty T8 socket with dangling wire, a faint water stain; worn terrazzo floor with aggregate speckles, slippers by the bed, scuffed bed legs, a dust ball by the door, two loose pages and a glass of water on the east side; lit only by the warm 2700K lamp spreading over the bed and west wall, a 4000K slit of cold light stretching a strip along the floor, corners falling dark, dust floating; level camera slightly left, 16:9, 68 degrees, green door on the right third, bed and marks on the left; no legible text, no characters, uncluttered.
```

---

### Z02 B1 住宿區走廊

**定位**：B1 唯一橫向走廊，連接起始房、樓梯井、維修井缺口。
**連接**
- 入口：西端接 Z01 綠門。
- 出口：東端敞開梯口上 Z03 樓梯井。
- 側接：中段左牆 0.7 m 缺口 → Z06 維修井。
- 兩側共 12 扇房門（101–112），其中一扇半開、門內全黑。
**空間與佈局**：長 18 m、寬 2.3 m、層高 2.7 m，一點透視；房門間距 1.8 m，六扇一側；走廊軸線東西向。

```
 西端（Z01 綠門）
  ── 房門 ── 房門 ── 缺口（左牆） ── 房門 ── 房門 ── 東端梯口（Z03）
```

**四面牆**
- 北牆（一側房門）：離地 1.1 m 以下墨綠漆牆裙，腰線一道磨損黃色安全條，其上粗糙混凝土；牆裙有鞋印擦痕、拖把水痕；六扇同款鋼門，門上留白白色壓克力小方牌；第三扇半開、門內全黑。
- 南牆（另一側房門）：同款三段式牆面；中段牆皮剝落露灰白底層；對應缺口位置的牆面有一小片粉筆記號（模糊）。
- 東端牆：梯口敞開，黃色防滑條從梯口起步；牆上噴大號向上箭頭（模板噴漆、邊緣漏漆）。
- 缺口牆面（中段左牆）：0.7 m 寬缺口，牆皮整片剝落、鋼筋外露、內部漆黑；缺口邊緣噴模糊黑色模板字；邊緣抹灰碎屑堆在地面。
**天花**：裸露管線與六盞 T8 燈管；第三盞穩定閃爍、其餘熄滅；一隻積灰吊扇；電纜沿管纏繞。
**地面**：磨損水磨石帶黃色引導線；牆腳一圈擦黑；散落水桶、拖把車、椅腳壓痕；半開門前一小片暗痕。
**道具清單**
- 家具：翻倒水桶、拖把與水桶車、摺疊椅、洗衣推車、軟木佈告板（圖釘與褪色紙片）、牆掛滅火器、垃圾桶。
- 雜物：舊拖鞋、散落紙張、佈告板皮帶、推車上的塑膠袋。
**燈光**：走廊盡頭唯一亮燈冷白 4000K 為主光；第三盞燈管間歇閃光；兩側牆承接硬陰影；遠端沒入黑霧（0.05）；地面反光薄而長。
**氛圍與異象**：盡頭那盞燈忽明忽暗，熄滅瞬間閃現白色少女剪影 0.5 秒（異象變體）；水管滴答聲沿走廊迴響。
**玩法掛點**：缺口＝潛行教學；缺口進入後封死、後方漸黑。
**延伸鏡頭**
1. 主景：西端向東看，門框節奏成排，盡頭燈光收束。
2. 連接點：缺口正視，鋼筋與內部黑暗；地面碎屑。
3. 牆面特寫：墨綠牆裙、黃安全條與剝落牆皮的交接層。

**提示詞（中）**
```
場景「B1 住宿區走廊」：精緻手工低模恐怖場景，一點透視直視走廊深處；走廊長 18 公尺、寬 2.3 公尺、層高 2.7 公尺；兩側各六扇同款鋼門，門上留白白色壓克力小方牌，第三扇半開、門內全黑；牆面三段——離地 1.1 公尺以下墨綠漆牆裙、腰線一道磨損黃色安全條、其上粗糙混凝土；牆裙有鞋印擦痕、拖把水痕，門邊牆皮剝落露灰白底層；走廊中段左側牆一道 0.7 公尺寬缺口，牆皮整片剝落、鋼筋外露、內部漆黑，缺口邊緣噴模糊黑色模板字、地面堆抹灰碎屑；天花裸露管線與六盞 T8 燈管，只有第三盞在閃爍、其餘熄滅，一隻積灰吊扇、電纜沿管纏繞；地面磨損水磨石帶黃色引導線、牆腳擦黑，散落翻倒水桶、拖把與水桶車、摺疊椅、洗衣推車、軟木佈告板（圖釘與褪色紙片、字不可讀）、牆掛滅火器、垃圾桶、舊拖鞋；光為盡頭唯一亮燈冷白 4000K 主光與閃爍燈管間歇閃光，兩側硬陰影，遠處沒入黑霧，地面薄長反光；鏡頭 1.7 公尺高正對走廊軸線、16:9、68 度，門框形成節奏性框景；不可讀文字、無人物、地面有生活痕。
```

**Prompt (EN)**
```
B1 dormitory corridor: refined low-poly horror, one-point perspective down the hall; 18 m long, 2.3 m wide, 2.7 m ceiling; six identical steel doors per side with blank white acrylic name plates, the third ajar onto total darkness; walls in three bands - dark green wainscot below 1.1 m, a worn yellow safety stripe at waist, rough concrete above; shoe scuffs and mop streaks on the wainscot, peeled plaster by doors; halfway down the left wall a 0.7 m gap where plaster has sheared off, rebar exposed, blackness inside, blurred black stencil at the edge, plaster rubble on the floor; exposed conduits and six T8 tubes overhead, only the third flickering, the rest dead, a dusty ceiling fan, cable coiled along pipes; worn terrazzo with yellow guide line, grime along the base, a toppled bucket, mop and cart, folding chair, laundry trolley, cork noticeboard with pins and faded sheets, wall extinguisher, bin, old slippers; lit by the single cool 4000K tube at the far end plus intermittent flicker, hard shadows on both walls, distance swallowed by black fog, thin long floor reflection; eye height 1.7 m on axis, 16:9, 68 degrees, door frames giving rhythmic framing; no legible text, no characters, lived-in grime.
```

---

### Z03 B1 通往 B0 的折返樓梯井

**定位**：B1 走廊東端到 B0 門廳的垂直接口，遊戲第一段無縫上行教學。
**連接**
- 入口：下端 B1 梯口接 Z02 東端。
- 出口：上端平台門接 Z04 門廳。
**空間與佈局**：梯寬 1.6 m，兩段各 12 級，中間平台 2.4 × 2.4 m，淨高 3.0 m；混凝土現澆，折返方向先上北再折東。

```
 上端平台門 → Z04
   第二段梯
 平台
   第一段梯
 下端梯口 → Z02
```

**四面牆**
- 梯段牆：粗糙混凝土、模板接縫可見；每級踏步邊緣黃色防滑條，部分磨穿露黑；牆腳一片黑色鞋底擦痕由下往上漸淡。
- 平台牆：噴大號樓層字母與向上箭頭（模板噴漆、漏漆邊緣模糊）；一只配電箱門半開、內部斷路器；紅色應急燈嵌在牆上。
- 扶手側：不鏽鋼扶手，鏽斑、接頭鬆脫、扶手下方一道牆上排水槽。
- 井道內壁：可見梯井背面、吊架螺栓、一根貫通上下的導管；井道向下沒入黑霧。
**天花**：梯段上方混凝土斜板；平台頂一盞吊燈座（無燈管）；管線沿井道壁上行。
**地面**：踏步混凝土，邊緣磨圓；平台水磨石，一道油跡由梯口延伸至平台。
**道具清單**
- 家具雜物：配電箱、應急燈、滅火器、牆上舊拖把、平台角落遺棄紙箱、扶手掛鉤。
**燈光**：頂端平台門縫漏下一道冷白光，照亮上半段梯級與飄浮塵埃；下半段只有應急燈微紅；梯井底部全黑。
**氛圍與異象**：梯井迴音；腳步聲被放大；牆面擦痕暗示多次上來又下去。
**玩法掛點**：移動教學；上到 B0 發現出口全封，折返找缺口。
**延伸鏡頭**
1. 主景：下端仰視 15 度，梯級節奏向上收束。
2. 連接點：平台門縫，冷光切入梯井。
3. 牆面特寫：防滑條磨穿、鞋底擦痕與噴漆箭頭。

**提示詞（中）**
```
場景「B1 通往 B0 的折返樓梯井」：精緻手工低模恐怖場景；混凝土折返樓梯，梯寬 1.6 公尺，兩段各 12 級，中間平台 2.4 公尺見方，淨高 3 公尺；牆面粗糙混凝土、模板接縫可見，每級踏步邊緣黃色防滑條、部分磨穿露黑，牆腳黑色鞋底擦痕由下往上漸淡；平台牆噴大號樓層字母與向上箭頭、模板噴漆漏漆邊緣模糊，牆嵌一只配電箱門半開、內部斷路器，紅色應急燈；一側不鏽鋼扶手鏽斑、接頭鬆脫，扶手下方牆上排水槽；井道內壁可見吊架螺栓與一根貫通導管，梯井向下沒入黑霧；平台頂一只空吊燈座，管線沿壁上行；踏步混凝土邊緣磨圓，平台水磨石一道油跡由梯口延伸；頂端平台門縫漏下冷白光，照亮上半段梯級與塵埃，下半段只有應急燈微紅；鏡頭站在下端梯口、仰視 15 度、16:9、廣角 72 度，梯級節奏向上收束；不可讀文字、無人物。
```

**Prompt (EN)**
```
Stairwell B1 to B0: refined low-poly horror; cast-concrete switchback, 1.6 m wide, two flights of 12 steps, 2.4 m square landing, 3 m headroom; rough concrete walls with formwork seams, yellow anti-slip nosing on each step partly worn through to black, black shoe scuffs fading upward along the base; landing wall with large stencilled level letter and up-arrow, blurred paint run, a half-open distribution box with breakers, red emergency lamp; stainless handrail on one side with rust and loose joints, a drainage groove below it; shaft inner walls showing hanger bolts and one through conduit, sinking into black fog below; an empty ceiling socket at the landing, conduits climbing the wall; concrete steps worn round at edges, an oil trace on the terrazzo landing; a slit of cold white light from the top landing door lighting the upper flight and dust, lower flight only faint red emergency light; camera at the lower mouth looking up 15 degrees, 16:9, 72 degree wide lens, steps compressing upward; no legible text, no characters.
```

---

### Z04 B0 地面門廳（出口已封）

**定位**：地面層入口大廳；敘事核心——「出口不存在」的第一次確認。
**連接**
- 入口：西側平台門接 Z03。
- 出口：東側廊口接 Z05 迎賓走廊。
- 不可通：北側焊死鐵閘、卡死電梯。
**空間與佈局**：12 × 9 m，層高 4.2 m；櫃台中央偏南，閘機在東，石碑在北，電梯在西牆南段。

```
 北牆：石碑（開幕紀事）
 西牆：玻璃磚牆　　　　東牆：旋轉閘機 → Z05
 南牆：接待櫃台　　　　西南：卡死電梯
```

**四面牆**
- 北牆：混凝土，立黑色花崗岩碑，表面刻字只餘淺凹痕；碑前一束枯花與落葉；牆面一片舊公告欄（褪色紙片、字不可讀）。
- 西牆：整面濁白玻璃磚牆，磚內混濁、外部純黑；磚縫灰浆；靠近電梯處一段混凝土牆。
- 東牆：三桿旋轉閘機，鏽蝕，卡一張舊證件；閘機後封死鐵閘，鐵鍊纏繞、掛鎖、焊疤、殘留警示膠帶，閘後漆黑。
- 南牆：接待櫃台背牆，貼一張半褪色 A4 安全須知（字模糊）；牆腳一排插座與配電管。
**天花**：四盞防塵燈罩冷白應急燈，兩盞熄滅；天花吊裝風管與吊扇；格柵一處缺片。
**地面**：灰色水磨石，骨材斑點，黃色導盲線；一道拖行暗色痕通向鐵閘；櫃台前有一小片油污；玻璃磚前地面潮濕反光。
**道具清單**
- 家具：接待櫃台（人造石台面、霧白壓克力隔板、台上電話、空白訪客登記簿、翻頁日曆、原子筆）、三桿閘機、鐵閘與掛鎖、卡死電梯、黑色花崗岩碑、枯花束。
- 雜物：垃圾桶、拖把痕、遺落手套、滅火器。
**燈光**：兩盞冷白應急燈頂光為主，硬陰影；玻璃磚外無光；空氣懸浮塵與極淡霧；整體偏灰綠。
**氛圍與異象**：閘機卡著的舊證件暗示曾有人離開；電梯按鈕全滅；對向走廊方向燈光忽明忽暗。
**玩法掛點**：敘事揭示；無怪物。
**延伸鏡頭**
1. 主景：閘機前 4 m 平視偏右，鐵閘與電梯構成封閉構圖。
2. 連接點：東側廊口看向 Z05 燈箱排隊。
3. 牆面特寫：鐵閘鐵鍊、掛鎖與焊疤。

**提示詞（中）**
```
場景「B0 地面門廳（出口已封）」：精緻手工低模恐怖場景；大廳 12×9 公尺、層高 4.2 公尺；中央偏南接待櫃台，人造石台面、霧白壓克力隔板，台上電話、空白訪客登記簿、翻頁日曆與原子筆，櫃台背牆貼半褪色 A4 紙、字模糊；西側整面濁白玻璃磚牆，磚內混濁、外部純黑、磚縫灰浆，靠近電梯一段混凝土牆；東側三桿旋轉閘機鏽蝕、卡著一張舊證件，閘機後封死鐵閘，鐵鍊纏繞、掛鎖、焊疤、殘留警示膠帶，閘後漆黑；北牆黑色花崗岩碑，表面刻字只餘淺凹痕，碑前一束枯花與落葉，旁邊舊公告欄褪色紙片；西南不鏽鋼電梯門卡住半開、轎廂內黑、按鈕面板全不亮；天花四盞防塵燈罩冷白應急燈兩盞熄滅，吊裝風管與吊扇、格柵缺片；地面灰色水磨石灰底骨材斑點、黃色導盲線，一道拖行暗痕通向鐵閘，櫃台前一小片油污，玻璃磚前潮濕反光；空氣懸浮塵與極淡霧，整體偏灰綠；鏡頭站閘機前 4 公尺、平視偏右、16:9、70 度，鐵閘與電梯構成此路不通的封閉構圖；不可讀文字、無人物。
```

**Prompt (EN)**
```
B0 ground lobby, exits sealed: refined low-poly horror; 12 x 9 m hall, 4.2 m ceiling; off-centre reception counter south of middle with stone top, fogged acrylic screen, telephone, blank visitor ledger, flip calendar, pen; half-faded A4 safety notice on the back wall, illegible; the whole west wall milky glass block, murky inside, pure black outside, grey mortar joints, a concrete stretch by the elevator; east side a three-arm rusted turnstile with an old ID card jammed in it, behind it a welded-shut gate with wrapped chain, padlock, weld beads, leftover warning tape, blackness beyond; north wall a black granite stele with only shallow carved hollows, a dead flower bouquet and fallen leaves before it, an old bulletin board with faded sheets; south-west stainless elevator doors stuck half open onto a dark car, button panel dead; four dust-shaded emergency lamps on the ceiling, two dead, suspended duct and fan, missing grille panel; grey terrazzo with aggregate speckles, yellow tactile line, a long dark drag mark toward the gate, a small oil patch before the counter, damp reflective floor by the glass block; floating dust and faint mist, overall grey-green; camera four metres before the turnstile, level, offset right, 16:9, 70 degrees, gate and elevator framing a dead end; no legible text, no characters.
```

---

### Z05 B0 迎賓走廊（燈廊）

**定位**：門廳到外部焊死門的窄長燈廊，出口無路的第二次確認。
**連接**
- 入口：西側廊口接 Z04。
- 出口：東端焊死門，不可通。
**空間與佈局**：長 22 m、寬 2.0 m、層高 3.0 m；燈箱與展示櫃交錯排布於兩側；單排吊燈沿軸線。

```
 Z04 廊口
  ─ 燈箱 ─ 展示櫃 ─ 燈箱 ─ 展示櫃 ─ 燈箱 ─ 焊死門
```

**四面牆**
- 北牆：米白舊磁磚 15 cm 方磚、勾縫發黑、局部空鼓脫落；夾混凝土段與水平線槽；三座展示燈箱等距嵌入，箱內失焦老照片與人形剪影。
- 南牆：同款磁磚；兩座玻璃展示櫃凸出牆面，櫃內標本罐液體泛黃、標籤模糊；牆面一截褪色色帶。
- 東端牆：焊死門，焊疤、警示膠帶、門把已拆除；門前地面兩只空紙箱。
- 線槽：水平電線槽沿腰線貫穿，接頭處膠布纏繞。
**天花**：六盞吊燈，前五盞熄滅、最末一盞亮，燈罩積灰；吊線長短不一；天花一處水管結露。
**地面**：打蠟深綠水磨石，反射唯一亮燈成長條光斑；地面有輪椅或推車的弧形壓痕；牆腳潮痕。
**道具清單**
- 家具：六座展示燈箱、兩座玻璃展示櫃、標本罐、空紙箱、拖把、牆掛圖形箭頭牌。
**燈光**：只有最末吊燈暖白；地面長條反射；霧略濃（0.06），越往盡頭越黑；其餘燈箱內部無光。
**氛圍與異象**：燈滅瞬間閃現白色少女剪影（可選變體）；燈箱老照片全數失焦，只剩人形輪廓。
**玩法掛點**：環境敘事；無怪物。
**延伸鏡頭**
1. 主景：西端向東，唯一燈泡居中偏上，走廊收束於焊死門。
2. 連接點：焊死門特寫，焊疤與拆除門把的缺口。
3. 牆面特寫：展示櫃標本罐與磁磚空鼓邊。

**提示詞（中）**
```
場景「B0 迎賓走廊（燈廊）」：精緻手工低模恐怖場景；窄長走廊 22 公尺、寬 2.0 公尺、層高 3.0 公尺，一點透視；兩側間隔排布六座展示燈箱，前五座燈熄、箱內失焦實驗室老照片與人形剪影不可辨，兩座玻璃展示櫃凸出牆面、櫃內玻璃標本罐液體泛黃、標籤模糊；牆面米白舊磁磚 15 公分方磚、勾縫發黑、局部空鼓脫落，展示區之間夾混凝土段與水平線槽，腰線水平電線槽接頭膠布纏繞；天花六盞吊燈、前五盞熄滅、只有最末一盞亮、燈罩積灰、吊線長短不一，天花一處水管結露；地面打蠟深綠水磨石反射唯一亮燈成長條光斑，弧形壓痕與牆腳潮痕；東端焊死門，焊疤、殘留警示膠帶、門把已拆除，門前兩只空紙箱；只有那盞燈的暖白與四周黑，霧略濃；鏡頭 1.7 公尺正對軸線、16:9、66 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B0 welcome corridor, the lamp gallery: refined low-poly horror; a narrow 22 m hall, 2.0 m wide, 3.0 m ceiling, one-point perspective; six display light boxes alternate with two projecting glass vitrines along the walls, the first five boxes dead, interiors holding out-of-focus old lab photos and human silhouettes; vitrines contain specimen jars with yellowed liquid and blurred labels; walls of old off-white 15 cm tiles, blackened joints, hollow peeling patches, concrete bands and horizontal conduit between bays, taped joints at waist level; six pendant lamps overhead, five dead, only the last burning, dusty shade, uneven drop, one dripping pipe; polished dark green terrazzo reflecting the single bulb into a long streak, curved trolley marks and damp base marks; far end a welded-shut door with weld beads, leftover tape, handle removed, two empty crates before it; only the warm bulb and surrounding black, slightly heavier fog; eye height 1.7 m on axis, 16:9, 66 degrees; no legible text, no characters.
```

---

### Z06 維修井（牆中缺口後方）

**定位**：B1 到 B2 的秘密垂直通道；潛行教學段。
**連接**
- 入口：Z02 中段缺口（進入後缺口封死、後方漸黑）。
- 出口：垂直爬梯下至 B2，接 Z07 南側窄維修門。
**空間與佈局**：通道寬 1.1 m、長 6 m、層高 2.4 m；終端爬梯井直下 4 m 到 B2。

```
 缺口（身後漸黑）
 通道 1.1 m 寬
 爬梯井 ↓ 4 m
 窄維修門 → Z07
```

**四面牆**
- 左牆：混凝土與保溫棉包覆蒸氣管交錯；棉布發黃、鐵絲網外露、管壁結露滴水；一只紅色閥門。
- 右牆：混凝土，纏繞電纜與膠布接頭；貼一張褪色配管圖貼紙（線條不可讀）；一只電纜盤掛鉤。
- 通道端牆：爬梯嵌入，梯級鏽、梯腳濕滑；井道壁混凝土，導軌與支架。
- 缺口邊牆：抹灰碎屑、外露鋼筋、邊緣模板噴黑字。
**天花**：低壓混凝土板，一根粗保溫管沿通道走向；工作燈掛鉤吊在天花。
**地面**：鋼格柵，格柵下全黑可見管線；格柵鏽、積水淺窪；散落螺栓與一只遺棄手套。
**道具清單**
- 家具雜物：黃色工作燈（掛鉤、燈罩蜘蛛網）、爬梯、閥門扳手、散落螺栓、遺棄手套、電纜盤、保溫管與閥門。
**燈光**：唯一光源掛鉤工作燈黃光 3000K，只照亮方圓 2 m；爬梯井下方一點來自 B2 的暖光；水氣與霧貼地。
**氛圍與異象**：滴水聲；身後缺口邊緣越來越暗；通道內有舊拖行痕通向爬梯。
**玩法掛點**：潛行教學；此後無回頭路。
**延伸鏡頭**
1. 主景：入口內側略低頭看爬梯，78 度廣角。
2. 連接點：井道仰視，上方工作燈、下方黑洞。
3. 牆面特寫：保溫棉鐵絲網、閥門與結露。

**提示詞（中）**
```
場景「B1 走廊牆中缺口通往的維修井」：精緻手工低模恐怖場景；寬 1.1、長 6、淨高 2.4 公尺的狹窄維修通道；地面鋼格柵、格柵下全黑可見管線、格柵鏽、積水淺窪；左牆混凝土與保溫棉包覆蒸氣管交錯，棉布發黃、鐵絲網外露、管壁結露滴水，一只紅色閥門；右牆混凝土，纏繞電纜與膠布接頭，貼一張褪色配管圖貼紙線條不可讀，一只電纜盤掛鉤；通道端牆垂直爬梯嵌入，梯級鏽、梯腳濕滑，井道壁混凝土、導軌與支架；缺口邊牆抹灰碎屑、外露鋼筋、邊緣模板噴黑字；天花低壓混凝土板，一根粗保溫管走向，工作燈掛鉤吊著；頭頂工作燈黃光 3000K、燈罩蜘蛛網，只照亮方圓 2 公尺，爬梯井下方一點來自 B2 的暖黃；地面散落螺栓、一只遺棄手套；身後缺口邊緣正在變暗、鋼筋剪影；水氣霧氣貼地；鏡頭站通道入口內側、略低頭看向爬梯、16:9、78 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
Maintenance shaft behind the wall gap: refined low-poly horror; a tight service passage 1.1 m wide, 6 m long, 2.4 m high; steel grating floor, black below with pipes visible, rusted grating, shallow puddles; left wall alternating concrete and lagged steam pipe with yellowed insulation, exposed wire mesh, dripping condensation, one red valve; right wall concrete with coiled cable and taped joints, a faded illegible pipe diagram sticker, a cable-spool hook; end wall with an embedded vertical ladder, rusted rungs, slippery feet, concrete shaft wall with guide rails and brackets; gap-edge plaster rubble, exposed rebar, black stencil marks; low concrete ceiling with one thick insulation pipe, a work lamp hanging from a hook; the lamp 3000K amber, cobwebbed shade, lighting only a two-metre circle, a faint warm glow from B2 deep in the shaft; scattered bolts, an abandoned glove; the gap behind dimming, rebar silhouetted; damp fog lying low; camera just inside the passage looking down toward the ladder, 16:9, 78 degree wide lens; no legible text, no characters.
```

---

### Z07 B2 地下檔案室主廳（耳關卡）

**定位**：B2 核心大廳，耳關卡的探索與解謎主場。
**連接**
- 入口：南側窄維修門接 Z06 維修井。
- 出口：東側六位密碼合金門 → Z10 貨梯。
- 側接：北側半開木門 → Z09 監聽室；西半為 Z08 櫃間狹道與躲藏櫃。
**空間與佈局**：16 × 14 m，層高 4.0 m；4×3 共十二座檔案櫃排成三列縱陣，櫃間走道 1.2 m；密碼機在南側走道口，合金門在東牆中段。

```
 北牆：監聽室門（Z09）
 西半：櫃間狹道（Z08）   東牆：合金門 → Z10
 南牆：維修門（Z06）　　中央：密碼輸入機
```

**四面牆**
- 北牆：混凝土，半開木門通向監聽室；門面貼吸音棉、把手鏽；門兩側牆上掛耳機與耳麥架；牆腳一排插座。
- 東牆：厚重六位密碼合金門，圓形轉盤與數字鍵盤，六個密碼位指示燈三亮三暗；門框黃黑警示條；門旁配電箱與滅火器。
- 西牆：檔案櫃陣靠西牆排開；牆面貼紅藍黃三道寬膠帶劃分檔案區，膠帶邊緣起翹、手寫區號磨掉；牆上老式圓形掛鐘指針停在 11:47。
- 南牆：窄維修門（自 Z06）；牆上一塊圖形化「保持安靜」掛牌；牆腳鏽水痕一道。
**天花**：兩排 T8 燈管，左排兩盞熄滅、右排一盞閃爍；格柵天花一處缺片；吊裝走線槽與消防管；吊扇一只。
**地面**：水磨石，磨損白色導引箭頭指向合金門；散落紙箱、推車輪壓痕；牆腳一圈擦黑；門前一小片磨亮區。
**道具清單**
- 家具：十二座金屬檔案櫃（2.0 m 高、十五層抽屜、把手磨亮、櫃頂積灰、留白編號牌）、密碼輸入機（斜面金屬台、六個數字輪、確認鍵、撕角紙條）、獨輪推車、階梯凳、落地扇、打卡鐘。
- 容器雜物：散落紙箱、一疊待歸檔文件、捲起的布簾、水桶、滅火器、掛牆耳機。
**燈光**：天花兩排冷白 4200K 為主光；合金門縫透出墨綠輔光；濃霧（0.055）讓最深處櫃陣沒入黑暗；接觸陰影落在櫃底。
**氛圍與異象**：某一格抽屜自行彈開又闔上（伴翻紙聲）；櫃頂一團灰絨毛球（一週目耳吉祥物，可選）；紙張潮味。
**玩法掛點**：耳巡邏環繞櫃陣；密碼紙撿取點；六位密碼反饋亮燈。
**延伸鏡頭**
1. 主景：南端走道口平視略仰，櫃陣透視節奏強烈。
2. 連接點：密碼機＋合金門同框，三亮三暗指示燈。
3. 牆面特寫：三色膠帶分區、掛鐘與櫃背板鏽斑。

**提示詞（中）**
```
場景「B2 地下檔案室主廳」：精緻手工低模恐怖場景；大空間 16×14 公尺、層高 4.0 公尺；十二座金屬檔案櫃排成 4×3 三列縱陣，每櫃 2.0 公尺高、十五層抽屜、把手磨亮、櫃頂積灰、編號牌留白，櫃間走道 1.2 公尺；東牆一道六位密碼合金門，厚重鋼面、圓形轉盤與數字鍵盤、六個指示燈三亮三暗、門框黃黑警示條；南側走道口一台密碼輸入機，斜面金屬台、六個數字輪、確認鍵、旁邊一張撕角紙條；北側半開木門門內透出儀表綠光，門面貼吸音棉、把手鏽；南牆一道窄維修門；牆面粗糙混凝土，貼紅藍黃三道寬膠帶劃分檔案區、膠帶邊緣起翹、手寫區號磨掉，牆上老式圓形掛鐘指針停在 11:47、一塊圖形化保持安靜掛牌、牆腳鏽水痕；天花兩排 T8 燈管冷白 4200K，左排兩盞熄、右排一盞閃爍，格柵缺片、吊裝走線槽與消防管、吊扇一只；地面水磨石帶磨損白色導引箭頭指向合金門，散落紙箱、推車壓痕、階梯凳、落地扇、打卡鐘、滅火器與一疊待歸檔文件；合金門縫透出墨綠輔光，濃霧讓最深處櫃陣沒入黑暗；鏡頭站南端走道口、平視略仰、16:9、70 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B2 archive hall, the ear level: refined low-poly horror; 16 x 14 m, 4.0 m ceiling; twelve steel cabinets in a 4 x 3 three-row array, each 2.0 m tall with fifteen drawers, polished handles, dusty tops, blank number plates, aisles 1.2 m wide; on the east wall a heavy six-digit alloy door with circular dial and keypad, six indicator lamps lit three and dark three, yellow-black frame strip; at the south aisle mouth a keypad console with slanted steel top, six number wheels, confirm key, a torn note; a half-open north wooden door leaking instrument-green light, acoustic foam on its face, rusted handle; a narrow service door in the south wall; rough concrete walls marked with red, blue and yellow wide tapes dividing sections, edges curling, stencilled numbers worn away, an old round clock stopped at 11:47, a graphic quiet sign, rust water stain at base; two rows of cool 4200K T8 tubes, two dead left, one flickering right, missing grille panel, suspended raceway and fire pipe, one fan; terrazzo floor with faded white arrows to the alloy door, scattered cartons, trolley marks, step stool, floor fan, punch clock, extinguisher, a stack of unfiled documents; green fill from the door seam, heavy fog swallowing the deepest cabinets; camera at the south aisle mouth, level and slightly up, 16:9, 70 degrees; no legible text, no characters.
```

---

### Z08 B2 檔案櫃陣狹道與躲藏櫃

**定位**：Z07 西半部的櫃間迷宮，耳關卡主要躲藏區。
**連接**：內部區域，不設獨立出入口；北端繞回主廳走道。
**空間與佈局**：兩排檔案櫃之間 1.2 m 寬走道，長 8 m；走道中段右側嵌 2.2 m 高鋼製躲藏櫃。

```
 主廳走道 ← 走道 1.2 m → 躲藏櫃（右）
```

**四面牆**
- 左櫃背板：混凝土，抽屜背面鏽斑與膠帶殘膠；一張點檢表（表格與勾選格、字不可讀）。
- 右櫃背板：同款；躲藏櫃格柵門、內掛舊外套與鉤子、櫃內黑。
- 走道盡頭牆：一小片褪色粉筆人形輪廓；牆腳潮痕。
- 櫃頂：積灰、一只紙盒、散落文件夾。
**天花**：櫃頂上方低壓天花，裸露電纜束；一盞燈管在櫃間上方熄滅。
**地面**：水磨石，散落檔案紙；滾落手電筒（未開）；拖把與水桶；腳印磨亮區。
**道具清單**
- 家具：半開櫃門、拉出抽屜、鋼製躲藏櫃、舊外套、鉤子、紙盒。
- 雜物：散落檔案紙、手電筒、拖把、水桶、文件夾。
**燈光**：幾乎無光；只有走道盡頭溢出一線冷白與地面反光；霧貼地（0.05）。
**氛圍與異象**：櫃內聽見自己呼吸；抽屜縫隙透出紙張白；躲藏櫃重擊後眩暈（玩法）。
**玩法掛點**：主要躲避點；密碼紙與穆聞日記撿取點。
**延伸鏡頭**
1. 主景：蹲低 1.1 m 沿狹道看向盡頭光。
2. 連接點：躲藏櫃內部視角，格柵外透光、外套剪影。
3. 牆面特寫：抽屜拉手、鏽背板與點檢表。

**提示詞（中）**
```
場景「B2 檔案櫃陣狹道與躲藏櫃」：精緻手工低模恐怖場景；兩排金屬檔案櫃之間 1.2 公尺寬、長 8 公尺走道；左側櫃門半開、抽屜拉出、紙張散落，背板混凝土帶鏽斑與膠帶殘膠、貼一張點檢表表格勾選格不可讀；右側嵌一座 2.2 公尺高鋼製躲藏櫃，格柵門、內掛舊外套與鉤子、櫃內全黑；走道盡頭牆一小片褪色粉筆人形輪廓、牆腳潮痕；櫃頂積灰、一只紙盒與散落文件夾；天花低壓、裸露電纜束，櫃間上方一盞熄滅燈管；地面水磨石散落檔案紙、一只滾落未開手電筒、拖把與水桶、腳印磨亮區；光只有走道盡頭溢出一線冷白與地面反光，主體壓暗、霧貼地；鏡頭蹲低 1.1 公尺沿狹道看向盡頭光、16:9、74 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B2 aisle between cabinets and hiding locker: refined low-poly horror; a 1.2 m wide, 8 m long aisle between two steel cabinet rows; left cabinet door ajar, a drawer pulled out, papers spilled, concrete back panel with rust and tape residue, an illegible checklist of ticks; on the right a 2.2 m steel hiding locker with grille door, old coat and hook inside, blackness within; end wall with a faded chalk body outline, damp base marks; dusty cabinet tops with a paper box and loose folders; low ceiling, exposed cable bundle, one dead tube above the aisle; terrazzo floor scattered with document sheets, a dropped unlit torch, mop and bucket, scuffed footprints; light only from a sliver of cool white at the far end and floor reflection, the rest crushed dark, low fog; camera crouched 1.1 m looking down the aisle toward the light, 16:9, 74 degrees; no legible text, no characters.
```

---

### Z09 B2 監聽室

**定位**：穆聞的監聽室，耳關卡文件與氛圍補給點。
**連接**
- 入口：Z07 北側半開木門；單一出口回主廳。
- 側窗：南牆大玻璃窗可俯瞰檔案室。
**空間與佈局**：6 × 5 m，層高 2.8 m；北牆磁帶機排，東牆吸音棉，南牆玻璃窗，西側操作台與麥克風架。

```
 北牆：磁帶機排
 東牆：吸音棉　　　　西側：操作台＋麥克風架
 南牆：玻璃窗 → 檔案室
```

**四面牆**
- 北牆：八台 reel-to-reel 磁帶機排，盤面 25 cm、磁帶半捲、指示燈綠；下方金屬操作台與耳機掛架。
- 東牆：深灰蛋格吸音棉，局部凹陷、邊緣翹起；掛耳蝸解剖線稿圖（無文字）。
- 南牆：大玻璃窗朝檔案室，窗面霧氣與手印；窗下窗台擺舊耳機與線。
- 西牆：麥克風陣列架三支指向性麥克風；示波器與頻譜分析儀；接線盤滿是跳線。
**天花**：混凝土板，吸音棉局部貼頂；吊扇一只；走線槽沿牆頂。
**地面**：深色橡膠墊，邊緣磨捲；散落線纜；椅腳壓痕。
**道具清單**
- 家具：八台磁帶機、六副耳機、示波器、頻譜儀、三支麥克風、接線盤跳線、金屬操作椅、檯燈。
- 雜物：馬克杯與冷茶、攤開筆記本、舊耳溫儀器、磁帶盒堆、耳機線。
**燈光**：螢幕綠光為主光；檯燈暖黃補光，房間被兩種光切成兩半；霧薄。
**氛圍與異象**：磁帶機盤面緩慢空轉；一團灰絨毛球棲在機頂（可選）；牆上線稿暗示感官主題。
**玩法掛點**：穆聞日記與聽覺日誌撿取點；無怪物駐守。
**延伸鏡頭**
1. 主景：門內 2 m 平視略俯 8 度，磁帶機牆正面。
2. 連接點：玻璃窗反拍，窗外檔案室虛焦。
3. 牆面特寫：蛋格棉凹陷與磁帶盤面綠光。

**提示詞（中）**
```
場景「B2 監聽室」：精緻手工低模恐怖場景；小房 6×5 公尺、層高 2.8 公尺；北牆一整排八台 reel-to-reel 磁帶機，盤面直徑 25 公分、磁帶半捲、指示燈綠，下方金屬操作台與耳機掛架六副耳機線纏繞；東牆深灰蛋格吸音棉局部凹陷、邊緣翹起，牆上耳蝸解剖線稿圖無文字；南牆大玻璃窗朝檔案室，窗面霧氣與手印，窗台舊耳機與線；西側三支指向性麥克風、示波器與頻譜分析儀螢幕綠線波動、接線盤滿是跳線；天花混凝土板局部吸音棉、吊扇一只、走線槽沿頂；地面深色橡膠墊邊緣磨捲、散落線纜與椅腳壓痕；桌上檯燈暖黃、馬克杯與冷茶、攤開筆記本字不可讀、舊耳溫儀器、磁帶盒堆；光以螢幕綠光為主、檯燈暖黃補光，房間被切成兩半；鏡頭站門內 2 公尺、平視略俯 8 度、16:9、68 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B2 listening room: refined low-poly horror; a 6 x 5 m room, 2.8 m ceiling; the north wall a bank of eight reel-to-reel tape machines, 25 cm reels, tape half wound, green indicator lamps, steel console and headphone rack below with six tangled pairs; east wall dark grey egg-crate foam, dented and peeling, an anatomical cochlea line drawing without text; south wall a large window onto the archive, fogged glass with handprints, old headphones and cord on the sill; west side three directional microphones, oscilloscope and spectrum analyser with green traces, patch bay dense with jumpers; concrete ceiling with partial foam, one fan, raceway along top; dark rubber matting curled at edges, loose cables, chair marks; a warm desk lamp, mug of cold tea, open illegible notebook, old aural thermometer, tape boxes; lit mainly by monitor green with warm lamp fill, splitting the room in two; camera two metres inside the door, level, tilted down 8 degrees, 16:9, 68 degrees; no legible text, no characters.
```

---

### Z10 B2 通往 B3 的貨梯與井道

**定位**：B2 到 B3 的垂直過場接口。
**連接**
- 入口：Z07 東側合金門。
- 出口：鐵籠貨梯下降至 B3，接 Z11 長廊起點。
**空間與佈局**：轎廂 2.4 × 2.0 m；井道上下貫通，導軌與配重可見。

```
 合金門 → 電梯口 → 鐵籠轎廂 → 井道 ↓ B3
```

**四面牆**
- 電梯口前牆：混凝土地面，牆上噴模糊樓層字母與黑色箭頭；配電箱與滅火器。
- 轎廂壁：鋼板拼接，鉚釘可見；牆面油痕與鏽；一面貼圖形化載重牌。
- 井道壁：混凝土、導軌、配重鋼索、液壓油管；井道深處一點紅光。
- 拉閘門：鋼絲網與鏽蝕鋼框，拉軌卡頓。
**天花**：轎廂內一只黃色防爆燈泡；井道頂鋼梁與吊裝鏈條。
**地面**：轎廂鋼板地板油痕；電梯口水磨石；地面液壓油窪。
**道具清單**
- 家具雜物：鐵籠拉閘門、防爆燈泡、樓層按鈕面板（B2 亮紅）、配重鋼索、油管、遺棄工具箱、滅火器。
**燈光**：轎廂暖黃主光；井道深處一點紅光；霧沿井道上升。
**氛圍與異象**：井道迴響；鋼索細微張力聲；按鈕其餘樓層全滅。
**玩法掛點**：過場；密碼門是 B2 出口門檻。
**延伸鏡頭**
1. 主景：電梯口外 3 m 平視，鐵籠閘門半開成框景。
2. 連接點：井道俯視，導軌配重消失在黑。
3. 牆面特寫：按鈕面板與轎廂鋼板鉚釘。

**提示詞（中）**
```
場景「B2 通往 B3 的貨梯與井道」：精緻手工低模恐怖場景；鐵籠式貨梯，拉閘門鋼絲網與鏽蝕鋼框，轎廂 2.4×2.0 公尺；轎廂鋼板拼接牆面鉚釘可見、油痕與鏽，一面圖形化載重牌；轎廂內一只黃色防爆燈泡、鋼板地板油痕、操作面板四個樓層按鈕 B2 亮紅其餘不亮；井道混凝土壁、導軌、配重鋼索、液壓油管與地面油窪，深處一點紅光；電梯口前混凝土地面，牆上噴模糊樓層字母與黑色箭頭、配電箱與滅火器；井道頂鋼梁與吊裝鏈條；光為轎廂暖黃主光與井道深處紅光，霧沿井道上升；鏡頭站電梯口外 3 公尺、平視、16:9、72 度，鐵籠閘門半開形成框景；不可讀文字、無人物。
```

**Prompt (EN)**
```
Freight lift B2 to B3: refined low-poly horror; a cage goods lift with wire-mesh rusted frame gate, car 2.4 x 2.0 m; car walls of riveted steel plate with oil stains and rust, a graphic load-rating plate; inside a yellow explosion-proof bulb, steel plate floor with oil marks, four-level button panel with B2 lit red, rest dead; shaft concrete walls, guide rails, counterweight ropes, hydraulic lines and an oil puddle, one red glow deep below; concrete apron outside with blurred level lettering and black arrow, distribution box and extinguisher; steel beams and suspension chains at shaft top; warm car light as key, red glow deep in shaft, fog rising along the shaft; camera three metres outside the landing, level, 16:9, 72 degrees, half-open grille framing the shot; no legible text, no characters.
```

---

### Z11 B3 視覺監控長廊（眼關卡）

**定位**：B3 主長廊，眼關卡視線潛行主場。
**連接**
- 入口：貨梯出來即長廊起點。
- 出口：末端接 Z14 氣密艙。
- 側接：中段側門 → Z13 監控中心；每 6 m 一處暗凹室 Z12。
**空間與佈局**：長 30 m、寬 3.0 m、層高 3.4 m；兩側牆每 4 m 嵌一顆眼球，共八顆；暗凹室 2 × 2 m。

```
 貨梯起點
  ─ 眼球 ─ 凹室 ─ 眼球 ─ 側門(Z13) ─ 眼球 ─ 凹室 ─ 眼球 ─ 末端(Z14)
```

**四面牆**
- 北牆：冷灰藍混凝土，水平線槽貫穿；白色小方形編號貼紙（字模糊）；局部牆皮剝落；四顆嵌牆眼球等距。
- 南牆：同款；四顆眼球；凹室敞口嵌入牆面。
- 凹室內壁：全黑混凝土；斷路器箱輪流嵌入。
- 線槽牆：電纜沿腰線走向，接頭膠布。
**天花**：吊掛滑軌與纏繞電纜；四盞防爆燈兩盞亮；格柵一處缺片。
**地面**：深灰環氧地坪薄反光；一道紅色警戒線；凹室口外有磨亮腳印區。
**道具清單**
- 家具：八顆嵌牆眼球（直徑 0.5 m、充血、虹膜藍灰、金屬環眼瞼與支架、濕潤高光、部分眼瞼半閉）、滅火器、牆掛線槽。
- 雜物：散落螺絲、碎玻璃片、凹室工具箱。
**燈光**：眼球投射 45 度淡藍白光錐為主要光源，光束中可見塵埃；明暗切塊構圖；霧中等（0.06）。
**氛圍與異象**：所有眼球瞳孔同時轉向玩家 0.5 秒；光錐周期性掃掠 ±20°／1.2 s。
**玩法掛點**：警惕值系統；暗區消退；三週目移動即累積。
**延伸鏡頭**
1. 主景：起點平視軸線，光錐一層層往深處疊。
2. 連接點：側門看向監控中心 CRT 藍白光。
3. 牆面特寫：單顆眼球眼瞼支架與濕潤高光。

**提示詞（中）**
```
場景「B3 視覺監控長廊」：精緻手工低模恐怖場景；走廊長 30 公尺、寬 3.0 公尺、層高 3.4 公尺，一點透視；兩側牆每隔 4 公尺嵌一顆巨大眼球，直徑 0.5 公尺、球體充血、虹膜藍灰、金屬環形眼瞼與支架、表面濕潤高光、部分眼瞼半閉，共八顆；每顆投射一道 45 度淡藍白錐形光束掃掠走廊，光束中可見塵埃；牆面冷灰藍混凝土、水平線槽貫穿、白色小方形編號貼紙字跡模糊、局部牆皮剝落；天花吊掛滑軌與纏繞電纜、四盞防爆燈兩盞亮、格柵缺片；地面深灰環氧地坪薄反光、一道紅色警戒線、凹室口外磨亮腳印區；側牆每 6 公尺一個 2×2 公尺暗凹室，凹室內全黑只餘門縫光；光錐與暗區明暗切塊是主構圖；鏡頭站長廊起點、平視軸線、16:9、66 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B3 surveillance corridor, the eye level: refined low-poly horror; a 30 m hall, 3.0 m wide, 3.4 m ceiling, one-point perspective; every four metres a giant eyeball set into both walls - 0.5 m sphere, bloodshot, blue-grey iris, metal ring eyelid and bracket, wet highlight, some lids half closed, eight in total; each casts a 45 degree pale blue-white cone sweeping the corridor, dust visible inside; cold grey-blue concrete walls with continuous horizontal conduit, small white square stickers with illegible numbers, peeled patches; ceiling cable trays and coiled wiring, four explosion-proof lamps two lit, missing grille; dark grey epoxy floor with soft sheen, a red warning line, scuffed footprints outside alcoves; every six metres a 2 x 2 m dark alcove, pitch black but for a sliver of light; the hard-edge rhythm of cones and darkness is the main composition; camera at the start on axis, 16:9, 66 degrees; no legible text, no characters.
```

---

### Z12 B3 監控長廊的暗區凹室

**定位**：Z11 側牆的躲避暗區，三處同款。
**連接**：嵌在長廊側牆，敞開進出，無獨立門。
**空間與佈局**：2 × 2 m，層高 2.6 m；三面牆一面敞口。

```
 長廊光錐邊緣 ─ 凹室口 ─ 斷路器箱
```

**四面牆**
- 內側牆：混凝土，一只掀開的斷路器箱，金屬蓋掀開、斷路器排、電纜盤掛鉤、膠布接頭。
- 側牆：貼一張模糊配電迴路圖（線條與編號不可讀）。
- 敞口牆：牆面與長廊同材質，門口無門框。
- 牆腳：一圈擦黑；散落螺絲與保險絲。
**天花**：低壓混凝土板，一只電纜引入孔。
**地面**：環氧地坪，積塵腳印；一只滅火器、鐵工具箱。
**道具清單**
- 家具雜物：斷路器箱、電纜盤、滅火器、鐵工具箱、散落螺絲保險絲、舊手電筒。
**燈光**：凹室內幾乎全黑；敞口外光錐邊緣切進約 30 cm，硬邊亮帶。
**氛圍與異象**：靜止時警惕值消退；三週目起暗區亦緩慢累積。
**玩法掛點**：躲避光錐、消退警惕值。
**延伸鏡頭**
1. 主景：凹室內向門外拍，亮帶切割黑暗。
2. 連接點：長廊側看凹室敞口。
3. 牆面特寫：斷路器箱與膠布接頭。

**提示詞（中）**
```
場景「B3 監控長廊的暗區凹室」：精緻手工低模恐怖場景；2×2 公尺凹室、層高 2.6 公尺，三面牆一面敞口、幾乎全黑；牆面混凝土，一只掀開的斷路器箱金屬蓋掀開、內部斷路器排與電纜盤掛鉤、膠布接頭；側牆貼一張模糊配電迴路圖線條編號不可讀；牆腳一圈擦黑，地面環氧地坪積塵腳印，一只滅火器、鐵工具箱、散落螺絲與保險絲、舊手電筒；敞口外是長廊藍白光錐邊緣，光切進凹室約 30 公分、形成硬邊亮帶；天花低壓板一只電纜引入孔；鏡頭站凹室內向門外拍、16:9、76 度、低照度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B3 dark alcove off the corridor: refined low-poly horror; a 2 x 2 m recess, 2.6 m high, three walls and one open side, nearly pitch black; concrete walls, an opened breaker box with lid swung aside, breaker rows, cable-spool hook, taped joints; a blurred distribution diagram on the side wall, illegible lines and numbers; grime around the base, dusty footprints on the epoxy floor, extinguisher, steel tool case, scattered screws and fuses, old torch; outside the opening the edge of a blue-white light cone slices 30 cm in, a hard bright band; low ceiling with one cable entry; camera inside looking out, 16:9, 76 degrees, low light; no legible text, no characters.
```

---

### Z13 B3 監控中心

**定位**：長廊中段側門後的控制室，龔瞻文件與彩蛋點。
**連接**
- 入口：Z11 中段側門（貼吸音棉隔音門）。
- 出口：同門回長廊；室內有 B3→B4 氣密艙控制開關（敘事用）。
**空間與佈局**：8 × 6 m，層高 3.0 m；西牆 4×3 共十二台 CRT 電視牆；長操作台橫在室內中段。

```
 北牆：門 → Z11
 西牆：CRT 電視牆　　　　東牆：便利貼牆
 南牆：操作台延伸
```

**四面牆**
- 西牆：深灰隔音板，十二台 CRT 監視器 4×3 陣列，米黃外殼、多數雪花或黑、兩台顯示走廊畫面；螢幕下緣按鈕與指示燈。
- 東牆：隔音板貼滿便利貼（僅色塊無字）、一張排班表（表格與色條）；牆腳電纜引出。
- 北牆：隔音門，門面吸音棉、把手鏽；門旁一只監視器旁掛被挖空的鏡頭（沈青彩蛋）。
- 南牆：操作台背牆，牆面掛一張手繪監控平面圖（線條不可讀）。
**天花**：吊扇與兩盞燈，一盞亮；走線槽與電纜束；吊頂一處下陷。
**地面**：深色地磚反光；散落錄影帶、椅腳壓痕；門口一片擦黑。
**道具清單**
- 家具：十二台 CRT 監視器、長操作台（鍵盤、磁帶錄影機、標籤機、對講機）、三把辦公椅（人造皮破裂）、電視牆支架。
- 雜物：咖啡杯與菸灰、一疊錄影帶、便利貼、掛牆監視器、被挖空鏡頭、散落紙張。
**燈光**：CRT 藍白冷光為主光，掃過操作台高度；房間其餘壓暗；霧薄。
**氛圍與異象**：雪花畫面偶爾閃過走廊人影；兩台畫面中的光錐同步掃掠。
**玩法掛點**：龔瞻筆記、遺言與視覺校正紀錄撿取點；沈青彩蛋 2 號。
**延伸鏡頭**
1. 主景：電視牆前 3.5 m 平視，雪花矩陣為主體。
2. 連接點：門內側看向走廊光錐。
3. 牆面特寫：便利貼色塊與 CRT 外殼磨痕。

**提示詞（中）**
```
場景「B3 監控中心」：精緻手工低模恐怖場景；房間 8×6 公尺、層高 3.0 公尺；西牆深灰隔音板上一面 4×3 共十二台 CRT 監視器牆，米黃外殼、多數螢幕雪花或黑、兩台顯示走廊畫面，螢幕下緣按鈕與指示燈；下方長操作台擺鍵盤、磁帶錄影機、標籤機、對講機，三把辦公椅人造皮破裂；東牆隔音板貼滿便利貼僅色塊無字、一張排班表表格與色條、牆腳電纜引出；北牆隔音門門面吸音棉、把手鏽，門旁監視器掛一顆被挖空的鏡頭；南牆操作台背牆掛手繪監控平面圖線條不可讀；天花吊扇與兩盞燈一盞亮、走線槽與電纜束、吊頂一處下陷；地面深色地磚反光、散落錄影帶與椅腳壓痕、門口擦黑；桌面咖啡杯與菸灰、一疊錄影帶；光以 CRT 藍白冷光為主、掃過操作台高度，房間其餘壓暗；鏡頭站電視牆前 3.5 公尺、平視、16:9、70 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B3 monitoring centre: refined low-poly horror; an 8 x 6 m room, 3.0 m ceiling; the west wall of dark acoustic panels holds a 4 x 3 grid of twelve CRT monitors, beige casings, most static or black, two carrying corridor footage, buttons and indicator lamps below screens; a long console beneath with keyboard, tape recorder, label printer, radio, three office chairs with split vinyl; east wall covered in sticky notes as blank colour blocks, a roster of grid and colour bars, cables at the base; north acoustic door with foam face and rusted handle, a hollowed-out camera lens hanging by a monitor; south wall a hand-drawn surveillance plan, illegible; ceiling fan and two lamps one lit, raceway and cable bundle, a sunken ceiling panel; dark reflective tiles, scattered tapes and chair marks, grime at the door; coffee cups and ash, a tape stack; lit mainly by blue-white CRT glow at console height, rest dark; camera 3.5 m before the monitor wall, level, 16:9, 70 degrees; no legible text, no characters.
```

---

### Z14 B3 通往 B4 的氣密過渡艙

**定位**：B3 到 B4 的雙重氣密過場，白霧為 B4 氣味機制前導。
**連接**
- 入口：Z11 末端外門。
- 出口：內門 → Z15 試劑倉。
**空間與佈局**：艙體 3 × 2.4 m，層高 2.8 m；兩道圓舷窗氣密門，門間距 3 m。

```
 長廊 → 外門 氣密艙 內門 → B4
  噴嘴環 ─ 洗眼站 ─ 排水格柵
```

**四面牆**
- 外門牆：厚重鋼製門面、圓形舷窗、密封圈、壓力表、把手輪；門面鉚釘與警示條。
- 內門牆：同款氣密門；內側牆面噴嘴環六組與管線。
- 側牆：洗眼站與防護衣掛架；防護衣袖口垂落；牆面圖形化清潔區標牌。
- 地面牆腳：黃黑相間警示框；排水格柵；水痕與一只橡膠手套。
**天花**：一只防爆燈冷白；噴嘴環管線沿頂；一根通風管。
**地面**：防滑鋼板，排水格柵嵌中；積水淺窪；黃黑警示框漆磨穿。
**道具清單**
- 家具雜物：壓力表、噴嘴環六組、防護衣、洗眼站、排水格柵、橡膠手套、滅火器。
**燈光**：艙頂防爆燈冷白；白霧從噴嘴湧出貼地翻滾，光束在霧中折散；壓力表指針偏低、玻璃罩污痕。
**氛圍與異象**：霧中可見 B4 貨架輪廓；氣密門密封圈壓痕舊化。
**玩法掛點**：過場；霧是氣味隱藏機制的視覺提示。
**延伸鏡頭**
1. 主景：外門內側正對內門舷窗，霧從兩側翻入。
2. 連接點：舷窗透視門外長廊虛焦。
3. 牆面特寫：噴嘴環與白霧噴出瞬間。

**提示詞（中）**
```
場景「B3 通往 B4 的氣密過渡艙」：精緻手工低模恐怖場景；雙層氣密門，厚重鋼製門面、圓形舷窗、密封圈、壓力表與把手輪，兩門之間 3 公尺小艙、層高 2.8 公尺；艙內地面畫黃黑相間警示框並嵌排水格柵，側牆洗眼站與防護衣掛架、防護衣袖口垂落、圖形化清潔區標牌；內側牆面噴嘴環六組與管線，白霧從噴嘴湧出貼地翻滾；艙頂一只防爆燈冷白，光束在霧中折散；壓力表指針偏低、玻璃罩污痕；地面防滑鋼板積水淺窪、一只遺落橡膠手套、滅火器；構圖讓內門舷窗居中、霧從兩側翻入；鏡頭站外門內側、正對內門舷窗、16:9、74 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
Airlock B3 to B4: refined low-poly horror; twin heavy steel airlock doors with circular portholes, rubber seals, pressure gauges and hand wheels, a 3 m chamber between them, 2.8 m high; floor with yellow-black hazard frame and drainage grating, side eyewash station and protective-suit hook, cuffs drooping, graphic clean-area sign; six ring nozzles and piping on the inner walls, white fog spilling from nozzles and rolling along the ground; one cool explosion-proof lamp overhead, beam scattering through fog; gauge needles low behind dirty glass; anti-slip steel floor with shallow puddles, a dropped rubber glove, extinguisher; composition centres the inner porthole with fog folding in from both sides; camera inside the outer door facing the porthole, 16:9, 74 degrees; no legible text, no characters.
```

---

### Z15 B4 試劑儲存倉主倉（鼻關卡）

**定位**：B4 主倉，鼻關卡氣味追蹤與遮味霧主場。
**連接**
- 入口：Z14 氣密艙內門。
- 出口：後段升降台下 B5；側牆推拉門分別接 Z16 配藥間、Z17 冷藏庫。
**空間與佈局**：18 × 12 m，層高 5.0 m；金屬貨架六排，架間狹道 1.0 m；三處遮味霧區沿地面散佈。

```
 氣密門進口
  ─ 貨架排 ─ 霧區 ─ 貨架排 ─ 配藥間門(Z16) ─ 貨架排 ─ 冷藏庫門(Z17)
  後段：升降台 → B5
```

**四面牆**
- 北牆：30 cm 白色潔淨磁磚、勾縫灰、局部泛黃；腰線一道綠色化學品儲存色帶；排風管與洗眼站。
- 南牆：同款磁磚；滅火器與防護衣掛架；牆腳一圈擦黑。
- 東牆：兩道不鏽鋼框推拉門，分別通向配藥間與冷藏庫；軌道磨亮。
- 西牆：貨架靠牆排開；牆面一排閥門與管路；黃色叉線標記。
**天花**：兩排防爆燈冷白，一盞閃爍；通風管與吊掛貨架立柱；格柵一處缺片。
**地面**：淺灰環氧地坪，黃色叉線與圖形化禁止標記；幾處液體窪反光；霧區白霧貼地 30 cm。
**道具清單**
- 家具：六排四層金屬貨架（玻璃瓶與琥珀色塑膠桶、瓶身標籤模糊、架腳鏽、架頂積灰）、三台地面霧機、立牌（圖形與色條）、推車、防護衣掛架、通風扇。
- 雜物：滅火器、拖把、散落玻璃碎片、翻倒試劑桶、黃色圍裙、瓶蓋散落。
**燈光**：兩排防爆燈冷白為主；冷藏櫃方向透出綠光輔光；霧與貨架深度層次；霧中等。
**氛圍與異象**：霧中飄過半透明白色人影（祁薰殘像）；瓶蓋與液體窪暗示翻倒過的桶。
**玩法掛點**：遮味霧區（進入隱藏氣味、霧持續 8 s）；氣味軌跡追蹤。
**延伸鏡頭**
1. 主景：貨架端頭平視略俯 5 度，瓶子矩陣與霧層。
2. 連接點：推拉門看向配藥間綠白光。
3. 牆面特寫：霧區腳邊白霧翻滾與立牌。

**提示詞（中）**
```
場景「B4 試劑儲存倉主倉」：精緻手工低模恐怖場景；大倉 18×12 公尺、層高 5.0 公尺；六排四層金屬藥劑貨架，架上玻璃瓶與琥珀色塑膠桶、瓶身標籤模糊、架腳鏽、架頂積灰，架間狹道 1.0 公尺；三處遮味霧區，白霧從地面霧機湧出、貼地 30 公分翻滾，霧區邊界立著僅有圖形與色條的小標牌；牆面白色潔淨磁磚 30 公分方磚、勾縫灰、局部泛黃，腰線一道綠色化學品儲存色帶，牆上排風管、洗眼站、滅火器與防護衣掛架；東牆兩道不鏽鋼框推拉門軌道磨亮；地面淺灰環氧地坪，黃色叉線與圖形化禁止標記，幾處液體窪反光；天花兩排防爆燈冷白、一盞閃爍，通風管與貨架立柱、格柵缺片；冷藏櫃方向透出綠光；散落玻璃碎片、翻倒試劑桶、黃色圍裙、瓶蓋、拖把與推車；霧與貨架深度層次是主構圖；鏡頭站貨架端頭、平視略俯 5 度、16:9、72 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B4 reagent store, the nose level: refined low-poly horror; 18 x 12 m, 5.0 m ceiling; six rows of four-tier steel shelving with glass bottles and amber plastic drums, labels blurred, rusted feet, dusty tops, aisles 1.0 m wide; three odour-masking fog zones where white mist pours from floor machines, rolling knee-high, each bounded by a small graphic plaque; walls of clean white 30 cm tiles, grey joints, yellowed patches, a green chemical-storage band at waist height, exhaust ducts, eyewash station, extinguisher, suit rack; two stainless sliding doors on the east wall with polished tracks; pale grey epoxy floor with yellow cross-hatching and graphic prohibition marks, reflective liquid pools; two rows of cool explosion-proof lamps, one flickering, ventilation ducts, shelf uprights, missing grille; green glow from the cold store; scattered glass shards, a tipped drum, yellow apron, loose caps, mop and trolley; the layering of fog and shelves is the key composition; camera at the shelf end, level with 5 degree tilt, 16:9, 72 degrees; no legible text, no characters.
```

---

### Z16 B4 配藥間（祁薰的實驗室）

**定位**：Z15 側門內的小型配藥實驗室，配方手記撿取點。
**連接**
- 入口：Z15 側牆不鏽鋼框推拉門。
- 出口：同門回主倉。
**空間與佈局**：7 × 5 m，層高 2.9 m；通風櫃靠北，操作台沿東，洗手槽西南角。

```
 北牆：通風櫃
 東牆：操作台　　　　西牆：置物架
 南牆：洗手槽
```

**四面牆**
- 北牆：白磁磚；通風櫃玻璃門半開，內部蒸餾裝置與冷凝管。
- 東牆：不鏽鋼操作台，離心機、天平、滴定管架、玻璃器皿瀝水架與一列試劑瓶。
- 西牆：置物架擺樣本瓶與試劑盒；一只鉤子掛黃色圍裙。
- 南牆：洗手槽與滴水龍頭；一塊寫滿又被擦過的白板，殘留粉筆痕與箭頭、不可讀。
**天花**：混凝土板，通風櫃排風管；一盞燈與排氣扇。
**地面**：淺灰環氧地坪，黃色警示膠帶圈出溢出區；一只拖把、倒放量筒。
**道具清單**
- 家具：通風櫃、蒸餾裝置、冷凝管、離心機、天平、滴定管架、瀝水架、洗手槽、操作台。
- 雜物：試劑瓶列隊、攤開筆記本與鉛筆、黃色圍裙、拖把、倒放量筒、玻璃碎片、杯墊。
**燈光**：通風櫃內燈與檯燈冷白偏綠 4500K；房間其餘壓暗；霧極薄。
**氛圍與異象**：水槽滴水；白板擦痕暗示被反覆改寫的配方。
**玩法掛點**：祁薰配方手記與遺言撿取點；沈青彩蛋 3 號在貨架底。
**延伸鏡頭**
1. 主景：門口內側平視略俯，通風櫃與操作台同框。
2. 連接點：推拉門縫看向主倉霧區。
3. 牆面特寫：白板殘痕與通風櫃玻璃反光。

**提示詞（中）**
```
場景「B4 配藥間」：精緻手工低模恐怖場景；小間 7×5 公尺、層高 2.9 公尺；北側通風櫃玻璃門半開、內部蒸餾裝置與冷凝管；東側不鏽鋼操作台排離心機、天平、滴定管架、玻璃器皿瀝水架與一列試劑瓶；西牆置物架擺樣本瓶與試劑盒、一只鉤子掛黃色圍裙；西南角洗手槽與滴水龍頭；南牆一塊寫滿又被擦過的白板、殘留粉筆痕與箭頭不可讀；牆面白磁磚；天花混凝土板、通風櫃排風管、一盞燈與排氣扇；地面淺灰環氧地坪，黃色警示膠帶圈出溢出區，一只拖把、倒放量筒、散落玻璃碎片；桌上攤開筆記本字不可讀與鉛筆、杯墊；光為通風櫃內燈與檯燈冷白偏綠 4500K，房間其餘壓暗；鏡頭站門口內側、平視略俯、16:9、70 度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B4 compounding room: refined low-poly horror; a 7 x 5 m room, 2.9 m ceiling; a fume hood on the north with glass sash half open, distillation glassware and condenser inside; a stainless bench along the east with centrifuge, balance, burette stand, draining rack and a row of reagent bottles; west shelf with sample bottles and reagent boxes, a yellow apron on a hook; a sink with dripping tap in the south-west; south wall a whiteboard half wiped clean, faint chalk arrows and marks; white tiled walls; concrete ceiling with hood exhaust, one lamp, extraction fan; pale grey epoxy floor, yellow hazard tape outlining a spill zone, mop, upturned measuring cylinder, scattered glass; an open illegible notebook and pencil on the bench; lit by hood light and desk lamp in cool greenish 4500K, rest dark; camera just inside the doorway, level with slight tilt, 16:9, 70 degrees; no legible text, no characters.
```

---

### Z17 B4 冷藏庫與霧室

**定位**：主倉側門後的冷庫，B5 升降台接口。
**連接**
- 入口：Z15 側牆推拉門。
- 出口：庫內後方液壓升降台直下 B5 核心艙。
**空間與佈局**：6 × 6 m，層高 3.0 m；金屬格柵門半開；升降台在後段中央。

```
 推拉門 → 冷庫 → 升降台（後段中央）→ B5
```

**四面牆**
- 壁面：不鏽鋼板，霜花紋成片、局部結冰柱。
- 門框：金屬格柵門半開，門框結霜；門把結凍。
- 後牆：試劑桶堆疊架；溫度計與記錄紙（不可讀）。
- 牆腳：積水與薄冰；霧沿門檻流瀉。
**天花**：冷藍 LED 燈條；通風管結霜；吊掛鏈條。
**地面**：結薄冰與積水，反光冷藍；霜屑散布。
**道具清單**
- 家具雜物：試劑桶堆疊、樣本箱、溫度計、記錄夾、液壓升降台（鋼板平台、鏈條、紅警戒框）、結霜門把、凍住抹布、霜屑。
**燈光**：頂部冷藍 LED 燈條為唯一主光，霜面反青藍高光；霧濃貼地。
**氛圍與異象**：結冰柱滴水；升降台鏈條張力聲；冷氣可見。
**玩法掛點**：遮味霧補充點；通往 B5 的升降台。
**延伸鏡頭**
1. 主景：門外向內，冷藍光與霜花牆。
2. 連接點：升降台俯視，鏈條與黑井。
3. 牆面特寫：霜花紋與青藍反光。

**提示詞（中）**
```
場景「B4 冷藏庫與霧室」：精緻手工低模恐怖場景；冷庫 6×6 公尺、層高 3.0 公尺；金屬格柵門半開、門框結霜、門把結凍；內壁不鏽鋼板，霜花紋成片、局部結冰柱；地面結薄冰與積水，霧從地面滾出沿門檻流瀉；架上一排試劑桶與樣本箱、牆上溫度計與記錄紙不可讀；庫內後方一台液壓升降台，鋼板平台、鏈條與紅色警戒框；天花冷藍 LED 燈條、通風管結霜、吊掛鏈條；地面反光冷藍、霜屑散布、一只凍住抹布；唯一主光冷藍燈條，霜面反青藍高光；鏡頭站門外向內、16:9、72 度、低照度；不可讀文字、無人物。
```

**Prompt (EN)**
```
B4 cold store and fog room: refined low-poly horror; a 6 x 6 m cold room, 3.0 m ceiling; a steel grille door half open, frosted frame, frozen handle; stainless walls sheeted in frost patterns with small icicles; thin ice and puddles on the floor, fog pouring out along the threshold; reagent drums and sample crates on the rack, thermometer and illegible log on the wall; at the rear a hydraulic lift platform with steel deck, chains, red hazard frame; cold blue LED strip overhead, frosted duct, hanging chains; cold blue reflective floor, scattered frost, a frozen rag; the cold strip is the only light, cyan highlights on frost; camera outside the door looking in, 16:9, 72 degrees, low light; no legible text, no characters.
```

---

### Z18 B5 核心實驗艙（口關卡）

**定位**：B5 開放艙室，口關卡衝撞與開閘主場。
**連接**
- 入口：Z17 升降台。
- 出口：東側液壓閘門 → Z19 追逐長廊。
**空間與佈局**：20 × 18 m，層高 6.0 m；中央淺凹地直徑 10 m，貼地巨口直徑 6 m；三座殘損操作台分三角位置；閘門在東。

```
 升降台（西側）
  操作台 ─ 巨口（中央凹地） ─ 操作台
  操作台
  東牆：液壓閘門 → Z19
```

**四面牆**
- 牆面：混凝土被生物質塗層覆蓋，肉色膜狀物沿牆爬升、血管狀管線延伸至天花、局部隆起如脈動；膜緣撕裂狀；牆腳鈣白碎塊與暗色污痕。
- 東牆：厚重液壓閘門，讀條燈帶、黃黑警示框；門側液壓缸與管線。
- 凹地邊緣：水泥環台，地面暗色拖痕輻射狀散開。
- 牆角：掉落擔架、破碎培養艙玻璃、鈣白碎塊。
**天花**：吊掛手術燈與斷裂吊架；斷裂電纜垂墜；天花管線被生物質包覆。
**地面**：環研地坪暗色；巨口周圍濕潤反光；三座操作台周圍留出繞行空間。
**道具清單**
- 家具：貼地巨口（灰白唇緣、內圈牙列、濕潤反光、微微張合）、三座殘損操作台（金屬斜面、螢幕碎裂、線纜垂落）、液壓閘門與讀條燈帶、掉落擔架、斷裂吊架、手術燈、破碎培養艙玻璃。
- 雜物：鈣白碎塊、散落工具、拖痕、舊衣料殘片。
**燈光**：暗紅主光 0xff3b30 低強度自地面往上打；閘門處墨綠輔光；兩色在肉質牆面形成污染色；霧中等。
**氛圍與異象**：操作台短暫浮現一行燒焦痕（不可讀）；巨口呼吸式起伏；血腥以暗色污痕表現，不做血肉細節。
**玩法掛點**：口直線衝撞（前搖 1.2 s 起）；操作台卡僵直 3.5 s；僵直時讀條開閘門。
**延伸鏡頭**
1. 主景：入口平視略俯 10 度，巨口與閘門對角構圖。
2. 連接點：閘門讀條燈帶特寫。
3. 牆面特寫：生物質膜血管紋與濕潤高光。

**提示詞（中）**
```
場景「B5 核心實驗艙」：精緻手工低模恐怖場景，血腥以暗色污痕表現、不做血肉細節；開放式艙室 20×18 公尺、層高 6.0 公尺；中央淺凹地直徑 10 公尺，貼地一只巨大口腔直徑 6 公尺、灰白唇緣、內圈牙列、濕潤反光、微微張合，周圍暗色拖痕輻射散開；三座殘損操作台分三角位置，金屬斜面、螢幕碎裂、線纜垂落；東側厚重液壓閘門、讀條燈帶與門前黃黑警示框、門側液壓缸與管線；牆面混凝土被生物質塗層覆蓋，肉色膜狀物沿牆爬升、血管狀管線延伸至天花、局部隆起，膜緣撕裂狀，牆腳鈣白碎塊與暗色污痕；天花吊掛手術燈與斷裂吊架、斷裂電纜垂墜、天花管線被生物質包覆；地面暗色環研地坪，巨口周圍濕潤反光；掉落擔架、破碎培養艙玻璃、散落工具與舊衣料殘片；光為暗紅主光自地面往上打、閘門墨綠輔光，兩色在肉質牆面形成污染色；鏡頭站艙室入口、平視略俯 10 度、16:9、68 度，巨口與閘門對角構圖；不可讀文字、無人物。
```

**Prompt (EN)**
```
B5 core chamber, the mouth level: refined low-poly horror, gore only as dark stains, no visceral detail; an open bay 20 x 18 m, 6.0 m ceiling; a central shallow depression ten metres across holding a huge mouth flush with the floor, 6 m across, grey-white lip rim, inner tooth ring, wet sheen, slowly opening and closing, dark drag marks radiating outward; three wrecked consoles in a triangle, slanted steel tops, cracked screens, hanging cables; a heavy hydraulic gate on the east with progress light strip, yellow-black frame, hydraulic cylinders and lines; concrete walls overgrown with biological coating, flesh-toned membrane climbing the walls, vein-like conduits to the ceiling, patches raised, torn membrane edges, chalky pale fragments and dark stains at the base; a surgical lamp and broken hanger overhead, snapped cables dangling, ceiling pipes wrapped in membrane; dark epoxy floor, wet reflection around the mouth; a dropped stretcher, shattered culture glass, scattered tools, cloth scraps; dim red uplight from the floor with murky green fill at the gate, the two colours staining the membrane; camera at the entrance, level with 10 degree tilt, 16:9, 68 degrees, mouth and gate on a diagonal; no legible text, no characters.
```

---

### Z19 終局追逐長廊（CHASE）

**定位**：B5 到終局房的直線追逐長廊。
**連接**
- 入口：Z18 液壓閘門。
- 出口：末端終端機，讀條完成進 Z20 終局房。
**空間與佈局**：長 60 m、寬 3.2 m、層高 3.6 m；混凝土與鏡面不鏽鋼板交替，每 8 m 一片鏡板。

```
 閘門 → 障礙 → 鏡板 → 障礙 → 鏡板 → 終端機 → 終局房
```

**四面牆**
- 混凝土段：噴巨大箭頭與距離標記（模糊不可讀）；牆皮剝落、管線外露。
- 鏡板段：鏡面不鏽鋼板，污漬、裂痕、反射扭曲；板面有刮痕。
- 沿牆：紅色跑馬燈帶；牆掛滅火器與廢棄控制箱。
- 地面牆腳：碎片堆、蒸氣管爆裂噴霧。
**天花**：應急燈序列（前段亮、中段半滅、遠段黑）；裸露管線與吊架。
**地面**：深色環研地坪；翻倒推車、墜落管線、碎片堆、爆裂蒸氣管噴白霧；軌道壓痕。
**道具清單**
- 家具：終端機（斜面台、讀條燈環、線纜拖地）、翻倒推車、墜落管線、碎片堆、爆裂蒸氣管、翻倒金屬櫃、廢棄控制箱。
- 雜物：散落碎片、紙張、工具、白霧。
**燈光**：應急燈序列紅光主調；蒸氣與霧讓遠處成剪影；鏡板反射紅光成長條。
**氛圍與異象**：障礙物隨機重生；四畸變體以牆上陰影暗示（可選）；鏡板反射中偶有人影錯位。
**玩法掛點**：四畸變體輪番登場；終端讀條被打斷需重新累積。
**延伸鏡頭**
1. 主景：貼地低機位 1.2 m 正對長廊軸線，76 度廣角強化速度感。
2. 連接點：終端機讀條燈環亮起特寫。
3. 牆面特寫：鏡板裂痕與扭曲反射。

**提示詞（中）**
```
場景「終局追逐長廊」：精緻手工低模恐怖場景；直線長廊 60 公尺、寬 3.2 公尺、層高 3.6 公尺；牆面混凝土與鏡面不鏽鋼板交替，每 8 公尺一片鏡板、板面污漬與裂痕、反射扭曲，混凝土段噴巨大箭頭與距離標記模糊不可讀、牆皮剝落、管線外露；沿路掛紅色跑馬燈帶、牆掛滅火器與廢棄控制箱；天花應急燈序列前段亮、中段半滅、遠段全黑，裸露管線與吊架；地面深色環研地坪，散落隨機障礙：傾倒推車、墜落管線、碎片堆、爆裂蒸氣管噴白霧、翻倒金屬櫃；末端一台終端機，斜面台、讀條燈環、線纜拖地；蒸氣與霧讓遠處成剪影，鏡板反射紅光成長條；鏡頭貼近地面低機位 1.2 公尺、正對長廊軸線、16:9、76 度廣角；不可讀文字、無人物。
```

**Prompt (EN)**
```
Final chase corridor: refined low-poly horror; a straight 60 m hall, 3.2 m wide, 3.6 m ceiling; concrete alternates with mirrored stainless panels every eight metres, streaked, cracked, warped reflection, concrete sections with huge stencilled arrows and faded distance marks, peeled render, exposed conduit; red chase light strips run the length, extinguishers and discarded control boxes on walls; ceiling emergency lamp sequence - bright near, half dead middle, black far - exposed pipes and hangers; dark epoxy floor with random obstacles: toppled trolley, fallen conduit, rubble pile, burst steam pipe venting white mist, tipped metal cabinet; a terminal at the far end with slanted top, progress light ring, trailing cables; steam and fog turn distance into silhouette, mirrors reflecting red light in long streaks; camera low at 1.2 m on axis, 16:9, 76 degree wide lens for speed; no legible text, no characters.
```

---

### Z20 終局房（林雙所在的八角房）

**定位**：輪迴終點，一週目重置起點；五週目後接活著的林雙。
**連接**
- 入口：Z19 末端拱形門洞。
- 出口：無物理接口；輪迴重置黑幕切換回 Z01。
**空間與佈局**：八角形 10 × 10 m，層高 4.5 m；中央白色石台；四周牆面密佈刻字。

```
 拱形門洞（北）
  刻字牆 ─ 石台（中央） ─ 刻字牆
  小几（石台旁）
```

**四面牆**
- 牆面：白漆大面積剝落露出灰底；牆上密佈深淺不一的刻字，只有刻痕與凹槽、不可讀；一小段刻痕末端滲出暗紅。
- 門洞牆：石拱邊，無門；門前地面磨損跪痕。
- 牆腳：幾件舊衣物與一只玻璃罐；散落幾頁紙。
- 角隅：暗角處留沈青最後紀錄位置（彩蛋 5 號，可選）。
**天花**：混凝土板，中央吊環與垂吊燈座；一束單點頂光從天花落下。
**地面**：淺灰水磨石，中央一圈磨損跪痕；石台周圍一塊磨亮區。
**道具清單**
- 家具：白色石台（薄墊、折疊整齊白裙、布料褶皺暗示雙手交疊姿態）、石台旁小几（攤開便箋、將熄燭、玻璃水杯）。
- 雜物：舊衣物、玻璃罐、散落紙頁、燭油、暗角紀錄紙。
**燈光**：頂部單點頂光白色圓錐直徑 2 m，只照亮石台；四周全黑向外漸暗；霧極薄。
**氛圍與異象**：刻字最後一字緩慢滲血（異象）；房內極靜；不露人臉、不做血腥細節。
**玩法掛點**：三週目見遺體；四週目速通見活著的林雙；沈青彩蛋 5 號。
**延伸鏡頭**
1. 主景：門洞平視、62 度偏窄，光錐與石台居中、刻字牆在側後。
2. 連接點：門外回望長廊終端機。
3. 牆面特寫：刻痕凹槽與滲出暗紅。

**提示詞（中）**
```
場景「終局房（八角形）」：精緻手工低模恐怖場景，不露人臉、不做血腥細節；八角形房間 10×10 公尺、層高 4.5 公尺；中央一只白色石台，薄墊與折疊整齊的白裙、布料褶皺暗示雙手交疊姿態，石台旁小几攤開一頁便箋、一盞將熄的燭與玻璃水杯；牆面白漆大面積剝落露出灰底，牆上密佈深淺不一刻字、只有刻痕與凹槽、不可讀，一小段刻痕末端滲出暗紅；牆腳幾件舊衣物與一只玻璃罐、散落幾頁紙；門洞石拱邊無門，門前地面磨損跪痕；天花混凝土板中央吊環與垂吊燈座；地面淺灰水磨石、石台周圍磨亮區；頂部一束單點頂光白色圓錐直徑 2 公尺只照亮石台，四周全黑向外漸暗；鏡頭站門洞、平視、16:9、62 度偏窄，光錐與石台居中、刻字牆在側後；不可讀文字、不露人臉。
```

**Prompt (EN)**
```
Final room, octagonal: refined low-poly horror, no face visible, no explicit gore; an octagonal chamber 10 x 10 m, 4.5 m ceiling; at the centre a white stone slab with a thin mat and a neatly folded white dress, its folds implying crossed hands; beside it a small table with an open note, a dying candle, a glass of water; white paint peeling in sheets to grey plaster, walls dense with carvings of varying depth - grooves only, illegible - one short run bleeding dark red at its end; old clothes and a glass jar at the wall base, loose pages; stone arch doorway without door, a worn kneeling ring before it; concrete ceiling with central hanging ring and lamp socket; pale terrazzo, a polished area around the slab; a single overhead white cone two metres across picking out the slab only, everything else black and fading outward; camera in the doorway, level, 16:9, 62 degree narrower lens, slab and light cone centred, carved wall behind; no legible text, no face.
```

---

### Z21 鏡之迴廊（五週目）

**定位**：五週目獨立抉擇空間，非傳統逃脫關。
**連接**
- 入口：玩家投放處（鏡廊起點）。
- 出口：盡頭雙開門，一扇「繼承」、一扇「捨棄」；門後接 Z20 改版。
**空間與佈局**：寬 3.0 m、層高 3.2 m；鏡面反射造成無限延伸；地板黑大理石白紋；盡頭四座石雕與雙開門。

```
 投放起點
  全身鏡（左）─ 全身鏡（右）─ 雕像四座 ─ 雙開門
```

**四面牆**
- 兩側牆：整面全身鏡，黑金屬鏡框；鏡面污斑與水銀老化邊；鏡中多重灰白人影剪影，無五官、姿態各異、站在不同距離。
- 盡頭牆：四座抽象石雕並立，耳形、眼形、鼻形、口形幾何體，各 2.5 m 高、風化石面；雙開門在雕像旁。
- 門面：一扇刻向上箭頭、一扇刻停止橫線，皆非文字。
- 牆腳：一枚遺落耳塞（彩蛋 1 號位置，可選）。
**天花**：單排頂燈沿走廊遞減熄滅；黑灰頂板，反射燈光成重複。
**地面**：黑大理石帶白紋，反光如水面；鏡板倒影連成對稱無限。
**道具清單**
- 家具：全身鏡陣列、黑金屬鏡框、四座石雕、雙開門、頂燈序列。
- 雜物：遺落耳塞、地面細刮痕。
**燈光**：單排頂燈由近而遠一盞盞熄滅，光往深處退；鏡面把光拉成無限重複；霧極薄。
**氛圍與異象**：鏡中倒影在玩家動作後 0.3 s 才跟隨（可選暗示）；無怪物、無即死；壓力來自台詞與空間。
**玩法掛點**：選「繼承」退回鏡廊開頭重來（可選三次）；選「捨棄」觸發真結局。
**延伸鏡頭**
1. 主景：走廊中央平視軸線，鏡面對稱無限重複。
2. 連接點：雙開門與雕像仰視並列。
3. 牆面特寫：鏡面水銀老化邊與層層剪影。

**提示詞（中）**
```
場景「鏡之迴廊（五週目）」：精緻手工低模恐怖場景；寬 3.0 公尺、層高 3.2 公尺走廊，靠鏡面反射在視覺上無限延伸；兩側整面全身鏡、黑金屬鏡框、鏡面污斑與水銀老化邊，鏡中映出多重灰白人影剪影、無五官、姿態各異、站在不同距離；地板黑大理石帶白紋、反光如水面；盡頭並立四座抽象石雕，分別為耳形、眼形、鼻形、口形幾何體，各 2.5 公尺高、風化石面，旁立雙開門，一扇門面刻向上箭頭、一扇刻停止橫線、皆非文字；天花單排頂燈沿走廊一盞盞遞減熄滅、光往深處退；牆腳一枚遺落耳塞；鏡頭站走廊中央、平視軸線、16:9、64 度，鏡面反射形成對稱無限重複；不露五官、不可讀文字。
```

**Prompt (EN)**
```
Corridor of mirrors, fifth loop: refined low-poly horror; a hall 3.0 m wide, 3.2 m high, visually infinite through mirror reflection; full-height mirrors in black metal frames both sides, mottled with water-silver decay, each reflecting multiple pale grey faceless silhouettes, differently posed, at different distances; black marble floor with white veining, reflecting like water; at the far end four abstract stone carvings in a row - ear, eye, nose and mouth geometric masses, 2.5 m tall, weathered, beside a double door, one leaf an up-arrow, one a stop bar, no words; a single row of ceiling lamps dying out one by one toward depth; a dropped earplug at the wall base; camera at the centre on axis, 16:9, 64 degrees, mirrors producing symmetrical endless repetition; no facial features, no legible text.
```

---

## 5. 負面提示詞與一致性檢查

**負面提示詞（出圖時一起貼）**

```
不要：可讀文字、招牌字、海報文字、人臉特寫、人物全身、寫實皮膚、寫實 PBR 反射、卡通渲染、體素方塊、過度鮮豔、霓虹彩色光污染、鏡頭光暈、景深虛化、手繪插畫感、平面 2D 構圖、血腥噴濺、器官細節、擁擠到看不清結構。
```

**跨區一致的三個錨點**

1. 接口對得上：門 0.95×2.1 m、走廊 2.2–3.0 m、層高 2.7–6.0 m；相鄰兩區門型與材質必須符合第 2.2 節連接表。
2. 光色一致：主光暗紅 0xff3b30、輔光墨綠 0x3a6b5f、環境冷黑；每區只留一個例外光源（檯燈／CRT／冷藍 LED／單束頂光）。
3. 痕跡一致：牆腳鏽水痕、門邊牆皮剝落、地面拖痕、留白標牌，四者在大部分區域出現。

**出圖檢查清單**

- [ ] 門後可見物與連接表一致（光向、色溫、下一區輪廓）。
- [ ] 四面牆都有材質描述，不只是「混凝土牆」。
- [ ] 道具分家具／容器雜物／電器三類，位置前後不矛盾。
- [ ] 燈光來源位置、色溫、補光方向寫明。
- [ ] 畫面無可讀文字、無人物。
- [ ] 霧濃度與 GDD 參數一致（0.045–0.065）。

## 6. 可直接再加的區域（留給下一輪）

- B0 外部：地面層鐵門外的雜草與水泥台階（結局閃回，一張即可）。
- B2 封存卷宗庫：第六感卷宗（17.2）存放處，Z07 隱藏小間。
- B4 動物實驗籠區：鼻關卡氣味來源，補世界觀。
- B1 淋浴間與鍋爐間：可繞行支線，讓 B1 不只一條走廊。
- 五週目四雕像記憶空間：每座雕像一張獨立記憶場景（聽護、看守、留霧、留縫）。
- 各區「二週目＋變體」：霧增濃、燈再滅兩盞、剪影更清晰、怪物形態切換恐怖版。

以上 21 區＋平面圖＋12 張材質卡，已可拼成一張完整的《第7201面》關卡地圖。
