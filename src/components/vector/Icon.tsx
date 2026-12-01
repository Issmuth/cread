/**
 * `Icon`: one symbol of the Icon_Set (7.1, 7.2, 7.4, 7.5, 7.7).
 *
 * `.i { width: 1em; height: 1em; fill: currentColor; flex: none }`: a square the size of the icon
 * context's font size, filled with the context's colour (see IconSizeContext). `size` and `colour`
 * props override the context for a one-off `.x .i` rule. The 256 x 256 viewBox and Phosphor fill
 * paths are drawn unchanged. The icon is always hidden from screen readers.
 */
import { memo } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';

import { ICONS, type IconName } from './generated/icons';
import { HIDDEN_FROM_SCREEN_READERS } from './hidden';
import { DEFAULT_ICON_COLOUR, DEFAULT_ICON_SIZE, useIconStyle } from './IconSizeContext';

export type { IconName };

export interface IconProps {
  readonly name: IconName;
  /** Overrides the context size, in pt. */
  readonly size?: number;
  /** Overrides the context colour. */
  readonly colour?: ColourKey;
  /** A colour that is not a token (a seal's wax ink); wins over `colour`. */
  readonly fill?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Icon = memo(function Icon({ name, size, colour, fill: raw, style, testID }: IconProps) {
  const context = useIconStyle();
  const tokens = useTokens();
  const side = size ?? context.size ?? DEFAULT_ICON_SIZE;
  const fill = raw ?? tokens.colour[colour ?? context.colour ?? DEFAULT_ICON_COLOUR];
  const { viewBox, paths } = ICONS[name];
  return (
    <Svg
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={testID}
      width={side}
      height={side}
      viewBox={viewBox}
      fill={fill}
      pointerEvents="none"
      style={[styles.icon, style]}
    >
      {paths.map((d, i) => (
        <Path key={i} d={d} />
      ))}
    </Svg>
  );
});

const styles = StyleSheet.create({
  // .i { flex: none }
  icon: { flexGrow: 0, flexShrink: 0 },
});
