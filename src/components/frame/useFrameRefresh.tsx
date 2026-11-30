/**
 * Pull-to-refresh for a screen frame (UI review, 30 Nov): pulling the page down asks the server again
 * for everything the screen shows (the active queries) and lets go once the answers are in.
 *
 * The spinner is the platform's, dressed in the app's colours: an ember stroke on a disc of the
 * paper by day, and on coal after dark, so it reads as part of the page rather than a system widget.
 * It sits below the status bar, where the content starts.
 */
import { QueryClientContext } from '@tanstack/react-query';
import { useCallback, useContext, useState, type ReactElement } from 'react';
import { RefreshControl, type RefreshControlProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

export function useFrameRefresh(enabled: boolean, offset: number): ReactElement<RefreshControlProps> | undefined {
  // read without throwing: a frame drawn outside the Query_Layer (a component test) has no refresh
  const client = useContext(QueryClientContext);
  const { name, tokens } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    if (client === undefined) return;
    setRefreshing(true);
    void client.refetchQueries({ type: 'active' }).finally(() => setRefreshing(false));
  }, [client]);
  if (!enabled || client === undefined) return undefined;
  const ember = tokens.colour.ember;
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[ember]}
      tintColor={ember}
      progressBackgroundColor={name === 'spooky' ? tokens.colour.coal : tokens.colour.paperHi}
      progressViewOffset={offset}
      testID="frame-refresh"
    />
  );
}
