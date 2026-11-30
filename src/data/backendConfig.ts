/**
 * Which backend the app talks to (backend Requirement 36.2). Every build talks to the Cread_API through
 * the Client_Adapter: `EXPO_PUBLIC_API_URL`, or Staging when unset. The Mock_Backend is only for a
 * development build that asks for it with `EXPO_PUBLIC_BACKEND=mock` (and for the tests); a release
 * build never falls back to it, so a reader sees their real data, or the empty and failed states.
 *
 * Expo inlines `EXPO_PUBLIC_*` only where it is read by its literal name, so each is read that way.
 * `EXPO_PUBLIC_CORE_COMMIT` is the build's commit (set by the build), sent as `X-Cread-Core`.
 */
export type BackendConfig =
  | { readonly kind: 'mock' }
  | { readonly kind: 'http'; readonly apiUrl: string; readonly coreCommit: string };

/** The Cread_API a build talks to when it names none. */
export const STAGING_API_URL = 'https://cread-staging.onrender.com';

export function backendConfig(
  env: { backend?: string; apiUrl?: string; coreCommit?: string } = {
    backend: process.env.EXPO_PUBLIC_BACKEND,
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    coreCommit: process.env.EXPO_PUBLIC_CORE_COMMIT,
  },
  development: boolean = __DEV__,
): BackendConfig {
  if (development && env.backend === 'mock') return { kind: 'mock' };
  const apiUrl = env.apiUrl?.trim().replace(/\/+$/, '') || STAGING_API_URL;
  return { kind: 'http', apiUrl, coreCommit: env.coreCommit?.trim() || 'dev' };
}
