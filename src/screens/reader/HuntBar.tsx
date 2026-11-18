/**
 * The hunt bar over the page in Hunt_Mode (29.5, 29.11; `.hunt-bar`, app.css:609-615): a `.well`
 * 12 pt in from the sides and 50 pt from the top with the eyebrow "This week's hunt", the clue with
 * "Tap the sentence.", the message line (gold, taking no space while empty, announced politely) and
 * the small "Back to quests" button in the second column.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Eyebrow } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { useCopy } from '@/copy';
import { resolveFont } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** `.hunt-bar .hunt-say { font-weight: 700 }`. */
const SAY_WEIGHT = 700;

export interface HuntBarProps {
  readonly clue: string;
  readonly message: string;
  readonly onBack: () => void;
}

export const HuntBar = memo(function HuntBar({ clue, message, onBack }: HuntBarProps) {
  const t = useCopy();
  const { size, colour, shadow, text } = useTokens();
  return (
    <ShadowView
      style={[
        styles.bar,
        {
          top: size.huntBarTop,
          left: size.huntBarLeft,
          right: size.huntBarRight,
          paddingVertical: size.huntBarPaddingVertical,
          paddingHorizontal: size.huntBarPaddingHorizontal,
          borderRadius: size.huntBarBorderRadius,
          borderWidth: size.huntBarBorderWidth,
          borderColor: colour.wellBorderColor,
          backgroundColor: colour.wellBackground,
          boxShadow: shadow.well,
        },
      ]}
    >
      <Eyebrow text={t('reader.hunt.eyebrow')} />
      <View style={[styles.body, { columnGap: size.huntBarColumnGap }]}>
        <View style={styles.text}>
          <ThemedText textStyle="huntBarPNotEyebrow" colour="wellColor">
            {t('reader.hunt.prompt', { clue })}
          </ThemedText>
          <View accessibilityLiveRegion="polite">
            {message !== '' ? (
              <ThemedText
                textStyle="huntBarPNotEyebrow"
                colour="huntBarHuntSayColor"
                style={{ fontFamily: resolveFont(text.huntBarPNotEyebrow.family, SAY_WEIGHT) }}
              >
                {message}
              </ThemedText>
            ) : null}
          </View>
        </View>
        <Button size="small" variant="cream" label={t('reader.hunt.back')} onPress={onBack} />
      </View>
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // .hunt-bar { position: absolute; z-index: 4; display: grid; grid-template-columns: 1fr auto }
  bar: { position: 'absolute', zIndex: 4 },
  body: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
});
