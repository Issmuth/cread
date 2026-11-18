/**
 * `.press` (app.css:47-48): the pressed-in panel on paper, with the `.press.rows` / `.chaps` padding,
 * and `.press.locked` (app.css:301-303): the lock, a bold first line and the explanation.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon, type IconName } from '@/components/vector';
import { resolveFont } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export const Press = memo(function Press({ children, style }: { readonly children: ReactNode; readonly style?: StyleProp<ViewStyle> }) {
  const { size, colour, shadow } = useTokens();
  return (
    <ShadowView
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
    </ShadowView>
  );
});

/** `<b>` inside `.locked`: the bold weight. */
const BOLD = 700;

export interface LockedPanelProps {
  readonly title: string;
  readonly line: string;
  /** The lock, or another icon (the Club_Screen's "No notes yet" shows `note-pencil`, app.js:818). */
  readonly icon?: IconName;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const LockedPanel = memo(function LockedPanel({ title, line, icon = 'lock-simple', style, testID }: LockedPanelProps) {
  const { size, colour, shadow, text } = useTokens();
  return (
    <ShadowView
      accessible
      testID={testID}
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
      <Icon name={icon} size={size.lockedIconFontSize} colour="lockedIconColor" />
      <View style={styles.text}>
        <ThemedText textStyle="locked" colour="lockedBColor" style={{ fontFamily: resolveFont(text.locked.family, BOLD) }}>
          {title}
        </ThemedText>
        <ThemedText textStyle="locked" colour="lockedColor">
          {line}
        </ThemedText>
      </View>
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // .locked { display: flex; align-items: center }
  locked: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
});
