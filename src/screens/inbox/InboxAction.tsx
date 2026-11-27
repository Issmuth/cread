/**
 * An Inbox_Item's one action (index.html:411-419, Requirements 30.1 to 30.5, 30.9): a small coal button
 * with a visible label or a caret icon button with an accessibility label, opening the item's screen,
 * or "Join" and "Accept" answered in place as Done_Controls. An answered item shows its outcome:
 * "You are in", "Friends" or "Declined" in the Done_State; a swap request "Agreed" or "Declined",
 * enabled, opening the Swap_Done_Screen or the Exchange_Screen.
 */
import { memo } from 'react';

import { Button, DoneButton, IconButton } from '@/components/controls';
import { useCopy, type CopyKey } from '@/copy';
import type { InboxAction as Action, InboxTarget } from '@/domain';
import { useOpen } from '@/navigation';
import { useAnswerFriendRequestMutation, useJoinRaceMutation } from '@/query';

type Open = ReturnType<typeof useOpen>;

/** The button label of a link drawn as a small button, or the label of a caret icon button. */
const TARGET_LABEL = {
  checkpoint: 'inbox.answerIt',
  reader: 'inbox.readNow',
  swapOffer: 'inbox.answer',
  swapDone: 'inbox.agreed',
  exchange: 'inbox.openExchange',
  league: 'inbox.openLeague',
  streak: 'inbox.openStreak',
  club: 'inbox.openClub',
} as const satisfies Readonly<Record<InboxTarget['screen'], CopyKey>>;

/** Opens the screen an Inbox item points at. */
export function go(open: Open, to: InboxTarget): void {
  switch (to.screen) {
    case 'checkpoint':
      return open('checkpoint', { checkpoint: to.checkpointId });
    case 'reader':
      return open('reader', { book: to.bookId });
    case 'swapOffer':
      return open('swapoffer', { request: to.requestId });
    case 'swapDone':
      return open('swapdone', { swap: to.swapId });
    case 'club':
      return open('club', { club: to.clubId });
    default:
      return open(to.screen);
  }
}

const done = (p: Promise<unknown>): Promise<void> => p.then(() => undefined);

export const InboxAction = memo(function InboxAction({
  action,
  onUse,
  testID,
}: {
  readonly action: Action;
  /** Called whenever the action is used: the row it sits in counts as read (UI review). */
  readonly onUse?: () => void;
  readonly testID?: string;
}) {
  const t = useCopy();
  const open = useOpen();
  const join = useJoinRaceMutation();
  const answer = useAnswerFriendRequestMutation();
  const used = (run: () => void) => () => {
    onUse?.();
    run();
  };
  const usedAsync = (run: () => Promise<void>) => () => {
    onUse?.();
    return run();
  };
  const small = (label: string, onPress: () => void) => (
    <Button size="small" variant="coal" label={label} onPress={used(onPress)} testID={testID} />
  );
  const settled = (label: string) => <Button size="small" variant="coal" label={label} disabled testID={testID} />;

  switch (action.kind) {
    case 'open': {
      const label = t(TARGET_LABEL[action.to.screen]);
      if (action.style === 'icon') {
        return (
          <IconButton icon="caret-right" variant="pb" accessibilityLabel={label} onPress={used(() => go(open, action.to))} testID={testID} />
        );
      }
      return small(label, () => go(open, action.to));
    }
    case 'joinRace':
      if (action.joined) return settled(t('inbox.joined'));
      return (
        <DoneButton
          size="small"
          variant="coal"
          label={t('inbox.join')}
          doneLabel={t('inbox.joined')}
          run={usedAsync(() => done(join.mutateAsync(action.raceId)))}
          testID={testID}
        />
      );
    case 'answerFriend':
      if (action.answer === 'accepted') return settled(t('inbox.friends'));
      if (action.answer === 'declined') return settled(t('inbox.declined'));
      return (
        <DoneButton
          size="small"
          variant="coal"
          label={t('inbox.accept')}
          doneLabel={t('inbox.friends')}
          run={usedAsync(() => done(answer.mutateAsync({ id: action.requestId, accept: true })))}
          testID={testID}
        />
      );
    case 'answerSwap': {
      const outcome = action.outcome;
      if (outcome === undefined) return small(t('inbox.answer'), () => go(open, { screen: 'swapOffer', requestId: action.requestId }));
      if ('agreed' in outcome) return small(t('inbox.agreed'), () => go(open, { screen: 'swapDone', swapId: outcome.agreed }));
      return small(t('inbox.declined'), () => go(open, { screen: 'exchange' }));
    }
  }
});
