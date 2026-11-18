/**
 * A Feed_Item's kudos button (`.clap`, index.html:293-295, app.css:132-137, Requirements 27.2, 27.7):
 *
 *   .clap{display:flex;align-items:center;gap:6px;height:44px;padding:0 12px;border-radius:14px;
 *         font:700 13px var(--display);color:var(--ink-2)}   .clap .i{font-size:20px}   .clap:active{transform:scale(.92)}
 *   .clap[aria-pressed=true]{color:var(--cream);background:var(--coal);box-shadow:inset 0 2px 4px rgba(0,0,0,.6),...}
 *   .clap[aria-pressed=true] .i{color:var(--ember)}
 *
 * A margin note's kudos button (`.mnote .clap{margin:4px 0 -8px -12px;height:40px}`, app.css:300)
 * passes its margins as `style` and its height as `height`.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { usePressFeedback } from '@/components/controls';
import { AnimatedShadowView } from '@/components/controls/InsetShadow';
import { usePressScale } from '@/components/controls/usePressFeedback';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import type { Kudos } from '@/domain';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface ClapButtonProps {
  readonly kudos: Kudos;
  readonly onPress: () => void;
  /** In place of `.clap`'s 44 pt height. */
  readonly height?: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const ClapButton = memo(function ClapButton({ kudos, onPress, height, style, testID }: ClapButtonProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const { progress, onPressIn, onPressOut } = usePressFeedback(true);
  const scale = usePressScale(progress, s.clapActiveScale);
  const on = kudos.given;
  return (
    <Pressable
      testID={testID}
      // aria-pressed: a toggle button, announced as on while pressed
      accessibilityRole="togglebutton"
      accessibilityLabel={t('today.kudos')}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={style}
    >
      <AnimatedShadowView
        style={[
          styles.clap,
          { height: height ?? s.clapHeight, paddingHorizontal: s.clapPaddingHorizontal, gap: s.clapGap, borderRadius: s.clapBorderRadius },
          on && { backgroundColor: tokens.colour.clapPressedBackground, boxShadow: [...tokens.shadow.clapPressed] },
          scale,
        ]}
      >
        <Icon name="hands-clapping" size={s.clapIconFontSize} colour={on ? 'clapPressedIconColor' : 'clapColor'} />
        <ThemedText textStyle="clap" colour={on ? 'clapPressedColor' : 'clapColor'}>
          {String(kudos.count)}
        </ThemedText>
      </AnimatedShadowView>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  clap: { flexDirection: 'row', alignItems: 'center' },
});
