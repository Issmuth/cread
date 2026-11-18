/**
 * `.thumb` (app.css): a page in miniature, seven lines with the last three marked, at the start of a
 * `.passage` row (the Write_Screen's "Pages 104 to 108", the Note_Screen's "Dracula, page 78").
 * Hidden from screen readers: the row's text says which pages it is.
 */
import { memo } from 'react';
import { View } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';

/** `<i></i>` × 7 in `.thumb`; the 5th and later are the passage's own lines (`nth-child(n+5)`). */
const THUMB_LINES = [0, 1, 2, 3, 4, 5, 6] as const;
const THUMB_MARKED_FROM = 4;

export const PassageThumb = memo(function PassageThumb() {
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      style={{
        width: s.thumbWidth,
        height: s.thumbHeight,
        borderRadius: s.thumbBorderRadius,
        paddingVertical: s.thumbPaddingVertical,
        paddingHorizontal: s.thumbPaddingHorizontal,
        gap: s.thumbGap,
        backgroundColor: tokens.colour.thumbBackground,
        boxShadow: [...tokens.shadow.thumb],
      }}
    >
      {THUMB_LINES.map((i) => (
        <View
          key={i}
          style={{
            height: s.thumbIHeight,
            borderRadius: s.thumbIBorderRadius,
            backgroundColor: i >= THUMB_MARKED_FROM ? tokens.colour.thumbINthN5Background : tokens.colour.thumbIBackground,
          }}
        />
      ))}
    </View>
  );
});
