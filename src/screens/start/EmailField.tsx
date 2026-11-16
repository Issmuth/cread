/**
 * The Email field of the Sign_Up_Screen and Log_In_Screen (`.field`, index.html:60, 79): at most 254
 * characters, the Prototype's sample address as its placeholder (21.1, 21.6). While it holds text that
 * is not a Valid_Email_Address it shows the `bad` hint with the x icon, announced when it appears
 * (21.13). `error` (the Sign_Up_Screen's "already has an account" line, 21.14) takes the hint's place.
 */
import { memo, useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

import { Field } from '@/components/controls';
import { useCopy } from '@/copy';
import { emailHintShown, MAX_EMAIL_LENGTH } from '@/engines/authForm';

export interface EmailFieldProps {
  readonly value: string;
  readonly onChangeText: (text: string) => void;
  /** A failure line shown under the field in place of the hint. */
  readonly error?: string;
  readonly testID?: string;
}

export const EmailField = memo(function EmailField({ value, onChangeText, error, testID }: EmailFieldProps) {
  const t = useCopy();
  const invalid = emailHintShown(value);
  const invalidText = t('start.emailInvalid');

  useEffect(() => {
    if (invalid) AccessibilityInfo.announceForAccessibility(invalidText);
  }, [invalid, invalidText]);

  const hint = error ?? (invalid ? invalidText : undefined);
  return (
    <Field
      testID={testID}
      label={t('start.email')}
      value={value}
      onChangeText={onChangeText}
      placeholder={t('start.emailPlaceholder')}
      maxLength={MAX_EMAIL_LENGTH}
      keyboardType="email-address"
      inputMode="email"
      autoComplete="email"
      textContentType="emailAddress"
      autoCapitalize="none"
      autoCorrect={false}
      hint={hint}
      hintTone={hint !== undefined ? 'bad' : undefined}
      hintIcon={hint !== undefined ? 'x' : undefined}
    />
  );
});
