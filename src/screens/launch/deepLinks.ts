/**
 * The links that open the app from outside (backend decisions I18, I56): an emailed sign-in link,
 * `cread://signed-in?code=…`, and a friend's invite, `cread://invite/{code}`. They act only against the
 * Cread_API; with the Mock_Backend they open the first screen as before.
 *
 * An emailed link signs in an existing account only (the server refuses new ones through it), so the
 * reader lands past onboarding.
 */
import { appHttpClient, getRepositories, initRepositories } from '@/data/registry';
import { useSessionStore } from '@/state/session';

/** Signs in with the link's one-time code; false when the link has expired or there is no Cread_API. */
export async function signInWithLinkCode(code: string): Promise<boolean> {
  const http = appHttpClient();
  if (http === null || code === '') return false;
  try {
    await http.exchangeSignInCode(code);
    await initRepositories();
    const { email } = await getRepositories().auth.accountEmail();
    useSessionStore.setState({ signedIn: true, onboardingDone: true, email });
    return true;
  } catch {
    return false;
  }
}

/** Redeems a friend's invite for the signed-in reader; false when it cannot be used now. */
export async function redeemInviteLink(code: string): Promise<boolean> {
  const http = appHttpClient();
  if (http === null || code === '' || !useSessionStore.getState().signedIn) return false;
  try {
    await http.redeemInvite(code);
    return true;
  } catch {
    return false;
  }
}
