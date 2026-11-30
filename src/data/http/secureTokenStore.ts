/** The phone's Session_Token store: the keychain or keystore, readable only while the phone is unlocked. */
import * as SecureStore from 'expo-secure-store';

import type { TokenStore } from './tokenStore';

const KEY = 'cread.sessionToken';

export function secureTokenStore(): TokenStore {
  let cached: string | null | undefined;
  return {
    async get() {
      if (cached === undefined) cached = await SecureStore.getItemAsync(KEY);
      return cached;
    },
    async set(token) {
      cached = token;
      if (token === null) await SecureStore.deleteItemAsync(KEY);
      else await SecureStore.setItemAsync(KEY, token, { keychainAccessible: SecureStore.WHEN_UNLOCKED });
    },
  };
}
