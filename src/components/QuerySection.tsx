/**
 * `QuerySection`: one section of a screen drawn from one query. While the query loads, the section's
 * frame holds a `LoadingTray` in a theme colour (74.8); if it fails, the frame holds a `FailedNote`
 * (offline, missing or failed, with "Try again" where a second try can help, 74.9). Data already
 * shown, or kept on the phone from before (`src/query/offline.ts`), stays on screen while it
 * refetches, and stays when that refetch fails.
 */
import type { UseQueryResult } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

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
  // the last error, kept while a retry runs (state adjusted during render, as React allows)
  const [lastError, setLastError] = useState<Error | null>(null);
  const kept = query.data !== undefined ? null : query.status === 'error' ? query.error : query.fetchStatus === 'fetching' ? lastError : null;
  if (kept !== lastError) setLastError(kept);

  if (query.data !== undefined) return <>{frame(children(query.data))}</>;

  // A failed section stays failed while it tries again (the offline retries run often): a query with no
  // data goes back to `pending` and drops its error when it refetches, so the section keeps the last one.
  const failure = kept;
  if (failure !== null) {
    return (
      <>
        {frame(
          <FailedNote
            error={failure}
            onRetry={() => void query.refetch()}
            retrying={query.fetchStatus === 'fetching'}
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
