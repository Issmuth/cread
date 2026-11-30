/**
 * The Races_Screen's rows (index.html:873, 880-883; app.js:827-833; Requirements 47.2, 47.4):
 * - `WaitingRows`: each race the User started whose invitations are out and nobody has joined, with
 *   "Invitations out to {names} · it starts when one joins" and the blue "Waiting" Stamp;
 * - `FinishedRaces`: "Finished races" with "{w} won of {n}" and one row per finished race, opening
 *   its Race_End_Screen.
 */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Stamp } from '@/components/cards';
import { BlockHead, Button, DoneButton, ListRow } from '@/components/controls';
import { useCopy } from '@/copy';
import type { BookId, CatalogueBook, CoverRef, Race } from '@/domain';
import { ordinal } from '@/engines/format';
import { dayMonth, placeOf, raceStandings, racesWon } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import { useDeclineRaceMutation, useJoinRaceMutation } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../../library/parts/covers';

import { Press } from './Panels';

type Books = ReadonlyMap<BookId, CatalogueBook>;

/** `.row .cover` (36 × 54 pt). */
export const RowCover = memo(function RowCover({ cover }: { readonly cover: CoverRef | undefined }) {
  const tokens = useTokens();
  const source = coverSource(cover);
  if (source === undefined) return null;
  return (
    <Image
      source={source}
      accessible={false}
      resizeMode="cover"
      style={{
        width: tokens.size.rowCoverWidth,
        height: tokens.size.rowCoverHeight,
        borderRadius: tokens.size.coverBorderRadius,
        boxShadow: [...tokens.shadow.cover],
      }}
    />
  );
});

export const WaitingRows = memo(function WaitingRows({
  races,
  books,
  apart = false,
}: {
  readonly races: readonly Race[];
  readonly books: Books;
  /** A block's space above, when a race well stands over the rows (UI review: they sat flush under it). */
  readonly apart?: boolean;
}) {
  const t = useCopy();
  const s = useTokens().size;
  if (races.length === 0) return null;
  const join = t('races.namesJoin');
  // `ul.press.rows#raceWait` has no margin of its own (index.html:873).
  return (
    <Press rows testID="race-waiting" style={apart ? { marginTop: s.blockMarginTop } : undefined}>
      {races.map((race, i) => {
        const book = books.get(race.bookId);
        return (
          <ListRow
            key={race.id}
            divider={i > 0}
            leading={<RowCover cover={book?.cover} />}
            title={book?.title ?? ''}
            detail={t('races.waitingSub', { names: race.invited.map((r) => r.name).join(join) })}
            end={<Stamp text={t('races.waitingStamp')} ink="blue" inRow />}
          />
        );
      })}
    </Press>
  );
});

const LENGTH_KEY = { twoWeeks: 'races.lengthTwoWeeks', fourWeeks: 'races.lengthFourWeeks', noDeadline: 'races.lengthNoDeadline' } as const;

/** Races others invited the User to, at the top of Races with Join and Decline (UI review). */
export const InvitedRows = memo(function InvitedRows({ races, books }: { readonly races: readonly Race[]; readonly books: Books }) {
  const t = useCopy();
  const s = useTokens().size;
  const join = useJoinRaceMutation();
  const decline = useDeclineRaceMutation();
  if (races.length === 0) return null;
  return (
    <View style={{ marginBottom: s.blockMarginTop }} testID="race-invited">
      <BlockHead title={t('races.invitedTitle')} />
      <Press rows>
        {races.map((race, i) => {
          const book = books.get(race.bookId);
          const from = race.readers.find((r) => r.reader.id === race.startedBy)?.reader.name ?? '';
          return (
            <ListRow
              key={race.id}
              divider={i > 0}
              leading={<RowCover cover={book?.cover} />}
              title={book?.title ?? ''}
              detail={t('races.invitedSub', { name: from, length: t(LENGTH_KEY[race.length]) })}
              end={
                <View style={styles.pair}>
                  <DoneButton
                    size="small"
                    variant="coal"
                    label={t('races.join')}
                    doneLabel={t('races.joined')}
                    run={() => join.mutateAsync(race.id).then(() => undefined)}
                    testID={`race-join-${race.id}`}
                  />
                  <Button size="small" variant="cream" label={t('races.decline')} onPress={() => decline.mutate(race.id)} testID={`race-decline-${race.id}`} />
                </View>
              }
            />
          );
        })}
      </Press>
    </View>
  );
});

export const FinishedRaces = memo(function FinishedRaces({ races, books }: { readonly races: readonly Race[]; readonly books: Books }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  if (races.length === 0) return null;
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="race-finished">
      <BlockHead title={t('races.finishedTitle')} note={t('races.wonOf', { w: racesWon(races), n: races.length })} />
      <Press rows>
        {races.map((race, i) => {
          const book = books.get(race.bookId);
          const place = placeOf(raceStandings(race));
          const ended = race.endedOn ?? race.endsOn;
          const date = ended !== undefined ? dayMonth(ended) : '';
          const detail =
            place === 1 ? t('races.finishedWon', { date }) : t('races.finishedPlace', { place: ordinal(place ?? 0), date });
          return (
            <ListRow
              key={race.id}
              divider={i > 0}
              leading={<RowCover cover={book?.cover} />}
              title={book?.title ?? ''}
              detail={detail}
              endIcon="caret-right"
              onPress={() => open('raceend', { race: race.id })}
              testID={`race-finished-${race.id}`}
            />
          );
        })}
      </Press>
    </View>
  );
});

const styles = StyleSheet.create({
  // Join and Decline side by side at the row's end
  pair: { flexDirection: 'row', gap: 6, alignItems: 'center' },
});
