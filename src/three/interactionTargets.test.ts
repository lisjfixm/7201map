import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INTERACTION_MAX_ANGLE,
  DOOR_PROXIMITY_REACH,
  INTERACTION_PRIORITY,
  INTERACTION_REACH,
  isCandidatePickable,
  isWithinReach,
  resolveInteractionTarget,
  type InteractionCandidate,
  type InteractionKind,
} from './interactionTargets.ts';

const KINDS: InteractionKind[] = ['puzzle', 'door', 'cabinet', 'cassette', 'prop', 'creature'];

function candidate<T>(overrides: Partial<InteractionCandidate<T>> & { kind: InteractionKind }): InteractionCandidate<T> {
  return {
    id: `${overrides.kind}-1`,
    distance: 1,
    ...overrides,
  } as InteractionCandidate<T>;
}

describe('interactionTargets reach gate', () => {
  it('accepts a hit exactly at the per-kind reach boundary and rejects just beyond', () => {
    for (const kind of KINDS) {
      const reach = INTERACTION_REACH[kind];
      assert.ok(isWithinReach(kind, reach), `${kind} at reach ${reach} should be in range`);
      assert.ok(isWithinReach(kind, 0), `${kind} at point-blank range should be in range`);
      assert.equal(
        isWithinReach(kind, reach + 1e-6),
        false,
        `${kind} beyond reach should be rejected`,
      );
    }
  });

  it('rejects non-finite and negative distances', () => {
    for (const kind of KINDS) {
      assert.equal(isWithinReach(kind, NaN), false);
      assert.equal(isWithinReach(kind, Infinity), false);
      assert.equal(isWithinReach(kind, -Infinity), false);
      assert.equal(isWithinReach(kind, -0.01), false);
    }
  });

  it('keeps the door proximity fallback reach separate from the door raycast reach', () => {
    assert.equal(DOOR_PROXIMITY_REACH, 2.75);
    assert.ok(DOOR_PROXIMITY_REACH < INTERACTION_REACH.door);
  });
});

