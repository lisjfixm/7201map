import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import type { ZoneId } from '../data/laboratoryData';
import { getPropInspection } from '../data/propInspections';
import { buildZoneScene } from './zoneRegistry';
import type { InspectPropKind } from './inspectProps';

function createMockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustSpriteTex') return tex;
        if (prop === 'getContactShadowMat') return () => shadowMat;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

const EXPECTED: Record<string, string[]> = {
  Z01: ['prop-watch-z01', 'prop-notebook-z01'],
  Z23: ['prop-pen-z23', 'prop-lighter-z23'],
  Z30: ['prop-keys-z30', 'prop-flashlight-z30'],
};

test('Z01 / Z23 / Z30 register the six frozen inspectable props with layer 1 and a hit proxy', () => {
  const mats = createMockMaterials();
  for (const [zoneId, ids] of Object.entries(EXPECTED)) {
    const built = buildZoneScene(zoneId as ZoneId, mats, 'F0', 'high');
    const props = built.inspectableProps ?? [];
    assert.equal(props.length, ids.length, `${zoneId} inspectable prop count`);
    for (let i = 0; i < ids.length; i++) {
      const prop = props[i];
      assert.equal(prop.id, ids[i]);
      assert.equal(prop.zoneId, zoneId);
      assert.ok(prop.label.trim().length > 0);
      assert.ok((prop.group.layers.mask & (1 << 1)) !== 0, `${prop.id} on interactive layer 1`);
      assert.ok(prop.group.userData.inspectProp, `${prop.id} carries an inspect handle`);
      const proxy = prop.group.children.find((c) => c.userData.isPropHitProxy);
      assert.ok(proxy, `${prop.id} has an invisible hit proxy`);
    }
  }
});

test('built prop targets agree with the inspection spec table on zone, title and pulse kind', () => {
  const mats = createMockMaterials();
  for (const [zoneId, ids] of Object.entries(EXPECTED)) {
    const built = buildZoneScene(zoneId as ZoneId, mats, 'F0', 'high');
    const props = built.inspectableProps ?? [];
    assert.deepEqual(props.map((p) => p.id), ids, `${zoneId} frozen prop id order`);
    for (const prop of props) {
      const spec = getPropInspection(prop.id);
      assert.ok(spec, `${prop.id} resolves in the prop inspection pool`);
      assert.equal(prop.zoneId, spec!.zoneId, `${prop.id} zoneId agrees with spec`);
      assert.equal(prop.label, spec!.title, `${prop.id} label matches spec title`);
      const handle = prop.group.userData.inspectProp as { kind: InspectPropKind };
      assert.ok(handle, `${prop.id} carries an inspect handle`);
      const token = prop.id.replace(/^prop-/, '').replace(/-z\d+$/, '');
      assert.equal(handle.kind, token, `${prop.id} handle kind matches id token`);
    }
  }
});
