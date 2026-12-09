import assert from 'node:assert/strict';
import test from 'node:test';

// Headless stub: the helper itself touches no browser API, but the stub keeps
// the module environment consistent with the other component tests.
;(globalThis as { window?: unknown }).window = undefined;

import {
  MENU_ENTRIES,
  closedPanelState,
  isAnyPanelOpen,
  openPanelState,
  type MenuPanelId,
} from './menuPanels.ts';

test('closedPanelState returns every flag false', () => {
  assert.deepEqual(closedPanelState(), {
    materialsOpen: false,
    auditOpen: false,
    puzzlesOpen: false,
    settingsOpen: false,
    saveOpen: false,
  });
});

test('openPanelState opens only the target panel for settings', () => {
  assert.deepEqual(openPanelState('settings'), {
    materialsOpen: false,
    auditOpen: false,
    puzzlesOpen: false,
    settingsOpen: true,
    saveOpen: false,
  });
});

test('openPanelState opens only the target panel for save', () => {
  assert.deepEqual(openPanelState('save'), {
    materialsOpen: false,
    auditOpen: false,
    puzzlesOpen: false,
    settingsOpen: false,
    saveOpen: true,
  });
});

test('openPanelState covers every panel id without leaking flags', () => {
  const ids: MenuPanelId[] = ['settings', 'save', 'puzzles', 'materials', 'audit'];
  for (const id of ids) {
    const state = openPanelState(id);
    const openCount = Object.values(state).filter(Boolean).length;
    assert.equal(openCount, 1, `${id} should open exactly one panel`);
  }
});

test('openPanelState opens only puzzles, materials and audit respectively', () => {
  assert.deepEqual(openPanelState('puzzles'), {
    materialsOpen: false,
    auditOpen: false,
    puzzlesOpen: true,
    settingsOpen: false,
    saveOpen: false,
  });
  assert.deepEqual(openPanelState('materials'), {
    materialsOpen: true,
    auditOpen: false,
    puzzlesOpen: false,
    settingsOpen: false,
    saveOpen: false,
  });
  assert.deepEqual(openPanelState('audit'), {
    materialsOpen: false,
    auditOpen: true,
    puzzlesOpen: false,
    settingsOpen: false,
    saveOpen: false,
  });
});

test('isAnyPanelOpen reports whether any drawer is raised', () => {
  assert.equal(isAnyPanelOpen(closedPanelState()), false);
  assert.equal(isAnyPanelOpen(openPanelState('puzzles')), true);
});

test('isAnyPanelOpen treats nullish or non-object state as closed', () => {
  for (const bad of [null, undefined, 'state', 42, []]) {
    assert.equal(isAnyPanelOpen(bad as never), false, `state ${JSON.stringify(bad)}`);
  }
});

test('MENU_ENTRIES model carries unique ids and readable labels', () => {
  assert.deepEqual(
    MENU_ENTRIES.map((e) => e.id),
    ['settings', 'save'],
  );
  for (const entry of MENU_ENTRIES) {
    assert.ok(entry.label.length > 0);
    assert.ok(entry.hint.length > 0);
    assert.ok(entry.ariaLabel.length > 0);
  }
});
