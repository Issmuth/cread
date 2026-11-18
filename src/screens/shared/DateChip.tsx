/**
 * `.dchip` (app.css:1002-1003, 644): a 48 pt sunk square with the day over the three-letter month, on
 * a read-along entry, the Swap_Done_Screen's Meet_Up row and a meet-up card (on the User's own card
 * in the darker `.msg.mine .dchip`).
 */
import { memo } from 'react';
import { StyleSheet } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface DateChipProps {
  /** The day of the month, or "?" before a date is set. */
  readonly day: string;
  /** The month's name; its first three letters are shown in capitals. */
  readonly month: string;
  /** `.msg.mine .dchip`: on the User's own message. */
  readonly mine?: boolean;
}

export const DateChip = memo(function DateChip({ day, month, mine = false }: DateChipProps) {
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <ShadowView
      style={[
        styles.chip,
        {
          width: s.dchipWidth,
          height: s.dchipHeight,
          borderRadius: s.dchipBorderRadius,
          backgroundColor: mine ? tokens.colour.msgMineDchipBackground : tokens.colour.dchipBackground,
          boxShadow: tokens.shadow.dchip,
        },
      ]}
    >
      <ThemedText textStyle="dchip" colour="dchipColor">
        {day}
      </ThemedText>
      <ThemedText
        textStyle="dchipSmall"
        colour="dchipSmallColor"
        style={{ marginTop: s.dchipSmallMarginTop, marginBottom: s.dchipSmallMarginBottom, marginHorizontal: s.dchipSmallMarginHorizontal }}
      >
        {month.slice(0, 3).toUpperCase()}
      </ThemedText>
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // .dchip { display: grid; place-content: center; text-align: center }
  chip: { alignItems: 'center', justifyContent: 'center' },
});
