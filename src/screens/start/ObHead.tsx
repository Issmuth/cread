/**
 * The top of an onboarding screen (index.html:57-59, 76-78, 96-97, 124-126, ...): `.ob-top` with the
 * Back control in its first 44 pt column (app.css:803), then the `.ob h2` heading and the `.lead`.
 * The setup steps (screens 04 to 09) pass `step`: `.ob-top` then also holds the step bar filled to
 * the step and the step count "{step}/6" (`StepBar`), which Edit_Mode hides while keeping their space
 * (26.5). `backTarget` replaces the Flow_Map Back target, as Edit_Mode's Settings_Screen does (26.3).
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton, StepBar } from '@/components/controls';
import { useCopy } from '@/copy';
import type { ScreenId } from '@/navigation';
import { useBack } from '@/navigation';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** The six setup steps, Card_Screen to First_Book_Screen. */
export const SETUP_STEPS = 6;

export interface ObHeadProps {
  /** The screen the Back control leaves (16.8, 16.9). */
  readonly screen: ScreenId;
  readonly title: string;
  readonly lead?: string;
  /** The setup step, 1 to 6, drawn in the step bar. */
  readonly step?: number;
  /** Edit_Mode: the step bar and count are hidden, their space kept (26.5). */
  readonly editing?: boolean;
  /** The Back target when the Navigation_History has no previous screen. */
  readonly backTarget?: ScreenId;
}

export const ObHead = memo(function ObHead({ screen, title, lead, step, editing = false, backTarget }: ObHeadProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const t = useCopy();
  const back = useBack(screen, backTarget);
  const backButton = (
    <IconButton testID="back" variant="pb" icon="caret-left" accessibilityLabel={t('common.back')} onPress={back} />
  );
  return (
    <>
      {step === undefined ? (
        <View
          style={[
            styles.top,
            {
              gap: s.obTopGap,
              minHeight: s.obTopMinHeight,
              marginTop: s.obTopMarginTop,
              marginBottom: s.obTopMarginBottom,
              marginHorizontal: s.obTopMarginHorizontal,
            },
          ]}
        >
          <View style={{ width: s.obTopMinHeight }}>{backButton}</View>
        </View>
      ) : (
        <StepBar
          testID="step-bar"
          step={step}
          total={SETUP_STEPS}
          accessibilityLabel={t('setup.stepLabel', { i: step })}
          back={backButton}
          editing={editing}
        />
      )}
      <ThemedText textStyle="obH2" accessibilityRole="header">
        {title}
      </ThemedText>
      {lead !== undefined ? (
        <ThemedText textStyle="lead" colour="leadColor" style={{ marginTop: s.leadMarginTop }}>
          {lead}
        </ThemedText>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  // .ob-top { display: grid; grid-template-columns: 44px 1fr 44px; align-items: center }
  top: { flexDirection: 'row', alignItems: 'center' },
});
