import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ZONE_MAP, getZoneScaledMetrics } from '../data/laboratoryData';
import type { LabMaterialLibrary } from './materials';
import { createDoorAssembly } from './props';
import { buildZoneScene } from './zoneRegistry';

function createMockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex') return tex;
        if (prop === 'getContactShadowMat') return () => shadowMat;
        if (prop === 'dispose') return () => {};
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

const ALL_STYLES = [
  'olive',
  'steel',
  'blast',
  'airlock',
  'sliding',
  'wooden',
  'welded',
  'doubleChoice',
] as const;

test('createDoorAssembly keeps every sub-part rigidly attached and bounded across all 8 styles', () => {
  const mats = createMockMaterials();

  for (const style of ALL_STYLES) {
    for (const width of [0.8, 0.95, 1.45, 1.9]) {
      const height = 2.15;
      const door = createDoorAssembly(mats, {
        style,
        width,
        height,
        ajarAngle: style === 'wooden' ? 0.45 : undefined,
        slitColor: 0x88ccaa,
        hasBlankPlaque: true,
      });
      door.updateMatrixWorld(true);

      const expectedMotion =
        style === 'sliding' ? 'slide' : style === 'doubleChoice' ? 'doubleHinge' : 'hinge';
      assert.equal(door.userData.doorMotion, expectedMotion, `${style} motion`);

      let pivot: THREE.Object3D | null = null;
      let secondaryPivot: THREE.Object3D | null = null;
      door.traverse((c) => {
        if (c.userData.isDoorPivot) pivot = c;
        if (c.userData.isSecondaryDoorPivot) secondaryPivot = c;
      });
      assert.ok(pivot, `${style} must have primary pivot`);

      if (expectedMotion === 'doubleHinge') {
        assert.ok(secondaryPivot, 'doubleChoice must have secondary pivot');
      } else {
        assert.equal(secondaryPivot, null, `${style} should not have secondary pivot`);
      }

      // Positive ajarAngle input must be clamped inward (<= 0) so no door swings outward through walls
      if (style === 'wooden') {
        assert.ok((pivot as THREE.Object3D).rotation.y <= 0, 'ajar angle must swing inward');
      }

      // Verify every mesh inside the moving leaf stays cleanly bounded within leaf dimensions (no detached floating parts)
      const checkLeafBounds = (leafPivot: THREE.Object3D, maxZSpan: number) => {
        // Temporarily zero rotation to check local resting envelope
        const prevRot = leafPivot.rotation.y;
        leafPivot.rotation.y = 0;
        leafPivot.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(leafPivot);
        const size = new THREE.Vector3();
        box.getSize(size);
        leafPivot.rotation.y = prevRot;
        leafPivot.updateMatrixWorld(true);

        assert.ok(
          size.x <= width + 0.08,
          `${style} w=${width} leaf X extent (${size.x.toFixed(3)}) exceeds door width`,
        );
        assert.ok(
          size.y <= height + 0.12,
          `${style} w=${width} leaf Y extent (${size.y.toFixed(3)}) exceeds door height`,
        );
        assert.ok(
          size.z <= maxZSpan,
          `${style} w=${width} leaf Z thickness (${size.z.toFixed(3)}) looks detached`,
        );
      };

      checkLeafBounds(pivot as THREE.Object3D, 0.24);
      if (secondaryPivot) {
        checkLeafBounds(secondaryPivot as THREE.Object3D, 0.24);
      }
    }
  }
});

