import type { CameraPresetSpec, MaterialId, ZoneId, ZoneSpec } from './laboratoryData';

export type ScalePreset = 'F0' | 'A' | 'B' | 'C';

export interface ScalePresetSpec {
  id: ScalePreset;
  shortLabel: string;
  name: string;
  areaMultiplier: number;
  areaLabel: string;
  linearLabel: string;
  ceilingDelta: number;
  partitionLabel: string;
  loopMapping: string;
  propRange: [number, number];
  propRangeLabel: string;
  description: string;
  promptEn: string;
}

export interface SubAreaSpec {
  id: string; // e.g. 'Z07-B1' or 'Z07/C-B2'
  shortCode: string; // e.g. 'B1' or 'B2' or 'A1'..'D2'
  col: number; // 0..3 (A..D)
  row: number; // 0..2 (1..3)
  label: string;
  note: string;
  isSpine?: boolean;
  /** Normalized center within scaled zone [-0.5..0.5, -0.5..0.5] in (X, Z) */
  centerNorm: [number, number];
}

export interface ZoneBaseGeometrySpec {
  width: number; // World X in meters
  depth: number; // World Z in meters
  height: number; // World Y in meters
  isCorridor: boolean;
  /** Main circulation axis for B1/B2 split & C-mode grid orientation */
  axis: 'x' | 'z' | 'room';
  octagonal?: boolean;
  gridColsC: number;
  gridRowsC: number;
  /** Representative exact [width, depth, height] table overrides from Section 4 */
  exactDims?: Partial<Record<'A' | 'B' | 'C', [number, number, number]>>;
}

export interface ZoneScaledMetrics {
  scale: ScalePreset;
  width: number; // World X
  depth: number; // World Z
  height: number; // World Y
  displayDims: string;
  areaMultiplier: number;
  ceilingDelta: number;
  propCount: number;
  propRangeLabel: string;
  subAreas: SubAreaSpec[];
  gridCols: number;
  gridRows: number;
}

export const NEGATIVE_PROMPT_EN =
  'No legible text, sign lettering, poster text, face close-up, full figure, realistic skin, photoreal PBR reflection, cartoon rendering, voxel blocks, oversaturated colours, neon colour light pollution, lens flare, depth-of-field blur, hand-drawn illustration feel, flat 2D composition, gore splatter, organ detail, clutter hiding the structure.';

export const SUB_AREA_CONNECTION_PROMPT_EN =
  'Sub-area connection shot: frame the opening between two sub-areas so the near half and far half are both visible through it; floor material, baseboard line and light direction continue through the opening; the far side shows the next sub-room\'s depth and dimness matching the connection table; no new door type, no extra signage.';

export const SCALE_PRESETS: Record<ScalePreset, ScalePresetSpec> = {
  F0: {
    id: 'F0',
    shortLabel: 'F0',
    name: '原版基準 F0',
    areaMultiplier: 1,
    areaLabel: '1× F0',
    linearLabel: '×1.0',
    ceilingDelta: 0,
    partitionLabel: '單一原區',
    loopMapping: '1 週目（原版）',
    propRange: [100, 160],
    propRangeLabel: '100–160 件',
    description: 'v2.0 原始基準尺寸，單一完整區域（一週目預設）。',
    promptEn: '',
  },
  A: {
    id: 'A',
    shortLabel: 'A',
    name: 'A 版・標準擴版',
    areaMultiplier: 2,
    areaLabel: '2× F0',
    linearLabel: '×√2（約 1.41）',
    ceilingDelta: 0.3,
    partitionLabel: '不分區，單一區',
    loopMapping: '2 週目',
    propRange: [100, 160],
    propRangeLabel: '100–160 件',
    description: '標準擴版（面積 2× F0、層高 +0.3 m），維持單一完整空間與原拓撲動線。',
    promptEn:
      'Scale preset A (standard expanded): the room or corridor occupies roughly twice the original footprint, its width and depth multiplied by about 1.41, headroom raised by 0.3 m; the space remains one self-contained zone with the same layout logic, doors and connections as the base scene; all original props, wear traces and lighting sources are kept, with the prop count around 100-160 and the same lived-in density spread over the larger floor; keep the original topology, no new exits, no new props category, no style change; eye height 1.7 m, 16:9, 66-76 degree lens; no legible text, no characters.',
  },
  B: {
    id: 'B',
    shortLabel: 'B',
    name: 'B 版・二倍擴版',
    areaMultiplier: 4,
    areaLabel: '4× F0（2× A）',
    linearLabel: '×2',
    ceilingDelta: 0.6,
    partitionLabel: '每區拆 2 子區：B1、B2',
    loopMapping: '3 週目',
    propRange: [200, 280],
    propRangeLabel: '200–280 件',
    description: '二倍擴版（面積 4× F0、層高 +0.6 m），沿主動線拆為 B1 近端與 B2 遠端兩半區，保留原門型／開口相連。',
    promptEn:
      'Scale preset B (doubled split): the zone occupies four times the original footprint, width and depth multiplied by 2, headroom raised by 0.6 m; it is divided along the main circulation axis into two connected sub-areas labelled B1 (near half) and B2 (far half), joined by one opening or door of the original type and material; each half carries its own cluster of the base props and its own wear traces, together 200-280 readable objects; the connecting spine keeps the original floor line, guide markings and light direction; walls reuse the same material cards, no new architecture, no new exits, no readable text, no characters; prop density does not thin out across the larger space.',
  },
  C: {
    id: 'C',
    shortLabel: 'C',
    name: 'C 版・超級分區',
    areaMultiplier: 16,
    areaLabel: '16× F0（4× B）',
    linearLabel: '×4',
    ceilingDelta: 1.0,
    partitionLabel: '每區拆 4–8 子房（網格 A1…D3）',
    loopMapping: '4–5 週目',
    propRange: [400, 600],
    propRangeLabel: '400–600 件',
    description: '超級擴版（面積 16× F0、層高 +1.0 m），細分為 4–8 間網格相連子房與主脊走道，道具量達 400–600 件。',
    promptEn:
      'Scale preset C (super-sized, grid subdivision): the zone occupies sixteen times the original footprint, width and depth multiplied by 4, headroom raised by 1.0 m; it is subdivided into a grid of small rooms, columns A-D left to right, rows 1-3 near to far, e.g. A1, B2, D3, linked by one central spine corridor or ring walkway; each sub-room reuses only the base scene\'s material cards and prop categories, 400-600 readable objects across the whole zone, every sub-room kept lived-in and detailed; original doors, connections and one-way flow are preserved, each sub-room connects only through the spine or an adjacent original door type; lighting keeps one exception source per original zone, fog and shadow rules unchanged; no new exits, no new style, no legible text, no characters.',
  },
};

export const SCALE_ORDER: ScalePreset[] = ['F0', 'A', 'B', 'C'];

export const CHECKLIST_SCALE_ITEMS = [
  '面積倍率符合 A×2／B×4／C×16，層高只按 +0.3／+0.6／+1.0 m 增加，不跟著倍率相乘。',
  'B 版每區恰 2 子區（Zxx-B1／Zxx-B2）；C 版每區 4–8 子區，編號對得上網格（A–D × 1–3）。',
  '子區之間接口沿用原門型／開口，保持地面導引線與光向連續，不冒出新出口方向。',
  '道具密度未被攤薄：A 100–160 件、B 200–280 件、C 400–600 件，各子區各自維持生活痕。',
  '配色、光色、霧濃度、磨損痕跡與原區一致；放大只複用原材質卡與道具類別，不引入新風格物件。',
  '第 2.2 節連接表中的門後可見物與光向，在放大與分區後仍能對應到正確子區。',
] as const;

export function getLoopDefaultScale(loopLevel: number): ScalePreset {
  if (!Number.isFinite(loopLevel) || loopLevel <= 1) return 'F0';
  if (loopLevel === 2) return 'A';
  if (loopLevel === 3) return 'B';
  return 'C';
}

/** Complete English Material Card Prompts M01–M12 (verbatim from v2.0 English Prompt Bundle) */
export const MATERIAL_PROMPTS_EN: Record<MaterialId, string> = {
  M01: 'Material card "rough concrete wall": 1:1 seamless tiling reference, matte grey cement, shallow 60x120 cm formwork panel joints, round tie-rod holes scattered across the slab; lower edge water-stained rust streaks and white calcite, patches of peeled render exposing coarse aggregate; a faded black stencil number in one corner, illegible; coarse sand grain, dust packed in joints, whitened hole rims; raking side light reveals the relief; low saturation, no glossy highlights, no legible text.',
  M02: 'Material card "old off-white tile": 1:1 seamless tiling, 15 cm square tiles with uneven blackened joints, hollow cracked corners and yellowed water scale; a waist-level dark green paint band, cracked and curling at its edges; old wiping scuffs and toe-stain marks; tiny chips, mould spots inside the joints, rounded tile edges; matte, joint shadows under raking light; no legible text.',
  M03: 'Material card "steel blast door": front-on 1:1 reference, thick steel plate with rivet rows and bolted frame; peeled paint revealing grey undercoat, patches of rust; a mid-height yellow-black diagonal warning stripe worn through with residual adhesive along its edge; blurred stencil number on the face; polished handle and hinges; wear scratches running along the usage direction, dust in recesses, black depth in the door gap; narrow hard highlights only; no legible text.',
  M04: 'Material card "milky glass block wall": 1:1 reference, square glass block array, murky milky inside, grey mortar joints; a condensation water film, handprints and wiping arcs on the surface; backlight very dim, a cold grey glow held in block centres; trapped bubbles and impurities, fine cracks at the corners; overall dull sheen, low contrast; no legible text.',
  M05: 'Material card "yellowed archive paper": top-down 1:1 reference, typesetting illegible, curled page corners, pin holes and tape residue, a red circular stamp with illegible characters; fingerprints and a coffee ring; stack edge thickness visible; fibrous paper surface, whitened creases, bleeding ink; matte pale yellow.',
  M06: 'Material card "old mirror and brushed stainless": 1:1 reference, mirror mercury layer blackening along the edges, fine scratches and fingerprint haze, warped reflection; brushed stainless steel with rust spots and oil marks; mirror silver peeling into patches, parallel wear marks on the steel; narrow hard highlights, large areas kept dark; no legible text.',
  M07: 'Material card "biological wall coating": 1:1 reference, flesh-toned membrane covering concrete, vein-like fine lines branching like roots, patches raised, wet highlights only on the raised parts; torn membrane edges with dark concrete visible beneath; colour leaning dark red-brown, not fresh blood; restrained rendering, no organ detail; no legible text.',
  M08: 'Material card "exposed lamps and cables": 1:1 reference, T8 tube brackets, ballast steel boxes, coiled cable bundles, taped joints, hanging metal conduit; dusty shades, blackened tube ends; light rust and oil, natural hanging cable arcs; wrinkled joint tape, chipped box paint, cracked cable jacket; dull metal, no legible labels.',
  M09: 'Material card "floor and warning signage": 1:1 reference, stencilled level letters and up-arrow with blurred bleed edges, illegible; red, blue and yellow horizontal bands; a graphic prohibition symbol (circle and diagonal slash, no words); blank small plaques; spray-paint grain edges, old paint colour difference under removed tape; worn paint locally cut off by peeled render.',
  M10: 'Material card "stain decals": transparent-background decal reference, dark drag marks, shoe prints, tape residue, faded chalk body outline, handprints and wiping arcs; all low contrast in brown-grey, feathered edges; dust and wear layers inside the marks; no blood splatter.',
  M11: 'Material card "ceiling conduits": low-angle 1:1 reference, insulation-wrapped pipes (yellowed cotton, exposed wire mesh), red valves, hangers and grille light panels, dripping condensation; cable coiled along the pipes; clumped insulation fibre, polished valve wheel, rusted hanger bolts; overall dark, one-sided light turning the pipes into silhouette.',
  M12: 'Material card "three floor types": 1:1 three-panel layout side by side - worn terrazzo (grey aggregate speckles, yellow tactile line, drag marks), dark grey epoxy (soft sheen, yellow cross-hatching, fine cracks), steel grating (black below, rusted edges, rough welds); all matte and dark with use marks; a grime ring along the base, shallow puddles in places.',
};

