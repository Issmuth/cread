/**
 * `#nameSay`, the hint under the Reader name field (index.html:103, app.js:260-263, Requirement 22.3
 * to 22.5, 22.14): "At least 3 letters." or "Another reader has this name." in the `bad` style with
 * the x icon, "This name is free." in the `ok` style with the check, announced as it changes. While
 * the Name_Check of a new name is on its way the line keeps its place without showing a verdict, and
 * a failed check shows "This did not load." with the "Try again" link.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { FieldHint, TextLink } from '@/components/controls';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import type { NameStatus } from '@/engines/onboardingSetup';

export interface NameHintProps {
  readonly status: NameStatus;
  readonly onRetry: () => void;
}

export const NameHint = memo(function NameHint({ status, onRetry }: NameHintProps) {
  const t = useCopy();
  switch (status) {
    case 'failed':
      return (
        <View testID="name-failed" style={styles.stretch}>
          <FieldHint text={t('error.loadFailed')} tone="bad" icon="x" live />
          <TextLink testID="name-retry" label={t('error.tryAgain')} align="start" onPress={onRetry} />
        </View>
      );
    case 'checking':
      return (
        <View {...HIDDEN_FROM_SCREEN_READERS} style={styles.waiting}>
          <FieldHint text={t('card.nameFree')} tone="ok" icon="check" />
        </View>
      );
    case 'free':
      return <FieldHint testID="name-say" text={t('card.nameFree')} tone="ok" icon="check" live />;
    case 'short':
      return <FieldHint testID="name-say" text={t('card.nameShort')} tone="bad" icon="x" live />;
    case 'taken':
      return <FieldHint testID="name-say" text={t('card.nameTaken')} tone="bad" icon="x" live />;
  }
});

const styles = StyleSheet.create({
  stretch: { alignSelf: 'stretch' },
  // The line keeps its height while the check is pending.
  waiting: { opacity: 0 },
});
