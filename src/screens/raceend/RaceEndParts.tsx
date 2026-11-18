/**
 * The foot of the Race_End_Screen (index.html:952-953, app.css:968-969, Requirement 49.1 to 49.3):
 * - `EarnedSeal`: `.earned`, the earned Wax_Seal with "Wax seal: {name}" and the day it was pressed;
 * - `RaceEndActions`: `.twin2`, "Rematch" (the New_Race_Screen with the same book and readers) and
 *   "Share", a Done_Control copying the result text ("Result copied").
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { WaxSeal } from '@/components/cards';
import { Button, DoneButton } from '@/components/controls';
import { useCopy } from '@/copy';
import { copyToClipboard } from '@/device';
import type { Race, RaceResult, SealBadge } from '@/domain';
import { ordinal } from '@/engines/format';
import { dayMonth, isUser, placeOf, raceStandings } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { newRaceParams } from '../newrace/newRaceParams';

type SealNameKey =
  | 'raceEnd.sealFirstRace'
  | 'raceEnd.sealRacesWon3'
  | 'raceEnd.sealGhostRacer'
  | 'raceEnd.sealPhotoFinish'
  | 'raceEnd.sealGiltLeague';

/** The names of the races seals (index.html:1540), keyed by seal id. */
const SEAL_NAMES: Readonly<Partial<Record<string, SealNameKey>>> = {
  'races-first-race': 'raceEnd.sealFirstRace',
  'races-3-won': 'raceEnd.sealRacesWon3',
  'races-ghost-racer': 'raceEnd.sealGhostRacer',
  'races-photo-finish': 'raceEnd.sealPhotoFinish',
  'races-gilt-league': 'raceEnd.sealGiltLeague',
};

/** `<div class="twin2" style="margin-top:22px">` (index.html:953). */
const TWIN_MARGIN_TOP = 22;

export const EarnedSeal = memo(function EarnedSeal({ seal, pressedOn }: { readonly seal: SealBadge; readonly pressedOn: string }) {
  const t = useCopy();
  const s = useTokens().size;
  const nameKey = SEAL_NAMES[seal.id];
  if (nameKey === undefined) return null;
  const name = t(nameKey);
  return (
    <View accessible style={[styles.earned, { gap: s.earnedGap, marginTop: s.earnedMarginTop }]} testID="raceend-seal">
      <WaxSeal emblem={seal.emblem} tone={seal.tone} pressed={seal.pressed} />
      <View style={styles.text}>
        <ThemedText textStyle="earnedB" colour="earnedBColor">
          {t('raceEnd.sealTitle', { name })}
        </ThemedText>
        <ThemedText textStyle="earned" colour="earnedColor">
          {t('raceEnd.sealLine', { date: dayMonth(pressedOn) })}
        </ThemedText>
      </View>
    </View>
  );
});

export interface RaceEndActionsProps {
  readonly race: Race;
  readonly result: RaceResult;
  readonly title: string;
  readonly ended: string;
}

export const RaceEndActions = memo(function RaceEndActions({ race, result, title, ended }: RaceEndActionsProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const place = placeOf(raceStandings(race)) ?? result.place;
  const text = t('raceEnd.shareText', { title, place: ordinal(place), n: race.readers.length, date: ended });
  const rematch = () =>
    open('newrace', newRaceParams({ book: race.bookId, readers: race.readers.filter((r) => !isUser(r)).map((r) => r.reader.id) }));
  const share = async () => {
    const copied = await copyToClipboard(text);
    if (copied.kind !== 'ok') throw new Error('The result text was not copied.');
  };
  return (
    <View style={[styles.twin, { gap: s.twin2Gap, marginTop: TWIN_MARGIN_TOP }]}>
      <View style={styles.cell}>
        <Button variant="coal" twin icon="sword" label={t('raceEnd.rematch')} onPress={rematch} testID="raceend-rematch" />
      </View>
      <DoneButton
        variant="ghost"
        twin
        icon="share-network"
        label={t('raceEnd.share')}
        doneLabel={t('raceEnd.shareDone')}
        run={share}
        style={styles.cell}
        testID="raceend-share"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  // .earned { display: flex; align-items: center }
  earned: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
  // .twin2 { display: grid; grid-template-columns: 1fr 1fr }
  twin: { flexDirection: 'row', alignItems: 'stretch' },
  cell: { flex: 1, flexBasis: 0 },
});
