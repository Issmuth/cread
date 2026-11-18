/**
 * `Options` / `Option`: `.opts` and `.opt` (app.css:844-854, 1057-1058, 1071-1073). Pressing an option
 * selects it and only it, also when it was already selected (9.4); an option scales to 0.985 while
 * pressed (9.12). Options with hint lines (`data-say`) carry `say`; the screen shows the selected
 * option's line in its output area (`sayOf`, 9.6) and announces it (72.5).
 */
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { AnimatedShadowView } from './InsetShadow';
import { usePressFeedback, usePressScale } from './usePressFeedback';

export interface OptionItem<T extends string> {
  readonly value: T;
  /** `b` */
  readonly title: string;
  /** `small` */
  readonly detail?: string;
  /** `em`, the right-hand tag ("Steady", "21:00", "20 min"). */
  readonly tag?: string;
  /** `data-say`: the hint line shown in the group's output area while this option is selected. */
  readonly say?: string;
  /** Drawn before the text, e.g. the first-book cover. */
  readonly leading?: ReactNode;
  /** Drawn under the title in place of `detail`, e.g. the comfort preview text (`.pvt`). */
  readonly body?: ReactNode;
  readonly accessibilityLabel?: string;
}

/** The hint line of the selected option (9.6). */
export function sayOf<T extends string>(options: readonly OptionItem<T>[], value: T): string | undefined {
  return options.find((option) => option.value === value)?.say;
}

export interface OptionsProps<T extends string> {
  readonly options: readonly OptionItem<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

function OptionsInner<T extends string>({ options, value, onChange, style, testID }: OptionsProps<T>) {
  const tokens = useTokens();
  return (
    <View testID={testID} style={[{ gap: tokens.size.optsGap, marginTop: tokens.size.optsMarginTop }, style]}>
      {options.map((item) => (
        <Option key={item.value} item={item} selected={item.value === value} onSelect={onChange} />
      ))}
    </View>
  );
}

export const Options = memo(OptionsInner) as typeof OptionsInner;

export interface OptionProps<T extends string> {
  readonly item: OptionItem<T>;
  readonly selected: boolean;
  readonly onSelect: (value: T) => void;
}

function OptionInner<T extends string>({ item, selected, onSelect }: OptionProps<T>) {
  const tokens = useTokens();
  const s = tokens.size;
  const { progress, onPressIn, onPressOut } = usePressFeedback();
  const scale = usePressScale(progress, s.optActiveScale);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={() => onSelect(item.value)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <AnimatedShadowView
        style={[
          styles.opt,
          {
            gap: s.optGap,
            minHeight: s.optMinHeight,
            paddingVertical: s.optPaddingVertical,
            paddingHorizontal: s.optPaddingHorizontal,
            borderRadius: s.optBorderRadius,
            backgroundColor: selected ? tokens.colour.optPressedBackground : tokens.colour.optBackground,
            boxShadow: selected ? tokens.shadow.optPressed : tokens.shadow.opt,
          },
          scale,
        ]}
      >
        {item.leading}
        <View style={[styles.tx, { gap: s.optTxGap, minWidth: s.optTxMinWidth }]}>
          <ThemedText textStyle="optB" colour={selected ? 'optPressedColor' : 'ink'}>
            {item.title}
          </ThemedText>
          {item.body ??
            (item.detail !== undefined ? (
              <ThemedText textStyle="optSmall" colour={selected ? 'optPressedSmallColor' : 'optSmallColor'}>
                {item.detail}
              </ThemedText>
            ) : null)}
        </View>
        {item.tag !== undefined ? (
          <ThemedText textStyle="optEm" colour={selected ? 'optPressedEmColor' : 'optEmColor'} numberOfLines={1}>
            {item.tag}
          </ThemedText>
        ) : null}
      </AnimatedShadowView>
    </Pressable>
  );
}

export const Option = memo(OptionInner) as typeof OptionInner;

const styles = StyleSheet.create({
  // display: flex; align-items: center; text-align: left
  opt: { flexDirection: 'row', alignItems: 'center' },
  // .tx { flex: 1; display: grid }
  tx: { flex: 1 },
});