describe('resolveInteractionTarget priority and filtering', () => {
  it('returns null for an empty candidate list', () => {
    assert.equal(resolveInteractionTarget([]), null);
  });

  it('returns null when every candidate is filtered out', () => {
    const filtered: InteractionCandidate[] = [
      candidate({ kind: 'prop', distance: 5 }),
      candidate({ kind: 'creature', distance: NaN }),
      candidate({ kind: 'door', visible: false }),
    ];
    assert.equal(resolveInteractionTarget(filtered), null);
  });

  it('prefers higher priority over nearest distance', () => {
    const winner: InteractionCandidate<{ label: string }> = {
      kind: 'puzzle',
      id: 'puzzle-far',
      distance: INTERACTION_REACH.puzzle - 0.1,
      owner: { label: 'puzzle' },
    };
    const nearCreature: InteractionCandidate<{ label: string }> = {
      kind: 'creature',
      id: 'creature-near',
      distance: 0.2,
      owner: { label: 'creature' },
    };
    const resolved = resolveInteractionTarget([nearCreature, winner]);
    assert.equal(resolved, winner);
    assert.equal(resolved?.owner?.label, 'puzzle');
  });

  it('breaks same-priority ties by nearest distance', () => {
    const nearProp: InteractionCandidate = { kind: 'prop', id: 'near', distance: 1.1 };
    const farProp: InteractionCandidate = { kind: 'prop', id: 'far', distance: 2.4 };
    assert.equal(resolveInteractionTarget([farProp, nearProp])?.id, 'near');
  });

  it('mirrors the original crosshair scan order in the priority table', () => {
    const ordered = [...KINDS].sort(
      (a, b) => INTERACTION_PRIORITY[b] - INTERACTION_PRIORITY[a],
    );
    assert.deepEqual(ordered, ['puzzle', 'door', 'cabinet', 'cassette', 'prop', 'creature']);
  });

  it('filters hidden candidates even when they are near and high priority', () => {
    const candidates: InteractionCandidate[] = [
      { kind: 'puzzle', id: 'hidden', distance: 0.4, visible: false },
      { kind: 'door', id: 'visible', distance: 1.2 },
    ];
    assert.equal(resolveInteractionTarget(candidates)?.id, 'visible');
  });

  it('applies the optional aim cone and rejects off-cone / non-finite angles', () => {
    const onCone: InteractionCandidate = { kind: 'door', id: 'on-cone', distance: 1, angle: 0.25 };
    const offCone: InteractionCandidate = { kind: 'door', id: 'off-cone', distance: 1, angle: 0.6 };
    const badAngle: InteractionCandidate = { kind: 'door', id: 'bad-angle', distance: 1, angle: NaN };

    assert.equal(isCandidatePickable(onCone, { maxAngle: 0.3 }), true);
    assert.equal(isCandidatePickable(offCone, { maxAngle: 0.3 }), false);
    assert.equal(isCandidatePickable(badAngle, { maxAngle: 0.3 }), false);
    assert.equal(resolveInteractionTarget([offCone, onCone], { maxAngle: 0.3 })?.id, 'on-cone');
    // Without an angle option, an undefined angle passes the cone gate.
    assert.equal(isCandidatePickable({ kind: 'door', id: 'plain', distance: 1 }), true);
  });

  it('honours an explicit priority override', () => {
    const lowKind: InteractionCandidate = { kind: 'creature', id: 'boosted', distance: 1, priority: 10 };
    const highKind: InteractionCandidate = { kind: 'puzzle', id: 'normal', distance: 1 };
    assert.equal(resolveInteractionTarget([highKind, lowKind])?.id, 'boosted');
  });

  it('keeps the aim-cone boundary inclusive and rejects off-cone / non-finite angles', () => {
    const maxAngle = 0.3;
    // Inclusive boundary: an angle exactly at the cone limit still passes.
    assert.equal(isCandidatePickable({ kind: 'door', id: 'edge', distance: 1, angle: maxAngle }, { maxAngle }), true);
    assert.equal(isCandidatePickable({ kind: 'door', id: 'edge-neg', distance: 1, angle: -maxAngle }, { maxAngle }), true);
    // Just past the limit, on either side of centre, is rejected.
    assert.equal(isCandidatePickable({ kind: 'door', id: 'pos-over', distance: 1, angle: maxAngle + 1e-9 }, { maxAngle }), false);
    assert.equal(isCandidatePickable({ kind: 'door', id: 'neg-over', distance: 1, angle: -(maxAngle + 1e-9) }, { maxAngle }), false);
    // Non-finite angles are gated even when within the reach envelope.
    for (const badAngle of [NaN, Infinity, -Infinity]) {
      assert.equal(
        isCandidatePickable({ kind: 'door', id: 'bad', distance: 1, angle: badAngle }, { maxAngle }),
        false,
      );
    }
    // A negative angle aimed inside the cone is accepted; a wide negative miss is not.
    assert.equal(isCandidatePickable({ kind: 'door', id: 'neg-in', distance: 1, angle: -0.25 }, { maxAngle }), true);
    assert.equal(isCandidatePickable({ kind: 'door', id: 'neg-out', distance: 1, angle: -0.6 }, { maxAngle }), false);
  });

  it('gates non-finite and negative distances before priority can rescue them', () => {
    for (const badDistance of [NaN, Infinity, -Infinity, -0.01]) {
      const candidates: InteractionCandidate[] = [
        { kind: 'puzzle', id: 'high', distance: badDistance, priority: 99 },
        { kind: 'creature', id: 'low', distance: 1.2 },
      ];
      const resolved = resolveInteractionTarget(candidates);
      assert.equal(resolved?.id, 'low', `bad distance ${badDistance} should not win`);
    }
  });

  it('rejects a boosted high-priority candidate that is out of reach or hidden', () => {
    const boostedFar: InteractionCandidate = {
      kind: 'creature',
      id: 'boosted-far',
      distance: 99,
      priority: 10,
    };
    const boostedHidden: InteractionCandidate = {
      kind: 'creature',
      id: 'boosted-hidden',
      distance: 0.4,
      priority: 10,
      visible: false,
    };
    const fallback: InteractionCandidate = { kind: 'prop', id: 'fallback', distance: 1.5 };
    assert.equal(resolveInteractionTarget([boostedFar, fallback])?.id, 'fallback');
    assert.equal(resolveInteractionTarget([boostedHidden, fallback])?.id, 'fallback');
  });

  it('falls back to a lower-priority visible target when the high-priority one is off-cone', () => {
    const offCone: InteractionCandidate = {
      kind: 'puzzle',
      id: 'off-cone',
      distance: 1,
      angle: 0.6,
    };
    const onCone: InteractionCandidate = { kind: 'prop', id: 'on-cone', distance: 1.5, angle: 0 };
    const resolved = resolveInteractionTarget([offCone, onCone], { maxAngle: 0.3 });
    assert.equal(resolved?.id, 'on-cone');
  });

  it('breaks same-priority equal-distance ties by keeping the first listed candidate', () => {
    const first: InteractionCandidate = { kind: 'prop', id: 'first', distance: 2.0 };
    const second: InteractionCandidate = { kind: 'prop', id: 'second', distance: 2.0 };
    assert.equal(resolveInteractionTarget([first, second])?.id, 'first');
  });

  it('carries the winner owner through resolution and returns the same object reference', () => {
    const owner = { label: 'retained-owner' };
    const winner: InteractionCandidate<typeof owner> = {
      kind: 'door',
      id: 'door-1',
      distance: 1.3,
      owner,
    };
    const loser: InteractionCandidate<typeof owner> = {
      kind: 'creature',
      id: 'creature-1',
      distance: 0.2,
      owner: { label: 'other' },
    };
    const resolved = resolveInteractionTarget([loser, winner]);
    assert.equal(resolved, winner);
    assert.equal(resolved?.owner, owner);
    assert.equal(resolved?.owner?.label, 'retained-owner');
  });

  it('treats a non-finite explicit priority override as the kind default', () => {
    // NaN / Infinity overrides must not poison the numeric priority comparison;
    // the creature falls back to its kind default and loses to the puzzle.
    for (const badPriority of [NaN, Infinity, -Infinity]) {
      const boosted: InteractionCandidate = {
        kind: 'creature',
        id: 'bad-priority',
        distance: 0.2,
        priority: badPriority,
      };
      const puzzle: InteractionCandidate = { kind: 'puzzle', id: 'puzzle', distance: 1.2 };
      assert.equal(resolveInteractionTarget([boosted, puzzle])?.id, 'puzzle');
    }
  });

  it('a non-finite maxAngle does not bypass the reach / visibility gates', () => {
    for (const badMax of [NaN, Infinity, -Infinity]) {
      const hidden: InteractionCandidate = { kind: 'door', id: 'hidden', distance: 1, visible: false };
      const far: InteractionCandidate = { kind: 'door', id: 'far', distance: 99 };
      const near: InteractionCandidate = { kind: 'door', id: 'near', distance: 1, angle: 0.6 };
      assert.equal(isCandidatePickable(hidden, { maxAngle: badMax }), false);
      assert.equal(isCandidatePickable(far, { maxAngle: badMax }), false);
      // With a corrupt cone limit the reachable near candidate still resolves.
      assert.equal(resolveInteractionTarget([hidden, far, near], { maxAngle: badMax })?.id, 'near');
    }
  });

  it('treats an omitted visibility flag as visible', () => {
    const visible: InteractionCandidate = { kind: 'door', id: 'plain', distance: 1 };
    assert.equal(isCandidatePickable(visible), true);
    assert.equal(resolveInteractionTarget([visible])?.id, 'plain');
  });
});