/** Complete English Zone Prompts Z00–Z32, Z35, Z38, Z40, Z43 (verbatim from v2.0 English Prompt Bundle) */
export const ZONE_PROMPTS_EN: Record<ZoneId, string> = {
  Z00: 'Level blueprint: orthographic top-down plan of a six-level underground laboratory stacked top to bottom - B0 lobby and welcome corridor, B1 starting room and dorm corridor with maintenance gap, B2 archive and listening room with freight lift, B3 surveillance corridor and monitor centre with airlock, B4 reagent store, prep room, cold store and lift platform, B5 core chamber, chase corridor and final room; dark grey background, thin white wall outlines and corridor centrelines, rooms filled with desaturated colour blocks (amber for ear, blue-white for eye, grey-green for nose, dark red for mouth, pale grey elsewhere), abstract glyph symbols only; doors as short wall gaps, stairs as diagonal step symbols, maintenance shaft, lift and platform linked by red dashed lines; clean lines, generous whitespace, 16:9, straight top-down, no perspective; no legible text, no characters.',
  Z01: 'B1 dorm room 107, the starting room: refined low-poly horror, clear facets, beveled corners, grime as decals; a cramped 3.8 x 4.5 m room, 2.7 m ceiling, first-person eye height 1.7 m standing by the sealed window toward the door; against the west wall a steel-framed single bed, grey-white mattress, a folded sheet corner hanging, flattened pillow, an old leather suitcase strapped under the bed; a damaged half-open drawer of the nightstand beside it, a tungsten desk lamp with yellowed shade and dangling cord on top, a blank white plaque above the bed; north wall lower 1.1 m in 15 cm off-white tiles with blackened joints and water scale at the corner, rough concrete above, an olive-green painted steel door on the east section, worn wood trim, aged brass handle, a 2 cm slit of cold corridor light under the door, a small peeled patch of plaster beside it; south wall a sealed aluminium window with half-lowered blinds, fogged glass, pure black outside, damp marks rising beneath it; east wall concrete, a hook with an old coat and faded ID badge, nail scratches, a torn blank paper near the bedhead; three pencil height marks above the bedhead, the top one erased and smudged, a thin crack running from the window corner to the door; concrete ceiling with one insulation pipe running north-south, an empty T8 socket with dangling wire, a faint water stain; worn terrazzo floor with aggregate speckles, slippers by the bed, scuffed bed legs, a dust ball by the door, two loose pages and a glass of water on the east side; lit only by the warm 2700K lamp spreading over the bed and west wall, a 4000K slit of cold light stretching a strip along the floor, corners falling dark, dust floating; level camera slightly left, 16:9, 68 degrees, green door on the right third, bed and marks on the left; no legible text, no characters, uncluttered.',
  Z02: 'B1 dormitory corridor: refined low-poly horror, one-point perspective down the hall; 18 m long, 2.3 m wide, 2.7 m ceiling; six identical steel doors per side with blank white acrylic name plates, the third ajar onto total darkness; walls in three bands - dark green wainscot below 1.1 m, a worn yellow safety stripe at waist, rough concrete above; shoe scuffs and mop streaks on the wainscot, peeled plaster by doors; halfway down the left wall a 0.7 m gap where plaster has sheared off, rebar exposed, blackness inside, blurred black stencil at the edge, plaster rubble on the floor; exposed conduits and six T8 tubes overhead, only the third flickering, the rest dead, a dusty ceiling fan, cable coiled along pipes; worn terrazzo with yellow guide line, grime along the base, a toppled bucket, mop and cart, folding chair, laundry trolley, cork noticeboard with pins and faded sheets, wall extinguisher, bin, old slippers; lit by the single cool 4000K tube at the far end plus intermittent flicker, hard shadows on both walls, distance swallowed by black fog, thin long floor reflection; eye height 1.7 m on axis, 16:9, 68 degrees, door frames giving rhythmic framing; no legible text, no characters, lived-in grime.',
  Z03: 'Stairwell B1 to B0: refined low-poly horror; cast-concrete switchback, 1.6 m wide, two flights of 12 steps, 2.4 m square landing, 3 m headroom; rough concrete walls with formwork seams, yellow anti-slip nosing on each step partly worn through to black, black shoe scuffs fading upward along the base; landing wall with large stencilled level letter and up-arrow, blurred paint run, a half-open distribution box with breakers, red emergency lamp; stainless handrail on one side with rust and loose joints, a drainage groove below it; shaft inner walls showing hanger bolts and one through conduit, sinking into black fog below; an empty ceiling socket at the landing, conduits climbing the wall; concrete steps worn round at edges, an oil trace on the terrazzo landing; a slit of cold white light from the top landing door lighting the upper flight and dust, lower flight only faint red emergency light; camera at the lower mouth looking up 15 degrees, 16:9, 72 degree wide lens, steps compressing upward; no legible text, no characters.',
  Z04: 'B0 ground lobby, exits sealed: refined low-poly horror; 12 x 9 m hall, 4.2 m ceiling; off-centre reception counter south of middle with stone top, fogged acrylic screen, telephone, blank visitor ledger, flip calendar, pen; half-faded A4 safety notice on the back wall, illegible; the whole west wall milky glass block, murky inside, pure black outside, grey mortar joints, a concrete stretch by the elevator; east side a three-arm rusted turnstile with an old ID card jammed in it, behind it a welded-shut gate with wrapped chain, padlock, weld beads, leftover warning tape, blackness beyond; north wall a black granite stele with only shallow carved hollows, a dead flower bouquet and fallen leaves before it, an old bulletin board with faded sheets; south-west stainless elevator doors stuck half open onto a dark car, button panel dead; four dust-shaded emergency lamps on the ceiling, two dead, suspended duct and fan, missing grille panel; grey terrazzo with aggregate speckles, yellow tactile line, a long dark drag mark toward the gate, a small oil patch before the counter, damp reflective floor by the glass block; floating dust and faint mist, overall grey-green; camera four metres before the turnstile, level, offset right, 16:9, 70 degrees, gate and elevator framing a dead end; no legible text, no characters.',
  Z05: 'B0 welcome corridor, the lamp gallery: refined low-poly horror; a narrow 22 m hall, 2.0 m wide, 3.0 m ceiling, one-point perspective; six display light boxes alternate with two projecting glass vitrines along the walls, the first five boxes dead, interiors holding out-of-focus old lab photos and human silhouettes; vitrines contain specimen jars with yellowed liquid and blurred labels; walls of old off-white 15 cm tiles, blackened joints, hollow peeling patches, concrete bands and horizontal conduit between bays, taped joints at waist level; six pendant lamps overhead, five dead, only the last burning, dusty shade, uneven drop, one dripping pipe; polished dark green terrazzo reflecting the single bulb into a long streak, curved trolley marks and damp base marks; far end a welded-shut door with weld beads, leftover tape, handle removed, two empty crates before it; only the warm bulb and surrounding black, slightly heavier fog; eye height 1.7 m on axis, 16:9, 66 degrees; no legible text, no characters.',
  Z06: 'Maintenance shaft behind the wall gap: refined low-poly horror; a tight service passage 1.45 m wide, 6 m long, 2.7 m high; steel grating floor, black below with pipes visible, rusted grating, shallow puddles; left wall alternating concrete and lagged steam pipe with yellowed insulation, exposed wire mesh, dripping condensation, one red valve; right wall concrete with coiled cable and taped joints, a faded illegible pipe diagram sticker, a cable-spool hook; end wall with an embedded vertical ladder, rusted rungs, slippery feet, concrete shaft wall with guide rails and brackets; gap-edge plaster rubble, exposed rebar, black stencil marks; low concrete ceiling with one thick insulation pipe, a work lamp hanging from a hook; the lamp 3000K amber, cobwebbed shade, lighting only a two-metre circle, a faint warm glow from B2 deep in the shaft; scattered bolts, an abandoned glove; the gap behind dimming, rebar silhouetted; damp fog lying low; camera just inside the passage looking down toward the ladder, 16:9, 78 degree wide lens; no legible text, no characters.',
  Z07: 'B2 archive hall, the ear level: refined low-poly horror; 16 x 14 m, 4.0 m ceiling; twelve steel cabinets in a 4 x 3 three-row array, each 2.0 m tall with fifteen drawers, polished handles, dusty tops, blank number plates, aisles 1.2 m wide; on the east wall a heavy six-digit alloy door with circular dial and keypad, six indicator lamps lit three and dark three, yellow-black frame strip; at the south aisle mouth a keypad console with slanted steel top, six number wheels, confirm key, a torn note; a half-open north wooden door leaking instrument-green light, acoustic foam on its face, rusted handle; a narrow service door in the south wall; rough concrete walls marked with red, blue and yellow wide tapes dividing sections, edges curling, stencilled numbers worn away, an old round clock stopped at 11:47, a graphic quiet sign, rust water stain at base; two rows of cool 4200K T8 tubes, two dead left, one flickering right, missing grille panel, suspended raceway and fire pipe, one fan; terrazzo floor with faded white arrows to the alloy door, scattered cartons, trolley marks, step stool, floor fan, punch clock, extinguisher, a stack of unfiled documents; green fill from the door seam, heavy fog swallowing the deepest cabinets; camera at the south aisle mouth, level and slightly up, 16:9, 70 degrees; no legible text, no characters.',
  Z08: 'B2 aisle between cabinets and hiding locker: refined low-poly horror; a 1.2 m wide, 8 m long aisle between two steel cabinet rows; left cabinet door ajar, a drawer pulled out, papers spilled, concrete back panel with rust and tape residue, an illegible checklist of ticks; on the right a 2.2 m steel hiding locker with grille door, old coat and hook inside, blackness within; end wall with a faded chalk body outline, damp base marks; dusty cabinet tops with a paper box and loose folders; low ceiling, exposed cable bundle, one dead tube above the aisle; terrazzo floor scattered with document sheets, a dropped unlit torch, mop and bucket, scuffed footprints; light only from a sliver of cool white at the far end and floor reflection, the rest crushed dark, low fog; camera crouched 1.1 m looking down the aisle toward the light, 16:9, 74 degrees; no legible text, no characters.',
  Z09: 'B2 listening room: refined low-poly horror; a 6 x 5 m room, 2.8 m ceiling; the north wall a bank of eight reel-to-reel tape machines, 25 cm reels, tape half wound, green indicator lamps, steel console and headphone rack below with six tangled pairs; east wall dark grey egg-crate foam, dented and peeling, an anatomical cochlea line drawing without text; south wall a large window onto the archive, fogged glass with handprints, old headphones and cord on the sill; west side three directional microphones, oscilloscope and spectrum analyser with green traces, patch bay dense with jumpers; concrete ceiling with partial foam, one fan, raceway along top; dark rubber matting curled at edges, loose cables, chair marks; a warm desk lamp, mug of cold tea, open illegible notebook, old aural thermometer, tape boxes; lit mainly by monitor green with warm lamp fill, splitting the room in two; camera two metres inside the door, level, tilted down 8 degrees, 16:9, 68 degrees; no legible text, no characters.',
  Z10: 'Freight lift B2 to B3: refined low-poly horror; a cage goods lift with wire-mesh rusted frame gate, car 2.4 x 2.0 m; car walls of riveted steel plate with oil stains and rust, a graphic load-rating plate; inside a yellow explosion-proof bulb, steel plate floor with oil marks, four-level button panel with B2 lit red, rest dead; shaft concrete walls, guide rails, counterweight ropes, hydraulic lines and an oil puddle, one red glow deep below; concrete apron outside with blurred level lettering and black arrow, distribution box and extinguisher; steel beams and suspension chains at shaft top; warm car light as key, red glow deep in shaft, fog rising along the shaft; camera three metres outside the landing, level, 16:9, 72 degrees, half-open grille framing the shot; no legible text, no characters.',
  Z11: 'B3 surveillance corridor, the eye level: refined low-poly horror; a 30 m hall, 3.0 m wide, 3.4 m ceiling, one-point perspective; every four metres a giant eyeball set into both walls - 0.5 m sphere, bloodshot, blue-grey iris, metal ring eyelid and bracket, wet highlight, some lids half closed, eight in total; each casts a 45 degree pale blue-white cone sweeping the corridor, dust visible inside; cold grey-blue concrete walls with continuous horizontal conduit, small white square stickers with illegible numbers, peeled patches; ceiling cable trays and coiled wiring, four explosion-proof lamps two lit, missing grille; dark grey epoxy floor with soft sheen, a red warning line, scuffed footprints outside alcoves; every six metres a 2 x 2 m dark alcove, pitch black but for a sliver of light; the hard-edge rhythm of cones and darkness is the main composition; camera at the start on axis, 16:9, 66 degrees; no legible text, no characters.',
  Z12: 'B3 dark alcove off the corridor: refined low-poly horror; a 2 x 2 m recess, 2.6 m high, three walls and one open side, nearly pitch black; concrete walls, an opened breaker box with lid swung aside, breaker rows, cable-spool hook, taped joints; a blurred distribution diagram on the side wall, illegible lines and numbers; grime around the base, dusty footprints on the epoxy floor, extinguisher, steel tool case, scattered screws and fuses, old torch; outside the opening the edge of a blue-white light cone slices 30 cm in, a hard bright band; low ceiling with one cable entry; camera inside looking out, 16:9, 76 degrees, low light; no legible text, no characters.',
  Z13: 'B3 monitoring centre: refined low-poly horror; an 8 x 6 m room, 3.0 m ceiling; the west wall of dark acoustic panels holds a 4 x 3 grid of twelve CRT monitors, beige casings, most static or black, two carrying corridor footage, buttons and indicator lamps below screens; a long console beneath with keyboard, tape recorder, label printer, radio, three office chairs with split vinyl; east wall covered in sticky notes as blank colour blocks, a roster of grid and colour bars, cables at the base; north acoustic door with foam face and rusted handle, a hollowed-out camera lens hanging by a monitor; south wall a hand-drawn surveillance plan, illegible; ceiling fan and two lamps one lit, raceway and cable bundle, a sunken ceiling panel; dark reflective tiles, scattered tapes and chair marks, grime at the door; coffee cups and ash, a tape stack; lit mainly by blue-white CRT glow at console height, rest dark; camera 3.5 m before the monitor wall, level, 16:9, 70 degrees; no legible text, no characters.',
  Z14: 'Airlock B3 to B4: refined low-poly horror; twin heavy steel airlock doors with circular portholes, rubber seals, pressure gauges and hand wheels, a 3.3 m chamber between them, 2.7 m wide, 2.8 m high; floor with yellow-black hazard frame and drainage grating, side eyewash station and protective-suit hook, cuffs drooping, graphic clean-area sign; six ring nozzles and piping on the inner walls, white fog spilling from nozzles and rolling along the ground; one cool explosion-proof lamp overhead, beam scattering through fog; gauge needles low behind dirty glass; anti-slip steel floor with shallow puddles, a dropped rubber glove, extinguisher; composition centres the inner porthole with fog folding in from both sides; camera inside the outer door facing the porthole, 16:9, 74 degrees; no legible text, no characters.',
  Z15: 'B4 reagent store, the nose level: refined low-poly horror; 18 x 12 m, 5.0 m ceiling; six rows of four-tier steel shelving with glass bottles and amber plastic drums, labels blurred, rusted feet, dusty tops, aisles 1.0 m wide; three odour-masking fog zones where white mist pours from floor machines, rolling knee-high, each bounded by a small graphic plaque; walls of clean white 30 cm tiles, grey joints, yellowed patches, a green chemical-storage band at waist height, exhaust ducts, eyewash station, extinguisher, suit rack; two stainless sliding doors on the east wall with polished tracks; pale grey epoxy floor with yellow cross-hatching and graphic prohibition marks, reflective liquid pools; two rows of cool explosion-proof lamps, one flickering, ventilation ducts, shelf uprights, missing grille; green glow from the cold store; scattered glass shards, a tipped drum, yellow apron, loose caps, mop and trolley; the layering of fog and shelves is the key composition; camera at the shelf end, level with 5 degree tilt, 16:9, 72 degrees; no legible text, no characters.',
  Z16: 'B4 compounding room: refined low-poly horror; a 7 x 5 m room, 2.9 m ceiling; a fume hood on the north with glass sash half open, distillation glassware and condenser inside; a stainless bench along the east with centrifuge, balance, burette stand, draining rack and a row of reagent bottles; west shelf with sample bottles and reagent boxes, a yellow apron on a hook; a sink with dripping tap in the south-west; south wall a whiteboard half wiped clean, faint chalk arrows and marks; white tiled walls; concrete ceiling with hood exhaust, one lamp, extraction fan; pale grey epoxy floor, yellow hazard tape outlining a spill zone, mop, upturned measuring cylinder, scattered glass; an open illegible notebook and pencil on the bench; lit by hood light and desk lamp in cool greenish 4500K, rest dark; camera just inside the doorway, level with slight tilt, 16:9, 70 degrees; no legible text, no characters.',
  Z17: 'B4 cold store and fog room: refined low-poly horror; a 6 x 6 m cold room, 3.0 m ceiling; a steel grille door half open, frosted frame, frozen handle; stainless walls sheeted in frost patterns with small icicles; thin ice and puddles on the floor, fog pouring out along the threshold; reagent drums and sample crates on the rack, thermometer and illegible log on the wall; at the rear a hydraulic lift platform with steel deck, chains, red hazard frame; cold blue LED strip overhead, frosted duct, hanging chains; cold blue reflective floor, scattered frost, a frozen rag; the cold strip is the only light, cyan highlights on frost; camera outside the door looking in, 16:9, 72 degrees, low light; no legible text, no characters.',
  Z18: 'B5 core chamber, the mouth level: refined low-poly horror, gore only as dark stains, no visceral detail; an open bay 20 x 18 m, 6.0 m ceiling; a central shallow depression ten metres across holding a huge mouth flush with the floor, 6 m across, grey-white lip rim, inner tooth ring, wet sheen, slowly opening and closing, dark drag marks radiating outward; three wrecked consoles in a triangle, slanted steel tops, cracked screens, hanging cables; a heavy hydraulic gate on the east with progress light strip, yellow-black frame, hydraulic cylinders and lines; concrete walls overgrown with biological coating, flesh-toned membrane climbing the walls, vein-like conduits to the ceiling, patches raised, torn membrane edges, chalky pale fragments and dark stains at the base; a surgical lamp and broken hanger overhead, snapped cables dangling, ceiling pipes wrapped in membrane; dark epoxy floor, wet reflection around the mouth; a dropped stretcher, shattered culture glass, scattered tools, cloth scraps; dim red uplight from the floor with murky green fill at the gate, the two colours staining the membrane; camera at the entrance, level with 10 degree tilt, 16:9, 68 degrees, mouth and gate on a diagonal; no legible text, no characters.',
  Z19: 'Final chase corridor: refined low-poly horror; a straight 60 m hall, 3.2 m wide, 3.6 m ceiling; concrete alternates with mirrored stainless panels every eight metres, streaked, cracked, warped reflection, concrete sections with huge stencilled arrows and faded distance marks, peeled render, exposed conduit; red chase light strips run the length, extinguishers and discarded control boxes on walls; ceiling emergency lamp sequence - bright near, half dead middle, black far - exposed pipes and hangers; dark epoxy floor with random obstacles: toppled trolley, fallen conduit, rubble pile, burst steam pipe venting white mist, tipped metal cabinet; a terminal at the far end with slanted top, progress light ring, trailing cables; steam and fog turn distance into silhouette, mirrors reflecting red light in long streaks; camera low at 1.2 m on axis, 16:9, 76 degree wide lens for speed; no legible text, no characters.',
  Z20: 'Final room, octagonal: refined low-poly horror, no face visible, no explicit gore; an octagonal chamber 10 x 10 m, 4.5 m ceiling; at the centre a white stone slab with a thin mat and a neatly folded white dress, its folds implying crossed hands; beside it a small table with an open note, a dying candle, a glass of water; white paint peeling in sheets to grey plaster, walls dense with carvings of varying depth - grooves only, illegible - one short run bleeding dark red at its end; old clothes and a glass jar at the wall base, loose pages; stone arch doorway without door, a worn kneeling ring before it; concrete ceiling with central hanging ring and lamp socket; pale terrazzo, a polished area around the slab; a single overhead white cone two metres across picking out the slab only, everything else black and fading outward; camera in the doorway, level, 16:9, 62 degree narrower lens, slab and light cone centred, carved wall behind; no legible text, no face.',
  Z21: 'Corridor of mirrors, fifth loop: refined low-poly horror; a hall 3.2 m wide, 3.2 m high, visually infinite through mirror reflection; full-height mirrors in black metal frames both sides, mottled with water-silver decay, each reflecting multiple pale grey faceless silhouettes, differently posed, at different distances; black marble floor with white veining, reflecting like water; at the far end four abstract stone carvings in a row - ear, eye, nose and mouth geometric masses, 2.5 m tall, weathered, beside a double door, one leaf an up-arrow, one a stop bar, no words; a single row of ceiling lamps dying out one by one toward depth; a dropped earplug at the wall base; camera at the centre on axis, 16:9, 64 degrees, mirrors producing symmetrical endless repetition; no facial features, no legible text.',
  Z22: 'B1 boiler and pipe room, valve-pressure puzzle: refined low-poly survival-horror environment, clear facets, beveled corners, grime as decals; a 7.0 x 5.0 m mechanical room, 3.0 m ceiling, eye height 1.7 m; three rusted boilers along the east wall, riveted brown-red steel plates, small black fire windows, chimney pipes bending to the ceiling, rivets and oil stains; west wall a welded steel operating bench with three handwheel valves painted red, yellow and green left to right, polished wheel hubs, a faded illegible pipe diagram sticker on the wall; north wall a 15 cm main steam pipe running across three round pressure gauges with smudged glass and needles sitting in the red arc, hanger bolts and lagged branch pipes; south wall an insulated double steel door with asbestos core, riveted frame and red handwheel, condensation on the frame, a puddle before it; low concrete ceiling with a thick insulated pipe running north-south, a dusty axial fan and pipe hangers; anti-slip steel plate floor with grip pattern, oil traces and condensate puddles, a yellow footmark line leading to the bench; props: wrench, spare valve gasket, abandoned heat gloves, bucket, rusted drum, loose bolts and clamps, wall extinguisher, a swinging work lamp; lit by a single 3000K amber work lamp hanging over the bench, a dim red glow through each boiler fire window, corners crushed dark, low fog hugging the floor, occasional steam puffs at joints; three gauge needles swing to a green arc and their circuit lamps turn green when valves are opened in the red-yellow-green order, wrong order vents white mist and shakes needles red before resetting; camera on the east-west axis, 16:9, 70 degrees; no legible text, no characters, no gore.',
  Z23: 'B2 sealed archive vault, drawer-order puzzle: refined low-poly horror; a 5.0 x 4.0 m windowless room, 2.9 m ceiling; two rows of dark brown wooden drawer cabinets along the north and south walls, twelve narrow drawers per side with polished brass pulls, red, blue and yellow colour-strip markers without text, three drawers ajar holding yellowed dossier boxes and a rolled cloth curtain; a 1.0 m central aisle; east wall concrete with an embedded steel hidden compartment holding three round slots, a row of sockets and raceway at the base; west wall the entry wooden door lined with acoustic foam, an old coat and a stack of folders hung behind it, a graphic sealed-area plaque; concrete ceiling with a row of enclosed T8 fixtures, only one burning, raceway along the top; dark rubber matting curled at edges, loose dust pages, an overturned small stool; props: dossier boxes, one-wheel trolley, measuring tape, old brush and ink box, dust cloth, bookends; lit by a single cool 4200K tube, a murky green fill toward the compartment, thin fog, paper-white glowing through drawer gaps; three correct volumes slide into the compartment slots with a brass latch click and warm to amber; camera two metres inside the door, level, 16:9, 68 degrees; no legible text, no characters.',
  Z24: 'B3 electrical fuse room, circuit-wiring puzzle: refined low-poly horror; a 5.0 x 3.5 m utility room, 2.9 m ceiling; north wall three breaker panels with half-open black steel doors, red-and-black toggle levers, breaker rows, jumper hooks and taped joints; south wall a fuse rack with two empty slots beside two installed glass fuses, a spare fuse box on the wall with different rated colour rings; east wall a cable tray gathering black bundles along the top, a blurred illegible circuit diagram; west wall an insulated work bench with pliers, jumper leads and a record board, a flashlight and extinguisher hung on the wall; concrete ceiling with one cool explosion-proof lamp, cable conduits along the top; dark grey epoxy floor with a yellow-black hazard frame around the bench, scattered screws and fuse holders; props: insulated gloves, tape roll, old torch, steel toolbox; lit by a 4000K cool lamp, panel indicator lamps glowing blue-white as circuits close; two correct fuses and one restored jumper bring a segment online, wrong rating puffs smoke and kicks the lever back; camera just inside the doorway, level, 16:9, 70 degrees; no legible text, no characters.',
  Z25: 'B4 animal holding cage wing, scent-maze puzzle: refined low-poly horror; a 9.0 x 6.0 m former animal wing, 3.2 m ceiling; two rows of old iron cages along the north and south walls, bolted cage doors, bedding trays, yellowed litter, mostly empty cages, rust patches on the frames; three passages between the rows, the middle one walled off; south wall a row of ventilation louvers, some bent loose; east wall a fenced raw-material rack with a wire-mesh door and latch, sealed jars and burlap sacks on shelves; west wall the stainless sliding entry, a row of deodorant tins and censers at the base, two floor fog machines ducted to the wall; ventilation duct and cage uprights overhead, two explosion-proof lamps one flickering; pale grey epoxy floor with bedding stains under cages, brown-yellow scent strips marking passages, low mist flowing along the ground; props: loose bedding, iron clips, bucket, old rubber gloves, tipped feed bowl; lit by cool white lamps, a grey-green glow toward the rack, medium fog, deep cage shadows; the correct ventilation branch leaves a mist-free channel while wrong branches thicken and darken; camera inside the sliding door looking down the cage rows, 16:9, 72 degrees; no legible text, no characters, no animal bodies.',
  Z26: 'B4 weighing and compounding room, recipe-mixing puzzle: refined low-poly horror; a 5.0 x 4.4 m small lab, 2.9 m ceiling; central stainless weighing bench with an analytical balance; north wall a reagent shelf with rows of amber glass and plastic bottles, blurred labels, rusted feet, dusty tops; east wall a stainless pass-through hatch holding an empty graduated cylinder, a sink with dripping tap below; south wall a burette stand with three burettes and a draining rack for glassware, white tiles slightly yellowed; west wall the sliding entry, a yellow apron hook and goggles by the door; concrete ceiling with hood exhaust duct, one lamp and an extraction fan; pale grey epoxy floor, yellow hazard tape outlining the weighing zone, an upturned cylinder and glass fragments swept to the corner; props: reagent bottles, stirring cone, open illegible notebook, pencil, coaster, rubber stoppers, loose caps; lit by hood and bench lamp in cool greenish 4500K, liquid surfaces catching side light, very thin fog; three reagents added in the A-three-spoon, B-two-spoon, C-one-drop order turn the liquid from grey to pale green, brown means reset; camera just inside the door, level with slight tilt, 16:9, 70 degrees; no legible text, no characters.',
  Z27: 'B5 gate backup machinery room, lever-and-gear pressure puzzle: refined low-poly horror; a 6.0 x 4.0 m plant room, 3.4 m ceiling; north wall three exposed gear sets with meshing iron teeth, rust and oil stains, broken partial guards; south wall three accumulator pipes running to external hydraulic cylinders, three pressure gauges with low needles; east wall a lever frame with three black levers and red grips, white index marks in the slot grooves rather than text, bolted to concrete; west wall the side entry, extinguisher and repair toolbox beside it; steel beams and hanging chains overhead, snapped cables dangling, one dim red emergency lamp; dark epoxy floor with oil drag marks, a puddle under the gear sump; props: accumulator tank, oil can, loose bolts, gear cover, old belt, cotton waste; lit by a low dim red emergency lamp, a murky green reflection on gauge glass once pressure builds, medium-dark fog; three levers pulled to their index marks in the shown order engage the gears and raise the needles, a wrong catch jams the gear and springs the lever back; camera at the entrance, level, 16:9, 70 degrees; no legible text, no characters, no gore.',
  Z28: 'B0 hidden room behind the reception counter, badge-order puzzle: refined low-poly horror; a narrow 3.5 x 2.5 m crawl-in mezzanine, 2.7 m ceiling; a cork message wall with three faded photographs left to right, their silhouettes unreadable, three round polished slots beneath them; side wall three wooden shelves holding old ID sleeves, a brass badge box and a rope-tied notebook; entry wall a movable wooden panel behind an old cloth curtain, worn frame; opposite concrete wall with damp marks, an embedded hidden compartment with a brass latch, dust balls and fallen leaves at the base; low mezzanine ceiling with one conduit, one small 2700K amber wall sconce; old wooden floor, dusty with loose pages; props: three badges, keyrings, dried petals, old keys, dust cloth; the single warm sconce, a cold grey fill at the compartment, no fog, dust floating in the beam; three badges pressed into their slots in the left-to-right photograph order turn the brass lock and spring the compartment open a crack; camera at the mezzanine entrance, level, 16:9, 64 degrees; no legible text, no characters.',
  Z29: 'Fifth-loop memory statue chamber, four-sense touch-order puzzle: refined low-poly horror; an 8.0 x 6.0 m ritual room, 3.6 m ceiling; four abstract stone sculptures in two rows - ear, eye, nose and mouth geometric masses, 2.5 m tall, weathered stone faces - each on a plinth with a press pad; central circular stone dais; dark side walls with relief lines resembling four sensory circuits, a low light slot along each base; far wall a double door, one leaf carved with an up-arrow, one with a stop bar, no words, a polished round area before it; entry wall a mirrored frame reflecting only pale grey faceless silhouettes; black marble floor with white veining reflecting like water; ring ceiling lamps lighting one by one, black-grey slabs repeating the symmetry; one dropped earplug as an easter egg; initially dark with only a cold grey ring at each plinth, a correct touch warms that sculpture in pale white, wrong order extinguishes all and resets; the ear-eye-nose-mouth order from hearing, seeing, smelling, touching lights the four statues in sequence and opens the far double door; camera on the central axis, level, 16:9, 64 degrees; no facial features, no legible text, no characters.',
  Z30: 'Z30 Security Guard Post (B0): low-poly survival-horror room, 3.6 x 3.2 m floor, 2.7 m ceiling, 0.1 m walls, south 0.95 x 2.1 m steel door with brass handle; upper rough concrete and lower 1.1 m desaturated olive-grey kick-paint band; steel duty bench 1.6 x 0.75 x 0.75 m with four square legs, north black steel monitor wall with 12 separate 0.35 x 0.25 x 0.08 m housings at 1.4-1.7 m, east key cabinet with brass hooks, east baton rack with hanging wooden baton, folding chair; register book, two-knob desk radio, tin mug, round wall clock, dropped flashlight; overhead 4200K T8 tube, weak blue-white monitor spill, deep corner shadows, low floor fog; RoomShell/Furniture/Props/Fixtures/Lights hierarchy; no legible text, no people, no blood, no neon.',
  Z31: 'Z31 Mailbox and Bulletin Corridor (B0): low-poly survival-horror narrow corridor 12.0 x 2.0 m, 2.7 m ceiling, west entry steel door from lamp gallery, closed east end wall; concrete lower kick band; two 2.0 x 0.18 x 1.6 m steel mailbox banks on north and south walls each with 12 separate 0.16 x 0.20 m doors and brass knobs; two 1.8 x 1.2 m softwood bulletin boards with clipped blurred papers; 1.6 x 0.35 x 0.45 m wooden bench with envelope stack; umbrella bucket with leaning folded umbrella; scattered floor letters; ceiling T8 tube row with one cool tube lit at mid, far end dim, thin floor fog; RoomShell/Furniture/Props/Fixtures/Lights hierarchy; no legible text, no people, no blood, no neon.',
  Z32: 'Z32 Shared Bathroom (B1): low-poly survival-horror room 6.0 x 3.6 m, 2.7 m ceiling, south entry steel door; lower 1.6 m white ceramic tile with dark grout, yellowed edges and mold patches, upper concrete; three half-height 0.9 m tiled shower partitions on east side framing three 0.9 x 0.9 m stalls with chrome shower heads and cloth shower curtains (one drawn aside); three west ceramic washbasins 0.5 x 0.45 m on 0.75 m pedestals with taps beneath a foggy 1.8 x 0.6 m long mirror; recessed north drain channel; leaning 1.3 m wooden mop and tapered galvanized bucket in corner; RoomShell/Furniture/Props/Fixtures/Lights hierarchy; no legible text, no people, no blood, no neon.',
  Z35: 'Z35 Tape Archive Room (B2): low-poly survival-horror narrow archive 5.2 x 4.2 m, 2.9 m ceiling, off the listening room; two rows of dark steel shelving along north and south walls filled with reel-to-reel tape boxes in muted brown, grey and olive stripes, no writing on boxes; central bench between the rows with a repair tape deck, a spool of tape, headphones hanging on the bench edge, dust cloth and label box; west concrete door with a small viewing slot, east embedded narrow hiding cabinet between shelves; dark rubber matting curled at edges, loose tape reels and a note pad on the bench; ceiling lagged pipe and a single 2700K amber work lamp over the deck; warm amber bench lamp primary, murky green shelf fill, thin fog between aisles, dust in the lamp beam; RoomShell hierarchy; no legible text, no people, no gore, no neon.',
  Z38: 'Z38 Video Surveillance Machine Room (B3): low-poly survival-horror machine room 5.2 x 4.7 m, 2.9 m ceiling, behind the monitoring centre; north wall a display wall of twelve small monitors in dark steel frames, several static snow, a few dim corridor stills, blue-white light spilling onto the bench; south row of VTR racks with tape decks, red and green signal lamp columns, overhead cable bundles in a tray; east duty bed with folded grey blanket, pillow, record board and headphones on a side table; west half-open steel door to the monitoring centre, cable raceway and wall extinguisher; dark epoxy floor with yellow-black hazard frame around the bench, loose reels and screws; ceiling cable conduits, dim cool lamp and AC vent; blue-white screen fill, one 4000K bench lamp, rack lamps as small accents, medium fog near floor, deep rack shadows; RoomShell hierarchy; no legible text, no people, no gore, no neon.',
  Z40: 'Z40 Specimen Processing Room (B4): low-poly survival-horror lab 4.8 x 4.3 m, 2.9 m ceiling, in the abandoned reagent wing; east row of specimen cabinets with glass doors holding sealed jars of muted silhouettes, no detailed shapes inside; central stainless processing bench with analytical tray, brush, latex gloves on a hook, record board and stirring container; west trolley with sealed jars and a blurred unreadable tool rack; south steel entry door, tiled skirt band with yellowed chemical stains; north sink with dripping tap and glassware drying rack; pale grey epoxy with darkened spills at the bench, tipped jar by the cabinet, worn apron on the door; ceiling exhaust hood duct, greenish 4500K hood lamp and extraction fan; cool greenish hood lamp primary, weak side reflection on liquid surfaces, very thin fog, damp tiles in shadow; RoomShell hierarchy; no legible text, no people, no gore, no organs, no neon.',
  Z43: 'Z43 One-Way Glass Observation Corridor (B5): low-poly survival-horror curved observation corridor 3.0 x 8.0 m, 3.4 m ceiling, around the core chamber; west wall a continuous run of dark tinted one-way glass, behind it only dim undistinguishable dark space, the glass reflecting the corridor interior back at the viewer: observation chair, record board on a rail, heavy cloth curtain drawn at one end; east dark concrete with recessed wall lamp slots, steel handrail following the curve, small record board with graphic marks only, no words; north end half-open steel door to the core chamber antechamber, south end curtained alcove; dark polished stone floor with faint lamp reflections, scuff marks along the rail; ceiling ring of recessed dim lamps and cable conduit; dim wall-slot lamps, glass reflection a pale grey duplicate of the room, space behind glass almost black, low drifting fog, long rail shadows; RoomShell hierarchy; no legible text, no people, no gore.',
};