test('every non-blueprint zone has properly oriented, wall-seated, carved, unobstructed doorways across F0 and A', () => {
  const mats = createMockMaterials();
  const visited = new Set<string>();

  for (const preset of ['F0', 'A'] as const) {
    for (const spec of Object.values(ZONE_MAP)) {
      if (spec.id === 'Z00') continue;
      visited.add(spec.id);

      const built = buildZoneScene(spec.id, mats, preset, 'standard');
      built.group.updateMatrixWorld(true);
      const metrics = getZoneScaledMetrics(spec, preset);
      const octDist = spec.id === 'Z20' ? 5.1 * Math.cos(Math.PI / 8) : null;

      const wallGroups: THREE.Group[] = [];
      const doorRecords: {
        group: THREE.Group;
        pivot: THREE.Object3D | null;
        pos: THREE.Vector3;
        fwd: THREE.Vector3;
      }[] = [];

      built.group.traverse((obj) => {
        if (obj instanceof THREE.Group && typeof obj.userData.wallSide === 'string') {
          wallGroups.push(obj);
        }
        if (obj instanceof THREE.Group && obj.userData.isDoorAssembly) {
          let pivot: THREE.Object3D | null = null;
          obj.traverse((c) => {
            if (c.userData.isDoorPivot && !pivot) pivot = c;
          });
          const pos = new THREE.Vector3();
          const quat = new THREE.Quaternion();
          obj.getWorldPosition(pos);
          obj.getWorldQuaternion(quat);
          const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).normalize();
          doorRecords.push({ group: obj, pivot, pos, fwd });
        }
      });

      const portals = built.doorPortals ?? [];
      assert.ok(portals.length > 0, `${spec.id} (${preset}) must have at least one doorway portal`);

      for (const p of portals) {
        const rec = doorRecords.find((d) => d.pivot === p.doorPivot);
        assert.ok(rec, `${spec.id} (${preset}) ${p.id} must bind to a real door assembly`);

        // 1) Door assembly must face inward matching portal wall normal
        const facingDot = rec.fwd.x * p.normal[0] + rec.fwd.z * p.normal[2];
        assert.ok(
          facingDot > 0.9,
          `${spec.id} (${preset}) ${p.id} bad facing dot=${facingDot.toFixed(2)}`,
        );

        // 2) Door assembly must sit flush on the room's wall plane
        const expectedWallCoord =
          p.side === 'north'
            ? -(octDist ?? metrics.depth * 0.5)
            : p.side === 'south'
              ? (octDist ?? metrics.depth * 0.5)
              : p.side === 'east'
                ? (octDist ?? metrics.width * 0.5)
                : -(octDist ?? metrics.width * 0.5);
        const doorPerp = p.side === 'north' || p.side === 'south' ? rec.pos.z : rec.pos.x;
        assert.ok(
          Math.abs(doorPerp - expectedWallCoord) <= 0.16,
          `${spec.id} (${preset}) ${p.id} detached from wall (${Math.abs(doorPerp - expectedWallCoord).toFixed(2)}m)`,
        );

        // 3) Matching room wall must exist and be cleanly carved at the portal center
        const wg = wallGroups.find((w) => w.userData.wallSide === p.side);
        assert.ok(wg, `${spec.id} (${preset}) ${p.id} missing carved wallSide=${p.side}`);

        const centerPt = new THREE.Vector3(
          p.wallPosition[0],
          p.floorY + p.height * 0.5,
          p.wallPosition[2],
        );
        wg.traverse((seg) => {
          if (seg instanceof THREE.Mesh && seg.userData.isRoomShell) {
            const segBox = new THREE.Box3().setFromObject(seg);
            segBox.expandByScalar(0.02);
            assert.equal(
              segBox.containsPoint(centerPt),
              false,
              `${spec.id} (${preset}) ${p.id} uncarved wall blocks doorway center`,
            );
          }
        });

        // 4) No duplicate overlapping door assemblies at the same location
        for (const other of doorRecords) {
          if (other === rec) continue;
          const distXZ = Math.hypot(other.pos.x - rec.pos.x, other.pos.z - rec.pos.z);
          const sameFloor = Math.abs(other.pos.y - rec.pos.y) < 1.0;
          assert.ok(
            !(distXZ < 0.9 && sameFloor),
            `${spec.id} (${preset}) ${p.id} overlaps another door (dist=${distXZ.toFixed(2)}m)`,
          );
        }

        // 5) Closed ajar angle must never swing outward through the wall
        if (p.doorMotion === 'hinge') {
          assert.ok(
            p.closedAngle <= 0.001 && p.openAngle < -1.0,
            `${spec.id} (${preset}) ${p.id} invalid hinge angles closed=${p.closedAngle} open=${p.openAngle}`,
          );
        } else if (p.doorMotion === 'doubleHinge') {
          assert.ok(p.secondaryDoorPivot, `${spec.id} (${preset}) ${p.id} missing secondaryDoorPivot`);
        } else if (p.doorMotion === 'slide') {
          assert.ok(
            typeof p.closedSlideX === 'number' &&
              typeof p.openSlideX === 'number' &&
              Math.abs(p.openSlideX - p.closedSlideX) > 0.5,
            `${spec.id} (${preset}) ${p.id} invalid slide travel`,
          );
        }
      }
    }
  }

  const expected = new Set(Object.keys(ZONE_MAP).filter((id) => id !== 'Z00'));
  assert.deepEqual([...visited].sort(), [...expected].sort(), 'door sweep must cover every non-blueprint zone');
});

test('R15 door assembly carries frame seals, hinge anchors and leaf border layers inside the doorway baseline', () => {
  const mats = createMockMaterials();
  const width = 0.95;
  const height = 2.1;

  for (const style of ALL_STYLES) {
    const door = createDoorAssembly(mats, { style, width, height });
    door.updateMatrixWorld(true);

    const seals: THREE.Mesh[] = [];
    const anchors: THREE.Mesh[] = [];
    const borders: THREE.Mesh[] = [];
    door.traverse((c) => {
      if (c.userData.isDoorSeal) seals.push(c as THREE.Mesh);
      if (c.userData.isHingeAnchor) anchors.push(c as THREE.Mesh);
      if (c.userData.isLeafBorder) borders.push(c as THREE.Mesh);
    });

    assert.equal(seals.length, 3, `${style} should have two jamb seals + one header seal`);
    assert.ok(borders.length >= 4, `${style} should have leaf border stiles/rails`);
    const expectedAnchors = style === 'sliding' ? 0 : style === 'doubleChoice' ? 6 : 3;
    assert.equal(anchors.length, expectedAnchors, `${style} hinge anchor plates`);

    const box = new THREE.Box3().setFromObject(door);
    const size = box.getSize(new THREE.Vector3());
    assert.ok(Number.isFinite(size.x) && Number.isFinite(size.y) && Number.isFinite(size.z));
    assert.ok(box.min.y >= -1e-6, `${style} door does not sink below the floor`);
    // Frame posts + seals sit just outside the 0.95 × 2.1 m opening; the
    // sliding overhead rail already projects ~0.12 m past each jamb, so the
    // group X budget leaves room for that pre-existing rail.
    assert.ok(size.x <= width + 0.4, `${style} door X extent ${size.x.toFixed(3)} exceeds doorway baseline`);
    assert.ok(size.y <= height + 0.15, `${style} door Y extent ${size.y.toFixed(3)} exceeds doorway baseline`);
    assert.ok(size.z <= 0.24, `${style} door Z thickness ${size.z.toFixed(3)} looks detached`);
  }
});
