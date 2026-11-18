/**
 * `#faceHint`, the `.hint` under the Face picker (app.js:273-275, Requirement 22.9): the wording for
 * the current face choice. While the Photo_Face is chosen it ends with "take it off", drawn as the
 * bold, underlined `.hint button` in `ink` (app.css:836) and reported to screen readers as a button.
 */
import { memo } from 'react';
import { StyleSheet } from 'react-native';

import { useCopy } from '@/copy';
import type { FaceChoice } from '@/domain';
import { Hint } from '@/screens/setup/Hint';
import { ThemedText } from '@/theme/ThemedText';

export interface FaceHintProps {
  readonly choice: FaceChoice;
  readonly photo: string | null;
  readonly onTakeOff: () => void;
}

export const FaceHint = memo(function FaceHint({ choice, photo, onTakeOff }: FaceHintProps) {
  const t = useCopy();
  if (photo === null) return <Hint testID="face-hint">{t('card.faceHintPick')}</Hint>;
  if (choice.kind === 'colour') return <Hint testID="face-hint">{t('card.faceHintKept')}</Hint>;
  return (
    <Hint testID="face-hint">
      {t('card.faceHintOn')}
      <ThemedText
        testID="face-take-off"
        textStyle="hintButton"
        colour="hintButtonColor"
        accessibilityRole="button"
        onPress={onTakeOff}
        suppressHighlighting
        style={styles.link}
      >
        {t('card.faceHintTakeOff')}
      </ThemedText>
      {t('card.faceHintOnEnd')}
    </Hint>
  );
});

const styles = StyleSheet.create({
  // text-decoration: underline
  link: { textDecorationLine: 'underline' },
});
