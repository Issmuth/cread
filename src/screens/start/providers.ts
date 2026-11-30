/**
 * What the sign-in screens offer on this build (36.9, 6.2; launch tasks 3.3 and 3.6):
 * - Sign in with Apple: not on Android, the first release.
 * - Google: with the Mock_Backend (simulated), or when the build names its Google Web client ID; a build
 *   against the Cread_API without one hides it, so no one meets a sign-in that cannot work.
 * - "Explore the demo": when the build's profile sets the shared demo account (Staging, for review).
 *
 * Each reads at render, so tests can switch platform or build values.
 */
import { Platform } from 'react-native';

import { backendConfig } from '@/data/backendConfig';

export interface BuildSignIn {
  readonly backend?: string;
  readonly googleWebClientId?: string;
  readonly demoEmail?: string;
  readonly demoPassword?: string;
}

/** Expo inlines `EXPO_PUBLIC_*` only where read by name. */
const fromBuild = (): BuildSignIn => ({
  backend: backendConfig().kind,
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  demoEmail: process.env.EXPO_PUBLIC_DEMO_EMAIL,
  demoPassword: process.env.EXPO_PUBLIC_DEMO_PASSWORD,
});

/** Whether "Continue with Apple" shows on this phone. */
export const offersAppleSignIn = (): boolean => Platform.OS !== 'android';

/** Whether "Continue with Google" shows on this build. */
export const offersGoogleSignIn = (build: BuildSignIn = fromBuild()): boolean =>
  build.backend !== 'http' || (build.googleWebClientId ?? '').trim() !== '';

/** The shared demo account this build offers, or null. */
export function demoAccount(build: BuildSignIn = fromBuild()): { email: string; password: string } | null {
  const email = build.demoEmail?.trim() ?? '';
  const password = build.demoPassword ?? '';
  return email === '' || password === '' ? null : { email, password };
}
