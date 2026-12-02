/**
 * What the reader shows before a page can: while the book's text is read or downloaded (a book the app
 * does not carry comes down on its first open), the Loading_Tray with a line saying so; when there is no
 * text to show, a slip that says what happened and offers to try again. Without it the reader was a
 * blank page with nothing to say whether anything was coming (user review, 2 Dec).
 */
import { memo, useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { Button } from '@/components/controls';
import { EmptyNote, LoadingTray } from '@/components/states';
import { useCopy } from '@/copy';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** The tray's height, as a share of the reader's width. */
const TRAY_SHARE = 0.42;

export interface ReaderTextStateProps {
  readonly state: 'loading' | 'unavailable';
  readonly width: number;
  readonly onRetry: () => void;
}

export const ReaderTextState = memo(function ReaderTextState({ state, width, onRetry }: ReaderTextStateProps) {
  const t = useCopy();
  const { size } = useTokens();
  const pad = size.blockMarginTop;
  useEffect(() => {
    if (state === 'loading') AccessibilityInfo.announceForAccessibility(t('reader.loadingTitle'));
  }, [state, t]);
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.centre, { paddingHorizontal: pad }]} testID={`reader-text-${state}`}>
      {state === 'loading' ? (
        <View style={styles.column}>
          <LoadingTray height={Math.round(width * TRAY_SHARE)} />
          <ThemedText textStyle="eventH3" colour="ink" style={[styles.line, { marginTop: pad }]} accessibilityRole="header">
            {t('reader.loadingTitle')}
          </ThemedText>
          <ThemedText textStyle="note" colour="ink2" style={styles.line}>
            {t('reader.loading')}
          </ThemedText>
        </View>
      ) : (
        <View style={styles.column}>
          <EmptyNote icon="book-open" iconInk="bad" alert title={t('reader.unavailableTitle')} text={t('reader.unavailable')}>
            <Button variant="coal" icon="arrow-clockwise" label={t('error.tryAgain')} onPress={onRetry} testID="reader-text-retry" />
          </EmptyNote>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  centre: { alignItems: 'center', justifyContent: 'center' },
  column: { alignSelf: 'stretch' },
  line: { textAlign: 'center' },
});
