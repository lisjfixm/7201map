import { ZONE_MAP, type ZoneId } from '../data/laboratoryData';

/**
 * Validate an unknown persisted value against the registered zone table.
 *
 * DOM-free and allocation-light: the save layer only stores a zone id that
 * matches a real registry entry; absent, non-string, or unregistered values
 * resolve to `undefined` so an illegal save never forces a zone switch.
 */
export function resolveSavedZoneId(raw: unknown): ZoneId | undefined {
  if (typeof raw !== 'string') return undefined;
  return Object.prototype.hasOwnProperty.call(ZONE_MAP, raw) ? (raw as ZoneId) : undefined;
}
