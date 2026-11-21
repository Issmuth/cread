/**
 * `FieldInput`: the text box of `.field input`, `.field textarea` and `.field-in` (app.css:817-821):
 * 52 pt high, 16 pt corners, 16 pt side padding, the paper press fill and inset shadow, text in the
 * field's text style, scaled with the system text size up to the token maximum (73.2). A textarea
 * (`multiline`) grows with its text, 13 pt × 16 pt padding, in the book face.
 *
 * The box (fill, corners, shadow) is a `ShadowView` around the text input rather than the input's own
 * style: on Android an input given a keyboard type (the email fields) drops its `boxShadow`, so it lost
 * the debossed look the other fields have, and the `ShadowView` also keeps the inset shadow in a layer
 * the GPU reuses (71.6).
 */
import { memo, useMemo, type Ref } from 'react';
import {
    StyleSheet,
    TextInput,
    type StyleProp,
    type TextInputInstance,
    type TextInputProps,
    type TextStyle,
    type ViewStyle,
} from 'react-native';

import { nativeTextStyle } from '@/theme/textStyle';
import { useTokens } from '@/theme/ThemeProvider';
import type { TextStyleKey } from '@/theme/tokens';
import { useFailedFaces } from '@/theme/useFontsReady';

import { ShadowView } from './InsetShadow';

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
    const box: ViewStyle = multiline
      ? {
          borderRadius: s.fieldTextareaBorderRadius,
          backgroundColor: c.fieldTextareaBackground,
          boxShadow: tokens.shadow.fieldTextarea,
        }
      : {
          height: bare ? s.fieldInHeight : s.fieldInputHeight,
          marginTop: bare ? s.fieldInMarginTop : 0,
          borderRadius: bare ? s.fieldInBorderRadius : s.fieldInputBorderRadius,
          backgroundColor: bare ? c.fieldInBackground : c.fieldInputBackground,
          boxShadow: bare ? tokens.shadow.fieldIn : tokens.shadow.fieldInput,
        };
    const inner: TextStyle = multiline
      ? {
          paddingVertical: s.fieldTextareaPaddingVertical,
          paddingHorizontal: s.fieldTextareaPaddingHorizontal,
          color: c.fieldTextareaColor,
          textAlignVertical: 'top',
        }
      : {
          flex: 1,
          paddingHorizontal: bare ? s.fieldInPaddingHorizontal : s.fieldInputPaddingHorizontal,
          paddingVertical: 0,
          color: bare ? c.fieldInColor : c.fieldInputColor,
        };
    return (
      <ShadowView style={[styles.box, box]}>
        <TextInput
          ref={ref}
          // `--ink-2`, the search field's placeholder (app.css:381), so a sample value reads as one
          placeholderTextColor={c.searchInputPlaceholderColor}
          {...rest}
          multiline={multiline}
          maxFontSizeMultiplier={tokens.maxFontScale}
          style={[styles.input, text, inner, style]}
        />
      </ShadowView>
    );
});

const styles = StyleSheet.create({
  // display: block; width: 100%; border: 0
  box: { alignSelf: 'stretch' },
  input: { borderWidth: 0, backgroundColor: 'transparent' },
});
