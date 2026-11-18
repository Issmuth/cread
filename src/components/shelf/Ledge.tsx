/**
 * `Ledge`: the stained-wood board under a Niche or the welcome alcove (`.ledge`, `.niche+.ledge`,
 * `.alcove+.ledge`, `.bookcase .niche+.ledge:not(:last-child)` in design/app.css) (13.3).
 *
 * The `--wood` tile over the board gradient, the bevel and drop shadows, 22 pt high with 3 pt top and
 * 7 pt bottom corners, reaching 5 pt beyond the Niche on each side; the Spooky_Theme board comes from
 * the token overrides (68.4). Its Brass_Plate (`children`) is centred on it. A board that is not the
 * last in its bookcase drops the long shadow under it (`last={false}`). Under the welcome alcove
 * the screen sets the board 4 pt in from its sides (`.wel .ledge`), 6 pt beyond the alcove.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import type { SizeKey } from '@/theme/tokens';

import { Surface } from './Surface';

export interface LedgeProps {
  /**
   * What the board stands under: a Niche, the welcome alcove, or a Room_Screen arch (a plain `.ledge`
   * reaching 4 pt beyond the arch on each side, `.room .ledge`).
   */
  readonly under?: 'niche' | 'alcove' | 'room';
  /** Not the last board of a bookcase: no long drop shadow below it. */
  readonly last?: boolean;
  /** The Brass_Plate. */
  readonly children?: ReactNode;
  readonly testID?: string;
}

export const Ledge = memo(function Ledge({ under = 'niche', last = true, children, testID }: LedgeProps) {
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  const p = under === 'alcove' ? 'alcoveNextLedge' : under === 'room' ? 'ledge' : 'nicheNextLedge';
  const size = (k: string): number => s[`${p}${k}` as SizeKey];
  const shadow =
    under === 'niche' && !last ? tokens.shadow.bookcaseNicheNextLedgeNotLastChild : tokens.shadow[p];
  const marginHorizontal =
    under === 'room'
      ? s.roomLedgeMarginHorizontal
      : // `.wel .ledge { margin: 0 4px }` outranks `.ledge`; `.spooky .alcove+.ledge` outranks both.
        under === 'alcove' && theme === 'day'
        ? s.welLedgeMarginHorizontal
        : size('MarginHorizontal');
  return (
    <Surface
      testID={testID}
      cached
      radii={{
        tl: size('BorderTopLeftRadius'),
        tr: size('BorderTopRightRadius'),
        br: size('BorderBottomRightRadius'),
        bl: size('BorderBottomLeftRadius'),
      }}
      background={tokens.gradient[p]}
      texture="wood"
      shadow={shadow}
      style={[
        styles.ledge,
        { height: size('Height'), marginHorizontal },
      ]}
      contentStyle={styles.centre}
    >
      {children}
    </Surface>
  );
});

const styles = StyleSheet.create({
  // .ledge { position: relative; z-index: 1 }
  ledge: { zIndex: 1 },
  // .ledge { display: grid; place-items: center }
  centre: { alignItems: 'center', justifyContent: 'center' },
});
