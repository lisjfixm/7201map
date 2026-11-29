import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMinimapProjection,
  computePlayerHeadingDeg,
  isTestMinimapEnabled,
  projectWorldToMinimap,
} from './minimapModel';

test('isTestMinimapEnabled enables minimap only during dev/testing and disables it in production release', () => {
  assert.equal(isTestMinimapEnabled(true, ''), true);
  assert.equal(isTestMinimapEnabled(false, ''), false);
  assert.equal(isTestMinimapEnabled(false, '?mode=play'), false);
  assert.equal(isTestMinimapEnabled(false, '?test=1'), true);
  assert.equal(isTestMinimapEnabled(false, '?minimap=1'), true);
});

test('computeMinimapProjection preserves aspect ratio for narrow corridors and fits inside viewBox', () => {
  const z02Proj = computeMinimapProjection(18, 2.3, 168, 22);
  assert.ok(z02Proj.roomRectW > z02Proj.roomRectH * 6, 'corridor stays elongated horizontally');
  assert.ok(z02Proj.roomRectX >= 21.9 && z02Proj.roomRectX + z02Proj.roomRectW <= 146.1);

  const z01Proj = computeMinimapProjection(3.8, 4.5, 168, 22);
  assert.ok(z01Proj.roomRectH > z01Proj.roomRectW, 'Z01 is deeper north-south than east-west');
  assert.ok(z01Proj.roomRectY >= 21.9 && z01Proj.roomRectY + z01Proj.roomRectH <= 146.1);
});

test('projectWorldToMinimap maps North (-Z) upward and East (+X) right', () => {
  const proj = computeMinimapProjection(4, 4, 160, 20);
  const center = projectWorldToMinimap(0, 0, proj);
  const north = projectWorldToMinimap(0, -2, proj);
  const east = projectWorldToMinimap(2, 0, proj);

  assert.equal(center.svgX, 80);
  assert.equal(center.svgY, 80);
  assert.ok(north.svgY < center.svgY, 'north (-Z) maps upward');
  assert.ok(east.svgX > center.svgX, 'east (+X) maps right');
});

test('computePlayerHeadingDeg aligns yaw with SVG clockwise north-up compass', () => {
  assert.equal(Math.round(computePlayerHeadingDeg(0)), 0); // North (-Z)
  assert.equal(Math.round(computePlayerHeadingDeg(-Math.PI / 2)), 90); // East (+X)
  assert.equal(Math.round(computePlayerHeadingDeg(Math.PI)), 180); // South (+Z)
  assert.equal(Math.round(computePlayerHeadingDeg(Math.PI / 2)), 270); // West (-X)
});
