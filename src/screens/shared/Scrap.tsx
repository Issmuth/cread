/**
 * `.scrap` (app.css:896, spooky.css): a torn paper scrap with a line in the book face, tilted 0.8°
 * (the Quests_Screen's hunt clue, the Note_Screen's quoted line). After dark it takes the cards'
 * sepia filter (`.spooky .scrap`).
 */
import { memo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { SPOOKY_CARD_FILTER } from '@/components/cards/LibraryCard';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';

export interface ScrapProps {
  readonly text: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Scrap = memo(function Scrap({ text, style, testID }: ScrapProps) {
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  return (
    <View
      testID={testID}
      style={[
        {
          marginTop: s.scrapMarginTop,
          marginBottom: s.scrapMarginBottom,
          paddingVertical: s.scrapPaddingVertical,
          paddingHorizontal: s.scrapPaddingHorizontal,
          borderRadius: s.scrapBorderRadius,
          backgroundColor: tokens.colour.scrapBackground,
          boxShadow: [...tokens.shadow.scrap],
          transform: [{ rotate: `${s.scrapRotate}deg` }],
          filter: theme === 'spooky' ? [...SPOOKY_CARD_FILTER] : undefined,
        },
        style,
      ]}
    >
      <ThemedText textStyle="scrap" colour="scrapColor">
        {text}
      </ThemedText>
    </View>
  );
});
