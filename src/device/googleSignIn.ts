/**
 * Native Google sign-in (backend: Better Auth's Google provider takes the ID token). The app asks Google
 * for an ID token issued to the Web client (`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`), the client the server
 * checks it against; the Android client registered with the build's signing SHA-1 lets Google answer the
 * app at all (a wrong or missing one is DEVELOPER_ERROR). The native module is loaded when first used,
 * so tests and mock builds never touch it.
 */
import { RepoError } from '@/data/repositories/errors';

let configuredFor: string | null = null;

/** Resolves with the ID token, or rejects: `invalid_input` when the reader cancels, else the module's error. */
export async function googleIdToken(webClientId: string): Promise<string> {
  const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
  if (configuredFor !== webClientId) {
    GoogleSignin.configure({ webClientId });
    configuredFor = webClientId;
  }
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const result = await GoogleSignin.signIn();
  if (result.type !== 'success') throw new RepoError('invalid_input', 'Google sign-in was cancelled');
  const token = result.data.idToken;
  if (token === null) throw new RepoError('unavailable', 'Google gave no ID token');
  return token;
}

/** Forgets the Google account on the phone, so the next sign-in asks which account again. */
export async function googleSignOut(): Promise<void> {
  if (configuredFor === null) return;
  const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
  await GoogleSignin.signOut().catch(() => null);
}
