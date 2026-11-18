/**
 * Race_End_Screen (31, `#raceend`, index.html:929-956, Requirement 49.1 to 49.3): "Race over", the race
 * well with the final standings, the stats, the earned Wax_Seal and "Rematch" and "Share".
 *
 * The race is the one pressed on the Races_Screen (`?race=<id>`); without one, the User's first
 * finished race, as the Prototype shows The Time Machine.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { Stats } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { Race, RaceResult } from '@/domain';
import { dayMonth, isUser, raceStandings } from '@/engines/raceViews';
import { useBook, useRace, useRaceResult, useRaces } from '@/query';

import { Nav2 } from '../library/parts/Nav2';
import { RaceWell } from '../race/parts/RaceWell';

import { EarnedSeal, RaceEndActions } from './RaceEndParts';

/** About the race well and the stats. */
const PLACEHOLDER_HEIGHT = 420;

export function RaceEndScreen() {
  const t = useCopy();
  const param = useLocalSearchParams<{ race?: string }>().race;
  const races = useRaces({ enabled: param === undefined });
  const id = param ?? races.data?.find((r) => r.state === 'finished' && r.readers.some(isUser))?.id;
  return (
    <CreadScreen testID="screen-raceend" layout="tabs" spooky="raceend" bar={<RouteTabBar current="races" />}>
      <Nav2 screen="raceend" title={t('raceEnd.title')} />
      {id !== undefined ? <RaceEndBody key={id} id={id} /> : null}
    </CreadScreen>
  );
}

function RaceEndBody({ id }: { readonly id: string }) {
  const race = useRace(id);
  const result = useRaceResult(id);
  return (
    <QuerySection query={race} placeholderHeight={PLACEHOLDER_HEIGHT}>
      {(r) => (
        <QuerySection query={result} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {(res) => <RaceEndResult race={r} result={res} />}
        </QuerySection>
      )}
    </QuerySection>
  );
}

function RaceEndResult({ race, result }: { readonly race: Race; readonly result: RaceResult }) {
  const t = useCopy();
  const book = useBook(race.bookId).data;
  const me = useMemo(() => raceStandings(race).find((s) => s.you)?.entry, [race]);
  const ended = race.endedOn !== undefined ? dayMonth(race.endedOn) : '';
  const n = race.readers.length;
  const days = result.daysFirstToLast;
  return (
    <>
      <RaceWell
        race={race}
        book={book}
        final
        line={t('raceEnd.readersEnded', { n, date: ended })}
        accessibilityLabel={t('raceEnd.wellLabel', { title: book?.title ?? '' })}
        testID="raceend-well"
      />
      <Stats
        items={[
          { value: t(days === 1 ? 'raceEnd.daysOne' : 'raceEnd.daysMany', { d: days }), label: t('raceEnd.daysLabel') },
          { value: t('raceEnd.xp', { xp: result.xpEarned }), label: t('raceEnd.xpLabel') },
          {
            value: t('raceEnd.passed', { a: result.checkpointsPassed, b: me?.checkpointsMet ?? result.checkpointsPassed }),
            label: t('raceEnd.passedLabel'),
          },
          { value: String(result.questionsSet), label: t('raceEnd.setLabel') },
        ]}
        testID="raceend-stats"
      />
      {result.seal !== undefined && me?.finishedOn !== undefined ? <EarnedSeal seal={result.seal} pressedOn={me.finishedOn} /> : null}
      <RaceEndActions race={race} result={result} title={book?.title ?? ''} ended={ended} />
    </>
  );
}
