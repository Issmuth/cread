/**
 * `FailedNote`: what a section shows when its query failed (74.9, UI review), in the `EmptyNote` slip.
 *
 * - No connection, and nothing kept on the phone for it: a cloud struck through, "You are offline".
 * - What was asked for no longer exists: no way to try again, as a second try cannot help.
 * - Anything else: a warning mark, "Something went wrong".
 *
 * Every case but the missing one has a "Try again" button that repeats the query. On a dark well the
 * button is the cream one, on paper the coal one; a short section gets the one-row slip and a small
 * button.
 */
import { memo } from 'react';

import { Button } from '@/components/controls';
import { useCopy } from '@/copy';
import { isOfflineError } from '@/data/repositories/errors';
import { errorCodeOf } from '@/query/errors';
import type { ColourKey } from '@/theme/tokens';

import { EmptyNote } from './EmptyNote';

export type FailureKind = 'offline' | 'missing' | 'failed';

/** Which failure an error is. */
export function failureKind(error: unknown): FailureKind {
  if (isOfflineError(error)) return 'offline';
  return errorCodeOf(error) === 'not_found' ? 'missing' : 'failed';
}

export interface FailedNoteProps {
  readonly error: unknown;
  readonly onRetry: () => void;
  /** A retry is under way: the button says "Trying…" and waits. */
  readonly retrying?: boolean;
  /** The slip's colour token. */
  readonly colour?: ColourKey;
  /** The words' colour token. */
  readonly ink?: ColourKey;
  readonly compact?: boolean;
  readonly testID?: string;
}

export const FailedNote = memo(function FailedNote({ error, onRetry, retrying = false, colour = 'paperHi', ink = 'ink2', compact = false, testID }: FailedNoteProps) {
  const t = useCopy();
  const kind = failureKind(error);
  // the dark wells set a light ink
  const dark = ink !== 'ink2' && ink !== 'ink';
  const label = retrying ? t('error.trying') : t('error.tryAgain');
  const retry =
    kind === 'missing' ? undefined : compact ? (
      <Button
        size="small"
        variant={dark ? 'cream' : 'coal'}
        label={label}
        onPress={onRetry}
        unavailable={retrying}
        testID={testID && `${testID}-retry`}
      />
    ) : (
      <Button
        variant={dark ? 'cream' : 'coal'}
        icon="arrow-clockwise"
        label={label}
        onPress={onRetry}
        unavailable={retrying}
        testID={testID && `${testID}-retry`}
      />
    );
  const look =
    kind === 'offline'
      ? { icon: 'cloud-slash' as const, title: t('error.offlineTitle'), text: t('error.offline') }
      : kind === 'missing'
        ? { icon: 'magnifying-glass' as const, title: t('error.notFoundTitle'), text: t('error.notFoundLong') }
        : { icon: 'warning-circle' as const, title: t('error.loadFailedTitle'), text: t('error.loadFailedLong') };
  return (
    <EmptyNote
      icon={look.icon}
      // the one-row slip has room for one line: the title alone says it
      title={compact ? undefined : look.title}
      text={compact ? look.title : look.text}
      colour={colour}
      ink={ink}
      iconInk={kind === 'failed' ? 'bad' : undefined}
      compact={compact}
      alert
      testID={testID}
    >
      {retry}
    </EmptyNote>
  );
});
