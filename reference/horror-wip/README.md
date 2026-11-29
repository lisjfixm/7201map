# Horror WIP — imported reference (not compiled)

These files were extracted from the uploaded `3d-neon-street.zip`. That archive
mixed two independent schemes:

- **Kept here (this project, low-poly horror facility):** the four files below.
- **Excluded (separate neon street scheme, must not be mixed in):** every
  `build*Street/Konbini/Courtyard/Canal/Market/Dock/Station/Terminal/Rooftop/…`
  builder, `neonFlicker.ts`, `streetCurve.ts`, `createStreetScene.ts`, and the
  neon palette/flicker helpers.

## Files

| File | Role |
| --- | --- |
| `horrorSpecs.ts` | Six rooms: dimensions, eye height, primary Kelvin, vertical FOV, camera rig limits, lamp hex mapping. |
| `horrorPalette.ts` | `HorrorMaterialSuite` — muted concrete / tile / steel / CRT / aged-wood materials. |
| `horrorProps.ts` | Room shell, steel door, CRT monitor, tube fixture, vent grille, folding chair, record board, tape reel, specimen jar, headphones, dust field helpers. |
| `buildHorrorWorlds.ts` | Six Three.js builders: `buildZ30GuardBooth`, `buildZ32SharedBathroom`, `buildZ35TapeArchive`, `buildZ38SurveillanceRoom`, `buildZ40SpecimenRoom`, `buildZ43ObservationCorridor`. |
| `horrorSpecs.test.ts` | Source invariants (room ids, exact dimensions). |

## Status vs v5 engine

- `Z30` 警衛值班崗 and `Z32` 公用盥洗浴室 are already built in v5.
- `Z35`, `Z38`, `Z40`, `Z43` are staged as spec drafts in
  `src/data/horrorRoomSpecs.ts`; their v5-convention Three.js builders are a
  follow-up.

## Porting notes (follow-up)

The WIP type system differs from v5:

- WIP: `WorldSceneBundle`, `SceneMaterialLibrary`, `DynamicWireframeItem`,
  `HorrorMaterialSuite`, `g.groundGroup / surroundGroup / scaleGridGroup / focalGroup / propsGroup`.
- v5: `BuiltZoneResult`, `LabMaterialLibrary`, `createStandardHierarchy()`
  (`roomShell / furniture / props / fixtures / lights`), `buildRoomShell`,
  `tagSelectable`.

The WIP shared dependencies were **not** copied because they are shared with the
neon scheme: `geometryBuilders.ts` (chamfered box, tagMesh, edge wireframes),
`sceneOptimizer.ts` (mote field), `materials.ts` (`SceneMaterialLibrary`),
`types.ts` (`WorldSceneBundle`, `DynamicWireframeItem`, `SceneId`). Reuse v5's
existing equivalents where present (`props.ts`, `materials.ts`, `createFloatingDust`,
`createT8Fixture`, `createDoorAssembly`, `createReelToReel`, `createFireExtinguisher`)
and port only the horror-specific pieces as needed.

This directory is excluded from `tsconfig.json` and from the Vite bundle; it is
reference source only.
