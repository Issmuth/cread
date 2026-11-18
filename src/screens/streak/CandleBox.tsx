/**
 * The Streak_Screen's candle box (index.html:330-334, app.css:887-889, Requirements 12.2, 12.3, 12.9,
 * 28.9): the Candle on its dish, "{s} days" (spooky "{s} nights"), and the line on what tonight's
 * candle needs, labelled "{s} day streak". A touch after dark gutters the flame and dims the box.
 *
 *   .candle-box{display:grid;justify-items:center;text-align:center;padding:30px 16px 18px;overflow:hidden}
 *   .candle-box .big{font:800 30px var(--display);margin-top:16px}
 *   .sub{font-size:14px;line-height:1.45;color:var(--cream-2);margin-top:6px;max-width:27ch}
 */
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Candle, CandleGutter, useCandleState } from '@/components/cards';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import type { StreakInfo } from '@/domain';
import { useClock } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Well } from '../today/parts/Well';

/** CSS `ch` is the advance width of "0" in the element's font. */
const CH_GLYPH = '0';
/** `max-width: 27ch`. */
const SUB_MAX_CH = 27;

export interface CandleBoxProps {
  readonly streak: StreakInfo;
  readonly goal: number;
  /** Today's pages read. */
  readonly pagesRead: number;
}

export const CandleBox = memo(function CandleBox({ streak, goal, pagesRead }: CandleBoxProps) {
  const t = useCopy();
  const s = useTokens().size;
  const clock = useClock();
  const candle = useCandleState(streak, clock.now);
  const [ch, setCh] = useState<number | null>(null);
  const days = streak.current;
  const k = Math.max(0, goal - pagesRead);
  const sub = streak.litToday
    ? t('streak.litToday', { goal })
    : k === 1
      ? t('streak.goesOutOne')
      : t('streak.goesOut', { k });

  return (
    <CandleGutter dim testID="streak-candle-box">
      <Well
        style={[
          styles.box,
          {
            paddingTop: s.candleBoxPaddingTop,
            paddingBottom: s.candleBoxPaddingBottom,
            paddingHorizontal: s.candleBoxPaddingHorizontal,
          },
        ]}
      >
        <View accessible accessibilityLabel={t('today.streakLabel', { s: days })} style={styles.centre}>
          <Candle state={candle} dish flameRoom testID="streak-candle" />
          <ThemedText textStyle="candleBoxBig" colour="wellColor" style={{ marginTop: s.candleBoxBigMarginTop }} testID="streak-days">
            {days === 1 ? t('streak.day') : t('streak.days', { s: days })}
          </ThemedText>
        </View>
        <ThemedText
          textStyle="sub"
          colour="subColor"
          style={[styles.sub, { marginTop: s.subMarginTop }, ch !== null && { maxWidth: SUB_MAX_CH * ch }]}
          testID="streak-sub"
        >
          {sub}
        </ThemedText>
        <View
          {...HIDDEN_FROM_SCREEN_READERS}
          pointerEvents="none"
          style={styles.measure}
          onLayout={(e) => setCh(e.nativeEvent.layout.width)}
        >
          <ThemedText textStyle="sub">{CH_GLYPH}</ThemedText>
        </View>
      </Well>
    </CandleGutter>
  );
});

const styles = StyleSheet.create({
  box: { alignItems: 'center', overflow: 'hidden' },
  centre: { alignItems: 'center' },
  sub: { textAlign: 'center' },
  measure: { position: 'absolute', opacity: 0, left: 0, top: 0 },
});
