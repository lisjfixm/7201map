import * as THREE from 'three';

/**
 * Release the GPU buffers owned by an InstancedMesh itself: the per-instance
 * matrix buffer, the instance-color buffer (when present) and any morph
 * texture. Geometry and material disposal are handled separately by the zone
 * traverse; this helper only covers the InstancedMesh-owned buffers that a
 * plain `geometry.dispose()` does not free.
 *
 * three.js `InstancedMesh.dispose()` dispatches the dispose event and frees
 * `instanceMatrix`, `instanceColor` and `morphTexture`; it does not touch the
 * shared geometry or material.
 */
export function releaseInstancedMeshBuffers(mesh: THREE.InstancedMesh): void {
  mesh.dispose();
}
