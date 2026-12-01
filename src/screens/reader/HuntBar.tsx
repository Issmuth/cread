/**
 * The hunt bar over the page in Hunt_Mode (29.5, 29.11; `.hunt-bar`, app.css:609-615): a `.well`
 * 12 pt in from the sides and 50 pt from the top with the eyebrow "This week's hunt · {chapter}", the
 * clue with "Tap the sentence.", the message line (gold, taking no space while empty, announced
 * politely) and, in the second column, the small "Back to quests" button over "Search", which opens
 * the Book_Search for a reader who remembers the line's words (user review, 30 Nov).
 *
 * The bar reports its height (`onHeight`) so the page's text starts below it (device review, 30 Nov:
 * it covered the top of the page). The message line keeps its one line while empty, so a miss or a
 * find does not grow the bar and reflow the page under the reader's finger.
 */
import { memo } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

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
  /** The line's chapter in words, or '' when the book has none. */
  readonly place: string;
  readonly message: string;
  readonly onBack: () => void;
  readonly onSearch: () => void;
  /** After a find, whether the next line can be hunted here; "Next line" then takes Search's place. */
  readonly next?: 'here' | 'later' | 'none' | null;
  readonly onNext?: () => void;
  /** The bar's laid-out height, in pt. */
  readonly onHeight?: (height: number) => void;
}

export const HuntBar = memo(function HuntBar({ clue, place, message, onBack, onSearch, next = null, onNext, onHeight }: HuntBarProps) {
  const t = useCopy();
  const { size, colour, shadow, text } = useTokens();
  return (
    <ShadowView
      onLayout={onHeight === undefined ? undefined : (e: LayoutChangeEvent) => onHeight(e.nativeEvent.layout.height)}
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
      <Eyebrow text={place === '' ? t('reader.hunt.eyebrow') : t('reader.hunt.eyebrowIn', { place })} />
      <View style={[styles.body, { columnGap: size.huntBarColumnGap }]}>
        <View style={styles.text}>
          <ThemedText textStyle="huntBarPNotEyebrow" colour="wellColor">
            {t('reader.hunt.prompt', { clue })}
          </ThemedText>
          <View accessibilityLiveRegion="polite" style={{ minHeight: text.huntBarPNotEyebrow.lineHeight }}>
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
        <View style={[styles.acts, { rowGap: size.huntBarColumnGap }]}>
          <Button size="small" variant="cream" label={t('reader.hunt.back')} onPress={onBack} />
          {next === 'here' && onNext !== undefined ? (
            <Button size="small" variant="coal" label={t('reader.hunt.next')} onPress={onNext} testID="hunt-next" />
          ) : next === null ? (
            <Button
              size="small"
              variant="coal"
              label={t('reader.hunt.search')}
              accessibilityLabel={t('reader.hunt.searchLabel')}
              onPress={onSearch}
              testID="hunt-search"
            />
          ) : null}
        </View>
      </View>
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // .hunt-bar { position: absolute; z-index: 4; display: grid; grid-template-columns: 1fr auto }
  bar: { position: 'absolute', zIndex: 4 },
  body: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
  acts: { alignItems: 'stretch' },
});
