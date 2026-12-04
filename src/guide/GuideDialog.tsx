/**
 * The Guide's dialog: the checkpoint's visual-novel box (`.dialog` under a `.plate`, CheckpointStage)
 * with Folio's name on the plate and its tip in the box, then "Skip tips", where the tour is, and
 * "Next" (or "Got it" on the last tip). The plate stands on the side away from Folio.
 */
import { memo } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { SPOOKY_CARD_FILTER } from '@/components/cards/LibraryCard';
import { Button, TextLink } from '@/components/controls';
import { useCopy } from '@/copy';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';

import { CutFrame } from '../screens/shared/CutFrame';
import { DIALOG_MARGIN } from './guideLayout';

/** `.plate { transform: translateY(-58%) }`, as on the checkpoint. */
const PLATE_RAISE = '-58%';

export interface GuideDialogProps {
  readonly line: string;
  /** 1-based place of this tip, and how many the tour has. */
  readonly at: number;
  readonly of: number;
  readonly top: number;
  readonly plate: 'left' | 'right';
  readonly style?: StyleProp<AnimatedStyle<ViewStyle>>;
  readonly onNext: () => void;
  readonly onSkip: () => void;
  readonly onLayout: (event: LayoutChangeEvent) => void;
}

export const GuideDialog = memo(function GuideDialog({ line, at, of, top, plate, style, onNext, onSkip, onLayout }: GuideDialogProps) {
  const t = useCopy();
  const { name, tokens } = useTheme();
  const s = tokens.size;
  const last = at >= of;
  return (
    <Animated.View
      onLayout={onLayout}
      style={[styles.dialog, { top, left: DIALOG_MARGIN, right: DIALOG_MARGIN }, style]}
      testID="guide-dialog"
    >
      <CutFrame
        shape="dialog"
        frame="dialogBackground"
        face={{ gradient: 'dialogP' }}
        inset={s.dialogPadding}
        filter={name === 'spooky' ? SPOOKY_CARD_FILTER : undefined}
      >
        <View style={{ paddingTop: s.dialogPPaddingTop, paddingBottom: s.dialogPPaddingBottom - 6, paddingHorizontal: s.dialogPPaddingHorizontal }}>
          <ThemedText textStyle="dialogP" colour="dialogPColor" accessibilityLiveRegion="polite" testID="guide-line">
            {line}
          </ThemedText>
          <View style={[styles.foot, { marginTop: s.dialogPPaddingBottom - 4 }]}>
            {last && of === 1 ? (
              <View />
            ) : (
              <TextLink
                label={t('guide.skip')}
                accessibilityLabel={t('guide.skipLabel')}
                accessibilityRole="button"
                align="start"
                colour="dialogPColor"
                onPress={onSkip}
                testID="guide-skip"
              />
            )}
            <View style={styles.right}>
              {of > 1 ? (
                <ThemedText textStyle="rowSmall" colour="dialogPColor" style={styles.count} testID="guide-count">
                  {t('guide.stepOf', { n: at, m: of })}
                </ThemedText>
              ) : null}
              <Button size="small" variant="cream" label={last ? t('guide.done') : t('guide.next')} onPress={onNext} testID="guide-next" />
            </View>
          </View>
        </View>
      </CutFrame>
      <View style={[styles.plate, plate === 'left' ? { left: s.plateLeft } : { right: s.plateLeft }]}>
        <CutFrame shape="plate" frame="plateBackground" face={{ colour: 'plateSpanBackground' }} inset={s.platePadding}>
          <ThemedText
            textStyle="plateSpan"
            colour="plateSpanColor"
            style={{ paddingVertical: s.plateSpanPaddingVertical, paddingHorizontal: s.plateSpanPaddingHorizontal }}
            testID="guide-plate"
          >
            {t('guide.name')}
          </ThemedText>
        </CutFrame>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  dialog: { position: 'absolute' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  right: { flexDirection: 'row', alignItems: 'center' },
  count: { marginRight: 12, opacity: 0.7 },
  plate: { position: 'absolute', top: 0, zIndex: 2, transform: [{ translateY: PLATE_RAISE }] },
});