describe('default aim cone gate', () => {
  it('applies the default maxAngle when the caller omits an explicit cone', () => {
    const inside: InteractionCandidate = { kind: 'door', id: 'inside', distance: 1, angle: 0.3 };
    const outside: InteractionCandidate = { kind: 'door', id: 'outside', distance: 1, angle: 0.7 };
    assert.equal(isCandidatePickable(inside), true);
    assert.equal(isCandidatePickable(outside), false);
  });

  it('keeps the default cone boundary inclusive on either side of centre', () => {
    const edge = DEFAULT_INTERACTION_MAX_ANGLE;
    assert.equal(
      isCandidatePickable({ kind: 'door', id: 'edge', distance: 1, angle: edge }),
      true,
    );
    assert.equal(
      isCandidatePickable({ kind: 'door', id: 'edge-neg', distance: 1, angle: -edge }),
      true,
    );
    assert.equal(
      isCandidatePickable({ kind: 'door', id: 'over', distance: 1, angle: edge + 1e-9 }),
      false,
    );
  });

  it('an explicit maxAngle wins over the default cone', () => {
    const tight = 0.2;
    assert.equal(
      isCandidatePickable({ kind: 'door', id: 'tight-in', distance: 1, angle: 0.1 }, { maxAngle: tight }),
      true,
    );
    assert.equal(
      isCandidatePickable({ kind: 'door', id: 'tight-out', distance: 1, angle: 0.3 }, { maxAngle: tight }),
      false,
    );
  });

  it('a non-finite maxAngle degrades to the default cone instead of bypassing it', () => {
    for (const badMax of [NaN, Infinity, -Infinity]) {
      const onCone: InteractionCandidate = { kind: 'door', id: 'on', distance: 1, angle: DEFAULT_INTERACTION_MAX_ANGLE };
      const offCone: InteractionCandidate = { kind: 'door', id: 'off', distance: 1, angle: 0.9 };
      assert.equal(isCandidatePickable(onCone, { maxAngle: badMax }), true);
      assert.equal(isCandidatePickable(offCone, { maxAngle: badMax }), false);
    }
  });

  it('rejects a hidden candidate even when it is near and high priority', () => {
    const hidden: InteractionCandidate = { kind: 'puzzle', id: 'hidden', distance: 0.3, visible: false, priority: 99 };
    const visible: InteractionCandidate = { kind: 'prop', id: 'visible', distance: 1.5 };
    assert.equal(resolveInteractionTarget([hidden, visible])?.id, 'visible');
  });

  it('rejects non-finite and negative distances before priority can rescue them', () => {
    for (const badDistance of [NaN, Infinity, -Infinity, -0.01]) {
      const candidates: InteractionCandidate[] = [
        { kind: 'puzzle', id: 'bad', distance: badDistance, priority: 99 },
        { kind: 'creature', id: 'low', distance: 1.2 },
      ];
      assert.equal(resolveInteractionTarget(candidates)?.id, 'low', `distance ${badDistance}`);
    }
  });
});
