/**
 * `AddSlot`: the dashed place for another book (`.slot` in design/app.css) (13.6).
 *
 * 34 × 118 pt with 3 pt corners and a 2 pt dashed border in the Day_Theme cream at 30 % (in both
 * themes), the 18 pt plus in `cream-2` at its centre, 4 pt before it. A link labelled by the screen
 * ("Add a book", "Add a paper book"), answering touches out to 44 pt across (9.7).
 */
import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useHitSlop } from '@/components/controls/useHitSlop';
import { Icon } from '@/components/vector';
import { useTokens } from '@/theme/ThemeProvider';

import { useNicheItem } from './nicheContext';

export interface AddSlotProps {
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
  readonly testID?: string;
}

export const AddSlot = memo(function AddSlot({ accessibilityLabel, onPress, testID }: AddSlotProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const onLayout = useNicheItem();
  const hitSlop = useHitSlop(s.slotWidth, s.slotHeight);
  return (
    <Pressable
      testID={testID}
      onLayout={onLayout}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      hitSlop={hitSlop}
      onPress={onPress}
      style={[
        styles.slot,
        {
          width: s.slotWidth,
          height: s.slotHeight,
          marginLeft: s.slotMarginLeft,
          borderRadius: s.slotBorderRadius,
          borderWidth: s.slotBorderWidth,
          borderColor: tokens.colour.slotBorderColor,
        },
      ]}
    >
      <Icon name="plus" size={tokens.text.slot.fontSize} colour="slotColor" />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .slot { flex: none; display: grid; place-items: center; border-style: dashed }
  slot: { flexGrow: 0, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed' },
});
