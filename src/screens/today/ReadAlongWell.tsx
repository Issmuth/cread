/**
 * The read-along well (index.html:299-309, app.css:138-141, Requirements 27.6, 27.10): the next
 * read-along starting on or after today, its cover, "Read-along · starts {day} {month}", title,
 * description and "See the read-along". Left out while there is none.
 *
 * Once a joined read-along has started it stays here (UI review). On a day with an entry, the well
 * is "Read-along · today's entry" with the entry's title and length and "Read today's entry", which
 * opens the reader at the entry; on other days it says when the next entry opens.
 *
 *   .event{display:flex;gap:14px}  .event h3{font:700 16px/1.25 var(--display);margin-top:6px}
 *   .event p.d{font-size:13.5px;line-height:1.45;color:var(--cream-2);margin-top:6px}  .event+.btn{margin-top:14px}
 */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Button, Eyebrow } from '@/components/controls';
import { useCopy } from '@/copy';
import type { ReadAlong } from '@/domain';
import { dayAndMonth } from '@/engines/progressViews';
import { useOpen } from '@/navigation';
import { useNow } from '@/query/clock';
import { toISODate } from '@/engines/calendarDay';
import { useBook, useNextReadAlong } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';
import { Well } from './parts/Well';

/** `<img class="cover" width="62" height="94">` (index.html:301). */
const EVENT_COVER = { width: 62, height: 94 } as const;

/** The read-along card: Today's well and the host club's (UI review). */
export function ReadAlongEvent({ readAlong }: { readonly readAlong: ReadAlong }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const book = useBook(readAlong.bookId).data;
  const source = coverSource(book?.cover);
  const starts = dayAndMonth(readAlong.startsOn);
  // read again each minute, so a new day's entry shows without new data (device check)
  const today = toISODate(useNow());
  const running = readAlong.joined && readAlong.startsOn <= today;
  const todays = running ? readAlong.entries.find((e) => e.date === today && e.read !== true && e.at !== undefined) : undefined;
  const next = running ? readAlong.entries.find((e) => e.date > today) : undefined;
  const eyebrow = todays !== undefined
    ? t('today.readAlongToday')
    : running && next !== undefined
      ? t('today.readAlongNext', dayAndMonth(next.date))
      : t('today.readAlongEyebrow', { day: starts.day, month: starts.month });
  return (
    <Well block testID="today-readalong">
      <View style={[styles.event, { gap: s.eventGap }]}>
        {source !== undefined ? (
          <Image
            accessible={false}
            source={source}
            resizeMode="cover"
            style={[EVENT_COVER, { borderRadius: s.coverBorderRadius, boxShadow: [...tokens.shadow.cover] }]}
          />
        ) : (
          <View style={EVENT_COVER} />
        )}
        <View style={styles.text}>
          <Eyebrow text={eyebrow} />
          <ThemedText textStyle="eventH3" colour="wellColor" accessibilityRole="header" style={{ marginTop: s.eventH3MarginTop }}>
            {todays !== undefined ? todays.title : readAlong.title}
          </ThemedText>
          <ThemedText textStyle="eventPD" colour="eventPDColor" style={{ marginTop: s.eventPDMarginTop }}>
            {todays !== undefined
              ? todays.place !== ''
                ? t('readAlong.entryAt', { place: todays.place, m: todays.minutes })
                : t('readAlong.entryMin', { m: todays.minutes })
              : readAlong.description}
          </ThemedText>
        </View>
      </View>
      <Button
        variant="cream"
        label={todays !== undefined ? t('today.readEntry') : t('today.seeReadAlong')}
        onPress={() =>
          todays !== undefined
            ? open('reader', { book: readAlong.bookId, at: String(todays.at), readalong: readAlong.id, entry: todays.date })
            : open('readalong', { readalong: readAlong.id })
        }
        style={{ marginTop: s.eventNextBtnMarginTop }}
        testID="today-readalong-open"
      />
    </Well>
  );
}

export const ReadAlongWell = memo(function ReadAlongWell() {
  const next = useNextReadAlong().data;
  return next === undefined || next === null ? null : <ReadAlongEvent readAlong={next} />;
});

const styles = StyleSheet.create({
  event: { flexDirection: 'row' },
  text: { flex: 1, minWidth: 0 },
});
