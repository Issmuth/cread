/**
 * `.press` (app.css:47-48): the pressed-in panel on paper, with the `.press.rows` / `.chaps` padding,
 * and `.press.locked` (app.css:301-303): the lock, a bold first line and the explanation.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/vector';
import { resolveFont } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export const Press = memo(function Press({ children, style }: { readonly children: ReactNode; readonly style?: StyleProp<ViewStyle> }) {
  const { size, colour, shadow } = useTokens();
  return (
    <View
      style={[
        {
          borderRadius: size.pressBorderRadius,
          paddingVertical: size.pressRowsPaddingVertical,
          paddingHorizontal: size.pressRowsPaddingHorizontal,
          backgroundColor: colour.pressBackground,
          boxShadow: shadow.press,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
});

/** `<b>` inside `.locked`: the bold weight. */
const BOLD = 700;

export const LockedPanel = memo(function LockedPanel({ title, line, style }: { readonly title: string; readonly line: string; readonly style?: StyleProp<ViewStyle> }) {
  const { size, colour, shadow, text } = useTokens();
  return (
    <View
      accessible
      style={[
        styles.locked,
        {
          marginTop: size.lockedMarginTop,
          gap: size.lockedGap,
          padding: size.lockedPadding,
          borderRadius: size.pressBorderRadius,
          backgroundColor: colour.pressBackground,
          boxShadow: shadow.press,
        },
        style,
      ]}
    >
      <Icon name="lock-simple" size={size.lockedIconFontSize} colour="lockedIconColor" />
      <View style={styles.text}>
        <ThemedText textStyle="locked" colour="lockedBColor" style={{ fontFamily: resolveFont(text.locked.family, BOLD) }}>
          {title}
        </ThemedText>
        <ThemedText textStyle="locked" colour="lockedColor">
          {line}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // .locked { display: flex; align-items: center }
  locked: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
});
