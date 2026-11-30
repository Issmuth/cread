/**
 * Reading kept on the phone while offline (UI review): page turns carry when they were read, so their
 * pages count on the day they were read once they reach the server. Shared by the Mock_Backend and the
 * Cread_API, which both trust such a time only within a window.
 */
import type { Instant } from '../domain/time';

/** How far back a page turn kept offline may still count on its own day. */
export const OFFLINE_READ_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * The moment a page turn counts at: `readAt` when given and within the last 7 days, the oldest allowed
 * moment when it is older, and `now` when it is missing or in the future.
 */
export function turnMoment(readAt: Instant | undefined, now: Instant): Instant {
  if (readAt === undefined || !Number.isFinite(readAt) || readAt > now) return now;
  return Math.max(readAt, now - OFFLINE_READ_WINDOW_MS);
}
