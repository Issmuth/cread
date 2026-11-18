/**
 * `SearchField`: `.search` (app.css:379-381, 696) with its sheet look `.opts-sheet .search`
 * (665-667): a 50 pt pressed-in pill with the magnifying glass, the text box and an optional trailing
 * control (the clear `.icon-btn`). The accessibility label is the input's `aria-label`.
 */
import { memo, type ReactNode, type Ref } from 'react';
import {
    StyleSheet,
    TextInput,
    type StyleProp,
    type TextInputInstance,
    type TextInputProps,
    type ViewStyle,
} from 'react-native';

import { Icon } from '@/components/vector';
import { useTokens } from '@/theme/ThemeProvider';

import { useNativeText } from './FieldInput';
import { ShadowView } from './InsetShadow';

export interface SearchFieldProps
  extends Omit<TextInputProps, 'style' | 'placeholderTextColor' | 'maxFontSizeMultiplier' | 'accessibilityLabel'> {
  readonly accessibilityLabel: string;
  /** `.opts-sheet .search`, in a coal sheet. */
  readonly inSheet?: boolean;
  readonly trailing?: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly ref?: Ref<TextInputInstance>;
}

export const SearchField = memo(function SearchField({ inSheet = false, trailing, style, ref, ...input }: SearchFieldProps) {
    const tokens = useTokens();
    const s = tokens.size;
    const c = tokens.colour;
    const text = useNativeText('searchInput');
    return (
      <ShadowView
        style={[
          styles.search,
          {
            gap: s.searchGap,
            height: s.searchHeight,
            paddingHorizontal: s.searchPaddingHorizontal,
            marginBottom: inSheet ? s.optsSheetSearchMarginBottom : s.searchMarginBottom,
            borderRadius: s.searchBorderRadius,
            backgroundColor: inSheet ? c.optsSheetSearchBackground : c.searchBackground,
            boxShadow: inSheet ? tokens.shadow.optsSheetSearch : tokens.shadow.search,
          },
          style,
        ]}
      >
        <Icon
          name="magnifying-glass"
          size={tokens.text.search.fontSize}
          colour={inSheet ? 'optsSheetSearchColor' : 'searchColor'}
        />
        <TextInput
          ref={ref}
          returnKeyType="search"
          {...input}
          maxFontSizeMultiplier={tokens.maxFontScale}
          placeholderTextColor={inSheet ? c.optsSheetSearchInputPlaceholderColor : c.searchInputPlaceholderColor}
          style={[styles.input, text, { color: inSheet ? c.optsSheetSearchInputColor : c.searchInputColor }]}
        />
        {trailing}
      </ShadowView>
    );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center
  search: { flexDirection: 'row', alignItems: 'center' },
  // flex: 1; min-width: 0; border: 0; background: none
  input: { flex: 1, minWidth: 0, borderWidth: 0, padding: 0, alignSelf: 'stretch' },
});
