import assert from 'node:assert/strict';
import test from 'node:test';
import { ZONE_MAP, type ZoneId } from './laboratoryData.ts';
import {
  CLUE_DOCUMENTS,
  CLUE_MAP,
  PUZZLE_DEFINITIONS,
  PUZZLE_ORDER,
  getZonePuzzleId,
  type PuzzleId,
  type InteractableType,
  type SoundCueType,
  type PuzzleAnimType,
} from './puzzleData.ts';

const CJK = /[一-鿿]/;
const LATIN = /[A-Za-z]/;

const INTERACTABLE_TYPES: readonly InteractableType[] = [
  'valve', 'drawer', 'fuse', 'switch', 'lever', 'badge', 'statue', 'terminal', 'document',
];
const SOUND_CUES: readonly SoundCueType[] = ['valve', 'latch', 'steam', 'gear', 'fuse', 'chime'];
const ANIMS: readonly PuzzleAnimType[] = ['spin', 'slide', 'press', 'spring-back'];
const CLUE_CATEGORIES = ['diary', 'note', 'tape', 'dossier', 'last_words', 'hardware'] as const;
const ENHANCEMENTS = ['E1', 'E2', 'E3', 'E4', 'E5'] as const;

test('clue documents have unique ids and non-empty bilingual excerpts in the right scripts', () => {
  const ids = CLUE_DOCUMENTS.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const doc of CLUE_DOCUMENTS) {
    assert.ok(doc.title.trim().length > 0, `${doc.id} empty title`);
    assert.ok(doc.excerpt.trim().length > 0, `${doc.id} empty excerpt`);
    assert.ok(doc.excerptEn && doc.excerptEn.trim().length > 0, `${doc.id} empty excerptEn`);
    assert.ok(CJK.test(doc.excerpt), `${doc.id} excerpt lacks CJK`);
    assert.ok(LATIN.test(doc.excerptEn ?? ''), `${doc.id} excerptEn lacks Latin`);
    assert.equal(CJK.test(doc.excerptEn ?? ''), false, `${doc.id} excerptEn contains CJK`);
    assert.ok(ZONE_MAP[doc.zoneId], `${doc.id} dangling zone ${doc.zoneId}`);
  }
});

test('every clue linksToPuzzle reference resolves to a registered puzzle', () => {
  for (const doc of CLUE_DOCUMENTS) {
    if (doc.linksToPuzzle) {
      assert.ok(
        PUZZLE_DEFINITIONS[doc.linksToPuzzle],
        `${doc.id} dangling linksToPuzzle ${doc.linksToPuzzle}`,
      );
    }
  }
});

test('puzzle prerequisites and clue lists resolve to real documents', () => {
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    for (const ref of [...(def.requiresClueIds ?? []), ...def.clueIds]) {
      assert.ok(CLUE_MAP[ref], `${puzzleId} references missing clue ${ref}`);
    }
    assert.ok(ZONE_MAP[def.zoneId], `${puzzleId} dangling zoneId ${def.zoneId}`);
    if (def.linkedTargetZone) {
      assert.ok(
        ZONE_MAP[def.linkedTargetZone],
        `${puzzleId} dangling target ${def.linkedTargetZone}`,
      );
    }
  }
});

test('each puzzle node id is unique and the expected sequence matches its node set', () => {
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    const nodeIds = def.nodes.map((n) => n.nodeId);
    assert.equal(new Set(nodeIds).size, nodeIds.length, `${puzzleId} duplicate node id`);

    const nodeSet = new Set(nodeIds);
    for (const seg of def.expectedSequence) {
      assert.ok(nodeSet.has(seg), `${puzzleId} sequence entry ${seg} has no node`);
    }
    for (const node of def.nodes) {
      assert.ok(
        def.expectedSequence.includes(node.nodeId),
        `${puzzleId} node ${node.nodeId} missing from sequence`,
      );
    }
  }
});

test('a clue linked to a puzzle is listed in that puzzle clue list', () => {
  for (const doc of CLUE_DOCUMENTS) {
    if (!doc.linksToPuzzle) continue;
    const def = PUZZLE_DEFINITIONS[doc.linksToPuzzle];
    const listed = [...(def.requiresClueIds ?? []), ...def.clueIds];
    assert.ok(
      listed.includes(doc.id),
      `${doc.id} links to ${doc.linksToPuzzle} but is not listed there`,
    );
  }
});

