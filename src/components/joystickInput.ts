/**
 * Pure virtual-joystick math for the first-person touch HUD.
 *
 * Kept free of any DOM element or React state so the radial clamp, forward /
 * right projection and auto-sprint detent can be unit-tested headless. The HUD
 * hook only resolves the base element's center and applies the resulting state.
 */

export interface JoystickInput {
  /** Clamped knob offset from the base center (CSS px). */
  offsetX: number;
  offsetY: number;
  /** Forward axis in [-1, 1]; pushing up is positive. */
  forward: number;
  /** Strafe axis in [-1, 1]; pushing right is positive. */
  right: number;
  /** Whether the stick is held deep enough to engage the auto-sprint detent. */
  autoSprint: boolean;
}

/** Default outer-ring radius in CSS pixels (matches the desktop gimbal). */
export const JOYSTICK_MAX_RADIUS = 38;

/** Stick magnitude above which the forward detent engages auto-sprint. */
export const JOYSTICK_SPRINT_THRESHOLD = 0.82;

/**
 * Normalized stick magnitude below which the stick reads as neutral. Suppresses
 * micro-touch drift on small offsets; the detent cannot fire from a dead zone.
 */
export const JOYSTICK_DEAD_ZONE = 0.08;

const clamp01 = (v: number): number => {
  const clamped = Math.max(-1, Math.min(1, v));
  // Normalize -0 so axis comparisons and snapshots stay zero-clean.
  return clamped === 0 ? 0 : clamped;
};

/**
 * Resolve joystick axes from a pointer position relative to the base center.
 *
 * The knob offset is clamped to a circle of `maxRadius`; axes are normalized
 * against that radius. Non-finite coordinates or a non-positive radius degrade
 * to a neutral centered stick instead of producing NaN axes.
 */
export function computeJoystickInput(params: {
  centerX: number;
  centerY: number;
  clientX: number;
  clientY: number;
  maxRadius?: number;
  sprintThreshold?: number;
}): JoystickInput {
  const maxRadius =
    Number.isFinite(params.maxRadius) && (params.maxRadius as number) > 0
      ? (params.maxRadius as number)
      : JOYSTICK_MAX_RADIUS;
  const rawThreshold = Number.isFinite(params.sprintThreshold)
    ? (params.sprintThreshold as number)
    : JOYSTICK_SPRINT_THRESHOLD;
  // Keep the detent inside the valid axis range so an out-of-range custom
  // threshold cannot disable it outright or fire it at neutral stick.
  const threshold = Math.max(0, Math.min(1, rawThreshold));

  const { centerX, centerY, clientX, clientY } = params;
  if (![centerX, centerY, clientX, clientY].every(Number.isFinite)) {
    return { offsetX: 0, offsetY: 0, forward: 0, right: 0, autoSprint: false };
  }

  let dx = clientX - centerX;
  let dy = clientY - centerY;
  const dist = Math.hypot(dx, dy);
  if (dist > maxRadius && dist > 0) {
    dx = (dx / dist) * maxRadius;
    dy = (dy / dist) * maxRadius;
  }

  const forward = clamp01(-dy / maxRadius);
  const right = clamp01(dx / maxRadius);
  const stickMagnitude = Math.hypot(forward, right);
  // Dead zone: a sub-deadzone offset reads as neutral instead of drifting the
  // player; the auto-sprint detent cannot engage from within this band.
  const deadForward = stickMagnitude < JOYSTICK_DEAD_ZONE ? 0 : forward;
  const deadRight = stickMagnitude < JOYSTICK_DEAD_ZONE ? 0 : right;
  const autoSprint =
    deadForward > threshold && Math.hypot(deadForward, deadRight) > threshold;

  return { offsetX: dx, offsetY: dy, forward: deadForward, right: deadRight, autoSprint };
}
