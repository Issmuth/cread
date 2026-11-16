/**
 * `.wordmark` (app.css:813, 1062): "CREAD" in Orbitron 800 by day, "Cread" in Cinzel Decorative 900
 * after dark, 30 pt below the Ledge, as the screen's heading (20.4, 20.5).
 *
 * - Both themes give it two text shadows. React Native draws one per text, so the same text is laid
 *   twice: the second layer under the first, as CSS paints its first shadow on top. The lower copy is
 *   hidden from screen readers.
 * - `margin-right: -.14em` (`-.1em` after dark) takes back the letter spacing after the last letter so
 *   the visible letters are centred. iOS and the web add the spacing after each letter, so they take it
 *   back the same way; Android splits it half before and half after each letter, which already
 *   centres the run.
 */
import { memo, useMemo } from 'react';
import { Platform, StyleSheet, View, type TextStyle } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { TextShadowLayer } from '@/theme/types';

const shadowOf = (layer: TextShadowLayer | undefined): TextStyle =>
  layer === undefined
    ? {}
    : {
        textShadowColor: layer.color,
        textShadowOffset: { width: layer.offsetX, height: layer.offsetY },
        textShadowRadius: layer.blurRadius,
      };

export const Wordmark = memo(function Wordmark({ text }: { readonly text: string }) {
  const tokens = useTokens();
  const s = tokens.size;
  const look = useMemo(() => {
    const token = tokens.text.wordmark;
    const spacing = token.letterSpacing ?? 0;
    const layers = token.textShadow ?? [];
    return {
      trail: { marginRight: Platform.OS === 'android' ? 0 : -spacing },
      top: shadowOf(layers[0]),
      under: layers.length > 1 ? shadowOf(layers[1]) : null,
    };
  }, [tokens]);

  return (
    <View style={{ marginTop: s.wordmarkMarginTop, marginBottom: s.wordmarkMarginBottom, marginLeft: s.wordmarkMarginLeft }}>
      {look.under !== null ? (
        <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={StyleSheet.absoluteFill}>
          <ThemedText textStyle="wordmark" colour="wordmarkColor" style={[styles.text, look.trail, look.under]}>
            {text}
          </ThemedText>
        </View>
      ) : null}
      <ThemedText
        testID="wordmark"
        textStyle="wordmark"
        colour="wordmarkColor"
        accessibilityRole="header"
        style={[styles.text, look.trail, look.top]}
      >
        {text}
      </ThemedText>
    </View>
  );
});

const styles = StyleSheet.create({
  // .wordmark { text-align: center }
  text: { textAlign: 'center' },
});
