/**
 * The Prototype's CSS for the Vector_Art class names, resolved through the Theme_System (3.8, 7.3).
 * Pure: takes the active tokens, so the Spooky_Theme overrides (`.spooky .sig`) apply.
 *
 * Classes with no paint rule (`wing l`, `wing r` of the bat, `s2` of the second signature) carry only
 * animation in the Prototype and add nothing here; the bat's paths take the SVG default black fill.
 */
import type { Tokens } from '@/theme/tokens';

import type { ArtClassTable } from './artTree';

export function artClassTable({ colour, size }: Tokens): ArtClassTable {
  return {
    // .room .bats { fill: #050404 }
    bats: { fill: colour.roomBatsFill },
    // .room .bats .silk { fill: none; stroke: rgba(236,228,210,.4); stroke-width: .6 }
    silk: { fill: 'none', stroke: colour.roomBatsSilkStroke, strokeWidth: String(size.roomBatsSilkStrokeWidth) },
    // .room .bats .tiny { fill: #050404; stroke: rgba(236,228,210,.55); stroke-width: .6; stroke-linecap: round }
    tiny: {
      fill: colour.roomBatsTinyFill,
      stroke: colour.roomBatsTinyStroke,
      strokeWidth: String(size.roomBatsTinyStrokeWidth),
      strokeLinecap: 'round',
    },
    // .sig { fill: none; stroke: #1f2f4a; stroke-width: 1.25; stroke-linecap: round; stroke-linejoin: round }
    // .spooky .sig { stroke: #8f1410; stroke-width: 1.5 }
    sig: {
      fill: 'none',
      stroke: colour.sigStroke,
      strokeWidth: String(size.sigStrokeWidth),
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
  };
}
