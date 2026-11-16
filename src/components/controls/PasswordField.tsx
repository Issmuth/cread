/**
 * `PasswordField`: `.field` holding `.pw` (app.css:822-824): the text box with a 44 pt icon button
 * 4 pt in from its top right. Pressing the button shows the password as plain text with the eye-slash
 * icon and the hide label, and pressing it again hides it with the eye icon and the show label; the
 * entered text is unchanged either way (9.5, 9.10). The labels come from the Copy_Table.
 */
import { memo, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTokens } from '@/theme/ThemeProvider';

import { Field, type FieldProps } from './Field';
import { FieldInput } from './FieldInput';
import { IconButton } from './IconButton';

export interface PasswordFieldProps extends Omit<FieldProps, 'children' | 'secureTextEntry' | 'multiline'> {
  /** "Show password" */
  readonly showLabel: string;
  /** "Hide password" */
  readonly hideLabel: string;
  readonly toggleTestID?: string;
}

export const PasswordField = memo(function PasswordField({
  showLabel,
  hideLabel,
  toggleTestID,
  label,
  hint,
  hintTone,
  hintIcon,
  hintLive,
  containerStyle,
  ...input
}: PasswordFieldProps) {
  const tokens = useTokens();
  const [shown, setShown] = useState(false);
  const flip = useCallback(() => setShown((s) => !s), []);
  return (
    <Field
      label={label}
      hint={hint}
      hintTone={hintTone}
      hintIcon={hintIcon}
      hintLive={hintLive}
      containerStyle={containerStyle}
    >
      <View style={styles.pw}>
        <FieldInput accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} {...input} secureTextEntry={!shown} />
        <IconButton
          testID={toggleTestID}
          variant="field"
          icon={shown ? 'eye-slash' : 'eye'}
          accessibilityLabel={shown ? hideLabel : showLabel}
          onPress={flip}
          style={[styles.toggle, { top: tokens.size.pwIconBtnTop, right: tokens.size.pwIconBtnRight }]}
        />
      </View>
    </Field>
  );
});

const styles = StyleSheet.create({
  // .pw { position: relative; display: block }
  pw: { position: 'relative', alignSelf: 'stretch' },
  toggle: { position: 'absolute' },
});
