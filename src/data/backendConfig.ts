/**
 * Which backend the app talks to (backend Requirement 36.2): `EXPO_PUBLIC_BACKEND=http` with
 * `EXPO_PUBLIC_API_URL` uses the Cread_API through the Client_Adapter; anything else, or a missing URL,
 * keeps the Mock_Backend, which stays the default for development and the Screen_Gallery.
 *
 * Expo inlines `EXPO_PUBLIC_*` only where it is read by its literal name, so each is read that way.
 * `EXPO_PUBLIC_CORE_COMMIT` is the build's commit (set by the build), sent as `X-Cread-Core`.
 */
export type BackendConfig =
  | { readonly kind: 'mock' }
  | { readonly kind: 'http'; readonly apiUrl: string; readonly coreCommit: string };

export function backendConfig(
  env: { backend?: string; apiUrl?: string; coreCommit?: string } = {
    backend: process.env.EXPO_PUBLIC_BACKEND,
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    coreCommit: process.env.EXPO_PUBLIC_CORE_COMMIT,
  }
): BackendConfig {
  const apiUrl = env.apiUrl?.trim().replace(/\/+$/, '');
  if (env.backend !== 'http' || apiUrl === undefined || apiUrl === '') return { kind: 'mock' };
  return { kind: 'http', apiUrl, coreCommit: env.coreCommit?.trim() || 'dev' };
}