/** Base 3D geometry footprint (world X × Z × Y) + Section 4 representative exact dimensions */
/**
 * Compact, mechanical, hiding, or ceremonial spaces that stay identical to Loop 1 (F0)
 * across all loops so they never stretch or subdivide unnaturally.
 */
export const FIXED_SCALE_ZONES = new Set<ZoneId>([
  'Z01', // B1 107 單人宿舍（起始房）
  'Z06', // B1→B2 牆縫檢修通道（狹窄暗道）
  'Z08', // B2 櫃間狹道與躲藏櫃
  'Z09', // B2 監聽室（小型隔音觀察室）
  'Z10', // B2→B3 貨梯井與貨梯廂
  'Z12', // B3 走廊暗區凹室（2×2 m 凹槽）
  'Z13', // B3 監控中心（緊湊 CRT 監控隔間）
  'Z14', // B3→B4 氣密隔離室（雙門氣閘）
  'Z16', // B4 配藥間（緊湊通風櫃實驗室）
  'Z17', // B4 冷藏庫與白霧間（步入式冷庫）
  'Z20', // 最終八邊形房間（中央石台單束光終室）
  'Z21', // 五週目・鏡之迴廊（無限反射窄鏡廊）
  'Z30', // B0 保安值班室（7201map vdb 0.1 獨立模型場景）
  'Z31', // B0 信箱與公告走廊（7201map vdb 0.1 獨立模型場景）
  'Z32', // B1 共用淋浴與盥洗室（7201map vdb 0.1 獨立模型場景）
  'Z35', // B2 磁帶存放庫（緊湊檔案室）
  'Z38', // B3 監視器機房（緊湊機房）
  'Z40', // B4 標本處理室（緊湊實驗室）
  'Z43', // B5 單向玻璃觀察廊（環繞核心室窄廊）
]);

