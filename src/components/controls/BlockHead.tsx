/**
 * `BlockHead`: `.block-head` (app.css:50-54, 1049), a block's heading (`h3`) with an underlined link
 * ("See all quests") or a plain note (`span`) at the end, on a shared baseline. The link has 8 pt
 * padding above and below and touch area extended to 44 pt (9.7).
 */
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { MIN_TOUCH } from './useHitSlop';

export interface BlockHeadAction {
  readonly label: string;
  readonly onPress: () => void;
  readonly accessibilityLabel?: string;
}

export interface BlockHeadProps {
  readonly title: string;
  readonly action?: BlockHeadAction;
  /** `.block-head span`: a note in place of the link. */
  readonly note?: string;
  /** Drawn before the note (the Exchange_Screen's open-to-swap dot, `.dotkey`). */
  readonly noteLead?: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const BlockHead = memo(function BlockHead({ title, action, note, noteLead, style, testID }: BlockHeadProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const linkText = tokens.text.blockHeadA;
  // The link's box: the 8 pt padding around one line of 13 pt text; the touch area grows to 44 pt.
  const drawn = linkText.fontSize + 2 * s.blockHeadAPaddingVertical;
  const slop = Math.max(0, (MIN_TOUCH - drawn) / 2);
  return (
    <View testID={testID} style={[styles.head, { marginBottom: s.blockHeadMarginBottom }, style]}>
      <ThemedText textStyle="blockHeadH3" accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      {action !== undefined ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          hitSlop={{ top: slop, bottom: slop }}
          onPress={action.onPress}
          style={{ paddingVertical: s.blockHeadAPaddingVertical, paddingHorizontal: s.blockHeadAPaddingHorizontal }}
        >
          <ThemedText textStyle="blockHeadA" colour="blockHeadAColor" style={styles.link}>
            {action.label}
          </ThemedText>
        </Pressable>
      ) : null}
      {note !== undefined ? (
        <View style={styles.note}>
          {noteLead}
          <ThemedText textStyle="blockHeadSpan" colour="blockHeadSpanColor">
            {note}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  // display: flex; justify-content: space-between; align-items: baseline
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { flexShrink: 1 },
  link: { textDecorationLine: 'underline' },
  note: { flexDirection: 'row', alignItems: 'center' },
});
