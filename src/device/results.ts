/**
 * Result shapes shared by the Device_Services wrappers. No wrapper throws to the UI: every outcome,
 * including a refused permission (80.3) or a feature the platform lacks (web), is a value.
 */
import { Platform } from 'react-native';

export type Denied = { kind: 'denied' };
export type Cancelled = { kind: 'cancelled' };
export type Failed = { kind: 'failed'; error: unknown };
export type Unavailable = { kind: 'unavailable' };

export const DENIED: Denied = { kind: 'denied' };
export const CANCELLED: Cancelled = { kind: 'cancelled' };
export const UNAVAILABLE: Unavailable = { kind: 'unavailable' };

export function failed(error: unknown): Failed {
  return { kind: 'failed', error };
}

/** The part of Expo's `PermissionResponse` the wrappers read. */
export type PermissionLike = { granted: boolean };

/**
 * Asks for a permission at the moment of use (80.2). The request resolves at once when the user
 * already answered, so a permission denied earlier is reported as denied without a prompt (24.10).
 * A request that throws counts as denied.
 */
export async function askPermission(request: () => Promise<PermissionLike>): Promise<boolean> {
  try {
    return (await request()).granted;
  } catch {
    return false;
  }
}

/** True on iOS and Android, where the camera, the scanner and local notifications exist. */
export function isNativePlatform(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}
