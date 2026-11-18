/**
 * `.event` (app.css:138-141, 285-286): a 62 × 94 pt cover beside an eyebrow, a heading and a line,
 * at the top of the Club_Screen's schedule well (`.sched`, index.html:1006-1009) and the
 * Read_Along_Screen's well (index.html:1155-1158).
 */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Eyebrow } from '@/components/controls';
import type { CoverRef } from '@/domain';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';

/** `<img class="cover" width="62" height="94">`. */
const EVENT_COVER = { width: 62, height: 94 } as const;

export interface EventTopProps {
  readonly cover: CoverRef | undefined;
  readonly eyebrow: string;
  readonly title: string;
  readonly line: string;
  /** `.sched h3` and `.sched .d`, or `.event h3` and `.event p.d`. */
  readonly look: 'sched' | 'event';
  readonly testID?: string;
}

export const EventTop = memo(function EventTop({ cover, eyebrow, title, line, look, testID }: EventTopProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const source = coverSource(cover);
  const sched = look === 'sched';
  return (
    <View style={[styles.event, { gap: s.eventGap }]} testID={testID}>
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
        <ThemedText
          textStyle={sched ? 'schedH3' : 'eventH3'}
          colour="wellColor"
          accessibilityRole="header"
          style={{ marginTop: sched ? s.schedH3MarginTop : s.eventH3MarginTop }}
        >
          {title}
        </ThemedText>
        <ThemedText
          textStyle={sched ? 'schedD' : 'eventPD'}
          colour={sched ? 'schedDColor' : 'eventPDColor'}
          style={{ marginTop: sched ? s.schedDMarginTop : s.eventPDMarginTop }}
        >
          {line}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  event: { flexDirection: 'row' },
  text: { flex: 1, minWidth: 0 },
});
