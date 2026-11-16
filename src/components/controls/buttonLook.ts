/**
 * The token keys of each button variant and size, from app.css: `.btn-coal` / `.btn-cream` (59-63),
 * `.btn-sm` / `.btn-sm.coal` (291-294, 364-365), `.btn-ghost` (366-367), `.btn[disabled]` (368),
 * `.btn-bad` (593-594), `.btn[aria-disabled]` (649). The Spooky_Theme values come with the tokens.
 */
import type { ColourKey, GradientKey, ShadowKey, SizeKey } from '@/theme/tokens';

export type FullVariant = 'coal' | 'cream' | 'ghost' | 'bad';
export type SmallVariant = 'cream' | 'coal';
export type ButtonSize = 'full' | 'small';

export interface ButtonLook {
  /** The face gradient; `null` for the ghost button, which has a flat fill. */
  readonly face: GradientKey | null;
  readonly fill: ColourKey | null;
  readonly fillActive: ColourKey | null;
  readonly shadow: ShadowKey;
  readonly shadowActive: ShadowKey;
  /** The shadow while disabled after a Done_Control (`[disabled]`). */
  readonly shadowSunk: ShadowKey;
  readonly colour: ColourKey;
  readonly pressY: SizeKey;
  readonly sunkY: SizeKey;
}

const FULL: Readonly<Record<FullVariant, ButtonLook>> = {
  coal: {
    face: 'btnCoal',
    fill: null,
    fillActive: null,
    shadow: 'btnCoal',
    shadowActive: 'btnCoalActive',
    shadowSunk: 'btnCoal',
    colour: 'btnCoalColor',
    pressY: 'btnCoalActiveTranslateY',
    sunkY: 'btnDisabledTranslateY',
  },
  cream: {
    face: 'btnCream',
    fill: null,
    fillActive: null,
    shadow: 'btnCream',
    shadowActive: 'btnCreamActive',
    shadowSunk: 'btnCream',
    colour: 'btnCreamColor',
    pressY: 'btnCreamActiveTranslateY',
    sunkY: 'btnDisabledTranslateY',
  },
  ghost: {
    face: null,
    fill: 'btnGhostBackground',
    fillActive: 'btnGhostActiveBackground',
    shadow: 'btnGhost',
    shadowActive: 'btnGhost',
    shadowSunk: 'btnGhost',
    colour: 'btnGhostColor',
    pressY: 'btnGhostActiveTranslateY',
    sunkY: 'btnDisabledTranslateY',
  },
  bad: {
    face: 'btnBad',
    fill: null,
    fillActive: null,
    shadow: 'btnBad',
    shadowActive: 'btnBadActive',
    shadowSunk: 'btnBad',
    colour: 'btnBadColor',
    pressY: 'btnBadActiveTranslateY',
    sunkY: 'btnDisabledTranslateY',
  },
};

const SMALL: Readonly<Record<SmallVariant, ButtonLook>> = {
  cream: {
    face: 'btnSm',
    fill: null,
    fillActive: null,
    shadow: 'btnSm',
    shadowActive: 'btnSmActive',
    shadowSunk: 'btnSmDisabled',
    colour: 'btnSmNotCoalColor',
    pressY: 'btnSmActiveTranslateY',
    sunkY: 'btnSmDisabledTranslateY',
  },
  coal: {
    face: 'btnSmCoal',
    fill: null,
    fillActive: null,
    shadow: 'btnSmCoal',
    shadowActive: 'btnSmCoalActive',
    shadowSunk: 'btnSmCoalDisabled',
    colour: 'btnSmCoalColor',
    pressY: 'btnSmActiveTranslateY',
    sunkY: 'btnSmDisabledTranslateY',
  },
};

export function buttonLook(size: ButtonSize, variant: FullVariant | SmallVariant): ButtonLook {
  if (size === 'small') return SMALL[variant === 'coal' ? 'coal' : 'cream'];
  return FULL[variant];
}

/**
 * `filter` of an unavailable or disabled button. React Native draws `saturate` on Android only;
 * iOS draws the brightness part.
 */
export type ButtonFilter = readonly [{ saturate: number }, { brightness: number }];

/** `.btn[aria-disabled]{filter:saturate(.5) brightness(.85)}` (app.css:649, 9.3). */
const UNAVAILABLE: ButtonFilter = [{ saturate: 0.5 }, { brightness: 0.85 }];
/** `.btn[disabled]{filter:saturate(.5) brightness(.9)}` (app.css:368, 9.8). */
const DISABLED_FULL: ButtonFilter = [{ saturate: 0.5 }, { brightness: 0.9 }];
/** `.btn-sm[disabled]{filter:saturate(.5) brightness(.8)}` (app.css:294, 9.8). */
const DISABLED_SMALL: ButtonFilter = [{ saturate: 0.5 }, { brightness: 0.8 }];

export function buttonFilter(size: ButtonSize, disabled: boolean, unavailable: boolean): ButtonFilter | undefined {
  if (disabled) return size === 'small' ? DISABLED_SMALL : DISABLED_FULL;
  if (unavailable) return UNAVAILABLE;
  return undefined;
}
