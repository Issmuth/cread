/**
 * `Eyebrow`: `.eyebrow` (app.css:55), the small capitals line over a block, in `cream-2` (the colour
 * of its place where a rule sets one, e.g. `.msg.meet .eyebrow` in `ink-2`).
 */
import { memo } from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import type { ColourKey } from '@/theme/tokens';

export interface EyebrowProps {
  readonly text: string;
  readonly colour?: ColourKey;
  readonly style?: StyleProp<TextStyle>;
  readonly testID?: string;
}

export const Eyebrow = memo(function Eyebrow({ text, colour = 'eyebrowColor', style, testID }: EyebrowProps) {
  return (
    <ThemedText testID={testID} textStyle="eyebrow" colour={colour} style={style}>
      {text}
    </ThemedText>
  );
});
