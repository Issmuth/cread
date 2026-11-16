/**
 * The seam for the Spooky_Theme's drawn status objects (tasks 8.2 and 8.5).
 *
 * The cards here draw the token look of both themes. Under the Spooky_Theme the Prototype also draws
 * the Goal_Ring as a blood moon (`moon()` in spooky.js), the Candle with a molten pool, runs, smoke and
 * a guttering flame (Liquid_Renderer), and the Track's groove fill as flowing blood. A provider higher
 * in the tree hands in those drawings; each object renders the one it is given in place of (or over)
 * its token look, and only under the Spooky_Theme.
 */
import { createContext, useContext, type ComponentType, type ReactNode } from 'react';

import type { CandleState } from '@/domain';

export interface MoonFaceProps {
  /** Share of the goal read, 0 to 100. */
  readonly pct: number;
  /** The ring's side in pt (`.ring` 52). */
  readonly size: number;
}

export interface CandleSkinProps {
  readonly state: CandleState;
  /** The column's width and height in pt. */
  readonly width: number;
  readonly height: number;
}

export interface GrooveFillProps {
  /** Width of the fill in pt. */
  readonly width: number;
  readonly height: number;
  readonly borderRadius: number;
}

export interface CardSkins {
  /** Replaces the conic ring face; the label still draws over it. */
  readonly MoonFace?: ComponentType<MoonFaceProps>;
  /** Replaces the wax, outline and wick; the flame still draws over it. */
  readonly CandleWax?: ComponentType<CandleSkinProps>;
  /** Replaces the groove fill's token background. */
  readonly GrooveFill?: ComponentType<GrooveFillProps>;
}

const CardSkinsContext = createContext<CardSkins>({});

export function CardSkinsProvider({ skins, children }: { readonly skins: CardSkins; readonly children: ReactNode }) {
  return <CardSkinsContext.Provider value={skins}>{children}</CardSkinsContext.Provider>;
}

export function useCardSkins(): CardSkins {
  return useContext(CardSkinsContext);
}
