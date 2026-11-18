/**
 * The read-along well (index.html:299-309, app.css:138-141, Requirements 27.6, 27.10): the next
 * read-along starting on or after today, its cover, "Read-along · starts {day} {month}", title,
 * description and "See the read-along". Left out while there is none.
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
import { useBook, useNextReadAlong } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';
import { Well } from './parts/Well';

/** `<img class="cover" width="62" height="94">` (index.html:301). */
const EVENT_COVER = { width: 62, height: 94 } as const;

function Event({ readAlong }: { readonly readAlong: ReadAlong }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const book = useBook(readAlong.bookId).data;
  const source = coverSource(book?.cover);
  const starts = dayAndMonth(readAlong.startsOn);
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
          <Eyebrow text={t('today.readAlongEyebrow', { day: starts.day, month: starts.month })} />
          <ThemedText textStyle="eventH3" colour="wellColor" accessibilityRole="header" style={{ marginTop: s.eventH3MarginTop }}>
            {readAlong.title}
          </ThemedText>
          <ThemedText textStyle="eventPD" colour="eventPDColor" style={{ marginTop: s.eventPDMarginTop }}>
            {readAlong.description}
          </ThemedText>
        </View>
      </View>
      <Button
        variant="cream"
        label={t('today.seeReadAlong')}
        onPress={() => open('readalong', { readalong: readAlong.id })}
        style={{ marginTop: s.eventNextBtnMarginTop }}
        testID="today-readalong-open"
      />
    </Well>
  );
}

export const ReadAlongWell = memo(function ReadAlongWell() {
  const next = useNextReadAlong().data;
  return next === undefined || next === null ? null : <Event readAlong={next} />;
});

const styles = StyleSheet.create({
  event: { flexDirection: 'row' },
  text: { flex: 1, minWidth: 0 },
});
