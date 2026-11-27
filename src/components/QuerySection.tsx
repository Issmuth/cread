/**
 * `QuerySection`: one section of a screen drawn from one query. While the query loads, the section's
 * frame holds a `LoadingTray` in a theme colour (74.8); if it fails, the frame holds the line
 * "This did not load." and a "Try again" text link that refetches the query (74.9), or, when what was
 * asked for does not exist, "This is not here any more." with no link to retry. Data already
 * shown stays on screen while it refetches in the background.
 */
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { TextLink } from '@/components/controls/TextLink';
import { LoadingTray } from '@/components/states/LoadingTray';
import { errorCopy, useCopy } from '@/copy';
import { errorCodeOf } from '@/query/errors';
import { ThemedText } from '@/theme/ThemedText';
import type { ColourKey } from '@/theme/tokens';

type SectionQuery<T> = Pick<UseQueryResult<T, Error>, 'data' | 'error' | 'status' | 'fetchStatus' | 'refetch'>;

export interface QuerySectionProps<T> {
  readonly query: SectionQuery<T>;
  /** The section's frame (a well, a block, a card), drawn in every state around its content. */
  readonly frame?: (content: ReactNode) => ReactNode;
  /** The height of the loading placeholder, about that of the content it stands for. */
  readonly placeholderHeight: number;
  /** The placeholder's colour token; `paperHi` on paper, a darker one inside a well. */
  readonly placeholderColour?: ColourKey;
  /** The colour token of the failure line and link, to read on the frame's background. */
  readonly textColour?: ColourKey;
  readonly children: (data: T) => ReactNode;
  readonly testID?: string;
}

const bare = (content: ReactNode) => content;

export function QuerySection<T>({
  query,
  frame = bare,
  placeholderHeight,
  placeholderColour = 'paperHi',
  textColour = 'ink2',
  children,
  testID,
}: QuerySectionProps<T>) {
  const t = useCopy();

  if (query.data !== undefined) return <>{frame(children(query.data))}</>;

  if (query.status === 'error' && query.fetchStatus !== 'fetching') {
    const code = errorCodeOf(query.error);
    return (
      <>
        {frame(
          <View testID={testID && `${testID}-failed`} style={styles.failed}>
            <ThemedText textStyle="note" colour={textColour} accessibilityLiveRegion="polite" accessibilityRole="alert">
              {t(errorCopy(code, 'load'))}
            </ThemedText>
            {/* what does not exist will not load on a second try */}
            {code === 'not_found' ? null : (
              <TextLink label={t('error.tryAgain')} colour={textColour} onPress={() => void query.refetch()} />
            )}
          </View>,
        )}
      </>
    );
  }

  return (
    <>
      {frame(<LoadingTray height={placeholderHeight} colour={placeholderColour} ink={textColour} testID={testID && `${testID}-loading`} />)}
    </>
  );
}

const styles = StyleSheet.create({
  failed: { alignItems: 'center' },
});
