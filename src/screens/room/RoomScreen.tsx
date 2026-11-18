/**
 * The Room_Screen (screen 07, `#room`, design/index.html lines 158-188) (Requirement 24.1 to 24.3,
 * 24.11).
 *
 * The two Room_Cards are Theme_Controls (`data-spooky-set`): a press plays the nightfall or dawn
 * transition to its theme, or does nothing on the active theme's card, and the cards' pressed state
 * follows the applied theme (4.2, 4.4 to 4.7, 4.11). "Keep this room" records the room answer and opens
 * the Reminder_Screen, changing no theme.
 */
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, FieldHint } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import type { BookId, CatalogueBook, SpineSpec } from '@/domain';
import { useOpen } from '@/navigation';
import { useBooks } from '@/query';
import { useStepSubmit } from '@/screens/setup/useStepSubmit';
import { Foot } from '@/screens/start/Foot';
import { ObHead } from '@/screens/start/ObHead';
import { useOnboardingStore } from '@/state/onboarding';
import { useTheme } from '@/theme/ThemeProvider';
import { useThemeTransition } from '@/theme/useThemeTransition';

import type { RoomKind } from './RoomArch';
import { RoomCard } from './RoomCard';

interface ArchSpine {
  readonly key: BookId;
  readonly w: number;
  readonly h: number;
  readonly lean: boolean;
}

/** The arch Spines and the `--w` / `--h` index.html sets on them (lines 169, 182). */
export const ROOM_SPINES: Readonly<Record<RoomKind, readonly ArchSpine[]>> = {
  day: [
    { key: 'pride', w: 17, h: 70, lean: false },
    { key: 'peterrabbit', w: 14, h: 58, lean: false },
    { key: 'happyprince', w: 18, h: 78, lean: false },
    { key: 'janeeyre', w: 16, h: 64, lean: true },
  ],
  night: [
    { key: 'dracula', w: 18, h: 76, lean: false },
    { key: 'frankenstein', w: 15, h: 62, lean: false },
    { key: 'usher', w: 16, h: 70, lean: false },
    { key: 'reddeath', w: 14, h: 56, lean: true },
  ],
};

const ROOM_BOOKS: readonly BookId[] = [...ROOM_SPINES.day, ...ROOM_SPINES.night].map((spine) => spine.key);

/** Each arch book's colours at the size index.html sets on it. */
export function roomSpines(kind: RoomKind, books: readonly CatalogueBook[]): SpineSpec[] {
  const byId = new Map(books.map((book) => [book.id, book]));
  return ROOM_SPINES[kind].flatMap((place) => {
    const book = byId.get(place.key);
    return book === undefined ? [] : [{ ...book.spine, w: place.w, h: place.h, lean: place.lean }];
  });
}

export function RoomScreen() {
  const t = useCopy();
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  const open = useOpen();
  const { run } = useThemeTransition();
  const books = useBooks(ROOM_BOOKS);
  const spines = useMemo(
    () => ({ day: roomSpines('day', books.data ?? []), night: roomSpines('night', books.data ?? []) }),
    [books.data],
  );
  const { submit, errorUnder } = useStepSubmit<'keep'>();

  const toDay = useCallback(() => run('day'), [run]);
  const toNight = useCallback(() => run('spooky'), [run]);
  const keep = () =>
    submit(
      'keep',
      async () => {
        useOnboardingStore.getState().update({ room: theme });
        return 'next';
      },
      () => open('reminder'),
    );
  const error = errorUnder('keep');

  return (
    <CreadScreen testID="screen-room" layout="onboarding" spooky="room">
      <ObHead screen="room" step={4} title={t('room.title')} lead={t('room.lead')} />
      <View
        role="group"
        accessibilityLabel={t('room.group')}
        style={[styles.rooms, { gap: s.roomsGap, marginTop: s.roomsMarginTop }]}
      >
        <RoomCard
          kind="day"
          title={t('room.dayTitle')}
          detail={t('room.dayDetail')}
          spines={spines.day}
          pressed={theme === 'day'}
          onPress={toDay}
        />
        <RoomCard
          kind="night"
          title={t('room.nightTitle')}
          detail={t('room.nightDetail')}
          spines={spines.night}
          pressed={theme === 'spooky'}
          onPress={toNight}
        />
      </View>
      <Foot>
        <Button testID="room-keep" variant="coal" label={t('room.submit')} onPress={keep} />
        {error !== undefined ? <FieldHint text={error} tone="bad" /> : null}
      </Foot>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // .rooms { display: grid; grid-template-columns: 1fr 1fr }
  rooms: { flexDirection: 'row', alignItems: 'flex-start' },
});
