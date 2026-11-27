/**
 * What a reader sees where a link leads nowhere (UI review: unknown links, screens opened without
 * their subject): a heading in the theme's words ("Nothing here" by day, "Crumbled to dust" after
 * dark), one line naming what is missing, and "Back to Today", which opens Today with the
 * Navigation_History cleared. `NotFoundScreen` is the whole screen for an unknown path; screens that
 * miss their subject (no book, no reader, no swap) draw `NotFound` in their own frame.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import { useOpenWithClearedHistory } from '@/navigation';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** About the gap a heading keeps under the top of an onboarding-style screen. */
const TOP = 48;
const LINE_GAP = 10;
const BUTTON_GAP = 28;

export interface NotFoundProps {
  /** What is missing, in a sentence; the general line when absent. */
  readonly line?: string;
}

export const NotFound = memo(function NotFound({ line }: NotFoundProps) {
  const t = useCopy();
  const s = useTokens().size;
  const openCleared = useOpenWithClearedHistory();
  return (
    <View style={[styles.box, { marginTop: TOP }]} testID="not-found">
      <ThemedText textStyle="obH2" accessibilityRole="header" style={styles.center}>
        {t('notFound.title')}
      </ThemedText>
      <ThemedText textStyle="lead2" colour="lead2Color" style={[styles.center, { marginTop: LINE_GAP, marginBottom: s.lead2MarginBottom }]}>
        {line ?? t('notFound.line')}
      </ThemedText>
      <Button
        variant="coal"
        label={t('notFound.back')}
        onPress={() => openCleared('today')}
        style={{ marginTop: BUTTON_GAP }}
        testID="not-found-back"
      />
    </View>
  );
});

export function NotFoundScreen({ line }: NotFoundProps = {}) {
  return (
    <CreadScreen testID="screen-not-found" layout="onboarding">
      <NotFound line={line} />
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch' },
  center: { textAlign: 'center' },
});
