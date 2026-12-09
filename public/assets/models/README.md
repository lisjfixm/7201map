# 角色模型槽位（GLB）

本目錄預留給未來 AI 生成／美術製作的畸變體 GLB 模型。**目前版本未引入 GLTFLoader，也未下載任何模型檔**；四隻區域怪物皆由 `src/three/creatures.ts` 以純 Three.js 幾何（方塊／圓柱／球／平面／錐體）程序化組裝，做為本輪的程序化後備角色（procedural fallback）。

## 命名規格

| 怪物 kind | 區域 | 預期檔名 |
| --- | --- | --- |
| `muwen` 耳穆聞 | Z07 檔案室 | `creature-muwen.glb` |
| `gongzhan` 眼龔瞻 | Z11 長廊 | `creature-gongzhan.glb` |
| `qixun` 鼻祁薰 | Z15 試劑倉 | `creature-qixun.glb` |
| `luoyu` 口駱飫 | Z18 巨口艙 | `creature-luoyu.glb` |

- 統一前綴 `creature-`，後接 `CreatureKind` 小寫 kebab 名。
- 模型原點對準雙腳正中（地面 y=0），整體身高基線約 1.7 m，低模、非人物寫實。
- 材質貼圖一併放入本目錄或 `public/assets/models/textures/`；不要引用外部 CDN。

## 未來接入點（本輪尚未實作）

1. **載入槽位**：在 `src/three/creatures.ts` 的 `createCreature` 內，先嘗試以 `GLTFLoader` 載入 `assets/models/creature-<kind>.glb`；載入失敗／檔案不存在時，回退到目前的程序化幾何角色。
2. **材質替換**：GLB 材質依怪物色調對應共享材質庫（`src/three/materials.ts`）；客製 emissive 部位（如 gongzhan 眼部冷光）沿用本輪参数。共享材質與紋理不得 dispose。
3. **動畫掛鉤**：GLB 內含待機動畫時，由 `CreatureHandle.tick(elapsedSec, deltaSec)` 驅動；外部只呼叫 `tick`，不在場景 builder 另開平行狀態桶。
4. **放置座標**：四隻怪物的落點已寫在各區 builder（Z07/Z11/Z15/Z18），替換模型時沿用相同 `group.position` 與 `rotation.y`，不擋通行路徑、不新增碰撞。

## 注意事項

- 本輪**禁止**引入 GLTFLoader 依賴、**禁止**下載模型檔；上述接入點僅為文件預留。
- 程序化後備角色的 dispose 規則：釋放自建 geometry 與客製材質／粒子；共享材質庫 material 與 texture 保持存活。
- 低模恐怖設施與霓虹／正常版建築完全獨立，模型不可跨版本混用。
