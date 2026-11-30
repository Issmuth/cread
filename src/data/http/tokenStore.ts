/**
 * Where the Session_Token lives (backend Requirement 36.3). The phone uses `secureTokenStore`
 * (`expo-secure-store`, never the Local_Store); tests and the backend's contract runner use the memory
 * store. This module imports nothing native, so the Client_Adapter runs outside React Native too.
 */
export interface TokenStore {
  get(): Promise<string | null>;
  set(token: string | null): Promise<void>;
}

export function memoryTokenStore(initial: string | null = null): TokenStore {
  let token = initial;
  return {
    get: async () => token,
    set: async (next) => {
      token = next;
    },
  };
}