test('PUZZLE_ORDER covers every puzzle definition once', () => {
  const defIds = Object.keys(PUZZLE_DEFINITIONS);
  assert.deepEqual([...PUZZLE_ORDER].sort(), [...defIds].sort());
  assert.equal(new Set(PUZZLE_ORDER).size, PUZZLE_ORDER.length);
});

// --- Slice B: prerequisite-chain graph audit ---------------------------------

/** Mirrors the reward-grant map wired up in interactWithPuzzleNode (puzzleEngine). */
const REWARD_GRANT_MAP: Partial<Record<PuzzleId, string>> = {
  Z23: 'DOC-23-DOSSIER',
  Z24: 'DOC-24-CABLE',
  Z28: 'DOC-28-MANUSCRIPT',
};

test('clue references inside each puzzle list are unique per array and resolve to CLUE_MAP', () => {
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    const required = def.requiresClueIds ?? [];
    const listed = def.clueIds;
    assert.equal(
      new Set(required).size,
      required.length,
      `${puzzleId} repeats a prerequisite clue`,
    );
    assert.equal(
      new Set(listed).size,
      listed.length,
      `${puzzleId} repeats a clue in clueIds`,
    );
    for (const ref of [...required, ...listed]) {
      assert.ok(CLUE_MAP[ref], `${puzzleId} references missing clue ${ref}`);
    }
  }
});

test('prerequisite clue chain is acyclic: no puzzle waits on a clue granted by itself or a loop', () => {
  const clueToGranter = new Map<string, string>(
    (Object.entries(REWARD_GRANT_MAP) as Array<[PuzzleId, string]>).map(
      ([puzzleId, clueId]) => [clueId, puzzleId] as [string, string],
    ),
  );

  // Edge P -> G when P requires a clue that G grants.
  const edges = new Map<string, string[]>();
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    const granters = (def.requiresClueIds ?? [])
      .map((clueId) => clueToGranter.get(clueId))
      .filter((g): g is string => g !== undefined);
    edges.set(puzzleId, granters);
  }

  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (puzzleId: string, trail: string[]): void => {
    const flag = state.get(puzzleId);
    if (flag === 'visiting') {
      assert.fail(`prerequisite cycle detected: ${[...trail, puzzleId].join(' -> ')}`);
    }
    if (flag === 'done') return;
    state.set(puzzleId, 'visiting');
    for (const granter of edges.get(puzzleId) ?? []) {
      assert.notEqual(
        granter,
        puzzleId,
        `${puzzleId} requires its own reward clue`,
      );
      visit(granter, [...trail, puzzleId]);
    }
    state.set(puzzleId, 'done');
  };

  for (const puzzleId of Object.keys(PUZZLE_DEFINITIONS)) {
    visit(puzzleId, []);
  }
});

test('reward-grant clues exist and are listed in the granting puzzle clue list', () => {
  for (const [puzzleId, clueId] of Object.entries(REWARD_GRANT_MAP) as Array<
    [PuzzleId, string]
  >) {
    const def = PUZZLE_DEFINITIONS[puzzleId];
    assert.ok(def, `reward granter puzzle ${puzzleId} is defined`);
    assert.ok(CLUE_MAP[clueId], `reward clue ${clueId} exists in CLUE_MAP`);
    const listed = [...(def.requiresClueIds ?? []), ...def.clueIds];
    assert.ok(
      listed.includes(clueId),
      `${puzzleId} grants ${clueId} but does not list it in clueIds`,
    );
  }
});

test('every document and puzzle zone reference resolves to a registered zone', () => {
  const validZones = new Set(Object.keys(ZONE_MAP));
  for (const doc of CLUE_DOCUMENTS) {
    assert.ok(validZones.has(doc.zoneId), `${doc.id} dangling zone ${doc.zoneId}`);
  }
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    assert.ok(validZones.has(def.zoneId), `${puzzleId} dangling zoneId ${def.zoneId}`);
    if (def.linkedTargetZone) {
      assert.ok(
        validZones.has(def.linkedTargetZone),
        `${puzzleId} dangling linkedTargetZone ${def.linkedTargetZone}`,
      );
    }
  }
});

