/**
 * The icon context (7.2, 7.5). The Prototype sizes `.i` at `1em` and fills it with `currentColor`, so
 * an icon takes its size and colour from where it sits: `.btn .i { font-size: 20px }`,
 * `.tab .i { font-size: 24px }`, `.streak .i { color: var(--ember) }`. A control or text block wraps its
 * children in `<IconStyleProvider>` with the size and colour tokens of its context; a field it leaves
 * out is inherited from the enclosing provider, as CSS inherits `font-size` and `color`.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import type { ColourKey } from '@/theme/tokens';

export interface IconStyle {
  /** Width and height in pt: the `font-size` of `.i` in this context, or of the surrounding text. */
  readonly size?: number;
  /** The colour token of `.i` in this context, or of the surrounding text. */
  readonly colour?: ColourKey;
}

/** With no provider an icon is `1em` of the initial 16px font, in `.phone { color: var(--ink) }`. */
export const DEFAULT_ICON_SIZE = 16;
export const DEFAULT_ICON_COLOUR: ColourKey = 'ink';

export const IconSizeContext = createContext<IconStyle>({});

export function IconStyleProvider({ size, colour, children }: IconStyle & { readonly children: ReactNode }) {
  const parent = useContext(IconSizeContext);
  const value = useMemo<IconStyle>(
    () => ({ size: size ?? parent.size, colour: colour ?? parent.colour }),
    [size, colour, parent.size, parent.colour],
  );
  return <IconSizeContext.Provider value={value}>{children}</IconSizeContext.Provider>;
}

export function useIconStyle(): IconStyle {
  return useContext(IconSizeContext);
}
