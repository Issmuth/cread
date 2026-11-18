/**
 * `Segmented`: `.seg` (app.css:197-203): equal segments in a pressed-in coal channel; the selected one
 * is a cream key. Pressing a segment selects it and only it, also when it was already selected (9.4);
 * a segment scales to 0.96 while pressed (9.12). The 38 pt segments get 3 pt more touch area above
 * and below (9.7). A swatch segment (`.sw`, the Paper choice) shows its colour dot before the label.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View, type BoxShadowValue, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { backgroundStyle } from './background';
import { AnimatedShadowView, outerShadow, ShadowView } from './InsetShadow';
import { useHitSlop } from './useHitSlop';
import { usePressFeedback, usePressScale } from './usePressFeedback';

export interface SegmentOption<T extends string> {
  readonly value: T;
  readonly label: string;
  /** `.sw`: the swatch colour (`--c`), a value of the reading aids' paper table. */
  readonly swatch?: string;
  /** A per-option face, as the Typeface segments set `font-family` on each button. */
  readonly labelStyle?: StyleProp<TextStyle>;
  readonly accessibilityLabel?: string;
}

export interface SegmentedProps<T extends string> {
  readonly options: readonly SegmentOption<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  /** The group's `aria-label` or the text of its `aria-labelledby`. */
  readonly accessibilityLabel: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/**
 * The pressed button's lip: the solid outer shadow it casts below itself (`0 2px 0`). The track moves
 * half of it from its top padding to its bottom one, so the pressed button and its lip sit as far
 * from the track's foot as from its top, and the track keeps its height.
 */
function lipOf(layers: readonly BoxShadowValue[]): number {
  return Math.max(0, ...outerShadow(layers).filter((l) => Number(l.blurRadius ?? 0) === 0).map((l) => Number(l.offsetY ?? 0)));
}

function SegmentedInner<T extends string>({ options, value, onChange, accessibilityLabel, style, testID }: SegmentedProps<T>) {
  const tokens = useTokens();
  const s = tokens.size;
  const lip = lipOf(tokens.shadow.segButtonPressed);
  return (
    <ShadowView
      testID={testID}
      role="group"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.seg,
        {
          gap: s.segGap,
          padding: s.segPadding,
          paddingTop: s.segPadding - lip / 2,
          paddingBottom: s.segPadding + lip / 2,
          borderRadius: s.segBorderRadius,
          backgroundColor: tokens.colour.segBackground,
          boxShadow: tokens.shadow.seg,
        },
        style,
      ]}
    >
      {options.map((option) => (
        <Segment key={option.value} option={option} selected={option.value === value} onSelect={onChange} />
      ))}
    </ShadowView>
  );
}

export const Segmented = memo(SegmentedInner) as typeof SegmentedInner;

interface SegmentProps<T extends string> {
  readonly option: SegmentOption<T>;
  readonly selected: boolean;
  readonly onSelect: (value: T) => void;
}

function SegmentInner<T extends string>({ option, selected, onSelect }: SegmentProps<T>) {
  const tokens = useTokens();
  const s = tokens.size;
  const hitSlop = useHitSlop(undefined, s.segButtonHeight);
  const { progress, onPressIn, onPressOut } = usePressFeedback();
  const scale = usePressScale(progress, s.segButtonActiveScale);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={option.accessibilityLabel ?? option.label}
      accessibilityState={{ selected }}
      hitSlop={hitSlop}
      onPress={() => onSelect(option.value)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.cell}
    >
      <AnimatedShadowView
        style={[
          styles.button,
          { height: s.segButtonHeight, borderRadius: s.segButtonBorderRadius, gap: s.segSwGap },
          selected && [backgroundStyle(tokens.gradient.segButtonPressed), { boxShadow: tokens.shadow.segButtonPressed }],
          scale,
        ]}
      >
        {option.swatch !== undefined ? (
          <View
            style={{
              width: s.segSwBeforeWidth,
              height: s.segSwBeforeHeight,
              borderRadius: s.segSwBeforeWidth / 2,
              backgroundColor: option.swatch,
              boxShadow: tokens.shadow.segSwBefore,
            }}
          />
        ) : null}
        <ThemedText
          textStyle="segButton"
          colour={selected ? 'segButtonPressedColor' : 'segButtonColor'}
          numberOfLines={1}
          style={option.labelStyle}
        >
          {option.label}
        </ThemedText>
      </AnimatedShadowView>
    </Pressable>
  );
}

const Segment = memo(SegmentInner) as typeof SegmentInner;

const styles = StyleSheet.create({
  // display: grid; grid-auto-flow: column; grid-auto-columns: 1fr
  seg: { flexDirection: 'row' },
  cell: { flex: 1, flexBasis: 0 },
  // a button centres its content; .sw: display: flex; align-items: center; justify-content: center
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