test('world clues and reward clues are all accounted for: no orphan clue in the puzzle chain', () => {
  const rewardClues = new Set(Object.values(REWARD_GRANT_MAP));
  for (const doc of CLUE_DOCUMENTS) {
    const listedInPuzzle = Object.values(PUZZLE_DEFINITIONS).some((def) =>
      [...(def.requiresClueIds ?? []), ...def.clueIds].includes(doc.id),
    );
    // A clue either feeds a puzzle directly, is a reward granted by one, or is a
    // pure lore document (e.g. the Lin Qiao cassette) with no puzzle linkage.
    assert.ok(
      listedInPuzzle || rewardClues.has(doc.id) || !doc.linksToPuzzle,
      `${doc.id} is neither listed in a puzzle nor a reward nor lore-only`,
    );
  }
});

test('every prerequisite clue is also listed in the puzzle clue list', () => {
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    const listed = new Set(def.clueIds);
    for (const required of def.requiresClueIds ?? []) {
      assert.ok(listed.has(required), `${puzzleId} prerequisite ${required} missing from clueIds`);
    }
  }
});

test('getZonePuzzleId round-trips every definition, special-cases Z07, and rejects non-puzzle zones', () => {
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    assert.equal(getZonePuzzleId(def.zoneId), puzzleId, `${puzzleId} zone round-trip`);
  }
  assert.equal(getZonePuzzleId('Z07'), 'Z07_E1');
  // Z07_E1 is not a real zone code; looking it up by zone must yield null.
  assert.equal(getZonePuzzleId('Z01'), null);
  assert.equal(getZonePuzzleId('Z21'), null);
  assert.equal(getZonePuzzleId('Z30'), null);
});

test('getZonePuzzleId rejects non-string raw ids without reaching the `in` operator', () => {
  for (const raw of [null, undefined, 42, NaN, {}, ['Z22']]) {
    assert.equal(getZonePuzzleId(raw as unknown as ZoneId), null, `raw ${JSON.stringify(raw)}`);
  }
});

test('puzzle nodes use valid interactable/sound/anim enums with non-empty labels', () => {
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    for (const node of def.nodes) {
      assert.ok(INTERACTABLE_TYPES.includes(node.type), `${puzzleId} unknown node type ${node.type}`);
      assert.ok(SOUND_CUES.includes(node.soundCue), `${puzzleId} unknown sound cue ${node.soundCue}`);
      assert.ok(ANIMS.includes(node.anim), `${puzzleId} unknown anim ${node.anim}`);
      assert.ok(node.label.trim().length > 0, `${puzzleId} empty node label ${node.nodeId}`);
      assert.ok(node.nodeId.trim().length > 0, `${puzzleId} empty node id`);
    }
  }
});

test('clue documents use a valid category and carry a non-empty location hint', () => {
  for (const doc of CLUE_DOCUMENTS) {
    assert.ok(CLUE_CATEGORIES.includes(doc.category), `${doc.id} unknown category ${doc.category}`);
    assert.ok(doc.locationHint.trim().length > 0, `${doc.id} empty location hint`);
  }
});

test('puzzle copy fields are non-empty and enhancement tags stay within E1–E5', () => {
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    assert.ok(def.title.trim().length > 0, `${puzzleId} empty title`);
    assert.ok(def.subtitle.trim().length > 0, `${puzzleId} empty subtitle`);
    assert.ok(def.clueSource.trim().length > 0, `${puzzleId} empty clueSource`);
    assert.ok(def.mechanismNote.trim().length > 0, `${puzzleId} empty mechanismNote`);
    assert.ok(def.rewardLabel.trim().length > 0, `${puzzleId} empty rewardLabel`);
    if (def.linkedEnhancement) {
      assert.ok(
        ENHANCEMENTS.includes(def.linkedEnhancement),
        `${puzzleId} unknown enhancement ${def.linkedEnhancement}`,
      );
    }
  }
});
