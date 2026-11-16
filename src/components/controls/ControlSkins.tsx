/**
 * The seam for the Spooky_Theme's drawn control faces (task 8.5, Requirement 68).
 *
 * Under the Spooky_Theme the Prototype draws the coal buttons' face and dripping lower edge with
 * blood (`<SkiaBloodButton />`) and the switch thumbs as eyes. The controls here draw the token look
 * (the plain CSS gradient `#8f2018 → #57110c`, the eyelid gradient), which is also the web fallback.
 * A provider higher in the tree can hand in the drawn faces; each control renders the face it is
 * given in place of its token background, under its content, and only under the Spooky_Theme.
 */
import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

export interface BloodFaceProps {
  readonly size: 'full' | 'small';
  /** 0 at rest, 1 fully pressed or sunk: the button's own press progress. */
  readonly progress: SharedValue<number>;
  readonly borderRadius: number;
}

export interface EyeThumbProps {
  readonly checked: boolean;
  /** The thumb's side in pt (`.tog i::after` 20, `.switch i::after` 18). */
  readonly size: number;
}

export interface ControlSkins {
  readonly BloodFace?: ComponentType<BloodFaceProps>;
  readonly EyeThumb?: ComponentType<EyeThumbProps>;
}

const ControlSkinsContext = createContext<ControlSkins>({});

export function ControlSkinsProvider({ skins, children }: { readonly skins: ControlSkins; readonly children: ReactNode }) {
  return <ControlSkinsContext.Provider value={skins}>{children}</ControlSkinsContext.Provider>;
}

export function useControlSkins(): ControlSkins {
  return useContext(ControlSkinsContext);
}
