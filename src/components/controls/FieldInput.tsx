/**
 * `FieldInput`: the text box of `.field input`, `.field textarea` and `.field-in` (app.css:817-821):
 * 52 pt high, 16 pt corners, 16 pt side padding, the paper press fill and inset shadow, text in the
 * field's text style, scaled with the system text size up to the token maximum (73.2). A textarea
 * (`multiline`) grows with its text, 13 pt × 16 pt padding, in the book face.
 */
import { memo, useMemo, type Ref } from 'react';
import {
    StyleSheet,
    TextInput,
    type StyleProp,
    type TextInputInstance,
    type TextInputProps,
    type TextStyle,
} from 'react-native';

import { nativeTextStyle } from '@/theme/textStyle';
import { useTokens } from '@/theme/ThemeProvider';
import type { TextStyleKey } from '@/theme/tokens';
import { useFailedFaces } from '@/theme/useFontsReady';

export interface FieldInputProps extends Omit<TextInputProps, 'style' | 'maxFontSizeMultiplier'> {
  /** `field-in`: the bare box below a `.flabel`, 8 pt below it. */
  readonly bare?: boolean;
  readonly style?: StyleProp<TextStyle>;
  readonly ref?: Ref<TextInputInstance>;
}

export function useNativeText(key: TextStyleKey) {
  const tokens = useTokens();
  const failed = useFailedFaces();
  return useMemo(() => nativeTextStyle(tokens.text[key], failed), [tokens, key, failed]);
}

export const FieldInput = memo(function FieldInput({ bare = false, multiline, style, ref, ...rest }: FieldInputProps) {
    const tokens = useTokens();
    const s = tokens.size;
    const c = tokens.colour;
    const text = useNativeText(multiline === true ? 'fieldTextarea' : bare ? 'fieldIn' : 'fieldInput');
    const box: TextStyle = multiline
      ? {
          borderRadius: s.fieldTextareaBorderRadius,
          paddingVertical: s.fieldTextareaPaddingVertical,
          paddingHorizontal: s.fieldTextareaPaddingHorizontal,
          color: c.fieldTextareaColor,
          backgroundColor: c.fieldTextareaBackground,
          boxShadow: tokens.shadow.fieldTextarea,
          textAlignVertical: 'top',
        }
      : {
          height: bare ? s.fieldInHeight : s.fieldInputHeight,
          marginTop: bare ? s.fieldInMarginTop : 0,
          borderRadius: bare ? s.fieldInBorderRadius : s.fieldInputBorderRadius,
          paddingHorizontal: bare ? s.fieldInPaddingHorizontal : s.fieldInputPaddingHorizontal,
          paddingVertical: 0,
          color: bare ? c.fieldInColor : c.fieldInputColor,
          backgroundColor: bare ? c.fieldInBackground : c.fieldInputBackground,
          boxShadow: bare ? tokens.shadow.fieldIn : tokens.shadow.fieldInput,
        };
    return (
      <TextInput
        ref={ref}
        {...rest}
        multiline={multiline}
        maxFontSizeMultiplier={tokens.maxFontScale}
        style={[styles.input, text, box, style]}
      />
    );
});

const styles = StyleSheet.create({
  // display: block; width: 100%; border: 0
  input: { alignSelf: 'stretch', borderWidth: 0 },
});
