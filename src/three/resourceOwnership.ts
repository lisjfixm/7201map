/**
 * GPU-resource ownership classification for zone teardown.
 *
 * This module is intentionally three-free: it only manipulates structural
 * material / texture records, so the gate decisions can be unit-tested
 * headless without a WebGL renderer or live Object3D instances. Anything that
 * must touch an actual renderer or Object3D stays on the engine disposal path.
 */

/**
 * Material fields that may hold a GPU texture referenced by the material.
 * Kept in sync with the traverse in `SceneEngine.disposeBuiltZone`.
 */
export const MATERIAL_MAP_FIELDS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'alphaMap',
  'bumpMap',
  'displacementMap',
] as const;

export type MaterialMapField = (typeof MATERIAL_MAP_FIELDS)[number];

/** Structural stand-in for a three Material; avoids importing three here. */
export interface OwnedMaterialLike {
  [field: string]: unknown;
}

/** Structural stand-in for a three Texture (only identity is used for gating). */
export interface OwnedTextureLike {
  readonly uuid?: string;
  [field: string]: unknown;
}

/**
 * A material tracked in the shared library bucket must stay alive when a zone
 * is unmounted; bespoke clones / per-zone materials are released.
 */
export function isSharedMaterial(
  mat: unknown,
  sharedMaterials: ReadonlySet<unknown>,
): boolean {
  return mat != null && sharedMaterials.has(mat);
}

/**
 * A texture tracked in the shared library bucket must stay alive; per-zone
 * textures are released with their owning material.
 */
export function isSharedTexture(
  tex: unknown,
  sharedTextures: ReadonlySet<unknown>,
): boolean {
  return tex != null && sharedTextures.has(tex);
}

/**
 * Split a renderable object's material(s) into the shared bucket (kept alive
 * when the zone is unmounted) and the disposable bespoke bucket (released with
 * the zone). Mirrors the gate in `SceneEngine.disposeBuiltZone`; the input
 * material and shared set are not mutated.
 */
export function splitDisposableMaterials(
  material: unknown,
  sharedMaterials: ReadonlySet<unknown>,
): { shared: unknown[]; disposable: unknown[] } {
  const list = Array.isArray(material) ? material : material == null ? [] : [material];
  const shared: unknown[] = [];
  const disposable: unknown[] = [];
  for (const m of list) {
    if (isSharedMaterial(m, sharedMaterials)) shared.push(m);
    else disposable.push(m);
  }
  return { shared, disposable };
}

/**
 * Collect the non-shared textures referenced by a material's map fields.
 * Shared-bucket textures are left untouched: a bespoke material that reuses a
 * shared texture must not dispose that texture on its own teardown.
 *
 * Returns a new array; the input material and shared sets are not mutated.
 */
export function collectDisposableTextures(
  material: OwnedMaterialLike,
  sharedTextures: ReadonlySet<unknown>,
): OwnedTextureLike[] {
  const disposable: OwnedTextureLike[] = [];
  if (material == null || typeof material !== 'object') return disposable;
  for (const field of MATERIAL_MAP_FIELDS) {
    const tex = material[field];
    if (tex != null && !isSharedTexture(tex, sharedTextures)) {
      disposable.push(tex as OwnedTextureLike);
    }
  }
  return disposable;
}
