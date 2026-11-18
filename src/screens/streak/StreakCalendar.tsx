/**
 * The month calendar (index.html:336-347, app.css:890-895, Requirement 28.17): "{Month}" with
 * "{r} days read · {z} freezes", and a Monday-first grid with each Lit_Day a coal disc, each frozen
 * day a disc with a snowflake, today ringed in ember and the other days as plain numbers.
 *
 *   .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px 2px;padding:8px 0;justify-items:center}
 *   .cal span{width:36px;height:36px;border-radius:50%;font:700 12px var(--display);color:var(--ink-2)}
 *   .cal .h{height:20px;font:700 11px var(--ui)}
 *   .cal .lit{background:var(--coal);color:var(--cream);box-shadow:...}  .cal .frz{background:var(--coal);color:#a9cfe3;font-size:17px}
 *   .cal .now{color:var(--ink);box-shadow:0 0 0 2px var(--ember)}
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { BlockHead } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import type { CalendarCell, MonthCalendar } from '@/engines/progressViews';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Press } from '../today/parts/Well';
import { calendarLabel } from './calendarLabel';

const WEEK = 7;

function Day({ cell }: { readonly cell: CalendarCell }) {
  const tokens = useTokens();
  const s = tokens.size;
  const disc = cell.state !== 'plain';
  const box: ViewStyle[] = [
    styles.cell,
    { width: s.calSpanWidth, height: s.calSpanHeight, borderRadius: s.calSpanWidth / 2 },
  ];
  if (disc) box.push({ backgroundColor: tokens.colour[cell.state === 'lit' ? 'calLitBackground' : 'calFrzBackground'] });
  // `.now` comes after `.lit` and `.frz` in app.css, so its ring replaces their shadow
  const shadow = cell.today ? tokens.shadow.calNow : cell.state === 'lit' ? tokens.shadow.calLit : cell.state === 'frozen' ? tokens.shadow.calFrz : null;
  if (shadow !== null) box.push({ boxShadow: [...shadow] });
  return (
    <ShadowView style={box} testID={`cal-${cell.day}${cell.state === 'plain' ? '' : `-${cell.state}`}${cell.today ? '-today' : ''}`}>
      {cell.state === 'frozen' ? (
        <Icon name="snowflake" size={tokens.text.calFrz.fontSize} colour="calFrzColor" />
      ) : (
        <ThemedText
          textStyle="calSpanNotH"
          colour={cell.state === 'lit' ? 'calLitColor' : cell.today ? 'calNowColor' : 'calSpanColor'}
        >
          {String(cell.day)}
        </ThemedText>
      )}
    </ShadowView>
  );
}

export const StreakCalendar = memo(function StreakCalendar({ calendar }: { readonly calendar: MonthCalendar }) {
  const t = useCopy();
  const s = useTokens().size;
  const heads = t('streak.weekdays').split(' ');
  const cells: ReactNode[] = [
    ...Array.from({ length: calendar.lead }, (_, i) => <View key={`lead-${i}`} style={{ width: s.calSpanWidth }} />),
    ...calendar.cells.map((cell) => <Day key={cell.date} cell={cell} />),
  ];
  const weeks: ReactNode[][] = [];
  for (let i = 0; i < cells.length; i += WEEK) weeks.push(cells.slice(i, i + WEEK));
  const read = calendar.litCount === 1 ? t('streak.dayRead') : t('streak.daysRead', { r: calendar.litCount });
  const frozen = calendar.frozenCount === 1 ? t('streak.freeze') : t('streak.freezes', { z: calendar.frozenCount });
  const row = [styles.row, { columnGap: s.calColumnGap }];

  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="streak-calendar">
      <BlockHead title={calendar.month} note={t('streak.calNote', { read, frozen })} />
      <Press>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={calendarLabel(t, calendar)}
          style={{ rowGap: s.calRowGap, paddingVertical: s.calPaddingVertical }}
          testID="streak-cal-grid"
        >
          <View {...HIDDEN_FROM_SCREEN_READERS} style={row}>
            {heads.map((h, i) => (
              <View key={i} style={[styles.col, { height: s.calHHeight }]}>
                <ThemedText textStyle="calH" colour="calSpanColor">
                  {h}
                </ThemedText>
              </View>
            ))}
          </View>
          {weeks.map((week, w) => (
            <View key={w} {...HIDDEN_FROM_SCREEN_READERS} style={row}>
              {Array.from({ length: WEEK }, (_, i) => (
                <View key={i} style={styles.col}>
                  {week[i] ?? null}
                </View>
              ))}
            </View>
          ))}
        </View>
      </Press>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  // repeat(7, 1fr); justify-items: center
  col: { flex: 1, flexBasis: 0, alignItems: 'center', justifyContent: 'center' },
  // display: grid; place-items: center
  cell: { alignItems: 'center', justifyContent: 'center' },
});
