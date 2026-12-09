/**
 * Pure shape tables and guards for the four procedural zone aberrations.
 *
 * three-free / DOM-free: this module only owns the material-key mapping and the
 * resting silhouette bounds the builders must stay inside. Geometry assembly
 * and Object3D state live in `creatures.ts`; the bounds here are headless
 * testable guards so a future tweak can never push a creature outside its
 * reference concept silhouette.
 */

export type CreatureKind = 'muwen' | 'gongzhan' | 'qixun' | 'luoyu';

/** Shared library material keys the creatures draw from (resolved against the library in `creatures.ts`). */
export type CreatureMaterialKey =
  | 'darkMetal'
  | 'rustedMetal'
  | 'fabricPale'
  | 'bioMembrane'
  | 'stickyWall'
  | 'leatherOld';

export interface CreatureMaterialKeys {
  torso: CreatureMaterialKey;
  limb: CreatureMaterialKey;
  head: CreatureMaterialKey;
}

/**
 * Per-kind shared library materials. Bespoke glow / recess / sac materials are
 * still built in `creatures.ts`; this table only maps onto the library keys.
 */
export const CREATURE_MATERIAL_KEYS: Record<CreatureKind, CreatureMaterialKeys> = {
  muwen: { torso: 'darkMetal', limb: 'rustedMetal', head: 'darkMetal' },
  gongzhan: { torso: 'fabricPale', limb: 'darkMetal', head: 'fabricPale' },
  qixun: { torso: 'bioMembrane', limb: 'stickyWall', head: 'bioMembrane' },
  luoyu: { torso: 'leatherOld', limb: 'darkMetal', head: 'leatherOld' },
};

/** Loose resting-silhouette guard windows (meters), measured at the rest pose. */
export interface CreatureShapeBounds {
  minHeight: number;
  maxHeight: number;
  minWidth: number;
  maxWidth: number;
  minDepth: number;
  maxDepth: number;
  /** Head sphere radius guard range [min, max] (meters). */
  headRadius: [number, number];
}

export const CREATURE_SHAPE_BOUNDS: Record<CreatureKind, CreatureShapeBounds> = {
  // Emaciated hunched biped: narrow torso, overlong arms, thin bent legs.
  muwen: {
    minHeight: 1.55,
    maxHeight: 2.0,
    minWidth: 0.42,
    maxWidth: 0.7,
    minDepth: 0.38,
    maxDepth: 0.62,
    headRadius: [0.12, 0.18],
  },
  // Asymmetric slender biped with a side eye stalk; width includes the stalk.
  gongzhan: {
    minHeight: 1.45,
    maxHeight: 1.9,
    minWidth: 0.55,
    maxWidth: 0.9,
    minDepth: 0.38,
    maxDepth: 0.62,
    headRadius: [0.12, 0.18],
  },
  // Low four-limbed crouch: broad body, deep haunches, mist around the trunk.
  qixun: {
    minHeight: 1.3,
    maxHeight: 1.75,
    minWidth: 0.95,
    maxWidth: 1.35,
    minDepth: 1.05,
    maxDepth: 1.55,
    headRadius: [0.13, 0.21],
  },
  // Barrel-trunk low stance: wide shoulders, thick short planted legs.
  luoyu: {
    minHeight: 1.35,
    maxHeight: 1.75,
    minWidth: 0.6,
    maxWidth: 0.95,
    minDepth: 0.5,
    maxDepth: 0.8,
    headRadius: [0.14, 0.22],
  },
};

/** Whole-set of creature kinds, for exhaustiveness checks in pure tests. */
export const CREATURE_KINDS: readonly CreatureKind[] = ['muwen', 'gongzhan', 'qixun', 'luoyu'];

export interface CreatureSilhouetteSize {
  height: number;
  width: number;
  depth: number;
}

/** True when the measured rest silhouette stays inside the per-kind guard window. */
export function isWithinShapeBounds(kind: CreatureKind, size: CreatureSilhouetteSize): boolean {
  const b = CREATURE_SHAPE_BOUNDS[kind];
  if (!b) return false;
  const { height, width, depth } = size;
  if (![height, width, depth].every(Number.isFinite)) return false;
  return (
    height >= b.minHeight &&
    height <= b.maxHeight &&
    width >= b.minWidth &&
    width <= b.maxWidth &&
    depth >= b.minDepth &&
    depth <= b.maxDepth
  );
}

/** Neutral head radius used when the kind has no registered bounds entry. */
const FALLBACK_HEAD_RADIUS = 0.15;

/** Guard a head radius against the per-kind window; non-finite values fall back to the minimum. */
export function clampHeadRadius(kind: CreatureKind, radius: number): number {
  const b = CREATURE_SHAPE_BOUNDS[kind];
  if (!b) return FALLBACK_HEAD_RADIUS;
  const [min, max] = b.headRadius;
  if (!Number.isFinite(radius)) return min;
  return Math.max(min, Math.min(max, radius));
}
