/**
 * `IconButton`: `.icon-btn` and its placements (9.1): `pb` on paper (`.icon-btn.pb`), `step` in a
 * Stepper (`.step .icon-btn`), `field` in a password field (`.pw .icon-btn`) and `search` in a search
 * field (`.search .icon-btn`). 44 × 44 pt, or 50 × 50 pt with "Larger buttons" (73.1); scaled to
 * 0.92 while pressed (9.12). The label is the Prototype's `aria-label` (72.1).
 */
import { memo } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/vector';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';

import { AnimatedShadowView } from './InsetShadow';
import { useControlSizes } from './useControlSizes';
import { useHitSlop } from './useHitSlop';
import { usePressFeedback, usePressScale } from './usePressFeedback';

export type IconButtonVariant = 'default' | 'pb' | 'step' | 'field' | 'search';

const COLOUR: Readonly<Record<IconButtonVariant, ColourKey>> = {
  default: 'iconBtnColor',
  pb: 'iconBtnPbColor',
  step: 'stepIconBtnColor',
  field: 'pwIconBtnColor',
  search: 'searchIconBtnColor',
};

export interface IconButtonProps {
  readonly icon: IconName;
  readonly accessibilityLabel: string;
  readonly onPress?: () => void;
  readonly variant?: IconButtonVariant;
  /** Overrides the variant's icon colour where a screen rule sets it (e.g. `.cp-head .icon-btn`). */
  readonly colour?: ColourKey;
  /** Overrides the icon size where a screen rule sets it (e.g. `.rm-top .icon-btn` 24). */
  readonly iconSize?: number;
  readonly disabled?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const IconButton = memo(function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'default',
  colour,
  iconSize,
  disabled = false,
  style,
  testID,
}: IconButtonProps) {
  const tokens = useTokens();
  const { iconBtn } = useControlSizes();
  const hitSlop = useHitSlop(iconBtn, iconBtn);
  const { progress, onPressIn, onPressOut } = usePressFeedback(!disabled);
  const scale = usePressScale(progress, tokens.size.iconBtnActiveScale);
  const step = variant === 'step';
  const side = iconSize ?? (variant === 'pb' ? tokens.text.iconBtnPb.fontSize : tokens.text.iconBtn.fontSize);

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[variant === 'search' && { marginRight: tokens.size.searchIconBtnMarginRight }, style]}
    >
      <AnimatedShadowView
        style={[
          styles.box,
          { width: iconBtn, height: iconBtn, borderRadius: tokens.size.iconBtnBorderRadius },
          step && {
            backgroundColor: tokens.colour.stepIconBtnBackground,
            boxShadow: tokens.shadow.stepIconBtn,
          },
          scale,
        ]}
      >
        <Icon name={icon} size={side} colour={colour ?? COLOUR[variant]} />
      </AnimatedShadowView>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // display: grid; place-items: center
  box: { alignItems: 'center', justifyContent: 'center' },
});
