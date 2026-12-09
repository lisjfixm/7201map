import * as THREE from 'three';

/**
 * Inspectable pocket-prop interaction wiring (Z01 / Z23 / Z30).
 *
 * Props stay low-poly and cheap: a one-shot visual pulse (1–1.5s decay) driven
 * from the engine animate loop by reading `group.userData`, with no long-lived
 * timers. Hover highlight material cloning lives in SceneEngine; this module only
 * owns the per-kind transform / emissive pulse and the invisible hit proxy.
 */

export type InspectPropKind =
  | 'watch'
  | 'notebook'
  | 'lighter'
  | 'flashlight'
  | 'keys'
  | 'pen';

export interface InspectPropHandle {
  kind: InspectPropKind;
  /** Watch dial mesh (local non-shared material) for the emissive pulse. */
  face?: THREE.Mesh;
  /** Notebook cover pivot hinged at the spine. */
  coverPivot?: THREE.Group;
  /** Lighter lid pivot hinged at the side rivet. */
  lidPivot?: THREE.Group;
  /** Flashlight lens mesh for the short brighten pulse. */
  lens?: THREE.Mesh;
}

/** Invisible raycast proxy sizes (x, y, z) so tiny props are easier to pick. */
const HIT_PROXY: Record<InspectPropKind, [number, number, number]> = {
  watch: [0.13, 0.05, 0.13],
  notebook: [0.19, 0.06, 0.16],
  lighter: [0.09, 0.08, 0.09],
  flashlight: [0.23, 0.06, 0.09],
  keys: [0.15, 0.05, 0.15],
  pen: [0.21, 0.05, 0.07],
};

/**
 * Attach an invisible (colorWrite off) box proxy around the prop, and enable
 * raycast layer 1 to match the engine's interactive pickables. The proxy still
 * raycasts but renders nothing on screen.
 */
export function attachPropHitProxy(group: THREE.Group, kind: InspectPropKind): void {
  group.layers.enable(1);
  group.traverse((child) => child.layers.enable(1));
  const [sx, sy, sz] = HIT_PROXY[kind];
  const proxyMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), proxyMat);
  proxy.position.y = sy / 2;
  proxy.userData.isPropHitProxy = true;
  proxy.layers.enable(1);
  group.add(proxy);
}

interface PropBaseTransform {
  yaw: number;
  roll: number;
  pitch: number;
  cover: number;
  lid: number;
}

function baseTransform(group: THREE.Group): PropBaseTransform {
  let base = group.userData.inspectBase as PropBaseTransform | undefined;
  if (!base) {
    base = {
      yaw: group.rotation.y,
      roll: group.rotation.z,
      pitch: group.rotation.x,
      cover: 0,
      lid: 0,
    };
    group.userData.inspectBase = base;
  }
  return base;
}

/**
 * Apply a one-shot inspect pulse to a prop. `pulse` is clamped to [0, 1] and
 * decays from 1 (full motion) back to 0 (rest); transforms always ease back to
 * the stored base.
 */
export function tickInspectProp(group: THREE.Group, pulse: number): void {
  const handle = group.userData.inspectProp as InspectPropHandle | undefined;
  if (!handle) return;
  const base = baseTransform(group);
  const safePulse = Number.isFinite(pulse) ? pulse : pulse > 0 ? 1 : 0;
  const p = Math.max(0, Math.min(1, safePulse));

  switch (handle.kind) {
    case 'watch': {
      group.rotation.y = base.yaw + p * 0.12;
      group.rotation.x = base.pitch + p * 0.05;
      if (handle.face) {
        const mat = handle.face.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(0xc8a56a);
        mat.emissiveIntensity = 0.55 * p;
      }
      break;
    }
    case 'notebook': {
      if (handle.coverPivot) {
        handle.coverPivot.rotation.z = base.cover + p * 0.18;
      }
      break;
    }
    case 'lighter': {
      if (handle.lidPivot) {
        handle.lidPivot.rotation.z = base.lid - p * 0.5;
      }
      break;
    }
    case 'flashlight': {
      if (handle.lens) {
        const mat = handle.lens.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(0xbfe0f5);
        mat.emissiveIntensity = 1.1 * p;
      }
      break;
    }
    case 'keys': {
      group.rotation.y = base.yaw + p * 0.15;
      group.rotation.z = base.roll + p * 0.08;
      break;
    }
    case 'pen': {
      group.rotation.z = base.roll + p * 0.12;
      break;
    }
  }
}
