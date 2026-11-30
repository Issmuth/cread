/**
 * `QuerySection`: one section of a screen drawn from one query. While the query loads, the section's
 * frame holds a `LoadingTray` in a theme colour (74.8); if it fails, the frame holds a `FailedNote`
 * (offline, missing or failed, with "Try again" where a second try can help, 74.9). Data already
 * shown, or kept on the phone from before (`src/query/offline.ts`), stays on screen while it
 * refetches, and stays when that refetch fails.
 */
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { FailedNote } from '@/components/states/FailedNote';
import { LoadingTray } from '@/components/states/LoadingTray';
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

/** Sections whose placeholder is shorter than this get the one-row failure slip. */
const COMPACT_BELOW = 120;

export function QuerySection<T>({
  query,
  frame = bare,
  placeholderHeight,
  placeholderColour = 'paperHi',
  textColour = 'ink2',
  children,
  testID,
}: QuerySectionProps<T>) {
  if (query.data !== undefined) return <>{frame(children(query.data))}</>;

  if (query.status === 'error' && query.fetchStatus !== 'fetching') {
    return (
      <>
        {frame(
          <FailedNote
            error={query.error}
            onRetry={() => void query.refetch()}
            colour={placeholderColour}
            ink={textColour}
            // a section only a line or two tall gets the one-row slip
            compact={placeholderHeight < COMPACT_BELOW}
            testID={testID && `${testID}-failed`}
          />,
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
