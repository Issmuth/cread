/**
 * Read_Along_Screen (38, `#readalong`, index.html:1148-1172, app.css:997-1003, Requirement 54): the
 * event well with the cover, "Starts {date} · in {d} days", the title, the description and "Join the
 * read-along"; then "First entries" with "{n} of your club joined" and a row per entry: its date chip,
 * title, place and minutes, and a lock while its date is after today.
 *
 * Joining turns the button into "You are in. First entry on {date}" in its pressed, disabled look
 * (54.2). The read-along is the `readalong` param, or the next one to start (27.6).
 */
import { useLocalSearchParams } from 'expo-router';
import { memo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BlockHead, Button, errorCodeOf, FieldHint } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { Icon } from '@/components/vector';
import { errorCopy, useCopy } from '@/copy';
import type { ISODate, ReadAlong, ReadAlongEntry } from '@/domain';
import { daysBetween, toISODate } from '@/engines/calendarDay';
import { dayAndMonth } from '@/engines/progressViews';
import { useBook, useJoinReadAlongMutation, useNextReadAlong, useReadAlong } from '@/query';
import { useClock } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { EventTop } from '../club/EventTop';
import { DateChip } from '../shared/DateChip';
import { Press, Well } from '../today/parts/Well';

/** About the event well. */
const PLACEHOLDER_HEIGHT = 240;
/** `style="padding:2px 14px"` on the entries panel (index.html:1163). */
const ENTRIES_PADDING_VERTICAL = 2;
const ENTRIES_PADDING_HORIZONTAL = 14;

export function ReadAlongScreen() {
  const t = useCopy();
  const param = useLocalSearchParams<{ readalong?: string }>().readalong;
  const byId = useReadAlong(param ?? '', { enabled: param !== undefined });
  const next = useNextReadAlong({ enabled: param === undefined });
  return (
    <CreadScreen testID="screen-readalong" layout="tabs" spooky="readalong" bar={<RouteTabBar current="club" />}>
      <Nav2 screen="readalong" title={t('readAlong.title')} />
      {param !== undefined ? (
        <QuerySection query={byId} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {(r) => <ReadAlongView readAlong={r} />}
        </QuerySection>
      ) : (
        <QuerySection query={next} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {(r) => (r === null ? null : <ReadAlongView readAlong={r} />)}
        </QuerySection>
      )}
    </CreadScreen>
  );
}

function ReadAlongView({ readAlong }: { readonly readAlong: ReadAlong }) {
  const t = useCopy();
  const s = useTokens().size;
  const clock = useClock();
  const today = toISODate(clock.now());
  const book = useBook(readAlong.bookId).data;
  const join = useJoinReadAlongMutation();
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  const starts = dayAndMonth(readAlong.startsOn);
  const d = daysBetween(today, readAlong.startsOn);
  const eyebrow =
    d <= 0
      ? t('readAlong.startsToday', { day: starts.day, month: starts.month })
      : d === 1
        ? t('readAlong.startsTomorrow', { day: starts.day, month: starts.month })
        : t('readAlong.starts', { day: starts.day, month: starts.month, d });
  const first = readAlong.entries[0];
  const firstDay = dayAndMonth(first?.date ?? readAlong.startsOn);

  const onJoin = async () => {
    if (readAlong.joined || pending.current) return;
    pending.current = true;
    setError(null);
    try {
      await join.mutateAsync(readAlong.id);
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <>
      <Well testID="readalong-well">
        <EventTop cover={book?.cover} eyebrow={eyebrow} title={readAlong.title} line={readAlong.description} look="event" />
        <Button
          variant="cream"
          label={readAlong.joined ? t('readAlong.joined', { day: firstDay.day, month: firstDay.month }) : t('readAlong.join')}
          disabled={readAlong.joined}
          onPress={onJoin}
          style={{ marginTop: s.eventNextBtnMarginTop }}
          testID="readalong-join"
        />
        {error !== null ? <FieldHint text={error} tone="bad" /> : null}
      </Well>
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('readAlong.entries')} note={t('readAlong.clubJoined', { n: readAlong.clubJoined })} />
        <Press style={{ paddingVertical: ENTRIES_PADDING_VERTICAL, paddingHorizontal: ENTRIES_PADDING_HORIZONTAL }} testID="readalong-entries">
          {readAlong.entries.map((e, i) => (
            <EntryRow key={`${e.date}-${i}`} entry={e} today={today} divider={i > 0} />
          ))}
        </Press>
      </View>
    </>
  );
}

const EntryRow = memo(function EntryRow({ entry, today, divider }: { readonly entry: ReadAlongEntry; readonly today: ISODate; readonly divider: boolean }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const { day, month } = dayAndMonth(entry.date);
  const locked = entry.date > today;
  const detail = entry.place !== '' ? t('readAlong.entryAt', { place: entry.place, m: entry.minutes }) : t('readAlong.entryMin', { m: entry.minutes });
  return (
    <View
      accessible
      accessibilityLabel={`${locked ? t('readAlong.locked', { title: entry.title, day, month }) : t('readAlong.open', { title: entry.title })}, ${detail}`}
      style={[
        styles.day,
        { gap: s.dayGap, minHeight: s.dayMinHeight },
        divider && { borderTopWidth: s.dayNextDayBorderTopWidth, borderTopColor: tokens.colour.dayNextDayBorderTopColor },
      ]}
      testID={`readalong-entry-${entry.date}`}
    >
      <DateChip day={String(day)} month={month} />
      <View style={styles.text}>
        <ThemedText textStyle="dayP">{entry.title}</ThemedText>
        <ThemedText textStyle="daySmall" colour="daySmallColor" style={{ marginTop: s.daySmallMarginTop }}>
          {detail}
        </ThemedText>
      </View>
      {locked ? <Icon name="lock-simple" size={s.dayIconFontSize} colour="dayIconColor" testID="readalong-lock" /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  // .day { display: grid; grid-template-columns: 48px 1fr auto; align-items: center }
  day: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
