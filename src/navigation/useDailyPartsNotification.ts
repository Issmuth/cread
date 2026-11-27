/**
 * The Daily parts notification (UI review): while any book has Daily parts on, one notification each
 * morning at the time chosen in the reading aids says today's part is waiting; with none on, there is
 * no such notification. It follows the reading states and the morning time, and only runs once the
 * session is signed in with onboarding finished.
 */
import { useEffect } from 'react';

import { useCopy } from '@/copy';
import { cancelReminder, DAILY_PART_ID, remindersAvailable, scheduleReminder } from '@/device';
import { useBook, useReadingStates } from '@/query';
import { useDailyPartsStore } from '@/state/dailyParts';
import { useSessionStore } from '@/state/session';

export function useDailyPartsNotification(): void {
  const t = useCopy();
  const ready = useSessionStore((s) => s.signedIn && s.onboardingDone);
  const states = useReadingStates({ enabled: ready && remindersAvailable() }).data;
  const morning = useDailyPartsStore((s) => s.morning);
  // the book read most recently among those with parts on names the notification
  const book = states
    ?.filter((s) => s.dailyParts === true && s.finishedOn === undefined)
    .sort((a, b) => (b.lastTurnAt ?? 0) - (a.lastTurnAt ?? 0))[0];
  const title = useBook(book?.bookId ?? '', { enabled: book !== undefined }).data?.title;

  useEffect(() => {
    if (states === undefined) return;
    if (book === undefined) {
      void cancelReminder(DAILY_PART_ID);
      return;
    }
    if (title === undefined) return;
    void scheduleReminder(
      { time: morning, title: t('dailyPart.notifyTitle', { time: morning }), body: t('dailyPart.notifyBody', { title }) },
      DAILY_PART_ID,
    );
  }, [states, book, title, morning, t]);
}