export function isFixedScaleZone(zoneId: ZoneId): boolean {
  return FIXED_SCALE_ZONES.has(zoneId);
}

export const ZONE_BASE_GEOMETRY: Record<ZoneId, ZoneBaseGeometrySpec> = {
  Z00: { width: 18.5, depth: 9.6, height: 22.0, isCorridor: false, axis: 'room', gridColsC: 4, gridRowsC: 2 },
  Z01: { width: 3.8, depth: 4.5, height: 2.7, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z02: {
    width: 18.0,
    depth: 2.5,
    height: 2.7,
    isCorridor: true,
    axis: 'x',
    gridColsC: 4,
    gridRowsC: 1,
    exactDims: { A: [25.5, 2.8, 3.0], B: [36.0, 3.1, 3.3], C: [72.0, 3.5, 3.7] },
  },
  Z03: {
    width: 3.6,
    depth: 6.2,
    height: 4.8,
    isCorridor: false,
    axis: 'room',
    gridColsC: 1,
    gridRowsC: 4,
    exactDims: {
      A: [3.6, 6.2, 7.0],
      B: [3.6, 6.2, 11.3],
      C: [3.6, 6.2, 20.0],
    },
  },
  Z04: {
    width: 12.0,
    depth: 9.0,
    height: 4.2,
    isCorridor: false,
    axis: 'room',
    gridColsC: 1,
    gridRowsC: 1,
    exactDims: { A: [17.0, 12.7, 4.5], B: [24.0, 18.0, 4.8], C: [36.0, 27.0, 5.4] },
  },
  Z05: {
    width: 22.0,
    depth: 2.5,
    height: 3.0,
    isCorridor: true,
    axis: 'x',
    gridColsC: 4,
    gridRowsC: 1,
    exactDims: { A: [31.1, 2.8, 3.3], B: [44.0, 3.1, 3.6], C: [88.0, 3.5, 4.0] },
  },
  Z06: { width: 6.0, depth: 1.45, height: 2.7, isCorridor: true, axis: 'x', gridColsC: 1, gridRowsC: 1 },
  Z07: {
    width: 16.0,
    depth: 14.0,
    height: 4.0,
    isCorridor: false,
    axis: 'room',
    gridColsC: 4,
    gridRowsC: 2,
    exactDims: { A: [22.6, 19.8, 4.3], B: [32.0, 28.0, 4.6], C: [56.0, 48.0, 5.0] },
  },
  Z08: { width: 2.6, depth: 8.4, height: 2.7, isCorridor: true, axis: 'z', gridColsC: 1, gridRowsC: 1 },
  Z09: { width: 6.0, depth: 5.0, height: 2.8, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z10: { width: 4.6, depth: 8.4, height: 4.2, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z11: {
    width: 30.0,
    depth: 3.0,
    height: 3.4,
    isCorridor: true,
    axis: 'x',
    gridColsC: 4,
    gridRowsC: 1,
    exactDims: { A: [42.0, 3.3, 3.6], B: [60.0, 3.6, 3.8], C: [90.0, 4.2, 4.1] },
  },
  Z12: { width: 2.0, depth: 2.0, height: 2.6, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z13: { width: 8.0, depth: 6.0, height: 3.0, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z14: { width: 2.7, depth: 3.3, height: 2.8, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z15: {
    width: 18.0,
    depth: 12.0,
    height: 5.0,
    isCorridor: false,
    axis: 'room',
    gridColsC: 4,
    gridRowsC: 2,
    exactDims: { A: [25.5, 17.0, 5.3], B: [36.0, 24.0, 5.6], C: [60.0, 40.0, 6.0] },
  },
  Z16: { width: 7.0, depth: 5.0, height: 2.9, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z17: { width: 6.0, depth: 6.0, height: 3.0, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z18: {
    width: 20.0,
    depth: 18.0,
    height: 6.0,
    isCorridor: false,
    axis: 'room',
    gridColsC: 4,
    gridRowsC: 2,
    exactDims: { A: [28.3, 25.5, 6.3], B: [40.0, 36.0, 6.6], C: [64.0, 56.0, 7.0] },
  },
  Z19: {
    width: 60.0,
    depth: 3.2,
    height: 3.6,
    isCorridor: true,
    axis: 'x',
    gridColsC: 4,
    gridRowsC: 1,
    exactDims: { A: [84.0, 3.5, 3.8], B: [120.0, 3.8, 4.0], C: [160.0, 4.4, 4.3] },
  },
  Z20: { width: 10.0, depth: 10.0, height: 4.5, isCorridor: false, axis: 'room', octagonal: true, gridColsC: 1, gridRowsC: 1 },
  Z21: { width: 3.2, depth: 28.0, height: 3.2, isCorridor: true, axis: 'z', gridColsC: 1, gridRowsC: 1 },
  Z22: {
    width: 7.4,
    depth: 5.4,
    height: 3.0,
    isCorridor: false,
    axis: 'x',
    gridColsC: 4,
    gridRowsC: 2,
    exactDims: { A: [10.5, 7.6, 3.3], B: [14.8, 10.8, 3.6], C: [29.6, 21.6, 4.0] },
  },
  Z23: {
    width: 5.8,
    depth: 4.6,
    height: 2.9,
    isCorridor: false,
    axis: 'x',
    gridColsC: 2,
    gridRowsC: 2,
    exactDims: { A: [8.2, 6.5, 3.2], B: [11.6, 9.2, 3.5], C: [23.2, 18.4, 3.9] },
  },
  Z24: {
    width: 5.8,
    depth: 4.2,
    height: 2.9,
    isCorridor: false,
    axis: 'x',
    gridColsC: 2,
    gridRowsC: 2,
    exactDims: { A: [8.2, 5.9, 3.2], B: [11.6, 8.4, 3.5], C: [23.2, 16.8, 3.9] },
  },
  Z25: { width: 9.0, depth: 6.0, height: 3.2, isCorridor: false, axis: 'x', gridColsC: 4, gridRowsC: 2 },
  Z26: {
    width: 5.8,
    depth: 5.0,
    height: 2.9,
    isCorridor: false,
    axis: 'room',
    gridColsC: 2,
    gridRowsC: 2,
    exactDims: { A: [8.2, 7.1, 3.2], B: [11.6, 10.0, 3.5], C: [23.2, 20.0, 3.9] },
  },
  Z27: {
    width: 6.0,
    depth: 4.6,
    height: 3.4,
    isCorridor: false,
    axis: 'x',
    gridColsC: 4,
    gridRowsC: 2,
    exactDims: { A: [8.5, 6.5, 3.7], B: [12.0, 9.2, 4.0], C: [24.0, 18.4, 4.4] },
  },
  Z28: { width: 3.5, depth: 2.5, height: 2.7, isCorridor: false, axis: 'x', gridColsC: 2, gridRowsC: 2 },
  Z29: { width: 8.0, depth: 6.0, height: 3.6, isCorridor: false, axis: 'z', gridColsC: 2, gridRowsC: 2 },
  Z30: { width: 3.6, depth: 3.2, height: 2.7, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z31: { width: 12.0, depth: 2.0, height: 2.7, isCorridor: true, axis: 'x', gridColsC: 1, gridRowsC: 1 },
  Z32: { width: 6.0, depth: 3.6, height: 2.7, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z35: { width: 5.2, depth: 4.2, height: 2.9, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z38: { width: 5.2, depth: 4.7, height: 2.9, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z40: { width: 4.8, depth: 4.3, height: 2.9, isCorridor: false, axis: 'room', gridColsC: 1, gridRowsC: 1 },
  Z43: { width: 3.0, depth: 8.0, height: 3.4, isCorridor: true, axis: 'z', gridColsC: 1, gridRowsC: 1 },
};

const COL_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function getZoneSubAreas(zoneId: ZoneId, scale: ScalePreset): SubAreaSpec[] {
  if (zoneId === 'Z00' || zoneId === 'Z04' || scale === 'F0' || scale === 'A' || isFixedScaleZone(zoneId)) return [];
  const geo = ZONE_BASE_GEOMETRY[zoneId];
  // Unknown / unregistered zone ids carry no base geometry; degrade to an
  // empty sub-area list instead of dereferencing `geo.axis`.
  if (!geo) return [];

  // Z03 Stairwell scales vertically by storeys (same 3.6×6.2m shaft footprint)
  if (zoneId === 'Z03') {
    if (scale === 'B') {
      return [
        {
          id: 'Z03-1F',
          shortCode: '1F',
          col: 0,
          row: 0,
          label: '第 1 層折返梯段',
          note: '自 B1 梯口起登（0 → 4.3 m），經北側中轉平台折返上抵第 1 層南側換層平台。',
          isSpine: true,
          centerNorm: [0, 0.25],
        },
        {
          id: 'Z03-2F',
          shortCode: '2F',
          col: 0,
          row: 1,
          label: '第 2 層折返與 B0 門',
          note: '續爬第 2 層兩段折返（4.3 → 8.6 m），頂端南牆為 B0 防火門冷白漏光。',
          isSpine: true,
          centerNorm: [0, -0.25],
        },
      ];
    }
    return [
      {
        id: 'Z03/C-L1',
        shortCode: 'L1',
        col: 0,
        row: 0,
        label: '第 1 層（0 → 4.3 m）',
        note: '底層 B1 入口與首層折返梯段，應急紅光與潮濕井壁。',
        isSpine: true,
        centerNorm: [0, 0.35],
      },
      {
        id: 'Z03/C-L2',
        shortCode: 'L2',
        col: 0,
        row: 1,
        label: '第 2 層（4.3 → 8.6 m）',
        note: '第二層全寬轉折平台與雙段梯級，垂直井眼向下沒入霧氣。',
        isSpine: true,
        centerNorm: [0, 0.12],
      },
      {
        id: 'Z03/C-L3',
        shortCode: 'L3',
        col: 0,
        row: 2,
        label: '第 3 層（8.6 → 13.0 m）',
        note: '第三層重複折返梯段與樓層橫條記號，井道貫通導管向上延伸。',
        isSpine: true,
        centerNorm: [0, -0.12],
      },
      {
        id: 'Z03/C-L4',
        shortCode: 'L4',
        col: 0,
        row: 3,
        label: '第 4 層與 B0 門（13.0 → 17.3 m）',
        note: '第四層頂端東側平台與 B0 鋼製防火門，門縫冷白光向下投入 20 m 深井。',
        isSpine: true,
        centerNorm: [0, -0.35],
      },
    ];
  }

  if (scale === 'B') {
    if (zoneId === 'Z07') {
      return [
        {
          id: 'Z07-B1',
          shortCode: 'B1',
          col: 0,
          row: 0,
          label: '近端入口半區',
          note: '窄維修門、密碼機、外側兩排檔案櫃陣；地面水磨石白箭頭起點。',
          centerNorm: [0, 0.25],
        },
        {
          id: 'Z07-B2',
          shortCode: 'B2',
          col: 0,
          row: 1,
          label: '遠端深處半區',
          note: '監聽室半開木門、深處櫃陣、灰絨毛球與抽屜異象；與 B1 之間留 1.8 m 開口。',
          centerNorm: [0, -0.25],
        },
      ];
    }

    if (geo.axis === 'x') {
      return [
        {
          id: `${zoneId}-B1`,
          shortCode: 'B1',
          col: 0,
          row: 0,
          label: '近端半區（起點側）',
          note: '沿走廊主軸近端半段，保留原地面導引線與光向通往中段連接開口。',
          centerNorm: [-0.25, 0],
        },
        {
          id: `${zoneId}-B2`,
          shortCode: 'B2',
          col: 1,
          row: 0,
          label: '遠端半區（終點側）',
          note: '沿走廊主軸遠端半段，承接終端出口接口與原規格道具群。',
          centerNorm: [0.25, 0],
        },
      ];
    }

    if (geo.axis === 'z') {
      return [
        {
          id: `${zoneId}-B1`,
          shortCode: 'B1',
          col: 0,
          row: 0,
          label: '近端半區（入口側）',
          note: '沿主軸近端半段，透過原門型／開口望向深處半區。',
          centerNorm: [0, 0.25],
        },
        {
          id: `${zoneId}-B2`,
          shortCode: 'B2',
          col: 0,
          row: 1,
          label: '遠端半區（盡頭側）',
          note: '沿主軸遠端半段，保留終端門洞、雕像或井道接口。',
          centerNorm: [0, -0.25],
        },
      ];
    }

    // Standard rooms split into near (+Z) / far (-Z) or left/right halves
    return [
      {
        id: `${zoneId}-B1`,
        shortCode: 'B1',
        col: 0,
        row: 0,
        label: '近端半區（入口側）',
        note: '近門半區，保留主要入口動線與原區核心道具組。',
        centerNorm: [0, 0.25],
      },
      {
        id: `${zoneId}-B2`,
        shortCode: 'B2',
        col: 0,
        row: 1,
        label: '遠端半區（深處側）',
        note: '遠端半區，與 B1 以原門型／開口貫穿，維持相同材質卡與道具密度。',
        centerNorm: [0, -0.25],
      },
    ];
  }

  // Scale C: 4–8 grid sub-rooms (columns A–D left→right, rows 1–3 near→far)
  if (zoneId === 'Z07') {
    // Exact Section 5 2x4 grid demonstration for Z07 Archive Hall
    return [
      { id: 'Z07/C-A1', shortCode: 'A1', col: 0, row: 0, label: '外櫃陣一', note: '近門左翼外排十五層檔案櫃陣與紙箱。', centerNorm: [-0.375, 0.25] },
      { id: 'Z07/C-B1', shortCode: 'B1', col: 1, row: 0, label: '中央走道（主脊）', note: 'B1–B2 主脊走道近段，地面水磨石白箭頭貫穿前後。', isSpine: true, centerNorm: [-0.125, 0.25] },
      { id: 'Z07/C-C1', shortCode: 'C1', col: 2, row: 0, label: '密碼機＋合金門', note: '斜面六位密碼輸入機與東側六位密碼合金門（三亮三暗燈）。', centerNorm: [0.125, 0.25] },
      { id: 'Z07/C-D1', shortCode: 'D1', col: 3, row: 0, label: '側室雜物', note: '近門右翼推車、階梯凳、打卡鐘與滅火器。', centerNorm: [0.375, 0.25] },
      { id: 'Z07/C-A2', shortCode: 'A2', col: 0, row: 1, label: '外櫃陣二', note: '深處左翼檔案櫃陣、停擺 11:47 掛鐘與三色膠帶牆。', centerNorm: [-0.375, -0.25] },
      { id: 'Z07/C-B2', shortCode: 'B2', col: 1, row: 1, label: '躲藏櫃狹道（原 Z08）', note: '主脊深段與 2.2 m 鋼製躲藏櫃（原 Z08 落點）。', isSpine: true, centerNorm: [-0.125, -0.25] },
      { id: 'Z07/C-C2', shortCode: 'C2', col: 2, row: 1, label: '監聽室門（原 Z09 入口）', note: '北側半開吸音棉木門透出監聽室儀表綠光（原 Z09 入口）。', centerNorm: [0.125, -0.25] },
      { id: 'Z07/C-D2', shortCode: 'D2', col: 3, row: 1, label: '檔案堆積角', note: '深處右翼未歸檔文件疊、散落紙箱與抽屜異象。', centerNorm: [0.375, -0.25] },
    ];
  }

  if (zoneId === 'Z11') {
    // Exact Section 5 4-segment A1→D1 demonstration for Z11 Surveillance Corridor (120 x 12 m)
    return [
      { id: 'Z11/C-A1', shortCode: 'A1', col: 0, row: 0, label: '起點貨梯段（雙凹室）', note: '承接 Z10 貨梯出口，兩側重複嵌牆眼球與 2 處暗區凹室。', isSpine: true, centerNorm: [-0.375, 0] },
      { id: 'Z11/C-B1', shortCode: 'B1', col: 1, row: 0, label: '中前掃掠段（雙凹室）', note: '交錯 45° 藍白光錐硬切塊與紅警戒線，每段 2 處暗區凹室。', isSpine: true, centerNorm: [-0.125, 0] },
      { id: 'Z11/C-C1', shortCode: 'C1', col: 2, row: 0, label: '中後段（Z13 監控中心側門）', note: '原 Z13 監控中心隔音側門落於本段，透出 CRT 藍白冷光。', isSpine: true, centerNorm: [0.125, 0] },
      { id: 'Z11/C-D1', shortCode: 'D1', col: 3, row: 0, label: '末端氣密段（雙凹室）', note: '銜接 Z14 雙層圓舷窗氣密門，末端霧濃切塊。', isSpine: true, centerNorm: [0.375, 0] },
    ];
  }

  // Corridors along X (4 segments A1..D1)
  if (geo.isCorridor && geo.axis === 'x') {
    const segNames = ['近端入口段', '中前轉折段', '中後深處段', '末端接口段'];
    return [0, 1, 2, 3].map((c) => {
      const code = `${COL_LETTERS[c]}1`;
      return {
        id: `${zoneId}/C-${code}`,
        shortCode: code,
        col: c,
        row: 0,
        label: segNames[c],
        note: `沿長廊主軸第 ${c + 1} 段（共 4 段），地面導引線與原區牆面層次貫穿相連。`,
        isSpine: true,
        centerNorm: [-0.375 + c * 0.25, 0],
      };
    });
  }

  // Corridors along Z (4 segments A1..D1 mapped sequentially near +Z → far -Z)
  if (geo.isCorridor && geo.axis === 'z') {
    const segNames =
      zoneId === 'Z21'
        ? ['近端鏡灣一', '中前鏡灣二', '中後鏡灣三', '盡頭四雕像與雙開門']
        : ['近端狹道段', '中前躲藏段', '中後狹道段', '盡頭出口段'];
    return [0, 1, 2, 3].map((i) => {
      const code = `${COL_LETTERS[i]}1`;
      return {
        id: `${zoneId}/C-${code}`,
        shortCode: code,
        col: i,
        row: 0,
        label: segNames[i],
        note:
          zoneId === 'Z21'
            ? `鏡之迴廊第 ${i + 1} 鏡灣，兩側全身鏡與無五官剪影按 16× 規模同步延伸。`
            : `沿縱軸第 ${i + 1} 段，維持原寬度比例與生活痕。`,
        isSpine: true,
        centerNorm: [0, 0.375 - i * 0.25],
      };
    });
  }

  // Large 2x4 Halls (Z04, Z15, Z18)
  if (geo.gridColsC === 4 && geo.gridRowsC === 2) {
    const labelsByZone: Partial<Record<ZoneId, string[]>> = {
      Z04: ['玻璃磚西翼一', '中央大廳主脊', '接待櫃台區', '焊死鐵閘前廳', '卡死電梯西翼', '主脊深處通廊', '石碑與枯花角', '迎賓廊口東翼'],
      Z15: ['西側貨架一區', '中央霧道主脊', '試劑桶中轉區', '配藥間前導區', '西側貨架二區', '主脊深處霧區', '冷藏庫前導區', '後段閥門堆棧'],
      Z18: ['西側升降台翼', '中央巨口主脊', '操作台三角區一', '東側閘門前區', '西南擔架殘骸', '深處生物質主脊', '操作台三角區二', '液壓缸檢修角'],
    };
    const list = labelsByZone[zoneId] ?? ['左前子房', '主脊近段', '右前子房', '外右近室', '左深子房', '主脊深段', '右深子房', '外右深室'];
    const result: SubAreaSpec[] = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const idx = r * 4 + c;
        const code = `${COL_LETTERS[c]}${r + 1}`;
        result.push({
          id: `${zoneId}/C-${code}`,
          shortCode: code,
          col: c,
          row: r,
          label: list[idx],
          note: c === 1 ? '中央主脊走道，以 1.2 m 開口／原門型串連左右子房。' : '複用原區材質卡與道具類別，維持獨立生活痕與接觸陰影。',
          isSpine: c === 1,
          centerNorm: [-0.375 + c * 0.25, r === 0 ? 0.25 : -0.25],
        });
      }
    }
    return result;
  }

  // Standard 2x2 Rooms (A1, B1, A2, B2)
  const roomLabels = ['左近入口房', '右近主軸房', '左深儲物房', '右深接口房'];
  const cells: SubAreaSpec[] = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const code = `${COL_LETTERS[c]}${r + 1}`;
      const idx = r * 2 + c;
      cells.push({
        id: `${zoneId}/C-${code}`,
        shortCode: code,
        col: c,
        row: r,
        label: roomLabels[idx],
        note: '以中央十字走道與原門型相連，複用本區四層牆面材質與生活痕。',
        isSpine: c === 1 && r === 0,
        centerNorm: [c === 0 ? -0.25 : 0.25, r === 0 ? 0.25 : -0.25],
      });
    }
  }
  return cells;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function getZoneScaledMetrics(zone: ZoneSpec, scale: ScalePreset): ZoneScaledMetrics {
  const geo = ZONE_BASE_GEOMETRY[zone.id];
  const preset = SCALE_PRESETS[scale];
  const subAreas = getZoneSubAreas(zone.id, scale);

  if (zone.id === 'Z00') {
    const labelSuffix =
      scale === 'F0'
        ? '基準 F0（37 區）'
        : scale === 'A'
          ? 'A 版 2× 面積（單一區）'
          : scale === 'B'
            ? 'B 版 4× 面積（每區 2 子區）'
            : 'C 版 16× 面積（網格 4–8 子房）';
    return {
      scale,
      width: geo.width,
      depth: geo.depth,
      height: geo.height,
      displayDims: `六層剖面 · ${labelSuffix}`,
      areaMultiplier: preset.areaMultiplier,
      ceilingDelta: preset.ceilingDelta,
      // C7: Z00 is the orthographic blueprint; it uses fixed round multipliers
      // (B ×1.8, C ×3.8) that differ from the regular-zone formula
      // (B ×1.82, C ×3.75) on purpose — the plan renders abstract blocks, not
      // lived-in props, so the finer coefficients do not apply.
      propCount: Math.round(zone.propCount * (scale === 'B' ? 1.8 : scale === 'C' ? 3.8 : 1)),
      propRangeLabel: preset.propRangeLabel,
      subAreas: [],
      gridCols: 1,
      gridRows: 1,
    };
  }

  if (isFixedScaleZone(zone.id)) {
    const baseDims = geo.octagonal
      ? `八角形 ${geo.width.toFixed(1)} × ${geo.depth.toFixed(1)} × ${geo.height.toFixed(1)} m`
      : `${geo.width.toFixed(1)} × ${geo.depth.toFixed(1)} × ${geo.height.toFixed(1)} m`;
    return {
      scale,
      width: geo.width,
      depth: geo.depth,
      height: geo.height,
      displayDims: scale === 'F0' ? baseDims : `${baseDims}（維持原尺寸）`,
      areaMultiplier: 1,
      ceilingDelta: 0,
      propCount: zone.propCount,
      propRangeLabel: '維持一週目原配置',
      subAreas: [],
      gridCols: 1,
      gridRows: 1,
    };
  }

  let w = geo.width;
  let d = geo.depth;
  let h = geo.height;

  if (scale !== 'F0') {
    const exact = geo.exactDims?.[scale];
    if (exact) {
      [w, d, h] = exact;
    } else {
      const lenMult = scale === 'A' ? Math.SQRT2 : scale === 'B' ? 2 : 4;
      const corrWidthMult = scale === 'A' ? 1.12 : scale === 'B' ? 1.24 : 1.4;
      if (geo.isCorridor) {
        if (geo.axis === 'x') {
          w = round1(geo.width * lenMult);
          d = round1(geo.depth * corrWidthMult);
        } else {
          w = round1(geo.width * corrWidthMult);
          d = round1(geo.depth * lenMult);
        }
      } else {
        w = round1(geo.width * lenMult);
        d = round1(geo.depth * lenMult);
      }
      h = round1(geo.height + preset.ceilingDelta);
    }
  }

  // Target prop counts: A 100–160, B 200–280, C 400–600
  const baseProp = zone.propCount;
  const propCount =
    scale === 'F0'
      ? baseProp
      : scale === 'A'
        ? Math.min(160, Math.max(100, Math.round(baseProp * 1.05)))
        : scale === 'B'
          ? Math.min(280, Math.max(200, Math.round(baseProp * 1.82)))
          : Math.min(600, Math.max(400, Math.round(baseProp * 3.75)));

  const displayDims =
    zone.id === 'Z03'
      ? `${w.toFixed(1)} × ${d.toFixed(1)} × ${h.toFixed(1)} m（${
          scale === 'F0' ? '直線單段' : scale === 'A' ? '折返 1 層' : scale === 'B' ? '折返 2 層' : '折返 4 層'
        }）`
      : zone.id === 'Z04' && scale !== 'F0'
        ? `${w.toFixed(1)} × ${d.toFixed(1)} × ${h.toFixed(1)} m（開放大廳）`
        : geo.octagonal
          ? `八角形 ${w.toFixed(1)} × ${d.toFixed(1)} × ${h.toFixed(1)} m`
          : `${w.toFixed(1)} × ${d.toFixed(1)} × ${h.toFixed(1)} m`;

  const gridCols = zone.id === 'Z04' ? 1 : scale === 'C' ? geo.gridColsC : scale === 'B' && geo.axis === 'x' ? 2 : 1;
  const gridRows = zone.id === 'Z04' ? 1 : scale === 'C' ? geo.gridRowsC : scale === 'B' && geo.axis !== 'x' ? 2 : 1;

  return {
    scale,
    width: w,
    depth: d,
    height: h,
    displayDims,
    areaMultiplier: zone.id === 'Z03' ? 1 : preset.areaMultiplier,
    ceilingDelta: zone.id === 'Z03' ? round1(h - geo.height) : preset.ceilingDelta,
    propCount,
    propRangeLabel: preset.propRangeLabel,
    subAreas,
    gridCols,
    gridRows,
  };
}

/** Compute scale-adapted cameras (preserving 1.7m eye height & 62–76° FOV, never intersecting partition walls) */
export function computeScaledCameras(
  zone: ZoneSpec,
  scale: ScalePreset,
): [CameraPresetSpec, CameraPresetSpec, CameraPresetSpec] {
  if (zone.id === 'Z00' || scale === 'F0' || isFixedScaleZone(zone.id)) {
    return zone.cameras;
  }

  // Dedicated vertical stairwell cameras for Z03 (A = 1 storey, B = 2 storeys, C = 4 storeys)
  if (zone.id === 'Z03') {
    const storeys = scale === 'A' ? 1 : scale === 'B' ? 2 : 4;
    const topY = storeys * 4.32;
    const mainCam: CameraPresetSpec = {
      id: 'main',
      label:
        storeys === 1
          ? '鏡頭 1・主景仰視（二週目 1 層折返）'
          : storeys === 2
            ? '鏡頭 1・主景仰視（三週目 2 層折返）'
            : '鏡頭 1・主景仰視（四五週目 4 層深井）',
      description: `站下端梯口仰視 ${storeys} 層折返梯段，階梯與應急紅光在同尺寸井道中垂直疊升。`,
      position: [-0.82, 1.58, 2.48],
      target: [0.15, storeys === 1 ? 3.2 : storeys === 2 ? 5.6 : 9.4, -1.5],
      fov: storeys === 1 ? 74 : 76,
    };
    const connCam: CameraPresetSpec = {
      id: 'connection',
      label: `鏡頭 2・頂端 B0 平台門（第 ${storeys} 層頂）`,
      description: `位於第 ${storeys} 層北側中轉平台望向南牆 B0 防火門，冷白門縫光斜切梯井。`,
      position: [-0.55, topY - 0.55, -1.95],
      target: [0.99, topY + 0.95, 3.04],
      fov: 70,
    };
    const wallCam: CameraPresetSpec =
      storeys === 1
        ? {
            id: 'wall',
            label: '鏡頭 3・中轉平台牆特寫',
            description: '北側中轉平台牆面的向上箭頭、配電箱與紅色應急燈。',
            position: [0.05, 3.35, -0.3],
            target: [0, 3.35, -3.05],
            fov: 68,
          }
        : {
            id: 'wall',
            label: storeys === 2 ? '鏡頭 3・雙層梯井俯瞰' : '鏡頭 3・四層梯井深俯瞰',
            description: `由第 ${storeys} 層北側中轉平台沿中央梯井眼向下俯瞰多層折返梯段與紅霧深井。`,
            position: [-0.08, topY - 0.6, -1.65],
            target: [0.08, Math.max(1.2, topY - storeys * 3.1), 0.35],
            fov: 76,
          };
    return [mainCam, connCam, wallCam];
  }

  // Dedicated unified open-lobby cameras for Z04 (grows in size without room partitioning)
  if (zone.id === 'Z04') {
    const m = getZoneScaledMetrics(zone, scale);
    const w = m.width;
    const d = m.depth;
    const gateZ = -d * 0.178;
    const mainCam: CameraPresetSpec = {
      id: 'main',
      label: `鏡頭 1・大廳主景（${scale} 版開放大廳）`,
      description: '開放式地面門廳全景，視線由接待櫃台越過閘機直望東側焊死鐵閘與西側濁白玻璃磚牆。',
      position: [-w * 0.16, 1.7, d * 0.36],
      target: [w * 0.2, 1.45, gateZ],
      fov: 70,
    };
    const connCam: CameraPresetSpec = {
      id: 'connection',
      label: '鏡頭 2・焊死鐵閘與三輥閘機',
      description: '正面逼近東側三輥鏽閘與焊死鐵閘，確認外部出口完全封死。',
      position: [w * 0.5 - Math.min(6.4, w * 0.34), 1.7, gateZ + 1.2],
      target: [w * 0.5 - 0.08, 1.4, gateZ],
      fov: 68,
    };
    const wallCam: CameraPresetSpec = {
      id: 'wall',
      label: '鏡頭 3・北牆黑石碑與枯花',
      description: '北側粗糙混凝土牆前黑花崗岩淺凹石碑與地上枯萎花束。',
      position: [0.2, 1.55, -d * 0.5 + 3.0],
      target: [0.2, 1.25, -d * 0.5 + 0.35],
      fov: 68,
    };
    return [mainCam, connCam, wallCam];
  }

  const baseGeo = ZONE_BASE_GEOMETRY[zone.id];
  const metrics = getZoneScaledMetrics(zone, scale);
  const w = metrics.width;
  const d = metrics.depth;
  const h = metrics.height;

  const [baseMain, baseConn, baseWall] = zone.cameras;
  const eyeY = Math.min(h - 0.5, baseMain.position[1]);

  // Helper: spine X coordinate for 2x2 or 4x2 rooms in C
  const spineX =
    scale === 'C' && baseGeo.axis === 'room'
      ? baseGeo.gridColsC === 4
        ? -w * 0.125
        : w * 0.25
      : 0;

  // Main shot: strictly inside primary cell, never straddling a partition wall
  let mainPos: [number, number, number];
  let mainTarget: [number, number, number];

  if (baseGeo.axis === 'x') {
    mainPos = [-w * 0.43, eyeY, 0];
    mainTarget = [w * 0.22, Math.min(eyeY, baseMain.target[1]), 0];
  } else if (baseGeo.axis === 'z') {
    mainPos = [0, eyeY, d * 0.43];
    mainTarget = [0, Math.min(eyeY, baseMain.target[1]), -d * 0.22];
  } else if (zone.id === 'Z12') {
    // Open-north alcove: stand inside alcove spine looking out into illuminated B3 corridor slice
    const alcX = scale === 'C' ? spineX : 0;
    mainPos = [alcX, 1.5, d * 0.32];
    mainTarget = [alcX, 1.35, -d * 0.5 - 2.2];
  } else if (zone.id === 'Z20') {
    // Octagonal room: stand near south arch doorway looking toward central slab (center in A, B2 in B/C)
    if (scale === 'A') {
      mainPos = [0, 1.7, d * 0.4];
      mainTarget = [0, 1.15, 0];
    } else if (scale === 'B') {
      mainPos = [0, 1.7, d * 0.36];
      mainTarget = [0, 1.25, -d * 0.24];
    } else {
      mainPos = [w * 0.125, 1.7, d * 0.32];
      mainTarget = [w * 0.125, 1.25, -d * 0.24];
    }
  } else if (scale === 'A') {
    mainPos = [0, eyeY, d * 0.4];
    mainTarget = [0, Math.min(eyeY, baseMain.target[1]), -d * 0.28];
  } else if (scale === 'B') {
    mainPos = [0, eyeY, d * 0.38];
    mainTarget = [0, Math.min(eyeY, baseMain.target[1]), -d * 0.25];
  } else {
    mainPos = [spineX, eyeY, d * 0.38];
    mainTarget = [spineX, Math.min(eyeY, baseMain.target[1]), -d * 0.25];
  }

  const mainCam: CameraPresetSpec = {
    ...baseMain,
    label: scale === 'A' ? '鏡頭 1・主景（A 擴版）' : scale === 'B' ? '鏡頭 1・主景（B1→B2）' : '鏡頭 1・主景（C 主脊）',
    position: mainPos,
    target: mainTarget,
  };

  // Connection shot: in B/C modes, explicitly frame the opening between near & far sub-areas per Section 6
  let connCam: CameraPresetSpec;
  if (scale === 'B') {
    if (baseGeo.axis === 'x') {
      const dist = Math.min(4.2, w * 0.2);
      connCam = {
        id: 'connection',
        label: '鏡頭 2・子區連接點（B1→B2）',
        description: '構圖對準 B1 與 B2 之間的隔牆開口，同時看見近端半區、連續地面導引線與遠端半區景深。',
        position: [-dist, 1.7, Math.min(0.28, d * 0.1)],
        target: [dist * 1.4, 1.45, 0],
        fov: 70,
      };
    } else {
      const dist = Math.min(4.2, d * 0.22);
      connCam = {
        id: 'connection',
        label: '鏡頭 2・子區連接點（B1→B2）',
        description: '構圖對準 B1 與 B2 之間的隔牆開口，地面材質、踢腳線與光向貫穿兩半區。',
        position: [Math.min(0.32, w * 0.08), 1.7, dist],
        target: [0, 1.45, -dist * 1.5],
        fov: 70,
      };
    }
  } else if (scale === 'C') {
    if (baseGeo.axis === 'x') {
      const splitX = -w * 0.25;
      const dist = Math.min(4.2, w * 0.1);
      connCam = {
        id: 'connection',
        label: '鏡頭 2・網格連接點（A1→B1→C1）',
        description: '沿 4 段主軸穿過 A1／B1 隔牆開口直望中段 C1，保留地面導引線與光向。',
        position: [splitX - dist, 1.7, Math.min(0.3, d * 0.08)],
        target: [splitX + dist * 2.5, 1.5, 0],
        fov: 70,
      };
    } else if (baseGeo.axis === 'z') {
      const splitZ = d * 0.25;
      const dist = Math.min(4.2, d * 0.1);
      connCam = {
        id: 'connection',
        label: '鏡頭 2・網格連接點（A1→B1）',
        description: '自近端 A1 穿過開口望向 B1 與深處段落，對稱鏡面與地面線貫穿。',
        position: [Math.min(0.28, w * 0.08), 1.7, splitZ + dist],
        target: [0, 1.5, splitZ - dist * 2.5],
        fov: 68,
      };
    } else {
      const dist = Math.min(4.6, d * 0.18);
      connCam = {
        id: 'connection',
        label: '鏡頭 2・主脊連接點（B1→B2）',
        description: '沿中央主脊走道穿過 B1／B2 開口望向深處子房與原門型接口。',
        position: [spineX + Math.min(0.28, w * 0.04), 1.7, dist],
        target: [spineX, 1.45, -dist * 1.8],
        fov: 70,
      };
    }
  } else {
    // Scale A: frame the primary exit/interface door on the true expanded wall
    if (baseGeo.axis === 'x') {
      connCam = {
        ...baseConn,
        position: [w * 0.5 - Math.min(4.2, w * 0.28), 1.7, 0],
        target: [w * 0.5, 1.45, 0],
      };
    } else if (baseGeo.axis === 'z') {
      connCam = {
        ...baseConn,
        position: [0, 1.7, -d * 0.5 + Math.min(4.2, d * 0.28)],
        target: [0, 1.45, -d * 0.5],
      };
    } else {
      connCam = {
        ...baseConn,
        position: [w * 0.15, 1.7, -d * 0.5 + Math.min(3.8, d * 0.35)],
        target: [0, 1.45, -d * 0.5],
      };
    }
  }

  // Wall close-up: anchored directly against the real expanded north or west wall
  const wallCam: CameraPresetSpec =
    baseGeo.axis === 'x'
      ? {
          ...baseWall,
          position: [-w * 0.12, 1.55, Math.min(0.4, d * 0.12)],
          target: [-w * 0.12, 1.35, -d * 0.5],
        }
      : {
          ...baseWall,
          position: [-w * 0.5 + Math.min(2.4, w * 0.35), 1.55, d * 0.15],
          target: [-w * 0.5, 1.35, d * 0.15],
        };

  return [mainCam, connCam, wallCam];
}

/** Camera preset to jump straight inside a selected B or C sub-area */
export function computeSubAreaCamera(
  zone: ZoneSpec,
  scale: ScalePreset,
  subArea: SubAreaSpec,
): CameraPresetSpec {
  // Z03 vertical storey jump cameras (each subArea.row is storey 0..3)
  if (zone.id === 'Z03') {
    const storeyIdx = subArea.row;
    const baseY = storeyIdx * 4.32;
    const isTop = (scale === 'B' && storeyIdx === 1) || (scale === 'C' && storeyIdx === 3);
    if (isTop) {
      return {
        id: 'main',
        label: `${subArea.id} · ${subArea.label}`,
        description: subArea.note,
        position: [-0.55, baseY + 3.65, -1.95],
        target: [0.99, baseY + 5.15, 3.04],
        fov: 72,
      };
    }
    return {
      id: 'main',
      label: `${subArea.id} · ${subArea.label}`,
      description: subArea.note,
      position: [-0.85, baseY + 1.62, 2.38],
      target: [0.15, baseY + 3.45, -1.65],
      fov: 74,
    };
  }

  const metrics = getZoneScaledMetrics(zone, scale);
  const cx = subArea.centerNorm[0] * metrics.width;
  const cz = subArea.centerNorm[1] * metrics.depth;
  const eyeY = Math.min(metrics.height - 0.5, zone.id === 'Z08' ? 1.15 : zone.id === 'Z19' ? 1.25 : 1.7);

  const cellW = metrics.width / Math.max(1, metrics.gridCols);
  const cellD = metrics.depth / Math.max(1, metrics.gridRows);
  const geo = ZONE_BASE_GEOMETRY[zone.id];

  if (geo.axis === 'x') {
    const camX = cx - Math.min(4.5, cellW * 0.32);
    const lookX = cx + Math.min(6.0, cellW * 0.38);
    return {
      id: 'main',
      label: `${subArea.id} · ${subArea.label}`,
      description: subArea.note,
      position: [camX, eyeY, cz + Math.min(0.22, cellD * 0.08)],
      target: [lookX, 1.45, cz],
      fov: 70,
    };
  }

  const camZ = cz + Math.min(4.5, cellD * 0.32);
  const lookZ = cz - Math.min(5.5, cellD * 0.35);
  return {
    id: 'main',
    label: `${subArea.id} · ${subArea.label}`,
    description: subArea.note,
    position: [cx + Math.min(0.25, cellW * 0.08), eyeY, camZ],
    target: [cx, 1.4, lookZ],
    fov: 70,
  };
}
