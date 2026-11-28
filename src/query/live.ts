/**
 * The Live_Channel in the Query_Layer (backend Requirement 36.4, task 16.2): each event's areas are
 * invalidated by their root keys, which are the server's area names, and a reconnection refetches the
 * active queries, so a phone that missed events while away catches up.
 */
import type { QueryClient } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { appHttpClient } from '@/data/registry';
import { createLiveChannel, type LiveChannel } from '@/data/http/liveChannel';
import { useSessionStore } from '@/state/session';

import { AREAS, keys, type Area } from './keys';

const isArea = (a: string): a is Area => (AREAS as readonly string[]).includes(a);

/** What an event does to the cache: every known area named is invalidated; unknown names are ignored. */
export async function applyLiveAreas(client: QueryClient, areas: readonly string[]): Promise<void> {
  await Promise.all([...new Set(areas)].filter(isArea).map((area) => client.invalidateQueries({ queryKey: keys[area].all })));
}

/** Keeps the Live_Channel open while the app is in the foreground and the reader is signed in. */
export function useLiveChannel(apiUrl: string | null): void {
  const client = useQueryClient();
  const signedIn = useSessionStore((s) => s.signedIn);
  useEffect(() => {
    const http = appHttpClient();
    if (apiUrl === null || http === null || !signedIn) return;
    const channel: LiveChannel = createLiveChannel({
      apiUrl,
      token: () => http.sessionToken(),
      onAreas: (areas) => void applyLiveAreas(client, areas),
      onReconnect: () => void client.refetchQueries({ type: 'active' }),
    });
    if (AppState.currentState === 'active') channel.start();
    const sub = AppState.addEventListener('change', (state) => (state === 'active' ? channel.start() : channel.stop()));
    return () => {
      sub.remove();
      channel.stop();
    };
  }, [apiUrl, client, signedIn]);
}
